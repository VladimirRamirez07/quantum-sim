import { describe, expect, it } from "vitest";
import { Circuit } from "../src/circuit";
import { StateVector } from "../src/state";

function fakeRng(values: number[]): () => number {
  let i = 0;
  return () => values[Math.min(i++, values.length - 1)];
}

describe("Circuit", () => {
  it("runs a Bell circuit", () => {
    const state = new Circuit(2).h(0).cnot(0, 1).run();
    const p = state.probabilities();
    expect(p[0]).toBeCloseTo(0.5);
    expect(p[3]).toBeCloseTo(0.5);
    expect(p[1]).toBeCloseTo(0);
    expect(p[2]).toBeCloseTo(0);
  });

  it("matches manual gate application and starts from |0...0>", () => {
    const state = new Circuit(1).x(0).run();
    expect(state.equals(StateVector.fromBits([1]))).toBe(true);
  });

  it("accepts a custom initial state", () => {
    const state = new Circuit(1).x(0).run(StateVector.fromBits([1]));
    expect(state.equals(StateVector.fromBits([0]))).toBe(true);
  });

  it("counts size and computes layered depth", () => {
    // Two single-qubit gates on disjoint qubits run in one layer.
    const parallel = new Circuit(2).x(0).x(1);
    expect(parallel.size).toBe(2);
    expect(parallel.depth).toBe(1);

    // h(0) then cnot(0,1) are sequential: depth 2.
    const bell = new Circuit(2).h(0).cnot(0, 1);
    expect(bell.size).toBe(2);
    expect(bell.depth).toBe(2);
  });

  it("samples its output", () => {
    const counts = new Circuit(1).h(0).sample(4, fakeRng([0.1, 0.9, 0.2, 0.8]));
    expect(counts.get("0")).toBe(2);
    expect(counts.get("1")).toBe(2);
  });

  it("exports a Bell circuit to OpenQASM 2.0", () => {
    const qasm = new Circuit(2).h(0).cnot(0, 1).toQasm({ measureAll: true });
    expect(qasm).toContain("OPENQASM 2.0;");
    expect(qasm).toContain('include "qelib1.inc";');
    expect(qasm).toContain("qreg q[2];");
    expect(qasm).toContain("creg c[2];");
    expect(qasm).toContain("h q[0];");
    expect(qasm).toContain("cx q[0],q[1];");
    expect(qasm).toContain("measure q[0] -> c[0];");
    expect(qasm).toContain("measure q[1] -> c[1];");
  });

  it("exports parametric and other gates", () => {
    const qasm = new Circuit(3).rx(Math.PI / 2, 0).phase(0.5, 1).toffoli(0, 1, 2).swap(0, 2).cz(0, 1).toQasm();
    expect(qasm).toContain(`rx(${Math.PI / 2}) q[0];`);
    expect(qasm).toContain("u1(0.5) q[1];");
    expect(qasm).toContain("ccx q[0],q[1],q[2];");
    expect(qasm).toContain("swap q[0],q[2];");
    expect(qasm).toContain("cz q[0],q[1];");
  });

  it("rejects a zero-qubit circuit and a mismatched initial state", () => {
    expect(() => new Circuit(0)).toThrow();
    expect(() => new Circuit(2).run(StateVector.fromBits([0]))).toThrow();
  });
});
