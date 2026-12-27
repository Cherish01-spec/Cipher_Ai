import { memo, useEffect, useRef, useState } from "react";
import { CloudSun, CalendarDays, Check } from "lucide-react";
import {
  calendars,
  events,
  regionOf,
  themes,
  schedule,
  enabledEvent,
} from "./calendar";
import { landscape, particles, paint } from "./paint";
import { whenReady } from "./subjects";
import { sprite } from "../chat/snow";

const Thumbnail = memo(function Thumbnail({ id }) {
  const ref = useRef(null);
  useEffect(() => {
    const g = ref.current.getContext("2d");
    if (!g) return;
    const scene = themes[id],
      w = 640,
      h = 288;
    const options = {
      base: id,
      thumbnail: true,
      environment: true,
      lighting: true,
      daylight: { current: { solar: id, light: 1, night: id === "night" } },
    };
    const flakes = scene.kind === "snow" ? sprite(3) : null;
    function render() {
      g.clearRect(0, 0, w, h);
      landscape(g, w, h, 1, id, scene, options);
      if (flakes) {
        for (let i = 0; i < 75; i++) {
          const size = i % 7 ? Math.random() * 10 + 3 : 24;
          g.drawImage(flakes, Math.random() * w, Math.random() * h, size, size);
        }
      } else
        paint(
          g,
          w,
          h,
          1,
          scene,
          particles(scene, Math.min(105, scene.count)),
          true,
        );
    }
    let cleanup;
    const draw = () => {
      cleanup = whenReady(id, render);
      render();
    };
    if (!window.IntersectionObserver) {
      draw();
      return cleanup;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        draw();
      },
      { rootMargin: "80px" },
    );
    observer.observe(g.canvas);
    return () => {
      observer.disconnect();
      cleanup?.();
    };
  }, [id]);
  return <canvas width="640" height="288" aria-hidden="true" ref={ref} />;
});
const zones = [
  ...new Set([
    "UTC",
    "Asia/Kolkata",
    ...(Intl.supportedValuesOf?.("timeZone") || []),
  ]),
];
function Preview({ sky, close }) {
  const [date, set] = useState("");
  const [id, choose] = useState("republic");
  const resolved = date
    ? schedule(sky.p, Date.parse(date)).automatic || "neutral"
    : id;
  return (
    <details>
      <summary>Developer preview</summary>
      <label>
        Scene
        <select
          value={id}
          disabled={!!date}
          onChange={(e) => choose(e.target.value)}
        >
          {Object.entries(themes).map(([key, x]) => (
            <option key={key} value={key}>
              {x.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Calendar date
        <input type="date" value={date} onChange={(e) => set(e.target.value)} />
      </label>
      <button
        onClick={() => {
          sky.previewTheme(resolved);
          close();
        }}
      >
        Preview {themes[resolved].name}
      </button>
    </details>
  );
}
export default function AtmosphereSettings({ sky, close }) {
  const { active, p, calendar, scene, weather, systemMotion, update } = sky;

  const next = calendar.upcoming.find((item) => events[item.id]);
  const region = regionOf(p);
  const meta = themes[active];
  function toggle(label, value, onChange, disabled = false) {
    return (
      <label key={label}>
        {label}
        <input
          type="checkbox"
          role="switch"
          checked={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
        />
      </label>
    );
  }
  return (
    <div className="sky-settings">
      <header>
        {meta && <Thumbnail id={active} />}
        <div>
          <strong>
            {meta
              ? meta.subtitle === "Local weather"
                ? meta.name
                : meta.subtitle
              : "Atmosphere hidden"}
          </strong>
          <small>
            {meta
              ? meta.subtitle === "Local weather"
                ? scene.reason
                : meta.name + " \u00b7 " + meta.description
              : "Use the button above the composer to show effects."}
          </small>
          {sky.personal && (
            <button className="sky-reset" onClick={() => sky.applyTheme(null)}>
              Use live schedule
            </button>
          )}
        </div>
      </header>
      <details>
        <summary>Calendar &amp; events</summary>
        <div className="sky-report">
          <CloudSun size={18} />
          <div>
            Local weather ·{" "}
            {weather.data ? themes[weather.data.sky].name : weather.status}
            <small>
              {weather.data && weather.status === "Unavailable"
                ? "Last known conditions · "
                : ""}
              Location is optional. Only coordinates rounded to 0.1° go through
              Cipher to{" "}
              <a
                href="https://open-meteo.com/"
                target="_blank"
                rel="noreferrer"
              >
                Open-Meteo
              </a>
              . Updated every 30 minutes.
            </small>
          </div>
        </div>
        {toggle("Use local weather", p.weather, (v) => update({ weather: v }))}
        <div className="sky-report">
          <CalendarDays size={18} />
          <div>
            {region} ·{" "}
            {p.zone || Intl.DateTimeFormat().resolvedOptions().timeZone}
            <small>
              {next
                ? "Up next · " +
                  themes[next.id].name +
                  " · " +
                  new Date(next.start).toLocaleDateString(undefined, {
                    timeZone: "UTC",
                    day: "numeric",
                    month: "short",
                  })
                : "No upcoming events"}
            </small>
          </div>
        </div>

        {Object.entries({ region: Object.keys(calendars), zone: zones }).map(
          ([key, list]) => (
            <label key={key}>
              {key === "zone" ? "Time zone" : "Region"}
              <select
                value={p[key]}
                onChange={(e) => update({ [key]: e.target.value })}
              >
                <option value="">Device default</option>
                {list.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          ),
        )}
        {Object.keys(events).map((id) =>
          toggle(themes[id].name, enabledEvent(p, id), (v) =>
            update({ events: { ...p.events, [id]: v } }),
          ),
        )}
      </details>
      <details>
        <summary>Motion, lighting &amp; sound</summary>
        <label>
          Intensity · {p.intensity}%
          <input
            type="range"
            min="10"
            max="100"
            value={p.intensity}

            onChange={(e) => update({ intensity: +e.target.value })}
          />
        </label>
        {toggle(
          systemMotion ? "Reduce motion (system)" : "Reduce motion",
          systemMotion || p.reduced,
          (v) => update({ reduced: v }),
          systemMotion,
        )}
        {Object.entries({
          density: "Particle density",
          speed: "Animation speed",
        }).map(([key, label]) => (
          <label key={key}>
            {label} &middot; {p[key]}%
            <input
              type="range"

              min={key === "speed" ? 10 : 0}
              max={key === "speed" ? 160 : 100}
              value={p[key]}
              onChange={(e) => update({ [key]: +e.target.value })}
            />
          </label>
        ))}
        {Object.entries({
          lighting: "Ambient lighting",
          environment: "Environmental details",
          economy: "Low power",
          accumulate: "Snow accumulation",
          sound: "Ambient sound",
        }).map(([k, label]) => toggle(label, p[k], (v) => update({ [k]: v })))}
        {p.sound && (
          <label>
            Volume &middot; {p.volume}%
            <input
              type="range"
              min="0"
              max="100"
              value={p.volume}
              onChange={(e) => update({ volume: +e.target.value })}
            />
          </label>
        )}
      </details>
      <p>
        Choose a scene to preview it. Apply keeps it just for you until you sign
        out.
      </p>
      {[
        "Weather effects",
        "Seasons",
        "Festivals & Events",
        "Special Atmospheres",
      ].map((group) => (
        <div key={group}>
          <h4>{group}</h4>
          <div className="sky-grid">
            {Object.entries(themes)
              .filter(
                ([id, x]) =>
                  id !== "neutral" &&
                  (x.subtitle === "Local weather"
                    ? "Weather effects"
                    : x.category) === group,
              )
              .map(([id, x]) => (
                <button
                  key={id}
                  aria-label={"Preview " + x.name}
                  aria-pressed={active === id}
                  onClick={() => {
                    sky.previewTheme(id);
                    close();
                  }}
                >
                  <Thumbnail id={id} />
                  {active === id && <Check size={18} />}
                  <strong>{x.name}</strong>
                  {group === "Weather effects" ? (
                    <small>Simulated weather</small>
                  ) : (
                    <>
                      <small>{x.subtitle}</small>
                      <small>{x.description}</small>
                    </>
                  )}
                </button>
              ))}
          </div>
        </div>
      ))}
      {import.meta.env.DEV && <Preview sky={sky} close={close} />}
    </div>
  );
}
