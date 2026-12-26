/**
 * Pure state of n qubits, stored as a dense vector of 2^n complex amplitudes.
 *
 * Qubit ordering (big-endian): qubit 0 is the most significant bit. For the
 * basis state |q0 q1 ... q(n-1)> the amplitude sits at index
 *   i = q0 * 2^(n-1) + q1 * 2^(n-2) + ... + q(n-1) * 2^0.
 * So for two qubits the order of basis states is |00>, |01>, |10>, |11>.
 *
 * The vector is immutable: gates and measurements return a new StateVector.
 */
import { Complex } from "./math/complex";

export class StateVector {
  readonly numQubits: number;
  readonly amplitudes: readonly Complex[];

  constructor(numQubits: number, amplitudes: readonly Complex[]) {
    if (numQubits < 1) {
      throw new Error("A state needs at least one qubit.");
    }
    const dimension = 1 << numQubits;
    if (amplitudes.length !== dimension) {
      throw new Error(
        `Expected ${dimension} amplitudes for ${numQubits} qubits, got ${amplitudes.length}.`,
      );
    }
    this.numQubits = numQubits;
    this.amplitudes = amplitudes;
  }

  /** Number of amplitudes, 2^n. */
  get dimension(): number {
    return this.amplitudes.length;
  }

  /** The |00...0> ground state of n qubits. */
  static zero(numQubits: number): StateVector {
    return StateVector.basis(numQubits, 0);
  }

  /** The computational basis state whose index is `index`. */
  static basis(numQubits: number, index: number): StateVector {
    const dimension = 1 << numQubits;
    if (index < 0 || index >= dimension) {
      throw new Error(`Basis index ${index} is out of range for ${numQubits} qubits.`);
    }
    const amplitudes = new Array<Complex>(dimension).fill(Complex.ZERO);
    amplitudes[index] = Complex.ONE;
    return new StateVector(numQubits, amplitudes);
  }

  /** A basis state from explicit qubit values, e.g. fromBits([0, 1]) -> |01>. */
  static fromBits(bits: readonly number[]): StateVector {
    const numQubits = bits.length;
    let index = 0;
    for (const bit of bits) {
      if (bit !== 0 && bit !== 1) {
        throw new Error("Qubit values must be 0 or 1.");
      }
      index = (index << 1) | bit;
    }
    return StateVector.basis(numQubits, index);
  }

  amplitude(index: number): Complex {
    return this.amplitudes[index];
  }

  /** Measurement probability of each basis state: |amplitude|^2. */
  probabilities(): number[] {
    return this.amplitudes.map((a) => a.absSq());
  }

  /** The Euclidean norm sqrt(sum |amplitude|^2); 1 for a valid state. */
  norm(): number {
    let sum = 0;
    for (const a of this.amplitudes) {
      sum += a.absSq();
    }
    return Math.sqrt(sum);
  }

  isNormalized(epsilon = 1e-9): boolean {
    return Math.abs(this.norm() - 1) <= epsilon;
  }

  /** Return a unit-norm copy. Throws on the zero vector, which has no direction. */
  normalize(): StateVector {
    const norm = this.norm();
    if (norm <= 1e-12) {
      throw new Error("Cannot normalize the zero vector.");
    }
    return new StateVector(
      this.numQubits,
      this.amplitudes.map((a) => a.scale(1 / norm)),
    );
  }

  /**
   * Kronecker (tensor) product with another state. This qubit's register keeps
   * the more significant bits, so a.tensor(b) places a's qubits before b's:
   * |0>.tensor(|1>) === |01>.
   */
  tensor(other: StateVector): StateVector {
    const result = new Array<Complex>(this.dimension * other.dimension);
    for (let i = 0; i < this.dimension; i += 1) {
      for (let j = 0; j < other.dimension; j += 1) {
        result[i * other.dimension + j] = this.amplitudes[i].mul(other.amplitudes[j]);
      }
    }
    return new StateVector(this.numQubits + other.numQubits, result);
  }

  equals(other: StateVector, epsilon = 1e-9): boolean {
    if (this.numQubits !== other.numQubits) {
      return false;
    }
    return this.amplitudes.every((a, i) => a.equals(other.amplitudes[i], epsilon));
  }
}
