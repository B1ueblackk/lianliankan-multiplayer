export const FRUITS = [
  { key: 'strawberry', emoji: '🍓', label: '草莓', color: '#FF4D6D' },
  { key: 'banana', emoji: '🍌', label: '香蕉', color: '#F5B700' },
  { key: 'lemon', emoji: '🍋', label: '柠檬', color: '#84CC16' },
  { key: 'grape', emoji: '🍇', label: '葡萄', color: '#8B5CF6' },
];

const COUNT_DISTRIBUTION = [
  { count: 1, copies: 5 },
  { count: 2, copies: 3 },
  { count: 3, copies: 3 },
  { count: 4, copies: 2 },
  { count: 5, copies: 1 },
];

const FLIP_INTERVALS = {
  auto5: 5000,
  auto3: 3000,
  manual: 0,
};

function shuffleInPlace(arr, rng = Math.random) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function createHalliGalliDeck(doubleDeck = false, rng = Math.random) {
  const deck = [];
  const sets = doubleDeck ? 2 : 1;
  let seq = 1;

  for (let s = 0; s < sets; s++) {
    for (const fruit of FRUITS) {
      for (const { count, copies } of COUNT_DISTRIBUTION) {
        for (let c = 0; c < copies; c++) {
          deck.push({
            id: `hg_${seq++}`,
            fruit: fruit.key,
            count,
          });
        }
      }
    }
  }

  return shuffleInPlace(deck, rng);
}

export function computeFruitTotals(players) {
  const totals = {
    strawberry: 0,
    banana: 0,
    lemon: 0,
    grape: 0,
  };
  for (const p of players) {
    if (!p.hg || p.hg.eliminated) continue;
    const discard = p.hg.discardPile;
    if (!discard || discard.length === 0) continue;
    const top = discard[discard.length - 1];
    if (top && Object.prototype.hasOwnProperty.call(totals, top.fruit)) {
      totals[top.fruit] += top.count;
    }
  }
  return totals;
}

export function hasFruitSumFive(totals) {
  const matched = [];
  for (const fruit of FRUITS) {
    if (totals[fruit.key] === 5) {
      matched.push(fruit.key);
    }
  }
  return matched;
}

function totalCardsOf(player) {
  if (!player.hg) return 0;
  return player.hg.drawPile.length + player.hg.discardPile.length;
}

export function createHalliGalliController({
  broadcast,
  finishRoomGame,
  bellLockMs = 1500,
  flipIntervals = FLIP_INTERVALS,
}) {
  function clearTimer(room) {
    if (room.hg?.autoFlipTimer) {
      clearTimeout(room.hg.autoFlipTimer);
      room.hg.autoFlipTimer = null;
    }
  }

  function findNextFlippablePlayer(room, fromPlayerId) {
    const n = room.players.length;
    if (n === 0) return null;
    const startIdx = Math.max(0, room.players.findIndex((p) => p.id === fromPlayerId));
    for (let offset = 1; offset <= n; offset++) {
      const candidate = room.players[(startIdx + offset) % n];
      if (!candidate.hg.eliminated && candidate.hg.drawPile.length > 0) {
        return candidate;
      }
    }
    return null;
  }

  function getAlivePlayers(room) {
    return room.players.filter((p) => p.hg && !p.hg.eliminated);
  }

  function getTableCardCount(room) {
    let sum = 0;
    for (const p of room.players) {
      if (p.hg) sum += p.hg.discardPile.length;
    }
    return sum;
  }

  function reshuffleAllDiscards(room) {
    let reshuffled = false;
    for (const p of getAlivePlayers(room)) {
      if (p.hg.drawPile.length === 0 && p.hg.discardPile.length > 0) {
        p.hg.drawPile = shuffleInPlace(p.hg.discardPile.slice());
        p.hg.discardPile = [];
        reshuffled = true;
      }
    }
    return reshuffled;
  }

  function serializeState(room) {
    const totals = computeFruitTotals(room.players);
    return {
      deckSize: room.settings.deckSize || 'standard',
      flipMode: room.settings.flipMode || 'auto5',
      activePlayerId: room.hg?.activePlayerId || null,
      flipDeadlineAt: room.hg?.flipDeadlineAt || null,
      bellLockUntil: room.hg?.bellLockUntil || 0,
      bellLocked: Boolean(room.hg && Date.now() < room.hg.bellLockUntil),
      tableCardCount: getTableCardCount(room),
      fruitTotals: totals,
      lastEvent: room.hg?.lastEvent || null,
      players: room.players.map((p) => {
        const discard = p.hg?.discardPile || [];
        return {
          id: p.id,
          nickname: p.nickname,
          avatar: p.avatar,
          color: p.color,
          isHost: p.id === room.hostId,
          connected: Boolean(p.connected),
          drawCount: p.hg?.drawPile?.length || 0,
          discardCount: discard.length,
          totalCards: totalCardsOf(p),
          topCard: discard.length > 0 ? discard[discard.length - 1] : null,
          eliminated: Boolean(p.hg?.eliminated),
          bellsWon: p.hg?.bellsWon || 0,
          bellsWrong: p.hg?.bellsWrong || 0,
          cardsFlipped: p.hg?.cardsFlipped || 0,
        };
      }),
    };
  }

  function computeRankings(room) {
    const list = room.players.map((p) => ({
      id: p.id,
      nickname: p.nickname,
      avatar: p.avatar,
      color: p.color,
      totalCards: totalCardsOf(p),
      bellsWon: p.hg?.bellsWon || 0,
      bellsWrong: p.hg?.bellsWrong || 0,
      cardsFlipped: p.hg?.cardsFlipped || 0,
      eliminated: Boolean(p.hg?.eliminated),
    }));
    list.sort((a, b) => {
      if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
      if (b.totalCards !== a.totalCards) return b.totalCards - a.totalCards;
      if (b.bellsWon !== a.bellsWon) return b.bellsWon - a.bellsWon;
      return a.bellsWrong - b.bellsWrong;
    });
    return list.map((p, i) => ({ ...p, rank: i + 1 }));
  }

  function scheduleAutoFlip(room, delayOverrideMs = null) {
    clearTimer(room);
    if (room.status !== 'playing') return;
    const mode = room.settings.flipMode || 'auto5';
    const baseMs = flipIntervals[mode] ?? 5000;
    if (baseMs <= 0) {
      room.hg.flipDeadlineAt = null;
      return;
    }

    const active = room.players.find((p) => p.id === room.hg.activePlayerId);
    if (!active || active.hg.eliminated || active.hg.drawPile.length === 0) {
      room.hg.flipDeadlineAt = null;
      return;
    }

    const waitMs = delayOverrideMs !== null ? delayOverrideMs : baseMs;
    room.hg.flipDeadlineAt = Date.now() + waitMs;
    room.hg.autoFlipTimer = setTimeout(() => {
      room.hg.autoFlipTimer = null;
      if (room.status !== 'playing') return;
      const current = room.players.find((p) => p.id === room.hg.activePlayerId);
      if (current && !current.hg.eliminated && current.hg.drawPile.length > 0) {
        flipCard(room, current, { isAuto: true });
      }
    }, waitMs);
    room.hg.autoFlipTimer.unref?.();
  }

  function broadcastState(room, eventType = 'hg_state') {
    broadcast(room, {
      type: eventType,
      state: serializeState(room),
    });
  }

  function startGame(room) {
    clearTimer(room);
    const doubleDeck = room.settings.deckSize === 'double';
    const deck = createHalliGalliDeck(doubleDeck);
    const playerCount = room.players.length;

    room.players.forEach((p) => {
      p.hg = {
        drawPile: [],
        discardPile: [],
        eliminated: false,
        bellsWon: 0,
        bellsWrong: 0,
        cardsFlipped: 0,
      };
    });

    deck.forEach((card, i) => {
      room.players[i % playerCount].hg.drawPile.push(card);
    });

    room.status = 'playing';
    room.startedAt = Date.now();
    room.endedAt = null;
    room.hg = {
      activePlayerId: room.players[0].id,
      flipDeadlineAt: null,
      autoFlipTimer: null,
      bellLockUntil: 0,
      lastEvent: {
        kind: 'start',
        text: '游戏开始！任意水果总数凑满 5 个立刻拍铃！',
      },
    };

    scheduleAutoFlip(room);
    broadcast(room, {
      type: 'hg_start',
      state: serializeState(room),
    });
    return { ok: true };
  }

  function flipCard(room, player, { isAuto = false } = {}) {
    if (room.status !== 'playing' || !room.hg || !player.hg) return;
    if (player.hg.eliminated) return;
    if (Date.now() < room.hg.bellLockUntil) return;
    if (room.hg.activePlayerId !== player.id) {
      player.ws?.send({ type: 'error', code: 'NOT_YOUR_TURN', message: '还没轮到你翻牌' });
      return;
    }

    if (player.hg.drawPile.length === 0) {
      const next = findNextFlippablePlayer(room, player.id);
      if (next) {
        room.hg.activePlayerId = next.id;
        scheduleAutoFlip(room);
        broadcastState(room);
      }
      return;
    }

    clearTimer(room);
    const card = player.hg.drawPile.pop();
    player.hg.discardPile.push(card);
    player.hg.cardsFlipped += 1;

    const fruitInfo = FRUITS.find((f) => f.key === card.fruit);
    let eventText = `${player.nickname} 翻出了 ${card.count} 个${fruitInfo?.label || '水果'}${fruitInfo?.emoji || ''}`;
    if (isAuto) eventText = `⏱ ${eventText}`;

    // Advance turn to next alive player with draw cards
    let next = findNextFlippablePlayer(room, player.id);
    if (!next) {
      const totals = computeFruitTotals(room.players);
      if (hasFruitSumFive(totals).length === 0) {
        const didReshuffle = reshuffleAllDiscards(room);
        if (didReshuffle) {
          eventText += ' · 全员手牌已空，自动回收桌面牌重洗！';
          next = findNextFlippablePlayer(room, player.id);
        }
      }
    }

    room.hg.activePlayerId = next ? next.id : null;
    room.hg.lastEvent = {
      kind: 'flip',
      playerId: player.id,
      card,
      isAuto,
      text: eventText,
    };

    if (room.hg.activePlayerId) {
      scheduleAutoFlip(room);
    } else {
      room.hg.flipDeadlineAt = null;
    }
    broadcastState(room);
  }

  function ringBell(room, player) {
    if (room.status !== 'playing' || !room.hg || !player.hg) return;
    if (player.hg.eliminated) return;

    const now = Date.now();
    if (now < room.hg.bellLockUntil) {
      player.ws?.send({
        type: 'hg_ring_late',
        message: '慢了一步，刚才已经有人拍过铃啦！',
      });
      return;
    }

    clearTimer(room);
    room.hg.bellLockUntil = now + bellLockMs;

    const totals = computeFruitTotals(room.players);
    const matching = hasFruitSumFive(totals);

    if (matching.length > 0) {
      // Collect every discard card on the table
      const collected = [];
      for (const p of room.players) {
        if (!p.hg) continue;
        while (p.hg.discardPile.length > 0) {
          collected.push(p.hg.discardPile.pop());
        }
      }
      shuffleInPlace(collected);
      player.hg.drawPile = collected.concat(player.hg.drawPile);
      player.hg.bellsWon += 1;

      const eliminatedNow = [];
      for (const p of room.players) {
        if (!p.hg.eliminated && totalCardsOf(p) === 0) {
          p.hg.eliminated = true;
          eliminatedNow.push(p.nickname);
        }
      }

      const labels = matching
        .map((k) => {
          const f = FRUITS.find((item) => item.key === k);
          return `${f?.emoji || ''}${f?.label || k}`;
        })
        .join(' / ');

      const text = `🔔 ${player.nickname} 拍铃成功！（${labels} 正好 5 个，收走 ${collected.length} 张牌）${
        eliminatedNow.length ? ` · ${eliminatedNow.join('、')} 出局` : ''
      }`;
      room.hg.lastEvent = {
        kind: 'bell_win',
        playerId: player.id,
        matchingFruits: matching,
        wonCount: collected.length,
        text,
      };

      const alive = getAlivePlayers(room);
      if (alive.length <= 1) {
        const rankings = computeRankings(room);
        broadcast(room, {
          type: 'hg_bell_result',
          success: true,
          playerId: player.id,
          nickname: player.nickname,
          matchingFruits: matching,
          wonCount: collected.length,
          state: serializeState(room),
        });
        finishRoomGame(room, 'last_standing', rankings);
        return;
      }

      room.hg.activePlayerId =
        !player.hg.eliminated && player.hg.drawPile.length > 0
          ? player.id
          : findNextFlippablePlayer(room, player.id)?.id || alive[0].id;

      broadcast(room, {
        type: 'hg_bell_result',
        success: true,
        playerId: player.id,
        nickname: player.nickname,
        matchingFruits: matching,
        wonCount: collected.length,
        state: serializeState(room),
      });

      const baseMs = flipIntervals[room.settings.flipMode || 'auto5'] ?? 5000;
      if (baseMs > 0) {
        scheduleAutoFlip(room, bellLockMs + baseMs);
      }
      return;
    }

    // Wrong bell: pay 1 card to every other alive player
    player.hg.bellsWrong += 1;
    const others = getAlivePlayers(room).filter((p) => p.id !== player.id);
    let paidCount = 0;

    for (const target of others) {
      let card = null;
      if (player.hg.drawPile.length > 0) {
        card = player.hg.drawPile.shift();
      } else if (player.hg.discardPile.length > 0) {
        card = player.hg.discardPile.shift();
      }
      if (!card) break;
      target.hg.drawPile.unshift(card);
      paidCount += 1;
    }

    let eliminatedSelf = false;
    if (totalCardsOf(player) === 0) {
      player.hg.eliminated = true;
      eliminatedSelf = true;
    }

    const text = `❌ ${player.nickname} 拍错了！场上没有凑满 5 个的水果，赔出 ${paidCount} 张牌${
      eliminatedSelf ? ' 并出局！' : ''
    }`;
    room.hg.lastEvent = {
      kind: 'bell_wrong',
      playerId: player.id,
      paidCount,
      eliminated: eliminatedSelf,
      text,
    };

    const alive = getAlivePlayers(room);
    if (alive.length <= 1) {
      const rankings = computeRankings(room);
      broadcast(room, {
        type: 'hg_bell_result',
        success: false,
        playerId: player.id,
        nickname: player.nickname,
        paidCount,
        eliminated: eliminatedSelf,
        state: serializeState(room),
      });
      finishRoomGame(room, 'last_standing', rankings);
      return;
    }

    // Ensure active player can still flip
    const curActive = room.players.find((p) => p.id === room.hg.activePlayerId);
    if (!curActive || curActive.hg.eliminated || curActive.hg.drawPile.length === 0) {
      const next = findNextFlippablePlayer(room, player.id);
      if (!next) {
        reshuffleAllDiscards(room);
        room.hg.activePlayerId = findNextFlippablePlayer(room, player.id)?.id || alive[0].id;
      } else {
        room.hg.activePlayerId = next.id;
      }
    }

    broadcast(room, {
      type: 'hg_bell_result',
      success: false,
      playerId: player.id,
      nickname: player.nickname,
      paidCount,
      eliminated: eliminatedSelf,
      state: serializeState(room),
    });

    const baseMs = flipIntervals[room.settings.flipMode || 'auto5'] ?? 5000;
    if (baseMs > 0) {
      scheduleAutoFlip(room, bellLockMs + baseMs);
    }
  }

  function handlePlayerRemoved(room, removedPlayerId) {
    if (room.status !== 'playing' || !room.hg) return;
    const alive = getAlivePlayers(room);
    if (alive.length <= 1) {
      clearTimer(room);
      finishRoomGame(room, 'last_standing', computeRankings(room));
      return;
    }
    if (room.hg.activePlayerId === removedPlayerId) {
      const next = findNextFlippablePlayer(room, removedPlayerId) || alive[0];
      room.hg.activePlayerId = next.id;
      scheduleAutoFlip(room);
    }
    broadcastState(room);
  }

  function resetPlayer(player) {
    player.hg = null;
  }

  return {
    startGame,
    flipCard,
    ringBell,
    serializeState,
    computeRankings,
    handlePlayerRemoved,
    resetPlayer,
    cleanup: clearTimer,
  };
}
