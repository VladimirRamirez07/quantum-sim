/**
 * Measurement: reading classical information out of a quantum state.
 *
 * - measureAll collapses the whole register to one basis state, chosen with the
 *   Born-rule probabilities |amplitude|^2.
 * - measureQubit measures a single qubit, collapsing only that qubit and
 *   renormalizing the rest (so correlations, as in a Bell state, survive).
 * - sample reports the outcome histogram over many shots of the same prepared
 *   state, the way a real device returns counts, without collapsing the input.
 *
 * All randomness goes through an injectable rng (default Math.random) so tests
 * can be deterministic. Qubit indices are big-endian (qubit 0 is the MSB).
 */
import { Complex } from "./math/complex";
import { StateVector } from "./state";

export type Rng = () => number;

export interface MeasurementResult {
  /** Basis-state index that was observed. */
  outcome: number;
  /** Big-endian bit array of the outcome (bits[0] is qubit 0). */
  bits: number[];
  /** The collapsed post-measurement state (a definite basis state). */
  state: StateVector;
}

export interface QubitMeasurement {
  outcome: 0 | 1;
  /** Probability with which this outcome occurred. */
  probability: number;
  /** The collapsed, renormalized state consistent with the outcome. */
  state: StateVector;
}

function indexToBits(index: number, numQubits: number): number[] {
  const bits = new Array<number>(numQubits);
  for (let k = 0; k < numQubits; k += 1) {
    bits[k] = (index >> (numQubits - 1 - k)) & 1;
  }
  return bits;
}

/** Big-endian bit string of a basis index, e.g. index 1 of 2 qubits -> "01". */
export function bitString(index: number, numQubits: number): string {
  return indexToBits(index, numQubits).join("");
}

/** Pick a basis index from a probability distribution using one rng draw. */
function sampleIndex(probabilities: readonly number[], rng: Rng): number {
  const r = rng();
  let acc = 0;
  for (let i = 0; i < probabilities.length; i += 1) {
    acc += probabilities[i];
    if (r < acc) {
      return i;
    }
  }
  return probabilities.length - 1; // guard against floating-point shortfall
}

/** Measure every qubit, collapsing the register to a single basis state. */
export function measureAll(state: StateVector, rng: Rng = Math.random): MeasurementResult {
  const outcome = sampleIndex(state.probabilities(), rng);
  return {
    outcome,
    bits: indexToBits(outcome, state.numQubits),
    state: StateVector.basis(state.numQubits, outcome),
  };
}

/** Measure a single qubit, collapsing only that qubit and renormalizing. */
export function measureQubit(
  state: StateVector,
  target: number,
  rng: Rng = Math.random,
): QubitMeasurement {
  const n = state.numQubits;
  if (target < 0 || target >= n) {
    throw new Error(`Target qubit ${target} is out of range for ${n} qubits.`);
  }
  const mask = 1 << (n - 1 - target);

  let probOne = 0;
  for (let i = 0; i < state.dimension; i += 1) {
    if ((i & mask) !== 0) {
      probOne += state.amplitude(i).absSq();
    }
  }
  const probZero = 1 - probOne;

  const outcome: 0 | 1 = rng() < probZero ? 0 : 1;
  const probability = outcome === 0 ? probZero : probOne;
  const keep = outcome === 1 ? mask : 0;
  const scale = 1 / Math.sqrt(probability);

  const amps = new Array<Complex>(state.dimension);
  for (let i = 0; i < state.dimension; i += 1) {
    amps[i] = (i & mask) === keep ? state.amplitude(i).scale(scale) : Complex.ZERO;
  }
  return { outcome, probability, state: new StateVector(n, amps) };
}

/**
 * Sample the measurement outcome `shots` times from the same prepared state
 * (without collapsing it) and return a histogram keyed by big-endian bit string.
 */
export function sample(
  state: StateVector,
  shots: number,
  rng: Rng = Math.random,
): Map<string, number> {
  if (shots < 0 || !Number.isInteger(shots)) {
    throw new Error("shots must be a non-negative integer.");
  }
  const probabilities = state.probabilities();
  const counts = new Map<string, number>();
  for (let s = 0; s < shots; s += 1) {
    const index = sampleIndex(probabilities, rng);
    const key = bitString(index, state.numQubits);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}
