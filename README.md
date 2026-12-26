# quantum-sim

A quantum computing simulator built from scratch in TypeScript: complex state
vectors, quantum gates, measurement, an interactive circuit builder, Bloch
spheres with entanglement entropy, and a lab of quantum algorithms. No quantum
libraries; the linear algebra is hand-written and unit-tested.

Part of a computational-science series alongside a CPU ray tracer, a CHIP-8
emulator and a 2D physics engine.

![Circuit builder with live probabilities, amplitudes and Bloch spheres](docs/builder.png)

## Features

Engine (no browser dependency, fully unit-tested):

- Complex numbers and dense state vectors of n qubits, with tensor products and a
  documented big-endian qubit ordering.
- Single-qubit gates (Pauli X/Y/Z, Hadamard, S, T, phase, Rx/Ry/Rz) applied in
  O(2^n) without forming full matrices.
- Multi-qubit gates: a generic controlled-gate routine plus CNOT, CZ, Toffoli and
  SWAP.
- Measurement: full and single-qubit collapse by the Born rule, and shot-based
  sampling that returns a histogram.
- A circuit model with a fluent builder, layered depth, and OpenQASM 2.0 export.
- Per-qubit reduced density matrix, Bloch vector and von Neumann entanglement
  entropy.
- Algorithms: Grover's search, Deutsch-Jozsa and the Quantum Fourier Transform.

Interactive app:

- A circuit builder: arm a gate, click qubits to place it, with live probability,
  amplitude (with phase color) and Bloch-sphere panels that update as you build.
- An algorithms lab: pick Grover, Deutsch-Jozsa or the QFT, set the parameters,
  and see the circuit, the measured outcome and a depth/gate-count readout.

## Gallery

| Grover's search | Deutsch-Jozsa |
| --- | --- |
| ![Grover amplifying the marked state](docs/algorithms.png) | ![Deutsch-Jozsa deciding constant vs balanced](docs/deutsch-jozsa.png) |

## Getting started

Requires Node.js 20 or newer.

    npm install
    npm run dev        # start the app at http://localhost:5173

In the Builder tab, pick a gate and click a qubit to place it; two-qubit gates
ask for a control then a target. Try the Bell preset and watch the two Bloch
spheres become maximally mixed with 1 bit of entanglement entropy. In the
Algorithms tab, run Grover and watch the marked state get amplified.

Development tasks:

    npm test           # run the test suite
    npm run typecheck
    npm run build

## How it works

A pure state of n qubits is a vector of 2^n complex amplitudes. A gate is a small
unitary matrix; applying a single-qubit gate touches only the amplitude pairs
that differ in the target bit, and a controlled gate restricts that to the
amplitudes where every control is 1, so each gate costs O(2^n) instead of
multiplying a 2^n by 2^n matrix. Measurement reads probabilities as the squared
amplitude magnitudes and collapses the state. Tracing out all but one qubit gives
that qubit's reduced density matrix, whose Bloch-vector length and von Neumann
entropy reveal how entangled it is with the rest.

## Project structure

    src/
      math/complex.ts   immutable complex-number arithmetic
      state.ts          n-qubit state vector (tensor product, normalization)
      gates.ts          single-qubit gates and application
      multi-gates.ts    controlled gates, CNOT/CZ/Toffoli/SWAP
      measure.ts        measurement, collapse and shot sampling
      circuit.ts        circuit model, depth, OpenQASM export
      bloch.ts          reduced density matrix, Bloch vector, entropy
      algorithms.ts     Grover, Deutsch-Jozsa, QFT
      ui/app.ts         interactive builder and algorithms lab
      style.css         design system
    tests/              unit tests for every engine module

## Roadmap

See `docs/ROADMAP.md` for the phase-by-phase build history.

## License

MIT. See `LICENSE`.
