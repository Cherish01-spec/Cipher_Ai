import { physics } from "./physics";
// The canvas and field share a CSS-pixel coordinate system, including during sidebar transitions.
const { min, max, random, sqrt, abs, sin, cos, PI } = Math;
export function geometry(box, field) {
  if (!field || !box.width || !box.height) return null;
  const rect = field.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  return {
    x: rect.left - box.left,
    y: rect.top - box.top,
    w: rect.width,
    h: rect.height,
    r: min(
      rect.height / 2,
      rect.width / 2,
      parseFloat(getComputedStyle(field).borderTopLeftRadius) || 1,
    ),
  };
}
export function curvature(x, w, r) {
  const d = max(0, r - min(x, w - x));
  return r - sqrt(max(0, r * r - d * d));
}
export function protectMessages(g, w, h) {
  // Attenuate scenery behind conversation text before painting the interactive rim.
  g.save();
  const shade = g.createLinearGradient(0, 0, w, 0);
  const edge = max(0.09, 0.5 - 380 / w);
  shade.addColorStop(0, "#000");
  shade.addColorStop(edge, "#0003");
  shade.addColorStop(1 - edge, "#0003");
  shade.addColorStop(1, "#000");
  g.globalCompositeOperation = "destination-in";
  g.fillStyle = shade;
  g.fillRect(0, 0, w, h);
  g.restore();
}
function bead(g, x, y, r, alpha) {
  g.globalAlpha = alpha;
  g.fillStyle = "#7190a577";
  g.beginPath();
  g.ellipse(x, y, r, r * 0.74, 0, 0, 2 * PI);
  g.fill();
  g.beginPath();
  g.arc(x - r * 0.22, y - r * 0.25, max(0.43, r * 0.23), 0, 2 * PI);
  g.fillStyle = "#e2f4ff";
  g.fill();
  g.beginPath();
  g.ellipse(x, y, r, r * 0.7, 0, 0.24, 2.6);
  g.strokeStyle = "#bde4ff99";
  g.lineWidth = 0.65;
  g.stroke();
}
export function surface() {
  const beads = [],
    spray = [],
    residue = [];
  function eject(x, y, vx, vy, r) {
    if (spray.length < 90) spray.push({ x, y, vx, vy, r, age: 0 });
  }
  function impact(rim, x, drop, kind) {
    const { w, r } = rim;
    if (kind !== "rain") {
      const pigment = kind === "powder";
      if (residue.length < (pigment ? 48 : kind === "leaf" ? 5 : 2)) {
        residue.push({
          ...drop,
          petal: kind === "petal",
          u: x / w,
          life: 4 + random() * 9,
          large: true,
        });
      }
      return;
    }
    const y = curvature(x, w, r);
    const power = drop.depth;
    for (let i = 0; i < 1 + power * 3; i++)
      eject(
        x,
        y,
        (random() - 0.5) * 105,
        -35 - random() * 94 * power,
        0.5 + random() * 0.8,
      );
    const near = beads.find((b) => abs(b.u * w - x) < b.r + 2);
    if (near) near.r = min(4.4, sqrt(near.r ** 2 + power * 3));
    else if (beads.length < Math.ceil(w / 10))
      beads.push({ u: x / w, r: 0.65 + power * 1.32, v: 0 });
  }
  function draw(g, rim, dt, t, mark, bolt) {
    const { w, r } = rim;
    g.save();
    g.translate(rim.x, rim.y);
    // Neighbours touch as drops roll downhill. Combine area and momentum.
    beads.sort((a, b) => a.u - b.u);
    for (let i = beads.length - 1; i > 0; i--) {
      const left = beads[i - 1],
        right = beads[i];
      if ((right.u - left.u) * w > left.r + right.r) continue;
      const area = left.r ** 2 + right.r ** 2;
      const weight = right.r ** 2 / area;
      left.u += (right.u - left.u) * weight;
      left.v += (right.v - left.v) * weight;
      left.r = min(4.4, sqrt(area));
      beads.splice(i, 1);
    }
    for (let i = beads.length - 1; i >= 0; i--) {
      const b = beads[i],
        x = b.u * w,
        edge = min(x, w - x),
        side = x < w / 2 ? -1 : 1;
      const slope = max(0, 1 - edge / r);
      b.r -= dt * (0.15 + 0.11 * cos(23 * b.u));
      // Adhesion gives way as merged drops become heavier or approach a corner.
      b.v +=
        (side * (max(0, b.r - 1.8) * 35 + 230 * slope) +
          sin(t * 1.5 + x * 0.07) * 3 -
          b.v * 3.5) *
        dt;
      b.u += (b.v * dt) / w;
      if (edge < 0.6 || b.r < 0.32) {
        if (edge < 0.6) eject(side < 0 ? -3 : w + 3, r, side * 9, 38, b.r);
        beads.splice(i, 1);
        continue;
      }
      const y = curvature(x, w, r) - b.r * 0.52;
      if (edge > r + 5) {
        g.globalAlpha = 0.17 + 0.07 * sin(x + t);
        g.fillStyle = "#b6d8ed";
        g.fillRect(x - 2 * b.r, -1, 4 * b.r, 1);
      }
      bead(g, x, y, b.r, min(0.95, b.r * 0.62));
      if (bolt?.flash) {
        g.globalAlpha = min(1, bolt.flash * (1 - abs(b.u - bolt.x)));
        g.fillStyle = "#ecf7ff";
        g.fillRect(x - b.r * 0.6, y - b.r * 0.55, b.r * 1.2, 0.95);
      }
    }
    for (let i = spray.length - 1; i >= 0; i--) {
      const d = spray[i];
      d.age += dt;
      d.vy += physics.rain.gravity * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (
        d.age > physics.rain.sprayLife ||
        (d.x >= 0 && d.x <= w && d.y >= curvature(d.x, w, r) && d.vy > 0)
      ) {
        spray.splice(i, 1);
        continue;
      }
      bead(g, d.x, d.y, d.r, 0.85 * (1 - d.age / physics.rain.sprayLife));
    }
    for (let i = residue.length - 1; i >= 0; i--) {
      const p = residue[i];
      p.life -= dt;
      if (p.life < 2 || p.petal) p.u += (dt * (p.u < 0.5 ? -1 : 1) * 25) / w;
      if (p.life <= 0 || p.u < 0 || p.u > 1) {
        residue.splice(i, 1);
        continue;
      }
      mark(p, p.u * w, curvature(p.u * w, w, r), min(1, p.life));
    }
    g.restore();
  }
  return { impact, draw };
}
