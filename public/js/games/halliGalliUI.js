const FRUIT_META = {
  strawberry: { emoji: '🍓', label: '草莓', color: '#FF4D6D' },
  banana: { emoji: '🍌', label: '香蕉', color: '#EAB308' },
  lemon: { emoji: '🍋', label: '柠檬', color: '#65A30D' },
  grape: { emoji: '🍇', label: '葡萄', color: '#8B5CF6' },
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderCardHtml(card, sizeClass = '') {
  if (!card) {
    return `<div class="hg-card hg-card-empty ${sizeClass}"><span>待翻牌</span></div>`;
  }
  const meta = FRUIT_META[card.fruit] || FRUIT_META.strawberry;
  const pips = [];
  for (let i = 0; i < card.count; i++) {
    pips.push(`<span class="hg-pip">${meta.emoji}</span>`);
  }
  return `
    <div class="hg-card hg-card-face ${sizeClass}" style="--fruit-color:${meta.color}">
      <span class="hg-corner hg-corner-tl">${card.count}</span>
      <div class="hg-pips hg-pips-${card.count}">${pips.join('')}</div>
      <span class="hg-corner hg-corner-br">${card.count}</span>
    </div>
  `;
}

export class HalliGalliUI {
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
    this.tickTimer = null;
    this.lastActiveId = null;

    this._initSkeleton();
  }

  _initSkeleton() {
    this.rootEl.innerHTML = `
      <header class="game-hud hg-hud">
        <div class="hud-left">
          <span class="mode-badge hg-mode-badge">🔔 德国心脏病</span>
          <span id="hg-deck-pill" class="hud-pill">56张</span>
        </div>
        <div class="hud-center">
          <span id="hg-table-count" class="hud-pill">桌面 0 张</span>
        </div>
        <div class="hud-right">
          <button id="hg-btn-sound" type="button" class="btn btn-ghost btn-sm" title="切换音效">🔊</button>
          <button id="hg-btn-leave" type="button" class="btn btn-ghost btn-sm">退出</button>
        </div>
      </header>

      <div class="hg-arena">
        <div id="hg-event-bar" class="hg-event-bar">等待翻牌…</div>

        <div class="hg-table">
          <div id="hg-opponents" class="hg-opponents"></div>

          <div class="hg-center-zone">
            <button id="hg-bell-btn" type="button" class="hg-bell-btn" aria-label="拍铃">
              <span class="hg-bell-ring"></span>
              <span class="hg-bell-emoji">🔔</span>
              <span class="hg-bell-text">拍铃！</span>
            </button>
            <div id="hg-bell-tip" class="hg-bell-tip">任意水果总数 = 5 就立刻拍铃</div>
          </div>

          <div class="hg-self-zone">
            <div id="hg-self-card-wrap" class="hg-self-card-wrap"></div>
            <div class="hg-self-controls">
              <div class="hg-self-info">
                <span id="hg-self-name" class="hg-self-name">我</span>
                <span id="hg-self-count" class="hg-card-counter">🃏 0 张</span>
              </div>
              <button id="hg-flip-btn" type="button" class="hg-flip-btn">
                <span class="hg-flip-label">翻一张牌</span>
                <span id="hg-flip-bar" class="hg-flip-bar"></span>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    this.els = {
      deckPill: this.rootEl.querySelector('#hg-deck-pill'),
      tableCount: this.rootEl.querySelector('#hg-table-count'),
      btnSound: this.rootEl.querySelector('#hg-btn-sound'),
      btnLeave: this.rootEl.querySelector('#hg-btn-leave'),
      eventBar: this.rootEl.querySelector('#hg-event-bar'),
      opponents: this.rootEl.querySelector('#hg-opponents'),
      bellBtn: this.rootEl.querySelector('#hg-bell-btn'),
      bellTip: this.rootEl.querySelector('#hg-bell-tip'),
      selfCardWrap: this.rootEl.querySelector('#hg-self-card-wrap'),
      selfName: this.rootEl.querySelector('#hg-self-name'),
      selfCount: this.rootEl.querySelector('#hg-self-count'),
      flipBtn: this.rootEl.querySelector('#hg-flip-btn'),
      flipBar: this.rootEl.querySelector('#hg-flip-bar'),
    };

    this.els.btnSound.addEventListener('click', () => this.onToggleSound());
    this.els.btnLeave.addEventListener('click', () => this.onLeave());

    this.els.bellBtn.addEventListener('click', () => {
      if (!this.state) return;
      this.sound.unlock();
      this.els.bellBtn.classList.remove('slammed');
      void this.els.bellBtn.offsetWidth;
      this.els.bellBtn.classList.add('slammed');
      this.send({ type: 'hg_ring' });
    });

    this.els.flipBtn.addEventListener('click', () => {
      if (!this.state) return;
      if (this.state.activePlayerId !== this.myPlayerId) return;
      this.sound.unlock();
      this.send({ type: 'hg_flip' });
    });
  }

  updateSoundIcon(icon) {
    this.els.btnSound.textContent = icon;
  }

  stop() {
    clearInterval(this.tickTimer);
    this.tickTimer = null;
  }

  renderState(hgState, myPlayerId, roomCode) {
    this.state = hgState;
    this.myPlayerId = myPlayerId;
    this.roomCode = roomCode || this.roomCode;

    if (!hgState) return;
    const isDouble = hgState.deckSize === 'double';
    this.els.deckPill.textContent = isDouble ? '双副112张' : '标准56张';
    this.els.tableCount.textContent = `桌面 ${hgState.tableCardCount || 0} 张`;

    if (hgState.lastEvent?.text) {
      this.els.eventBar.textContent = hgState.lastEvent.text;
      this.els.eventBar.className = `hg-event-bar hg-ev-${hgState.lastEvent.kind || 'info'}`;
    }

    const players = hgState.players || [];
    const myIdx = Math.max(0, players.findIndex((p) => p.id === myPlayerId));
    const ordered = [];
    for (let i = 1; i < players.length; i++) {
      ordered.push(players[(myIdx + i) % players.length]);
    }
    const self = players[myIdx];

    // Opponents
    this.els.opponents.dataset.count = String(ordered.length);
    this.els.opponents.innerHTML = ordered
      .map((p) => {
        const isTurn = p.id === hgState.activePlayerId && !p.eliminated;
        return `
          <div class="hg-seat ${isTurn ? 'is-turn' : ''} ${p.eliminated ? 'is-out' : ''}" style="--player-color:${p.color}">
            <div class="hg-seat-head">
              <span class="hg-seat-avatar">${escapeHtml(p.avatar)}</span>
              <div class="hg-seat-meta">
                <div class="hg-seat-name">${escapeHtml(p.nickname)}</div>
                <div class="hg-seat-badges">
                  <span class="hg-mini-count">🃏 ${p.totalCards}</span>
                  ${p.eliminated ? '<span class="hg-mini-out">出局</span>' : isTurn ? '<span class="hg-mini-turn">翻牌中</span>' : ''}
                </div>
              </div>
            </div>
            ${renderCardHtml(p.topCard, 'hg-card-sm')}
          </div>
        `;
      })
      .join('');

    // Self
    if (self) {
      this.els.selfName.textContent = `${self.avatar} ${self.nickname} (我)`;
      this.els.selfCount.textContent = self.eliminated
        ? '已出局'
        : `牌堆 ${self.drawCount} · 桌面 ${self.discardCount}`;
      this.els.selfCardWrap.innerHTML = renderCardHtml(self.topCard, 'hg-card-lg');

      const isMyTurn = hgState.activePlayerId === myPlayerId && !self.eliminated;
      this.els.flipBtn.disabled = !isMyTurn || self.drawCount <= 0 || hgState.bellLocked;
      this.els.flipBtn.classList.toggle('is-my-turn', isMyTurn && !hgState.bellLocked);
      this.els.flipBtn.querySelector('.hg-flip-label').textContent = self.eliminated
        ? '已出局观战中'
        : isMyTurn
          ? '👆 点击翻牌！'
          : '等待轮到你…';

      this.els.bellBtn.disabled = self.eliminated;
    }

    if (hgState.activePlayerId !== this.lastActiveId) {
      if (hgState.activePlayerId === myPlayerId) {
        this.sound.turnNotify();
      }
      this.lastActiveId = hgState.activePlayerId;
    }

    this._startCountdownTick();
  }

  handleBellResult(msg) {
    if (msg.success) {
      this.sound.bellWin();
      this.els.bellBtn.classList.remove('bell-win', 'bell-wrong');
      void this.els.bellBtn.offsetWidth;
      this.els.bellBtn.classList.add('bell-win');
      this.showToast(`🔔 ${msg.nickname} 拍铃成功！收走 ${msg.wonCount} 张牌`, 'success', 2600);
    } else {
      this.sound.bellWrong();
      this.els.bellBtn.classList.remove('bell-win', 'bell-wrong');
      void this.els.bellBtn.offsetWidth;
      this.els.bellBtn.classList.add('bell-wrong');
      this.showToast(`❌ ${msg.nickname} 拍错啦！赔出 ${msg.paidCount} 张牌`, 'error', 2600);
    }
    if (msg.state) {
      this.renderState(msg.state, this.myPlayerId, this.roomCode);
    }
  }

  handleFlipSound() {
    this.sound.cardFlip();
  }

  _startCountdownTick() {
    clearInterval(this.tickTimer);
    if (!this.state?.flipDeadlineAt || this.state.flipMode === 'manual') {
      this.els.flipBar.style.width = '0%';
      return;
    }
    const totalMs = this.state.flipMode === 'auto3' ? 3000 : 5000;
    const tick = () => {
      if (!this.state?.flipDeadlineAt) {
        this.els.flipBar.style.width = '0%';
        return;
      }
      const left = Math.max(0, this.state.flipDeadlineAt - Date.now());
      const pct = Math.min(100, (left / totalMs) * 100);
      this.els.flipBar.style.width = `${pct}%`;
    };
    tick();
    this.tickTimer = setInterval(tick, 100);
  }
}
