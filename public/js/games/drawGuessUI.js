const BRUSH_COLORS = [
  '#262322',
  '#EF4444',
  '#F97316',
  '#FACC15',
  '#10B981',
  '#2D8CFF',
  '#8B5CF6',
  '#EC4899',
];

const BRUSH_SIZES = [
  { size: 4, label: '细' },
  { size: 8, label: '中' },
  { size: 16, label: '粗' },
];

const CANVAS_BG = '#FFFFFF';
const ASPECT_W = 4;
const ASPECT_H = 3;

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class DrawGuessUI {
  constructor({ rootEl, send, sound, showToast, onLeave, onToggleSound }) {
    this.rootEl = rootEl;
    this.send = send;
    this.sound = sound;
    this.showToast = showToast;
    this.onLeave = onLeave;
    this.onToggleSound = onToggleSound;

    this.state = null;
    this.myPlayerId = null;
    this.roomCode = '';
    this.strokes = [];
    this.strokeMap = new Map();
    this.brushColor = BRUSH_COLORS[0];
    this.brushSize = 8;
    this.eraser = false;
    this.drawingStroke = null;
    this.pendingPoints = [];
    this.flushTimer = null;
    this.timerBaseMs = null;
    this.timerReceivedAt = 0;
    this.timerInterval = null;
    this.feedLog = [];
    this.lastPhaseKey = null;

    this._initSkeleton();
    this._bindCanvas();
  }

  _initSkeleton() {
    this.rootEl.innerHTML = `
      <header class="game-hud dg-hud">
        <div class="hud-left">
          <span id="dg-turn-badge" class="mode-badge dg-mode-badge">🎨 第 1/1 轮</span>
          <div id="dg-word-pill" class="hud-pill dg-word-pill">准备中…</div>
        </div>
        <div class="hud-center">
          <div id="dg-timer" class="hud-pill hud-timer">--s</div>
        </div>
        <div class="hud-right">
          <button id="dg-btn-sound" type="button" class="btn btn-ghost btn-sm" title="切换音效">🔊</button>
          <button id="dg-btn-leave" type="button" class="btn btn-ghost btn-sm">退出</button>
        </div>
      </header>

      <div class="dg-layout">
        <div id="dg-players-strip" class="dg-players-strip"></div>

        <div class="dg-canvas-shell">
          <div class="dg-canvas-wrap">
            <canvas id="dg-canvas" class="dg-canvas"></canvas>

            <div id="dg-overlay" class="dg-overlay hidden">
              <div id="dg-overlay-box" class="dg-overlay-box"></div>
            </div>
          </div>
        </div>

        <div id="dg-drawer-bar" class="dg-drawer-bar hidden">
          <div class="dg-colors-row">
            ${BRUSH_COLORS.map(
              (c, i) =>
                `<button type="button" class="dg-swatch ${i === 0 ? 'active' : ''}" data-color="${c}" style="background:${c}" aria-label="画笔颜色"></button>`,
            ).join('')}
            <button type="button" id="dg-btn-eraser" class="dg-tool-btn" title="橡皮擦">🧹</button>
          </div>
          <div class="dg-tools-row">
            <div class="dg-sizes">
              ${BRUSH_SIZES.map(
                (s) =>
                  `<button type="button" class="dg-size-btn ${s.size === 8 ? 'active' : ''}" data-size="${s.size}"><span style="width:${Math.min(18, s.size + 4)}px;height:${Math.min(18, s.size + 4)}px"></span></button>`,
              ).join('')}
            </div>
            <div class="dg-actions">
              <button type="button" id="dg-btn-undo" class="btn btn-ghost btn-sm">↩️ 撤销</button>
              <button type="button" id="dg-btn-clear" class="btn btn-ghost btn-sm">🗑️ 清空</button>
            </div>
          </div>
        </div>

        <div class="dg-feed-card">
          <div id="dg-feed-list" class="dg-feed-list"></div>
          <form id="dg-guess-form" class="dg-guess-form">
            <input id="dg-guess-input" type="text" class="text-input text-input-sm" maxlength="32" placeholder="输入你的猜测…" autocomplete="off" />
            <button id="dg-guess-btn" type="submit" class="btn btn-primary btn-sm">猜！</button>
          </form>
        </div>
      </div>
    `;

    this.els = {
      turnBadge: this.rootEl.querySelector('#dg-turn-badge'),
      wordPill: this.rootEl.querySelector('#dg-word-pill'),
      timer: this.rootEl.querySelector('#dg-timer'),
      btnSound: this.rootEl.querySelector('#dg-btn-sound'),
      btnLeave: this.rootEl.querySelector('#dg-btn-leave'),
      playersStrip: this.rootEl.querySelector('#dg-players-strip'),
      canvas: this.rootEl.querySelector('#dg-canvas'),
      overlay: this.rootEl.querySelector('#dg-overlay'),
      overlayBox: this.rootEl.querySelector('#dg-overlay-box'),
      drawerBar: this.rootEl.querySelector('#dg-drawer-bar'),
      btnEraser: this.rootEl.querySelector('#dg-btn-eraser'),
      btnUndo: this.rootEl.querySelector('#dg-btn-undo'),
      btnClear: this.rootEl.querySelector('#dg-btn-clear'),
      feedList: this.rootEl.querySelector('#dg-feed-list'),
      guessForm: this.rootEl.querySelector('#dg-guess-form'),
      guessInput: this.rootEl.querySelector('#dg-guess-input'),
      guessBtn: this.rootEl.querySelector('#dg-guess-btn'),
    };
    this.ctx = this.els.canvas.getContext('2d');

    this.els.btnSound.addEventListener('click', () => this.onToggleSound());
    this.els.btnLeave.addEventListener('click', () => this.onLeave());

    this.els.drawerBar.querySelectorAll('.dg-swatch').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.eraser = false;
        this.brushColor = btn.dataset.color;
        this.els.btnEraser.classList.remove('active');
        this.els.drawerBar.querySelectorAll('.dg-swatch').forEach((s) => s.classList.toggle('active', s === btn));
      });
    });

    this.els.btnEraser.addEventListener('click', () => {
      this.eraser = !this.eraser;
      this.els.btnEraser.classList.toggle('active', this.eraser);
      this.els.drawerBar.querySelectorAll('.dg-swatch').forEach((s) => s.classList.toggle('active', !this.eraser && s.dataset.color === this.brushColor));
    });

    this.els.drawerBar.querySelectorAll('.dg-size-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.brushSize = Number(btn.dataset.size) || 8;
        this.els.drawerBar.querySelectorAll('.dg-size-btn').forEach((s) => s.classList.toggle('active', s === btn));
      });
    });

    this.els.btnUndo.addEventListener('click', () => {
      if (!this._canDraw()) return;
      this.send({ type: 'dg_undo' });
    });

    this.els.btnClear.addEventListener('click', () => {
      if (!this._canDraw()) return;
      this.send({ type: 'dg_clear' });
    });

    this.els.guessForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = this.els.guessInput.value.trim();
      if (!text) return;
      this.sound.unlock();
      this.send({ type: 'dg_guess', text });
      this.els.guessInput.value = '';
    });

    window.addEventListener('resize', () => {
      if (this.rootEl.classList.contains('active')) {
        this._resizeCanvas();
      }
    });
  }

  _bindCanvas() {
    const canvas = this.els.canvas;

    const getNormPos = (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      return [Math.round(x * 10000) / 10000, Math.round(y * 10000) / 10000];
    };

    const flushPending = () => {
      if (this.flushTimer) {
        clearTimeout(this.flushTimer);
        this.flushTimer = null;
      }
      if (!this.drawingStroke || this.pendingPoints.length === 0) return;
      const pts = this.pendingPoints.splice(0, this.pendingPoints.length);
      this.send({ type: 'dg_stroke_move', id: this.drawingStroke.id, points: pts });
    };

    const endStroke = () => {
      if (!this.drawingStroke) return;
      flushPending();
      const id = this.drawingStroke.id;
      this.drawingStroke = null;
      this.send({ type: 'dg_stroke_end', id });
    };

    canvas.addEventListener('pointerdown', (e) => {
      if (!this._canDraw()) return;
      e.preventDefault();
      this.sound.unlock();
      canvas.setPointerCapture?.(e.pointerId);

      const [x, y] = getNormPos(e);
      const id = `s_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const color = this.eraser ? CANVAS_BG : this.brushColor;
      const size = this.eraser ? Math.max(18, this.brushSize * 2.2) : this.brushSize;
      const stroke = { id, color, size, points: [[x, y]] };

      this.drawingStroke = stroke;
      this.strokes.push(stroke);
      this.strokeMap.set(id, stroke);
      this._drawSegment(stroke.color, stroke.size, [x, y], [x, y]);
      this.send({ type: 'dg_stroke_start', id, color, size, x, y });
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!this.drawingStroke) return;
      e.preventDefault();
      const pt = getNormPos(e);
      const pts = this.drawingStroke.points;
      const prev = pts[pts.length - 1];
      pts.push(pt);
      this._drawSegment(this.drawingStroke.color, this.drawingStroke.size, prev, pt);
      this.pendingPoints.push(pt);
      if (!this.flushTimer) {
        this.flushTimer = setTimeout(flushPending, 32);
      }
    });

    canvas.addEventListener('pointerup', endStroke);
    canvas.addEventListener('pointercancel', endStroke);
    canvas.addEventListener('pointerleave', () => {
      // Capture keeps move events alive; only end if not captured
    });
  }

  _canDraw() {
    return (
      this.state &&
      this.state.phase === 'drawing' &&
      this.state.drawerId === this.myPlayerId
    );
  }

  _resizeCanvas() {
    const rect = this.els.canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(rect.width * dpr);
    const h = Math.round(rect.height * dpr);
    if (this.els.canvas.width !== w || this.els.canvas.height !== h) {
      this.els.canvas.width = w;
      this.els.canvas.height = h;
    }
    this._redrawAll();
  }

  _redrawAll() {
    const ctx = this.ctx;
    const { width, height } = this.els.canvas;
    if (!ctx || !width || !height) return;
    ctx.fillStyle = CANVAS_BG;
    ctx.fillRect(0, 0, width, height);
    for (const s of this.strokes) {
      if (!s.points || s.points.length === 0) continue;
      if (s.points.length === 1) {
        this._drawSegment(s.color, s.size, s.points[0], s.points[0]);
        continue;
      }
      for (let i = 1; i < s.points.length; i++) {
        this._drawSegment(s.color, s.size, s.points[i - 1], s.points[i]);
      }
    }
  }

  _drawSegment(color, size, p1, p2) {
    const ctx = this.ctx;
    const { width, height } = this.els.canvas;
    if (!ctx || !width || !height) return;
    const scale = width / 600;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = Math.max(1.5, size * scale);

    const x1 = p1[0] * width;
    const y1 = p1[1] * height;
    const x2 = p2[0] * width;
    const y2 = p2[1] * height;

    if (Math.abs(x2 - x1) < 0.2 && Math.abs(y2 - y1) < 0.2) {
      ctx.beginPath();
      ctx.arc(x1, y1, (ctx.lineWidth / 2), 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    ctx.restore();
  }

  updateSoundIcon(icon) {
    this.els.btnSound.textContent = icon;
  }

  stop() {
    clearInterval(this.timerInterval);
    this.timerInterval = null;
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
  }

  syncTimer(remainingMs) {
    this.timerBaseMs = remainingMs;
    this.timerReceivedAt = Date.now();
    this._updateTimerEl();
  }

  _updateTimerEl() {
    if (this.timerBaseMs === null || this.timerBaseMs === undefined) {
      this.els.timer.textContent = '--s';
      this.els.timer.classList.remove('urgent');
      return;
    }
    const left = Math.max(0, this.timerBaseMs - (Date.now() - this.timerReceivedAt));
    const sec = Math.ceil(left / 1000);
    this.els.timer.textContent = `${sec}s`;
    this.els.timer.classList.toggle('urgent', this.state?.phase === 'drawing' && sec <= 10);
  }

  _startTimerTick() {
    clearInterval(this.timerInterval);
    this.timerInterval = setInterval(() => this._updateTimerEl(), 250);
  }

  renderState(dgState, myPlayerId, roomCode) {
    this.state = dgState;
    this.myPlayerId = myPlayerId;
    this.roomCode = roomCode || this.roomCode;
    if (!dgState) return;

    this.strokes = (dgState.strokes || []).map((s) => ({
      id: s.id,
      color: s.color,
      size: s.size,
      points: (s.points || []).map((p) => p.slice()),
    }));
    this.strokeMap.clear();
    this.strokes.forEach((s) => this.strokeMap.set(s.id, s));

    this.feedLog = (dgState.feed || []).slice();
    this.syncTimer(dgState.remainingMs);
    this._startTimerTick();

    const phaseKey = `${dgState.turnIndex}_${dgState.phase}`;
    if (phaseKey !== this.lastPhaseKey) {
      if (dgState.phase === 'choosing' && dgState.drawerId === myPlayerId) {
        this.sound.turnNotify();
      } else if (dgState.phase === 'drawing' && this.lastPhaseKey) {
        this.sound.wordPick();
      }
      this.lastPhaseKey = phaseKey;
    }

    const isDrawer = dgState.drawerId === myPlayerId;
    const hasGuessed = (dgState.guessedIds || []).includes(myPlayerId);
    const drawer = dgState.players.find((p) => p.id === dgState.drawerId);

    // HUD
    this.els.turnBadge.textContent = `🎨 第 ${dgState.turnIndex + 1}/${dgState.totalTurns} 轮`;
    if (dgState.phase === 'choosing') {
      this.els.wordPill.textContent = isDrawer ? '请选择一个题目' : `${drawer?.nickname || ''} 正在选词`;
    } else if (isDrawer && dgState.secretWord) {
      this.els.wordPill.innerHTML = `画：<strong>${escapeHtml(dgState.secretWord)}</strong>`;
    } else if (dgState.phase === 'round_end' && dgState.secretWord) {
      this.els.wordPill.innerHTML = `答案：<strong>${escapeHtml(dgState.secretWord)}</strong>`;
    } else if (hasGuessed && dgState.secretWord) {
      this.els.wordPill.innerHTML = `✅ 已猜中：<strong>${escapeHtml(dgState.secretWord)}</strong>`;
    } else {
      this.els.wordPill.textContent = `${dgState.wordHint || ''} · ${dgState.wordLength}字 · ${dgState.maskedWord || ''}`;
    }

    // Player strip
    this.els.playersStrip.innerHTML = dgState.players
      .map((p) => {
        const badge = p.isDrawer ? '🎨' : p.hasGuessed ? '✅' : '';
        return `
          <div class="dg-player-chip ${p.isDrawer ? 'is-drawer' : ''} ${p.hasGuessed ? 'is-guessed' : ''} ${p.id === myPlayerId ? 'is-self' : ''}" style="--player-color:${p.color}">
            <span class="dg-chip-avatar">${escapeHtml(p.avatar)}</span>
            <div class="dg-chip-info">
              <div class="dg-chip-name">${badge}${escapeHtml(p.nickname)}</div>
              <div class="dg-chip-score">${p.score} 分</div>
            </div>
          </div>
        `;
      })
      .join('');

    // Canvas cursor & toolbar visibility
    const canDraw = this._canDraw();
    this.els.canvas.classList.toggle('can-draw', canDraw);
    this.els.drawerBar.classList.toggle('hidden', !canDraw);

    // Guess input bar
    const canGuess = dgState.phase === 'drawing' && !isDrawer && !hasGuessed;
    this.els.guessForm.classList.toggle('hidden', isDrawer);
    this.els.guessInput.disabled = !canGuess;
    this.els.guessBtn.disabled = !canGuess;
    this.els.guessInput.placeholder = hasGuessed
      ? '你已猜中！等待本轮结束…'
      : dgState.phase === 'drawing'
        ? '输入你的猜测…'
        : '等待下一轮开始…';

    // Overlay states
    if (dgState.phase === 'choosing') {
      this.els.overlay.classList.remove('hidden');
      if (isDrawer && dgState.choices) {
        this.els.overlayBox.innerHTML = `
          <div class="dg-ov-title">🎨 轮到你画画！选一个词：</div>
          <div class="dg-choices">
            ${dgState.choices
              .map(
                (c) => `
              <button type="button" class="dg-choice-btn" data-word="${escapeHtml(c.word)}">
                <strong>${escapeHtml(c.word)}</strong>
                <span>${escapeHtml(c.hint)} · ${Array.from(c.word).length}字</span>
              </button>`,
              )
              .join('')}
          </div>
        `;
        this.els.overlayBox.querySelectorAll('.dg-choice-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            this.sound.unlock();
            this.send({ type: 'dg_choose_word', word: btn.dataset.word });
          });
        });
      } else {
        this.els.overlayBox.innerHTML = `
          <div class="dg-ov-title">${escapeHtml(drawer?.avatar || '🎨')} ${escapeHtml(drawer?.nickname || '')} 正在选词…</div>
          <div class="dg-ov-sub">准备好眼神和手速，马上开猜！</div>
        `;
      }
    } else if (dgState.phase === 'round_end') {
      this.els.overlay.classList.remove('hidden');
      const scoreRows = dgState.players
        .map((p) => {
          const delta = dgState.roundScores?.[p.id] || 0;
          return delta > 0 ? `<span class="dg-round-gain">${escapeHtml(p.nickname)} +${delta}</span>` : '';
        })
        .filter(Boolean)
        .join('');
      this.els.overlayBox.innerHTML = `
        <div class="dg-ov-title">本轮答案：<strong>${escapeHtml(dgState.secretWord || '')}</strong></div>
        <div class="dg-ov-sub">${dgState.endReason === 'all_guessed' ? '🎉 全员猜中！' : '⏰ 时间到！'}</div>
        ${scoreRows ? `<div class="dg-round-gains">${scoreRows}</div>` : ''}
      `;
    } else {
      this.els.overlay.classList.add('hidden');
    }

    this._renderFeed();
    requestAnimationFrame(() => this._resizeCanvas());
  }

  handleStrokeEvent(msg) {
    if (msg.action === 'start' && msg.stroke) {
      const s = {
        id: msg.stroke.id,
        color: msg.stroke.color,
        size: msg.stroke.size,
        points: [[msg.stroke.x, msg.stroke.y]],
      };
      this.strokes.push(s);
      this.strokeMap.set(s.id, s);
      this._drawSegment(s.color, s.size, [msg.stroke.x, msg.stroke.y], [msg.stroke.x, msg.stroke.y]);
    } else if (msg.action === 'move' && Array.isArray(msg.points)) {
      const s = this.strokeMap.get(msg.id);
      if (!s) return;
      for (const pt of msg.points) {
        const prev = s.points[s.points.length - 1];
        s.points.push(pt);
        this._drawSegment(s.color, s.size, prev, pt);
      }
    } else if (msg.action === 'end') {
      this.strokeMap.delete(msg.id);
    } else if (msg.action === 'undo') {
      const removed = this.strokes.pop();
      if (removed) this.strokeMap.delete(removed.id);
      this._redrawAll();
    } else if (msg.action === 'clear') {
      this.strokes = [];
      this.strokeMap.clear();
      this._redrawAll();
    }
  }

  handleFeedEvent(entry) {
    if (!entry) return;
    this.feedLog.push(entry);
    if (this.feedLog.length > 50) this.feedLog.shift();
    if (entry.kind === 'correct') {
      this.sound.guessRight();
      this.showToast(entry.text, 'success', 2000);
    }
    this._renderFeed();
  }

  handleCloseHint(text) {
    this.sound.closeGuess();
    this.showToast(`🔥 ${text}`, 'warn', 2400);
  }

  _renderFeed() {
    this.els.feedList.innerHTML = this.feedLog
      .map((item) => {
        if (item.kind === 'correct') {
          return `<div class="dg-feed-item ok">${escapeHtml(item.text)}</div>`;
        }
        if (item.kind === 'reveal' || item.kind === 'system') {
          return `<div class="dg-feed-item sys">${escapeHtml(item.text)}</div>`;
        }
        return `<div class="dg-feed-item"><strong style="color:${item.color}">${escapeHtml(item.nickname)}:</strong> ${escapeHtml(item.text)}</div>`;
      })
      .join('');
    this.els.feedList.scrollTop = this.els.feedList.scrollHeight;
  }
}
