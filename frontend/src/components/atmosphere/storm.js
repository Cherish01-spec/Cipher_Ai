import { physics, seeded } from "./physics";
const { storm } = physics;
// Generate paths once per discharge, in normalized viewport coordinates.
function channels(random, x) {
  const paths = [new Path2D(), new Path2D(), new Path2D()];
  function arc(x, y, dx, dy, level) {
    const path = paths[level],
      steps = [54, 19, 7][level];
    path.moveTo(x, y);
    for (let i = 0; i < steps; i++) {
      x += (dx + (random() - 0.5) * dy * 1.8) / steps;
      y += (dy * (random() * 2.25 - 0.14)) / steps;
      path.lineTo(x, y);
      if (level < 2 && i < steps * 0.82 && random() < 0.2) {
        const sign = random() < 0.5 ? -1 : 1;
        arc(
          x,
          y,
          sign * dy * (0.08 + 0.12 * random()),
          dy * (0.14 + random() * 0.27),
          level + 1,
        );
        path.moveTo(x, y);
      }
    }
  }
  arc(x, 0.112, x > 0.5 ? 0.068 : -0.068, 0.45, 0);
  return paths;
}
export function thunderstorm(preview, signal, still) {
  const rand = preview ? seeded(84) : Math.random;
  let next = preview ? 0.82 : 1.5 + rand() * 2,
    start = -Infinity,
    paths,
    x;
  let submissions = signal?.current.submissions;
  return function step(g, w, h, time, light) {
    const sent = submissions !== signal?.current.submissions;
    submissions = signal?.current.submissions;
    if (still) return null;
    // Sends replace the current channel immediately. Only ambient strikes wait.
    if (sent || time >= next) {
      start = sent ? time - 0.15 : time;
      next = sent
        ? Math.max(next, time + storm.cooldown)
        : time + storm.interval + rand() * storm.jitter;
      const inset = w < 640 ? 0.145 : 0.125;
      x = rand() > 0.5 ? 1 - inset : inset;
      paths = channels(rand, x);
      signal?.current.thunder?.(storm.nearMetres + rand() * storm.rangeMetres);
    }
    const age = time - start;
    if (age > 1.45) return null;
    const pulse = (dt) => (dt < 0 ? 0 : Math.exp(-dt / storm.decay));
    const flash = pulse(age - 0.13) + 0.62 * pulse(age - storm.echo);
    const glow = 0.32 * Math.sin(Math.min(1, age / 0.21) * Math.PI) + flash;
    g.save();
    g.globalCompositeOperation = "source-atop";
    light(g, "#b6ceff", w * x, h * 0.106, w * 0.34, h * 0.21, 0.5 * glow);
    g.globalCompositeOperation = "screen";
    light(g, "#a8caff", w * x, h * 0.14, w * 0.44, h * 0.41, 0.65 * glow);
    if (age > 0.086) {
      const length = Math.min(1, (age - 0.086) / 0.063);
      g.beginPath();
      g.rect(0, 0, w, h * (0.12 + 0.6 * length));
      g.clip();
      g.translate(x * w, 0);
      g.scale(w, w < 640 ? h * 0.63 : h);
      g.translate(-x, 0);
      g.lineJoin = "round";
      for (const [idx, width, alpha, color] of [
        [0, 11, 0.14, "#7db7ff"],
        [0, 4, 0.55, "#9bcfff"],
        [0, 1.65, 1, "#ffffff"],
        [1, 0.85, 0.87, "#daeaff"],
        [2, 0.47, 0.74, "#d8eaff"],
      ]) {
        if (idx && age < 0.134) continue;
        g.globalAlpha = Math.min(
          1,
          alpha * (flash * 1.6 + 0.21 * pulse(age - 0.09)),
        );
        g.lineWidth = width / Math.min(w, Math.sqrt(w * h));
        g.strokeStyle = color;
        g.stroke(paths[idx]);
      }
    }
    g.restore();
    return { flash, x };
  };
}
export function reflection(g, rim, event) {
  if (!event?.flash) return;
  const { x, y, w, r } = rim;
  const shine = g.createLinearGradient(x, 0, x + w, 0);
  shine.addColorStop(0, "#b3ddff00");
  shine.addColorStop(0.5, "#9ccfff19");
  shine.addColorStop(event.x, "#e8f6ff");
  shine.addColorStop(1, "#b3ddff00");
  g.save();
  g.globalAlpha = Math.min(0.78, event.flash);
  g.fillStyle = shine;
  g.fillRect(x + r, y - 2, w - 2 * r, 2);
  g.globalAlpha *= 0.25;
  g.fillRect(x + r, y - 5, w - 2 * r, 3);
  g.restore();
}
// Delayed filtered noise with a fast crack and a diffuse low-frequency tail.
export function rumble(audio, buffer, output, distance) {
  const at = audio.currentTime + distance / storm.soundSpeed;
  for (const [freq, offset, weight, decay] of [
    [310, 0, 0.26, 0.33],
    [96, 0.06, 1.35, 2.9],
    [60, 0.55, 1.2, 3.25],
  ]) {
    const source = audio.createBufferSource(),
      filter = audio.createBiquadFilter(),
      gain = audio.createGain();
    source.buffer = buffer;
    filter.type = "lowpass";
    filter.frequency.value = freq;
    const t = at + offset;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(weight, t + 0.047);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    source.connect(filter).connect(gain).connect(output);
    source.start(t, offset);
    source.stop(t + decay);
  }
}
