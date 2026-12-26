# quantum-sim

A quantum computing simulator built from scratch in TypeScript: state vectors,
quantum gates, measurement, a Bloch sphere visualizer and a lab of quantum
algorithms. No quantum libraries; the linear algebra is hand-written and
unit-tested.

Part of a computational-science series alongside a CPU ray tracer, a CHIP-8
emulator and a 2D physics engine.

## Status

Phase 0 (foundation) is in place: the TypeScript + Vite + Vitest toolchain,
complex-number math and continuous integration. See `docs/ROADMAP.md` for the
plan.

## Getting started

Requires Node.js 20 or newer.

    npm install
    npm run dev        # start the demo at http://localhost:5173

Development tasks:

    npm test           # run the test suite
    npm run typecheck
    npm run build

## License

MIT. See `LICENSE`.
