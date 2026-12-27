import { sunAt } from "./physics";
import { useEffect, useState } from "react";
import { request } from "../../api/client";

export function useWeather(enabled, now) {
  const [reading, set] = useState(null);
  const [status, report] = useState("Checking");
  useEffect(() => {
    if (!enabled) {
      return;
    }
    let timer,
      next = 0,
      running = false;
    const abort = new AbortController();
    function finish(state, delay, data) {
      if (abort.signal.aborted) return;
      running = false;
      report(state);
      set((old) => data || (state === "Unavailable" ? old : null));
      next = Date.now() + delay;
      timer = setTimeout(refresh, delay);
    }
    function refresh() {
      if (
        document.hidden ||
        running ||
        Date.now() < next ||
        abort.signal.aborted
      )
        return;
      clearTimeout(timer);
      running = true;
      if (!navigator.geolocation) {
        finish("Unsupported", 3600000);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        async ({ coords }) => {
          if (abort.signal.aborted) return;
          const controller = new AbortController();
          const cancel = () => controller.abort();
          abort.signal.addEventListener("abort", cancel);
          const timeout = setTimeout(cancel, 12000);
          try {
            const data = await request("/chat/weather", {
              method: "POST",
              signal: controller.signal,
              body: {
                latitude: +coords.latitude.toFixed(1),
                longitude: +coords.longitude.toFixed(1),
              },
            });
            finish("Updated", 1800000, {
              ...data,
              cell: {
                latitude: +coords.latitude.toFixed(1),
                longitude: +coords.longitude.toFixed(1),
              },
            });
          } catch {
            finish("Unavailable", 900000);
          } finally {
            clearTimeout(timeout);
            abort.signal.removeEventListener("abort", cancel);
          }
        },
        (error) =>
          finish(
            error.code === 1 ? "Permission denied" : "No location",
            1800000,
          ),
        { enableHighAccuracy: false, maximumAge: 900000, timeout: 10000 },
      );
    }
    timer = setTimeout(refresh, 0);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      abort.abort();
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [enabled]);
  const valid = enabled && reading && now / 1000 - reading.observed < 3600;
  return {
    data: valid ? reading : null,
    status: !enabled
      ? "Off"
      : status === "Updated" && !valid
        ? "Expired"
        : status,
  };
}
export function resolveSky(p, calendar, weather, now) {
  const hour = +new Intl.DateTimeFormat("en-GB", {
    timeZone: p.zone || undefined,
    hour: "2-digit",
    hourCycle: "h23",
  }).format(now);
  const { event, season } = calendar;
  let light = 0,
    solar = null;
  if (weather) {
    const position = weather.cell && sunAt(now, weather.cell);
    for (const key of ["sunrise", "sunset"]) {
      // Prefer provider epochs. Polar days and nights have no crossing.
      const times = weather[key]?.filter(Boolean) || [];
      if (!times.length && position?.[key]) times.push(position[key] / 1000);
      for (const instant of times) {
        if (!instant) continue;
        const strength = 1 - Math.abs(now / 1000 - instant) / 2100;
        if (strength > light) {
          light = strength;
          solar = key;
        }
      }
    }
  }
  const sky =
    weather?.sky === "clear"
      ? solar || (weather.day ? "clear" : "night")
      : weather?.sky;
  const ambient =
    !p.weather && (hour >= 22 || hour < 4) && (!season || season === "winter")
      ? "aurora"
      : null;
  const active =
    event || sky || (p.weather ? "neutral" : ambient || season || "neutral");
  const compatible = [
    "rain",
    "heavy",
    "storm",
    "snow",
    "fog",
    "cloudy",
    "night",
  ];
  const base =
    event && event !== "christmas" && compatible.includes(sky) ? sky : active;
  const reason = event
    ? "Regional event calendar"
    : sky
      ? "Local weather from Open-Meteo"
      : active === "neutral"
        ? "No current conditions"
        : ambient
          ? "Artistic night sky · no visibility forecast"
          : "Seasonal ambience · not live weather";
  return {
    active,
    base,
    reading: weather,
    reason,
    light,
    solar,
    night: weather ? !weather.day : hour < 6 || hour >= 19,
  };
}
