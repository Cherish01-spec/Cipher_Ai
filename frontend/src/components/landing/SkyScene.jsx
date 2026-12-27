import { useEffect, useRef } from "react";

// Original panoramas for the field guide, not generated chat results.
// Seeded noise keeps the ridgelines still when switching exposures.
function paint(canvas, scene) {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;
  const w = 1800,
    h = 680;
  let seed = 72;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const { PI, cos, sin } = Math;
  const skies = [
    ["#030720", "#183d78", "#507bc4", "#e1e2f2"],
    ["#01091d", "#01334a", "#0e6e84", "#90cacf"],
    ["#0c0826", "#282364", "#6c5ba2", "#eda472"],
    ["#050e20", "#0b2e63", "#23518d", "#6cd8ff"],
    ["#10265a", "#6888d5", "#ffa987", "#ffeec1"],
  ];
  const sky = ctx.createLinearGradient(0, 0, 0, 550);
  skies[scene].forEach((color, i) => sky.addColorStop(i / 3, color));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  const x0 = scene === 4 ? 1210 : 1250,
    y0 = scene === 4 ? 440 : 290;
  const halo = ctx.createRadialGradient(x0, y0, 0, x0, y0, 500);
  halo.addColorStop(0, scene === 4 ? "#fff1bd" : "#95cfff77");
  halo.addColorStop(1, "#a1baff00");
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 4000; i++) {
    const x = rand() * w,
      y = rand() * 530,
      r = rand() ** 6 * 2 + 0.5;
    ctx.fillStyle = "white";
    ctx.globalAlpha = rand() * (1 - y / 530);
    if (scene === 2) {
      ctx.strokeStyle = "#ecedff";
      ctx.lineWidth = r * 0.6;
      ctx.beginPath();
      const a = rand() * PI * 2;
      ctx.arc(x0, y0, rand() * 1400, a, a + 0.02 + rand() * 0.26);
      ctx.stroke();
    } else ctx.fillRect(x, y, r, r);
  }
  ctx.globalAlpha = 1;
  if (scene === 1) {
    for (let i = 0; i < w; i++) {
      const y = 230 + 80 * sin(i / 190) + 46 * sin(i / 86) + 14 * cos(i / 40);
      const light = ctx.createLinearGradient(i, y - 380, i, y + 55);
      light.addColorStop(0, "#406aff00");
      light.addColorStop(0.54, "#18ffcb88");
      light.addColorStop(0.83, "#70ffca");
      light.addColorStop(1, "#0bffbb00");
      ctx.fillStyle = light;
      ctx.globalAlpha = 0.28 + rand() * 0.23 + 0.18 * sin(i * 0.04);
      ctx.fillRect(i, 0, 1, 600);
    }
    ctx.globalAlpha = 1;
  }
  if (scene === 0 || scene === 4) {
    ctx.save();
    const radius = scene === 4 ? 66 : 141;
    ctx.beginPath();
    ctx.arc(x0, y0, radius, 0, PI * 2);
    ctx.clip();
    ctx.fillStyle = scene === 4 ? "#fffddf" : "#ebf4ff";
    ctx.fillRect(0, 0, w, h);
    if (scene === 0) {
      for (let i = 0; i < 6000; i++) {
        const x = x0 + (rand() - 0.5) * 285,
          y = y0 + (rand() - 0.5) * 285;
        ctx.fillStyle = "rgba(47,75,127," + rand() * 0.14 + ")";
        ctx.beginPath();
        ctx.arc(x, y, 0.5 + rand() ** 12 * 14, 0, PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#0b2252e8";
      ctx.beginPath();
      ctx.arc(x0 - 92, y0 - 39, 161, 0, PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  if (scene === 3) {
    ctx.strokeStyle = "#93ecff90";
    for (let i = 0; i < 10; i++) {
      ctx.beginPath();
      ctx.ellipse(x0, y0, 100 + i * 84, 45 + i * 28, -0.25, 0, 2 * PI);
      ctx.stroke();
    }
    ctx.fillStyle = "#fff";
    for (let i = 0; i < 80; i++) ctx.fillRect(rand() * w, rand() * 430, 4, 4);
  }
  for (let layer = 0; layer < 7; layer++) {
    let rough = 0;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x++) {
      rough = rough * 0.97 + (rand() - 0.5) * 6;
      const y =
        398 +
        layer * 39 +
        62 * sin(x / 212 + layer * 0.69) +
        31 * cos(x / 98 + layer * 2) +
        10 * sin(x / 27 + layer) +
        rough;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.fillStyle =
      layer === 6 ? "#020715" : "rgba(4,15,43," + (0.2 + layer * 0.105) + ")";
    ctx.fill();
  }
  const pixels = ctx.getImageData(0, 0, w, h);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const grain = (rand() - 0.5) * 13;
    for (let j = 0; j < 3; j++) pixels.data[i + j] += grain;
  }
  ctx.putImageData(pixels, 0, 0);
}
export default function SkyScene({ scene }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          paint(el, scene);
          el.classList.add("painted");
          observer.disconnect();
        }
      },
      { rootMargin: "300px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [scene]);
  return <canvas ref={ref} width="1800" height="680" aria-hidden="true" />;
}
