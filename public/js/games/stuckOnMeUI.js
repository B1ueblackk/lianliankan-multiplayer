function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderCardVisual(card) {
  if (card?.img) {
    return `<img src="${escapeHtml(card.img)}" alt="${escapeHtml(card.name)}" class="som-card-img" loading="eager" draggable="false" />`;
  }
  const tint = card?.tint || '#FFF3CC';
  const ch = (card?.name || '?').slice(0, 1);
  return `<div class="som-card-text-art" style="background:${tint}">${escapeHtml(ch)}</div>`;
}

export class StuckOnMeUI {
  constructor({ rootEl, send, sound, showToast, onLeave, onToggleSound }) {
    this.rootEl = rootEl;
    this.send = send;
    this.sound = sound;
    this.showToast = showToast;
    this.onLeave = onLeave;
    this.onToggleSound = onToggleSound;

    this.state = null;
    this.myPlayerId = null;
    this.isHost = false;
    this.eliminated = new Set();
    this.guessMode = false;
    this.pendingGuessId = null;
    this.lastMatchSeedKey = null;
    this.lastActiveKey = null;
    this.logOpen = false;
    this.zoomCard = null;

    this._initSkeleton();
  }

  _initSkeleton() {
    this.rootEl.innerHTML = `
      <header class="game-hud som-hud">
        <div class="hud-left">
          <span id="som-deck-badge" class="mode-badge som-mode-badge">🃏 猜猜我是谁</span>
          <span id="som-round-pill" class="hud-pill">第 1 轮</span>
        </div>
        <div class="hud-right">
          <button id="som-btn-log" type="button" class="btn btn-ghost btn-sm">📜 记录 <span id="som-log-count" class="count-badge dark">0</span></button>
          <button id="som-btn-reveal" type="button" class="btn btn-accent btn-sm hidden">提前揭晓</button>
          <button id="som-btn-sound" type="button" class="btn btn-ghost btn-sm" title="切换音效">🔊</button>
          <button id="som-btn-leave" type="button" class="btn btn-ghost btn-sm">退出</button>
        </div>
      </header>

      <div class="som-layout">
        <!-- Upper Card Table -->
        <section class="som-table-card">
          <div class="som-table-surface">
            <div id="som-seats" class="som-seats"></div>

            <div class="som-center-box">
              <div id="som-turn-banner" class="som-turn-banner">准备开始…</div>
              <div id="som-action-area" class="som-action-area"></div>
            </div>
          </div>
        </section>

        <!-- Lower Personal Candidate Pool -->
        <section class="som-pool-card">
          <div class="som-pool-head">
            <div id="som-my-head-slot" class="som-my-head-slot"></div>
            <div class="som-pool-controls">
              <span id="som-left-count" class="som-left-count">剩 16 / 16</span>
              <button id="som-btn-reset" type="button" class="btn btn-ghost btn-sm">重置排除</button>
              <button id="som-btn-guess-mode" type="button" class="btn btn-primary btn-sm">🎯 我要猜</button>
            </div>
          </div>

          <div id="som-guess-confirm" class="som-guess-confirm hidden"></div>
          <div id="som-pool-grid" class="som-pool-grid"></div>
        </section>
      </div>

      <!-- Q&A Log Modal -->
      <div id="som-log-modal" class="modal-backdrop hidden">
        <div class="modal-card som-log-modal-card">
          <div class="panel-head">
            <h2>📜 问答与猜测记录</h2>
            <button id="som-log-close" type="button" class="btn btn-ghost btn-sm">关闭</button>
          </div>
          <div id="som-log-list" class="som-log-list"></div>
        </div>
      </div>

      <!-- Card Zoom Modal -->
      <div id="som-zoom-modal" class="modal-backdrop hidden">
        <div id="som-zoom-content" class="som-zoom-card"></div>
      </div>
    `;

    this.els = {
      deckBadge: this.rootEl.querySelector('#som-deck-badge'),
      roundPill: this.rootEl.querySelector('#som-round-pill'),
      btnLog: this.rootEl.querySelector('#som-btn-log'),
      logCount: this.rootEl.querySelector('#som-log-count'),
      btnReveal: this.rootEl.querySelector('#som-btn-reveal'),
      btnSound: this.rootEl.querySelector('#som-btn-sound'),
      btnLeave: this.rootEl.querySelector('#som-btn-leave'),
      seats: this.rootEl.querySelector('#som-seats'),
      turnBanner: this.rootEl.querySelector('#som-turn-banner'),
      actionArea: this.rootEl.querySelector('#som-action-area'),
      myHeadSlot: this.rootEl.querySelector('#som-my-head-slot'),
      leftCount: this.rootEl.querySelector('#som-left-count'),
      btnReset: this.rootEl.querySelector('#som-btn-reset'),
      btnGuessMode: this.rootEl.querySelector('#som-btn-guess-mode'),
      guessConfirm: this.rootEl.querySelector('#som-guess-confirm'),
      poolGrid: this.rootEl.querySelector('#som-pool-grid'),
      logModal: this.rootEl.querySelector('#som-log-modal'),
      logClose: this.rootEl.querySelector('#som-log-close'),
      logList: this.rootEl.querySelector('#som-log-list'),
      zoomModal: this.rootEl.querySelector('#som-zoom-modal'),
      zoomContent: this.rootEl.querySelector('#som-zoom-content'),
    };

    this.els.btnSound.addEventListener('click', () => this.onToggleSound());
    this.els.btnLeave.addEventListener('click', () => this.onLeave());

    this.els.btnReveal.addEventListener('click', () => {
      if (confirm('确定要提前结束并揭晓所有人的头牌吗？')) {
        this.send({ type: 'som_end_early' });
      }
    });

    this.els.btnLog.addEventListener('click', () => {
      this.logOpen = true;
      this.els.logModal.classList.remove('hidden');
      this._renderLog();
    });
    this.els.logClose.addEventListener('click', () => {
      this.logOpen = false;
      this.els.logModal.classList.add('hidden');
    });
    this.els.logModal.addEventListener('click', (e) => {
      if (e.target === this.els.logModal) {
        this.logOpen = false;
        this.els.logModal.classList.add('hidden');
      }
    });

    this.els.zoomModal.addEventListener('click', () => {
      this.els.zoomModal.classList.add('hidden');
    });

    this.els.btnReset.addEventListener('click', () => {
      this.eliminated.clear();
      this._renderPool();
    });

    this.els.btnGuessMode.addEventListener('click', () => {
      if (!this._canActGuess()) {
        this.showToast('轮到你的提问回合时才能猜牌哦', 'warn', 1800);
        return;
      }
      this.guessMode = !this.guessMode;
      this.pendingGuessId = null;
      this._renderPool();
    });

    this.els.seats.addEventListener('click', (e) => {
      const cardBtn = e.target.closest('[data-zoom-card]');
      if (!cardBtn || !this.state) return;
      const cardId = cardBtn.dataset.zoomCard;
      const card = this.state.poolCards.find((c) => c.id === cardId);
      const owner = cardBtn.dataset.owner || '';
      if (!card) return;
      this.els.zoomContent.innerHTML = `
        <div class="som-zoom-owner">${escapeHtml(owner)} 的头牌</div>
        <div class="som-zoom-art">${renderCardVisual(card)}</div>
        <div class="som-zoom-name">${escapeHtml(card.name)}</div>
        <div class="som-zoom-hint">点击任意位置关闭</div>
      `;
      this.els.zoomModal.classList.remove('hidden');
    });

    this.els.poolGrid.addEventListener('click', (e) => {
      const tile = e.target.closest('.som-pool-tile');
      if (!tile || !this.state) return;
      const cardId = tile.dataset.cardId;
      if (this.guessMode && this._canActGuess()) {
        if (this.eliminated.has(cardId)) return;
        this.pendingGuessId = cardId;
        this._renderGuessConfirm();
        this._renderPool();
        return;
      }
      if (this.eliminated.has(cardId)) {
        this.eliminated.delete(cardId);
      } else {
        this.eliminated.add(cardId);
      }
      this.sound.select();
      this._renderPool();
    });
  }

  updateSoundIcon(icon) {
    this.els.btnSound.textContent = icon;
  }

  resetForNewMatch() {
    this.eliminated.clear();
    this.guessMode = false;
    this.pendingGuessId = null;
    this.logOpen = false;
    this.els.logModal.classList.add('hidden');
    this.els.zoomModal.classList.add('hidden');
  }

  _canActGuess() {
    if (!this.state) return false;
    const me = this.state.players.find((p) => p.id === this.myPlayerId);
    return (
      !me?.solved &&
      this.state.activePlayerId === this.myPlayerId &&
      (this.state.phase === 'ask' || this.state.phase === 'post_answer')
    );
  }

  renderState(somState, myPlayerId, isHost = false) {
    this.state = somState;
    this.myPlayerId = myPlayerId;
    this.isHost = isHost;
    if (!somState) return;

    // Reset local eliminations if a brand-new deck/round-1 match started
    const key = `${somState.deckKey}_${somState.players.map((p) => p.id).join(',')}`;
    if (somState.round === 1 && somState.qaLog.length === 0 && somState.phase === 'ask' && key !== this.lastMatchSeedKey) {
      this.eliminated.clear();
      this.guessMode = false;
      this.pendingGuessId = null;
    }
    this.lastMatchSeedKey = key;

    const turnKey = `${somState.round}_${somState.phase}_${somState.activePlayerId}`;
    if (turnKey !== this.lastActiveKey) {
      const isMyAction =
        (somState.phase !== 'answer' && somState.activePlayerId === myPlayerId) ||
        (somState.phase === 'answer' && somState.targetPlayerId === myPlayerId);
      if (isMyAction && this.lastActiveKey !== null) {
        this.sound.turnNotify();
      }
      if (!this._canActGuess()) {
        this.guessMode = false;
        this.pendingGuessId = null;
      }
      this.lastActiveKey = turnKey;
    }

    this.els.deckBadge.textContent = `${somState.deckIcon} ${somState.deckName}`;
    this.els.roundPill.textContent = `第 ${somState.round} 轮`;
    this.els.logCount.textContent = String(somState.qaLog.length);
    this.els.btnReveal.classList.toggle('hidden', !isHost);

    this._renderSeats();
    this._renderCenterAction();
    this._renderMyHead();
    this._renderPool();
    this._renderGuessConfirm();
    if (this.logOpen) this._renderLog();
  }

  handleGuessResult(msg) {
    if (msg.correct) {
      this.sound.guessRight();
      this.showToast(
        `🎉 ${msg.nickname} 猜中「${msg.guessedCard?.name}」，拿下第 ${msg.solveRank} 名！`,
        'success',
        3200,
      );
    } else {
      this.sound.guessWrong();
      this.showToast(
        `😅 ${msg.nickname} 猜「${msg.guessedCard?.name}」不对哦，下轮再战！`,
        'warn',
        2600,
      );
    }
    if (msg.state) {
      this.renderState(msg.state, this.myPlayerId, this.isHost);
    }
  }

  _renderSeats() {
    const players = this.state.players || [];
    const myIdx = Math.max(0, players.findIndex((p) => p.id === this.myPlayerId));
    const others = [];
    for (let i = 1; i < players.length; i++) {
      others.push(players[(myIdx + i) % players.length]);
    }

    this.els.seats.dataset.count = String(others.length);
    this.els.seats.innerHTML = others
      .map((p) => {
        const isAsker = p.id === this.state.activePlayerId && !p.solved;
        const isTarget = p.id === this.state.targetPlayerId && this.state.phase === 'answer';
        const card = p.secretCard;
        const roleTag = p.solved
          ? `<span class="som-tag som-tag-win">🏆 #${p.solveRank}</span>`
          : isTarget
            ? '<span class="som-tag som-tag-target">下家回答</span>'
            : isAsker
              ? '<span class="som-tag som-tag-ask">提问中</span>'
              : '';

        return `
          <div class="som-seat ${isAsker ? 'is-asker' : ''} ${isTarget ? 'is-target' : ''} ${p.solved ? 'is-solved' : ''}" style="--player-color:${p.color}">
            <button type="button" class="som-head-card" ${card ? `data-zoom-card="${escapeHtml(card.id)}" data-owner="${escapeHtml(p.nickname)}"` : ''}>
              ${card ? renderCardVisual(card) : '<div class="som-card-back">?</div>'}
              <span class="som-head-card-name">${card ? escapeHtml(card.name) : '???'}</span>
            </button>
            <div class="som-seat-person">
              <div class="som-seat-avatar">${escapeHtml(p.avatar)}</div>
              <div class="som-seat-name">${escapeHtml(p.nickname)}</div>
              ${roleTag}
            </div>
          </div>
        `;
      })
      .join('');
  }

  _renderCenterAction() {
    const { phase, activePlayerId, targetPlayerId, currentQA, players } = this.state;
    const asker = players.find((p) => p.id === activePlayerId);
    const target = players.find((p) => p.id === targetPlayerId);
    const amAsker = activePlayerId === this.myPlayerId;
    const amTarget = targetPlayerId === this.myPlayerId;

    if (phase === 'ask') {
      this.els.turnBanner.textContent = amAsker
        ? `轮到你向 ${target?.avatar || ''}${target?.nickname || '下家'} 提问（或直接猜牌）`
        : `轮到 ${asker?.avatar || ''}${asker?.nickname || ''} 向 ${target?.avatar || ''}${target?.nickname || '下家'} 提问`;

      if (amAsker) {
        this.els.actionArea.innerHTML = `
          <form id="som-ask-form" class="som-ask-form">
            <input id="som-ask-input" type="text" class="text-input text-input-sm" maxlength="100" placeholder="输入1个是/否问题，例如：我有毛吗？" />
            <button type="submit" class="btn btn-secondary btn-sm">提问</button>
          </form>
          <div class="som-quick-actions">
            <button id="som-btn-voice-pass" type="button" class="btn btn-ghost btn-sm">🎙️ 语音问完·下一位</button>
            <button id="som-btn-inline-guess" type="button" class="btn btn-primary btn-sm">🎯 我要猜</button>
          </div>
        `;
        const form = this.els.actionArea.querySelector('#som-ask-form');
        const input = this.els.actionArea.querySelector('#som-ask-input');
        form?.addEventListener('submit', (e) => {
          e.preventDefault();
          const q = input.value.trim();
          if (!q) return;
          this.send({ type: 'som_ask', question: q });
        });
        this.els.actionArea.querySelector('#som-btn-voice-pass')?.addEventListener('click', () => {
          this.send({ type: 'som_pass_turn' });
        });
        this.els.actionArea.querySelector('#som-btn-inline-guess')?.addEventListener('click', () => {
          this.guessMode = true;
          this.pendingGuessId = null;
          this._renderPool();
          this.els.poolGrid.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
      } else {
        this.els.actionArea.innerHTML = `
          <div class="som-wait-text">等待 ${escapeHtml(asker?.nickname || '')} 思考提问…你可以先在下方排除不可能的牌</div>
        `;
      }
      return;
    }

    if (phase === 'answer' && currentQA) {
      this.els.turnBanner.textContent = amTarget
        ? `${asker?.nickname || ''} 问你一个问题，快看看ta头上的牌回答！`
        : `等待 ${target?.nickname || '下家'} 回答 ${asker?.nickname || ''} 的问题`;

      if (amTarget) {
        const askerCard = asker?.secretCard;
        this.els.actionArea.innerHTML = `
          <div class="som-qa-bubble">
            <div class="som-q-text">「${escapeHtml(currentQA.question)}」</div>
            ${askerCard ? `<div class="som-asker-peek">提示：${escapeHtml(asker.nickname)} 头上是 <strong>${escapeHtml(askerCard.name)}</strong></div>` : ''}
          </div>
          <input id="som-answer-note" type="text" class="text-input text-input-sm" maxlength="40" placeholder="补充说明（可选）" />
          <div class="som-answer-btns">
            <button type="button" class="btn btn-success btn-sm" data-ans="yes">✅ 是</button>
            <button type="button" class="btn btn-danger btn-sm" data-ans="no">❌ 否</button>
            <button type="button" class="btn btn-ghost btn-sm" data-ans="unsure">🤷 不确定</button>
          </div>
        `;
        const noteInput = this.els.actionArea.querySelector('#som-answer-note');
        this.els.actionArea.querySelectorAll('[data-ans]').forEach((btn) => {
          btn.addEventListener('click', () => {
            this.send({
              type: 'som_answer',
              answer: btn.dataset.ans,
              note: noteInput?.value.trim() || '',
            });
          });
        });
      } else {
        this.els.actionArea.innerHTML = `
          <div class="som-qa-bubble">
            <div class="som-q-text">${escapeHtml(currentQA.askerName)}：「${escapeHtml(currentQA.question)}」</div>
            <div class="som-wait-text">等待 ${escapeHtml(target?.nickname || '下家')} 回答…</div>
          </div>
        `;
      }
      return;
    }

    if (phase === 'post_answer' && currentQA) {
      const ansLabel =
        currentQA.answer === 'yes' ? '✅ 是' : currentQA.answer === 'no' ? '❌ 否' : '🤷 不确定';
      this.els.turnBanner.textContent = amAsker
        ? '收到回答！你可以直接猜牌，或结束本轮'
        : `${target?.nickname || '下家'} 已回答 ${asker?.nickname || ''}`;

      this.els.actionArea.innerHTML = `
        <div class="som-qa-bubble">
          <div class="som-q-text">问：「${escapeHtml(currentQA.question)}」</div>
          <div class="som-a-text">答：<strong>${ansLabel}</strong>${currentQA.note ? `（${escapeHtml(currentQA.note)}）` : ''}</div>
        </div>
        ${
          amAsker
            ? `
          <div class="som-quick-actions">
            <button id="som-btn-post-guess" type="button" class="btn btn-primary btn-sm">🎯 现在猜牌</button>
            <button id="som-btn-post-pass" type="button" class="btn btn-secondary btn-sm">➡️ 结束本轮</button>
          </div>`
            : ''
        }
      `;
      this.els.actionArea.querySelector('#som-btn-post-guess')?.addEventListener('click', () => {
        this.guessMode = true;
        this.pendingGuessId = null;
        this._renderPool();
        this.els.poolGrid.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
      this.els.actionArea.querySelector('#som-btn-post-pass')?.addEventListener('click', () => {
        this.send({ type: 'som_pass_turn' });
      });
    }
  }

  _renderMyHead() {
    const me = this.state.players.find((p) => p.id === this.myPlayerId);
    if (!me) return;
    if (me.solved && me.secretCard) {
      this.els.myHeadSlot.innerHTML = `
        <div class="som-my-badge solved">
          <span>🏆 第 ${me.solveRank} 名！我的头牌：<strong>${escapeHtml(me.secretCard.name)}</strong></span>
        </div>
      `;
    } else {
      this.els.myHeadSlot.innerHTML = `
        <div class="som-my-badge">
          <span class="som-my-q">❓</span>
          <span>我面前的候选牌堆（点击排除）</span>
        </div>
      `;
    }
  }

  _renderPool() {
    const cards = this.state.poolCards || [];
    const seenOnTable = new Set();
    for (const p of this.state.players || []) {
      if (p.id !== this.myPlayerId && p.secretCard) {
        seenOnTable.add(p.secretCard.id);
      }
    }

    const left = cards.filter((c) => !this.eliminated.has(c.id)).length;
    this.els.leftCount.textContent = `剩 ${left} / ${cards.length}`;

    const canGuess = this._canActGuess();
    this.els.btnGuessMode.disabled = !canGuess;
    this.els.btnGuessMode.textContent = this.guessMode ? '取消猜牌' : '🎯 我要猜';
    this.els.btnGuessMode.className = this.guessMode
      ? 'btn btn-ghost btn-sm'
      : canGuess
        ? 'btn btn-primary btn-sm'
        : 'btn btn-ghost btn-sm';

    this.els.poolGrid.classList.toggle('guess-mode', this.guessMode);
    this.els.poolGrid.innerHTML = cards
      .map((card) => {
        const isOut = this.eliminated.has(card.id);
        const isOnTable = seenOnTable.has(card.id);
        const isPicked = this.pendingGuessId === card.id;
        return `
          <button
            type="button"
            class="som-pool-tile ${isOut ? 'eliminated' : ''} ${isPicked ? 'picked' : ''}"
            data-card-id="${escapeHtml(card.id)}"
          >
            ${isOnTable ? '<span class="som-ontable-pill">场上</span>' : ''}
            <div class="som-pool-art">${renderCardVisual(card)}</div>
            <div class="som-pool-name">${escapeHtml(card.name)}</div>
          </button>
        `;
      })
      .join('');
  }

  _renderGuessConfirm() {
    if (!this.guessMode || !this.pendingGuessId || !this._canActGuess()) {
      this.els.guessConfirm.classList.add('hidden');
      this.els.guessConfirm.innerHTML = '';
      return;
    }
    const card = this.state.poolCards.find((c) => c.id === this.pendingGuessId);
    if (!card) return;
    this.els.guessConfirm.classList.remove('hidden');
    this.els.guessConfirm.innerHTML = `
      <span>确定猜自己是「<strong>${escapeHtml(card.name)}</strong>」吗？</span>
      <div class="som-confirm-btns">
        <button id="som-confirm-yes" type="button" class="btn btn-primary btn-sm">确认提交</button>
        <button id="som-confirm-no" type="button" class="btn btn-ghost btn-sm">取消</button>
      </div>
    `;
    this.els.guessConfirm.querySelector('#som-confirm-yes')?.addEventListener('click', () => {
      const id = this.pendingGuessId;
      this.guessMode = false;
      this.pendingGuessId = null;
      this._renderGuessConfirm();
      this._renderPool();
      this.send({ type: 'som_guess', cardId: id });
    });
    this.els.guessConfirm.querySelector('#som-confirm-no')?.addEventListener('click', () => {
      this.pendingGuessId = null;
      this._renderGuessConfirm();
      this._renderPool();
    });
  }

  _renderLog() {
    const log = this.state?.qaLog || [];
    if (log.length === 0) {
      this.els.logList.innerHTML = '<div class="som-log-empty">还没有问答记录</div>';
      return;
    }
    this.els.logList.innerHTML = log
      .slice()
      .reverse()
      .map((item) => {
        if (item.kind === 'voice') {
          return `<div class="som-log-item"><span class="som-log-round">R${item.round}</span> 🎙️ <strong>${escapeHtml(item.askerName)}</strong> 语音问了 ${escapeHtml(item.targetName)}</div>`;
        }
        if (item.kind === 'guess_right') {
          return `<div class="som-log-item win"><span class="som-log-round">R${item.round}</span> 🎉 <strong>${escapeHtml(item.askerName)}</strong> 猜中「${escapeHtml(item.guessedName)}」（第 ${item.solveRank} 名）</div>`;
        }
        if (item.kind === 'guess_wrong') {
          return `<div class="som-log-item miss"><span class="som-log-round">R${item.round}</span> 😅 <strong>${escapeHtml(item.askerName)}</strong> 猜「${escapeHtml(item.guessedName)}」没猜中</div>`;
        }
        const ansLabel =
          item.answer === 'yes' ? '✅ 是' : item.answer === 'no' ? '❌ 否' : '🤷 不确定';
        return `
          <div class="som-log-item">
            <span class="som-log-round">R${item.round}</span>
            <strong>${escapeHtml(item.askerName)}</strong> 问 ${escapeHtml(item.targetName)}：「${escapeHtml(item.question)}」 → <strong>${ansLabel}</strong>${item.note ? `（${escapeHtml(item.note)}）` : ''}
          </div>
        `;
      })
      .join('');
  }
}
