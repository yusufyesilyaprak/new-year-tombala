const test = require('node:test');
const assert = require('node:assert/strict');
const { GameRoom, MAX_PLAYERS, HOST_GRACE_MS } = require('../gameRoom');

const fakeIo = { to: () => ({ emit() {} }) };

function drawEverything(room) {
  while (room.bag.length > 0) room.drawNextNumber();
}

test('a claim is rejected until the numbers are drawn and marked', () => {
  const room = new GameRoom('27TEST', 'Host', fakeIo);
  const host = room.players.get(room.hostId);
  room.startGame();

  assert.equal(room.claimPrize(host.id, 'cinko1').ok, false);

  drawEverything(room);
  assert.equal(room.claimPrize(host.id, 'cinko1').ok, false);

  host.card.flat().filter(Boolean).forEach((n) => room.markNumber(host.id, n));
  assert.equal(room.claimPrize(host.id, 'cinko1').ok, true);
});

test('prizes can only be claimed in order and only once', () => {
  const room = new GameRoom('27TEST', 'Host', fakeIo);
  const host = room.players.get(room.hostId);
  drawEverything(room);
  host.card.flat().filter(Boolean).forEach((n) => room.markNumber(host.id, n));

  assert.equal(room.claimPrize(host.id, 'tombala').ok, false);
  for (const prize of ['cinko1', 'cinko2', 'tombala']) {
    assert.equal(room.claimPrize(host.id, prize).ok, true);
    assert.equal(room.claimPrize(host.id, prize).ok, false);
  }
  assert.equal(room.status, 'finished');
});

test('a number that was not drawn cannot be marked', () => {
  const room = new GameRoom('27TEST', 'Host', fakeIo);
  const number = room.players.get(room.hostId).card.flat().find(Boolean);
  assert.equal(room.markNumber(room.hostId, number).ok, false);
});

test('a room has a player limit and unique nicknames', () => {
  const room = new GameRoom('27TEST', 'Host', fakeIo);
  while (room.players.size < MAX_PLAYERS) room.addPlayer('Ali');

  const names = [...room.players.values()].map((p) => p.nickname);
  assert.equal(new Set(names).size, MAX_PLAYERS);
  assert.throws(() => room.addPlayer('Veli'));
});

test('when the host leaves, the next connected person takes over', () => {
  const room = new GameRoom('27TEST', 'Host', fakeIo);
  room.addBots(1);
  room.addPlayer('Offline');
  const online = room.addPlayer('Online', 'socket-1');

  room.removePlayer(room.hostId);
  assert.equal(room.hostId, online.id);
  assert.equal(online.isHost, true);
});

test('an offline host is replaced only after the grace period', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const room = new GameRoom('27TEST', 'Host', fakeIo);
  const host = room.players.get(room.hostId);
  room.attachSocket(host.id, 'socket-1');
  const guest = room.addPlayer('Guest', 'socket-2');

  room.detachSocket('socket-1');
  t.mock.timers.tick(HOST_GRACE_MS - 1000);
  room.attachSocket(host.id, 'socket-3');
  t.mock.timers.tick(HOST_GRACE_MS);
  assert.equal(room.hostId, host.id);

  room.detachSocket('socket-3');
  t.mock.timers.tick(HOST_GRACE_MS);
  assert.equal(room.hostId, guest.id);
  assert.equal(host.isHost, false);
});
