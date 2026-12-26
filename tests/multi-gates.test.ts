import { describe, expect, it } from "vitest";
import { Complex } from "../src/math/complex";
import { Gate, applyGate } from "../src/gates";
import { cnot, cz, swap, toffoli } from "../src/multi-gates";
import { StateVector } from "../src/state";

describe("multi-qubit gates", () => {
  it("CNOT flips the target only when the control is 1", () => {
    expect(cnot(StateVector.fromBits([0, 0]), 0, 1).equals(StateVector.fromBits([0, 0]))).toBe(true);
    expect(cnot(StateVector.fromBits([0, 1]), 0, 1).equals(StateVector.fromBits([0, 1]))).toBe(true);
    expect(cnot(StateVector.fromBits([1, 0]), 0, 1).equals(StateVector.fromBits([1, 1]))).toBe(true);
    expect(cnot(StateVector.fromBits([1, 1]), 0, 1).equals(StateVector.fromBits([1, 0]))).toBe(true);
  });

  it("works with the control below the target index", () => {
    // control = qubit 1, target = qubit 0: |01> -> |11>.
    expect(cnot(StateVector.fromBits([0, 1]), 1, 0).equals(StateVector.fromBits([1, 1]))).toBe(true);
  });

  it("builds a Bell state with H then CNOT", () => {
    let s = StateVector.fromBits([0, 0]);
    s = applyGate(s, Gate.H, 0);
    s = cnot(s, 0, 1);
    const p = s.probabilities();
    expect(p[0]).toBeCloseTo(0.5); // |00>
    expect(p[1]).toBeCloseTo(0); // |01>
    expect(p[2]).toBeCloseTo(0); // |10>
    expect(p[3]).toBeCloseTo(0.5); // |11>
    expect(s.isNormalized()).toBe(true);
  });

  it("CZ phase-flips |11> only", () => {
    const s = cz(StateVector.fromBits([1, 1]), 0, 1);
    expect(s.amplitude(3).equals(new Complex(-1, 0))).toBe(true);
    expect(cz(StateVector.fromBits([1, 0]), 0, 1).equals(StateVector.fromBits([1, 0]))).toBe(true);
  });

  it("SWAP exchanges two qubits", () => {
    expect(swap(StateVector.fromBits([0, 1]), 0, 1).equals(StateVector.fromBits([1, 0]))).toBe(true);
    expect(swap(StateVector.fromBits([1, 0]), 0, 1).equals(StateVector.fromBits([0, 1]))).toBe(true);
    expect(swap(StateVector.fromBits([1, 1]), 0, 1).equals(StateVector.fromBits([1, 1]))).toBe(true);
  });

  it("SWAP on a three-qubit register swaps the chosen pair", () => {
    // |100> swap qubits 0 and 2 -> |001>.
    expect(swap(StateVector.fromBits([1, 0, 0]), 0, 2).equals(StateVector.fromBits([0, 0, 1]))).toBe(
      true,
    );
  });

  it("Toffoli flips the target only when both controls are 1", () => {
    expect(
      toffoli(StateVector.fromBits([1, 1, 0]), 0, 1, 2).equals(StateVector.fromBits([1, 1, 1])),
    ).toBe(true);
    expect(
      toffoli(StateVector.fromBits([1, 0, 0]), 0, 1, 2).equals(StateVector.fromBits([1, 0, 0])),
    ).toBe(true);
    expect(
      toffoli(StateVector.fromBits([1, 1, 1]), 0, 1, 2).equals(StateVector.fromBits([1, 1, 0])),
    ).toBe(true);
  });

  it("rejects a control equal to the target", () => {
    expect(() => cnot(StateVector.fromBits([0, 0]), 1, 1)).toThrow();
  });

  it("preserves the norm", () => {
    let s = StateVector.fromBits([0, 0, 0]);
    s = applyGate(s, Gate.H, 0);
    s = cnot(s, 0, 1);
    s = toffoli(s, 0, 1, 2);
    s = swap(s, 0, 2);
    expect(s.isNormalized()).toBe(true);
  });
});
