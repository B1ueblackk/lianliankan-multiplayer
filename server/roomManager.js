import crypto from 'node:crypto';
import {
  BOARD_PRESETS,
  calculateMatchScore,
  cloneGrid,
  countRemainingTiles,
  createBoard,
  findAnyValidPair,
  findPath,
  shuffleBoard,
} from './gameEngine.js';

export const MAX_PLAYERS = 6;
export const PLAYER_COLORS = [
  '#FF5A5F',
  '#2D8CFF',
  '#10B981',
  '#F59E0B',
  '#8B5CF6',
  '#EC4899',
];
export const DEFAULT_AVATARS = ['🦊', '🐼', '🐸', '🦄', '🐱', '🐶'];

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const VALID_MODES = new Set(['shared', 'race']);
const VALID_THEMES = new Set(['fruits', 'animals', 'mahjong']);
const VALID_TIME_LIMITS = new Set([0, 90, 150, 240]);
const FINISH_BONUSES = [300, 200, 100];
const ALLOWED_REACTIONS = new Map([
  ['🔥', '太快了'],
  ['😱', '抢我牌'],
  ['👏', '厉害'],
  ['😂', '哈哈'],
  ['⚡', '冲啊'],
  ['😭', '手滑了'],
]);

function sanitizeNickname(raw, fallbackIndex) {
  const cleaned = String(raw ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, 14);
  return cleaned || `玩家${fallbackIndex}`;
}

function sanitizeAvatar(raw, fallbackIndex) {
  const s = String(raw ?? '').trim();
  if (DEFAULT_AVATARS.includes(s)) return s;
  return DEFAULT_AVATARS[(fallbackIndex - 1) % DEFAULT_AVATARS.length];
}

function sanitizeRoomCode(raw) {
  return String(raw ?? '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
}

export function createRoomManager(options = {}) {
  const countdownMs = options.countdownMs ?? 3000;
  const sprintDurationMs = options.sprintDurationMs ?? 15000;
  const comboWindowMs = options.comboWindowMs ?? 3500;
  const disconnectGraceMs = options.disconnectGraceMs ?? 45000;
  const lobbyDisconnectGraceMs = options.lobbyDisconnectGraceMs ?? Math.min(disconnectGraceMs, 5000);
  const tickIntervalMs = options.tickIntervalMs ?? 1000;

  const rooms = new Map();
  const clientSessions = new WeakMap();

  function generateRoomCode() {
    for (let attempt = 0; attempt < 200; attempt++) {
      let code = '';
      for (let i = 0; i < 4; i++) {
        code += ROOM_CODE_ALPHABET[crypto.randomInt(ROOM_CODE_ALPHABET.length)];
      }
      if (!rooms.has(code)) return code;
    }
    return crypto.randomBytes(3).toString('hex').toUpperCase().slice(0, 4);
  }

  function clearRoomTimers(room) {
    if (room.countdownTimer) {
      clearTimeout(room.countdownTimer);
      room.countdownTimer = null;
    }
    if (room.tickTimer) {
      clearInterval(room.tickTimer);
      room.tickTimer = null;
    }
  }

  function clearPlayerGraceTimer(player) {
    if (player.disconnectTimer) {
      clearTimeout(player.disconnectTimer);
      player.disconnectTimer = null;
    }
  }

  function serializePlayer(player, room) {
    const totalPairs = room.totalPairs || 0;
    const remainingPairs =
      room.settings.mode === 'race'
        ? player.remainingPairs ?? totalPairs
        : room.remainingPairs ?? totalPairs;
    return {
      id: player.id,
      nickname: player.nickname,
      avatar: player.avatar,
      color: player.color,
      isHost: player.id === room.hostId,
      ready: player.id === room.hostId ? true : Boolean(player.ready),
      connected: Boolean(player.connected),
      score: player.score || 0,
      combo: player.combo || 0,
      maxCombo: player.maxCombo || 0,
      pairsCleared: player.pairsCleared || 0,
      remainingPairs,
      totalPairs,
      hintsLeft: player.hintsLeft ?? 0,
      shufflesLeft: player.shufflesLeft ?? 0,
      finishedAt: player.finishedAt || null,
      finishRank: player.finishRank || null,
      finishTimeMs:
        player.finishedAt && room.startedAt
          ? Math.max(0, player.finishedAt - room.startedAt)
          : null,
      selectedTile: room.settings.mode === 'shared' ? player.selectedTile : null,
    };
  }

  function serializeRoom(room) {
    const now = Date.now();
    return {
      code: room.code,
      hostId: room.hostId,
      status: room.status,
      settings: { ...room.settings },
      rows: room.rows || BOARD_PRESETS[room.settings.boardSize].rows,
      cols: room.cols || BOARD_PRESETS[room.settings.boardSize].cols,
      totalPairs: room.totalPairs || 0,
      remainingPairs: room.remainingPairs || 0,
      sprintMode: Boolean(room.sprintMode),
      remainingMs: room.endsAt ? Math.max(0, room.endsAt - now) : null,
      maxPlayers: MAX_PLAYERS,
      players: room.players.map((p) => serializePlayer(p, room)),
    };
  }

  function broadcast(room, msg, excludePlayerId = null) {
    for (const player of room.players) {
      if (excludePlayerId && player.id === excludePlayerId) continue;
      if (player.connected && player.ws) {
        player.ws.send(msg);
      }
    }
  }

  function broadcastRoomUpdate(room) {
    broadcast(room, {
      type: 'room_update',
      room: serializeRoom(room),
    });
  }

  function sendError(ws, code, message) {
    ws.send({ type: 'error', code, message });
  }

  function getSession(ws) {
    const session = clientSessions.get(ws);
    if (!session) return null;
    const room = rooms.get(session.roomCode);
    if (!room) return null;
    const player = room.players.find((p) => p.id === session.playerId);
    if (!player) return null;
    return { room, player };
  }

  function detachClientSession(ws) {
    clientSessions.delete(ws);
  }

  function pickColor(room) {
    const used = new Set(room.players.map((p) => p.color));
    for (const c of PLAYER_COLORS) {
      if (!used.has(c)) return c;
    }
    return PLAYER_COLORS[room.players.length % PLAYER_COLORS.length];
  }

  function deleteRoom(room) {
    clearRoomTimers(room);
    for (const p of room.players) {
      clearPlayerGraceTimer(p);
    }
    rooms.delete(room.code);
  }

  function removePlayerFromRoom(room, playerId) {
    const idx = room.players.findIndex((p) => p.id === playerId);
    if (idx === -1) return;
    const [removed] = room.players.splice(idx, 1);
    clearPlayerGraceTimer(removed);

    if (room.players.length === 0) {
      deleteRoom(room);
      return;
    }

    if (room.hostId === playerId) {
      const nextHost = room.players.find((p) => p.connected) || room.players[0];
      room.hostId = nextHost.id;
      nextHost.ready = true;
    }

    if (room.settings.mode === 'shared' && removed.selectedTile) {
      broadcast(room, {
        type: 'remote_select',
        playerId: removed.id,
        color: removed.color,
        tile: null,
      });
    }

    broadcastRoomUpdate(room);

    // Check if remaining connected players all finished in race mode
    if (room.status === 'playing' && room.settings.mode === 'race') {
      const connected = room.players.filter((p) => p.connected);
      if (connected.length > 0 && connected.every((p) => Boolean(p.finishedAt))) {
        finishGame(room, 'all_finished');
      }
    }
  }

  function computeRankings(room) {
    const list = room.players.map((p) => serializePlayer(p, room));
    if (room.settings.mode === 'race') {
      list.sort((a, b) => {
        const aFin = a.finishRank !== null;
        const bFin = b.finishRank !== null;
        if (aFin !== bFin) return aFin ? -1 : 1;
        if (aFin && bFin) return a.finishRank - b.finishRank;
        if (b.pairsCleared !== a.pairsCleared) return b.pairsCleared - a.pairsCleared;
        if (b.score !== a.score) return b.score - a.score;
        return b.maxCombo - a.maxCombo;
      });
    } else {
      list.sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        if (b.pairsCleared !== a.pairsCleared) return b.pairsCleared - a.pairsCleared;
        return b.maxCombo - a.maxCombo;
      });
    }
    return list.map((p, i) => ({ ...p, rank: i + 1 }));
  }

  function finishGame(room, reason) {
    if (room.status === 'finished') return;
    clearRoomTimers(room);
    room.status = 'finished';
    room.sprintMode = false;
    room.endedAt = Date.now();
    for (const p of room.players) {
      p.selectedTile = null;
    }

    const rankings = computeRankings(room);
    broadcast(room, {
      type: 'game_over',
      reason,
      mode: room.settings.mode,
      totalPairs: room.totalPairs,
      durationMs: room.startedAt ? Math.max(0, room.endedAt - room.startedAt) : 0,
      rankings,
      room: serializeRoom(room),
    });
  }

  function startTimerLoop(room) {
    clearInterval(room.tickTimer);
    room.tickTimer = setInterval(() => {
      if (room.status !== 'playing') {
        clearInterval(room.tickTimer);
        room.tickTimer = null;
        return;
      }
      const now = Date.now();
      const remainingMs = room.endsAt ? Math.max(0, room.endsAt - now) : null;
      broadcast(room, {
        type: 'timer_sync',
        remainingMs,
        elapsedMs: room.startedAt ? Math.max(0, now - room.startedAt) : 0,
        sprintMode: Boolean(room.sprintMode),
      });
      if (room.endsAt && now >= room.endsAt) {
        finishGame(room, room.sprintMode ? 'sprint_ended' : 'timeout');
      }
    }, tickIntervalMs);
    room.tickTimer.unref?.();
  }

  function handleCreateRoom(ws, msg) {
    // Clean up existing session if socket was already in another room
    const prev = getSession(ws);
    if (prev) {
      detachClientSession(ws);
      removePlayerFromRoom(prev.room, prev.player.id);
    }

    const code = generateRoomCode();
    const playerId = crypto.randomUUID();
    const sessionToken = crypto.randomBytes(16).toString('hex');
    const nickname = sanitizeNickname(msg.nickname, 1);
    const avatar = sanitizeAvatar(msg.avatar, 1);

    const player = {
      id: playerId,
      sessionToken,
      nickname,
      avatar,
      color: PLAYER_COLORS[0],
      ready: true,
      connected: true,
      ws,
      disconnectTimer: null,
      score: 0,
      combo: 0,
      maxCombo: 0,
      lastMatchAt: 0,
      pairsCleared: 0,
      remainingPairs: 0,
      hintsLeft: 3,
      shufflesLeft: 0,
      board: null,
      finishedAt: null,
      finishRank: null,
      selectedTile: null,
      lastChatAt: 0,
    };

    const room = {
      code,
      hostId: playerId,
      status: 'lobby',
      settings: {
        mode: 'shared',
        boardSize: 'medium',
        theme: 'fruits',
        timeLimit: 150,
      },
      players: [player],
      sharedBoard: null,
      rows: BOARD_PRESETS.medium.rows,
      cols: BOARD_PRESETS.medium.cols,
      totalPairs: 0,
      remainingPairs: 0,
      startedAt: null,
      endsAt: null,
      endedAt: null,
      sprintMode: false,
      countdownTimer: null,
      tickTimer: null,
      nextFinishRank: 1,
    };

    rooms.set(code, room);
    clientSessions.set(ws, { roomCode: code, playerId });

    ws.send({
      type: 'welcome',
      playerId,
      sessionToken,
      room: serializeRoom(room),
      board: null,
    });
  }

  function handleJoinRoom(ws, msg) {
    const code = sanitizeRoomCode(msg.roomCode);
    const room = rooms.get(code);
    if (!room) {
      sendError(ws, 'ROOM_NOT_FOUND', '房间不存在，请检查房间号');
      return;
    }
    if (room.players.length >= MAX_PLAYERS) {
      sendError(ws, 'ROOM_FULL', '房间已满（最多 6 人）');
      return;
    }
    if (room.status !== 'lobby') {
      sendError(ws, 'GAME_IN_PROGRESS', '该房间游戏正在进行中，请稍候再加入');
      return;
    }

    const prev = getSession(ws);
    if (prev) {
      detachClientSession(ws);
      removePlayerFromRoom(prev.room, prev.player.id);
    }

    const seatNum = room.players.length + 1;
    const playerId = crypto.randomUUID();
    const sessionToken = crypto.randomBytes(16).toString('hex');
    const player = {
      id: playerId,
      sessionToken,
      nickname: sanitizeNickname(msg.nickname, seatNum),
      avatar: sanitizeAvatar(msg.avatar, seatNum),
      color: pickColor(room),
      ready: false,
      connected: true,
      ws,
      disconnectTimer: null,
      score: 0,
      combo: 0,
      maxCombo: 0,
      lastMatchAt: 0,
      pairsCleared: 0,
      remainingPairs: 0,
      hintsLeft: 3,
      shufflesLeft: 0,
      board: null,
      finishedAt: null,
      finishRank: null,
      selectedTile: null,
      lastChatAt: 0,
    };

    room.players.push(player);
    clientSessions.set(ws, { roomCode: room.code, playerId });

    ws.send({
      type: 'welcome',
      playerId,
      sessionToken,
      room: serializeRoom(room),
      board: null,
    });
    broadcastRoomUpdate(room);
  }

  function handleReconnect(ws, msg) {
    const code = sanitizeRoomCode(msg.roomCode);
    const token = String(msg.sessionToken ?? '').trim();
    const room = rooms.get(code);
    if (!room || !token) {
      sendError(ws, 'RECONNECT_FAILED', '原房间已失效，请重新加入');
      return;
    }

    const player = room.players.find((p) => p.sessionToken === token);
    if (!player) {
      sendError(ws, 'RECONNECT_FAILED', '会话已过期，请重新加入房间');
      return;
    }

    // Detach old socket if it differed
    if (player.ws && player.ws !== ws) {
      detachClientSession(player.ws);
      try {
        player.ws.close(1000, 'Reconnected from another connection');
      } catch {
        // ignore
      }
    }

    clearPlayerGraceTimer(player);
    player.ws = ws;
    player.connected = true;
    clientSessions.set(ws, { roomCode: room.code, playerId: player.id });

    const activeBoard =
      room.status === 'playing' || room.status === 'countdown'
        ? room.settings.mode === 'shared'
          ? room.sharedBoard
          : player.board
        : null;

    ws.send({
      type: 'welcome',
      playerId: player.id,
      sessionToken: player.sessionToken,
      reconnected: true,
      room: serializeRoom(room),
      board: activeBoard,
      hintsLeft: player.hintsLeft,
      shufflesLeft: player.shufflesLeft,
      remainingPairs:
        room.settings.mode === 'race' ? player.remainingPairs : room.remainingPairs,
      rankings: room.status === 'finished' ? computeRankings(room) : null,
    });

    broadcastRoomUpdate(room);
  }

  function handleLeaveRoom(ws) {
    const session = getSession(ws);
    if (!session) return;
    const { room, player } = session;
    detachClientSession(ws);
    ws.send({ type: 'left_room' });
    removePlayerFromRoom(room, player.id);
  }

  function handleUpdateSettings(ws, msg) {
    const session = getSession(ws);
    if (!session) return;
    const { room, player } = session;
    if (room.hostId !== player.id) {
      sendError(ws, 'NOT_HOST', '只有房主可以修改房间设置');
      return;
    }
    if (room.status !== 'lobby') {
      sendError(ws, 'INVALID_STATE', '游戏进行中无法修改设置');
      return;
    }

    const patch = msg.settings || msg;
    if (patch.mode !== undefined) {
      if (!VALID_MODES.has(patch.mode)) {
        sendError(ws, 'INVALID_SETTING', '无效的游戏模式');
        return;
      }
      room.settings.mode = patch.mode;
    }
    if (patch.boardSize !== undefined) {
      if (!BOARD_PRESETS[patch.boardSize]) {
        sendError(ws, 'INVALID_SETTING', '无效的棋盘大小');
        return;
      }
      room.settings.boardSize = patch.boardSize;
      room.rows = BOARD_PRESETS[patch.boardSize].rows;
      room.cols = BOARD_PRESETS[patch.boardSize].cols;
    }
    if (patch.theme !== undefined) {
      if (!VALID_THEMES.has(patch.theme)) {
        sendError(ws, 'INVALID_SETTING', '无效的图案主题');
        return;
      }
      room.settings.theme = patch.theme;
    }
    if (patch.timeLimit !== undefined) {
      const limit = Number(patch.timeLimit);
      if (!VALID_TIME_LIMITS.has(limit)) {
        sendError(ws, 'INVALID_SETTING', '无效的对局时长');
        return;
      }
      room.settings.timeLimit = limit;
    }

    broadcastRoomUpdate(room);
  }

  function handleToggleReady(ws) {
    const session = getSession(ws);
    if (!session) return;
    const { room, player } = session;
    if (room.status !== 'lobby') return;
    if (room.hostId === player.id) {
      player.ready = true;
    } else {
      player.ready = !player.ready;
    }
    broadcastRoomUpdate(room);
  }

  function handleStartGame(ws) {
    const session = getSession(ws);
    if (!session) return;
    const { room, player } = session;
    if (room.hostId !== player.id) {
      sendError(ws, 'NOT_HOST', '只有房主可以开始游戏');
      return;
    }
    if (room.status !== 'lobby') {
      sendError(ws, 'INVALID_STATE', '当前状态无法开始游戏');
      return;
    }

    const connectedPlayers = room.players.filter((p) => p.connected);
    if (connectedPlayers.length > 1) {
      const allReady = connectedPlayers.every(
        (p) => p.id === room.hostId || p.ready,
      );
      if (!allReady) {
        sendError(ws, 'NOT_READY', '还有玩家未准备，请等待大家准备后再开始');
        return;
      }
    }

    const preset = BOARD_PRESETS[room.settings.boardSize];
    const seed = crypto.randomInt(1, 2 ** 31 - 1);
    const board = createBoard(preset.rows, preset.cols, preset.types, seed);

    clearRoomTimers(room);
    room.status = 'countdown';
    room.rows = board.rows;
    room.cols = board.cols;
    room.totalPairs = board.totalPairs;
    room.remainingPairs = board.totalPairs;
    room.startedAt = null;
    room.endsAt = null;
    room.endedAt = null;
    room.sprintMode = false;
    room.nextFinishRank = 1;

    if (room.settings.mode === 'shared') {
      room.sharedBoard = board.grid;
    } else {
      room.sharedBoard = null;
    }

    for (const p of room.players) {
      p.score = 0;
      p.combo = 0;
      p.maxCombo = 0;
      p.lastMatchAt = 0;
      p.pairsCleared = 0;
      p.remainingPairs = board.totalPairs;
      p.hintsLeft = 3;
      p.shufflesLeft = room.settings.mode === 'race' ? 2 : 0;
      p.finishedAt = null;
      p.finishRank = null;
      p.selectedTile = null;
      p.board = room.settings.mode === 'race' ? cloneGrid(board.grid) : null;
    }

    broadcast(room, {
      type: 'game_countdown',
      seconds: Math.max(1, Math.ceil(countdownMs / 1000)),
      countdownMs,
      board: board.grid,
      rows: board.rows,
      cols: board.cols,
      totalPairs: board.totalPairs,
      remainingPairs: board.totalPairs,
      seed: board.seed,
      settings: { ...room.settings },
      room: serializeRoom(room),
    });

    room.countdownTimer = setTimeout(() => {
      room.countdownTimer = null;
      if (room.status !== 'countdown') return;
      room.status = 'playing';
      room.startedAt = Date.now();
      room.endsAt =
        room.settings.timeLimit > 0
          ? room.startedAt + room.settings.timeLimit * 1000
          : null;

      broadcast(room, {
        type: 'game_start',
        startedAt: room.startedAt,
        endsAt: room.endsAt,
        remainingMs: room.endsAt ? Math.max(0, room.endsAt - room.startedAt) : null,
        room: serializeRoom(room),
      });
      startTimerLoop(room);
    }, countdownMs);
    room.countdownTimer.unref?.();
  }

  function handleSelectTile(ws, msg) {
    const session = getSession(ws);
    if (!session) return;
    const { room, player } = session;
    if (room.status !== 'playing' || room.settings.mode !== 'shared') return;

    const tile = msg.tile;
    if (
      tile &&
      Number.isInteger(tile.r) &&
      Number.isInteger(tile.c) &&
      tile.r >= 1 &&
      tile.r <= room.rows &&
      tile.c >= 1 &&
      tile.c <= room.cols &&
      room.sharedBoard?.[tile.r]?.[tile.c] > 0
    ) {
      player.selectedTile = { r: tile.r, c: tile.c };
    } else {
      player.selectedTile = null;
    }

    broadcast(
      room,
      {
        type: 'remote_select',
        playerId: player.id,
        color: player.color,
        nickname: player.nickname,
        tile: player.selectedTile,
      },
      player.id,
    );
  }

  function handleAttemptMatch(ws, msg) {
    const session = getSession(ws);
    if (!session) return;
    const { room, player } = session;
    if (room.status !== 'playing') return;

    const { r1, c1, r2, c2 } = msg;
    const isShared = room.settings.mode === 'shared';
    const board = isShared ? room.sharedBoard : player.board;

    if (!board) return;
    if (!isShared && player.finishedAt) {
      ws.send({
        type: 'match_rejected',
        r1,
        c1,
        r2,
        c2,
        reason: 'already_finished',
      });
      return;
    }

    const path = findPath(board, r1, c1, r2, c2);
    if (!path) {
      ws.send({
        type: 'match_rejected',
        r1,
        c1,
        r2,
        c2,
        reason: 'invalid_path',
      });
      return;
    }

    // Clear matched pair
    board[r1][c1] = 0;
    board[r2][c2] = 0;

    const now = Date.now();
    if (now - player.lastMatchAt <= comboWindowMs) {
      player.combo = (player.combo || 0) + 1;
    } else {
      player.combo = 1;
    }
    player.lastMatchAt = now;
    if (player.combo > player.maxCombo) {
      player.maxCombo = player.combo;
    }

    const scoreDelta = calculateMatchScore(player.combo);
    player.score += scoreDelta;
    player.pairsCleared += 1;

    const remainingPairs = countRemainingTiles(board) / 2;
    let autoShuffled = false;
    if (remainingPairs > 0 && !findAnyValidPair(board)) {
      shuffleBoard(board);
      autoShuffled = true;
    }

    if (isShared) {
      room.remainingPairs = remainingPairs;

      // Clear selections referencing cleared tiles
      for (const p of room.players) {
        if (
          p.selectedTile &&
          ((p.selectedTile.r === r1 && p.selectedTile.c === c1) ||
            (p.selectedTile.r === r2 && p.selectedTile.c === c2))
        ) {
          p.selectedTile = null;
        }
      }

      broadcast(room, {
        type: 'match_success',
        boardScope: 'shared',
        playerId: player.id,
        nickname: player.nickname,
        color: player.color,
        r1,
        c1,
        r2,
        c2,
        path,
        scoreDelta,
        totalScore: player.score,
        combo: player.combo,
        maxCombo: player.maxCombo,
        pairsCleared: player.pairsCleared,
        remainingPairs,
        autoShuffled,
        newBoard: autoShuffled ? board : undefined,
        players: room.players.map((p) => serializePlayer(p, room)),
      });

      if (remainingPairs === 0) {
        finishGame(room, 'cleared');
      }
      return;
    }

    // Race mode
    player.remainingPairs = remainingPairs;
    ws.send({
      type: 'match_success',
      boardScope: 'self',
      playerId: player.id,
      nickname: player.nickname,
      color: player.color,
      r1,
      c1,
      r2,
      c2,
      path,
      scoreDelta,
      totalScore: player.score,
      combo: player.combo,
      maxCombo: player.maxCombo,
      pairsCleared: player.pairsCleared,
      remainingPairs,
      autoShuffled,
      newBoard: autoShuffled ? board : undefined,
    });

    broadcast(room, {
      type: 'player_progress',
      playerId: player.id,
      score: player.score,
      combo: player.combo,
      maxCombo: player.maxCombo,
      pairsCleared: player.pairsCleared,
      remainingPairs,
      totalPairs: room.totalPairs,
      players: room.players.map((p) => serializePlayer(p, room)),
    });

    if (remainingPairs === 0) {
      player.finishedAt = now;
      player.finishRank = room.nextFinishRank++;
      const bonus = FINISH_BONUSES[player.finishRank - 1] || 0;
      player.score += bonus;

      broadcast(room, {
        type: 'player_finished',
        playerId: player.id,
        nickname: player.nickname,
        avatar: player.avatar,
        color: player.color,
        finishRank: player.finishRank,
        bonus,
        totalScore: player.score,
        finishTimeMs: room.startedAt ? Math.max(0, now - room.startedAt) : 0,
        players: room.players.map((p) => serializePlayer(p, room)),
      });

      const connectedPlayers = room.players.filter((p) => p.connected);
      if (connectedPlayers.length > 0 && connectedPlayers.every((p) => Boolean(p.finishedAt))) {
        finishGame(room, 'all_finished');
      } else if (player.finishRank === 1 && connectedPlayers.length > 1) {
        const sprintEnd = now + sprintDurationMs;
        if (!room.endsAt || sprintEnd < room.endsAt) {
          room.endsAt = sprintEnd;
        }
        room.sprintMode = true;
        broadcast(room, {
          type: 'timer_sync',
          remainingMs: Math.max(0, room.endsAt - now),
          elapsedMs: room.startedAt ? Math.max(0, now - room.startedAt) : 0,
          sprintMode: true,
          finisherName: player.nickname,
        });
      }
    }
  }

  function handleRequestHint(ws) {
    const session = getSession(ws);
    if (!session) return;
    const { room, player } = session;
    if (room.status !== 'playing') return;

    const isShared = room.settings.mode === 'shared';
    if (!isShared && player.finishedAt) return;

    if (player.hintsLeft <= 0) {
      sendError(ws, 'NO_HINTS', '本局提示次数已用完');
      return;
    }

    const board = isShared ? room.sharedBoard : player.board;
    const pair = findAnyValidPair(board);
    if (!pair) {
      sendError(ws, 'NO_PAIR', '当前没有可消除的方块');
      return;
    }

    player.hintsLeft -= 1;
    ws.send({
      type: 'hint_result',
      pair,
      hintsLeft: player.hintsLeft,
    });
  }

  function handleRequestShuffle(ws) {
    const session = getSession(ws);
    if (!session) return;
    const { room, player } = session;
    if (room.status !== 'playing') return;

    if (room.settings.mode !== 'race') {
      sendError(ws, 'SHUFFLE_DISABLED', '同屏抢消模式仅在死局时自动重排');
      return;
    }
    if (player.finishedAt) return;
    if (player.shufflesLeft <= 0) {
      sendError(ws, 'NO_SHUFFLES', '本局重排次数已用完');
      return;
    }

    shuffleBoard(player.board);
    player.shufflesLeft -= 1;
    ws.send({
      type: 'board_shuffled',
      board: player.board,
      shufflesLeft: player.shufflesLeft,
    });
  }

  function handleReturnToLobby(ws) {
    const session = getSession(ws);
    if (!session) return;
    const { room, player } = session;
    if (room.hostId !== player.id) {
      sendError(ws, 'NOT_HOST', '只有房主可以返回房间');
      return;
    }
    if (room.status !== 'finished') return;

    clearRoomTimers(room);
    room.status = 'lobby';
    room.sharedBoard = null;
    room.remainingPairs = 0;
    room.startedAt = null;
    room.endsAt = null;
    room.endedAt = null;
    room.sprintMode = false;

    for (const p of room.players) {
      p.ready = p.id === room.hostId;
      p.score = 0;
      p.combo = 0;
      p.maxCombo = 0;
      p.lastMatchAt = 0;
      p.pairsCleared = 0;
      p.remainingPairs = 0;
      p.finishedAt = null;
      p.finishRank = null;
      p.selectedTile = null;
      p.board = null;
    }

    broadcastRoomUpdate(room);
  }

  function handleChat(ws, msg) {
    const session = getSession(ws);
    if (!session) return;
    const { room, player } = session;
    const now = Date.now();
    if (now - player.lastChatAt < 300) return;

    const text = String(msg.text ?? '')
      .replace(/[\u0000-\u001f\u007f]/g, '')
      .trim()
      .slice(0, 80);
    if (!text) return;

    player.lastChatAt = now;
    broadcast(room, {
      type: 'chat_message',
      playerId: player.id,
      nickname: player.nickname,
      avatar: player.avatar,
      color: player.color,
      text,
      ts: now,
    });
  }

  function handleReaction(ws, msg) {
    const session = getSession(ws);
    if (!session) return;
    const { room, player } = session;
    const now = Date.now();
    if (now - player.lastChatAt < 300) return;

    const rawEmoji = String(msg.emoji ?? '').trim();
    if (!ALLOWED_REACTIONS.has(rawEmoji)) return;

    player.lastChatAt = now;
    broadcast(room, {
      type: 'reaction_event',
      playerId: player.id,
      nickname: player.nickname,
      avatar: player.avatar,
      color: player.color,
      emoji: rawEmoji,
      label: ALLOWED_REACTIONS.get(rawEmoji),
      ts: now,
    });
  }

  function handleMessage(ws, rawText) {
    let msg;
    try {
      msg = JSON.parse(rawText);
    } catch {
      sendError(ws, 'BAD_JSON', '无效的消息格式');
      return;
    }
    if (!msg || typeof msg.type !== 'string') return;

    switch (msg.type) {
      case 'ping':
        ws.send({ type: 'pong', ts: Date.now() });
        break;
      case 'create_room':
        handleCreateRoom(ws, msg);
        break;
      case 'join_room':
        handleJoinRoom(ws, msg);
        break;
      case 'reconnect':
        handleReconnect(ws, msg);
        break;
      case 'leave_room':
        handleLeaveRoom(ws);
        break;
      case 'update_settings':
        handleUpdateSettings(ws, msg);
        break;
      case 'toggle_ready':
        handleToggleReady(ws);
        break;
      case 'start_game':
        handleStartGame(ws);
        break;
      case 'select_tile':
        handleSelectTile(ws, msg);
        break;
      case 'attempt_match':
        handleAttemptMatch(ws, msg);
        break;
      case 'request_hint':
        handleRequestHint(ws);
        break;
      case 'request_shuffle':
        handleRequestShuffle(ws);
        break;
      case 'return_to_lobby':
        handleReturnToLobby(ws);
        break;
      case 'chat':
        handleChat(ws, msg);
        break;
      case 'reaction':
        handleReaction(ws, msg);
        break;
      default:
        sendError(ws, 'UNKNOWN_TYPE', `未知消息类型: ${msg.type}`);
    }
  }

  function handleDisconnect(ws) {
    const session = getSession(ws);
    if (!session) return;
    const { room, player } = session;
    detachClientSession(ws);

    // Guard against stale socket closing after a reconnect already swapped player.ws
    if (player.ws !== ws) return;

    player.ws = null;
    player.connected = false;
    player.selectedTile = null;

    if (room.settings.mode === 'shared') {
      broadcast(room, {
        type: 'remote_select',
        playerId: player.id,
        color: player.color,
        tile: null,
      });
    }

    broadcastRoomUpdate(room);

    clearPlayerGraceTimer(player);
    const delay =
      room.status === 'lobby' ? lobbyDisconnectGraceMs : disconnectGraceMs;
    player.disconnectTimer = setTimeout(() => {
      player.disconnectTimer = null;
      if (!player.connected && rooms.has(room.code)) {
        removePlayerFromRoom(room, player.id);
      }
    }, delay);
    player.disconnectTimer.unref?.();
  }

  function getStats() {
    let playerCount = 0;
    for (const room of rooms.values()) {
      playerCount += room.players.length;
    }
    return {
      rooms: rooms.size,
      players: playerCount,
    };
  }

  function destroy() {
    for (const room of Array.from(rooms.values())) {
      deleteRoom(room);
    }
  }

  return {
    rooms,
    handleMessage,
    handleDisconnect,
    getStats,
    destroy,
  };
}
