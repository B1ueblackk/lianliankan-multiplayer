import { getTileDef } from './themes.js';

const CELL_SIZE = 100;
const SVG_NS = 'http://www.w3.org/2000/svg';

function shouldTranspose(rows, cols) {
  return window.innerWidth <= 768 && window.innerHeight > window.innerWidth && cols > rows;
}

export class BoardRenderer {
  constructor({ stageEl, gridEl, svgEl, fxEl, onTileClick }) {
    this.stageEl = stageEl;
    this.gridEl = gridEl;
    this.svgEl = svgEl;
    this.fxEl = fxEl;
    this.onTileClick = onTileClick;

    this.rows = 0;
    this.cols = 0;
    this.visRows = 0;
    this.visCols = 0;
    this.transposed = false;
    this.isCompact = false;
    this.outerMargin = 45;
    this.theme = 'fruits';
    this.board = null;
    this.tileEls = new Map();
    this.selected = null;
    this.hintPair = null;
    this.hintTimer = null;
    this.remoteSelections = new Map(); // playerId -> { r, c, color, nickname }
    this.cellRefs = new Map(); // `${r},${c}` -> button
    this._resizeTimer = null;

    this.gridEl.addEventListener('click', (e) => {
      const btn = e.target.closest('.tile');
      if (!btn || !this.gridEl.contains(btn)) return;
      const r = Number(btn.dataset.r);
      const c = Number(btn.dataset.c);
      if (btn.classList.contains('tile-empty') || btn.classList.contains('tile-popping')) return;
      this.onTileClick?.(r, c);
    });

    window.addEventListener('resize', () => {
      clearTimeout(this._resizeTimer);
      this._resizeTimer = setTimeout(() => {
        if (!this.board) return;
        const nextTranspose = shouldTranspose(this.rows, this.cols);
        const nextCompact = window.innerWidth <= 640;
        if (nextTranspose !== this.transposed || nextCompact !== this.isCompact) {
          const prevSelected = this.selected ? { ...this.selected } : null;
          const prevRemote = new Map(this.remoteSelections);
          this.render(this.board, this.rows, this.cols, this.theme);
          if (prevSelected) this.setSelected(prevSelected);
          if (prevRemote.size > 0) {
            this.remoteSelections = prevRemote;
            this._refreshRemoteStyles();
          }
        }
      }, 120);
    });
  }

  _gridCoordToSvg(r, c) {
    const vr = this.transposed ? c : r;
    const vc = this.transposed ? r : c;
    const m = this.outerMargin;

    let x;
    if (vc === 0) x = m * 0.45;
    else if (vc === this.visCols + 1) x = m + this.visCols * CELL_SIZE + m * 0.55;
    else x = m + (vc - 0.5) * CELL_SIZE;

    let y;
    if (vr === 0) y = m * 0.45;
    else if (vr === this.visRows + 1) y = m + this.visRows * CELL_SIZE + m * 0.55;
    else y = m + (vr - 0.5) * CELL_SIZE;

    return { x, y };
  }

  _key(r, c) {
    return `${r},${c}`;
  }

  setTheme(theme) {
    this.theme = theme;
    if (this.board) {
      this._paintAllTiles();
    }
  }

  render(board, rows, cols, theme = this.theme) {
    this.board = board;
    this.rows = rows;
    this.cols = cols;
    this.theme = theme;
    this.transposed = shouldTranspose(rows, cols);
    this.isCompact = window.innerWidth <= 640;
    this.outerMargin = this.isCompact ? 28 : 45;
    this.visRows = this.transposed ? cols : rows;
    this.visCols = this.transposed ? rows : cols;
    this.selected = null;
    this.clearHint();
    this.remoteSelections.clear();
    this.cellRefs.clear();

    const vbWidth = this.visCols * CELL_SIZE + this.outerMargin * 2;
    const vbHeight = this.visRows * CELL_SIZE + this.outerMargin * 2;

    this.stageEl.style.aspectRatio = `${vbWidth} / ${vbHeight}`;
    this.stageEl.style.setProperty('--board-aspect', String(vbWidth / vbHeight));
    this.stageEl.style.setProperty('--vis-cols', String(this.visCols));
    this.stageEl.style.setProperty('--vis-rows', String(this.visRows));

    this.svgEl.setAttribute('viewBox', `0 0 ${vbWidth} ${vbHeight}`);
    this.svgEl.innerHTML = '';
    this.fxEl.innerHTML = '';

    const mFr = (this.outerMargin / CELL_SIZE).toFixed(2);
    this.gridEl.style.gridTemplateColumns = `${mFr}fr repeat(${this.visCols}, 1fr) ${mFr}fr`;
    this.gridEl.style.gridTemplateRows = `${mFr}fr repeat(${this.visRows}, 1fr) ${mFr}fr`;

    const frag = document.createDocumentFragment();
    for (let vr = 0; vr <= this.visRows + 1; vr++) {
      for (let vc = 0; vc <= this.visCols + 1; vc++) {
        const isBorder = vr === 0 || vr === this.visRows + 1 || vc === 0 || vc === this.visCols + 1;
        if (isBorder) {
          const pad = document.createElement('div');
          pad.className = 'board-pad';
          pad.setAttribute('aria-hidden', 'true');
          frag.appendChild(pad);
          continue;
        }

        const r = this.transposed ? vc : vr;
        const c = this.transposed ? vr : vc;

        const slot = document.createElement('div');
        slot.className = 'tile-slot';

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tile';
        btn.dataset.r = String(r);
        btn.dataset.c = String(c);

        const iconEl = document.createElement('span');
        iconEl.className = 'tile-icon';
        btn.appendChild(iconEl);

        const badgesEl = document.createElement('div');
        badgesEl.className = 'tile-remote-badges';
        btn.appendChild(badgesEl);

        slot.appendChild(btn);
        frag.appendChild(slot);
        this.cellRefs.set(this._key(r, c), btn);
      }
    }

    this.gridEl.innerHTML = '';
    this.gridEl.appendChild(frag);
    this._paintAllTiles();
  }

  updateBoard(newBoard) {
    this.board = newBoard;
    this.selected = null;
    this.clearHint();
    this._paintAllTiles();
    this._refreshRemoteStyles();
    this.gridEl.classList.remove('board-shuffle-anim');
    void this.gridEl.offsetWidth;
    this.gridEl.classList.add('board-shuffle-anim');
  }

  _paintTile(btn, val) {
    const iconEl = btn.querySelector('.tile-icon');
    btn.classList.remove('tile-selected', 'tile-hint', 'tile-invalid', 'tile-popping');
    if (!val || val === 0) {
      btn.classList.add('tile-empty');
      btn.disabled = true;
      btn.style.removeProperty('--tile-bg');
      btn.style.removeProperty('--tile-border');
      btn.removeAttribute('aria-label');
      if (iconEl) iconEl.textContent = '';
      return;
    }

    const def = getTileDef(this.theme, val);
    btn.classList.remove('tile-empty');
    btn.disabled = false;
    btn.style.setProperty('--tile-bg', def.bg);
    btn.style.setProperty('--tile-border', def.border);
    btn.setAttribute('aria-label', def.label);
    if (iconEl) iconEl.textContent = def.icon;
  }

  _paintAllTiles() {
    if (!this.board) return;
    for (let r = 1; r <= this.rows; r++) {
      for (let c = 1; c <= this.cols; c++) {
        const btn = this.cellRefs.get(this._key(r, c));
        if (btn) {
          this._paintTile(btn, this.board[r]?.[c] ?? 0);
        }
      }
    }
  }

  setSelected(tile) {
    if (this.selected) {
      const prevBtn = this.cellRefs.get(this._key(this.selected.r, this.selected.c));
      prevBtn?.classList.remove('tile-selected');
    }
    this.selected = tile ? { r: tile.r, c: tile.c } : null;
    if (this.selected) {
      const nextBtn = this.cellRefs.get(this._key(this.selected.r, this.selected.c));
      nextBtn?.classList.add('tile-selected');
    }
  }

  setRemoteSelection(playerId, tile, color, nickname) {
    if (!tile) {
      this.remoteSelections.delete(playerId);
    } else {
      this.remoteSelections.set(playerId, {
        r: tile.r,
        c: tile.c,
        color,
        nickname,
      });
    }
    this._refreshRemoteStyles();
  }

  syncRemoteSelections(players, myPlayerId) {
    this.remoteSelections.clear();
    for (const p of players || []) {
      if (p.id === myPlayerId || !p.selectedTile) continue;
      this.remoteSelections.set(p.id, {
        r: p.selectedTile.r,
        c: p.selectedTile.c,
        color: p.color,
        nickname: p.nickname,
      });
    }
    this._refreshRemoteStyles();
  }

  clearRemoteAt(r1, c1, r2, c2) {
    let changed = false;
    for (const [pid, info] of this.remoteSelections.entries()) {
      if (
        (info.r === r1 && info.c === c1) ||
        (info.r === r2 && info.c === c2)
      ) {
        this.remoteSelections.delete(pid);
        changed = true;
      }
    }
    if (changed) this._refreshRemoteStyles();
  }

  _refreshRemoteStyles() {
    for (const btn of this.cellRefs.values()) {
      btn.classList.remove('tile-remote');
      btn.style.removeProperty('--remote-color');
      const badges = btn.querySelector('.tile-remote-badges');
      if (badges) badges.innerHTML = '';
    }

    for (const info of this.remoteSelections.values()) {
      const btn = this.cellRefs.get(this._key(info.r, info.c));
      if (!btn || btn.classList.contains('tile-empty')) continue;
      btn.classList.add('tile-remote');
      btn.style.setProperty('--remote-color', info.color);
      const badges = btn.querySelector('.tile-remote-badges');
      if (badges) {
        const dot = document.createElement('span');
        dot.className = 'remote-dot';
        dot.style.backgroundColor = info.color;
        dot.title = info.nickname || '';
        badges.appendChild(dot);
      }
    }
  }

  showHint(pair) {
    this.clearHint();
    if (!pair) return;
    this.hintPair = pair;
    const b1 = this.cellRefs.get(this._key(pair.r1, pair.c1));
    const b2 = this.cellRefs.get(this._key(pair.r2, pair.c2));
    b1?.classList.add('tile-hint');
    b2?.classList.add('tile-hint');
    if (pair.path) {
      this._drawPath(pair.path, '#F59E0B', { dashed: true, durationMs: 2200 });
    }
    this.hintTimer = setTimeout(() => this.clearHint(), 2400);
  }

  clearHint() {
    if (this.hintTimer) {
      clearTimeout(this.hintTimer);
      this.hintTimer = null;
    }
    if (this.hintPair) {
      this.cellRefs.get(this._key(this.hintPair.r1, this.hintPair.c1))?.classList.remove('tile-hint');
      this.cellRefs.get(this._key(this.hintPair.r2, this.hintPair.c2))?.classList.remove('tile-hint');
      this.hintPair = null;
    }
  }

  flashInvalid(r1, c1, r2, c2) {
    const b1 = this.cellRefs.get(this._key(r1, c1));
    const b2 = this.cellRefs.get(this._key(r2, c2));
    [b1, b2].forEach((b) => {
      if (!b) return;
      b.classList.remove('tile-invalid');
      void b.offsetWidth;
      b.classList.add('tile-invalid');
      setTimeout(() => b.classList.remove('tile-invalid'), 360);
    });
  }

  animateMatch({ r1, c1, r2, c2, path, color, scoreDelta, combo, nickname, isSelf }) {
    if (this.board) {
      this.board[r1][c1] = 0;
      this.board[r2][c2] = 0;
    }

    if (
      this.selected &&
      ((this.selected.r === r1 && this.selected.c === c1) ||
        (this.selected.r === r2 && this.selected.c === c2))
    ) {
      this.setSelected(null);
    }

    if (
      this.hintPair &&
      ((this.hintPair.r1 === r1 && this.hintPair.c1 === c1) ||
        (this.hintPair.r2 === r2 && this.hintPair.c2 === c2) ||
        (this.hintPair.r1 === r2 && this.hintPair.c1 === c2) ||
        (this.hintPair.r2 === r1 && this.hintPair.c2 === c1))
    ) {
      this.clearHint();
    }

    this.clearRemoteAt(r1, c1, r2, c2);

    const b1 = this.cellRefs.get(this._key(r1, c1));
    const b2 = this.cellRefs.get(this._key(r2, c2));
    [b1, b2].forEach((btn) => {
      if (!btn) return;
      btn.classList.remove('tile-selected', 'tile-hint', 'tile-remote');
      btn.classList.add('tile-popping');
      btn.disabled = true;
      btn.style.setProperty('--pop-color', color || '#FF5A5F');
      setTimeout(() => {
        if (this.board && this.board[Number(btn.dataset.r)]?.[Number(btn.dataset.c)] === 0) {
          this._paintTile(btn, 0);
        }
      }, 240);
    });

    if (path && path.length >= 2) {
      this._drawPath(path, color || '#FF5A5F', { durationMs: 480 });
      this._spawnScorePopup(path, color || '#FF5A5F', scoreDelta, combo, nickname, isSelf);
    }
  }

  _drawPath(path, color, { dashed = false, durationMs = 480 } = {}) {
    const pts = path.map((p) => this._gridCoordToSvg(p.r, p.c));
    const pointsAttr = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

    const group = document.createElementNS(SVG_NS, 'g');
    group.setAttribute('class', dashed ? 'path-group path-hint' : 'path-group');
    group.style.setProperty('--path-duration', `${durationMs}ms`);

    const glow = document.createElementNS(SVG_NS, 'polyline');
    glow.setAttribute('points', pointsAttr);
    glow.setAttribute('fill', 'none');
    glow.setAttribute('stroke', color);
    glow.setAttribute('stroke-width', dashed ? '16' : '22');
    glow.setAttribute('stroke-linecap', 'round');
    glow.setAttribute('stroke-linejoin', 'round');
    glow.setAttribute('stroke-opacity', dashed ? '0.25' : '0.32');

    const line = document.createElementNS(SVG_NS, 'polyline');
    line.setAttribute('points', pointsAttr);
    line.setAttribute('fill', 'none');
    line.setAttribute('stroke', color);
    line.setAttribute('stroke-width', dashed ? '8' : '11');
    line.setAttribute('stroke-linecap', 'round');
    line.setAttribute('stroke-linejoin', 'round');
    if (dashed) {
      line.setAttribute('stroke-dasharray', '18 14');
    }

    const core = document.createElementNS(SVG_NS, 'polyline');
    core.setAttribute('points', pointsAttr);
    core.setAttribute('fill', 'none');
    core.setAttribute('stroke', '#FFFFFF');
    core.setAttribute('stroke-width', '4');
    core.setAttribute('stroke-linecap', 'round');
    core.setAttribute('stroke-linejoin', 'round');
    core.setAttribute('stroke-opacity', '0.8');

    group.appendChild(glow);
    group.appendChild(line);
    if (!dashed) group.appendChild(core);

    const startPt = pts[0];
    const endPt = pts[pts.length - 1];
    [startPt, endPt].forEach((pt) => {
      const dot = document.createElementNS(SVG_NS, 'circle');
      dot.setAttribute('cx', pt.x.toFixed(1));
      dot.setAttribute('cy', pt.y.toFixed(1));
      dot.setAttribute('r', dashed ? '10' : '13');
      dot.setAttribute('fill', color);
      dot.setAttribute('stroke', '#FFFFFF');
      dot.setAttribute('stroke-width', '4');
      group.appendChild(dot);
    });

    this.svgEl.appendChild(group);
    setTimeout(() => {
      group.remove();
    }, durationMs + 60);
  }

  _spawnScorePopup(path, color, scoreDelta, combo, nickname, isSelf) {
    const vbWidth = this.visCols * CELL_SIZE + this.outerMargin * 2;
    const vbHeight = this.visRows * CELL_SIZE + this.outerMargin * 2;
    const midIdx = Math.floor(path.length / 2);
    const a = this._gridCoordToSvg(path[midIdx - 1].r, path[midIdx - 1].c);
    const b = this._gridCoordToSvg(path[midIdx].r, path[midIdx].c);
    const xPct = (((a.x + b.x) / 2) / vbWidth) * 100;
    const yPct = (((a.y + b.y) / 2) / vbHeight) * 100;

    const pop = document.createElement('div');
    pop.className = 'score-pop';
    pop.style.left = `${xPct}%`;
    pop.style.top = `${yPct}%`;
    pop.style.setProperty('--pop-color', color);

    const comboText = combo >= 2 ? ` ×${combo}` : '';
    const prefix = !isSelf && nickname ? `${nickname} ` : '';
    pop.textContent = `${prefix}+${scoreDelta}${comboText}`;

    this.fxEl.appendChild(pop);
    setTimeout(() => pop.remove(), 880);
  }
}
