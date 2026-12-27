// Original illustrations in local coordinates. Cache outlines, articulate joints at render time.
const { sin, cos, PI, min, max } = Math;
const outlines = new Map();
function shape(g, d, fill, stroke, width = 1) {
  if (!outlines.has(d)) outlines.set(d, new Path2D(d));
  const path = outlines.get(d);
  if (fill) {
    g.fillStyle = fill;
    g.fill(path);
  }
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = width;
    g.stroke(path);
  }
}
function oval(g, x, y, w, h, fill) {
  g.beginPath();
  g.ellipse(x, y, w, h, 0, 0, 2 * PI);
  g.fillStyle = fill;
  g.fill();
}
const gold = "#ffca64",
  cream = "#fff1d5",
  red = "#e84829",
  ink = "#462336";
function gradient(g, y1, y2, ...colors) {
  const ramp = g.createLinearGradient(0, y1, 0, y2);
  colors.forEach((c, i) => ramp.addColorStop(i / (colors.length - 1), c));
  return ramp;
}
export function diyas(g, rim, t, light) {
  if (!rim) return;
  const s = rim.w < 510 ? 0.73 : 0.99;
  for (const side of [-1, 1]) {
    const x = rim.x + (side === -1 ? rim.r + 25 : rim.w - rim.r - 49);
    g.save();
    g.translate(x, rim.y - 0.25);
    g.scale(-side * s, s);
    const phase = t + side * 2.4,
      k = sin(4 * phase) + 0.38 * cos(7.3 * phase) + 0.17 * sin(12.6 * phase);
    light(g, "#ffab38", 10, -15, 33, 29, 0.24 + 0.023 * k);
    light(g, "#ffbe43", 10, -17, 12, 16, 0.45 + 0.032 * k);
    g.globalAlpha = 1;
    shape(
      g,
      "M-13 -9 Q-1 -14 14 -10 Q10 1 -1 0 Q-11 0 -13 -9",
      gradient(g, -10, 0, "#f85052", "#963452", "#342141"),
      "#ef8b51",
      0.5,
    );
    shape(
      g,
      "M-13 -9 Q-5 -15 14 -10 Q1 -6 -13 -9",
      gradient(g, -12, -8, "#ae375d", "#ffab36", "#fff4a2"),
      "#ffd080",
      0.6,
    );
    for (let i = -2; i <= 2; i++) {
      const y = -4.6 - i * i * 0.42;
      oval(g, 4 * i, y, 0.84, 0.84, gold);
      oval(g, 4 * i, y, 0.32, 1.25, cream);
    }
    shape(g, "M6 -10 Q10 -9 12 -13", null, cream, 1.35);
    g.translate(12, -12);
    g.transform(1, 0, 0.12 * k, 1 + 0.045 * k, 0, 0);
    shape(
      g,
      "M0 0 C-9 -7 -2 -13 0 -19 C1 -14 10 -6 0 0",
      gradient(g, -19, 0, "#ffff99", "#ffb221", "#ff5242"),
    );
    shape(
      g,
      "M0 0 Q-5 -4 0 -12 Q6 -3 0 0",
      gradient(g, -12, 0, "#fffadb", "#fff58b", "#ff8934"),
    );
    g.restore();
  }
}
function santa(g) {
  shape(
    g,
    "M10 83 Q18 38 51 55 L46 39 60 43 53 56 Q75 77 56 95Z",
    "#90434a",
    gold,
    2,
  );
  shape(g, "M37 95 Q34 54 73 48 Q106 48 111 98Z", red);
  shape(
    g,
    "M57 65 Q55 23 81 22 Q112 23 98 58 Q119 66 92 75 Q59 86 57 65",
    cream,
  );
  shape(g, "M47 37 Q58 -2 94 13 Q105 18 101 29 Q71 17 47 37", red);
  oval(g, 46, 37, 7, 7, cream);
  oval(g, 86, 42, 16, 14, "#ffb786");
  shape(g, "M65 31 Q83 16 102 30", null, cream, 10);
  oval(g, 84, 39, 1.9, 2.5, ink);
  oval(g, 97, 39, 1.7, 2.3, ink);
  oval(g, 80, 45, 4, 3, "#f07e69");
  oval(g, 92, 51, 5, 5, "#a03435");
  shape(
    g,
    "M92 45 Q78 44 77 53 Q85 56 92 49 Q100 56 106 51 Q104 44 92 45",
    cream,
  );
  oval(g, 93, 45, 5, 4, "#ed8362");
  shape(g, "M67 69 Q80 85 110 65", null, "#b42a25", 16);
  shape(g, "M69 67 Q82 79 110 63", null, red, 14);
  oval(g, 106, 66, 5, 10, cream);
  oval(g, 117, 63, 8, 7, "#b3292b");
  shape(
    g,
    "M9 117 H129 Q151 117 145 105 Q141 99 138 106 M34 114 L26 99 M105 114 L113 100",
    null,
    gold,
    4,
  );
  shape(
    g,
    "M3 62 C52 54 50 98 104 87 Q124 81 123 72 Q143 81 121 101 Q110 112 47 107 Q20 105 3 62",
    gradient(g, 60, 109, "#ff9334", red, "#991f29"),
    gold,
    4,
  );
  shape(g, "M17 75 C50 71 50 111 113 95", null, "#ff9c37", 3);
  shape(g, "M44 79 L47 85 54 88 47 90 44 97 41 90 34 88 41 85Z", gold);
}
function leg(g, x, phase, front, far) {
  g.save();
  g.translate(x, 1);
  const color = far ? "#92502f" : "#db8841";
  g.rotate((front ? -0.54 : 0.64) + 0.62 * sin(phase));
  shape(g, "M-6 -3 Q-7 8 -2 18 L3 18 6 -4Z", color);
  g.translate(0, 16);
  g.rotate((front ? 1 : -1) * (0.43 + 0.46 * cos(phase)));
  shape(g, "M-2 -2 L-2 17 1 18 3 -2Z", color);
  shape(g, "M-2 14 L-4 19 2 20 2 14Z", ink);
  g.restore();
}
function deer(g, phase) {
  const brown = "#df8f48";
  for (const far of [true, false]) {
    leg(g, -18, phase + (far ? 1 : 0), false, far);
    leg(g, 17, phase + PI + (far ? 0.95 : 0), true, far);
    if (!far) break;
    shape(g, "M-22 -4 Q-32 -15 -36 -9 Q-32 1 -22 2", cream);
    shape(
      g,
      "M-22 -9 C-7 -16 10 0 17 -13 L26 -32 36 -28 28 -3 Q24 18 -7 9 Q-36 15 -22 -9",
      brown,
    );
    shape(g, "M19 8 Q26 0 31 -29 L36 -28 Q32 4 19 8", "#ffdb99");
    shape(
      g,
      "M28 -36 Q9 -35 3 -52 M14 -40 L15 -53 M21 -37 Q25 -48 20 -55 M9 -44 L1 -44 M30 -39 L30 -53 37 -60 M30 -53 L26 -60",
      null,
      "#f4aa59",
      3,
    );
    shape(g, "M27 -34 Q13 -45 15 -34 Q18 -29 27 -30", brown);
    shape(g, "M23 -30 Q21 -48 39 -40 L45 -35 55 -35 Q57 -22 34 -23Z", brown);
    oval(g, 38, -35, 1.8, 2.2, ink);
    oval(g, 55, -35, 3.5, 3, "#f05c41");
    shape(g, "M22 -23 L34 -18 M9 -8 L17 8", null, "#b02e26", 4);
    oval(g, 32, -16, 3, 3, gold);
  }
}
export function journey(g, w, h, t, light, thumbnail, figureScale) {
  const scale = (min(w * 0.81, h * 0.66, 490) * figureScale) / 392;
  const x = ((0.45 + t / 32) % 1) * (w + scale * 392) - scale * 392;
  const y = thumbnail
    ? h * 0.22
    : max(68, h * 0.115) + sin(t * 0.49) * h * 0.018;
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  g.rotate(-0.105);
  g.lineCap = "round";
  g.lineJoin = "round";
  g.globalAlpha = 0.94;
  const phase = t * 5.1;
  const hand = 63 + 2 * sin(phase - 0.48);
  let anchor = 117,
    at = hand;
  for (let i = 0; i < 2; i++) {
    const a = phase - i * 0.7,
      dx = 203 + i * 119,
      dy = 71 + 3.4 * sin(a);
    g.beginPath();
    g.moveTo(anchor, at);
    g.quadraticCurveTo((anchor + dx) / 2, at + 14, dx + 16, dy + 3);
    g.strokeStyle = gold;
    g.lineWidth = 1.55;
    g.stroke();
    g.save();
    g.translate(dx, dy);
    deer(g, a);
    g.restore();
    anchor = dx + 13;
    at = dy - 2;
  }
  g.translate(0, hand - 63);
  santa(g);
  light(g, "#ffae40", 55, 94, 62, 30, 0.11);
  g.restore();
}
