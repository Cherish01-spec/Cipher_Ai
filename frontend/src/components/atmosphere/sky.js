import { physics, seeded, sunAt } from "./physics";
import { banks } from "./air";
const { min, max, abs, exp, sin, cos, PI } = Math;
const config = physics.sky;
const clamp = (x) => max(0, min(1, x));
const cache = new WeakMap();
const waves = [680, 550, 440].map((n) => (550 / n) ** 4);
// Low resolution single-scattering study. Optical mass increases near the
// horizon. A forward aerosol lobe and spectrally attenuated direct light
// complement the molecular phase term. Values are display-referred.
function atmosphere(canvas, x, y, elevation, evening, aspect) {
  const w = canvas.width,
    h = canvas.height,
    ctx = canvas.getContext("2d");
  const frame = ctx.createImageData(w, h);
  const day = clamp((elevation + 6) / 9),
    warm = exp(-max(0, elevation) / 10);
  const sunMass = 1 / (0.055 + max(0, sin((elevation * PI) / 180)));
  const direct = waves.map((k) => exp(-config.opticalDepth * k * sunMass));
  const g = config.haze;
  for (let j = 0; j < h; j++) {
    const v = j / h,
      mass = 1 / (0.085 + 1 - v);
    const extinction = waves.map(
      (k) => 1 - exp(-config.opticalDepth * mass * k),
    );
    const band = exp(-abs(1 - v) * (evening ? 3.4 : 4.8));
    for (let i = 0; i < w; i++) {
      const dx = (i / w - x) * aspect,
        dy = v - y;
      const mu = cos(min(PI / 2, Math.hypot(dx, dy) * 0.62));
      const phase = (1 - g * g) / (1 + g * g - 2 * g * mu) ** 1.5;
      const haze = exp(-abs(dx) * 0.96);
      const idx = (j * w + i) * 4;
      for (let k = 0; k < 3; k++) {
        const ray = extinction[k] * (0.67 + 0.33 * mu * mu) * [94, 158, 216][k];
        const mie = direct[k] * phase * 6;
        const twilight =
          (evening ? [252, 93, 45] : [255, 157, 68])[k] *
          band *
          warm *
          (0.67 + 1.25 * haze);
        const upper = (evening ? [60, 8, 32] : [20, 14, 12])[k] * warm * v;
        frame.data[idx + k] =
          [3, 6, 15][k] +
          day *
            (ray * (1 - 0.66 * warm) +
              mie +
              upper +
              twilight +
              band * 55 * (1 - warm));
      }
      frame.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(frame, 0, 0);
}
// A fixed camera looks south, compressing azimuth to keep the disc on screen.
// Preview solar travel is accelerated and never uses or changes the device clock.
function projection(id, reading, t) {
  if (reading?.cell) return sunAt(Date.now(), reading.cell);
  const f = clamp(t / 60);
  if (id === "sunrise") return { altitude: 2 + 12 * f, azimuth: 92 + 15 * f };
  if (id === "sunset") return { altitude: 6 - 11 * f, azimuth: 255 + 12 * f };
  return { altitude: id === "night" ? -24 : 41, azimuth: 126 };
}
function ridge(w, h, layer, seed, sunX) {
  const rand = seeded(seed),
    points = new Float32Array(1025);
  for (let span = 1024; span >= 2; span /= 2)
    for (let i = 0; i < 1024; i += span) {
      points[i + span / 2] =
        (points[i] + points[i + span]) / 2 +
        (rand() - 0.5) * (span / 1024) ** 0.72;
    }
  const path = new Path2D();
  path.moveTo(0, h * 1.6);
  for (let i = 0; i <= 1024; i++) {
    const u = i / 1024,
      valley = clamp((abs(u - sunX) - 0.066) * 4);
    path.lineTo(
      u * w,
      h *
        (1.015 +
          0.067 * layer -
          (0.15 + points[i] * 0.56) * valley +
          points[i] * 0.06),
    );
  }
  path.lineTo(w, h * 1.6);
  path.closePath();
  return path;
}
export function sky(g, w, h, t, id, p, light) {
  const reading = p.daylight.current.reading;
  const { altitude, azimuth } = projection(id, reading, t);
  const night = id === "night",
    evening = id === "sunset";
  const H = h * config.horizon,
    aspect = w / H;
  const x = clamp(0.5 - 0.32 * sin((azimuth * PI) / 180));
  const r = min(w * 1.32, H * 3) * config.sunRadius;
  const y = 1 - 0.85 * Math.sign(altitude) * (abs(altitude) / 90) ** 0.68;
  const cx = x * w,
    cy = y * H;
  let c = cache.get(g);
  const key = [w, h, id].join("/");
  if (c?.key !== key) {
    const tile = document.createElement("canvas");
    tile.width = 320;
    tile.height = 86;
    c = {
      key,
      tile,
      paths: Array.from({ length: 4 }, (_, i) =>
        ridge(w, H, i, (evening ? 171 : 57) + i * 137, evening ? 0.81 : 0.19),
      ),
    };
    cache.set(g, c);
  }
  const stamp = Math.round(altitude * 16) + ":" + Math.round(azimuth * 8);
  if (c.stamp !== stamp) {
    atmosphere(c.tile, x, y, altitude, evening, aspect);
    c.stamp = stamp;
  }
  g.save();
  g.drawImage(c.tile, 0, 0, w, H + 2);
  const daylight = clamp((altitude + 6) / 9);
  if (night) {
    light(g, "#849dcd", w * 0.75, H * 0.5, H * 0.8, H * 0.8, 0.23);
    g.globalAlpha = 1;
    g.fillStyle = "#e7e9df";
    g.beginPath();
    g.arc(0.75 * w, 0.5 * H, r * 1.15, 0, 2 * PI);
    g.fill();
    g.fillStyle = "#142038";
    g.beginPath();
    g.arc(0.75 * w + r * 0.51, 0.5 * H - r * 0.37, r * 1.08, 0, 2 * PI);
    g.fill();
  } else {
    const radius = r * (evening ? 1.48 : 1.14);
    if (cy < H + radius) {
      light(g, evening ? "#ff863e" : "#fff0ba", cx, cy, r * 7, r * 6, 0.69);
      light(
        g,
        evening ? "#ffb15e" : "#fffad4",
        cx,
        cy,
        radius * 2,
        radius * 2,
        0.48,
      );
      g.globalAlpha = 1;
      g.fillStyle = evening ? "#fff1b8" : "#fffdf0";
      g.beginPath();
      g.arc(cx, cy, radius, 0, PI * 2);
      g.fill();
    }
    banks(
      g,
      w,
      H,
      t,
      evening ? "dusk" : id === "sunrise" ? "dawn" : "wisps",
      daylight,
    );
  }
  const colors = evening
    ? ["#994544", "#562938", "#271c2a", "#090910"]
    : ["#4a637e", "#34455f", "#19263a", "#080d18"];
  g.fillStyle = evening ? "#d5734f" : "#8a9fb3";
  g.globalAlpha = daylight;
  g.fillRect(0, H, w, H * 0.46);
  g.globalAlpha = 1;
  for (let i = 0; i < 4; i++) {
    const color = night
      ? ["#172335", "#101827", "#090f18", "#040609"][i]
      : colors[i];
    const distance = g.createLinearGradient(
      0,
      H * (0.64 + i * 0.085),
      0,
      H * (1.1 + i * 0.085),
    );
    distance.addColorStop(0, color);
    distance.addColorStop(1, night ? color : color + "94");
    g.fillStyle = distance;
    g.fill(c.paths[i]);
  }
  const shade = g.createLinearGradient(0, 0, 0, H * 1.4);
  shade.addColorStop(0, "#0009");
  shade.addColorStop(0.55, "#0001");
  shade.addColorStop(0.71, "#0000");
  shade.addColorStop(1, "#000");
  g.fillStyle = shade;
  g.fillRect(0, 0, w, H * 1.61);
  g.restore();
}
