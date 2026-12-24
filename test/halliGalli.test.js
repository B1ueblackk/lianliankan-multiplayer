import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeFruitTotals,
  createHalliGalliDeck,
  createHalliGalliController,
  FRUITS,
  hasFruitSumFive,
} from '../server/games/halliGalli.js';

test('createHalliGalliDeck produces 56 standard cards and 112 double cards with exact distribution', () => {
  const std = createHalliGalliDeck(false);
  assert.equal(std.length, 56);

  for (const fruit of FRUITS) {
    const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    std.filter((c) => c.fruit === fruit.key).forEach((c) => {
      counts[c.count] += 1;
    });
    assert.deepEqual(counts, { 1: 5, 2: 3, 3: 3, 4: 2, 5: 1 });
  }

  const dbl = createHalliGalliDeck(true);
  assert.equal(dbl.length, 112);
});

test('computeFruitTotals and hasFruitSumFive ignore eliminated players and match exact 5', () => {
  const players = [
    { hg: { eliminated: false, discardPile: [{ fruit: 'strawberry', count: 2 }] } },
    { hg: { eliminated: false, discardPile: [{ fruit: 'strawberry', count: 3 }] } },
    { hg: { eliminated: true, discardPile: [{ fruit: 'strawberry', count: 2 }] } },
    { hg: { eliminated: false, discardPile: [{ fruit: 'banana', count: 4 }] } },
  ];
  const totals = computeFruitTotals(players);
  assert.deepEqual(totals, { strawberry: 5, banana: 4, lemon: 0, grape: 0 });
  assert.deepEqual(hasFruitSumFive(totals), ['strawberry']);

  players[0].hg.discardPile.push({ fruit: 'banana', count: 2 });
  const totals2 = computeFruitTotals(players);
  assert.deepEqual(hasFruitSumFive(totals2), []); // banana is 6, strawberry is 3
});

test('Halli Galli controller handles bell win, bell lock, wrong bell penalty, and elimination', () => {
  const messages = [];
  let finished = null;
  const ctrl = createHalliGalliController({
    broadcast: (_room, msg) => messages.push(msg),
    finishRoomGame: (room, reason, rankings) => {
      room.status = 'finished';
      finished = { reason, rankings };
    },
    bellLockMs: 5000,
    flipIntervals: { auto5: 0, auto3: 0, manual: 0 },
  });

  const sentP2 = [];
  const p1 = {
    id: 'p1',
    nickname: '甲',
    avatar: '🦊',
    color: '#f00',
    connected: true,
    ws: { send: () => {} },
    hg: {
      drawPile: [{ id: 'a1', fruit: 'lemon', count: 1 }],
      discardPile: [{ id: 'd1', fruit: 'strawberry', count: 2 }],
      eliminated: false,
      bellsWon: 0,
      bellsWrong: 0,
      cardsFlipped: 1,
    },
  };
  const p2 = {
    id: 'p2',
    nickname: '乙',
    avatar: '🐼',
    color: '#00f',
    connected: true,
    ws: { send: (m) => sentP2.push(m) },
    hg: {
      drawPile: [],
      discardPile: [{ id: 'd2', fruit: 'strawberry', count: 3 }],
      eliminated: false,
      bellsWon: 0,
      bellsWrong: 0,
      cardsFlipped: 1,
    },
  };

  const room = {
    status: 'playing',
    hostId: 'p1',
    settings: { deckSize: 'standard', flipMode: 'manual' },
    players: [p1, p2],
    hg: { activePlayerId: 'p1', flipDeadlineAt: null, autoFlipTimer: null, bellLockUntil: 0, lastEvent: null },
  };

  // p1 rings on sum=5 -> collects both discard cards, p2 hits 0 -> eliminated -> game over
  ctrl.ringBell(room, p1);
  assert.equal(p1.hg.bellsWon, 1);
  assert.equal(p1.hg.drawPile.length, 3);
  assert.equal(p2.hg.eliminated, true);
  assert.ok(finished);
  assert.equal(finished.reason, 'last_standing');
  assert.equal(finished.rankings[0].id, 'p1');
});

test('Halli Galli bell lock protects second player from late double-ring penalty', () => {
  const sentP2 = [];
  const ctrl = createHalliGalliController({
    broadcast: () => {},
    finishRoomGame: () => {},
    bellLockMs: 5000,
    flipIntervals: { auto5: 0, auto3: 0, manual: 0 },
  });

  const p1 = {
    id: 'p1',
    nickname: '甲',
    avatar: '🦊',
    color: '#f00',
    connected: true,
    ws: { send: () => {} },
    hg: {
      drawPile: [{ id: 'a1', fruit: 'grape', count: 1 }],
      discardPile: [{ id: 'd1', fruit: 'lemon', count: 2 }],
      eliminated: false,
      bellsWon: 0,
      bellsWrong: 0,
      cardsFlipped: 1,
    },
  };
  const p2 = {
    id: 'p2',
    nickname: '乙',
    avatar: '🐼',
    color: '#00f',
    connected: true,
    ws: { send: (m) => sentP2.push(m) },
    hg: {
      drawPile: [{ id: 'b1', fruit: 'grape', count: 2 }],
      discardPile: [{ id: 'd2', fruit: 'lemon', count: 3 }],
      eliminated: false,
      bellsWon: 0,
      bellsWrong: 0,
      cardsFlipped: 1,
    },
  };
  const p3 = {
    id: 'p3',
    nickname: '丙',
    avatar: '🐸',
    color: '#0f0',
    connected: true,
    ws: { send: () => {} },
    hg: {
      drawPile: [{ id: 'c1', fruit: 'banana', count: 1 }],
      discardPile: [],
      eliminated: false,
      bellsWon: 0,
      bellsWrong: 0,
      cardsFlipped: 0,
    },
  };

  const room = {
    status: 'playing',
    hostId: 'p1',
    settings: { deckSize: 'standard', flipMode: 'manual' },
    players: [p1, p2, p3],
    hg: { activePlayerId: 'p1', flipDeadlineAt: null, autoFlipTimer: null, bellLockUntil: 0, lastEvent: null },
  };

  ctrl.ringBell(room, p1);
  assert.equal(p1.hg.bellsWon, 1);

  // Immediately after, p2 rings late -> no penalty, gets hg_ring_late
  ctrl.ringBell(room, p2);
  assert.equal(p2.hg.bellsWrong, 0);
  assert.equal(sentP2.length, 1);
  assert.equal(sentP2[0].type, 'hg_ring_late');
});
