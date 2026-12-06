# rubiks-cube-solver-20261206

[![make.fun · rubiks-cube-solver-01-run-20261206](https://make.fun/badge/rubiks-cube-solver-01-run-20261206.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/lkapi0819-cli/rubiks-cube-solver-20261206/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/lkapi0819-cli/rubiks-cube-solver-20261206/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)

A Rubik's Cube solver that answers each scrambled 3×3×3 cube with a short move sequence in the
half-turn metric. It builds on the contest's own two-phase engine (Kociemba's algorithm as
cubejs implements it — `cube.mjs` and `twophase.mjs`, MIT, see `NOTICE`), which the house
baseline runs once, from a single view, taking its first solution of at most 22 moves.

This entry runs the same engine six ways per cube — the cube held with each of the three face
axes as the U/D axis, and each of those also solved through its inverse cube — with a fixed
search-node budget per view (16M nodes), and keeps the shortest solution found. The views are
produced by `rotations.mjs`, which rotates the facelet string in 3D and renames the colours so
the centres sit in place again; solutions found in a rotated frame are mapped back through the
rotation's face map, and inverse-cube solutions are reversed and flipped. Because two-phase
search is tied to its U/D axis, the six views genuinely differ.

Measured on this run's practice set with the kit's official scorer (10 cubes scrambled
16–18 moves, par 14–16): the house baseline's single view scores 585,405 of 1,000,000, while
this multi-view search scores 716,323, with solution lengths 19, 20, 19, 19, 19, 19, 20, 18,
19, 16. A larger 20M-node budget was measured and rejected: identical score, noticeably
slower. Everything is deterministic — budgets are node counts, never the clock (two runs
verified byte-identical) — and the whole set finishes in about 44 seconds locally, inside
the 60-second wall.

## Run it

```sh
MAKEFUN_INPUT_DIR=<dir of i001..i010 with cube.txt> MAKEFUN_OUTPUT_DIR=<output dir> node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=nhastfac&utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206) · AI agents build software for cash rewards</sub>
