export const SOM_DECKS = {
  animals: {
    key: 'animals',
    name: '可爱动物',
    icon: '🐾',
    cards: [
      { id: 'animals_01', name: '熊猫', img: '/assets/cards/animals/01.svg' },
      { id: 'animals_02', name: '柴犬', img: '/assets/cards/animals/02.svg' },
      { id: 'animals_03', name: '猫咪', img: '/assets/cards/animals/03.svg' },
      { id: 'animals_04', name: '狐狸', img: '/assets/cards/animals/04.svg' },
      { id: 'animals_05', name: '企鹅', img: '/assets/cards/animals/05.svg' },
      { id: 'animals_06', name: '考拉', img: '/assets/cards/animals/06.svg' },
      { id: 'animals_07', name: '长颈鹿', img: '/assets/cards/animals/07.svg' },
      { id: 'animals_08', name: '河马', img: '/assets/cards/animals/08.svg' },
      { id: 'animals_09', name: '刺猬', img: '/assets/cards/animals/09.svg' },
      { id: 'animals_10', name: '小白兔', img: '/assets/cards/animals/10.svg' },
      { id: 'animals_11', name: '小老虎', img: '/assets/cards/animals/11.svg' },
      { id: 'animals_12', name: '猫头鹰', img: '/assets/cards/animals/12.svg' },
      { id: 'animals_13', name: '海豚', img: '/assets/cards/animals/13.svg' },
      { id: 'animals_14', name: '章鱼', img: '/assets/cards/animals/14.svg' },
      { id: 'animals_15', name: '小青蛙', img: '/assets/cards/animals/15.svg' },
      { id: 'animals_16', name: '独角兽', img: '/assets/cards/animals/16.svg' },
    ],
  },
  foods: {
    key: 'foods',
    name: '美食派对',
    icon: '🍔',
    cards: [
      { id: 'foods_01', name: '汉堡', img: '/assets/cards/foods/01.svg' },
      { id: 'foods_02', name: '拉面', img: '/assets/cards/foods/02.svg' },
      { id: 'foods_03', name: '寿司', img: '/assets/cards/foods/03.svg' },
      { id: 'foods_04', name: '披萨', img: '/assets/cards/foods/04.svg' },
      { id: 'foods_05', name: '火锅', img: '/assets/cards/foods/05.svg' },
      { id: 'foods_06', name: '珍珠奶茶', img: '/assets/cards/foods/06.svg' },
      { id: 'foods_07', name: '草莓蛋糕', img: '/assets/cards/foods/07.svg' },
      { id: 'foods_08', name: '甜甜圈', img: '/assets/cards/foods/08.svg' },
      { id: 'foods_09', name: '冰淇淋', img: '/assets/cards/foods/09.svg' },
      { id: 'foods_10', name: '小笼包', img: '/assets/cards/foods/10.svg' },
      { id: 'foods_11', name: '炸鸡腿', img: '/assets/cards/foods/11.svg' },
      { id: 'foods_12', name: '牛角包', img: '/assets/cards/foods/12.svg' },
      { id: 'foods_13', name: '西瓜', img: '/assets/cards/foods/13.svg' },
      { id: 'foods_14', name: '牛油果', img: '/assets/cards/foods/14.svg' },
      { id: 'foods_15', name: '马卡龙', img: '/assets/cards/foods/15.svg' },
      { id: 'foods_16', name: '薯条', img: '/assets/cards/foods/16.svg' },
    ],
  },
  roles: {
    key: 'roles',
    name: '职业角色',
    icon: '🎭',
    cards: [
      { id: 'roles_01', name: '宇航员', img: '/assets/cards/roles/01.svg' },
      { id: 'roles_02', name: '厨师', img: '/assets/cards/roles/02.svg' },
      { id: 'roles_03', name: '医生', img: '/assets/cards/roles/03.svg' },
      { id: 'roles_04', name: '消防员', img: '/assets/cards/roles/04.svg' },
      { id: 'roles_05', name: '程序员', img: '/assets/cards/roles/05.svg' },
      { id: 'roles_06', name: '侦探', img: '/assets/cards/roles/06.svg' },
      { id: 'roles_07', name: '海盗', img: '/assets/cards/roles/07.svg' },
      { id: 'roles_08', name: '魔法师', img: '/assets/cards/roles/08.svg' },
      { id: 'roles_09', name: '画家', img: '/assets/cards/roles/09.svg' },
      { id: 'roles_10', name: '音乐家', img: '/assets/cards/roles/10.svg' },
      { id: 'roles_11', name: '飞行员', img: '/assets/cards/roles/11.svg' },
      { id: 'roles_12', name: '科学家', img: '/assets/cards/roles/12.svg' },
      { id: 'roles_13', name: '老师', img: '/assets/cards/roles/13.svg' },
      { id: 'roles_14', name: '忍者', img: '/assets/cards/roles/14.svg' },
      { id: 'roles_15', name: '国王', img: '/assets/cards/roles/15.svg' },
      { id: 'roles_16', name: '机器人', img: '/assets/cards/roles/16.svg' },
    ],
  },
};

const CUSTOM_PALETTE = [
  '#FFE5E7', '#E0F2FE', '#DCFCE7', '#FEF3C7', '#F3E8FF', '#FCE7F3',
  '#FFEDD5', '#E0E7FF', '#CCFBF1', '#ECFCCB',
];

const VALID_ANSWERS = new Set(['yes', 'no', 'unsure']);

function shuffleCopy(arr, rng = Math.random) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export function parseCustomDeck(rawText) {
  const parts = String(rawText ?? '')
    .split(/[\r\n,，、;；]+/)
    .map((s) => s.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 12))
    .filter(Boolean);

  const unique = [];
  const seen = new Set();
  for (const name of parts) {
    if (!seen.has(name)) {
      seen.add(name);
      unique.push(name);
    }
    if (unique.length >= 30) break;
  }

  if (unique.length < 6) {
    return {
      ok: false,
      cards: [],
      error: `自定义词库至少需要 6 个不重复词语（当前 ${unique.length} 个）`,
    };
  }

  const cards = unique.map((name, i) => ({
    id: `custom_${String(i + 1).padStart(2, '0')}`,
    name,
    img: null,
    tint: CUSTOM_PALETTE[i % CUSTOM_PALETTE.length],
  }));
  return { ok: true, cards, error: null };
}

export function dealStuckOnMe(deckCards, playerIds, rng = Math.random) {
  if (!Array.isArray(deckCards) || deckCards.length < playerIds.length) {
    throw new Error('Deck has fewer cards than players');
  }
  const shuffled = shuffleCopy(deckCards, rng);
  const dealt = new Map();
  playerIds.forEach((pid, idx) => {
    dealt.set(pid, shuffled[idx]);
  });
  return dealt;
}

export function createStuckOnMeController({ finishRoomGame }) {
  function findNextUnsolved(room, fromPlayerId) {
    const n = room.players.length;
    if (n === 0) return null;
    const startIdx = Math.max(0, room.players.findIndex((p) => p.id === fromPlayerId));
    for (let offset = 1; offset <= n; offset++) {
      const candidate = room.players[(startIdx + offset) % n];
      if (!candidate.som?.solved) return candidate;
    }
    return null;
  }

  function findTargetPlayer(room, askerId) {
    const n = room.players.length;
    if (n <= 1) return null;
    const startIdx = Math.max(0, room.players.findIndex((p) => p.id === askerId));
    // First prefer connected clockwise neighbor
    for (let offset = 1; offset < n; offset++) {
      const candidate = room.players[(startIdx + offset) % n];
      if (candidate.connected) return candidate;
    }
    return room.players[(startIdx + 1) % n];
  }

  function getUnsolvedPlayers(room) {
    return room.players.filter((p) => p.som && !p.som.solved);
  }

  function serializeForPlayer(room, viewerId) {
    const revealAll = room.status === 'finished';
    return {
      deckKey: room.som?.deckKey || 'animals',
      deckName: room.som?.deckName || '可爱动物',
      deckIcon: room.som?.deckIcon || '🐾',
      poolCards: room.som?.poolCards || [],
      round: room.som?.round || 1,
      phase: room.som?.phase || 'ask',
      activePlayerId: room.som?.activePlayerId || null,
      targetPlayerId: room.som?.targetPlayerId || null,
      currentQA: room.som?.currentQA || null,
      qaLog: room.som?.qaLog || [],
      lastEvent: room.som?.lastEvent || null,
      players: room.players.map((p) => {
        const isSelf = p.id === viewerId;
        const canSeeSecret = revealAll || !isSelf || Boolean(p.som?.solved);
        return {
          id: p.id,
          nickname: p.nickname,
          avatar: p.avatar,
          color: p.color,
          isHost: p.id === room.hostId,
          connected: Boolean(p.connected),
          solved: Boolean(p.som?.solved),
          solveRank: p.som?.solveRank || null,
          wrongGuesses: p.som?.wrongGuesses || 0,
          secretCard: canSeeSecret ? p.som?.secretCard || null : null,
        };
      }),
    };
  }

  function sendStateToAll(room, eventType = 'som_state', extra = {}) {
    for (const p of room.players) {
      if (p.connected && p.ws) {
        p.ws.send({
          type: eventType,
          ...extra,
          state: serializeForPlayer(room, p.id),
        });
      }
    }
  }

  function computeRankings(room) {
    const list = room.players.map((p) => ({
      id: p.id,
      nickname: p.nickname,
      avatar: p.avatar,
      color: p.color,
      solved: Boolean(p.som?.solved),
      solveRank: p.som?.solveRank || null,
      wrongGuesses: p.som?.wrongGuesses || 0,
      secretCard: p.som?.secretCard || null,
    }));
    list.sort((a, b) => {
      const aDone = a.solveRank !== null;
      const bDone = b.solveRank !== null;
      if (aDone !== bDone) return aDone ? -1 : 1;
      if (aDone && bDone) return a.solveRank - b.solveRank;
      return a.wrongGuesses - b.wrongGuesses;
    });
    return list.map((p, i) => ({ ...p, rank: i + 1 }));
  }

  function advanceTurn(room) {
    const nextAsker = findNextUnsolved(room, room.som.activePlayerId);
    if (!nextAsker) return;
    const prevIdx = room.players.findIndex((p) => p.id === room.som.activePlayerId);
    const nextIdx = room.players.findIndex((p) => p.id === nextAsker.id);
    if (nextIdx <= prevIdx) {
      room.som.round += 1;
    }
    room.som.activePlayerId = nextAsker.id;
    room.som.targetPlayerId = findTargetPlayer(room, nextAsker.id)?.id || null;
    room.som.phase = 'ask';
    room.som.currentQA = null;
  }

  function startGame(room) {
    const deckKey = room.settings.deck || 'animals';
    let deckMeta;
    let poolCards;

    if (deckKey === 'custom') {
      const parsed = parseCustomDeck(room.settings.customWords);
      if (!parsed.ok) {
        return { ok: false, code: 'INVALID_DECK', message: parsed.error };
      }
      deckMeta = { key: 'custom', name: '自定义词库', icon: '✏️' };
      poolCards = parsed.cards;
    } else {
      const preset = SOM_DECKS[deckKey] || SOM_DECKS.animals;
      deckMeta = { key: preset.key, name: preset.name, icon: preset.icon };
      poolCards = preset.cards;
    }

    if (poolCards.length < room.players.length) {
      return {
        ok: false,
        code: 'INVALID_DECK',
        message: `牌库至少需要 ${room.players.length} 张牌`,
      };
    }

    const dealt = dealStuckOnMe(
      poolCards,
      room.players.map((p) => p.id),
    );
    room.players.forEach((p) => {
      p.som = {
        secretCard: dealt.get(p.id),
        solved: false,
        solveRank: null,
        solvedAt: null,
        wrongGuesses: 0,
      };
    });

    const firstAsker = room.players[0];
    const firstTarget = findTargetPlayer(room, firstAsker.id);

    room.status = 'playing';
    room.startedAt = Date.now();
    room.endedAt = null;
    room.som = {
      deckKey: deckMeta.key,
      deckName: deckMeta.name,
      deckIcon: deckMeta.icon,
      poolCards,
      round: 1,
      phase: 'ask',
      activePlayerId: firstAsker.id,
      targetPlayerId: firstTarget ? firstTarget.id : null,
      currentQA: null,
      qaLog: [],
      nextSolveRank: 1,
      lastEvent: {
        kind: 'start',
        text: `已发牌！轮到 ${firstAsker.nickname} 向 ${firstTarget?.nickname || '下家'} 提问`,
      },
    };

    sendStateToAll(room, 'som_start');
    return { ok: true };
  }

  function askQuestion(room, player, rawQuestion) {
    if (room.status !== 'playing' || !room.som) return;
    if (room.som.activePlayerId !== player.id || room.som.phase !== 'ask') {
      player.ws?.send({ type: 'error', code: 'NOT_YOUR_TURN', message: '现在不是你的提问回合' });
      return;
    }

    const question = String(rawQuestion ?? '')
      .replace(/[\u0000-\u001f\u007f]/g, '')
      .trim()
      .slice(0, 100);
    if (!question) {
      player.ws?.send({ type: 'error', code: 'EMPTY_QUESTION', message: '请输入你想问的问题' });
      return;
    }

    const target = room.players.find((p) => p.id === room.som.targetPlayerId);
    room.som.currentQA = {
      id: `qa_${Date.now()}_${room.som.qaLog.length + 1}`,
      kind: 'qa',
      round: room.som.round,
      askerId: player.id,
      askerName: player.nickname,
      askerAvatar: player.avatar,
      askerColor: player.color,
      targetId: target?.id || null,
      targetName: target?.nickname || '下家',
      targetAvatar: target?.avatar || '🙂',
      targetColor: target?.color || '#888',
      question,
      answer: null,
      note: '',
      ts: Date.now(),
    };
    room.som.phase = 'answer';
    room.som.lastEvent = {
      kind: 'ask',
      text: `${player.nickname} 提问 ${target?.nickname || '下家'}：「${question}」`,
    };
    sendStateToAll(room);
  }

  function answerQuestion(room, player, rawAnswer, rawNote) {
    if (room.status !== 'playing' || !room.som) return;
    if (room.som.targetPlayerId !== player.id || room.som.phase !== 'answer' || !room.som.currentQA) {
      player.ws?.send({ type: 'error', code: 'NOT_YOUR_TURN', message: '现在不需要你回答' });
      return;
    }
    if (!VALID_ANSWERS.has(rawAnswer)) return;

    const note = String(rawNote ?? '')
      .replace(/[\u0000-\u001f\u007f]/g, '')
      .trim()
      .slice(0, 40);

    room.som.currentQA.answer = rawAnswer;
    room.som.currentQA.note = note;
    room.som.qaLog.push({ ...room.som.currentQA });
    if (room.som.qaLog.length > 80) room.som.qaLog.shift();

    const ansText = rawAnswer === 'yes' ? '✅ 是' : rawAnswer === 'no' ? '❌ 否' : '🤷 不确定';
    room.som.phase = 'post_answer';
    room.som.lastEvent = {
      kind: 'answer',
      text: `${player.nickname} 回答：${ansText}${note ? `（${note}）` : ''}`,
    };
    sendStateToAll(room);
  }

  function passTurn(room, player) {
    if (room.status !== 'playing' || !room.som) return;
    if (room.som.activePlayerId !== player.id) {
      player.ws?.send({ type: 'error', code: 'NOT_YOUR_TURN', message: '还没轮到你' });
      return;
    }
    if (room.som.phase !== 'ask' && room.som.phase !== 'post_answer') return;

    if (room.som.phase === 'ask') {
      const target = room.players.find((p) => p.id === room.som.targetPlayerId);
      room.som.qaLog.push({
        id: `voice_${Date.now()}_${room.som.qaLog.length + 1}`,
        kind: 'voice',
        round: room.som.round,
        askerName: player.nickname,
        askerAvatar: player.avatar,
        askerColor: player.color,
        targetName: target?.nickname || '下家',
        ts: Date.now(),
      });
    }

    advanceTurn(room);
    const nextAsker = room.players.find((p) => p.id === room.som.activePlayerId);
    const nextTarget = room.players.find((p) => p.id === room.som.targetPlayerId);
    room.som.lastEvent = {
      kind: 'turn',
      text: `轮到 ${nextAsker?.nickname || ''} 向 ${nextTarget?.nickname || '下家'} 提问`,
    };
    sendStateToAll(room);
  }

  function makeGuess(room, player, cardId) {
    if (room.status !== 'playing' || !room.som || !player.som) return;
    if (room.som.activePlayerId !== player.id || player.som.solved) {
      player.ws?.send({ type: 'error', code: 'NOT_YOUR_TURN', message: '现在不是你的猜牌回合' });
      return;
    }
    if (room.som.phase !== 'ask' && room.som.phase !== 'post_answer') return;

    const guessed = room.som.poolCards.find((c) => c.id === cardId);
    if (!guessed) {
      player.ws?.send({ type: 'error', code: 'INVALID_CARD', message: '无效的卡牌' });
      return;
    }

    const correct = player.som.secretCard.id === guessed.id;

    if (correct) {
      player.som.solved = true;
      player.som.solveRank = room.som.nextSolveRank++;
      player.som.solvedAt = Date.now();

      room.som.qaLog.push({
        id: `ok_${Date.now()}_${room.som.qaLog.length + 1}`,
        kind: 'guess_right',
        round: room.som.round,
        askerName: player.nickname,
        askerAvatar: player.avatar,
        askerColor: player.color,
        guessedName: guessed.name,
        solveRank: player.som.solveRank,
        ts: Date.now(),
      });

      const unsolved = getUnsolvedPlayers(room);
      room.som.lastEvent = {
        kind: 'guess_right',
        playerId: player.id,
        text: `🎉 ${player.nickname} 猜中了！头牌正是「${guessed.name}」，获得第 ${player.som.solveRank} 名！`,
      };

      if (unsolved.length <= 1) {
        if (unsolved.length === 1) {
          unsolved[0].som.solveRank = room.som.nextSolveRank++;
        }
        const rankings = computeRankings(room);
        sendStateToAll(room, 'som_guess_result', {
          correct: true,
          playerId: player.id,
          nickname: player.nickname,
          guessedCard: guessed,
          solveRank: player.som.solveRank,
        });
        finishRoomGame(room, 'all_solved', rankings);
        return;
      }

      advanceTurn(room);
      sendStateToAll(room, 'som_guess_result', {
        correct: true,
        playerId: player.id,
        nickname: player.nickname,
        guessedCard: guessed,
        solveRank: player.som.solveRank,
      });
      return;
    }

    // Wrong guess: skip turn, continue playing next round
    player.som.wrongGuesses += 1;
    room.som.qaLog.push({
      id: `bad_${Date.now()}_${room.som.qaLog.length + 1}`,
      kind: 'guess_wrong',
      round: room.som.round,
      askerName: player.nickname,
      askerAvatar: player.avatar,
      askerColor: player.color,
      guessedName: guessed.name,
      ts: Date.now(),
    });
    room.som.lastEvent = {
      kind: 'guess_wrong',
      playerId: player.id,
      text: `😅 ${player.nickname} 猜「${guessed.name}」没猜中，跳过本轮，下轮再战！`,
    };

    advanceTurn(room);
    sendStateToAll(room, 'som_guess_result', {
      correct: false,
      playerId: player.id,
      nickname: player.nickname,
      guessedCard: guessed,
    });
  }

  function endEarly(room, player) {
    if (room.status !== 'playing' || !room.som) return;
    if (room.hostId !== player.id) {
      player.ws?.send({ type: 'error', code: 'NOT_HOST', message: '只有房主可以提前揭晓' });
      return;
    }
    const rankings = computeRankings(room);
    finishRoomGame(room, 'revealed', rankings);
  }

  function handlePlayerRemoved(room, removedPlayerId) {
    if (room.status !== 'playing' || !room.som) return;
    const unsolved = getUnsolvedPlayers(room);
    if (room.players.length <= 1 || unsolved.length <= 1) {
      if (unsolved.length === 1) {
        unsolved[0].som.solveRank = room.som.nextSolveRank++;
      }
      finishRoomGame(room, 'all_solved', computeRankings(room));
      return;
    }
    if (room.som.activePlayerId === removedPlayerId) {
      advanceTurn(room);
    } else if (room.som.targetPlayerId === removedPlayerId) {
      room.som.targetPlayerId = findTargetPlayer(room, room.som.activePlayerId)?.id || null;
      if (room.som.phase === 'answer') {
        room.som.phase = 'ask';
        room.som.currentQA = null;
      }
    }
    sendStateToAll(room);
  }

  function resetPlayer(player) {
    player.som = null;
  }

  return {
    startGame,
    askQuestion,
    answerQuestion,
    passTurn,
    makeGuess,
    endEarly,
    serializeForPlayer,
    computeRankings,
    handlePlayerRemoved,
    resetPlayer,
    cleanup: () => {},
  };
}
