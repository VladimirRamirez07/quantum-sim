import { describe, expect, it } from "vitest";
import { Complex } from "../src/math/complex";
import { Gate, applyGate } from "../src/gates";
import { StateVector } from "../src/state";

describe("single-qubit gates", () => {
  it("X flips |0> to |1> and back", () => {
    const afterX = applyGate(StateVector.fromBits([0]), Gate.X, 0);
    expect(afterX.equals(StateVector.fromBits([1]))).toBe(true);
    const back = applyGate(afterX, Gate.X, 0);
    expect(back.equals(StateVector.fromBits([0]))).toBe(true);
  });

  it("H creates an equal superposition, and H*H is identity", () => {
    const plus = applyGate(StateVector.fromBits([0]), Gate.H, 0);
    expect(plus.probabilities()[0]).toBeCloseTo(0.5);
    expect(plus.probabilities()[1]).toBeCloseTo(0.5);
    const back = applyGate(plus, Gate.H, 0);
    expect(back.equals(StateVector.fromBits([0]))).toBe(true);
  });

  it("Z flips the phase of |1> only", () => {
    const z0 = applyGate(StateVector.fromBits([0]), Gate.Z, 0);
    expect(z0.equals(StateVector.fromBits([0]))).toBe(true);
    const z1 = applyGate(StateVector.fromBits([1]), Gate.Z, 0);
    expect(z1.amplitude(1).equals(new Complex(-1, 0))).toBe(true);
  });

  it("Y maps |0> to i|1>", () => {
    const y0 = applyGate(StateVector.fromBits([0]), Gate.Y, 0);
    expect(y0.amplitude(1).equals(Complex.I)).toBe(true);
  });

  it("S and T apply the right phase to |1>", () => {
    const s1 = applyGate(StateVector.fromBits([1]), Gate.S, 0);
    expect(s1.amplitude(1).equals(Complex.I)).toBe(true);
    const t1 = applyGate(StateVector.fromBits([1]), Gate.T, 0);
    expect(t1.amplitude(1).equals(Complex.expI(Math.PI / 4))).toBe(true);
  });

  it("phase(lambda) shifts |1> by e^{i*lambda}", () => {
    const p = applyGate(StateVector.fromBits([1]), Gate.phase(Math.PI / 3), 0);
    expect(p.amplitude(1).equals(Complex.expI(Math.PI / 3))).toBe(true);
  });

  it("Rx(pi) takes |0> to |1> (up to global phase)", () => {
    const r = applyGate(StateVector.fromBits([0]), Gate.rx(Math.PI), 0);
    expect(r.probabilities()[1]).toBeCloseTo(1);
  });

  it("Ry(pi/2) on |0> gives an equal superposition", () => {
    const r = applyGate(StateVector.fromBits([0]), Gate.ry(Math.PI / 2), 0);
    expect(r.probabilities()[0]).toBeCloseTo(0.5);
    expect(r.probabilities()[1]).toBeCloseTo(0.5);
  });

  it("targets the right qubit in a multi-qubit register", () => {
    // X on qubit 1 of |00> -> |01>.
    const s = applyGate(StateVector.fromBits([0, 0]), Gate.X, 1);
    expect(s.equals(StateVector.fromBits([0, 1]))).toBe(true);
    // X on qubit 0 of |00> -> |10>.
    const s2 = applyGate(StateVector.fromBits([0, 0]), Gate.X, 0);
    expect(s2.equals(StateVector.fromBits([1, 0]))).toBe(true);
  });

  it("preserves the norm (gates are unitary)", () => {
    let s = StateVector.fromBits([0, 0]);
    s = applyGate(s, Gate.H, 0);
    s = applyGate(s, Gate.ry(0.7), 1);
    s = applyGate(s, Gate.T, 0);
    expect(s.isNormalized()).toBe(true);
  });

  it("rejects an out-of-range target", () => {
    expect(() => applyGate(StateVector.fromBits([0]), Gate.X, 1)).toThrow();
  });
});
