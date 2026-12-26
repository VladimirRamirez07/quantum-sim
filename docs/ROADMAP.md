# Roadmap

The simulator is built in small, verifiable phases. Each phase ends with passing
tests and a commit; feature phases are developed on their own branch and merged
through a pull request. The engine core has no dependency on the browser, so it
is fully unit-tested.

- [x] Phase 0 - Foundation: TypeScript, Vite, Vitest, complex-number math, CI.
- [x] Phase 1 - State vector of n qubits: basis states, normalization, tensor
      product.
- [x] Phase 2 - Single-qubit gates: Pauli X/Y/Z, Hadamard, S, T, phase, and
      rotations Rx/Ry/Rz.
- [x] Phase 3 - Multi-qubit gates: CNOT, CZ, SWAP, Toffoli.
- [x] Phase 4 - Measurement: probabilities, collapse, and sampling over shots.
- [x] Phase 5 - Circuit model (a sequence of gates) and OpenQASM export.
- [x] Phase 6 - Interactive UI: a circuit builder with state and probability
      visualization.
- [x] Phase 7 - Bloch sphere: single-qubit trajectories, reduced density matrix
      and von Neumann entropy for entanglement.
- [x] Phase 8 - Algorithms lab: Deutsch-Jozsa, Grover and the QFT, comparing
      circuit depth, gate count and measured outcome.
- [x] Phase 9 - Polish: README gallery and documentation.
