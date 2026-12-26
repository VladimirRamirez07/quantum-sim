/**
 * Textbook quantum algorithms, built as circuits on the simulator so they can be
 * run, visualized and compared (depth, gate count, measured output).
 *
 * - qft: the Quantum Fourier Transform.
 * - grover: amplitude amplification that finds a marked basis state.
 * - deutschJozsa: decides in a single query whether a function is constant or
 *   balanced.
 */
import { Circuit } from "./circuit";
import { Gate } from "./gates";

/** Quantum Fourier Transform on n qubits (with the final qubit-order reversal). */
export function qft(n: number): Circuit {
  const circuit = new Circuit(n);
  for (let j = 0; j < n; j += 1) {
    circuit.h(j);
    for (let k = j + 1; k < n; k += 1) {
      const angle = (2 * Math.PI) / 2 ** (k - j + 1);
      circuit.controlled(Gate.phase(angle), [k], j);
    }
  }
  for (let i = 0; i < Math.floor(n / 2); i += 1) {
    circuit.swap(i, n - 1 - i);
  }
  return circuit;
}

/** A multi-controlled Z over all qubits: phase-flips |11...1>. */
function multiControlledZ(circuit: Circuit, n: number): void {
  const controls = [];
  for (let q = 0; q < n - 1; q += 1) {
    controls.push(q);
  }
  circuit.controlled(Gate.Z, controls, n - 1);
}

/** Recommended number of Grover iterations for n qubits. */
export function groverOptimalIterations(n: number): number {
  // floor avoids over-rotating past the target amplitude for small registers.
  return Math.max(1, Math.floor((Math.PI / 4) * Math.sqrt(2 ** n)));
}

/**
 * Grover's search over n qubits (n >= 2). Marks `target` and amplifies it so a
 * measurement returns it with high probability.
 */
export function grover(n: number, target: number, iterations?: number): Circuit {
  if (n < 2) {
    throw new Error("Grover needs at least 2 qubits.");
  }
  if (target < 0 || target >= 2 ** n) {
    throw new Error(`Target ${target} is out of range for ${n} qubits.`);
  }
  const iters = iterations ?? groverOptimalIterations(n);
  const circuit = new Circuit(n);

  // Uniform superposition.
  for (let q = 0; q < n; q += 1) {
    circuit.h(q);
  }

  // Qubits where the target bit is 0, so we can map |target> to |11...1>.
  const zeroBits: number[] = [];
  for (let q = 0; q < n; q += 1) {
    const bit = (target >> (n - 1 - q)) & 1;
    if (bit === 0) {
      zeroBits.push(q);
    }
  }

  for (let it = 0; it < iters; it += 1) {
    // Oracle: phase-flip |target>.
    for (const q of zeroBits) {
      circuit.x(q);
    }
    multiControlledZ(circuit, n);
    for (const q of zeroBits) {
      circuit.x(q);
    }
    // Diffusion: reflect about the uniform superposition.
    for (let q = 0; q < n; q += 1) {
      circuit.h(q);
    }
    for (let q = 0; q < n; q += 1) {
      circuit.x(q);
    }
    multiControlledZ(circuit, n);
    for (let q = 0; q < n; q += 1) {
      circuit.x(q);
    }
    for (let q = 0; q < n; q += 1) {
      circuit.h(q);
    }
  }
  return circuit;
}

export type OracleKind = "constant" | "balanced";

/**
 * Deutsch-Jozsa over n input qubits plus one ancilla. A constant function leaves
 * every input qubit measuring 0; a balanced one makes at least one input nonzero
 * (here the parity oracle drives them all to 1).
 */
export function deutschJozsa(n: number, kind: OracleKind): Circuit {
  const ancilla = n;
  const circuit = new Circuit(n + 1);
  circuit.x(ancilla);
  for (let q = 0; q <= n; q += 1) {
    circuit.h(q);
  }
  if (kind === "balanced") {
    // f(x) = parity of the input bits.
    for (let q = 0; q < n; q += 1) {
      circuit.cnot(q, ancilla);
    }
  }
  // constant: oracle does nothing (f = 0).
  for (let q = 0; q < n; q += 1) {
    circuit.h(q);
  }
  return circuit;
}
