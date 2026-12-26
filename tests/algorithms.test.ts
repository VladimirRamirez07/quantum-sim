import { describe, expect, it } from "vitest";
import { deutschJozsa, grover, groverOptimalIterations, qft } from "../src/algorithms";
import { bitString } from "../src/measure";

describe("QFT", () => {
  it("maps |0...0> to a uniform superposition", () => {
    const n = 3;
    const probs = qft(n).run().probabilities();
    for (const p of probs) {
      expect(p).toBeCloseTo(1 / 2 ** n);
    }
  });

  it("gives every basis input a flat magnitude spectrum", () => {
    // QFT|x> has uniform magnitudes regardless of x.
    const probs = qft(3).run().probabilities();
    expect(probs.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
    expect(Math.max(...probs) - Math.min(...probs)).toBeLessThan(1e-9);
  });
});

describe("Grover", () => {
  it("amplifies the marked state to high probability", () => {
    const n = 3;
    const target = 5;
    const probs = grover(n, target).run().probabilities();
    expect(probs[target]).toBeGreaterThan(0.9);
    // The target should be by far the most likely outcome.
    const best = probs.indexOf(Math.max(...probs));
    expect(best).toBe(target);
  });

  it("works for a different target", () => {
    const probs = grover(4, 10).run().probabilities();
    expect(probs[10]).toBeGreaterThan(0.9);
  });

  it("suggests a sensible iteration count", () => {
    expect(groverOptimalIterations(2)).toBe(1);
    expect(groverOptimalIterations(3)).toBe(2);
    expect(groverOptimalIterations(4)).toBe(3);
  });

  it("rejects bad parameters", () => {
    expect(() => grover(1, 0)).toThrow();
    expect(() => grover(2, 4)).toThrow();
  });
});

describe("Deutsch-Jozsa", () => {
  function inputAllZeroProbability(n: number, kind: "constant" | "balanced"): number {
    const state = deutschJozsa(n, kind).run();
    const probs = state.probabilities();
    // Sum probability over states whose n input qubits (0..n-1) are all zero.
    let total = 0;
    probs.forEach((p, i) => {
      const bits = bitString(i, n + 1);
      if (bits.slice(0, n) === "0".repeat(n)) {
        total += p;
      }
    });
    return total;
  }

  it("leaves inputs at all-zero for a constant function", () => {
    expect(inputAllZeroProbability(2, "constant")).toBeCloseTo(1);
    expect(inputAllZeroProbability(3, "constant")).toBeCloseTo(1);
  });

  it("drives inputs away from all-zero for a balanced function", () => {
    expect(inputAllZeroProbability(2, "balanced")).toBeCloseTo(0);
    expect(inputAllZeroProbability(3, "balanced")).toBeCloseTo(0);
  });
});
