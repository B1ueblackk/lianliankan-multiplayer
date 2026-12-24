import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createDrawGuessController,
  DG_WORD_BANKS,
  isCloseGuess,
  maskWord,
  parseCustomDrawWords,
} from '../server/games/drawGuess.js';

test('DG_WORD_BANKS has rich categories and parseCustomDrawWords validates & dedupes', () => {
  assert.ok(DG_WORD_BANKS.animals.words.length >= 30);
  assert.ok(DG_WORD_BANKS.daily.words.length >= 30);
  assert.ok(DG_WORD_BANKS.actions.words.length >= 30);

  const bad = parseCustomDrawWords('熊猫, 熊猫, 火锅');
  assert.equal(bad.ok, false);
  assert.match(bad.error, /至少需要 4 个/);

  const good = parseCustomDrawWords('熊猫，火锅, 吹风机\n打篮球; 熊猫');
  assert.equal(good.ok, true);
  assert.equal(good.words.length, 4);
});

test('maskWord and isCloseGuess work as expected', () => {
  assert.equal(maskWord('长颈鹿', -1), '_ _ _');
  assert.equal(maskWord('长颈鹿', 1), '_ 颈 _');
  assert.equal(maskWord('熊猫', 0), '熊 _');

  assert.equal(isCloseGuess('大熊猫', '熊猫'), true);
  assert.equal(isCloseGuess('长颈猫', '长颈鹿'), true);
  assert.equal(isCloseGuess('熊猫', '熊猫'), false); // exact match isn't "close"
  assert.equal(isCloseGuess('西瓜', '长颈鹿'), false);
});

test('DrawGuessController redacts choices/secret word, tracks strokes, scores guesses, and finishes match', async () => {
  const broadcasts = [];
  let finished = null;
  const ctrl = createDrawGuessController({
    broadcast: (_room, msg) => broadcasts.push(msg),
    finishRoomGame: (room, reason, rankings) => {
      room.status = 'finished';
      finished = { reason, rankings };
    },
    chooseMs: 5000,
    roundEndMs: 25,
    tickIntervalMs: 5000,
  });

  const makeP = (id, nickname) => {
    const sent = [];
    return {
      id,
      nickname,
      avatar: '🎨',
      color: '#f00',
      connected: true,
      sent,
      ws: { send: (m) => sent.push(m) },
      dg: null,
    };
  };

  const p1 = makeP('p1', '甲');
  const p2 = makeP('p2', '乙');
  const room = {
    status: 'lobby',
    hostId: 'p1',
    settings: { category: 'animals', drawTime: 60, roundsPerPlayer: 1, customWords: '' },
    players: [p1, p2],
    dg: null,
  };

  try {
    const started = ctrl.startGame(room);
    assert.equal(started.ok, true);
    assert.equal(room.dg.phase, 'choosing');

    // Privacy check during choosing: drawer gets choices, guesser does NOT
    const dView = ctrl.serializeForPlayer(room, 'p1');
    const gView = ctrl.serializeForPlayer(room, 'p2');
    assert.equal(dView.choices.length, 3);
    assert.equal(gView.choices, null);

    // Drawer picks first word
    const chosen = dView.choices[0].word;
    ctrl.chooseWord(room, p1, chosen);
    assert.equal(room.dg.phase, 'drawing');
    assert.equal(ctrl.serializeForPlayer(room, 'p1').secretWord, chosen);
    assert.equal(ctrl.serializeForPlayer(room, 'p2').secretWord, null);

    // Stroke start/move/undo/clear
    ctrl.strokeStart(room, p1, { id: 's1', color: '#EF4444', size: 8, x: 0.2, y: 0.3 });
    ctrl.strokeMove(room, p1, { id: 's1', points: [[1.5, -0.5], [0.5, 0.5]] });
    assert.equal(room.dg.strokes.length, 1);
    assert.deepEqual(room.dg.strokes[0].points[1], [1, 0]); // clamped!
    ctrl.undoStroke(room, p1);
    assert.equal(room.dg.strokes.length, 0);
    ctrl.strokeStart(room, p1, { id: 's2', color: '#262322', size: 6, x: 0.1, y: 0.1 });
    ctrl.clearCanvas(room, p1);
    assert.equal(room.dg.strokes.length, 0);

    // Exact guess -> both score, feed does NOT leak word, round ends immediately (all_guessed)
    ctrl.submitGuess(room, p2, chosen);
    assert.ok(p2.dg.score >= 150);
    assert.equal(p1.dg.score, 45);
    assert.equal(room.dg.phase, 'round_end');
    assert.equal(room.dg.endReason, 'all_guessed');
    const correctFeed = broadcasts.find((m) => m.type === 'dg_feed_event' && m.entry?.kind === 'correct');
    assert.ok(correctFeed);
    assert.equal(correctFeed.entry.text.includes(chosen), false);

    // Wait for round 2 to start (p2 drawing)
    await new Promise((r) => setTimeout(r, 60));
    assert.equal(room.dg.phase, 'choosing');
    assert.equal(room.dg.drawerId, 'p2');
    const p2Choices = ctrl.serializeForPlayer(room, 'p2').choices;
    ctrl.chooseWord(room, p2, p2Choices[0].word);
    ctrl.submitGuess(room, p1, p2Choices[0].word);

    // Wait for game completion
    await new Promise((r) => setTimeout(r, 60));
    assert.ok(finished);
    assert.equal(finished.reason, 'completed');
    assert.equal(finished.rankings.length, 2);
  } finally {
    ctrl.cleanup(room);
  }
});
