// Multi-view two-phase solver for rubiks-cube-solver-01.
//
// The house baseline (two-phase 1.0.0, in twophase.mjs/cube.mjs — Kociemba's algorithm as cubejs
// implements it, MIT, see NOTICE) takes the first solution of at most 22 moves from a single view
// of the cube. That leaves most of the score on the table: the search's phase 1 is tied to the
// U/D axis, so the same cube held three ways, and each way also solved through its inverse (the
// reversed solution of the inverse cube is a solution of the cube), gives six different searches
// whose best solutions differ by several moves on the shallow 16–18-move scrambles this contest
// draws. This driver runs all six views per cube with a fixed node budget each, keeps the
// shortest solution found, and stops early once a view reaches 16 moves. The per-view budget
// (16M nodes) is sized from measurements on the practice set: at 6M nodes per view several
// cubes strand at 19–20 moves, while 16M lets the deeper phase-1 enumerations land 18–19 on
// the same cubes, and the whole ten-cube run still finishes with a wide margin under the
// 60-second wall.
//
// Determinism: budgets are search-node counts, never the clock, and the view order is fixed, so
// two runs write byte-identical solutions.
//
// Local run on the kit's practice set:
//   MAKEFUN_INPUT_DIR=<kit>/practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';
import { allRotations, rotationMaps, rotatedView, unrotateMoves } from './rotations.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Search nodes granted to each view's deepening search. */
const VIEW_NODES = 16_000_000;
/** A solution this short is not worth spending more views on. */
const GOOD_ENOUGH = 16;

/** The inverse of a cubie cube: solving it and reversing the answer solves the original. */
function inverseCube(c) {
  const inv = new Cube();
  for (let i = 0; i < 8; i++) inv.cp[c.cp[i]] = i;
  for (let i = 0; i < 8; i++) inv.co[c.cp[i]] = (3 - c.co[i]) % 3;
  for (let i = 0; i < 12; i++) {
    inv.ep[c.ep[i]] = i;
    inv.eo[c.ep[i]] = c.eo[i];
  }
  return inv;
}

/** Reverse a move sequence and flip each quarter turn, giving the inverse sequence. */
const invertMoves = (moves) =>
  moves
    .slice()
    .reverse()
    .map((m) => {
      const p = m % 3;
      return m - p + (p === 1 ? 1 : p === 0 ? 2 : 0);
    });

/** One representative rotation per U/D axis: the ones that bring U, F and R to the top. */
function axisViews() {
  const rots = allRotations();
  const views = [];
  for (const top of ['U', 'F', 'R']) {
    const R = rots.find((r) => rotationMaps(r).rename[top] === 'U');
    views.push(rotationMaps(R));
  }
  return views;
}

function solveCube(facelets, views) {
  let best = null;
  const consider = (moves) => {
    if (moves && (!best || moves.length < best.length)) best = moves;
  };
  // A first solution from the plain view bounds every later search.
  consider(solve(Cube.fromFacelets(facelets), { maxLength: 22, first: true }).moves);
  for (const maps of views) {
    if (best.length <= GOOD_ENOUGH) break;
    const view = Cube.fromFacelets(rotatedView(facelets, maps));
    for (const inverse of [false, true]) {
      if (best.length <= GOOD_ENOUGH) break;
      const target = inverse ? inverseCube(view) : view;
      const found = solve(target, { maxLength: best.length - 1, nodes: VIEW_NODES });
      if (found.moves) {
        const moves = inverse ? invertMoves(found.moves) : found.moves;
        consider(unrotateMoves(moves, maps));
      }
    }
  }
  return best;
}

initTables();
const views = axisViews();
for (const id of readdirSync(I).sort()) {
  const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  const moves = solveCube(facelets, views);
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (moves ?? []).map(moveName).join(' ') + '\n');
}
