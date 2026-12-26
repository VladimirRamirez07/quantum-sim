import { describe, expect, it } from "vitest";
import { Complex } from "../src/math/complex";
import { StateVector } from "../src/state";

describe("StateVector", () => {
  it("creates the ground state |00> for two qubits", () => {
    const s = StateVector.zero(2);
    expect(s.numQubits).toBe(2);
    expect(s.dimension).toBe(4);
    expect(s.probabilities()).toEqual([1, 0, 0, 0]);
    expect(s.isNormalized()).toBe(true);
  });

  it("builds a basis state from explicit bits (big-endian)", () => {
    // |01> is index 1 for two qubits.
    expect(StateVector.fromBits([0, 1]).equals(StateVector.basis(2, 1))).toBe(true);
    // |10> is index 2.
    expect(StateVector.fromBits([1, 0]).equals(StateVector.basis(2, 2))).toBe(true);
    // |11> is index 3.
    expect(StateVector.fromBits([1, 1]).equals(StateVector.basis(2, 3))).toBe(true);
  });

  it("rejects a wrong amplitude count", () => {
    expect(() => new StateVector(2, [Complex.ONE, Complex.ZERO])).toThrow();
  });

  it("rejects an out-of-range basis index", () => {
    expect(() => StateVector.basis(2, 4)).toThrow();
  });

  it("reports probabilities from amplitudes", () => {
    // Equal superposition of one qubit: (|0> + |1>) / sqrt(2).
    const a = new Complex(Math.SQRT1_2, 0);
    const s = new StateVector(1, [a, a]);
    expect(s.probabilities()[0]).toBeCloseTo(0.5);
    expect(s.probabilities()[1]).toBeCloseTo(0.5);
    expect(s.isNormalized()).toBe(true);
  });

  it("normalizes an unnormalized vector", () => {
    const s = new StateVector(1, [new Complex(3, 0), new Complex(4, 0)]);
    expect(s.norm()).toBeCloseTo(5);
    const n = s.normalize();
    expect(n.isNormalized()).toBe(true);
    expect(n.amplitude(0).re).toBeCloseTo(0.6);
    expect(n.amplitude(1).re).toBeCloseTo(0.8);
  });

  it("refuses to normalize the zero vector", () => {
    expect(() => new StateVector(1, [Complex.ZERO, Complex.ZERO]).normalize()).toThrow();
  });

  it("tensors two single-qubit states: |0> (x) |1> = |01>", () => {
    const zero = StateVector.fromBits([0]);
    const one = StateVector.fromBits([1]);
    const combined = zero.tensor(one);
    expect(combined.numQubits).toBe(2);
    expect(combined.equals(StateVector.fromBits([0, 1]))).toBe(true);
  });

  it("tensors superpositions correctly", () => {
    const a = new Complex(Math.SQRT1_2, 0);
    const plus = new StateVector(1, [a, a]); // (|0> + |1>)/sqrt(2)
    const combined = plus.tensor(plus); // equal over |00>,|01>,|10>,|11>
    for (const p of combined.probabilities()) {
      expect(p).toBeCloseTo(0.25);
    }
    expect(combined.isNormalized()).toBe(true);
  });
});
