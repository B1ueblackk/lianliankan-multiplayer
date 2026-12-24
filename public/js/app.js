import { BoardRenderer } from './boardRenderer.js?v=4';
import { DrawGuessUI } from './games/drawGuessUI.js?v=4';
import { HalliGalliUI } from './games/halliGalliUI.js?v=4';
import { StuckOnMeUI } from './games/stuckOnMeUI.js?v=4';
import { SoundFX } from './sound.js?v=4';

const REACTIONS = [
  { emoji: '🔥', label: '太快了' },
  { emoji: '😱', label: '抢我牌' },
  { emoji: '👏', label: '厉害' },
  { emoji: '😂', label: '哈哈' },
  { emoji: '⚡', label: '冲啊' },
  { emoji: '😭', label: '手滑了' },
];

const NICKNAME_KEY = 'llk_nickname';
const AVATAR_KEY = 'llk_avatar';
const SESSION_KEY = 'llk_session';

const sound = new SoundFX();

const state = {
  ws: null,
  connected: false,
  heartbeatTimer: null,
  reconnectTimer: null,
  intentionalClose: false,
  playerId: null,
  sessionToken: null,
  room: null,
  board: null,
  selectedTile: null,
  hintsLeft: 3,
  shufflesLeft: 0,
  timerBaseMs: null,
  timerReceivedAt: 0,
  timerInterval: null,
  sprintMode: false,
  countdownInterval: null,
  myFinished: false,
  pendingAction: null,
  chatLog: [],
  customWordsTimer: null,
  dgCustomWordsTimer: null,
};

const els = {
  toastContainer: document.getElementById('toast-container'),
  viewHome: document.getElementById('view-home'),
  viewLobby: document.getElementById('view-lobby'),
  viewGame: document.getElementById('view-game'),
  viewHalliGalli: document.getElementById('view-halligalli'),
  viewStuckOnMe: document.getElementById('view-stuckonme'),
  viewDrawGuess: document.getElementById('view-drawguess'),
  inputNickname: document.getElementById('input-nickname'),
  avatarPicker: document.getElementById('avatar-picker'),
  formJoinRoom: document.getElementById('form-join-room'),
  inputRoomCode: document.getElementById('input-room-code'),
  connStatus: document.getElementById('conn-status'),

  lobbyGameBadge: document.getElementById('lobby-game-badge'),
  lobbyRoomCode: document.getElementById('lobby-room-code'),
  btnCopyInvite: document.getElementById('btn-copy-invite'),
  lobbySeatCount: document.getElementById('lobby-seat-count'),
  btnSoundLobby: document.getElementById('btn-sound-lobby'),
  btnLeaveLobby: document.getElementById('btn-leave-lobby'),
  lobbySlots: document.getElementById('lobby-slots'),
  settingsRoleHint: document.getElementById('settings-role-hint'),
  settingsLlk: document.getElementById('settings-lianliankan'),
  settingsHg: document.getElementById('settings-halligalli'),
  settingsSom: document.getElementById('settings-stuckonme'),
  settingsDg: document.getElementById('settings-drawguess'),
  somCustomWrap: document.getElementById('som-custom-words-wrap'),
  inputCustomWords: document.getElementById('input-custom-words'),
  dgCustomWrap: document.getElementById('dg-custom-words-wrap'),
  inputDgCustomWords: document.getElementById('input-dg-custom-words'),
  btnReady: document.getElementById('btn-ready'),
  btnStartGame: document.getElementById('btn-start-game'),
  lobbyWaitTip: document.getElementById('lobby-wait-tip'),
  lobbyReactions: document.getElementById('lobby-reactions'),
  lobbyChatList: document.getElementById('lobby-chat-list'),
  formLobbyChat: document.getElementById('form-lobby-chat'),
  inputLobbyChat: document.getElementById('input-lobby-chat'),

  hudModeBadge: document.getElementById('hud-mode-badge'),
  hudRoomBadge: document.getElementById('hud-room-badge'),
  hudTimer: document.getElementById('hud-timer'),
  hudRemaining: document.getElementById('hud-remaining'),
  hudCombo: document.getElementById('hud-combo'),
  btnHint: document.getElementById('btn-hint'),
  hintCount: document.getElementById('hint-count'),
  btnShuffle: document.getElementById('btn-shuffle'),
  shuffleCount: document.getElementById('shuffle-count'),
  btnSoundGame: document.getElementById('btn-sound-game'),
  btnLeaveGame: document.getElementById('btn-leave-game'),
  sprintBanner: document.getElementById('sprint-banner'),
  finishedBanner: document.getElementById('finished-banner'),
  countdownOverlay: document.getElementById('countdown-overlay'),
  countdownNumber: document.getElementById('countdown-number'),
  scoreboardMeta: document.getElementById('scoreboard-meta'),
  scoreboardList: document.getElementById('scoreboard-list'),
  gameReactions: document.getElementById('game-reactions'),
  gameChatList: document.getElementById('game-chat-list'),
  formGameChat: document.getElementById('form-game-chat'),
  inputGameChat: document.getElementById('input-game-chat'),

  resultModal: document.getElementById('result-modal'),
  resultTitle: document.getElementById('result-title'),
  resultReason: document.getElementById('result-reason'),
  resultPodium: document.getElementById('result-podium'),
  resultTableHead: document.getElementById('result-table-head'),
  resultTableBody: document.getElementById('result-table-body'),
  btnReturnLobby: document.getElementById('btn-return-lobby'),
  resultWaitHint: document.getElementById('result-wait-hint'),
  btnResultLeave: document.getElementById('btn-result-leave'),
};

function showToast(message, kind = 'info', duration = 2600) {
  const el = document.createElement('div');
  el.className = `toast ${kind !== 'info' ? `toast-${kind}` : ''}`;
  el.textContent = message;
  els.toastContainer.appendChild(el);
  setTimeout(() => {
    el.classList.add('toast-out');
    setTimeout(() => el.remove(), 260);
  }, duration);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatTime(ms) {
  if (ms === null || ms === undefined) return '不限时';
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatDuration(ms) {
  if (!ms && ms !== 0) return '-';
  return `${(ms / 1000).toFixed(1)}秒`;
}

function setActiveView(viewName) {
  els.viewHome.classList.toggle('active', viewName === 'home');
  els.viewLobby.classList.toggle('active', viewName === 'lobby');
  els.viewGame.classList.toggle('active', viewName === 'lianliankan');
  els.viewHalliGalli.classList.toggle('active', viewName === 'halligalli');
  els.viewStuckOnMe.classList.toggle('active', viewName === 'stuckonme');
  els.viewDrawGuess.classList.toggle('active', viewName === 'drawguess');
}

function updateSoundButtons() {
  const icon = sound.isMuted() ? '🔇' : '🔊';
  els.btnSoundLobby.textContent = icon;
  els.btnSoundGame.textContent = icon;
  halliGalliUI.updateSoundIcon(icon);
  stuckOnMeUI.updateSoundIcon(icon);
  drawGuessUI.updateSoundIcon(icon);
}

function toggleSound() {
  sound.toggleMute();
  updateSoundButtons();
  showToast(sound.isMuted() ? '已关闭音效' : '已开启音效', 'info', 1400);
}

function leaveWithConfirm() {
  if (state.room?.status === 'playing') {
    if (!confirm('对局正在进行中，确定要退出房间吗？')) return;
  }
  send({ type: 'leave_room' });
}

function send(msg) {
  if (state.ws && state.ws.readyState === WebSocket.OPEN) {
    state.ws.send(JSON.stringify(msg));
    return true;
  }
  return false;
}

const boardRenderer = new BoardRenderer({
  stageEl: document.getElementById('board-stage'),
  gridEl: document.getElementById('board-grid'),
  svgEl: document.getElementById('board-svg'),
  fxEl: document.getElementById('board-fx'),
  onTileClick: handleTileClick,
});

const halliGalliUI = new HalliGalliUI({
  rootEl: els.viewHalliGalli,
  send,
  sound,
  showToast,
  onLeave: leaveWithConfirm,
  onToggleSound: toggleSound,
});

const stuckOnMeUI = new StuckOnMeUI({
  rootEl: els.viewStuckOnMe,
  send,
  sound,
  showToast,
  onLeave: leaveWithConfirm,
  onToggleSound: toggleSound,
});

const drawGuessUI = new DrawGuessUI({
  rootEl: els.viewDrawGuess,
  send,
  sound,
  showToast,
  onLeave: leaveWithConfirm,
  onToggleSound: toggleSound,
});

function saveSession(roomCode, sessionToken) {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ roomCode, sessionToken }));
  } catch {
    // ignore
  }
}

function loadSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function clearSession() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

function getSelectedAvatar() {
  return els.avatarPicker.querySelector('.avatar-btn.selected')?.dataset.avatar || '🦊';
}

function selectAvatar(emoji) {
  els.avatarPicker.querySelectorAll('.avatar-btn').forEach((btn) => {
    btn.classList.toggle('selected', btn.dataset.avatar === emoji);
  });
}

function isHost() {
  return Boolean(state.room && state.playerId && state.room.hostId === state.playerId);
}

function getSelfPlayer() {
  return state.room?.players?.find((p) => p.id === state.playerId) || null;
}

function connectWebSocket() {
  if (state.ws && (state.ws.readyState === WebSocket.OPEN || state.ws.readyState === WebSocket.CONNECTING)) {
    return;
  }
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  const wsUrl = `${proto}//${location.host}`;
  els.connStatus.textContent = '正在连接服务器…';
  els.connStatus.className = 'conn-status';

  const ws = new WebSocket(wsUrl);
  state.ws = ws;

  ws.addEventListener('open', () => {
    state.connected = true;
    els.connStatus.textContent = '🟢 已连接服务器';
    els.connStatus.className = 'conn-status online';

    clearInterval(state.heartbeatTimer);
    state.heartbeatTimer = setInterval(() => send({ type: 'ping' }), 15000);

    const saved = loadSession();
    if (saved?.roomCode && saved?.sessionToken) {
      send({ type: 'reconnect', roomCode: saved.roomCode, sessionToken: saved.sessionToken });
    } else if (state.pendingAction) {
      const action = state.pendingAction;
      state.pendingAction = null;
      send(action);
    }
  });

  ws.addEventListener('message', (event) => {
    let msg;
    try {
      msg = JSON.parse(event.data);
    } catch {
      return;
    }
    handleServerMessage(msg);
  });

  ws.addEventListener('close', () => {
    state.connected = false;
    clearInterval(state.heartbeatTimer);
    state.heartbeatTimer = null;
    els.connStatus.textContent = '🔴 连接已断开，正在重连…';
    els.connStatus.className = 'conn-status offline';

    if (!state.intentionalClose) {
      clearTimeout(state.reconnectTimer);
      state.reconnectTimer = setTimeout(connectWebSocket, 1800);
    }
  });

  ws.addEventListener('error', () => {});
}

function handleServerMessage(msg) {
  switch (msg.type) {
    case 'pong':
      break;
    case 'error':
      if (msg.code === 'RECONNECT_FAILED') {
        clearSession();
        state.room = null;
        state.playerId = null;
        state.sessionToken = null;
        setActiveView('home');
        els.resultModal.classList.add('hidden');
        return;
      }
      showToast(msg.message || '操作失败', 'error');
      break;

    case 'welcome':
      state.playerId = msg.playerId;
      state.sessionToken = msg.sessionToken;
      state.room = msg.room;
      saveSession(msg.room.code, msg.sessionToken);
      updateInviteUrlInBar(msg.room.code);
      if (msg.reconnected) showToast('已重新连接回房间', 'success', 2000);

      if (msg.room.status === 'lobby') {
        stopAllGameTimers();
        els.resultModal.classList.add('hidden');
        setActiveView('lobby');
        renderLobby();
      } else if (msg.room.status === 'countdown' || msg.room.status === 'playing') {
        els.resultModal.classList.add('hidden');
        const gType = msg.room.gameType || 'lianliankan';
        if (gType === 'lianliankan') {
          state.board = msg.board;
          state.hintsLeft = msg.hintsLeft ?? 3;
          state.shufflesLeft = msg.shufflesLeft ?? 0;
          state.sprintMode = Boolean(msg.room.sprintMode);
          state.myFinished = Boolean(getSelfPlayer()?.finishedAt);
          setActiveView('lianliankan');
          boardRenderer.render(msg.board, msg.room.rows, msg.room.cols, msg.room.settings.theme);
          if (msg.room.settings.mode === 'shared') {
            boardRenderer.syncRemoteSelections(msg.room.players, state.playerId);
          }
          syncTimerBase(msg.room.remainingMs);
          updateGameHud();
          renderScoreboard();
          if (msg.room.status === 'playing') {
            els.countdownOverlay.classList.add('hidden');
            startLocalTimerTick();
          }
        } else if (gType === 'halligalli') {
          setActiveView('halligalli');
          if (msg.hgState) halliGalliUI.renderState(msg.hgState, state.playerId, msg.room.code);
        } else if (gType === 'stuckonme') {
          setActiveView('stuckonme');
          if (msg.somState) stuckOnMeUI.renderState(msg.somState, state.playerId, isHost());
        } else if (gType === 'drawguess') {
          setActiveView('drawguess');
          if (msg.dgState) drawGuessUI.renderState(msg.dgState, state.playerId, msg.room.code);
        }
      } else if (msg.room.status === 'finished') {
        setActiveView(msg.room.gameType || 'lianliankan');
        if (msg.rankings) {
          showResultModal({
            gameType: msg.room.gameType || 'lianliankan',
            reason: 'finished',
            mode: msg.room.settings?.mode,
            rankings: msg.rankings,
          });
        }
      }
      break;

    case 'left_room':
      clearSession();
      stopAllGameTimers();
      state.room = null;
      state.board = null;
      state.selectedTile = null;
      state.chatLog = [];
      renderChatLists();
      els.resultModal.classList.add('hidden');
      setActiveView('home');
      break;

    case 'room_update':
      state.room = msg.room;
      if (msg.room.status === 'lobby') {
        stopAllGameTimers();
        els.resultModal.classList.add('hidden');
        setActiveView('lobby');
        renderLobby();
      } else if (msg.room.gameType === 'lianliankan' && (msg.room.status === 'playing' || msg.room.status === 'countdown')) {
        renderScoreboard();
        updateGameHud();
      }
      break;

    // ===== Lianliankan =====
    case 'game_countdown': {
      state.room = msg.room;
      state.board = msg.board;
      state.selectedTile = null;
      state.myFinished = false;
      state.sprintMode = false;
      const me = getSelfPlayer();
      state.hintsLeft = me?.hintsLeft ?? 3;
      state.shufflesLeft = me?.shufflesLeft ?? (msg.settings.mode === 'race' ? 2 : 0);
      els.resultModal.classList.add('hidden');
      els.sprintBanner.classList.add('hidden');
      els.finishedBanner.classList.add('hidden');
      els.hudCombo.classList.add('hidden');
      setActiveView('lianliankan');
      boardRenderer.render(msg.board, msg.rows, msg.cols, msg.settings.theme);
      updateGameHud();
      renderScoreboard();
      startCountdownUI(msg.countdownMs || msg.seconds * 1000);
      break;
    }

    case 'game_start':
      state.room = msg.room;
      clearInterval(state.countdownInterval);
      state.countdownInterval = null;
      els.countdownNumber.textContent = 'GO!';
      sound.countdownTick(true);
      setTimeout(() => els.countdownOverlay.classList.add('hidden'), 360);
      syncTimerBase(msg.remainingMs);
      startLocalTimerTick();
      updateGameHud();
      renderScoreboard();
      break;

    case 'timer_sync':
      syncTimerBase(msg.remainingMs);
      if (msg.sprintMode && !state.sprintMode) {
        state.sprintMode = true;
        els.sprintBanner.textContent = msg.finisherName
          ? `⚡ ${msg.finisherName} 已清盘！进入冲刺倒计时！`
          : '⚡ 冲刺阶段！抓紧消除！';
        els.sprintBanner.classList.remove('hidden');
        showToast(els.sprintBanner.textContent, 'warn', 3200);
      }
      updateTimerDisplay();
      break;

    case 'remote_select':
      if (state.room?.settings.mode === 'shared' && msg.playerId !== state.playerId) {
        boardRenderer.setRemoteSelection(msg.playerId, msg.tile, msg.color, msg.nickname);
      }
      break;

    case 'match_success': {
      const isSelf = msg.playerId === state.playerId;
      if (msg.players && state.room) state.room.players = msg.players;
      if (msg.boardScope === 'shared' && state.room) state.room.remainingPairs = msg.remainingPairs;
      if (
        state.selectedTile &&
        ((state.selectedTile.r === msg.r1 && state.selectedTile.c === msg.c1) ||
          (state.selectedTile.r === msg.r2 && state.selectedTile.c === msg.c2))
      ) {
        state.selectedTile = null;
      }

      boardRenderer.animateMatch({
        r1: msg.r1,
        c1: msg.c1,
        r2: msg.r2,
        c2: msg.c2,
        path: msg.path,
        color: msg.color,
        scoreDelta: msg.scoreDelta,
        combo: msg.combo,
        nickname: msg.nickname,
        isSelf,
      });

      if (isSelf) {
        sound.match(msg.combo);
        if (msg.combo >= 2) {
          els.hudCombo.textContent = `连击 ×${msg.combo}`;
          els.hudCombo.classList.remove('hidden');
        } else if (gType === 'drawguess') {
    els.resultTableHead.innerHTML = '<tr><th>名次</th><th>玩家</th><th>总分</th><th>猜中次数</th><th>画作被猜中</th></tr>';
    els.resultTableBody.innerHTML = rankings
      .map(
        (p) => `
        <tr class="${p.id === state.playerId ? 'is-self' : ''}">
          <td><strong>#${p.rank}</strong></td>
          <td><span class="color-dot" style="background:${p.color}"></span>${escapeHtml(p.avatar)} ${escapeHtml(p.nickname)}</td>
          <td><strong>${p.score}</strong></td>
          <td>${p.guessedCount}</td>
          <td>${p.drawnCorrectCount}</td>
        </tr>`,
      )
      .join('');
  } else {
          els.hudCombo.classList.add('hidden');
        }
      }

      if (msg.autoShuffled && msg.newBoard) {
        setTimeout(() => {
          state.board = msg.newBoard;
          boardRenderer.updateBoard(msg.newBoard);
          sound.shuffle();
          showToast('🔄 检测到死局，已自动重排！', 'warn', 2400);
        }, 260);
      }

      updateGameHud();
      renderScoreboard();
      break;
    }

    case 'match_rejected':
      sound.invalid();
      boardRenderer.flashInvalid(msg.r1, msg.c1, msg.r2, msg.c2);
      break;

    case 'player_progress':
      if (state.room && msg.players) {
        state.room.players = msg.players;
        renderScoreboard();
      }
      break;

    case 'player_finished':
      if (state.room && msg.players) state.room.players = msg.players;
      if (msg.playerId === state.playerId) {
        state.myFinished = true;
        els.finishedBanner.classList.remove('hidden');
        sound.victory();
      }
      showToast(
        `🏁 ${msg.nickname} 第 ${msg.finishRank} 名清盘！（奖励 +${msg.bonus}）`,
        'success',
        3200,
      );
      renderScoreboard();
      break;

    case 'hint_result':
      state.hintsLeft = msg.hintsLeft;
      updateGameHud();
      sound.hint();
      boardRenderer.showHint(msg.pair);
      break;

    case 'board_shuffled':
      state.board = msg.board;
      state.shufflesLeft = msg.shufflesLeft;
      state.selectedTile = null;
      boardRenderer.updateBoard(msg.board);
      sound.shuffle();
      updateGameHud();
      showToast('🔀 已重新排列棋盘', 'info', 1800);
      break;

    // ===== Halli Galli =====
    case 'hg_start':
      els.resultModal.classList.add('hidden');
      setActiveView('halligalli');
      halliGalliUI.renderState(msg.state, state.playerId, state.room?.code);
      sound.countdownTick(true);
      break;

    case 'hg_state':
      if (msg.state?.lastEvent?.kind === 'flip') halliGalliUI.handleFlipSound();
      halliGalliUI.renderState(msg.state, state.playerId, state.room?.code);
      break;

    case 'hg_bell_result':
      halliGalliUI.handleBellResult(msg);
      break;

    case 'hg_ring_late':
      showToast(msg.message || '慢了一步！', 'warn', 1600);
      break;

    // ===== Stuck On Me =====
    case 'som_start':
      els.resultModal.classList.add('hidden');
      stuckOnMeUI.resetForNewMatch();
      setActiveView('stuckonme');
      stuckOnMeUI.renderState(msg.state, state.playerId, isHost());
      sound.countdownTick(true);
      showToast('已发牌！看看大家头顶是什么吧', 'success', 2200);
      break;

    case 'som_state':
      stuckOnMeUI.renderState(msg.state, state.playerId, isHost());
      break;

    case 'som_guess_result':
      stuckOnMeUI.handleGuessResult(msg);
      break;

    // ===== Draw & Guess =====
    case 'dg_start':
      els.resultModal.classList.add('hidden');
      setActiveView('drawguess');
      drawGuessUI.renderState(msg.state, state.playerId, state.room?.code);
      break;

    case 'dg_state':
      drawGuessUI.renderState(msg.state, state.playerId, state.room?.code);
      break;

    case 'dg_timer':
      drawGuessUI.syncTimer(msg.remainingMs);
      break;

    case 'dg_stroke_event':
      drawGuessUI.handleStrokeEvent(msg);
      break;

    case 'dg_feed_event':
      drawGuessUI.handleFeedEvent(msg.entry);
      break;

    case 'dg_close_hint':
      drawGuessUI.handleCloseHint(msg.text);
      break;

    // ===== Shared Game Over / Social =====
    case 'game_over':
      stopAllGameTimers();
      state.room = msg.room;
      els.countdownOverlay.classList.add('hidden');
      sound.victory();
      showResultModal(msg);
      break;

    case 'chat_message':
      pushChatEntry({
        kind: 'chat',
        nickname: msg.nickname,
        avatar: msg.avatar,
        color: msg.color,
        text: msg.text,
      });
      break;

    case 'reaction_event':
      sound.reaction();
      pushChatEntry({
        kind: 'reaction',
        nickname: msg.nickname,
        avatar: msg.avatar,
        color: msg.color,
        emoji: msg.emoji,
        label: msg.label,
      });
      if (state.room?.status === 'playing') {
        showToast(`${msg.avatar} ${msg.nickname}：${msg.emoji} ${msg.label}`, 'info', 2000);
      }
      break;
  }
}

function updateInviteUrlInBar(code) {
  try {
    const url = new URL(location.href);
    url.searchParams.set('room', code);
    history.replaceState(null, '', url.toString());
  } catch {
    // ignore
  }
}

function startCountdownUI(durationMs) {
  clearInterval(state.countdownInterval);
  const startAt = Date.now();
  let lastShown = null;
  els.countdownOverlay.classList.remove('hidden');

  const tick = () => {
    const left = durationMs - (Date.now() - startAt);
    const sec = Math.max(1, Math.ceil(left / 1000));
    if (sec !== lastShown) {
      lastShown = sec;
      els.countdownNumber.textContent = String(sec);
      els.countdownNumber.style.animation = 'none';
      void els.countdownNumber.offsetWidth;
      els.countdownNumber.style.animation = '';
      sound.countdownTick(false);
    }
    if (left <= 0) {
      clearInterval(state.countdownInterval);
      state.countdownInterval = null;
    }
  };
  tick();
  state.countdownInterval = setInterval(tick, 120);
}

function syncTimerBase(remainingMs) {
  state.timerBaseMs = remainingMs;
  state.timerReceivedAt = Date.now();
  updateTimerDisplay();
}

function startLocalTimerTick() {
  clearInterval(state.timerInterval);
  state.timerInterval = setInterval(updateTimerDisplay, 250);
}

function stopAllGameTimers() {
  clearInterval(state.countdownInterval);
  state.countdownInterval = null;
  clearInterval(state.timerInterval);
  state.timerInterval = null;
  halliGalliUI.stop();
  drawGuessUI.stop();
}

function updateTimerDisplay() {
  if (state.timerBaseMs === null || state.timerBaseMs === undefined) {
    els.hudTimer.textContent = '不限时';
    els.hudTimer.classList.remove('urgent');
    return;
  }
  const currentMs = Math.max(0, state.timerBaseMs - (Date.now() - state.timerReceivedAt));
  els.hudTimer.textContent = formatTime(currentMs);
  els.hudTimer.classList.toggle('urgent', currentMs <= 15000 || state.sprintMode);
}

function handleTileClick(r, c) {
  if (!state.room || state.room.gameType !== 'lianliankan' || state.room.status !== 'playing') return;
  if (state.room.settings.mode === 'race' && state.myFinished) return;
  if (!state.board || !state.board[r]?.[c]) return;

  sound.unlock();

  if (state.selectedTile && state.selectedTile.r === r && state.selectedTile.c === c) {
    state.selectedTile = null;
    boardRenderer.setSelected(null);
    if (state.room.settings.mode === 'shared') send({ type: 'select_tile', tile: null });
    return;
  }

  if (!state.selectedTile) {
    state.selectedTile = { r, c };
    boardRenderer.setSelected(state.selectedTile);
    sound.select();
    if (state.room.settings.mode === 'shared') send({ type: 'select_tile', tile: state.selectedTile });
    return;
  }

  const prev = state.selectedTile;
  const prevVal = state.board[prev.r]?.[prev.c];
  const currVal = state.board[r]?.[c];

  if (!prevVal || prevVal !== currVal) {
    sound.select();
    state.selectedTile = { r, c };
    boardRenderer.setSelected(state.selectedTile);
    if (state.room.settings.mode === 'shared') send({ type: 'select_tile', tile: state.selectedTile });
    return;
  }

  state.selectedTile = null;
  boardRenderer.setSelected(null);
  if (state.room.settings.mode === 'shared') send({ type: 'select_tile', tile: null });
  send({ type: 'attempt_match', r1: prev.r, c1: prev.c, r2: r, c2: c });
}

function renderLobby() {
  const room = state.room;
  if (!room) return;
  const amHost = isHost();
  const self = getSelfPlayer();
  const gType = room.gameType || 'lianliankan';

  els.lobbyGameBadge.textContent = `${room.gameIcon || '🔗'} ${room.gameName || '极速连连看'}`;
  els.lobbyRoomCode.textContent = room.code;
  els.lobbySeatCount.textContent = `${room.players.length} / ${room.maxPlayers} 人`;

  const slotsHtml = [];
  for (let i = 0; i < room.maxPlayers; i++) {
    const p = room.players[i];
    if (p) {
      const badges = [];
      if (p.isHost) badges.push('<span class="mini-badge badge-host">👑 房主</span>');
      if (p.id === state.playerId) badges.push('<span class="mini-badge badge-self">我</span>');
      if (!p.connected) {
        badges.push('<span class="mini-badge badge-offline">重连中</span>');
      } else if (!p.isHost) {
        badges.push(
          p.ready
            ? '<span class="mini-badge badge-ready">✓ 已准备</span>'
            : '<span class="mini-badge badge-waiting">未准备</span>',
        );
      }

      slotsHtml.push(`
        <div class="slot-card slot-occupied ${p.connected ? '' : 'disconnected'}" style="--player-color: ${p.color}">
          <div class="slot-avatar">${escapeHtml(p.avatar)}</div>
          <div class="slot-name">${escapeHtml(p.nickname)}</div>
          <div class="slot-badges">${badges.join('')}</div>
        </div>
      `);
    } else if (gType === 'drawguess') {
    els.resultTableHead.innerHTML = '<tr><th>名次</th><th>玩家</th><th>总分</th><th>猜中次数</th><th>画作被猜中</th></tr>';
    els.resultTableBody.innerHTML = rankings
      .map(
        (p) => `
        <tr class="${p.id === state.playerId ? 'is-self' : ''}">
          <td><strong>#${p.rank}</strong></td>
          <td><span class="color-dot" style="background:${p.color}"></span>${escapeHtml(p.avatar)} ${escapeHtml(p.nickname)}</td>
          <td><strong>${p.score}</strong></td>
          <td>${p.guessedCount}</td>
          <td>${p.drawnCorrectCount}</td>
        </tr>`,
      )
      .join('');
  } else {
      slotsHtml.push(`
        <div class="slot-card slot-empty">
          <div style="font-size:22px;opacity:0.4">＋</div>
          <div>等待好友加入</div>
          <div style="font-size:11px;opacity:0.7">座位 ${i + 1}</div>
        </div>
      `);
    }
  }
  els.lobbySlots.innerHTML = slotsHtml.join('');

  // Toggle game-specific settings panels
  els.settingsRoleHint.textContent = amHost ? '你可以调整设置' : '由房主设置';
  els.settingsLlk.classList.toggle('hidden', gType !== 'lianliankan');
  els.settingsHg.classList.toggle('hidden', gType !== 'halligalli');
  els.settingsSom.classList.toggle('hidden', gType !== 'stuckonme');
  els.settingsDg.classList.toggle('hidden', gType !== 'drawguess');

  const segKeys =
    gType === 'halligalli'
      ? ['deckSize', 'flipMode']
      : gType === 'stuckonme'
        ? ['deck']
        : gType === 'drawguess'
          ? ['category', 'drawTime', 'roundsPerPlayer']
          : ['mode', 'boardSize', 'theme', 'timeLimit'];

  segKeys.forEach((key) => {
    const container = document.getElementById(`setting-${key}`);
    if (!container) return;
    const current = String(room.settings[key]);
    container.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.value === current);
      btn.disabled = !amHost;
    });
  });

  if (gType === 'stuckonme') {
    els.somCustomWrap.classList.toggle('hidden', room.settings.deck !== 'custom');
    if (document.activeElement !== els.inputCustomWords) {
      els.inputCustomWords.value = room.settings.customWords || '';
    }
    els.inputCustomWords.disabled = !amHost;
  } else if (gType === 'drawguess') {
    els.dgCustomWrap.classList.toggle('hidden', room.settings.category !== 'custom');
    if (document.activeElement !== els.inputDgCustomWords) {
      els.inputDgCustomWords.value = room.settings.customWords || '';
    }
    els.inputDgCustomWords.disabled = !amHost;
  }

  // CTA buttons
  const minPlayers = room.minPlayers || 1;
  const connected = room.players.filter((p) => p.connected);
  if (amHost) {
    els.btnReady.classList.add('hidden');
    els.btnStartGame.classList.remove('hidden');
    const enough = connected.length >= minPlayers;
    const allReady = connected.length <= 1 || connected.every((p) => p.isHost || p.ready);
    els.btnStartGame.disabled = !enough || !allReady;
    if (!enough) {
      els.lobbyWaitTip.textContent = `至少需要 ${minPlayers} 位玩家才能开局（可复制邀请链接或新开标签页试玩）`;
    } else if (!allReady) {
      els.lobbyWaitTip.textContent = '还有好友未点击「准备」';
    } else if (connected.length === 1) {
      els.lobbyWaitTip.textContent = '可单人开练，也可复制链接叫上最多 5 位朋友！';
    } else if (gType === 'drawguess') {
    els.resultTableHead.innerHTML = '<tr><th>名次</th><th>玩家</th><th>总分</th><th>猜中次数</th><th>画作被猜中</th></tr>';
    els.resultTableBody.innerHTML = rankings
      .map(
        (p) => `
        <tr class="${p.id === state.playerId ? 'is-self' : ''}">
          <td><strong>#${p.rank}</strong></td>
          <td><span class="color-dot" style="background:${p.color}"></span>${escapeHtml(p.avatar)} ${escapeHtml(p.nickname)}</td>
          <td><strong>${p.score}</strong></td>
          <td>${p.guessedCount}</td>
          <td>${p.drawnCorrectCount}</td>
        </tr>`,
      )
      .join('');
  } else {
      els.lobbyWaitTip.textContent = '所有玩家已准备，随时开局！';
    }
  } else if (gType === 'drawguess') {
    els.resultTableHead.innerHTML = '<tr><th>名次</th><th>玩家</th><th>总分</th><th>猜中次数</th><th>画作被猜中</th></tr>';
    els.resultTableBody.innerHTML = rankings
      .map(
        (p) => `
        <tr class="${p.id === state.playerId ? 'is-self' : ''}">
          <td><strong>#${p.rank}</strong></td>
          <td><span class="color-dot" style="background:${p.color}"></span>${escapeHtml(p.avatar)} ${escapeHtml(p.nickname)}</td>
          <td><strong>${p.score}</strong></td>
          <td>${p.guessedCount}</td>
          <td>${p.drawnCorrectCount}</td>
        </tr>`,
      )
      .join('');
  } else {
    els.btnStartGame.classList.add('hidden');
    els.btnReady.classList.remove('hidden');
    const ready = Boolean(self?.ready);
    els.btnReady.textContent = ready ? '取消准备' : '✋ 准备就绪';
    els.btnReady.className = ready ? 'btn btn-ghost btn-lg' : 'btn btn-secondary btn-lg';
    els.lobbyWaitTip.textContent = ready ? '已准备，等待房主开始游戏…' : '点击准备后，房主即可开始对局';
  }
}

function updateGameHud() {
  const room = state.room;
  if (!room || room.gameType !== 'lianliankan') return;
  const isRace = room.settings.mode === 'race';
  const self = getSelfPlayer();

  els.hudModeBadge.textContent = isRace ? '🏁 同图竞速' : '⚔️ 同屏抢消';
  els.hudRoomBadge.textContent = `房间 ${room.code}`;
  els.hudRemaining.textContent = String(
    isRace ? (self?.remainingPairs ?? room.totalPairs) : room.remainingPairs,
  );
  els.hintCount.textContent = String(state.hintsLeft);
  els.btnHint.disabled = state.hintsLeft <= 0 || state.myFinished || room.status !== 'playing';

  if (isRace) {
    els.btnShuffle.classList.remove('hidden');
    els.shuffleCount.textContent = String(state.shufflesLeft);
    els.btnShuffle.disabled = state.shufflesLeft <= 0 || state.myFinished || room.status !== 'playing';
  } else if (gType === 'drawguess') {
    els.resultTableHead.innerHTML = '<tr><th>名次</th><th>玩家</th><th>总分</th><th>猜中次数</th><th>画作被猜中</th></tr>';
    els.resultTableBody.innerHTML = rankings
      .map(
        (p) => `
        <tr class="${p.id === state.playerId ? 'is-self' : ''}">
          <td><strong>#${p.rank}</strong></td>
          <td><span class="color-dot" style="background:${p.color}"></span>${escapeHtml(p.avatar)} ${escapeHtml(p.nickname)}</td>
          <td><strong>${p.score}</strong></td>
          <td>${p.guessedCount}</td>
          <td>${p.drawnCorrectCount}</td>
        </tr>`,
      )
      .join('');
  } else {
    els.btnShuffle.classList.add('hidden');
  }
}

function renderScoreboard() {
  const room = state.room;
  if (!room || room.gameType !== 'lianliankan') return;
  const isRace = room.settings.mode === 'race';
  const sorted = room.players.slice();

  if (isRace) {
    sorted.sort((a, b) => {
      const aFin = a.finishRank !== null;
      const bFin = b.finishRank !== null;
      if (aFin !== bFin) return aFin ? -1 : 1;
      if (aFin && bFin) return a.finishRank - b.finishRank;
      if (b.pairsCleared !== a.pairsCleared) return b.pairsCleared - a.pairsCleared;
      return b.score - a.score;
    });
  } else if (gType === 'drawguess') {
    els.resultTableHead.innerHTML = '<tr><th>名次</th><th>玩家</th><th>总分</th><th>猜中次数</th><th>画作被猜中</th></tr>';
    els.resultTableBody.innerHTML = rankings
      .map(
        (p) => `
        <tr class="${p.id === state.playerId ? 'is-self' : ''}">
          <td><strong>#${p.rank}</strong></td>
          <td><span class="color-dot" style="background:${p.color}"></span>${escapeHtml(p.avatar)} ${escapeHtml(p.nickname)}</td>
          <td><strong>${p.score}</strong></td>
          <td>${p.guessedCount}</td>
          <td>${p.drawnCorrectCount}</td>
        </tr>`,
      )
      .join('');
  } else {
    sorted.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.pairsCleared - a.pairsCleared;
    });
  }

  els.scoreboardMeta.textContent = `${room.players.length} 人对战`;
  const totalPairs = Math.max(1, room.totalPairs || 1);

  els.scoreboardList.innerHTML = sorted
    .map((p, idx) => {
      const pct = Math.min(100, Math.round(((p.pairsCleared || 0) / totalPairs) * 100));
      const rankLabel = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : String(idx + 1);
      const comboBadge = p.combo >= 2 ? `<span class="sb-combo-pill">×${p.combo}</span>` : '';
      const statusText = p.finishRank
        ? `第 ${p.finishRank} 名完赛`
        : isRace
          ? `剩 ${p.remainingPairs} 对`
          : `消 ${p.pairsCleared} 对`;

      return `
        <div class="sb-row ${p.id === state.playerId ? 'is-self' : ''} ${p.connected ? '' : 'disconnected'}" style="--player-color: ${p.color}">
          <div class="sb-top">
            <div class="sb-player">
              <span class="sb-rank">${rankLabel}</span>
              <span class="sb-avatar">${escapeHtml(p.avatar)}</span>
              <span class="sb-name">${escapeHtml(p.nickname)}${p.id === state.playerId ? ' (我)' : ''}</span>
            </div>
            <span class="sb-score">${p.score}</span>
          </div>
          <div class="sb-meta">
            <span>${p.connected ? statusText : '重连中…'}</span>
            ${comboBadge}
          </div>
          ${isRace ? `<div class="sb-progress"><div class="sb-progress-bar" style="width:${pct}%"></div></div>` : ''}
        </div>
      `;
    })
    .join('');
}

function showResultModal(data) {
  const gType = data.gameType || state.room?.gameType || 'lianliankan';
  const reasonMap = {
    cleared: '棋盘已全部清空！',
    all_finished: '所有玩家均已完成清盘！',
    timeout: '时间到，比赛结束！',
    sprint_ended: '冲刺倒计时结束！',
    last_standing: '决出最后赢家！',
    all_solved: '本轮猜牌已全部完成！',
    revealed: '房主已提前揭晓全部头牌！',
    completed: '所有轮次作画已全部完成！',
  };
  els.resultReason.textContent = reasonMap[data.reason] || '本局比赛已结束';

  const rankings = data.rankings || [];
  const top3 = rankings.slice(0, 3);
  const medals = ['🥇', '🥈', '🥉'];

  els.resultPodium.innerHTML = top3
    .map((p, i) => {
      const sub =
        gType === 'halligalli'
          ? `${p.totalCards} 张牌`
          : gType === 'stuckonme'
            ? p.secretCard?.name || '-'
            : `${p.score} 分`;
      return `
        <div class="podium-card podium-${i + 1}">
          <div class="podium-medal">${medals[i]}</div>
          <div class="podium-avatar">${escapeHtml(p.avatar)}</div>
          <div class="podium-name">${escapeHtml(p.nickname)}</div>
          <div class="podium-score">${escapeHtml(sub)}</div>
        </div>
      `;
    })
    .join('');

  if (gType === 'halligalli') {
    els.resultTableHead.innerHTML = '<tr><th>名次</th><th>玩家</th><th>剩余牌数</th><th>拍对</th><th>拍错</th><th>状态</th></tr>';
    els.resultTableBody.innerHTML = rankings
      .map(
        (p) => `
        <tr class="${p.id === state.playerId ? 'is-self' : ''}">
          <td><strong>#${p.rank}</strong></td>
          <td><span class="color-dot" style="background:${p.color}"></span>${escapeHtml(p.avatar)} ${escapeHtml(p.nickname)}</td>
          <td><strong>${p.totalCards}</strong></td>
          <td>${p.bellsWon}</td>
          <td>${p.bellsWrong}</td>
          <td>${p.eliminated ? '出局' : '存活'}</td>
        </tr>`,
      )
      .join('');
  } else if (gType === 'stuckonme') {
    els.resultTableHead.innerHTML = '<tr><th>名次</th><th>玩家</th><th>头牌身份</th><th>猜错</th><th>状态</th></tr>';
    els.resultTableBody.innerHTML = rankings
      .map(
        (p) => `
        <tr class="${p.id === state.playerId ? 'is-self' : ''}">
          <td><strong>#${p.rank}</strong></td>
          <td><span class="color-dot" style="background:${p.color}"></span>${escapeHtml(p.avatar)} ${escapeHtml(p.nickname)}</td>
          <td><strong>${escapeHtml(p.secretCard?.name || '-')}</strong></td>
          <td>${p.wrongGuesses}</td>
          <td>${p.solved ? `第 ${p.solveRank} 名猜中` : '揭晓'}</td>
        </tr>`,
      )
      .join('');
  } else if (gType === 'drawguess') {
    els.resultTableHead.innerHTML = '<tr><th>名次</th><th>玩家</th><th>总分</th><th>猜中次数</th><th>画作被猜中</th></tr>';
    els.resultTableBody.innerHTML = rankings
      .map(
        (p) => `
        <tr class="${p.id === state.playerId ? 'is-self' : ''}">
          <td><strong>#${p.rank}</strong></td>
          <td><span class="color-dot" style="background:${p.color}"></span>${escapeHtml(p.avatar)} ${escapeHtml(p.nickname)}</td>
          <td><strong>${p.score}</strong></td>
          <td>${p.guessedCount}</td>
          <td>${p.drawnCorrectCount}</td>
        </tr>`,
      )
      .join('');
  } else {
    els.resultTableHead.innerHTML = '<tr><th>名次</th><th>玩家</th><th>得分</th><th>消除对数</th><th>最高连击</th><th>状态</th></tr>';
    els.resultTableBody.innerHTML = rankings
      .map((p) => {
        const status = p.finishRank
          ? `完赛 (${formatDuration(p.finishTimeMs)})`
          : data.mode === 'race'
            ? `剩 ${p.remainingPairs} 对`
            : '已结束';
        return `
          <tr class="${p.id === state.playerId ? 'is-self' : ''}">
            <td><strong>#${p.rank}</strong></td>
            <td><span class="color-dot" style="background:${p.color}"></span>${escapeHtml(p.avatar)} ${escapeHtml(p.nickname)}</td>
            <td><strong>${p.score}</strong></td>
            <td>${p.pairsCleared}</td>
            <td>×${p.maxCombo || 0}</td>
            <td>${status}</td>
          </tr>`;
      })
      .join('');
  }

  const amHost = isHost();
  els.btnReturnLobby.classList.toggle('hidden', !amHost);
  els.resultWaitHint.classList.toggle('hidden', amHost);
  els.resultModal.classList.remove('hidden');
}

function pushChatEntry(entry) {
  state.chatLog.push(entry);
  if (state.chatLog.length > 50) state.chatLog.shift();
  renderChatLists();
}

function renderChatLists() {
  const html = state.chatLog
    .map((item) => {
      if (item.kind === 'reaction') {
        return `
          <div class="chat-item">
            <span class="chat-author" style="color:${item.color}">${escapeHtml(item.avatar)} ${escapeHtml(item.nickname)}</span>
            <span class="chat-reaction">${item.emoji} ${escapeHtml(item.label)}</span>
          </div>`;
      }
      return `
        <div class="chat-item">
          <span class="chat-author" style="color:${item.color}">${escapeHtml(item.avatar)} ${escapeHtml(item.nickname)}:</span>
          <span>${escapeHtml(item.text)}</span>
        </div>`;
    })
    .join('');

  [els.lobbyChatList, els.gameChatList].forEach((box) => {
    if (!box) return;
    box.innerHTML = html;
    box.scrollTop = box.scrollHeight;
  });
}

function renderReactionBars() {
  const html = REACTIONS.map(
    (r) => `<button type="button" class="reaction-btn" data-emoji="${r.emoji}">${r.emoji} ${r.label}</button>`,
  ).join('');
  els.lobbyReactions.innerHTML = html;
  els.gameReactions.innerHTML = html;

  [els.lobbyReactions, els.gameReactions].forEach((bar) => {
    bar.addEventListener('click', (e) => {
      const btn = e.target.closest('.reaction-btn');
      if (!btn) return;
      sound.unlock();
      send({ type: 'reaction', emoji: btn.dataset.emoji });
    });
  });
}

function saveProfile() {
  const nickname = els.inputNickname.value.trim().slice(0, 14);
  const avatar = getSelectedAvatar();
  try {
    localStorage.setItem(NICKNAME_KEY, nickname);
    localStorage.setItem(AVATAR_KEY, avatar);
  } catch {
    // ignore
  }
  return { nickname, avatar };
}

function bindEvents() {
  els.inputNickname.value = localStorage.getItem(NICKNAME_KEY) || '';
  selectAvatar(localStorage.getItem(AVATAR_KEY) || '🦊');

  const params = new URLSearchParams(location.search);
  const urlRoom = (params.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  if (urlRoom) {
    els.inputRoomCode.value = urlRoom;
    els.inputNickname.focus();
  }

  els.avatarPicker.addEventListener('click', (e) => {
    const btn = e.target.closest('.avatar-btn');
    if (!btn) return;
    selectAvatar(btn.dataset.avatar);
    saveProfile();
    sound.unlock();
    sound.select();
  });

  // Create room per game card
  document.querySelectorAll('[data-create-game]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.unlock();
      const { nickname, avatar } = saveProfile();
      const payload = {
        type: 'create_room',
        gameType: btn.dataset.createGame,
        nickname,
        avatar,
      };
      if (!send(payload)) {
        state.pendingAction = payload;
        showToast('正在连接服务器，请稍候…', 'warn');
      }
    });
  });

  // Join room
  els.formJoinRoom.addEventListener('submit', (e) => {
    e.preventDefault();
    sound.unlock();
    const code = els.inputRoomCode.value.trim().toUpperCase();
    if (code.length < 4) {
      showToast('请输入 4 位房间号', 'error');
      els.inputRoomCode.focus();
      return;
    }
    const { nickname, avatar } = saveProfile();
    const payload = { type: 'join_room', roomCode: code, nickname, avatar };
    if (!send(payload)) {
      state.pendingAction = payload;
      showToast('正在连接服务器，请稍候…', 'warn');
    }
  });

  // Copy invite link
  els.btnCopyInvite.addEventListener('click', async () => {
    if (!state.room) return;
    const url = new URL(location.origin + location.pathname);
    url.searchParams.set('room', state.room.code);
    const inviteText = url.toString();
    try {
      await navigator.clipboard.writeText(inviteText);
      showToast('📋 已复制邀请链接，发给朋友即可加入！', 'success');
    } catch {
      prompt('复制以下链接发给朋友：', inviteText);
    }
  });

  // Segmented settings for all 4 games
  ['mode', 'boardSize', 'theme', 'timeLimit', 'deckSize', 'flipMode', 'deck', 'category', 'drawTime', 'roundsPerPlayer'].forEach((key) => {
    const container = document.getElementById(`setting-${key}`);
    container?.addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn');
      if (!btn || !isHost()) return;
      const val =
        key === 'timeLimit' || key === 'drawTime' || key === 'roundsPerPlayer'
          ? Number(btn.dataset.value)
          : btn.dataset.value;
      send({ type: 'update_settings', settings: { [key]: val } });
    });
  });

  // Custom words input sync (debounced)
  els.inputCustomWords.addEventListener('input', () => {
    if (!isHost()) return;
    clearTimeout(state.customWordsTimer);
    state.customWordsTimer = setTimeout(() => {
      send({
        type: 'update_settings',
        settings: { customWords: els.inputCustomWords.value },
      });
    }, 280);
  });

  els.inputDgCustomWords.addEventListener('input', () => {
    if (!isHost()) return;
    clearTimeout(state.dgCustomWordsTimer);
    state.dgCustomWordsTimer = setTimeout(() => {
      send({
        type: 'update_settings',
        settings: { customWords: els.inputDgCustomWords.value },
      });
    }, 280);
  });

  els.btnReady.addEventListener('click', () => {
    sound.unlock();
    send({ type: 'toggle_ready' });
  });

  els.btnStartGame.addEventListener('click', () => {
    sound.unlock();
    if (state.room?.gameType === 'stuckonme' && state.room.settings.deck === 'custom') {
      send({
        type: 'update_settings',
        settings: { customWords: els.inputCustomWords.value },
      });
    } else if (state.room?.gameType === 'drawguess' && state.room.settings.category === 'custom') {
      send({
        type: 'update_settings',
        settings: { customWords: els.inputDgCustomWords.value },
      });
    }
    send({ type: 'start_game' });
  });

  els.btnHint.addEventListener('click', () => {
    sound.unlock();
    send({ type: 'request_hint' });
  });

  els.btnShuffle.addEventListener('click', () => {
    sound.unlock();
    send({ type: 'request_shuffle' });
  });

  els.btnSoundLobby.addEventListener('click', toggleSound);
  els.btnSoundGame.addEventListener('click', toggleSound);
  els.btnLeaveLobby.addEventListener('click', () => send({ type: 'leave_room' }));
  els.btnLeaveGame.addEventListener('click', leaveWithConfirm);
  els.btnResultLeave.addEventListener('click', () => send({ type: 'leave_room' }));
  els.btnReturnLobby.addEventListener('click', () => send({ type: 'return_to_lobby' }));

  [
    [els.formLobbyChat, els.inputLobbyChat],
    [els.formGameChat, els.inputGameChat],
  ].forEach(([form, input]) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      send({ type: 'chat', text });
      input.value = '';
    });
  });

  window.addEventListener('keydown', (e) => {
    if (!els.viewGame.classList.contains('active')) return;
    if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') return;
    if (e.key === 'Escape' && state.selectedTile) {
      state.selectedTile = null;
      boardRenderer.setSelected(null);
      if (state.room?.settings.mode === 'shared') send({ type: 'select_tile', tile: null });
    } else if ((e.key === 'h' || e.key === 'H') && !els.btnHint.disabled) {
      send({ type: 'request_hint' });
    }
  });

  els.inputRoomCode.addEventListener('input', () => {
    els.inputRoomCode.value = els.inputRoomCode.value
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 4);
  });
}

renderReactionBars();
updateSoundButtons();
bindEvents();
connectWebSocket();
