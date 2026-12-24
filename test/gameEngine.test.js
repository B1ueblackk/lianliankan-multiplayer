import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BOARD_PRESETS,
  calculateMatchScore,
  cloneGrid,
  countRemainingTiles,
  createBoard,
  findAnyValidPair,
  findPath,
  shuffleBoard,
} from '../server/gameEngine.js';

function makePaddedGrid(inner) {
  const rows = inner.length;
  const cols = inner[0].length;
  const grid = Array.from({ length: rows + 2 }, () => new Array(cols + 2).fill(0));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      grid[r + 1][c + 1] = inner[r][c];
    }
  }
  return grid;
}

function multisetKey(grid) {
  const vals = [];
  for (let r = 1; r < grid.length - 1; r++) {
    for (let c = 1; c < grid[r].length - 1; c++) {
      if (grid[r][c] !== 0) vals.push(grid[r][c]);
    }
  }
  vals.sort((a, b) => a - b);
  return vals.join(',');
}

test('findPath handles 0-turn adjacent and separated matches', () => {
  const grid = makePaddedGrid([
    [1, 1, 0, 2],
    [0, 0, 0, 0],
    [2, 0, 0, 2],
  ]);

  const adj = findPath(grid, 1, 1, 1, 2);
  assert.ok(adj);
  assert.equal(adj.length, 2);

  const sep = findPath(grid, 3, 1, 3, 4);
  assert.ok(sep);
  assert.equal(sep.length, 2);

  // Blocked horizontally by tile 3
  const blocked = makePaddedGrid([[1, 3, 1]]);
  // Can still route around via outer border in 2 turns!
  const around = findPath(blocked, 1, 1, 1, 3);
  assert.ok(around);
  assert.equal(around.length, 4);
});

test('findPath handles 1-turn L-shape matches', () => {
  const grid = makePaddedGrid([
    [1, 2, 0],
    [0, 0, 0],
    [0, 0, 1],
  ]);
  const path = findPath(grid, 1, 1, 3, 3);
  assert.ok(path);
  assert.equal(path.length, 3);
  assert.deepEqual(path[0], { r: 1, c: 1 });
  assert.deepEqual(path[2], { r: 3, c: 3 });
});

test('findPath handles 2-turn Z-shape and U-shape matches', () => {
  // Z-shape through middle empty column
  const zGrid = makePaddedGrid([
    [1, 0, 0, 3],
    [4, 0, 0, 5],
    [6, 0, 0, 1],
  ]);
  const zPath = findPath(zGrid, 1, 1, 3, 4);
  assert.ok(zPath);
  assert.equal(zPath.length, 4);

  // Strict interior Z-shape surrounded by blockers
  const strictZ = makePaddedGrid([
    [9, 9, 9, 9, 9],
    [9, 1, 0, 9, 9],
    [9, 9, 0, 1, 9],
    [9, 9, 9, 9, 9],
  ]);
  const p = findPath(strictZ, 2, 2, 3, 4);
  assert.ok(p);
  assert.equal(p.length, 4);
  assert.deepEqual(p, [
    { r: 2, c: 2 },
    { r: 2, c: 3 },
    { r: 3, c: 3 },
    { r: 3, c: 4 },
  ]);

  // U-shape going around bottom edge
  const uGrid = makePaddedGrid([
    [9, 9, 9, 9],
    [9, 1, 9, 1],
    [9, 0, 0, 0],
  ]);
  const uPath = findPath(uGrid, 2, 2, 2, 4);
  assert.ok(uPath);
  assert.equal(uPath.length, 4);
});

test('findPath supports outer border perimeter routing on all 4 sides', () => {
  const grid = makePaddedGrid([
    [1, 2, 3, 1],
    [4, 5, 6, 7],
    [8, 9, 2, 8],
  ]);
  // Top edge
  const top = findPath(grid, 1, 1, 1, 4);
  assert.ok(top);
  assert.equal(top[1].r, 0);
  assert.equal(top[2].r, 0);

  // Bottom edge
  const bottom = findPath(grid, 3, 1, 3, 4);
  assert.ok(bottom);
  assert.equal(bottom[1].r, 4);
  assert.equal(bottom[2].r, 4);

  const sideGrid = makePaddedGrid([
    [1, 2, 3],
    [4, 5, 6],
    [1, 7, 3],
  ]);
  // Left edge
  const left = findPath(sideGrid, 1, 1, 3, 1);
  assert.ok(left);
  assert.equal(left[1].c, 0);
  assert.equal(left[2].c, 0);

  // Right edge
  const right = findPath(sideGrid, 1, 3, 3, 3);
  assert.ok(right);
  assert.equal(right[1].c, 4);
  assert.equal(right[2].c, 4);
});

test('findPath rejects >=3 turns, mismatched types, same cell, and empty cells', () => {
  // Completely walled-in pair requiring more than 2 turns
  const blocked = makePaddedGrid([
    [9, 9, 9, 9, 9],
    [9, 1, 9, 9, 9],
    [9, 9, 9, 9, 9],
    [9, 9, 9, 1, 9],
    [9, 9, 9, 9, 9],
  ]);
  assert.equal(findPath(blocked, 2, 2, 4, 4), null);

  // Interior snake requiring 3 turns
  const snake = makePaddedGrid([
    [9, 9, 9, 9, 9, 9],
    [9, 1, 0, 9, 9, 9],
    [9, 9, 0, 0, 9, 9],
    [9, 9, 9, 0, 1, 9],
    [9, 9, 9, 9, 9, 9],
  ]);
  assert.equal(findPath(snake, 2, 2, 4, 5), null);

  const misc = makePaddedGrid([
    [1, 2],
    [0, 1],
  ]);
  assert.equal(findPath(misc, 1, 1, 1, 2), null); // mismatched
  assert.equal(findPath(misc, 1, 1, 1, 1), null); // same cell
  assert.equal(findPath(misc, 2, 1, 1, 1), null); // empty cell
  assert.equal(findPath(misc, 0, 0, 1, 1), null); // out of playable bounds
});

test('createBoard produces deterministic solvable boards for all presets', () => {
  for (const [key, preset] of Object.entries(BOARD_PRESETS)) {
    const a = createBoard(preset.rows, preset.cols, preset.types, 123456);
    const b = createBoard(preset.rows, preset.cols, preset.types, 123456);
    const c = createBoard(preset.rows, preset.cols, preset.types, 654321);

    assert.equal(countRemainingTiles(a.grid), preset.rows * preset.cols, `${key} tile count`);
    assert.equal(a.totalPairs, (preset.rows * preset.cols) / 2);
    assert.deepEqual(a.grid, b.grid, `${key} determinism`);
    assert.notDeepEqual(a.grid, c.grid, `${key} different seeds`);
    assert.ok(findAnyValidPair(a.grid), `${key} initial solvability`);
  }
});

test('shuffleBoard resolves 2x2 checkerboard deadlock preserving occupied cells and multiset', () => {
  const grid = makePaddedGrid([
    [0, 0, 0, 0],
    [0, 1, 2, 0],
    [0, 2, 1, 0],
    [0, 0, 0, 0],
  ]);
  // Wrap in blockers so outer border cannot reach checkerboard
  const walled = makePaddedGrid([
    [3, 4, 5, 6],
    [7, 1, 2, 8],
    [8, 2, 1, 7],
    [6, 5, 4, 3],
  ]);
  // Confirm normal 2x2 isolated inside wall:
  const dead = makePaddedGrid([
    [9, 9, 9, 9],
    [9, 1, 2, 9],
    [9, 2, 1, 9],
    [9, 9, 9, 9],
  ]);
  // Replace 9s with unique unmatched values except pairs? Check outer border first:
  // Actually 1 and 2 in center are blocked by walls, so 1-1 and 2-2 diagonal CANNOT connect!
  assert.equal(findPath(dead, 2, 2, 3, 3), null);
  assert.equal(findPath(dead, 2, 3, 3, 2), null);

  // Build exact 4-tile checkerboard surrounded by non-zero distinct blockers
  const before = cloneGrid(grid);
  assert.equal(multisetKey(before), '1,1,2,2');
  // In an open grid, diagonal 1-1 can connect in 1 turn, so test shuffleBoard on walled matrix
  const deadWalled = makePaddedGrid([
    [9, 10, 11, 12],
    [13, 1, 2, 14],
    [15, 2, 1, 16],
    [17, 18, 19, 20],
  ]);
  assert.equal(findAnyValidPair(deadWalled), null);
  const beforeSet = multisetKey(deadWalled);
  const ok = shuffleBoard(deadWalled);
  assert.equal(ok, true);
  assert.equal(multisetKey(deadWalled), beforeSet);
  assert.ok(findAnyValidPair(deadWalled));

  // Verify occupied cells stayed identical (playable interior non-zero, outer border zero)
  for (let r = 0; r < deadWalled.length; r++) {
    for (let c = 0; c < deadWalled[r].length; c++) {
      const isBorder =
        r === 0 ||
        r === deadWalled.length - 1 ||
        c === 0 ||
        c === deadWalled[r].length - 1;
      assert.equal(deadWalled[r][c] === 0, isBorder);
    }
  }
});

test('calculateMatchScore scales with combo and caps at +225 bonus', () => {
  assert.equal(calculateMatchScore(1), 100);
  assert.equal(calculateMatchScore(2), 125);
  assert.equal(calculateMatchScore(5), 200);
  assert.equal(calculateMatchScore(10), 325);
  assert.equal(calculateMatchScore(50), 325);
});
