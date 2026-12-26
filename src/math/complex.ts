/**
 * Immutable complex number.
 *
 * Quantum state amplitudes are complex, so this is the foundation the rest of
 * the simulator is built on: state vectors are arrays of Complex, and gates are
 * matrices of Complex. Every operation returns a new instance rather than
 * mutating, which keeps state transitions easy to reason about and test.
 */
export class Complex {
  constructor(
    public readonly re: number,
    public readonly im: number = 0,
  ) {}

  static readonly ZERO = new Complex(0, 0);
  static readonly ONE = new Complex(1, 0);
  static readonly I = new Complex(0, 1);

  /** Real number as a complex value. */
  static real(re: number): Complex {
    return new Complex(re, 0);
  }

  /** Build from polar form: r * e^(i*theta). */
  static fromPolar(r: number, theta: number): Complex {
    return new Complex(r * Math.cos(theta), r * Math.sin(theta));
  }

  /** e^(i*theta), the unit-length phase factor used throughout gate math. */
  static expI(theta: number): Complex {
    return new Complex(Math.cos(theta), Math.sin(theta));
  }

  add(other: Complex): Complex {
    return new Complex(this.re + other.re, this.im + other.im);
  }

  sub(other: Complex): Complex {
    return new Complex(this.re - other.re, this.im - other.im);
  }

  mul(other: Complex): Complex {
    return new Complex(
      this.re * other.re - this.im * other.im,
      this.re * other.im + this.im * other.re,
    );
  }

  /** Multiply by a real scalar. */
  scale(scalar: number): Complex {
    return new Complex(this.re * scalar, this.im * scalar);
  }

  div(other: Complex): Complex {
    const denom = other.re * other.re + other.im * other.im;
    return new Complex(
      (this.re * other.re + this.im * other.im) / denom,
      (this.im * other.re - this.re * other.im) / denom,
    );
  }

  /** Complex conjugate: a + bi -> a - bi. */
  conjugate(): Complex {
    return new Complex(this.re, -this.im);
  }

  negate(): Complex {
    return new Complex(-this.re, -this.im);
  }

  /** Squared magnitude |z|^2 = re^2 + im^2 (a measurement probability weight). */
  absSq(): number {
    return this.re * this.re + this.im * this.im;
  }

  /** Magnitude |z|. */
  abs(): number {
    return Math.hypot(this.re, this.im);
  }

  /** Argument (phase angle) in radians, in (-pi, pi]. */
  phase(): number {
    return Math.atan2(this.im, this.re);
  }

  equals(other: Complex, epsilon = 1e-9): boolean {
    return Math.abs(this.re - other.re) <= epsilon && Math.abs(this.im - other.im) <= epsilon;
  }

  toString(): string {
    const sign = this.im >= 0 ? "+" : "-";
    return `${this.re}${sign}${Math.abs(this.im)}i`;
  }
}
