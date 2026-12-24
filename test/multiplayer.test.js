import assert from 'node:assert/strict';
import test from 'node:test';
import { findAnyValidPair } from '../server/gameEngine.js';
import { createAppServer } from '../server/index.js';

function createWsHelper(wsUrl) {
  const ws = new WebSocket(wsUrl);
  const queue = [];
  const waiters = [];

  ws.addEventListener('message', (event) => {
    const msg = JSON.parse(event.data);
    for (let i = 0; i < waiters.length; i++) {
      const w = waiters[i];
      if (w.predicate(msg)) {
        waiters.splice(i, 1);
        clearTimeout(w.timer);
        w.resolve(msg);
        return;
      }
    }
    queue.push(msg);
  });

  const openPromise = new Promise((resolve, reject) => {
    ws.addEventListener('open', () => resolve(), { once: true });
    ws.addEventListener('error', (err) => reject(err), { once: true });
  });

  function send(obj) {
    ws.send(JSON.stringify(obj));
  }

  function waitFor(predicate, timeoutMs = 4000, label = 'message') {
    for (let i = 0; i < queue.length; i++) {
      if (predicate(queue[i])) {
        const [found] = queue.splice(i, 1);
        return Promise.resolve(found);
      }
    }
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        const idx = waiters.indexOf(entry);
        if (idx >= 0) waiters.splice(idx, 1);
        reject(new Error(`Timed out waiting for ${label}`));
      }, timeoutMs);
      const entry = { predicate, resolve, reject, timer };
      waiters.push(entry);
    });
  }

  function close() {
    if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
      ws.close();
    }
  }

  return { ws, ready: openPromise, send, waitFor, close };
}

async function startTestServer() {
  const app = createAppServer({
    port: 0,
    countdownMs: 60,
    sprintDurationMs: 400,
    disconnectGraceMs: 250,
    lobbyDisconnectGraceMs: 120,
    tickIntervalMs: 100,
  });
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  const addr = app.server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  const wsUrl = `ws://127.0.0.1:${addr.port}`;
  return { app, baseUrl, wsUrl };
}

test('HTTP server serves static assets, health endpoint, and blocks path traversal', async () => {
  const { app, baseUrl } = await startTestServer();
  try {
    const htmlRes = await fetch(`${baseUrl}/`);
    assert.equal(htmlRes.status, 200);
    assert.match(htmlRes.headers.get('content-type') || '', /text\/html/);
    const html = await htmlRes.text();
    assert.match(html, /聚会游乐场/);

    const coverRes = await fetch(`${baseUrl}/assets/covers/stuckonme.svg`);
    assert.equal(coverRes.status, 200);
    assert.match(coverRes.headers.get('content-type') || '', /image\/svg\+xml/);

    const cardRes = await fetch(`${baseUrl}/assets/cards/animals/01.svg`);
    assert.equal(cardRes.status, 200);
    assert.match(cardRes.headers.get('content-type') || '', /image\/svg\+xml/);

    const dgCoverRes = await fetch(`${baseUrl}/assets/covers/drawguess.svg`);
    assert.equal(dgCoverRes.status, 200);
    assert.match(dgCoverRes.headers.get('content-type') || '', /image\/svg\+xml/);

    const cssRes = await fetch(`${baseUrl}/css/style.css`);
    assert.equal(cssRes.status, 200);
    assert.match(cssRes.headers.get('content-type') || '', /text\/css/);

    const jsRes = await fetch(`${baseUrl}/js/app.js`);
    assert.equal(jsRes.status, 200);
    assert.match(jsRes.headers.get('content-type') || '', /javascript/);

    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.ok, true);
    assert.equal(health.rooms, 0);

    const traversal = await fetch(`${baseUrl}/%2e%2e/package.json`);
    assert.ok(traversal.status === 403 || traversal.status === 404);
  } finally {
    await app.close();
  }
});

test('supports up to 6 players, rejects 7th, and handles shared-board race condition atomically', async () => {
  const { app, wsUrl } = await startTestServer();
  const clients = [];
  try {
    for (let i = 0; i < 7; i++) {
      const c = createWsHelper(wsUrl);
      await c.ready;
      clients.push(c);
    }

    const host = clients[0];
    host.send({ type: 'create_room', nickname: '房主', avatar: '🦊' });
    const hostWelcome = await host.waitFor((m) => m.type === 'welcome', 2000, 'host welcome');
    const roomCode = hostWelcome.room.code;
    assert.equal(roomCode.length, 4);

    // Join 5 more friends (total 6)
    for (let i = 1; i < 6; i++) {
      clients[i].send({ type: 'join_room', roomCode, nickname: `好友${i}` });
      const w = await clients[i].waitFor((m) => m.type === 'welcome', 2000, `p${i} welcome`);
      assert.equal(w.room.players.length, i + 1);
    }

    // Verify unique colors across all 6 players
    const latestUpdate = await host.waitFor(
      (m) => m.type === 'room_update' && m.room.players.length === 6,
      2000,
      '6 players room_update',
    );
    const colors = new Set(latestUpdate.room.players.map((p) => p.color));
    assert.equal(colors.size, 6);

    // 7th player must be rejected with ROOM_FULL
    clients[6].send({ type: 'join_room', roomCode, nickname: '多余玩家' });
    const err = await clients[6].waitFor((m) => m.type === 'error', 2000, 'ROOM_FULL');
    assert.equal(err.code, 'ROOM_FULL');

    // Ready players 1..5
    for (let i = 1; i < 6; i++) {
      clients[i].send({ type: 'toggle_ready' });
    }
    await host.waitFor(
      (m) => m.type === 'room_update' && m.room.players.every((p) => p.ready),
      2000,
      'all ready',
    );

    // Host starts game in shared mode
    host.send({ type: 'start_game' });
    const countdown = await host.waitFor((m) => m.type === 'game_countdown', 2000, 'countdown');
    assert.equal(countdown.settings.mode, 'shared');
    await Promise.all(
      clients.slice(0, 6).map((c) => c.waitFor((m) => m.type === 'game_start', 2000, 'game_start')),
    );

    // Two players attempt the exact same valid pair simultaneously
    const pair = findAnyValidPair(countdown.board);
    assert.ok(pair);
    clients[0].send({ type: 'attempt_match', r1: pair.r1, c1: pair.c1, r2: pair.r2, c2: pair.c2 });
    clients[1].send({ type: 'attempt_match', r1: pair.r1, c1: pair.c1, r2: pair.r2, c2: pair.c2 });

    // All 6 receive exactly one match_success
    const success = await clients[5].waitFor((m) => m.type === 'match_success', 2000, 'match_success');
    assert.equal(success.boardScope, 'shared');
    assert.equal(success.scoreDelta, 100);

    // The losing player receives match_rejected
    const rejected = await clients[1].waitFor(
      (m) => m.type === 'match_rejected',
      2000,
      'match_rejected',
    );
    assert.equal(rejected.r1, pair.r1);

    // Request hint decrements hintsLeft
    host.send({ type: 'request_hint' });
    const hint = await host.waitFor((m) => m.type === 'hint_result', 2000, 'hint_result');
    assert.ok(hint.pair);
    assert.equal(hint.hintsLeft, 2);
  } finally {
    clients.forEach((c) => c.close());
    await app.close();
  }
});

test('race mode gives identical boards and independent clearing', async () => {
  const { app, wsUrl } = await startTestServer();
  const c1 = createWsHelper(wsUrl);
  const c2 = createWsHelper(wsUrl);
  try {
    await Promise.all([c1.ready, c2.ready]);
    c1.send({ type: 'create_room', nickname: '甲' });
    const w1 = await c1.waitFor((m) => m.type === 'welcome');
    const code = w1.room.code;

    c1.send({
      type: 'update_settings',
      settings: { mode: 'race', boardSize: 'small' },
    });
    await c1.waitFor((m) => m.type === 'room_update' && m.room.settings.mode === 'race');

    c2.send({ type: 'join_room', roomCode: code, nickname: '乙' });
    await c2.waitFor((m) => m.type === 'welcome');
    c2.send({ type: 'toggle_ready' });
    await c1.waitFor((m) => m.type === 'room_update' && m.room.players.every((p) => p.ready));

    c1.send({ type: 'start_game' });
    const cd1 = await c1.waitFor((m) => m.type === 'game_countdown');
    const cd2 = await c2.waitFor((m) => m.type === 'game_countdown');
    assert.deepEqual(cd1.board, cd2.board);
    assert.equal(cd1.rows, 6);
    assert.equal(cd1.cols, 10);

    await Promise.all([
      c1.waitFor((m) => m.type === 'game_start'),
      c2.waitFor((m) => m.type === 'game_start'),
    ]);

    const pair = findAnyValidPair(cd1.board);
    assert.ok(pair);

    // Player 1 clears a pair
    c1.send({ type: 'attempt_match', r1: pair.r1, c1: pair.c1, r2: pair.r2, c2: pair.c2 });
    const s1 = await c1.waitFor((m) => m.type === 'match_success');
    assert.equal(s1.boardScope, 'self');

    const prog = await c2.waitFor((m) => m.type === 'player_progress' && m.playerId === w1.playerId);
    assert.equal(prog.pairsCleared, 1);

    // Player 2 can STILL clear the exact same pair on their independent board
    c2.send({ type: 'attempt_match', r1: pair.r1, c1: pair.c1, r2: pair.r2, c2: pair.c2 });
    const s2 = await c2.waitFor((m) => m.type === 'match_success');
    assert.equal(s2.boardScope, 'self');
    assert.equal(s2.scoreDelta, 100);
  } finally {
    c1.close();
    c2.close();
    await app.close();
  }
});

test('reconnect restores session and host migration works on leave', async () => {
  const { app, wsUrl } = await startTestServer();
  const c1 = createWsHelper(wsUrl);
  const c2 = createWsHelper(wsUrl);
  let c1Reconnected = null;
  try {
    await Promise.all([c1.ready, c2.ready]);
    c1.send({ type: 'create_room', nickname: '老房主' });
    const w1 = await c1.waitFor((m) => m.type === 'welcome');
    const code = w1.room.code;

    c2.send({ type: 'join_room', roomCode: code, nickname: '二号' });
    const w2 = await c2.waitFor((m) => m.type === 'welcome');

    // Disconnect host temporarily and reconnect with sessionToken
    c1.close();
    await c2.waitFor((m) => m.type === 'room_update' && m.room.players.some((p) => !p.connected));

    c1Reconnected = createWsHelper(wsUrl);
    await c1Reconnected.ready;
    c1Reconnected.send({
      type: 'reconnect',
      roomCode: code,
      sessionToken: w1.sessionToken,
    });
    const rec = await c1Reconnected.waitFor((m) => m.type === 'welcome');
    assert.equal(rec.reconnected, true);
    assert.equal(rec.playerId, w1.playerId);

    // Host explicitly leaves -> host migrates to player 2
    c1Reconnected.send({ type: 'leave_room' });
    const migrated = await c2.waitFor(
      (m) => m.type === 'room_update' && m.room.hostId === w2.playerId,
      2000,
      'host migration',
    );
    assert.equal(migrated.room.players.length, 1);
    assert.equal(migrated.room.players[0].isHost, true);
  } finally {
    c1.close();
    c2.close();
    c1Reconnected?.close();
    await app.close();
  }
});

test('Halli Galli room enforces min 2 players, deals to 6 players, and resolves flips', async () => {
  const { app, wsUrl } = await startTestServer();
  const clients = [];
  try {
    for (let i = 0; i < 6; i++) {
      const c = createWsHelper(wsUrl);
      await c.ready;
      clients.push(c);
    }

    clients[0].send({ type: 'create_room', gameType: 'halligalli', nickname: '铃王' });
    const w0 = await clients[0].waitFor((m) => m.type === 'welcome');
    assert.equal(w0.room.gameType, 'halligalli');
    const code = w0.room.code;

    // Starting alone must fail with NOT_ENOUGH_PLAYERS
    clients[0].send({ type: 'start_game' });
    const tooFew = await clients[0].waitFor((m) => m.type === 'error');
    assert.equal(tooFew.code, 'NOT_ENOUGH_PLAYERS');

    for (let i = 1; i < 6; i++) {
      clients[i].send({ type: 'join_room', roomCode: code, nickname: `玩家${i}` });
      await clients[i].waitFor((m) => m.type === 'welcome');
      clients[i].send({ type: 'toggle_ready' });
    }
    await clients[0].waitFor(
      (m) => m.type === 'room_update' && m.room.players.length === 6 && m.room.players.every((p) => p.ready),
    );

    clients[0].send({ type: 'update_settings', settings: { deckSize: 'double', flipMode: 'manual' } });
    await clients[0].waitFor((m) => m.type === 'room_update' && m.room.settings.deckSize === 'double');

    clients[0].send({ type: 'start_game' });
    const start0 = await clients[0].waitFor((m) => m.type === 'hg_start');
    assert.equal(start0.state.players.length, 6);
    assert.equal(start0.state.activePlayerId, w0.playerId);

    // Host flips first card
    clients[0].send({ type: 'hg_flip' });
    const afterFlip = await clients[5].waitFor((m) => m.type === 'hg_state');
    assert.equal(afterFlip.state.tableCardCount, 1);
    assert.ok(afterFlip.state.players[0].topCard);
  } finally {
    clients.forEach((c) => c.close());
    await app.close();
  }
});

test('Stuck On Me enforces secret card privacy over real WebSockets and finishes match', async () => {
  const { app, wsUrl } = await startTestServer();
  const c1 = createWsHelper(wsUrl);
  const c2 = createWsHelper(wsUrl);
  const c3 = createWsHelper(wsUrl);
  try {
    await Promise.all([c1.ready, c2.ready, c3.ready]);
    c1.send({ type: 'create_room', gameType: 'stuckonme', nickname: '甲' });
    const w1 = await c1.waitFor((m) => m.type === 'welcome');
    assert.equal(w1.room.gameType, 'stuckonme');
    const code = w1.room.code;

    c2.send({ type: 'join_room', roomCode: code, nickname: '乙' });
    const w2 = await c2.waitFor((m) => m.type === 'welcome');
    c3.send({ type: 'join_room', roomCode: code, nickname: '丙' });
    const w3 = await c3.waitFor((m) => m.type === 'welcome');

    c2.send({ type: 'toggle_ready' });
    c3.send({ type: 'toggle_ready' });
    await c1.waitFor((m) => m.type === 'room_update' && m.room.players.every((p) => p.ready));

    c1.send({ type: 'start_game' });
    const [s1, s2, s3] = await Promise.all([
      c1.waitFor((m) => m.type === 'som_start'),
      c2.waitFor((m) => m.type === 'som_start'),
      c3.waitFor((m) => m.type === 'som_start'),
    ]);

    // Verify strict privacy over real WS frames
    assert.equal(s1.state.players.find((p) => p.id === w1.playerId).secretCard, null);
    assert.equal(s2.state.players.find((p) => p.id === w2.playerId).secretCard, null);
    assert.equal(s3.state.players.find((p) => p.id === w3.playerId).secretCard, null);

    // c2 knows c1's card!
    const c1ActualCard = s2.state.players.find((p) => p.id === w1.playerId).secretCard;
    const c2ActualCard = s1.state.players.find((p) => p.id === w2.playerId).secretCard;
    assert.ok(c1ActualCard && c2ActualCard);

    // Ask -> Answer -> Guess flow
    c1.send({ type: 'som_ask', question: '我是动物吗？' });
    await c2.waitFor((m) => m.type === 'som_state' && m.state.phase === 'answer');
    c2.send({ type: 'som_answer', answer: 'yes', note: '挺可爱' });
    await c1.waitFor((m) => m.type === 'som_state' && m.state.phase === 'post_answer');

    // c1 guesses correctly -> rank #1
    c1.send({ type: 'som_guess', cardId: c1ActualCard.id });
    const g1 = await c1.waitFor((m) => m.type === 'som_guess_result');
    assert.equal(g1.correct, true);
    assert.equal(g1.solveRank, 1);

    // c2 guesses correctly -> only c3 left -> game_over
    c2.send({ type: 'som_guess', cardId: c2ActualCard.id });
    const over = await c3.waitFor((m) => m.type === 'game_over');
    assert.equal(over.gameType, 'stuckonme');
    assert.equal(over.reason, 'all_solved');
    assert.equal(over.rankings.length, 3);
    assert.equal(over.rankings[0].id, w1.playerId);
    assert.equal(over.rankings[1].id, w2.playerId);
  } finally {
    c1.close();
    c2.close();
    c3.close();
    await app.close();
  }
});

test('Draw & Guess syncs strokes, redacts secret words, and completes rounds over WebSockets', async () => {
  const app = createAppServer({
    port: 0,
    countdownMs: 60,
    dgChooseMs: 5000,
    dgRoundEndMs: 40,
    dgTickIntervalMs: 1000,
  });
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  const wsUrl = `ws://127.0.0.1:${app.server.address().port}`;
  const c1 = createWsHelper(wsUrl);
  const c2 = createWsHelper(wsUrl);
  const c3 = createWsHelper(wsUrl);
  try {
    await Promise.all([c1.ready, c2.ready, c3.ready]);
    c1.send({ type: 'create_room', gameType: 'drawguess', nickname: '画师' });
    const w1 = await c1.waitFor((m) => m.type === 'welcome');
    assert.equal(w1.room.gameType, 'drawguess');
    const code = w1.room.code;

    c2.send({ type: 'join_room', roomCode: code, nickname: '猜手A' });
    await c2.waitFor((m) => m.type === 'welcome');
    c3.send({ type: 'join_room', roomCode: code, nickname: '猜手B' });
    await c3.waitFor((m) => m.type === 'welcome');

    c2.send({ type: 'toggle_ready' });
    c3.send({ type: 'toggle_ready' });
    await c1.waitFor((m) => m.type === 'room_update' && m.room.players.every((p) => p.ready));

    c1.send({ type: 'start_game' });
    const [s1, s2, s3] = await Promise.all([
      c1.waitFor((m) => m.type === 'dg_start'),
      c2.waitFor((m) => m.type === 'dg_start'),
      c3.waitFor((m) => m.type === 'dg_start'),
    ]);

    assert.equal(s1.state.choices.length, 3);
    assert.equal(s2.state.choices, null);
    assert.equal(s3.state.choices, null);

    const secret = s1.state.choices[0].word;
    c1.send({ type: 'dg_choose_word', word: secret });

    const [d1, d2] = await Promise.all([
      c1.waitFor((m) => m.type === 'dg_state' && m.state.phase === 'drawing'),
      c2.waitFor((m) => m.type === 'dg_state' && m.state.phase === 'drawing'),
    ]);
    assert.equal(d1.state.secretWord, secret);
    assert.equal(d2.state.secretWord, null);

    // Drawer broadcasts stroke to guessers
    c1.send({ type: 'dg_stroke_start', id: 'ws_s1', color: '#FF5A5F', size: 10, x: 0.3, y: 0.4 });
    const strokeEvt = await c2.waitFor((m) => m.type === 'dg_stroke_event' && m.action === 'start');
    assert.equal(strokeEvt.stroke.color, '#FF5A5F');

    // c2 guesses wrong -> shared feed
    c2.send({ type: 'dg_guess', text: '肯定不是这个东西' });
    const wrongFeed = await c3.waitFor((m) => m.type === 'dg_feed_event' && m.entry.kind === 'guess');
    assert.equal(wrongFeed.entry.text, '肯定不是这个东西');

    // c2 guesses exact -> correct feed hides secret word
    c2.send({ type: 'dg_guess', text: secret });
    const okFeed = await c3.waitFor((m) => m.type === 'dg_feed_event' && m.entry.kind === 'correct');
    assert.equal(okFeed.entry.text.includes(secret), false);

    // c3 also guesses -> round ends with reveal
    c3.send({ type: 'dg_guess', text: secret });
    const endState = await c3.waitFor((m) => m.type === 'dg_state' && m.state.phase === 'round_end');
    assert.equal(endState.state.secretWord, secret);
    assert.equal(endState.state.endReason, 'all_guessed');
  } finally {
    c1.close();
    c2.close();
    c3.close();
    await app.close();
  }
});
