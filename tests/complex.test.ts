import { describe, expect, it } from "vitest";
import { Complex } from "../src/math/complex";

describe("Complex", () => {
  it("adds and subtracts", () => {
    const a = new Complex(1, 2);
    const b = new Complex(3, -1);
    expect(a.add(b).equals(new Complex(4, 1))).toBe(true);
    expect(a.sub(b).equals(new Complex(-2, 3))).toBe(true);
  });

  it("multiplies, including i * i = -1", () => {
    expect(Complex.I.mul(Complex.I).equals(new Complex(-1, 0))).toBe(true);
    const z = new Complex(1, 2).mul(new Complex(3, 4));
    expect(z.equals(new Complex(-5, 10))).toBe(true);
  });

  it("divides", () => {
    const z = new Complex(1, 2).div(new Complex(3, 4));
    expect(z.re).toBeCloseTo(0.44);
    expect(z.im).toBeCloseTo(0.08);
  });

  it("scales by a real factor", () => {
    expect(new Complex(2, -3).scale(2).equals(new Complex(4, -6))).toBe(true);
  });

  it("conjugates and negates", () => {
    expect(new Complex(2, 3).conjugate().equals(new Complex(2, -3))).toBe(true);
    expect(new Complex(2, 3).negate().equals(new Complex(-2, -3))).toBe(true);
  });

  it("computes magnitude and squared magnitude", () => {
    const z = new Complex(3, 4);
    expect(z.abs()).toBeCloseTo(5);
    expect(z.absSq()).toBeCloseTo(25);
  });

  it("computes phase", () => {
    expect(Complex.I.phase()).toBeCloseTo(Math.PI / 2);
    expect(new Complex(-1, 0).phase()).toBeCloseTo(Math.PI);
  });

  it("builds from polar form and e^(i*theta)", () => {
    expect(Complex.fromPolar(2, 0).equals(new Complex(2, 0))).toBe(true);
    expect(Complex.expI(Math.PI).equals(new Complex(-1, 0))).toBe(true);
    expect(Complex.expI(Math.PI / 2).equals(Complex.I)).toBe(true);
  });
});
