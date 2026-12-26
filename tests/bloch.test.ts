import { describe, expect, it } from "vitest";
import { blochLength, blochVector, vonNeumannEntropy } from "../src/bloch";
import { Circuit } from "../src/circuit";
import { Gate, applyGate } from "../src/gates";
import { StateVector } from "../src/state";

function closeVec(got: { x: number; y: number; z: number }, x: number, y: number, z: number): void {
  expect(got.x).toBeCloseTo(x);
  expect(got.y).toBeCloseTo(y);
  expect(got.z).toBeCloseTo(z);
}

describe("Bloch vector", () => {
  it("places |0> at the north pole and |1> at the south pole", () => {
    closeVec(blochVector(StateVector.fromBits([0]), 0), 0, 0, 1);
    closeVec(blochVector(StateVector.fromBits([1]), 0), 0, 0, -1);
  });

  it("places |+> and |-> on the x axis", () => {
    const plus = applyGate(StateVector.fromBits([0]), Gate.H, 0);
    closeVec(blochVector(plus, 0), 1, 0, 0);
    const minus = applyGate(StateVector.fromBits([1]), Gate.H, 0);
    closeVec(blochVector(minus, 0), -1, 0, 0);
  });

  it("places S*|+> on the y axis", () => {
    // S H |0> = (|0> + i|1>)/sqrt(2) -> +y.
    let s = applyGate(StateVector.fromBits([0]), Gate.H, 0);
    s = applyGate(s, Gate.S, 0);
    closeVec(blochVector(s, 0), 0, 1, 0);
  });

  it("gives pure qubits a unit-length Bloch vector and zero entropy", () => {
    const plus = applyGate(StateVector.fromBits([0]), Gate.H, 0);
    expect(blochLength(blochVector(plus, 0))).toBeCloseTo(1);
    expect(vonNeumannEntropy(plus, 0)).toBeCloseTo(0);
  });

  it("sees a Bell pair as maximally mixed: zero vector, entropy 1 bit", () => {
    const bell = new Circuit(2).h(0).cnot(0, 1).run();
    closeVec(blochVector(bell, 0), 0, 0, 0);
    closeVec(blochVector(bell, 1), 0, 0, 0);
    expect(blochLength(blochVector(bell, 0))).toBeCloseTo(0);
    expect(vonNeumannEntropy(bell, 0)).toBeCloseTo(1);
    expect(vonNeumannEntropy(bell, 1)).toBeCloseTo(1);
  });

  it("keeps a product state unentangled per qubit", () => {
    // H on q0 only: q0 is |+>, q1 is |0>, no entanglement.
    const state = new Circuit(2).h(0).run();
    closeVec(blochVector(state, 0), 1, 0, 0);
    closeVec(blochVector(state, 1), 0, 0, 1);
    expect(vonNeumannEntropy(state, 0)).toBeCloseTo(0);
    expect(vonNeumannEntropy(state, 1)).toBeCloseTo(0);
  });

  it("rejects an out-of-range qubit", () => {
    expect(() => blochVector(StateVector.fromBits([0]), 1)).toThrow();
  });
});
