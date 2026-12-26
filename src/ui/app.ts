/**
 * Interactive circuit builder and live state visualization.
 *
 * The UI keeps a simple ordered list of operations (one gate per column), rebuilds
 * a Circuit from it on every change, runs it, and renders the resulting state as a
 * probability chart and an amplitude table. The circuit itself is drawn as an SVG
 * diagram with qubit wires, gate boxes and control/target markers.
 */
import { BlochVector, blochLength, blochVector, vonNeumannEntropy } from "../bloch";
import { Circuit } from "../circuit";
import { Gate } from "../gates";
import { bitString } from "../measure";
import { StateVector } from "../state";

type SingleId = "H" | "X" | "Y" | "Z" | "S" | "T";
type TwoId = "CNOT" | "CZ" | "SWAP";

type UiOp =
  | { kind: "single"; gate: SingleId; q: number }
  | { kind: "two"; gate: TwoId; a: number; b: number };

const SINGLE_GATES: SingleId[] = ["H", "X", "Y", "Z", "S", "T"];
const TWO_GATES: TwoId[] = ["CNOT", "CZ", "SWAP"];
const SINGLE_GATE_OBJECT: Record<SingleId, Gate> = {
  H: Gate.H,
  X: Gate.X,
  Y: Gate.Y,
  Z: Gate.Z,
  S: Gate.S,
  T: Gate.T,
};

const SVGNS = "http://www.w3.org/2000/svg";
const LABELW = 46;
const PADX = 18;
const COLW = 52;
const ROWH = 52;
const TOPH = 26;

interface UiState {
  numQubits: number;
  ops: UiOp[];
  armed: SingleId | TwoId | null;
  pendingControl: number | null; // first qubit chosen for a two-qubit gate
}

function svgEl(tag: string, attrs: Record<string, string | number>): SVGElement {
  const el = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

function isTwo(id: SingleId | TwoId): id is TwoId {
  return id === "CNOT" || id === "CZ" || id === "SWAP";
}

export function mountApp(root: HTMLElement): void {
  const state: UiState = { numQubits: 2, ops: [], armed: "H", pendingControl: null };

  function buildCircuit(): Circuit {
    const circuit = new Circuit(state.numQubits);
    for (const op of state.ops) {
      if (op.kind === "single") {
        circuit.gate(SINGLE_GATE_OBJECT[op.gate], op.q);
      } else if (op.gate === "CNOT") {
        circuit.cnot(op.a, op.b);
      } else if (op.gate === "CZ") {
        circuit.cz(op.a, op.b);
      } else {
        circuit.swap(op.a, op.b);
      }
    }
    return circuit;
  }

  function setQubits(n: number): void {
    const next = Math.max(1, Math.min(4, n));
    if (next === state.numQubits) {
      return;
    }
    state.numQubits = next;
    state.ops = [];
    state.pendingControl = null;
    render();
  }

  function loadPreset(name: "bell" | "ghz"): void {
    if (name === "bell") {
      state.numQubits = 2;
      state.ops = [
        { kind: "single", gate: "H", q: 0 },
        { kind: "two", gate: "CNOT", a: 0, b: 1 },
      ];
    } else {
      state.numQubits = 3;
      state.ops = [
        { kind: "single", gate: "H", q: 0 },
        { kind: "two", gate: "CNOT", a: 0, b: 1 },
        { kind: "two", gate: "CNOT", a: 1, b: 2 },
      ];
    }
    state.pendingControl = null;
    render();
  }

  function pickQubit(q: number): void {
    if (!state.armed) {
      return;
    }
    if (!isTwo(state.armed)) {
      state.ops.push({ kind: "single", gate: state.armed, q });
      render();
      return;
    }
    if (state.pendingControl === null) {
      state.pendingControl = q;
      render();
      return;
    }
    if (state.pendingControl === q) {
      return; // the two qubits must differ
    }
    state.ops.push({ kind: "two", gate: state.armed, a: state.pendingControl, b: q });
    state.pendingControl = null;
    render();
  }

  function removeOp(index: number): void {
    state.ops.splice(index, 1);
    render();
  }

  // --- rendering ---

  function hintText(): string {
    if (!state.armed) {
      return "Select a gate, then click a qubit to place it.";
    }
    if (!isTwo(state.armed)) {
      return `<b>${state.armed}</b> armed. Click a qubit to place it.`;
    }
    if (state.pendingControl === null) {
      return `<b>${state.armed}</b> armed. Click the ${
        state.armed === "SWAP" ? "first" : "control"
      } qubit.`;
    }
    return `Click the ${state.armed === "SWAP" ? "second" : "target"} qubit (control q${
      state.pendingControl
    }).`;
  }

  function renderQubitChips(): string {
    const chips = [];
    for (let q = 0; q < state.numQubits; q += 1) {
      const pending = state.pendingControl === q ? " active" : "";
      chips.push(`<button class="gate-btn${pending}" data-qubit="${q}">q${q}</button>`);
    }
    return chips.join("");
  }

  function wireY(q: number): number {
    return TOPH + ROWH / 2 + q * ROWH;
  }
  function colX(i: number): number {
    return LABELW + PADX + i * COLW + COLW / 2;
  }

  function renderCircuit(container: HTMLElement): void {
    const ncols = Math.max(state.ops.length, 1);
    const width = LABELW + PADX + ncols * COLW + PADX;
    const height = TOPH + state.numQubits * ROWH + 12;
    const svg = svgEl("svg", {
      class: "circuit-svg",
      width,
      height,
      viewBox: `0 0 ${width} ${height}`,
    });

    for (let q = 0; q < state.numQubits; q += 1) {
      const y = wireY(q);
      svg.appendChild(svgEl("line", { class: "wire", x1: LABELW, y1: y, x2: width - PADX, y2: y }));
      const label = svgEl("text", { class: "qlabel", x: 10, y: y + 4 });
      label.textContent = `q${q}`;
      svg.appendChild(label);
    }

    state.ops.forEach((op, i) => {
      const x = colX(i);
      const group = svgEl("g", { class: "col" });

      // click-to-remove zone across the whole column
      const remove = svgEl("rect", {
        class: "col-remove",
        x: x - COLW / 2,
        y: 0,
        width: COLW,
        height,
      });
      remove.addEventListener("click", () => removeOp(i));
      group.appendChild(remove);
      const xx = 7;
      const cx = x;
      const cy = 12;
      group.appendChild(
        svgEl("line", { class: "col-remove-x", x1: cx - xx, y1: cy - xx, x2: cx + xx, y2: cy + xx }),
      );
      group.appendChild(
        svgEl("line", { class: "col-remove-x", x1: cx - xx, y1: cy + xx, x2: cx + xx, y2: cy - xx }),
      );

      if (op.kind === "single") {
        const y = wireY(op.q);
        group.appendChild(
          svgEl("rect", { class: "gate-box", x: x - 18, y: y - 18, width: 36, height: 36, rx: 7 }),
        );
        const text = svgEl("text", { class: "gate-text", x, y });
        text.textContent = op.gate;
        group.appendChild(text);
      } else {
        const ya = wireY(op.a);
        const yb = wireY(op.b);
        group.appendChild(svgEl("line", { class: "link", x1: x, y1: ya, x2: x, y2: yb }));
        if (op.gate === "CNOT") {
          group.appendChild(svgEl("circle", { class: "dot", cx: x, cy: ya, r: 5 }));
          group.appendChild(svgEl("circle", { class: "open", cx: x, cy: yb, r: 11 }));
          group.appendChild(svgEl("line", { class: "mark", x1: x - 8, y1: yb, x2: x + 8, y2: yb }));
          group.appendChild(svgEl("line", { class: "mark", x1: x, y1: yb - 8, x2: x, y2: yb + 8 }));
        } else if (op.gate === "CZ") {
          group.appendChild(svgEl("circle", { class: "dot", cx: x, cy: ya, r: 5 }));
          group.appendChild(svgEl("circle", { class: "dot", cx: x, cy: yb, r: 5 }));
        } else {
          for (const y of [ya, yb]) {
            group.appendChild(svgEl("line", { class: "mark", x1: x - 7, y1: y - 7, x2: x + 7, y2: y + 7 }));
            group.appendChild(svgEl("line", { class: "mark", x1: x - 7, y1: y + 7, x2: x + 7, y2: y - 7 }));
          }
        }
      }
      svg.appendChild(group);
    });

    container.innerHTML = "";
    container.appendChild(svg);
  }

  // Parallel projection of a Bloch (x, y, z) point onto the 2D card.
  function projectBloch(v: BlochVector, cx: number, cy: number, r: number): [number, number] {
    const px = v.x - 0.5 * v.y;
    const py = v.z - 0.35 * v.y;
    return [cx + r * px, cy - r * py];
  }

  function blochSphere(qubit: number, result: StateVector): SVGElement {
    const size = 128;
    const cx = size / 2;
    const cy = size / 2;
    const r = 46;
    const svg = svgEl("svg", { class: "bloch-svg", width: size, height: size, viewBox: `0 0 ${size} ${size}` });

    svg.appendChild(svgEl("circle", { class: "bloch-outline", cx, cy, r }));
    svg.appendChild(svgEl("ellipse", { class: "bloch-equator", cx, cy, rx: r, ry: r * 0.35 }));

    // Axes
    const [xl, yl] = projectBloch({ x: 1, y: 0, z: 0 }, cx, cy, r);
    const [xr, yr] = projectBloch({ x: -1, y: 0, z: 0 }, cx, cy, r);
    svg.appendChild(svgEl("line", { class: "bloch-axis", x1: xr, y1: yr, x2: xl, y2: yl }));
    const [yax, yay] = projectBloch({ x: 0, y: 1, z: 0 }, cx, cy, r);
    const [ybx, yby] = projectBloch({ x: 0, y: -1, z: 0 }, cx, cy, r);
    svg.appendChild(svgEl("line", { class: "bloch-axis", x1: yax, y1: yay, x2: ybx, y2: yby }));
    svg.appendChild(svgEl("line", { class: "bloch-axis", x1: cx, y1: cy - r, x2: cx, y2: cy + r }));

    const top = svgEl("text", { class: "bloch-pole", x: cx + 4, y: cy - r - 2 });
    top.textContent = "|0\u27e9";
    svg.appendChild(top);
    const bottom = svgEl("text", { class: "bloch-pole", x: cx + 4, y: cy + r + 11 });
    bottom.textContent = "|1\u27e9";
    svg.appendChild(bottom);

    // Bloch vector
    const v = blochVector(result, qubit);
    const [vx, vy] = projectBloch(v, cx, cy, r);
    svg.appendChild(svgEl("line", { class: "bloch-vec", x1: cx, y1: cy, x2: vx, y2: vy }));
    svg.appendChild(svgEl("circle", { class: "bloch-tip", cx: vx, cy: vy, r: 4 }));
    return svg;
  }

  function renderBloch(container: HTMLElement, result: StateVector): void {
    container.innerHTML = "";
    for (let q = 0; q < state.numQubits; q += 1) {
      const entropy = vonNeumannEntropy(result, q);
      const purity = blochLength(blochVector(result, q));
      const card = document.createElement("div");
      card.className = "bloch-card";
      card.appendChild(blochSphere(q, result));
      const label = document.createElement("div");
      label.className = "bloch-meta";
      const entangled = entropy > 0.01;
      label.innerHTML = `<span class="bloch-q">q${q}</span><span class="bloch-s${
        entangled ? " on" : ""
      }">S = ${entropy.toFixed(2)} bits</span><span class="bloch-sub">${
        entangled ? "entangled" : purity > 0.999 ? "pure" : "mixed"
      }</span>`;
      card.appendChild(label);
      container.appendChild(card);
    }
  }

  function phaseColor(phase: number): string {
    const hue = ((phase / Math.PI) * 180 + 360) % 360;
    return `hsl(${hue.toFixed(0)}, 70%, 62%)`;
  }

  function formatComponent(value: number): string {
    const v = Object.is(value, -0) ? 0 : value;
    return v.toFixed(3);
  }

  function renderResults(state_: StateVector): { probs: string; amps: string } {
    const n = state_.numQubits;
    const probs = state_.probabilities();
    const probRows = probs
      .map((p, i) => {
        const pct = (p * 100).toFixed(1);
        return `<div class="prob-row"><span class="ket">|${bitString(i, n)}&rang;</span><span class="track"><span class="fill" style="width:${(p * 100).toFixed(2)}%"></span></span><span class="pct">${pct}%</span></div>`;
      })
      .join("");

    const ampRows = probs
      .map((p, i) => ({ i, p, a: state_.amplitude(i) }))
      .filter((r) => r.p > 1e-9)
      .map((r) => {
        const re = formatComponent(r.a.re);
        const im = formatComponent(r.a.im);
        const sign = r.a.im < 0 ? "-" : "+";
        const dot = `<span class="phase-dot" style="background:${phaseColor(r.a.phase())}"></span>`;
        return `<tr><td class="ket">|${bitString(r.i, n)}&rang;</td><td>${re} ${sign} ${Math.abs(
          Number(im),
        ).toFixed(3)}i</td><td>${(r.p * 100).toFixed(1)}%</td><td>${dot}</td></tr>`;
      })
      .join("");

    return {
      probs: probRows,
      amps: `<table class="amps"><thead><tr><th>State</th><th>Amplitude</th><th>Prob</th><th>Phase</th></tr></thead><tbody>${ampRows}</tbody></table>`,
    };
  }

  function render(): void {
    const result = buildCircuit().run();
    const { probs, amps } = renderResults(result);

    root.innerHTML = `
      <header class="app-header">
        <div>
          <h1><span>quantum</span>-sim</h1>
          <p>Build a circuit and watch the state evolve. Simulated from scratch.</p>
        </div>
        <span class="tag">${state.numQubits} qubits &middot; depth ${buildCircuit().depth}</span>
      </header>

      <div class="toolbar">
        <div class="group">
          <span class="label">Qubits</span>
          <span class="stepper">
            <button data-step="-1">&minus;</button>
            <span class="value">${state.numQubits}</span>
            <button data-step="1">+</button>
          </span>
        </div>
        <div class="group">
          <span class="label">Qubit</span>
          ${renderQubitChips()}
        </div>
        <div class="spacer"></div>
        <button class="btn ghost" data-preset="bell">Bell</button>
        <button class="btn ghost" data-preset="ghz">GHZ</button>
        <button class="btn danger" data-action="clear">Clear</button>
      </div>

      <div class="layout">
        <aside class="panel palette">
          <h2>Gates</h2>
          <div class="gate-grid">
            ${SINGLE_GATES.map(
              (g) => `<button class="gate-btn${state.armed === g ? " active" : ""}" data-gate="${g}">${g}</button>`,
            ).join("")}
          </div>
          <div class="divider"></div>
          <div class="gate-grid">
            ${TWO_GATES.map(
              (g) => `<button class="gate-btn wide${state.armed === g ? " active" : ""}" data-gate="${g}">${g}</button>`,
            ).join("")}
          </div>
          <p class="hint">${hintText()}</p>
        </aside>

        <section class="stage">
          <div class="panel">
            <h2>Circuit</h2>
            ${state.ops.length === 0 ? '<p class="empty-note">Empty circuit. Place a gate to begin.</p>' : ""}
            <div class="circuit-wrap" id="circuit-wrap"></div>
          </div>
          <div class="results-grid">
            <div class="panel">
              <h2>Probabilities</h2>
              ${probs}
            </div>
            <div class="panel">
              <h2>Amplitudes</h2>
              ${amps}
            </div>
          </div>
          <div class="panel">
            <h2>Qubit states &middot; Bloch spheres</h2>
            <div class="bloch-row" id="bloch-row"></div>
          </div>
        </section>
      </div>
    `;

    const wrap = root.querySelector<HTMLElement>("#circuit-wrap");
    if (wrap) {
      renderCircuit(wrap);
    }
    const blochRow = root.querySelector<HTMLElement>("#bloch-row");
    if (blochRow) {
      renderBloch(blochRow, result);
    }

    root.querySelectorAll<HTMLElement>("[data-gate]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const g = btn.dataset.gate as SingleId | TwoId;
        // Clicking a gate always arms it (no toggle), so switching gates is
        // predictable and a gate can never be left half-selected.
        state.armed = g;
        state.pendingControl = null;
        render();
      });
    });
    root.querySelectorAll<HTMLElement>("[data-qubit]").forEach((btn) => {
      btn.addEventListener("click", () => pickQubit(Number(btn.dataset.qubit)));
    });
    root.querySelectorAll<HTMLElement>("[data-step]").forEach((btn) => {
      btn.addEventListener("click", () => setQubits(state.numQubits + Number(btn.dataset.step)));
    });
    root.querySelectorAll<HTMLElement>("[data-preset]").forEach((btn) => {
      btn.addEventListener("click", () => loadPreset(btn.dataset.preset as "bell" | "ghz"));
    });
    const clear = root.querySelector<HTMLElement>('[data-action="clear"]');
    if (clear) {
      clear.addEventListener("click", () => {
        state.ops = [];
        state.armed = "H";
        state.pendingControl = null;
        render();
      });
    }
  }

  render();
}
