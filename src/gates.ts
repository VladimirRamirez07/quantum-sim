/**
 * Single-qubit gates and their application to a state vector.
 *
 * A gate is a 2x2 unitary matrix stored row-major as [m00, m01, m10, m11].
 * Applying a gate to one qubit of an n-qubit register touches every pair of
 * amplitudes that differ only in that qubit's bit, so the cost is O(2^n) per
 * gate rather than building and multiplying a full 2^n x 2^n matrix.
 */
import { Complex } from "./math/complex";
import { StateVector } from "./state";

type Matrix2 = readonly [Complex, Complex, Complex, Complex];

export class Gate {
  constructor(
    readonly name: string,
    readonly matrix: Matrix2,
    /** Angle parameters (radians) for parametric gates, used for QASM export. */
    readonly params: readonly number[] = [],
  ) {}

  /** Identity. */
  static readonly I = new Gate("I", [Complex.ONE, Complex.ZERO, Complex.ZERO, Complex.ONE]);

  /** Pauli-X (NOT): swaps |0> and |1>. */
  static readonly X = new Gate("X", [Complex.ZERO, Complex.ONE, Complex.ONE, Complex.ZERO]);

  /** Pauli-Y. */
  static readonly Y = new Gate("Y", [Complex.ZERO, Complex.I.negate(), Complex.I, Complex.ZERO]);

  /** Pauli-Z: flips the phase of |1>. */
  static readonly Z = new Gate("Z", [Complex.ONE, Complex.ZERO, Complex.ZERO, Complex.ONE.negate()]);

  /** Hadamard: creates an equal superposition. */
  static readonly H = new Gate("H", [
    Complex.real(Math.SQRT1_2),
    Complex.real(Math.SQRT1_2),
    Complex.real(Math.SQRT1_2),
    Complex.real(-Math.SQRT1_2),
  ]);

  /** Phase gate S = diag(1, i). */
  static readonly S = new Gate("S", [Complex.ONE, Complex.ZERO, Complex.ZERO, Complex.I]);

  /** T gate = diag(1, e^{i*pi/4}). */
  static readonly T = new Gate("T", [
    Complex.ONE,
    Complex.ZERO,
    Complex.ZERO,
    Complex.expI(Math.PI / 4),
  ]);

  /** Phase shift by lambda: diag(1, e^{i*lambda}). */
  static phase(lambda: number): Gate {
    return new Gate("P", [Complex.ONE, Complex.ZERO, Complex.ZERO, Complex.expI(lambda)], [lambda]);
  }

  /** Rotation about the X axis by theta. */
  static rx(theta: number): Gate {
    const c = Complex.real(Math.cos(theta / 2));
    const s = new Complex(0, -Math.sin(theta / 2));
    return new Gate("Rx", [c, s, s, c], [theta]);
  }

  /** Rotation about the Y axis by theta. */
  static ry(theta: number): Gate {
    const c = Complex.real(Math.cos(theta / 2));
    const s = Complex.real(Math.sin(theta / 2));
    return new Gate("Ry", [c, s.negate(), s, c], [theta]);
  }

  /** Rotation about the Z axis by theta. */
  static rz(theta: number): Gate {
    return new Gate(
      "Rz",
      [Complex.expI(-theta / 2), Complex.ZERO, Complex.ZERO, Complex.expI(theta / 2)],
      [theta],
    );
  }
}

/**
 * Apply a single-qubit gate to `target` (0 = most significant qubit) and return
 * the resulting state. The original state is left unchanged.
 */
export function applyGate(state: StateVector, gate: Gate, target: number): StateVector {
  const n = state.numQubits;
  if (target < 0 || target >= n) {
    throw new Error(`Target qubit ${target} is out of range for ${n} qubits.`);
  }
  const mask = 1 << (n - 1 - target);
  const [m00, m01, m10, m11] = gate.matrix;
  const amps = state.amplitudes.slice();
  for (let i = 0; i < amps.length; i += 1) {
    if ((i & mask) === 0) {
      const a0 = amps[i];
      const a1 = amps[i | mask];
      amps[i] = m00.mul(a0).add(m01.mul(a1));
      amps[i | mask] = m10.mul(a0).add(m11.mul(a1));
    }
  }
  return new StateVector(n, amps);
}
