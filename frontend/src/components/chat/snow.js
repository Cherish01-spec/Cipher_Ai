import { geometry, curvature } from "../atmosphere/surface";
import { diyas } from "../atmosphere/illustrations";
import { light } from "../atmosphere/paint";
import { landscape } from "../atmosphere/paint";
const { sin, cos, min, max, random, PI } = Math;
const between = (a, b) => a + (b - a) * random();
const clamp = (n, limit) => max(0, min(limit, n));

// Render soft grains and sixfold crystals once, then tumble the sprites.
export function sprite(type) {
  const image = document.createElement("canvas");
  image.width = image.height = 48;
  const g = image.getContext("2d");
  g.translate(24, 24);
  const glow = g.createRadialGradient(0, 0, 1, 0, 0, 23);
  glow.addColorStop(0, type < 2 ? "#fff" : "#fff8");
  glow.addColorStop(type === 0 ? 0.55 : 0.24, type < 2 ? "#fffc" : "#fff3");
  glow.addColorStop(1, "#fff0");
  g.fillStyle = glow;
  g.fillRect(-24, -24, 48, 48);
  if (type < 2) return image;
  g.lineWidth = between(1.6, 2.7);
  g.strokeStyle = "#fff";
  g.lineCap = "round";
  const fork = between(4, 7);
  for (let arm = 0; arm < 6; arm++) {
    g.rotate(PI / 3);
    g.moveTo(0, 0);
    g.lineTo(0, -21);
    for (let y = 6; y < 16; y += type % 2 ? 5 : 8) {
      g.moveTo(-fork, -y - 5);
      g.lineTo(0, -y);
      g.lineTo(fork, -y - 5);
    }
  }
  g.stroke();
  return image;
}

// Heights live in composer-relative coordinates, so a resize carries the
// existing drift along with the field instead of clearing or stretching a bitmap.
function snowbank() {
  const bins = 256;
  const depth = new Float32Array(bins + 1);
  const grain = Float32Array.from(depth, () => random());
  const cache = document.createElement("canvas");
  const g = cache.getContext("2d");
  let width,
    radius,
    cap,
    scale,
    dirty = true;
  const xAt = (i) => (i / bins) * width;
  const index = (x) => clamp(Math.round((x / width) * bins), bins);
  const edge = (x) => min(x, width - x);
  function base(x) {
    return curvature(x, width, radius);
  }
  function height(i) {
    return depth[i] * cap * min(1, edge(xAt(i)) / radius);
  }
  function deposit(x, amount) {
    const spread = between(9, 28);
    const middle = index(x);
    for (let i = index(x - spread); i <= index(x + spread); i++) {
      const weight = max(
        0,
        1 - (Math.abs(i - middle) * width) / (bins * spread),
      );
      const limit =
        0.58 +
        0.17 * sin(i * 0.081) +
        0.12 * cos(i * 0.21) +
        0.07 * sin(i * 0.43) +
        grain[i] * 0.1 +
        (edge(xAt(i)) < radius * 2 ? 0.2 : 0);
      depth[i] = clamp(
        depth[i] +
          (1 - 0.52 * depth[i]) * weight * amount * (0.65 + random() * 0.6),
        min(1, limit),
      );
    }
    dirty = true;
  }
  function paint() {
    g.setTransform(scale, 0, 0, scale, 0, scale * 20);
    g.clearRect(0, -20, width + 1, radius + 22);
    g.beginPath();
    for (let i = 0; i <= bins; i++) {
      const x = xAt(i);
      g.lineTo(x, base(x) - height(i));
    }
    for (let i = bins; i >= 0; i--) g.lineTo(xAt(i), base(xAt(i)));
    const ice = g.createLinearGradient(0, -7, 0, 1);
    ice.addColorStop(0, "#fafafa");
    ice.addColorStop(0.68, "#dedfe0");
    ice.addColorStop(1, "#777b80");
    g.fillStyle = ice;
    g.fill();
    for (let i = 1; i < bins; i++) {
      const x = xAt(i),
        h = height(i),
        y = base(x);
      if (h < 0.5) continue;
      g.fillStyle = "#fff";
      g.fillRect(x, y - h - grain[i], 1 + grain[i], 1.2);
      g.fillStyle = "#7778";
      g.fillRect(x, y - h * grain[i], 1, 0.7);
      if (edge(x) < radius * 1.7 && grain[i] > 0.4) {
        g.strokeStyle = "#ffffff77";
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + (x < radius * 2 ? -2 : 2), y - h - 2);
        g.stroke();
      }
    }
    dirty = false;
  }
  return {
    fit(w, r, dpr) {
      if (width === w && radius === r && scale === dpr) return;
      width = w;
      radius = r;
      cap = max(11, min(16, w / 44));
      scale = dpr;
      cache.width = Math.ceil(w * dpr);
      cache.height = Math.ceil((r + 22) * dpr);
      dirty = true;
    },
    surface(x) {
      return base(x) - height(index(x));
    },
    deposit,
    draw(ctx, x, y) {
      if (dirty) paint();
      ctx.drawImage(
        cache,
        x,
        y - 20,
        cache.width / scale,
        cache.height / scale,
      );
    },
  };
}

const layers = [
  // Diameter, terminal velocity, opacity
  [1.3, 3, 13, 32, 0.2, 0.46],
  [3, 6, 32, 63, 0.38, 0.8],
  [7, 15, 57, 94, 0.38, 0.74],
];

export function startSnow(canvas, ctx, field, id, scene, options, still) {
  const main = canvas.closest("main");

  const sprites = Array.from({ length: 9 }, (_, i) => sprite(i));
  const bank = snowbank();
  const flakes = [];
  const powder = [];
  let frame,
    last = 0,
    t = 0,
    width = 0,
    height = 0,
    scale,
    rim,
    radius,
    element;
  let px = -100,
    py = -100,
    impulse = 0;

  function spawn(f, initial = false) {
    const chance = random();
    const layer = chance < 0.39 ? 0 : chance < 0.91 ? 1 : 2;
    const [small, large, slow, fast, dim, bright] = layers[layer];
    f.x = random() * width;
    f.y = initial ? random() * height : -12;
    // Replenish the air below the centered composer. These flakes emerge
    // from behind its lower edge and never cross the editable surface.
    if (!initial && rim && height - rim.y - rim.h > 100 && random() < 0.2) {
      f.x = rim.x + between(radius, rim.w - radius);
      f.y = rim.y + rim.h;
    }
    f.size = between(small, large);
    f.speed = between(slow, fast);
    f.vy = f.speed * 0.8;
    f.vx = between(-7, 7);
    f.angle = random() * PI;
    f.spin = between(-1.1, 1.1);
    f.phase = random() * 6.28;
    f.wind = between(0.4, 1.1) + layer * 0.23;
    f.opacity = between(dim, bright);
    f.image =
      sprites[
        layer === 2 || (layer === 1 && random() < 0.42)
          ? 2 + Math.floor(random() * 7)
          : Math.floor(random() * 2)
      ];
  }

  function measure() {
    const box = canvas.getBoundingClientRect();
    const next = field.current;
    if (!next || !box.width || !box.height) return false;
    rim = geometry(box, next);
    if (!rim) return false;
    radius = rim.r;
    const small =
      options.economy || box.width < 650 || navigator.hardwareConcurrency <= 4;
    const dpr = min(devicePixelRatio, small ? 1.5 : 2);
    if (
      next !== element ||
      width !== box.width ||
      height !== box.height ||
      dpr !== scale
    ) {
      if (element) observer.unobserve(element);
      element = next;
      observer.observe(element);

      for (const f of flakes) {
        f.x *= box.width / width;
        f.y *= box.height / height;
      }
      width = box.width;
      height = box.height;
      scale = dpr;
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      const total = Math.round(
        (options.density / 100) *
          min(
            small ? 76 : scene.count,
            max(48, (width * height) / (small ? 4800 : 6200)),
          ),
      );
      while (flakes.length < total) {
        const f = {};
        spawn(f, true);
        flakes.push(f);
      }
      flakes.length = total;
    }
    bank.fit(rim.w, radius, scale);
    return true;
  }

  function draw(now) {
    frame = 0;
    if (document.hidden) return;
    if (!still) frame = requestAnimationFrame(draw);
    if (!still && options.economy && now - last < 32) return;
    if (!measure()) return;
    const dt = still
      ? 0
      : (clamp((now - last) / 1000, 0.05) * options.speed) / 100;
    last = now;
    t += dt;
    const empty = main.parentElement.classList.contains("empty");
    const wind = 12 * sin(t * 0.47) + 7 * cos(t * 0.92) + 9 * sin(t * 0.21);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, width, height);
    landscape(ctx, width, height, t, id, scene, options);
    if (id === "diwali") diyas(ctx, rim, t, light);
    if (options.accumulate) bank.draw(ctx, rim.x, rim.y);
    for (const f of flakes) {
      const dx = f.x - px,
        dy = f.y - py;
      const push = impulse * max(0, 1 - (dx * dx + dy * dy) / 6400);
      f.vx +=
        (wind * f.wind + 10 * sin(t * f.wind + f.phase) - f.vx) * dt * 1.7 +
        dx * push * dt * 5;
      f.vy += (f.speed - f.vy) * dt * 2 - push * dt * 80;
      f.x += f.vx * dt;
      const before = f.y;
      f.y += f.vy * dt;
      f.angle += f.spin * dt;
      if (f.x < -10) f.x = width + 9;
      if (f.x > width + 10) f.x = -9;
      const x = f.x - rim.x;
      if (x >= 0 && x <= rim.w) {
        const surface = rim.y + bank.surface(x);
        if (before <= surface && f.y >= surface && dt > 0) {
          if (min(x, rim.w - x) < radius && random() < 0.45) {
            f.vx = x < radius ? -38 : 38;
            f.x = x < radius ? rim.x - 2 : rim.x + rim.w + 2;
            continue;
          } else {
            if (options.accumulate)
              bank.deposit(x, min(0.35, 0.07 + f.size * 0.034));
            spawn(f);
            continue;
          }
        }
        if (f.y >= surface && f.y < rim.y + rim.h) {
          spawn(f);
          continue;
        }
      }
      if (f.y > height + 10) {
        spawn(f);
        continue;
      }
      const outside = clamp((Math.abs(f.x - width / 2) - rim.w * 0.4) / 90, 1);
      const clearance = clamp((rim.y - f.y - 20) / 50, 1);
      const quiet = empty
        ? 0.86 * max(0, 1 - Math.abs(f.y - rim.y + 90) / 100)
        : 0.87;
      ctx.globalAlpha =
        f.opacity *
        (f.y >= rim.y + rim.h ? clamp((f.y - rim.y - rim.h) / 36, 1) : 1) *
        (1 - quiet * (1 - outside) * clearance) *
        clamp((f.y - 32) / 54, 1);
      const c = cos(f.angle) * scale,
        s = sin(f.angle) * scale;
      const tilt = 0.8 + 0.2 * sin(t * 1.6 + f.phase);
      ctx.setTransform(c, s, -s * tilt, c * tilt, f.x * scale, f.y * scale);
      ctx.drawImage(f.image, -f.size / 2, -f.size / 2, f.size, f.size);
    }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    for (let i = powder.length - 1; i >= 0; i--) {
      const p = powder[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.vy += 230 * dt;
      p.y += p.vy * dt;
      if (p.life <= 0 || p.y >= rim.y) {
        powder.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = p.life * 2;
      ctx.drawImage(sprites[0], p.x, p.y, 2, 2);
    }
    ctx.globalAlpha = 1;
    impulse *= Math.exp(-dt * 5);
  }
  function brush(e) {
    if (!rim || still || !options.accumulate) return;
    const box = canvas.getBoundingClientRect();
    const x = e.clientX - box.left,
      y = e.clientY - box.top;
    if (Math.abs(y - rim.y) > 100) return;
    const direction = Math.sign(x - px);
    const travel = Math.hypot(x - px, y - py);
    px = x;
    py = y;
    impulse = min(1, travel / 8);
    const local = x - rim.x;
    if (
      local > 0 &&
      local < rim.w &&
      y >= rim.y - 21 &&
      y <= rim.y + 3 &&
      travel > 1
    ) {
      const surface = bank.surface(local);
      if (surface < -1 && powder.length < 24) {
        powder.push({
          x,
          y: rim.y + surface,
          vx: direction * between(12, 65),
          vy: between(-58, -18),
          life: 0.34,
        });
      }
      bank.deposit(local, -min(0.45, travel * 0.06));
    }
  }
  // Touch hit testing can snap a rim swipe to the nearby editable field.
  // Only claim horizontal gestures that started outside, on the snow itself.
  function beginSwipe(event) {
    endSwipe();
    if (still || !options.accumulate || !rim || event.touches.length !== 1)
      return;
    const start = event.touches[0];
    const rect = element.getBoundingClientRect();
    if (
      start.clientY >= rect.top ||
      start.clientY < rect.top - 20 ||
      start.clientX < rect.left ||
      start.clientX > rect.right - 44
    )
      return;
    function move(e) {
      const finger = e.touches[0];
      if (
        e.touches.length !== 1 ||
        Math.abs(finger.clientY - start.clientY) >
          Math.abs(finger.clientX - start.clientX)
      ) {
        endSwipe();
        return;
      }
      if (e.cancelable) e.preventDefault();
    }
    main.addEventListener("touchmove", move, { passive: false });
    endSwipe = () => main.removeEventListener("touchmove", move);
  }
  let endSwipe = () => {};
  const finish = () => endSwipe();
  main.addEventListener("touchstart", beginSwipe, { passive: true });
  main.addEventListener("touchend", finish);
  main.addEventListener("touchcancel", finish);
  function schedule() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function resume() {
    cancelAnimationFrame(frame);
    frame = 0;
    last = performance.now();
    schedule();
  }
  const observer = new ResizeObserver(schedule);
  observer.observe(main);
  main.addEventListener("pointermove", brush, { passive: true });
  document.addEventListener("visibilitychange", resume);
  resume();
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    endSwipe();
    main.removeEventListener("touchstart", beginSwipe);
    main.removeEventListener("touchend", finish);
    main.removeEventListener("touchcancel", finish);
    main.removeEventListener("pointermove", brush);
    document.removeEventListener("visibilitychange", resume);
  };
}
