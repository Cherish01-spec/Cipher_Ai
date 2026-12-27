import { physics, seeded } from "./physics";
// Synthesize a density map once per material, then advect overlapping depth layers.
const { sin, cos, max, min, floor } = Math;
const tiles = new Map();
function density(color, powder = false) {
  if (tiles.has(color)) return tiles.get(color);
  const random = seeded(parseInt(color.slice(1), 16));
  const tile = document.createElement("canvas"),
    w = (tile.width = powder ? 224 : 512),
    h = (tile.height = 224);
  const g = tile.getContext("2d"),
    pixels = g.createImageData(w, h);
  const field = new Float32Array(w * h);
  const smooth = (x) => x * x * (3 - 2 * x);
  for (let n = 4; n <= 128; n *= 2) {
    const grid = Float32Array.from(
      { length: (n + 2) ** 2 },
      () => random() - 0.5,
    );
    for (let y = 0; y < h; y++) {
      const v = (y * n) / w,
        fy = smooth(v - floor(v));
      for (let x = 0; x < w; x++) {
        const u = (x * n) / w,
          fx = smooth(u - floor(u)),
          k = floor(v) * (n + 2) + floor(u);
        const top = grid[k] * (1 - fx) + grid[k + 1] * fx;
        const bottom = grid[k + n + 2] * (1 - fx) + grid[k + n + 3] * fx;
        field[y * w + x] += (top + (bottom - top) * fy) * (4 / n) ** 0.69;
      }
    }
  }
  const rgb = parseInt(color.slice(1), 16);
  for (let i = 0; i < w * h; i++) {
    const x = ((i % w) / w) * 2 - 1,
      y = (floor(i / w) / h) * 2 - 1;
    const mask = max(0, 1 - x * x - y * y);
    const d = field[i],
      opacity = min(1, max(0, 0.46 + d * 1.16));
    const shade = powder
      ? 1
      : 0.74 + 0.24 * sin(y * 3 + field[max(0, i - w * 7)] * 3);
    const p = pixels.data;
    p[i * 4] = (rgb >> 16) * shade;
    p[i * 4 + 1] = ((rgb >> 8) & 255) * shade;
    p[i * 4 + 2] = (rgb & 255) * shade;
    p[i * 4 + 3] = 255 * opacity * mask * (powder ? 0.45 + random() * 0.65 : 1);
  }
  g.putImageData(pixels, 0, 0);
  tiles.set(color, tile);
  return tile;
}
export function vapor(g, w, h, t, low, alpha, rim) {
  const image = density(low ? "#d1d8dc" : "#b3c7de");
  for (let i = 0; i < 5; i++) {
    const u = i / 4,
      height = min(h * (low ? 0.28 : 0.56), w * (low ? 0.46 : 0.8)),
      span = max(w * (low ? 1.16 : 0.86), height * 1.95);
    const x = u * w + sin(t * 0.053 + i * 6.8) * w * 0.19;
    const y = low
      ? (rim?.y ?? h * 0.62) +
        h * (0.09 * sin(t * 0.08 + i * 7) + 0.14 * (i % 2))
      : h * (0.055 + 0.088 * cos(t * 0.068 + i * 7.6));
    g.save();
    g.globalAlpha = alpha * (low ? 0.69 : 0.91) * min(1, (1.15 * w) / span);
    g.translate(x, y);
    g.scale(i % 2 ? -1 : 1, 1);
    g.drawImage(image, -span / 2, -height / 2, span, height);
    g.restore();
  }
}
export function pigment(g, w, h, t, palette) {
  g.save();
  g.globalCompositeOperation = "screen";
  for (let i = 0; i < 10; i++) {
    const age = (t * 0.1 + i * 0.382 + 0.12) % 1,
      dir = i % 2 ? 1 : -1;
    const r = min(w, h) * (0.16 + 0.69 * age);
    const x =
      (dir > 0 ? 0 : w) + dir * w * (0.26 * (1 - Math.exp(-age * 3)) - 0.06);
    const y = h * (0.34 + 0.44 * sin(17 * i) - 0.36 * age + 0.41 * age * age);
    g.save();
    g.translate(x, y);
    g.rotate(i + age * dir * 0.94);
    g.globalAlpha = 0.69 * sin(Math.PI * age) ** 2;
    g.drawImage(
      density(palette[i % palette.length], true),
      -r * 0.5,
      -r * 0.5,
      r,
      r,
    );
    g.restore();
  }
  g.restore();
}
// Cloud cross-sections share a noise field but differ in depth, phase and wind.
// Sample an offset column toward the light to approximate self-shadowing.
const layers = new Map();
function cloud(kind) {
  if (layers.has(kind)) return layers.get(kind);
  const storm = kind === "storm",
    fog = kind === "fog",
    warm = kind === "dawn" || kind === "dusk";
  const tile = document.createElement("canvas"),
    w = (tile.width = 384),
    h = (tile.height = 148);
  const c = tile.getContext("2d"),
    pixels = c.createImageData(w, h);
  const noise = density("#b3c7de"),
    raw = noise.getContext("2d").getImageData(0, 0, 512, 224).data;
  const depth = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = x / w,
        v = y / h;
      const n = raw[4 * (floor(u * 511) + 512 * floor(v * 223)) + 3] / 255;
      const billow =
        sin(u * 29 + sin(u * 17) * 2 + n * 3) * 0.054 +
        sin(u * 56 + n * 4) * 0.031;
      const d = 1 - ((u - 0.5) * 2) ** 2 - ((v - 0.5 + billow) * 2) ** 2;
      depth[x + y * w] = fog
        ? n * 0.72 +
          max(0, 1 - ((u - 0.5) * 2) ** 2 - ((v - 0.5) * 2) ** 2) * 0.27
        : max(0, d * 0.67 + n * 0.99 - 0.42);
    }
  const k = storm
    ? physics.air.storm
    : fog
      ? physics.air.fog
      : physics.air.cloud;
  for (let i = 0; i < depth.length; i++) {
    const d = depth[i],
      v = floor(i / w) / h;
    const shadow = depth[i + (warm ? 8 : -9) * w + 4] || 0;
    const sun = expShadow(shadow, d);
    const tone = fog ? 180 : storm ? 21 + sun * 98 : 48 + sun * 168;
    const color = warm
      ? [tone * 1.22, tone * 0.74, tone * 0.58]
      : [tone * 0.84, tone * 0.95, tone + 14];
    pixels.data.set(color, i * 4);
    pixels.data[i * 4 + 3] =
      255 * (1 - Math.exp(-k * d)) * min(1, v * 12, (1 - v) * 12);
  }
  c.putImageData(pixels, 0, 0);
  layers.set(kind, tile);
  return tile;
}
function expShadow(shadow, d) {
  return Math.exp(-2.9 * shadow) * (0.65 + 0.35 * Math.exp(-d));
}
export function banks(g, w, h, t, kind, strength = 1, rim) {
  const fog = kind === "fog",
    storm = kind === "storm",
    high = ["dusk", "dawn", "wisps"].includes(kind);
  const tile = cloud(kind);
  g.save();
  for (let i = 0; i < (high ? 8 : 12); i++) {
    const layer = i % 3,
      phase = i * 17.33;
    const u =
      (((i * 0.618 +
        t * physics.air.drift * (0.3 + 0.22 * layer) +
        0.028 * sin(t * 0.18 + phase)) %
        1) +
        1) %
      1;
    const width = max(w, h * 1.4) * (fog ? 1.12 : 0.48 + layer * 0.131);
    const height =
      min(width * 0.57, h * (high ? 0.2 : fog ? 0.17 : 0.34)) *
      (0.85 + 0.12 * cos(t * 0.14 + phase));
    const x = u * (w + width) - width;
    const y = fog
      ? (rim?.y ?? h * 0.6) +
        h * (0.074 * layer - 0.052 + 0.033 * sin(t * 0.143 + phase))
      : high
        ? h *
          ((kind === "dusk" ? 0.54 : 0.36) +
            0.16 * layer +
            0.08 * sin(phase + t * 0.08))
        : h * (0.05 + 0.081 * layer + 0.055 * cos(t * 0.13 + phase));
    g.globalAlpha =
      strength *
      (high
        ? kind === "wisps"
          ? 0.24
          : 0.61
        : fog
          ? w < 640
            ? 0.4
            : 0.57
          : storm
            ? 0.93
            : 0.85);
    g.drawImage(tile, x, y - height / 2, width, height);
  }
  g.restore();
}
