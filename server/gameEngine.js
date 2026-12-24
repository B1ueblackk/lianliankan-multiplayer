export const BOARD_PRESETS = {
  small: { rows: 6, cols: 10, types: 15, label: '极速局 (6×10)' },
  medium: { rows: 8, cols: 12, types: 18, label: '标准局 (8×12)' },
  large: { rows: 10, cols: 14, types: 22, label: '混战局 (10×14)' },
};

const DIRS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

export function createSeededRng(seed = Date.now()) {
  let state = (Number(seed) >>> 0) || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function cloneGrid(grid) {
  return grid.map((row) => row.slice());
}

export function countRemainingTiles(grid) {
  let count = 0;
  for (let r = 0; r < grid.length; r++) {
    const row = grid[r];
    for (let c = 0; c < row.length; c++) {
      if (row[c] !== 0) count++;
    }
  }
  return count;
}

export function findPath(grid, r1, c1, r2, c2) {
  if (!Array.isArray(grid) || grid.length < 3) return null;
  const totalRows = grid.length;
  const totalCols = grid[0].length;
  if (totalCols < 3) return null;

  const maxPlayableRow = totalRows - 2;
  const maxPlayableCol = totalCols - 2;

  if (
    !Number.isInteger(r1) ||
    !Number.isInteger(c1) ||
    !Number.isInteger(r2) ||
    !Number.isInteger(c2)
  ) {
    return null;
  }

  if (
    r1 < 1 ||
    r1 > maxPlayableRow ||
    c1 < 1 ||
    c1 > maxPlayableCol ||
    r2 < 1 ||
    r2 > maxPlayableRow ||
    c2 < 1 ||
    c2 > maxPlayableCol
  ) {
    return null;
  }

  if (r1 === r2 && c1 === c2) return null;

  const tileA = grid[r1][c1];
  const tileB = grid[r2][c2];
  if (tileA === 0 || tileB === 0 || tileA !== tileB) return null;

  const minTurns = Array.from({ length: totalRows }, () =>
    new Array(totalCols).fill(Infinity),
  );
  const parent = Array.from({ length: totalRows }, () =>
    new Array(totalCols).fill(null),
  );

  const start = { r: r1, c: c1 };
  const target = { r: r2, c: c2 };
  minTurns[r1][c1] = -1;

  // Level 0: straight rays from start (0 turns)
  const turn0 = [];
  for (const [dr, dc] of DIRS) {
    let nr = r1 + dr;
    let nc = c1 + dc;
    while (nr >= 0 && nr < totalRows && nc >= 0 && nc < totalCols) {
      if (nr === r2 && nc === c2) {
        return [start, target];
      }
      if (grid[nr][nc] !== 0) break;
      if (minTurns[nr][nc] > 0) {
        minTurns[nr][nc] = 0;
        parent[nr][nc] = start;
        turn0.push({ r: nr, c: nc });
      }
      nr += dr;
      nc += dc;
    }
  }

  // Level 1: rays from 0-turn empty cells (1 turn)
  const turn1 = [];
  for (const p of turn0) {
    for (const [dr, dc] of DIRS) {
      let nr = p.r + dr;
      let nc = p.c + dc;
      while (nr >= 0 && nr < totalRows && nc >= 0 && nc < totalCols) {
        if (nr === r2 && nc === c2) {
          return [start, p, target];
        }
        if (grid[nr][nc] !== 0) break;
        if (minTurns[nr][nc] > 1) {
          minTurns[nr][nc] = 1;
          parent[nr][nc] = p;
          turn1.push({ r: nr, c: nc });
        }
        nr += dr;
        nc += dc;
      }
    }
  }

  // Level 2: rays from 1-turn empty cells (2 turns)
  for (const q of turn1) {
    for (const [dr, dc] of DIRS) {
      let nr = q.r + dr;
      let nc = q.c + dc;
      while (nr >= 0 && nr < totalRows && nc >= 0 && nc < totalCols) {
        if (nr === r2 && nc === c2) {
          return [start, parent[q.r][q.c], q, target];
        }
        if (grid[nr][nc] !== 0) break;
        nr += dr;
        nc += dc;
      }
    }
  }

  return null;
}

export function findAnyValidPair(grid) {
  const byType = new Map();
  for (let r = 1; r < grid.length - 1; r++) {
    for (let c = 1; c < grid[r].length - 1; c++) {
      const val = grid[r][c];
      if (val === 0) continue;
      let list = byType.get(val);
      if (!list) {
        list = [];
        byType.set(val, list);
      }
      list.push({ r, c });
    }
  }

  for (const positions of byType.values()) {
    for (let i = 0; i < positions.length; i++) {
      for (let j = i + 1; j < positions.length; j++) {
        const a = positions[i];
        const b = positions[j];
        const path = findPath(grid, a.r, a.c, b.r, b.c);
        if (path) {
          return { r1: a.r, c1: a.c, r2: b.r, c2: b.c, path };
        }
      }
    }
  }

  return null;
}

function fisherYates(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
}

export function shuffleBoard(grid, rng = Math.random) {
  const coords = [];
  const values = [];

  for (let r = 1; r < grid.length - 1; r++) {
    for (let c = 1; c < grid[r].length - 1; c++) {
      if (grid[r][c] !== 0) {
        coords.push({ r, c });
        values.push(grid[r][c]);
      }
    }
  }

  if (values.length === 0) return false;
  if (values.length === 1) return false;

  // Attempt random permutations preserving occupied coordinates
  for (let attempt = 0; attempt < 30; attempt++) {
    fisherYates(values, rng);
    for (let i = 0; i < coords.length; i++) {
      grid[coords[i].r][coords[i].c] = values[i];
    }
    if (findAnyValidPair(grid)) return true;
  }

  // Deterministic fallback 1: try swapping any pair of distinct-value occupied cells
  for (let i = 0; i < coords.length; i++) {
    for (let j = i + 1; j < coords.length; j++) {
      const a = coords[i];
      const b = coords[j];
      if (grid[a.r][a.c] === grid[b.r][b.c]) continue;
      const tmp = grid[a.r][a.c];
      grid[a.r][a.c] = grid[b.r][b.c];
      grid[b.r][b.c] = tmp;
      if (findAnyValidPair(grid)) return true;
      grid[b.r][b.c] = grid[a.r][a.c];
      grid[a.r][a.c] = tmp;
    }
  }

  // Deterministic fallback 2: pair a matching tile type with an adjacent/first exposed occupied cell
  const byVal = new Map();
  for (let i = 0; i < coords.length; i++) {
    const val = grid[coords[i].r][coords[i].c];
    if (!byVal.has(val)) byVal.set(val, []);
    byVal.get(val).push(i);
  }
  for (const idxs of byVal.values()) {
    if (idxs.length >= 2) {
      const srcIdx = idxs[1];
      const targetIdx = idxs[0] === 0 ? 1 : 0;
      const a = coords[srcIdx];
      const b = coords[targetIdx];
      const tmp = grid[a.r][a.c];
      grid[a.r][a.c] = grid[b.r][b.c];
      grid[b.r][b.c] = tmp;
      if (findAnyValidPair(grid)) return true;
    }
  }

  return true;
}

export function createBoard(rows, cols, numTypes, seed = Date.now()) {
  if (!Number.isInteger(rows) || !Number.isInteger(cols) || rows < 2 || cols < 2) {
    throw new Error('Board dimensions must be integers >= 2');
  }
  if ((rows * cols) % 2 !== 0) {
    throw new Error('Board cell count must be even');
  }
  if (!Number.isInteger(numTypes) || numTypes < 1) {
    throw new Error('numTypes must be an integer >= 1');
  }

  const rng = createSeededRng(seed);
  const totalPairs = (rows * cols) / 2;
  const values = [];

  for (let i = 0; i < totalPairs; i++) {
    const typeId = (i % numTypes) + 1;
    values.push(typeId, typeId);
  }

  fisherYates(values, rng);

  const grid = Array.from({ length: rows + 2 }, () => new Array(cols + 2).fill(0));
  let idx = 0;
  for (let r = 1; r <= rows; r++) {
    for (let c = 1; c <= cols; c++) {
      grid[r][c] = values[idx++];
    }
  }

  if (!findAnyValidPair(grid)) {
    shuffleBoard(grid, rng);
  }

  return {
    grid,
    rows,
    cols,
    totalPairs,
    seed,
  };
}

export function calculateMatchScore(combo) {
  const safeCombo = Math.max(Number(combo) || 1, 1);
  return 100 + Math.min(safeCombo - 1, 9) * 25;
}
