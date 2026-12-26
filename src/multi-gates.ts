/**
 * Multi-qubit gates: controlled operations (CNOT, CZ, Toffoli), built on a
 * generic controlled-gate routine, plus SWAP.
 *
 * A controlled gate applies a single-qubit gate to its target only on the
 * amplitudes where every control qubit is 1. As with single-qubit gates, this
 * touches amplitude pairs directly in O(2^n) rather than forming a full matrix.
 * Qubit indices follow the big-endian convention (qubit 0 is the most
 * significant bit).
 */
import { Gate } from "./gates";
import { StateVector } from "./state";

function bitMask(numQubits: number, qubit: number): number {
  if (qubit < 0 || qubit >= numQubits) {
    throw new Error(`Qubit ${qubit} is out of range for ${numQubits} qubits.`);
  }
  return 1 << (numQubits - 1 - qubit);
}

/**
 * Apply `gate` to `target`, but only where all `controls` are 1. Returns a new
 * state. Controls must be distinct from each other and from the target.
 */
export function applyControlledGate(
  state: StateVector,
  gate: Gate,
  controls: readonly number[],
  target: number,
): StateVector {
  const n = state.numQubits;
  const targetMask = bitMask(n, target);
  let controlMask = 0;
  for (const control of controls) {
    if (control === target) {
      throw new Error("A control qubit cannot be the target.");
    }
    controlMask |= bitMask(n, control);
  }

  const [m00, m01, m10, m11] = gate.matrix;
  const amps = state.amplitudes.slice();
  for (let i = 0; i < amps.length; i += 1) {
    if ((i & targetMask) === 0 && (i & controlMask) === controlMask) {
      const a0 = amps[i];
      const a1 = amps[i | targetMask];
      amps[i] = m00.mul(a0).add(m01.mul(a1));
      amps[i | targetMask] = m10.mul(a0).add(m11.mul(a1));
    }
  }
  return new StateVector(n, amps);
}

/** Controlled-NOT: flip `target` when `control` is 1. */
export function cnot(state: StateVector, control: number, target: number): StateVector {
  return applyControlledGate(state, Gate.X, [control], target);
}

/** Controlled-Z: phase-flip |1,1>. Symmetric in its two qubits. */
export function cz(state: StateVector, control: number, target: number): StateVector {
  return applyControlledGate(state, Gate.Z, [control], target);
}

/** Toffoli (CCNOT): flip `target` when both controls are 1. */
export function toffoli(
  state: StateVector,
  control1: number,
  control2: number,
  target: number,
): StateVector {
  return applyControlledGate(state, Gate.X, [control1, control2], target);
}

/** Swap two qubits by exchanging their bits in every basis index. */
export function swap(state: StateVector, a: number, b: number): StateVector {
  const n = state.numQubits;
  const maskA = bitMask(n, a);
  const maskB = bitMask(n, b);
  if (a === b) {
    return state;
  }
  const amps = state.amplitudes;
  const out = new Array(amps.length);
  for (let i = 0; i < amps.length; i += 1) {
    const bitA = (i & maskA) !== 0;
    const bitB = (i & maskB) !== 0;
    // When the two bits differ, flipping both swaps them; otherwise the index is
    // unchanged.
    const j = bitA !== bitB ? i ^ maskA ^ maskB : i;
    out[j] = amps[i];
  }
  return new StateVector(n, out);
}
