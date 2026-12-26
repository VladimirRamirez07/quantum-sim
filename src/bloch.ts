/**
 * Single-qubit analysis: reduced density matrix, Bloch vector and the von Neumann
 * entanglement entropy.
 *
 * Tracing out every other qubit leaves a 2x2 density matrix for the chosen qubit.
 * Its Bloch vector (x, y, z) has length 1 for a pure (unentangled) qubit and
 * shrinks toward 0 as the qubit becomes entangled with the rest; at length 0 the
 * qubit is maximally mixed (e.g. either half of a Bell pair). The von Neumann
 * entropy S = -tr(rho log2 rho) measures that entanglement in bits: 0 for a
 * product state, 1 for a maximally entangled qubit.
 */
import { Complex } from "./math/complex";
import { StateVector } from "./state";

export interface DensityMatrix {
  m00: Complex;
  m01: Complex;
  m10: Complex;
  m11: Complex;
}

export interface BlochVector {
  x: number;
  y: number;
  z: number;
}

/** Reduced density matrix of a single qubit (other qubits traced out). */
export function reducedDensityMatrix(state: StateVector, qubit: number): DensityMatrix {
  const n = state.numQubits;
  if (qubit < 0 || qubit >= n) {
    throw new Error(`Qubit ${qubit} is out of range for ${n} qubits.`);
  }
  const mask = 1 << (n - 1 - qubit);
  let m00 = Complex.ZERO;
  let m01 = Complex.ZERO;
  let m10 = Complex.ZERO;
  let m11 = Complex.ZERO;
  for (let i = 0; i < state.dimension; i += 1) {
    if ((i & mask) === 0) {
      const a0 = state.amplitude(i);
      const a1 = state.amplitude(i | mask);
      m00 = m00.add(a0.mul(a0.conjugate()));
      m01 = m01.add(a0.mul(a1.conjugate()));
      m10 = m10.add(a1.mul(a0.conjugate()));
      m11 = m11.add(a1.mul(a1.conjugate()));
    }
  }
  return { m00, m01, m10, m11 };
}

/** Bloch vector of a single qubit, from its reduced density matrix. */
export function blochVector(state: StateVector, qubit: number): BlochVector {
  const rho = reducedDensityMatrix(state, qubit);
  return {
    x: 2 * rho.m01.re,
    y: -2 * rho.m01.im,
    z: rho.m00.re - rho.m11.re,
  };
}

/** Length of the Bloch vector: 1 for a pure qubit, 0 for a maximally mixed one. */
export function blochLength(v: BlochVector): number {
  return Math.min(1, Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z));
}

function binaryEntropy(p: number): number {
  if (p <= 0 || p >= 1) {
    return 0;
  }
  const q = 1 - p;
  return -(p * Math.log2(p) + q * Math.log2(q));
}

/**
 * Von Neumann entropy of a single qubit in bits: the entanglement between that
 * qubit and the rest of the register. The reduced state's eigenvalues are
 * (1 +/- r) / 2 where r is the Bloch-vector length, so the entropy follows.
 */
export function vonNeumannEntropy(state: StateVector, qubit: number): number {
  const r = blochLength(blochVector(state, qubit));
  return binaryEntropy((1 + r) / 2);
}
