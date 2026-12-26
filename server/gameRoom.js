const crypto = require('crypto');
const { generateCard } = require('./cardGenerator');

const MAX_PLAYERS = 35;
const HOST_GRACE_MS = 60 * 1000;

const BOT_NAMES = [
  'Bot Ayşe', 'Bot Mehmet', 'Bot Zeynep', 'Bot Kaan', 'Bot Elif',
  'Bot Mert', 'Bot Selin', 'Bot Can', 'Bot Defne', 'Bot Emre',
  'Bot İrem', 'Bot Burak', 'Bot Deniz', 'Bot Berk', 'Bot Ece',
  'Bot Arda', 'Bot Melis', 'Bot Onur', 'Bot Ceren', 'Bot Kerem',
  'Bot Yağmur', 'Bot Umut', 'Bot Aslı', 'Bot Yiğit', 'Bot Naz',
  'Bot Tuna', 'Bot Sude', 'Bot Furkan', 'Bot İlayda', 'Bot Baran',
];

function createRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `27${suffix}`;
}

function createId() {
  return crypto.randomBytes(8).toString('hex');
}

function createShuffledBag() {
  const bag = [];
  for (let i = 1; i <= 90; i++) bag.push(i);
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

class GameRoom {
  constructor(code, hostNickname, io) {
    this.code = code;
    this.io = io;
    this.status = 'waiting';
    this.bag = createShuffledBag();
    this.drawnNumbers = [];
    this.drawnSet = new Set();
    this.autoDraw = false;
    this.autoIntervalMs = 4000;
    this.autoTimer = null;
    this.hintEnabled = true;
    this.round = 1;
    this.winners = {
      cinko1: null,
      cinko2: null,
      tombala: null,
    };
    this.players = new Map();
    this.socketToPlayer = new Map();
    this.botTimers = new Set();
    this.lastActivity = Date.now();
    this.hostTimer = null;
    this.hostOfflineSince = null;

    const host = this.addPlayer(hostNickname, null, true);
    this.hostId = host.id;
  }

  touch() {
    this.lastActivity = Date.now();
  }

  getCardSignatures() {
    const sigs = new Set();
    for (const p of this.players.values()) {
      if (p.cardSignature) sigs.add(p.cardSignature);
    }
    return sigs;
  }

  sanitizeNickname(rawName) {
    const cleaned = String(rawName || '')
      .replace(/[<>]/g, '')
      .trim()
      .slice(0, 18);
    return cleaned || 'Oyuncu';
  }

  makeUniqueNickname(baseName) {
    const existing = new Set([...this.players.values()].map((p) => p.nickname.toLowerCase()));
    if (!existing.has(baseName.toLowerCase())) return baseName;
    let idx = 2;
    while (existing.has(`${baseName} ${idx}`.toLowerCase())) {
      idx++;
    }
    return `${baseName} ${idx}`;
  }

  addPlayer(rawNickname, socketId = null, isHost = false, isBot = false) {
    if (this.players.size >= MAX_PLAYERS) {
      throw new Error(`Oda dolu (en fazla ${MAX_PLAYERS} kişi).`);
    }
    const baseName = this.sanitizeNickname(rawNickname);
    const nickname = this.makeUniqueNickname(baseName);
    const { grid, color, signature } = generateCard(this.getCardSignatures());
    const id = createId();

    const player = {
      id,
      // Only sent to the player who owns it. Needed to come back to the same seat.
      sessionToken: crypto.randomBytes(24).toString('hex'),
      nickname,
      isHost,
      isBot,
      connected: isBot ? true : Boolean(socketId),
      socketId,
      card: grid,
      cardColor: color,
      cardSignature: signature,
      marked: [],
    };

    this.players.set(id, player);
    if (socketId) {
      this.socketToPlayer.set(socketId, id);
    }
    this.touch();
    return player;
  }

  isValidSession(playerId, sessionToken) {
    const player = this.players.get(playerId);
    return Boolean(
      player && !player.isBot && typeof sessionToken === 'string' && player.sessionToken === sessionToken
    );
  }

  attachSocket(playerId, socketId) {
    const player = this.players.get(playerId);
    if (!player) return null;
    if (player.socketId && player.socketId !== socketId) {
      this.socketToPlayer.delete(player.socketId);
    }
    player.socketId = socketId;
    player.connected = true;
    this.socketToPlayer.set(socketId, playerId);
    if (playerId === this.hostId) {
      this.hostOfflineSince = null;
      clearTimeout(this.hostTimer);
    }
    this.touch();
    return player;
  }

  detachSocket(socketId) {
    const playerId = this.socketToPlayer.get(socketId);
    if (!playerId) return null;
    this.socketToPlayer.delete(socketId);
    const player = this.players.get(playerId);
    if (player && player.socketId === socketId) {
      player.connected = false;
      player.socketId = null;
      if (playerId === this.hostId) this.waitForHost();
    }
    return player;
  }

  // Frees the seat. If the host leaves, the next player takes over, connected players first.
  removePlayer(playerId) {
    const player = this.players.get(playerId);
    if (!player) return null;

    this.players.delete(playerId);
    if (player.socketId) {
      this.socketToPlayer.delete(player.socketId);
    }

    if (this.hostId === playerId) {
      const people = [...this.players.values()].filter((p) => !p.isBot);
      this.setHost(people.find((p) => p.connected) || people[0] || null);
    }

    this.touch();
    return player;
  }

  setHost(nextHost) {
    const current = this.players.get(this.hostId);
    if (current) current.isHost = false;

    clearTimeout(this.hostTimer);
    this.hostOfflineSince = null;
    this.hostId = nextHost ? nextHost.id : null;
    if (!nextHost) return;

    nextHost.isHost = true;
    if (!nextHost.connected) this.waitForHost();
  }

  // Gives a disconnected host some time to come back before someone else takes over
  waitForHost() {
    this.hostOfflineSince = Date.now();
    clearTimeout(this.hostTimer);
    this.hostTimer = setTimeout(() => {
      if (this.replaceOfflineHost()) this.broadcastPlayers();
    }, HOST_GRACE_MS);
    this.hostTimer.unref();
  }

  replaceOfflineHost() {
    if (this.hostOfflineSince === null || Date.now() - this.hostOfflineSince < HOST_GRACE_MS) {
      return false;
    }
    const nextHost = [...this.players.values()].find((p) => !p.isBot && p.connected);
    if (!nextHost) return false;
    this.setHost(nextHost);
    return true;
  }

  getCurrentTarget() {
    if (!this.winners.cinko1) return 'cinko1';
    if (!this.winners.cinko2) return 'cinko2';
    if (!this.winners.tombala) return 'tombala';
    return null;
  }

  getCardRowMissingCounts(card) {
    return card.map((row) => {
      let missing = 0;
      for (const n of row) {
        if (n !== null && !this.drawnSet.has(n)) {
          missing++;
        }
      }
      return missing;
    });
  }

  computeNearWinCount() {
    const target = this.getCurrentTarget();
    if (!target) return 0;

    let count = 0;
    for (const player of this.players.values()) {
      const missingPerRow = this.getCardRowMissingCounts(player.card).sort((a, b) => a - b);
      if (target === 'cinko1') {
        if (missingPerRow[0] === 1) count++;
      } else if (target === 'cinko2') {
        if (missingPerRow[0] + missingPerRow[1] === 1) count++;
      } else if (target === 'tombala') {
        const totalMissing = missingPerRow[0] + missingPerRow[1] + missingPerRow[2];
        if (totalMissing === 1) count++;
      }
    }
    return count;
  }

  getPublicPlayers() {
    return [...this.players.values()].map((p) => ({
      id: p.id,
      nickname: p.nickname,
      isHost: p.isHost,
      isBot: p.isBot,
      connected: p.connected,
      markedCount: p.marked.length,
    }));
  }

  getRoomSnapshotFor(player) {
    return {
      code: this.code,
      status: this.status,
      round: this.round,
      drawnNumbers: this.drawnNumbers,
      remainingCount: this.bag.length,
      autoDraw: this.autoDraw,
      autoIntervalMs: this.autoIntervalMs,
      hintEnabled: this.hintEnabled,
      winners: this.winners,
      currentTarget: this.getCurrentTarget(),
      nearWinCount: this.computeNearWinCount(),
      players: this.getPublicPlayers(),
      me: {
        id: player.id,
        nickname: player.nickname,
        isHost: player.isHost,
        card: player.card,
        cardColor: player.cardColor,
        marked: player.marked,
      },
    };
  }

  broadcastPlayers() {
    this.io.to(this.code).emit('room:players', {
      players: this.getPublicPlayers(),
    });
  }

  broadcastPlayerScore(playerId) {
    const player = this.players.get(playerId);
    if (!player) return;
    this.io.to(this.code).emit('player:score', {
      id: player.id,
      m: player.marked.length,
    });
  }

  broadcastStatus() {
    this.io.to(this.code).emit('game:status', {
      status: this.status,
      autoDraw: this.autoDraw,
      autoIntervalMs: this.autoIntervalMs,
      hintEnabled: this.hintEnabled,
      currentTarget: this.getCurrentTarget(),
      nearWinCount: this.computeNearWinCount(),
    });
  }

  startGame() {
    if (this.status === 'finished') return;
    this.status = 'playing';
    this.touch();
    if (this.autoDraw) {
      this.startAutoTimer();
    }
    this.broadcastStatus();
  }

  pauseGame() {
    if (this.status !== 'playing') return;
    this.status = 'paused';
    this.stopAutoTimer();
    this.touch();
    this.broadcastStatus();
  }

  setAutoDraw(enabled, intervalMs) {
    if (intervalMs && [3000, 4000, 5000].includes(Number(intervalMs))) {
      this.autoIntervalMs = Number(intervalMs);
    }
    if (typeof enabled === 'boolean') {
      this.autoDraw = enabled;
    }

    this.stopAutoTimer();
    if (this.autoDraw && this.status === 'playing') {
      this.startAutoTimer();
    }
    this.touch();
    this.broadcastStatus();
  }

  setHintEnabled(enabled) {
    this.hintEnabled = Boolean(enabled);
    this.touch();
    this.broadcastStatus();
  }

  startAutoTimer() {
    this.stopAutoTimer();
    this.autoTimer = setInterval(() => {
      if (this.status !== 'playing') {
        this.stopAutoTimer();
        return;
      }
      this.drawNextNumber();
    }, this.autoIntervalMs);
  }

  stopAutoTimer() {
    if (this.autoTimer) {
      clearInterval(this.autoTimer);
      this.autoTimer = null;
    }
  }

  clearBotTimers() {
    for (const t of this.botTimers) {
      clearTimeout(t);
    }
    this.botTimers.clear();
  }

  drawNextNumber() {
    if (this.status === 'finished') return null;
    if (this.status === 'waiting' || this.status === 'paused') {
      this.status = 'playing';
    }
    if (this.bag.length === 0) {
      this.stopAutoTimer();
      this.status = 'finished';
      this.broadcastStatus();
      return null;
    }

    const number = this.bag.pop();
    this.drawnNumbers.push(number);
    this.drawnSet.add(number);
    this.touch();

    const payload = {
      number,
      remainingCount: this.bag.length,
      currentTarget: this.getCurrentTarget(),
      nearWinCount: this.computeNearWinCount(),
      status: this.status,
    };

    this.io.to(this.code).emit('game:drawn', payload);
    this.scheduleBotActions(number);

    return number;
  }

  markNumber(playerId, number) {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Oyuncu bulunamadı.' };

    const num = Number(number);
    if (!this.drawnSet.has(num)) {
      return { ok: false, reason: 'Bu sayı henüz çıkmadı.' };
    }

    const existsOnCard = player.card.some((row) => row.includes(num));
    if (!existsOnCard) {
      return { ok: false, reason: 'Bu sayı kartında yok.' };
    }

    if (!player.marked.includes(num)) {
      player.marked.push(num);
    }
    this.touch();
    return { ok: true, marked: player.marked };
  }

  claimPrize(playerId, type) {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Oyuncu bulunamadı.' };

    const expectedTarget = this.getCurrentTarget();
    if (!expectedTarget) {
      return { ok: false, reason: 'Bu tur zaten tamamlandı.' };
    }
    if (type !== expectedTarget) {
      return { ok: false, reason: 'Bu ödül zaten kazanıldı veya sırası gelmedi.' };
    }

    const requiredRows = type === 'cinko1' ? 1 : type === 'cinko2' ? 2 : 3;

    let drawnCompletedRows = 0;
    let markedCompletedRows = 0;
    const markedSet = new Set(player.marked);

    for (const row of player.card) {
      const nums = row.filter((n) => n !== null);
      const allDrawn = nums.every((n) => this.drawnSet.has(n));
      if (allDrawn) {
        drawnCompletedRows++;
        if (nums.every((n) => markedSet.has(n))) {
          markedCompletedRows++;
        }
      }
    }

    if (drawnCompletedRows < requiredRows) {
      return { ok: false, reason: 'Henüz eksik taşın var!' };
    }

    if (markedCompletedRows < requiredRows) {
      return { ok: false, reason: 'Satırın doldu ama önce kartındaki çıkan taşları işaretle!' };
    }

    this.winners[type] = {
      playerId: player.id,
      nickname: player.nickname,
      atNumber: this.drawnNumbers[this.drawnNumbers.length - 1] || null,
    };

    if (type === 'tombala') {
      this.status = 'finished';
      this.autoDraw = false;
      this.stopAutoTimer();
      this.clearBotTimers();
    }

    this.touch();

    this.io.to(this.code).emit('game:winner', {
      type,
      winnerName: player.nickname,
      winners: this.winners,
      status: this.status,
      autoDraw: this.autoDraw,
      currentTarget: this.getCurrentTarget(),
      nearWinCount: this.computeNearWinCount(),
    });

    return { ok: true };
  }

  startNewRound() {
    this.stopAutoTimer();
    this.clearBotTimers();
    this.round += 1;
    this.status = 'waiting';
    this.autoDraw = false;
    this.bag = createShuffledBag();
    this.drawnNumbers = [];
    this.drawnSet = new Set();
    this.winners = {
      cinko1: null,
      cinko2: null,
      tombala: null,
    };

    const sigs = new Set();
    for (const player of this.players.values()) {
      const { grid, color, signature } = generateCard(sigs);
      sigs.add(signature);
      player.card = grid;
      player.cardColor = color;
      player.cardSignature = signature;
      player.marked = [];
    }

    this.touch();

    for (const player of this.players.values()) {
      if (!player.isBot && player.socketId) {
        this.io.to(player.socketId).emit('game:newRound', this.getRoomSnapshotFor(player));
      }
    }

    this.broadcastPlayers();
  }

  addBots(count = 10) {
    const added = [];
    const availableSlots = MAX_PLAYERS - this.players.size;
    const toAdd = Math.min(count, availableSlots);

    const existingNames = new Set([...this.players.values()].map((p) => p.nickname));
    const unusedNames = BOT_NAMES.filter((name) => !existingNames.has(name));

    for (let i = 0; i < toAdd; i++) {
      const name = unusedNames[i] || `Bot ${i + 1}`;
      const bot = this.addPlayer(name, null, false, true);

      for (const row of bot.card) {
        for (const n of row) {
          if (n !== null && this.drawnSet.has(n)) {
            bot.marked.push(n);
          }
        }
      }
      added.push(bot);
    }

    this.broadcastPlayers();
    this.broadcastStatus();
    return added.length;
  }

  removeBots() {
    this.clearBotTimers();
    let removed = 0;
    for (const [id, player] of this.players.entries()) {
      if (player.isBot) {
        this.players.delete(id);
        removed++;
      }
    }
    this.broadcastPlayers();
    this.broadcastStatus();
    return removed;
  }

  scheduleBotActions(drawnNumber) {
    for (const player of this.players.values()) {
      if (!player.isBot) continue;
      const hasNumber = player.card.some((row) => row.includes(drawnNumber));
      if (!hasNumber) continue;

      const delay = 800 + Math.floor(Math.random() * 1100);
      const timer = setTimeout(() => {
        this.botTimers.delete(timer);
        if (!this.players.has(player.id) || this.status === 'finished') return;

        this.markNumber(player.id, drawnNumber);

        const target = this.getCurrentTarget();
        if (!target) return;

        const requiredRows = target === 'cinko1' ? 1 : target === 'cinko2' ? 2 : 3;
        const markedSet = new Set(player.marked);
        let completedRows = 0;
        for (const row of player.card) {
          const nums = row.filter((n) => n !== null);
          if (nums.every((n) => markedSet.has(n) && this.drawnSet.has(n))) {
            completedRows++;
          }
        }

        if (completedRows >= requiredRows) {
          this.claimPrize(player.id, target);
        } else {
          this.broadcastPlayerScore(player.id);
        }
      }, delay);

      this.botTimers.add(timer);
    }
  }

  destroy() {
    clearTimeout(this.hostTimer);
    this.stopAutoTimer();
    this.clearBotTimers();
  }
}

module.exports = {
  GameRoom,
  createRoomCode,
  MAX_PLAYERS,
  HOST_GRACE_MS,
};
