const path = require('path');
const fs = require('fs');
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');
const { GameRoom, createRoomCode } = require('./gameRoom');

const PORT = process.env.PORT || 3000;
const MAX_ROOMS = 200;
const ROOM_IDLE_LIMIT_MS = 3 * 60 * 60 * 1000;
const app = express();

app.get('/healthz', (req, res) => res.send('ok'));

const server = http.createServer(app);
const io = new Server(server, {
  transports: ['websocket'],
  perMessageDeflate: false,
});

const rooms = new Map();

function generateUniqueRoomCode() {
  let code = createRoomCode();
  while (rooms.has(code)) {
    code = createRoomCode();
  }
  return code;
}

// Remove rooms that have been idle for three hours
setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    if (now - room.lastActivity > ROOM_IDLE_LIMIT_MS) {
      room.destroy();
      rooms.delete(code);
    }
  }
}, 15 * 60 * 1000).unref();

io.on('connection', (socket) => {
  // Clients can send anything, so make sure a bad payload cannot crash the server
  function on(event, handler) {
    socket.on(event, (...args) => {
      const last = args[args.length - 1];
      const callback = typeof last === 'function' ? last : undefined;
      const payload = args[0] && typeof args[0] === 'object' ? args[0] : {};
      try {
        handler(payload, callback);
      } catch (err) {
        console.error(`Failed to handle ${event}:`, err);
        callback?.({ ok: false, error: 'Beklenmeyen bir hata oluştu.' });
      }
    });
  }

  // Disconnects the socket from its room but keeps the seat, so the player can come back
  function detachFromRoom() {
    const { roomCode } = socket.data;
    if (!roomCode) return;
    socket.leave(roomCode);
    socket.data.roomCode = null;
    socket.data.playerId = null;

    const room = rooms.get(roomCode);
    if (!room) return;
    room.detachSocket(socket.id);
    room.broadcastPlayers();
  }

  on('room:create', ({ nickname }, callback) => {
    try {
      detachFromRoom();
      if (rooms.size >= MAX_ROOMS) {
        return callback?.({ ok: false, error: 'Şu an çok fazla oda açık, biraz sonra tekrar dene.' });
      }
      const code = generateUniqueRoomCode();
      const room = new GameRoom(code, nickname, io);
      const host = room.players.get(room.hostId);
      room.attachSocket(host.id, socket.id);
      rooms.set(code, room);

      socket.join(code);
      socket.data.roomCode = code;
      socket.data.playerId = host.id;

      callback?.({
        ok: true,
        roomCode: code,
        playerId: host.id,
        sessionToken: host.sessionToken,
        state: room.getRoomSnapshotFor(host),
      });
    } catch (err) {
      callback?.({ ok: false, error: err.message || 'Oda kurulamadı.' });
    }
  });

  on('room:join', ({ roomCode, nickname, playerId, sessionToken }, callback) => {
    try {
      const code = String(roomCode || '').trim().toUpperCase();
      const room = rooms.get(code);
      if (!room) {
        return callback?.({ ok: false, error: 'Bu oda bulunamadı veya kapatılmış.' });
      }

      detachFromRoom();

      let player = null;
      if (playerId) {
        if (!room.isValidSession(playerId, sessionToken)) {
          return callback?.({ ok: false, needsNickname: true, error: 'Oturum bulunamadı, takma adınla tekrar katıl.' });
        }
        player = room.attachSocket(playerId, socket.id);
      } else {
        if (!nickname || !String(nickname).trim()) {
          return callback?.({ ok: false, needsNickname: true, error: 'Lütfen bir takma ad gir.' });
        }
        player = room.addPlayer(nickname, socket.id, false, false);
      }
      // Nobody may have been online when the host's time ran out
      room.replaceOfflineHost();

      socket.join(code);
      socket.data.roomCode = code;
      socket.data.playerId = player.id;

      room.broadcastPlayers();

      callback?.({
        ok: true,
        roomCode: code,
        playerId: player.id,
        sessionToken: player.sessionToken,
        state: room.getRoomSnapshotFor(player),
      });
    } catch (err) {
      callback?.({ ok: false, error: err.message || 'Odaya katılınamadı.' });
    }
  });

  on('room:leave', (_, callback) => {
    const { roomCode, playerId } = socket.data;
    const room = rooms.get(roomCode);
    detachFromRoom();

    if (room && room.removePlayer(playerId)) {
      if (room.hostId) {
        room.broadcastPlayers();
        room.broadcastStatus();
      } else {
        room.destroy();
        rooms.delete(roomCode);
      }
    }
    callback?.({ ok: true });
  });

  on('room:check', ({ roomCode }, callback) => {
    const code = String(roomCode || '').trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) {
      return callback?.({ exists: false });
    }
    callback?.({
      exists: true,
      playerCount: room.players.size,
      status: room.status,
    });
  });

  function getHostContext() {
    const { roomCode, playerId } = socket.data || {};
    if (!roomCode || !playerId) return null;
    const room = rooms.get(roomCode);
    if (!room || room.hostId !== playerId) return null;
    return room;
  }

  on('host:start', () => {
    const room = getHostContext();
    if (room) room.startGame();
  });

  on('host:pause', () => {
    const room = getHostContext();
    if (room) room.pauseGame();
  });

  on('host:draw', () => {
    const room = getHostContext();
    if (room) room.drawNextNumber();
  });

  on('host:autoToggle', ({ enabled, intervalMs }) => {
    const room = getHostContext();
    if (room) room.setAutoDraw(enabled, intervalMs);
  });

  on('host:hintToggle', ({ enabled }) => {
    const room = getHostContext();
    if (room) room.setHintEnabled(enabled);
  });

  on('host:newRound', () => {
    const room = getHostContext();
    if (room) room.startNewRound();
  });

  on('host:addBots', ({ count = 10 }, callback) => {
    const room = getHostContext();
    if (!room) return callback?.({ ok: false });
    const added = room.addBots(count);
    callback?.({ ok: true, added });
  });

  on('host:removeBots', (_, callback) => {
    const room = getHostContext();
    if (!room) return callback?.({ ok: false });
    const removed = room.removeBots();
    callback?.({ ok: true, removed });
  });

  on('player:mark', ({ number }, callback) => {
    const { roomCode, playerId } = socket.data || {};
    const room = rooms.get(roomCode);
    if (!room || !playerId) {
      return callback?.({ ok: false, reason: 'Oda bağlantısı bulunamadı.' });
    }
    const result = room.markNumber(playerId, number);
    if (result.ok) {
      room.broadcastPlayerScore(playerId);
    }
    callback?.(result);
  });

  on('player:claim', ({ type }, callback) => {
    const { roomCode, playerId } = socket.data || {};
    const room = rooms.get(roomCode);
    if (!room || !playerId) {
      return callback?.({ ok: false, reason: 'Oda bağlantısı bulunamadı.' });
    }
    const result = room.claimPrize(playerId, type);
    callback?.(result);
  });

  socket.on('disconnect', detachFromRoom);
});

// Serve the production build
const clientDist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(
    express.static(clientDist, {
      maxAge: '1d',
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html')) {
          res.setHeader('Cache-Control', 'no-cache');
        }
      },
    })
  );
  app.get('*', (req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.send('The server is running. Run "npm run build" first to get the interface.');
  });
}

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`New Year Tombala is running at http://localhost:${PORT}`);
  });
}

module.exports = { server, io };
