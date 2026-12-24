import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createStuckOnMeController,
  dealStuckOnMe,
  parseCustomDeck,
  SOM_DECKS,
} from '../server/games/stuckOnMe.js';

test('SOM_DECKS has 3 decks with 16 unique illustrated SVG cards each', () => {
  for (const key of ['animals', 'foods', 'roles']) {
    const deck = SOM_DECKS[key];
    assert.ok(deck);
    assert.equal(deck.cards.length, 16);
    const ids = new Set(deck.cards.map((c) => c.id));
    assert.equal(ids.size, 16);
    deck.cards.forEach((c) => {
      assert.match(c.img, /\.svg$/);
    });
  }
});

test('parseCustomDeck validates count, trims duplicates, and supports Chinese/English delimiters', () => {
  const bad = parseCustomDeck('甲, 乙, 丙');
  assert.equal(bad.ok, false);
  assert.match(bad.error, /至少需要 6 个/);

  const good = parseCustomDeck('孙悟空，猪八戒, 沙僧\n唐僧; 白龙马、牛魔王, 孙悟空');
  assert.equal(good.ok, true);
  assert.equal(good.cards.length, 6);
  assert.equal(good.cards[0].name, '孙悟空');
});

test('dealStuckOnMe assigns unique cards to every player', () => {
  const dealt = dealStuckOnMe(SOM_DECKS.animals.cards, ['a', 'b', 'c', 'd', 'e', 'f']);
  assert.equal(dealt.size, 6);
  const cardIds = new Set(Array.from(dealt.values()).map((c) => c.id));
  assert.equal(cardIds.size, 6);
});

test('StuckOnMeController strictly redacts own secretCard until solved or game over', () => {
  let finishInfo = null;
  const ctrl = createStuckOnMeController({
    finishRoomGame: (room, reason, rankings) => {
      room.status = 'finished';
      finishInfo = { reason, rankings };
    },
  });

  const makeP = (id, nickname) => ({
    id,
    nickname,
    avatar: '🦊',
    color: '#f00',
    connected: true,
    ws: { send: () => {} },
    som: null,
  });

  const p1 = makeP('p1', '甲');
  const p2 = makeP('p2', '乙');
  const p3 = makeP('p3', '丙');

  const room = {
    status: 'lobby',
    hostId: 'p1',
    settings: { deck: 'animals', customWords: '' },
    players: [p1, p2, p3],
    som: null,
  };

  const started = ctrl.startGame(room);
  assert.equal(started.ok, true);

  // Verify privacy for each player
  for (const viewer of [p1, p2, p3]) {
    const view = ctrl.serializeForPlayer(room, viewer.id);
    for (const p of view.players) {
      if (p.id === viewer.id) {
        assert.equal(p.secretCard, null, `${viewer.id} must NOT see own secret card`);
      } else {
        assert.ok(p.secretCard, `${viewer.id} MUST see ${p.id}'s secret card`);
      }
    }
  }

  // Ask -> Answer -> Wrong guess skips turn
  ctrl.askQuestion(room, p1, '我有四条腿吗？');
  assert.equal(room.som.phase, 'answer');
  ctrl.answerQuestion(room, p2, 'yes', '毛茸茸');
  assert.equal(room.som.phase, 'post_answer');
  assert.equal(room.som.qaLog.length, 1);

  const wrongCard = room.som.poolCards.find((c) => c.id !== p1.som.secretCard.id);
  ctrl.makeGuess(room, p1, wrongCard.id);
  assert.equal(p1.som.wrongGuesses, 1);
  assert.equal(p1.som.solved, false);
  assert.equal(room.som.activePlayerId, 'p2');

  // p2 guesses right -> rank 1, sees own card now
  ctrl.makeGuess(room, p2, p2.som.secretCard.id);
  assert.equal(p2.som.solved, true);
  assert.equal(p2.som.solveRank, 1);
  const p2View = ctrl.serializeForPlayer(room, 'p2');
  assert.ok(p2View.players.find((p) => p.id === 'p2').secretCard);
  assert.equal(finishInfo, null);

  // p3 guesses right -> only p1 left unsolved -> game ends automatically
  ctrl.makeGuess(room, p3, p3.som.secretCard.id);
  assert.ok(finishInfo);
  assert.equal(finishInfo.reason, 'all_solved');
  assert.equal(finishInfo.rankings[0].id, 'p2');
  assert.equal(finishInfo.rankings[1].id, 'p3');
  assert.equal(finishInfo.rankings[2].id, 'p1');
});
