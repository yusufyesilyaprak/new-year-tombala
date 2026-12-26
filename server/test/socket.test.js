const test = require('node:test');
const assert = require('node:assert/strict');
const { io: connect } = require('socket.io-client');
const { server, io } = require('../index');

const clients = [];
let url;

function newClient() {
  const client = connect(url, { transports: ['websocket'], forceNew: true });
  clients.push(client);
  return client;
}

function send(client, event, payload) {
  return client.timeout(2000).emitWithAck(event, payload);
}

test.before(async () => {
  await new Promise((resolve) => server.listen(0, resolve));
  url = `http://localhost:${server.address().port}`;
});

test.after(() => {
  clients.forEach((client) => client.close());
  io.close();
});

test('a player cannot take the seat of the host', async () => {
  const created = await send(newClient(), 'room:create', { nickname: 'Host' });
  const { roomCode } = created;
  const joined = await send(newClient(), 'room:join', { roomCode, nickname: 'Guest' });

  const host = joined.state.players.find((p) => p.isHost);
  assert.equal(host.sessionToken, undefined);

  const attempts = [
    { playerId: host.id },
    { playerId: host.id, sessionToken: joined.sessionToken },
  ];
  for (const attempt of attempts) {
    const result = await send(newClient(), 'room:join', { roomCode, ...attempt });
    assert.equal(result.ok, false);
  }
});

test('the host can come back with the session token', async () => {
  const { roomCode, playerId, sessionToken } = await send(newClient(), 'room:create', { nickname: 'Host' });
  const result = await send(newClient(), 'room:join', { roomCode, playerId, sessionToken });
  assert.equal(result.ok, true);
  assert.equal(result.state.me.isHost, true);
});

test('bad payloads do not crash the server', async () => {
  const client = newClient();
  client.emit('room:create', null, 'not a function');
  client.emit('room:join', null);
  client.emit('player:mark', 42);
  const result = await send(client, 'room:create', { nickname: 'Host' });
  assert.equal(result.ok, true);
});

test('a player can leave the room and the seat is freed', async () => {
  const host = newClient();
  const guest = newClient();
  const { roomCode } = await send(host, 'room:create', { nickname: 'Host' });
  const joined = await send(guest, 'room:join', { roomCode, nickname: 'Guest' });

  await send(host, 'room:leave');
  let room = await send(guest, 'room:check', { roomCode });
  assert.equal(room.playerCount, 1);

  const back = await send(guest, 'room:join', {
    roomCode,
    playerId: joined.playerId,
    sessionToken: joined.sessionToken,
  });
  assert.equal(back.state.me.isHost, true);

  await send(guest, 'room:leave');
  room = await send(guest, 'room:check', { roomCode });
  assert.equal(room.exists, false);
});
