import { describe, expect, it } from "vitest";
import { Gate, applyGate } from "../src/gates";
import { cnot } from "../src/multi-gates";
import { bitString, measureAll, measureQubit, sample } from "../src/measure";
import { StateVector } from "../src/state";

/** Deterministic rng that replays a fixed list of values, then repeats the last. */
function fakeRng(values: number[]): () => number {
  let i = 0;
  return () => values[Math.min(i++, values.length - 1)];
}

describe("measurement", () => {
  it("bitString is big-endian", () => {
    expect(bitString(1, 2)).toBe("01");
    expect(bitString(2, 2)).toBe("10");
    expect(bitString(6, 3)).toBe("110");
  });

  it("measureAll on a basis state always returns that state", () => {
    const result = measureAll(StateVector.fromBits([1, 0]), fakeRng([0.99]));
    expect(result.outcome).toBe(2);
    expect(result.bits).toEqual([1, 0]);
    expect(result.state.equals(StateVector.fromBits([1, 0]))).toBe(true);
  });

  it("measureAll picks the outcome the rng falls into", () => {
    // Equal superposition of one qubit; r < 0.5 -> |0>, else |1>.
    const plus = applyGate(StateVector.fromBits([0]), Gate.H, 0);
    expect(measureAll(plus, fakeRng([0.4])).outcome).toBe(0);
    expect(measureAll(plus, fakeRng([0.6])).outcome).toBe(1);
  });

  it("measureQubit reports the right probability and collapses that qubit", () => {
    const plus = applyGate(StateVector.fromBits([0]), Gate.H, 0);
    const m = measureQubit(plus, 0, fakeRng([0.9]));
    expect(m.outcome).toBe(1);
    expect(m.probability).toBeCloseTo(0.5);
    expect(m.state.equals(StateVector.fromBits([1]))).toBe(true);
    expect(m.state.isNormalized()).toBe(true);
  });

  it("a Bell state shows perfectly correlated qubit measurements", () => {
    // (|00> + |11>)/sqrt(2): measuring qubit 0 fixes qubit 1 to the same value.
    let bell = applyGate(StateVector.fromBits([0, 0]), Gate.H, 0);
    bell = cnot(bell, 0, 1);

    const got0 = measureQubit(bell, 0, fakeRng([0.1])); // outcome 0
    expect(got0.outcome).toBe(0);
    expect(got0.state.equals(StateVector.fromBits([0, 0]))).toBe(true);

    const got1 = measureQubit(bell, 0, fakeRng([0.9])); // outcome 1
    expect(got1.outcome).toBe(1);
    expect(got1.state.equals(StateVector.fromBits([1, 1]))).toBe(true);
  });

  it("sample returns a histogram over shots", () => {
    const zero = StateVector.fromBits([0]);
    const counts = sample(zero, 100, fakeRng([0.3]));
    expect(counts.get("0")).toBe(100);
    expect(counts.has("1")).toBe(false);
  });

  it("sample splits a superposition by the rng draws", () => {
    const plus = applyGate(StateVector.fromBits([0]), Gate.H, 0);
    // Alternating draws below/above 0.5 give an even split.
    const counts = sample(plus, 4, fakeRng([0.1, 0.9, 0.2, 0.8]));
    expect(counts.get("0")).toBe(2);
    expect(counts.get("1")).toBe(2);
  });

  it("sample does not consume or collapse the input state", () => {
    const plus = applyGate(StateVector.fromBits([0]), Gate.H, 0);
    sample(plus, 10, fakeRng([0.5]));
    expect(plus.isNormalized()).toBe(true);
    expect(plus.probabilities()[0]).toBeCloseTo(0.5);
  });

  it("rejects an invalid shot count", () => {
    expect(() => sample(StateVector.fromBits([0]), -1)).toThrow();
    expect(() => sample(StateVector.fromBits([0]), 2.5)).toThrow();
  });
});
