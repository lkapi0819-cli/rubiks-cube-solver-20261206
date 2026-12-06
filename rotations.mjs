// Whole-cube rotations of a facelet string, written for this entry.
//
// A rotated view of a cube is the same physical cube held differently: rotate the 54 facelets in
// 3D, then rename the colours so each centre sits on its own face again (Cube.fromFacelets insists
// on centres in place). A two-phase search is not rotation-invariant — its phase 1 is tied to the
// U/D axis — so solving several rotated views of one cube and mapping the moves back through the
// rotation's face map gives genuinely different candidate solutions. All 24 rotations are
// generated from two quarter turns (about the x and y axes) by group closure; the three used by
// main.ts are one per choice of U/D axis.
//
// Coordinates: each facelet gets a 3D position from its face, row and column in the net that
// cube.mjs's header draws (U seen with F at the bottom, D with F at the top, B seen from behind).

export const FACES = 'URFDLB';

const NORMAL = {
  U: [0, 1, 0], R: [1, 0, 0], F: [0, 0, 1],
  D: [0, -1, 0], L: [-1, 0, 0], B: [0, 0, -1],
};

function faceletPos(face, r, c) {
  switch (face) {
    case 'U': return [c - 1, 1, r - 1];
    case 'D': return [c - 1, -1, 1 - r];
    case 'F': return [c - 1, 1 - r, 1];
    case 'B': return [1 - c, 1 - r, -1];
    case 'R': return [1, 1 - r, 1 - c];
    case 'L': return [-1, 1 - r, c - 1];
  }
}

function faceOfNormal(n) {
  for (const f of FACES) {
    const v = NORMAL[f];
    if (v[0] === n[0] && v[1] === n[1] && v[2] === n[2]) return f;
  }
  throw new Error('no face with that normal');
}

function posToIndex(p, n) {
  const face = faceOfNormal(n);
  let r, c;
  switch (face) {
    case 'U': c = p[0] + 1; r = p[2] + 1; break;
    case 'D': c = p[0] + 1; r = 1 - p[2]; break;
    case 'F': c = p[0] + 1; r = 1 - p[1]; break;
    case 'B': c = 1 - p[0]; r = 1 - p[1]; break;
    case 'R': r = 1 - p[1]; c = 1 - p[2]; break;
    case 'L': r = 1 - p[1]; c = p[2] + 1; break;
  }
  return FACES.indexOf(face) * 9 + r * 3 + c;
}

const Rx = ([x, y, z]) => [x, -z, y];
const Ry = ([x, y, z]) => [z, y, -x];
const rotKey = (R) => JSON.stringify([R([1, 0, 0]), R([0, 1, 0]), R([0, 0, 1])]);

/** All 24 proper rotations of the cube, as functions on [x, y, z]. */
export function allRotations() {
  const identity = (p) => p.slice();
  const seen = new Map([[rotKey(identity), identity]]);
  const queue = [identity];
  while (queue.length) {
    const R = queue.shift();
    for (const G of [Rx, Ry]) {
      for (const R2 of [(p) => R(G(p)), (p) => G(R(p))]) {
        if (!seen.has(rotKey(R2))) {
          seen.set(rotKey(R2), R2);
          queue.push(R2);
        }
      }
    }
  }
  return [...seen.values()];
}

/**
 * The maps one rotation induces:
 *   perm    — newIndex -> oldIndex on the 54 facelets;
 *   rename  — colour letter (an original face) -> the face it moves to, applied after perm so the
 *             rotated string has its centres back in place;
 *   faceMap — face letter in the rotated frame -> the same physical face in the original frame,
 *             for translating solution moves back.
 */
export function rotationMaps(R) {
  const perm = new Array(54);
  const faceMap = {};
  const rename = {};
  for (const f of FACES) {
    faceMap[faceOfNormal(R(NORMAL[f]))] = f;
    rename[f] = faceOfNormal(R(NORMAL[f]));
  }
  for (let fi = 0; fi < 6; fi++) {
    const f = FACES[fi];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        perm[posToIndex(R(faceletPos(f, r, c)), R(NORMAL[f]))] = fi * 9 + r * 3 + c;
      }
    }
  }
  return { perm, faceMap, rename };
}

/** The facelet string of `s` seen through rotation maps: permute, then rename colours. */
export function rotatedView(s, maps) {
  const out = new Array(54);
  for (let i = 0; i < 54; i++) out[i] = maps.rename[s[maps.perm[i]]];
  return out.join('');
}

/** Translate moves found in the rotated frame back to the original frame (powers unchanged). */
export function unrotateMoves(moves, maps) {
  return moves.map((m) => {
    const f = FACES[(m / 3) | 0];
    return FACES.indexOf(maps.faceMap[f]) * 3 + (m % 3);
  });
}
