/**
 * A quantum circuit: an ordered list of unitary operations over n qubits, built
 * with a small fluent API and run against a state vector. Circuits can also be
 * exported to OpenQASM 2.0 so they open in other quantum tools.
 *
 * Measurement is kept out of the circuit (it is probabilistic and handled by the
 * measure module); run() returns the final state, and sample() is a convenience
 * over it. Qubit indices are big-endian (qubit 0 is the most significant bit).
 */
import { Gate, applyGate } from "./gates";
import { Rng, sample } from "./measure";
import { applyControlledGate, swap } from "./multi-gates";
import { StateVector } from "./state";

export type Operation =
  | { kind: "gate"; gate: Gate; target: number }
  | { kind: "controlled"; gate: Gate; controls: number[]; target: number }
  | { kind: "swap"; a: number; b: number };

export interface QasmOptions {
  /** Append a measurement of every qubit into a classical register. */
  measureAll?: boolean;
}

export class Circuit {
  private readonly ops: Operation[] = [];

  constructor(readonly numQubits: number) {
    if (numQubits < 1) {
      throw new Error("A circuit needs at least one qubit.");
    }
  }

  get operations(): readonly Operation[] {
    return this.ops;
  }

  /** Total number of operations. */
  get size(): number {
    return this.ops.length;
  }

  // --- generic builders ---

  gate(gate: Gate, target: number): this {
    this.ops.push({ kind: "gate", gate, target });
    return this;
  }

  controlled(gate: Gate, controls: number[], target: number): this {
    this.ops.push({ kind: "controlled", gate, controls: [...controls], target });
    return this;
  }

  // --- single-qubit convenience ---

  x(t: number): this {
    return this.gate(Gate.X, t);
  }
  y(t: number): this {
    return this.gate(Gate.Y, t);
  }
  z(t: number): this {
    return this.gate(Gate.Z, t);
  }
  h(t: number): this {
    return this.gate(Gate.H, t);
  }
  s(t: number): this {
    return this.gate(Gate.S, t);
  }
  t(target: number): this {
    return this.gate(Gate.T, target);
  }
  phase(lambda: number, t: number): this {
    return this.gate(Gate.phase(lambda), t);
  }
  rx(theta: number, t: number): this {
    return this.gate(Gate.rx(theta), t);
  }
  ry(theta: number, t: number): this {
    return this.gate(Gate.ry(theta), t);
  }
  rz(theta: number, t: number): this {
    return this.gate(Gate.rz(theta), t);
  }

  // --- multi-qubit convenience ---

  cnot(control: number, target: number): this {
    return this.controlled(Gate.X, [control], target);
  }
  cz(control: number, target: number): this {
    return this.controlled(Gate.Z, [control], target);
  }
  toffoli(c1: number, c2: number, target: number): this {
    return this.controlled(Gate.X, [c1, c2], target);
  }
  swap(a: number, b: number): this {
    this.ops.push({ kind: "swap", a, b });
    return this;
  }

  /** Run the circuit, returning the final state (defaults to |0...0> input). */
  run(initial?: StateVector): StateVector {
    let state = initial ?? StateVector.zero(this.numQubits);
    if (state.numQubits !== this.numQubits) {
      throw new Error("Initial state qubit count does not match the circuit.");
    }
    for (const op of this.ops) {
      if (op.kind === "gate") {
        state = applyGate(state, op.gate, op.target);
      } else if (op.kind === "controlled") {
        state = applyControlledGate(state, op.gate, op.controls, op.target);
      } else {
        state = swap(state, op.a, op.b);
      }
    }
    return state;
  }

  /** Run the circuit and sample its output over `shots`. */
  sample(shots: number, rng?: Rng): Map<string, number> {
    return sample(this.run(), shots, rng);
  }

  /**
   * Circuit depth: the number of layers when gates on disjoint qubits run in
   * parallel. Each operation sits one layer after the latest layer among the
   * qubits it touches.
   */
  get depth(): number {
    const layerOf = new Array<number>(this.numQubits).fill(0);
    let depth = 0;
    for (const op of this.ops) {
      const qubits = operationQubits(op);
      const layer = 1 + Math.max(...qubits.map((q) => layerOf[q]));
      for (const q of qubits) {
        layerOf[q] = layer;
      }
      depth = Math.max(depth, layer);
    }
    return depth;
  }

  /** Export to OpenQASM 2.0. */
  toQasm(options: QasmOptions = {}): string {
    const lines = ['OPENQASM 2.0;', 'include "qelib1.inc";', `qreg q[${this.numQubits}];`];
    if (options.measureAll) {
      lines.push(`creg c[${this.numQubits}];`);
    }
    for (const op of this.ops) {
      lines.push(operationToQasm(op));
    }
    if (options.measureAll) {
      for (let q = 0; q < this.numQubits; q += 1) {
        lines.push(`measure q[${q}] -> c[${q}];`);
      }
    }
    return lines.join("\n") + "\n";
  }
}

function operationQubits(op: Operation): number[] {
  if (op.kind === "gate") {
    return [op.target];
  }
  if (op.kind === "controlled") {
    return [...op.controls, op.target];
  }
  return [op.a, op.b];
}

const SINGLE_QUBIT_QASM: Record<string, string> = {
  I: "id",
  X: "x",
  Y: "y",
  Z: "z",
  H: "h",
  S: "s",
  T: "t",
};

function formatAngle(value: number): string {
  return Number.isInteger(value) ? value.toFixed(1) : String(value);
}

function operationToQasm(op: Operation): string {
  if (op.kind === "swap") {
    return `swap q[${op.a}],q[${op.b}];`;
  }
  if (op.kind === "gate") {
    const { gate, target } = op;
    const named = SINGLE_QUBIT_QASM[gate.name];
    if (named) {
      return `${named} q[${target}];`;
    }
    if (gate.name === "P") {
      return `u1(${formatAngle(gate.params[0])}) q[${target}];`;
    }
    if (gate.name === "Rx" || gate.name === "Ry" || gate.name === "Rz") {
      return `${gate.name.toLowerCase()}(${formatAngle(gate.params[0])}) q[${target}];`;
    }
    throw new Error(`Gate ${gate.name} has no OpenQASM mapping.`);
  }
  // controlled
  const { gate, controls, target } = op;
  if (gate.name === "X" && controls.length === 1) {
    return `cx q[${controls[0]}],q[${target}];`;
  }
  if (gate.name === "X" && controls.length === 2) {
    return `ccx q[${controls[0]}],q[${controls[1]}],q[${target}];`;
  }
  if (gate.name === "Z" && controls.length === 1) {
    return `cz q[${controls[0]}],q[${target}];`;
  }
  throw new Error(`Controlled ${gate.name} with ${controls.length} control(s) has no QASM mapping.`);
}
