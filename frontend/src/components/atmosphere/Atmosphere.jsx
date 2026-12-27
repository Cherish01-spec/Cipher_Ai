import { physics } from "./physics";
import { whenReady } from "./subjects";
import { useEffect, useRef, useLayoutEffect, useMemo } from "react";
import { CloudMoon, Snowflake } from "lucide-react";
import { themes } from "./calendar";
import { startSnow } from "../chat/snow";
import { startWeather } from "./paint";
import "./atmosphere.css";

function Layer({
  id,
  base,
  night,
  light,
  solar,
  reading,
  signal,
  preview,
  field,
  options,
  still,
}) {
  const canvas = useRef(null);
  const previous = useRef(null);
  const last = useRef(null);
  const { speed, density, economy, lighting, environment, accumulate } =
    options;
  const daylight = useRef(null);
  useLayoutEffect(() => {
    daylight.current = { light, solar, night, reading };
  });
  const rendering = useMemo(
    () => ({
      speed,
      density,
      economy,
      lighting,
      environment,
      accumulate,
      daylight,
      signal,
      preview,
      id,
      base,
    }),
    [
      speed,
      density,
      economy,
      lighting,
      environment,
      accumulate,
      id,
      base,
      signal,
      preview,
    ],
  );

  // Keep at most one live simulation. Carry the outgoing frame across the cut
  // without leaving old collision handlers or animation loops running.
  useLayoutEffect(() => {
    const node = canvas.current,
      snapshot = previous.current;
    const ctx = node.getContext("2d");
    if (!ctx) return;
    if (still)
      snapshot.getAnimations?.().forEach((animation) => animation.cancel());
    const identity = id + ":" + base + ":" + preview;
    if (last.current !== identity) {
      const old = snapshot.getContext("2d");
      snapshot.getAnimations?.().forEach((animation) => animation.cancel());
      if (old && last.current && !still) {
        snapshot.width = node.width;
        snapshot.height = node.height;
        old.drawImage(node, 0, 0);
        snapshot.animate?.(
          [
            {
              opacity: getComputedStyle(node).opacity,
              transform: "translateY(0)",
            },
            { opacity: 0, transform: "translateY(6px)" },
          ],
          {
            duration: preview ? 110 : physics.transitionMs,
            easing: "ease-out",
          },
        );
      }
      node.getAnimations?.().forEach((animation) => animation.cancel());
      node.animate?.([{ opacity: 0 }, { opacity: 1 }], {
        duration: still || preview ? 110 : physics.transitionMs,
        easing: "cubic-bezier(.26,.46,.28,1)",
      });
      last.current = identity;
    }
    const scene = themes[base];
    const run = () =>
      scene.kind === "snow"
        ? startSnow(node, ctx, field, id, scene, rendering, still)
        : startWeather(node, ctx, id, scene, rendering, still, field);
    let stop;
    const start = () => {
      stop?.();
      stop = run();
    };
    const dispose = whenReady(id, () => {
      if (still) start();
    });
    start();
    return () => {
      dispose?.();
      stop?.();
    };
  }, [id, base, field, rendering, still, preview]);
  return (
    <div
      className="sky-stage"
      aria-hidden="true"
      style={{ opacity: options.intensity / 100 }}
    >
      <canvas className="snowfall" ref={previous} style={{ opacity: 0 }} />
      <canvas
        className="snowfall"
        ref={canvas}
        data-scene={id}
        data-base={base}
      />
    </div>
  );
}

export default function Atmosphere({ field, sky }) {
  const { active, preview, previewTheme, p, setHidden, scene, weather, still } =
    sky;
  const snow = themes[scene.base].kind === "snow";
  const density =
    !preview && !sky.personal && snow && weather.data?.sky === "snow"
      ? Math.min(100, 45 + weather.data.snowfall * 55)
      : p.density;
  const Icon = snow ? Snowflake : CloudMoon;
  const label = (active ? "Hide " : "Show ") + (snow ? "snow" : "atmosphere");
  useEffect(() => {
    if (!preview) return;
    const cancel = (e) => {
      if (
        e.key === "Escape" &&
        !document.querySelector("dialog[open], :popover-open")
      )
        previewTheme(null);
    };
    window.addEventListener("keydown", cancel);
    return () => window.removeEventListener("keydown", cancel);
  }, [preview, previewTheme]);
  return (
    <>
      {active && (
        <Layer
          id={active}
          {...scene}
          signal={sky.signal}
          preview={!!preview}
          options={{ ...p, density }}
          still={still}
          field={field}
        />
      )}
      <div className="snow-control">
        {active && snow && p.accumulate && !still && (
          <div className="snow-brush" aria-hidden="true" />
        )}
        {!preview && (
          <button
            type="button"
            aria-pressed={!!active}
            aria-label={label}
            title={label}
            onClick={() => {
              setHidden(!!active);
            }}
          >
            <Icon size={19} />
          </button>
        )}
      </div>
      {preview && (
        <div
          className="sky-preview"
          role="group"
          aria-label="Atmosphere preview"
        >
          <span role="status">Preview · {themes[preview].name}</span>
          <button autoFocus onClick={() => previewTheme(null)}>
            Cancel
          </button>
          <button onClick={() => sky.applyTheme(preview)}>Apply</button>
        </div>
      )}
    </>
  );
}
