import { sky as solarSky } from "./sky";

import { journey } from "./illustrations";
import { banks, vapor } from "./air";
const { cos, sin, min, max, PI } = Math;
const tau = 2 * PI;
let sky, atlas, cloth, curtain;
export function whenReady(id, repaint) {
  if (id === "aurora") {
    if (!sky) {
      sky = new Image();
      sky.src = new URL(
        "../../assets/environment/aurora.webp",
        import.meta.url,
      ).href;
    }
    if (!sky.complete) sky.addEventListener("load", repaint, { once: true });
    return () => sky.removeEventListener("load", repaint);
  }
  if (id !== "halloween") return;
  if (!atlas) {
    atlas = new Image();
    atlas.src = new URL(
      "../../assets/environment/subjects.webp",
      import.meta.url,
    ).href;
  }
  if (!atlas.complete) atlas.addEventListener("load", repaint, { once: true });
  return () => atlas.removeEventListener("load", repaint);
}
function texture(width, height, draw) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  draw(c.getContext("2d"));
  return c;
}
function weave(g) {
  for (const [i, color] of ["#ff9933", "#fff", "#138808"].entries()) {
    g.fillStyle = color;
    g.fillRect(0, i * 200, 900, 200);
  }
  g.translate(450, 300);
  g.strokeStyle = g.fillStyle = "#000080";
  g.beginPath();
  g.arc(0, 0, 91, 0, tau);
  g.lineWidth = 8;
  g.stroke();
  g.beginPath();
  g.arc(0, 0, 16, 0, tau);
  g.fill();
  for (let i = 0; i < 24; i++) {
    g.rotate(tau / 24);
    g.beginPath();
    g.moveTo(10, 0);
    g.lineTo(32, -3);
    g.lineTo(90, 0);
    g.lineTo(32, 3);
    g.fill();
    g.beginPath();
    g.arc(86 * cos(PI / 24), 86 * sin(PI / 24), 3, 0, tau);
    g.fill();
  }
  for (let i = -300; i < 300; i += 2) {
    g.fillStyle = "rgba(35,21,5,.055)";
    g.fillRect(-450, i, 900, 1);
  }
}
function flag(g, w, h, t, dawn, light) {
  cloth ??= texture(900, 600, weave);
  const size = min(w * 0.39, h * 0.319, dawn ? 244 : 214);
  const x = dawn ? w * 0.065 : w * 0.94 - size,
    y = max(86, h * (dawn ? 0.16 : 0.14));
  light(
    g,
    dawn ? "#ffb65b" : "#e1edff",
    x,
    y + size * 0.45,
    size * 1.65,
    size * 1.27,
    0.16,
  );
  const drift = t * (dawn ? 3.3 : 2.2) + 0.56 * sin(t * 1.22),
    gust = 0.76 + 0.22 * cos(t * 0.83);
  const strips = Math.ceil(size);
  let left = x;
  for (let i = 0; i < strips; i++) {
    const u = (i + 0.5) / strips,
      k = u * (dawn ? 6.7 : 9.3) - drift,
      fold = sin(k) + 0.23 * sin(2.45 * k + t);
    const slope = cos(k) + 0.45 * cos(2.45 * k + t);
    const width = (size / strips) * (1 - 0.065 * slope * slope * gust);
    const top =
      y +
      size *
        u *
        (0.07 * u +
          gust * 0.057 * fold * Math.exp(-0.24 * u) +
          0.011 * sin(17 * u - 1.4 * t));
    const length = ((size * 2) / 3) * (1 + 0.014 * u * sin(k));
    g.globalAlpha = 1;
    g.drawImage(
      cloth,
      (i * 900) / strips,
      0,
      900 / strips,
      600,
      left,
      top,
      width + 0.65,
      length,
    );
    g.fillStyle = slope > 0 ? "#130c08" : "#fff";
    g.globalAlpha = (slope > 0 ? 0.18 : 0.09) * Math.abs(slope) * gust;
    g.fillRect(left, top, width + 0.55, length);
    left += width;
  }
}
// A folded sheet projected into thousands of thin rays. Backtracking in x
// concentrates the emission at folds. Cache a low resolution exposure.
let exposure = -1;
function aurora(g, w, h, t) {
  curtain ??= texture(900, 370, () => {});
  if (Math.abs(t - exposure) > 0.065 || t === 0) {
    exposure = t;
    const c = curtain.getContext("2d");
    c.clearRect(0, 0, 900, 370);
    c.globalCompositeOperation = "lighter";
    for (let layer = 0; layer < 2; layer++) {
      const grad = c.createLinearGradient(0, 0, 0, -235);
      grad.addColorStop(0, "#94ffb100");
      grad.addColorStop(0.05, "#70ffac");
      grad.addColorStop(0.2, "#31df94aa");
      grad.addColorStop(0.52, "#39d9d44a");
      grad.addColorStop(0.82, "#a075fc24");
      grad.addColorStop(1, "#ab55ee00");
      c.fillStyle = grad;
      const time = t * 0.16 + layer * 5;
      for (let i = -100; i < 1890; i++) {
        const u = i / 1800,
          phi = u * 14 + time + 0.8 * sin(u * 25 - time);
        const x =
          u * 900 +
          40 * cos(phi) +
          15 * sin(u * 43 + time) +
          4 * sin(u * 93 - time);
        const y =
          122 +
          layer * 42 +
          u * 85 +
          39 * sin(phi * 0.48) +
          12 * sin(phi) +
          7 * sin(36 * u + time);
        const energy =
          (0.64 + 0.31 * sin(9 * u - time * 2)) *
          (0.51 +
            0.21 * sin(i * 1.17 + time) +
            0.18 * cos(i * 0.31 - time) +
            0.1 * sin(i * 0.09));
        c.save();
        c.translate(x, y);
        c.transform(1, 0, (x - 430) * 0.00044, 1 + 0.28 * cos(phi), 0, 0);
        c.globalAlpha = 0.032 * energy;
        c.fillRect(-3, -235, 6, 235);
        c.restore();
      }
    }
  }
  const height = min(h * 0.52, max(h * 0.33, w * 0.403));
  if (sky?.naturalWidth) {
    const width = max(w, height * 2.48);
    g.globalAlpha = 0.59 + 0.095 * cos(0.52 * t);
    g.drawImage(sky, 0, 0, width, height);
  }
  g.globalCompositeOperation = "screen";
  g.globalAlpha = 0.29;
  g.drawImage(curtain, 0, 0, w, height);
  g.globalCompositeOperation = "source-over";
  const shade = g.createLinearGradient(0, 0, 0, 85);
  shade.addColorStop(0, "#000d");
  shade.addColorStop(1, "#0000");
  g.globalAlpha = 1;
  g.fillStyle = shade;
  g.fillRect(0, 0, w, 85);
}
export function subjects(g, w, h, t, id, p, light) {
  const { base } = p;
  // Keep the moving figures clear of the greeting on phones in either orientation.
  const figureScale =
    !p.thumbnail && (w < 600 || (h < 500 && w < 960)) ? 0.6 : 1;
  const { solar, light: level } = p.daylight.current;
  g.save();
  const quietSnow =
    (base === "snow" || base === "christmas") &&
    !p.thumbnail &&
    !g.canvas.closest(".workspace")?.classList.contains("empty");
  if (base === "neutral") {
    g.restore();
    return;
  }
  if (["clear", "night", "sunrise", "sunset"].includes(base))
    solarSky(g, w, h, t, base, p, light);
  if (id === "independence" || id === "easter") {
    const east = solar !== "sunset";
    light(
      g,
      east ? "#ffbd71" : "#ff7052",
      east ? 0 : w,
      h * 0.56,
      w * 0.74,
      h * 0.46,
      0.26 * (level || 1),
    );
  }
  if (id === "aurora") aurora(g, w, h, t);
  if (id === "summer")
    light(g, "#ffdea2", w * 0.86, -h * 0.1, w * 0.61, h * 0.59, 0.2);
  if (["storm", "rain", "heavy", "monsoon", "cloudy", "fog"].includes(base)) {
    banks(g, w, h, t, base, base === "rain" ? 0.64 : 1, p.rim);
  }
  if (id === "independence" || id === "halloween") {
    vapor(
      g,
      w,
      h,
      t,
      base === "fog" || id === "halloween",
      base === "fog"
        ? 0.54
        : base === "cloudy"
          ? 0.65
          : base === "storm"
            ? 0.53
            : 0.32,
      p.rim,
    );
  }
  if (id === "republic" || id === "independence")
    flag(g, w, h, t, id === "independence", light);
  if (id === "christmas") {
    for (let i = 0; i < 52; i++) {
      const x = ((i * 0.618) % 1) * w,
        y = ((i * 0.3817) % 1) * h * 0.38;
      light(
        g,
        "#fff0c4",
        x,
        y,
        i % 6 ? 1.3 : 3,
        i % 6 ? 1.3 : 3,
        0.5 + 0.31 * sin(i * 17 + t * 1.4),
      );
    }
    journey(g, w, h, t, light, p.thumbnail, figureScale);
  }
  if (id === "halloween" && atlas?.naturalWidth) {
    g.globalCompositeOperation = "screen";
    const s = min(w * 0.39, h * 0.49) * figureScale;
    g.globalAlpha = 0.62 + 0.18 * cos(t * 0.45);
    g.drawImage(
      atlas,
      0,
      500,
      560,
      754,
      w - s - (figureScale < 1 ? w * 0.05 : 0) + w * 0.023 * sin(t * 0.28),
      h * 0.17 + h * 0.032 * cos(t * 0.41),
      s,
      (s * 754) / 560,
    );
    vapor(g, w, h, t + 20, true, 0.23);
  }
  if (quietSnow) {
    g.globalCompositeOperation = "destination-in";
    g.globalAlpha = 1;
    const quiet = g.createLinearGradient(0, 0, w, 0);
    quiet.addColorStop(0, "#0007");
    quiet.addColorStop(0.18, "#0002");
    quiet.addColorStop(0.82, "#0002");
    quiet.addColorStop(1, "#0007");
    g.fillStyle = quiet;
    g.fillRect(0, 0, w, h);
  }
  g.restore();
}
