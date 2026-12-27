import { personalSceneKey } from "../../utils/storage";
import { rumble } from "./storm";
import { useRef } from "react";
import { useWeather, resolveSky } from "./weather";
import { useEffect, useState, useMemo } from "react";
import {
  events,
  calendars,
  defaults,
  dayAt,
  schedule,
  themes,
} from "./calendar";

const key = "cipher_atmosphere_v1";
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (!saved) return defaults;
    const p = { ...defaults };
    for (const name of Object.keys(defaults)) {
      const v = saved[name];
      if (typeof v === typeof p[name] && v !== null) p[name] = v;
    }

    p.volume = Math.min(100, Math.max(0, p.volume));

    if (!Object.hasOwn(calendars, p.region)) p.region = "";
    try {
      dayAt(Date.now(), p.zone);
    } catch {
      p.zone = "";
    }
    for (const name of ["speed", "intensity", "density"])
      p[name] = Math.min(
        name === "speed" ? 160 : 100,
        Math.max(name === "density" ? 0 : 10, p[name]),
      );
    return p;
  } catch {
    return defaults;
  }
}

export function useAtmosphere() {
  const [p, set] = useState(load);
  const [personal, setPersonal] = useState(() => {
    try {
      const id = sessionStorage.getItem(personalSceneKey);
      return Object.hasOwn(themes, id) ? id : null;
    } catch {
      return null;
    }
  });
  const [hidden, setHidden] = useState(false);
  function applyTheme(id) {
    setPersonal(id);
    setHidden(false);
    previewTheme(null);
    try {
      if (id) sessionStorage.setItem(personalSceneKey, id);
      else sessionStorage.removeItem(personalSceneKey);
    } catch {
      /* The current page still keeps the selection in memory. */
    }
  }
  const [preview, previewTheme] = useState(null);
  const [now, tick] = useState(() => Date.now());
  const [systemMotion, setMotion] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const day = useMemo(() => dayAt(now, p.zone), [now, p.zone]);
  const calendar = useMemo(() => schedule(p, day), [day, p]);
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => setMotion(media.matches);
    const refresh = () => {
      if (!document.hidden) tick(Date.now());
    };
    const timer = setInterval(refresh, 30000);
    media.addEventListener("change", change);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      media.removeEventListener("change", change);
    };
  }, []);
  function update(patch) {
    const next = { ...p, ...patch };
    set(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* Session only if storage is restricted. */
    }
  }
  const weather = useWeather(p.weather, now);
  const auto = resolveSky(p, calendar, weather.data, now);
  useEffect(() => {
    if (!preview) return;
    const timer = setTimeout(() => previewTheme(null), 60000);
    return () => clearTimeout(timer);
  }, [preview]);
  const demo = preview || personal;
  const scene = demo
    ? {
        reason: preview ? "Temporary preview" : "Personal theme",
        active: demo,
        base: demo,
        light: 1,
        solar: demo,
        night: demo === "night",
      }
    : auto;
  const active = hidden && !preview ? null : scene.active;
  const signal = useRef({ submissions: 0 });
  useSound(p.sound && active ? themes[scene.base].noise : 0, p.volume, signal);
  return {
    p,
    signal,
    update,
    preview,
    previewTheme,
    personal,
    applyTheme,
    setHidden,
    greetingEvent: events[demo] ? demo : calendar.event,
    active,
    calendar,
    weather,
    scene,
    still: systemMotion || p.reduced,
    systemMotion,
  };
}

// Very quiet filtered air or rain. Never start an audio context before a gesture.
function useSound(frequency, volume, signal) {
  useEffect(() => {
    if (!frequency || !window.AudioContext) return;
    const bus = signal.current;
    let audio;
    function start() {
      if (audio || document.hidden) return;
      audio = new AudioContext();
      const buffer = audio.createBuffer(
        1,
        audio.sampleRate * 4,
        audio.sampleRate,
      );
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const source = audio.createBufferSource(),
        filter = audio.createBiquadFilter(),
        gain = audio.createGain();
      source.buffer = buffer;
      source.loop = true;
      filter.type = "lowpass";
      filter.frequency.value = frequency;
      gain.gain.value = 0;
      gain.gain.linearRampToValueAtTime(0.042, audio.currentTime + 1);
      const master = audio.createGain();
      master.gain.value = volume / 100;
      master.connect(audio.destination);
      bus.thunder = (distance) => {
        if (audio.state === "running") rumble(audio, buffer, master, distance);
      };
      source.connect(filter).connect(gain).connect(master);
      source.start();
    }
    function resume() {
      start();
      if (audio?.state === "suspended") audio.resume().catch(() => {});
    }
    function visibility() {
      if (document.hidden) audio?.suspend();
      else resume();
    }
    if (navigator.userActivation?.hasBeenActive) start();
    window.addEventListener("pointerdown", resume);
    window.addEventListener("keydown", resume);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("pointerdown", resume);
      window.removeEventListener("keydown", resume);
      document.removeEventListener("visibilitychange", visibility);
      bus.thunder = null;
      audio?.close();
    };
  }, [frequency, volume, signal]);
}
