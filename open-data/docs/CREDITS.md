# Credits
- **AI use:** Claude (Claude Code) wrote the code, the second solver and these documents. No AI model runs in the benchmark or decides any result.
- **Engine:** `engine/lib` is a copy of the Pile to Peak app's own engine, commit d8b4044. `engine/engine.mjs` is that code bundled into one file.
- **Outside code:** Python, NumPy, SciPy (HiGHS solver, used in a self-test), Node.js, esbuild and tsx. No code was copied from other projects.
- **Programs used in the later check** (`second-solver/`): PyNite (MIT) and anaStruct (GPL-3.0-or-later). Both were run as they are; none of their code is in this repo.
- **Outside data:** none. All piles are computer-made.
- **Strength numbers:** the engine's values for Douglas Fir-Larch No. 2; sources are linked in the app's `lib/lumber.ts`.
- **Idea:** letting the available stock choose the structure is published research, not mine: Brütting, Senatore and Fivet, EPFL ([their lab's page](https://www.epfl.ch/labs/sxl/research/optimum-reuse/); the summary was read, not the full paper).
