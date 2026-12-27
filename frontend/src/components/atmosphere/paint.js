import { physics, seeded } from "./physics";
import { thunderstorm, reflection } from "./storm";
import { geometry, curvature, surface, protectMessages } from "./surface";
import { pigment } from "./air";
import { diyas } from "./illustrations";
import { subjects } from "./subjects";
import { themes } from "./calendar";
// All geometry is in CSS pixels. Cache the soft falloff instead of blurring the frame.
const { sin, cos, PI, abs, min, max, random } = Math;
const tau = PI * 2;
const glows = new Map();
export function light(g, color, x, y, w, h, alpha) {
  if (!glows.has(color)) {
    const tile = document.createElement("canvas");
    tile.width = tile.height = 192;
    const pen = tile.getContext("2d"),
      grad = pen.createRadialGradient(96, 96, 0, 96, 96, 96);
    grad.addColorStop(0, color);
    grad.addColorStop(0.48, color + "68");
    grad.addColorStop(1, color + "00");
    pen.fillStyle = grad;
    pen.fillRect(0, 0, 192, 192);
    glows.set(color, tile);
  }
  g.globalAlpha = alpha;
  g.drawImage(glows.get(color), x - w, y - h, 2 * w, 2 * h);
}
function line(g, color, x, y, dx, dy, alpha, width = 1) {
  g.strokeStyle = color;
  g.globalAlpha = alpha;
  g.lineWidth = width;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x + dx, y + dy);
  g.stroke();
}
function burst(g, x, y, r, time, palette) {
  const n = Math.floor(time / 7),
    age = time % 7;
  if (age > 3.6) return;
  r *= 0.85 + 0.19 * cos(n * 17);
  const size = r * (1 - Math.exp(-age * 1.25));
  const cx = x + sin(n * 13) * r * 0.35;
  for (let i = 0; i < 72; i++) {
    const angle = i * 2.4 + n,
      length = size * (0.72 + 0.27 * cos(i * 7 + n));
    const dx = cos(angle) * length,
      dy = sin(angle) * length;
    const tail = 0.24 * Math.exp(-age * 0.53);
    light(
      g,
      palette[i % 2],
      cx + dx,
      y + dy + age * age * r * 0.045,
      2.5,
      2.5,
      0.81 * sin((PI * age) / 3.6),
    );
    line(
      g,
      palette[i % 2],
      cx + dx,
      y + dy + age * age * r * 0.045,
      -dx * tail,
      -dy * tail - age * r * 0.014,
      0.91 * sin((PI * age) / 3.6) * (1 - age / 5),
      1.2,
    );
  }
}
function ornament(g, x, y, r, count, color) {
  for (let i = 0; i < count; i++) {
    const angle = (i * tau) / count;
    line(g, color, x, y, cos(angle) * r, sin(angle) * r, 0.12);
  }
  g.globalAlpha = 0.17;
  g.strokeStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, tau);
  g.stroke();
}

export function landscape(g, w, h, t, id, scene, options) {
  const { palette, kind } = themes[id] || scene;
  const [a, b] = palette;
  const r = min(w, h),
    x = w * 0.84,
    y = h * 0.22;
  const pulse = 0.5 + 0.5 * sin(t * 0.37);
  g.save();
  if (
    options.lighting &&
    id !== "diwali" &&
    id !== "holi" &&
    ![
      "neutral",
      "independence",
      "republic",
      "aurora",
      "clear",
      "night",
      "fog",
      "cloudy",
      "rain",
      "heavy",
      "storm",
      "sunrise",
      "sunset",
    ].includes(id)
  ) {
    light(g, a, x, y, w * 0.46, h * 0.47, 0.065 + pulse * 0.036);
    light(
      g,
      palette.at(-1),
      0,
      h * 0.85,
      w * 0.35,
      h * 0.48,
      0.048 + pulse * 0.014,
    );
  }
  subjects(g, w, h, t, id, options, light);
  if (options.environment) {
    if (kind === "spark") {
      burst(g, x, y, r * 0.13, t * 0.86 + 1.05, palette);
      burst(g, w * 0.13, h * 0.29, r * 0.079, t * 0.71 + 4.4, palette);
    }
    if (id === "christmas") {
      for (let i = 0; i < 14; i++) {
        const px =
          i % 2 ? w * (0.97 - 0.064 * sin(i)) : w * (0.03 + 0.063 * cos(i));
        const py = h * (0.53 + 0.36 * sin(i * 17));
        const size = (3 + (i % 5)) * (1 + 0.1 * cos(t * 2 + i));
        light(g, a, px, py, size * 3, size * 3, 0.19);
        light(g, b, px, py, size, size, 0.62);
      }
    }
    if (id === "holi") pigment(g, w, h, t, palette);
    if (id === "diwali" && options.thumbnail)
      diyas(g, { x: w * 0.31, y: h * 0.83, w: w * 0.42, r: 5 }, t, light);
    if (id === "eid" || id === "halloween") {
      const size = r * 0.049;
      g.globalAlpha = id === "eid" ? 0.77 : 0.13;
      g.fillStyle = a;
      g.beginPath();
      g.arc(x, y, size, 0, tau);
      g.fill();
      if (id === "eid") {
        g.globalCompositeOperation = "destination-out";
        g.globalAlpha = 1;
        g.beginPath();
        g.arc(x + size * 0.36, y - size * 0.25, size * 0.93, 0, tau);
        g.fill();
        g.globalCompositeOperation = "source-over";
        ornament(g, w * 0.075, h * 0.76, r * 0.06, 8, a);
      }
    }
  }
  g.restore();
}

const leaf = new Path2D(
  "M0 11 Q-2 6 -9 4 L-6 2 -11 -3 -5 -3 -6 -8 -2 -6 0 -13 3 -5 7 -8 6 -2 11 -3 7 2 9 4 Q3 5 0 11",
);
const petal = new Path2D("M-8 -4 C-4 -10 8 -8 9 -2 Q8 4 0 8 Q-8 5 -8 -4");
function botanical(g, kind, x, y, color, scale, angle, tilt, alpha) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.scale(scale * tilt, scale);
  g.globalAlpha = alpha;
  g.fillStyle = color;
  g.fill(kind === "leaf" ? leaf : petal);
  if (kind === "leaf") line(g, "#fff5dc", 0, 9, 0, -13, alpha * 0.52, 0.75);
  else {
    g.fillStyle = "#560e2877";
    g.fill(fold);
    g.strokeStyle = "#fff0c488";
    g.lineWidth = 0.9;
    g.stroke(lip);
  }
  g.restore();
}
const fold = new Path2D("M-8 -4 Q-6 4 7 1 Q2 7 0 8 Q-8 5 -8 -4");
const lip = new Path2D("M-7 -5 Q0 -10 7 -5");
export function particles(scene, count, random = Math.random) {
  const { kind, palette } = scene;
  return Array.from({ length: count }, (_, i) => {
    const depth =
      scene === themes.valentine
        ? 0.55 + random() * 0.45
        : 0.22 + random() * 0.78;
    const large = (kind === "petal" || kind === "leaf") && random() < 0.46;
    return {
      x:
        scene === themes.valentine && i % 2
          ? (i % 4 === 1 ? 0.17 : 0.83) + random() * 0.055
          : random(),
      y: random(),
      phase: random() * tau,
      depth,
      vx: 0,
      vy: 0,
      large: large || scene === themes.valentine,
      speed: scene.speed * (depth + 0.25) * (0.76 + 0.48 * random()),
      color: palette[i % palette.length],
    };
  });
}
export function paint(g, w, h, t, scene, points, empty, flash = 0) {
  const { kind } = scene;
  const rain = kind === "rain";
  for (const p of points) {
    const { phase, depth, color } = p;
    const cy = p.y * (h + 44) - 22,
      cx = p.x * (w + 70) - 35;
    if (scene === themes.night && cy > h * 0.26) continue;
    const edge = min(1, abs(cx / w - 0.5) * 2);
    const quiet = empty ? 0.38 + 0.62 * edge : 0.055 + 0.87 * edge ** 4;
    const alpha =
      quiet * (0.31 + 0.56 * depth) * (0.8 + 0.2 * cos(phase + t * 0.9));
    if (rain) {
      const len = (p.vy || p.speed) * (physics.rain.exposure + 0.019 * depth);
      const dx = p.vy ? (-p.vx * len) / p.vy : len * 0.18;
      line(
        g,
        color,
        cx,
        cy,
        dx,
        -len,
        alpha * (0.68 + 0.7 * flash),
        0.35 + depth * 0.78,
      );
      if (depth > 0.64)
        line(g, "#f7fbff", cx, cy, dx * 0.13, -len * 0.13, alpha * 0.89, 1.16);
    } else if (kind === "powder") {
      g.globalAlpha = alpha * 0.86;
      g.fillStyle = color;
      g.fillRect(cx, cy, 0.5 + depth, 0.5 + depth);
    } else if (p.large) {
      botanical(
        g,
        kind,
        cx,
        cy,
        color,
        depth * (scene === themes.valentine ? 1.35 : 1),
        phase + t * depth * 0.87 + 0.5 * sin(t + phase),
        0.22 + 0.74 * abs(cos(phase + t * 0.68)),
        alpha,
      );
    } else {
      const s = 3 * depth;
      if (kind !== "ash") light(g, color, cx, cy, s * 2, s * 2, alpha * 0.36);
      g.globalAlpha = alpha;
      g.fillStyle = color;
      g.fillRect(cx, cy, s * 0.64, s * 0.64);
      if (kind === "star" && depth > 0.85) {
        line(g, color, cx - 3, cy, 7, 0, alpha * 0.43);
        line(g, color, cx, cy - 3, 0, 7, alpha * 0.43);
      }
    }
  }
  g.globalAlpha = 1;
}

export function startWeather(canvas, g, id, scene, p, still, field) {
  const deposits = surface();
  const lightning =
    p.base === "storm" ? thunderstorm(p.preview, p.signal, still) : null;
  let elapsed = 0;
  const rng = p.preview ? seeded(567) : random;
  let element;
  const wet = scene.kind === "rain",
    organic = ["leaf", "petal", "powder"].includes(scene.kind);
  function mark(item, x, y, alpha) {
    if (scene.kind === "powder") {
      g.globalAlpha = alpha * 0.77;
      g.fillStyle = item.color;
      g.fillRect(x, y - 1.8, 1.6, 1.6);
    } else
      botanical(
        g,
        scene.kind,
        x,
        y - 3,
        item.color,
        0.62,
        1.45 + 0.18 * cos(item.phase),
        0.49,
        alpha,
      );
  }
  function track() {
    if (element !== field.current) {
      if (element) observer.unobserve(element);
      element = field.current;
      if (element) observer.observe(element);
    }
    return geometry(canvas.getBoundingClientRect(), element);
  }

  let frame,
    last = 0,
    t = 0,
    w,
    h,
    points;
  const workspace = canvas.closest(".workspace");
  const small = p.economy || navigator.hardwareConcurrency <= 4;
  function fit() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    const ratio = min(devicePixelRatio, small ? 1 : 1.5);
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    points = particles(
      scene,
      Math.round(
        ((scene.count * p.density) / 100) *
          min(1, max(0.34, (w * h) / 850000)) *
          (small ? 0.57 : 1),
      ),
      rng,
    );
    resume();
  }
  function draw(now) {
    if (document.hidden) return;
    if (!still && id !== "neutral") frame = requestAnimationFrame(draw);
    if (!still && last && now - last < (small || w < 640 ? 32 : 16)) return;
    const dt =
      still || !last ? 0 : (min(0.07, (now - last) * 0.001) * p.speed) / 100;
    last = now;
    t += dt;
    g.clearRect(0, 0, w, h);
    const empty = workspace.classList.contains("empty");
    const rim = track();
    landscape(g, w, h, t, id, scene, { ...p, rim });
    elapsed += (dt * 100) / p.speed;
    const bolt = lightning?.(g, w, h, elapsed, light);
    if (!empty) protectMessages(g, w, h);

    const breeze = physics.rain.wind * sin(0.45 * t) + 8 * cos(0.19 * t);
    for (const item of points) {
      const wind =
        breeze + physics.rain.gust * sin(t * item.depth + item.phase);
      const drag = wet ? physics.rain.drag : 1.65 + 0.44 * cos(item.phase + t);
      const target = wet
        ? -(
            0.14 +
            (p.base === "heavy" || p.base === "storm" ? 0.17 : 0.07) *
              sin(t * 0.63)
          ) *
            item.speed +
          wind
        : scene.kind === "star"
          ? 0
          : wind * item.depth;
      // Integrate drag toward a depth-dependent terminal velocity.
      const step = (1 - Math.exp(-drag * dt)) / drag,
        v = wet || organic;
      if (!item.vy && v) item.vy = item.speed * 0.78;
      item.vx += (target - item.vx) * step * drag;
      item.vy += (item.speed - item.vy) * step * drag;
      const before = item.y * (h + 44) - 22;
      item.x = (1 + item.x + (item.vx * dt) / (w + 70)) % 1;
      item.y += ((v ? item.vy : item.speed) * dt) / (h + 44);
      const after = item.y * (h + 44) - 22;
      let recycle = item.y >= 1 || item.y < 0;
      if (rim && v) {
        const x = item.x * (w + 70) - 35 - rim.x;
        if (x >= 0 && x <= rim.w) {
          const surfaceY = rim.y + curvature(x, rim.w, rim.r);
          if (after >= surfaceY && before < rim.y + rim.h) {
            if (
              before < surfaceY &&
              dt &&
              (wet || item.large || scene.kind === "powder")
            )
              deposits.impact(rim, x, item, scene.kind);
            recycle = true;
          }
        }
      }
      if (recycle) {
        item.x = rng();
        item.y = item.speed < 0 ? 0.999 : 0;
        item.vy = 0.42 * item.speed;
        if (scene.kind === "powder") {
          item.vx = (0.5 - item.x) * 230;
          item.vy = -random() * 125;
          item.y = 0.18 + random() * 0.26;
        } else if (rim && h - rim.y - rim.h > 120 && rng() < 0.23)
          item.y = (rim.y + rim.h + 28) / (h + 44);
      }
    }
    paint(g, w, h, t, scene, points, empty, bolt?.flash);
    if (rim) {
      deposits.draw(g, rim, dt, t, mark, bolt);
      reflection(g, rim, bolt);
      if (id === "diwali") diyas(g, rim, t, light);
    }
  }
  function resume() {
    cancelAnimationFrame(frame);
    last = 0;
    if (!document.hidden) frame = requestAnimationFrame(draw);
  }
  const observer = new ResizeObserver(() => {
    if (w !== canvas.clientWidth || h !== canvas.clientHeight) fit();
    else resume();
  });
  observer.observe(canvas);
  document.addEventListener("visibilitychange", resume);
  fit();
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    document.removeEventListener("visibilitychange", resume);
  };
}
