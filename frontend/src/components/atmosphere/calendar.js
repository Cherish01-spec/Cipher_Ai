// Each start is inclusive until the next local calendar boundary.
export const calendars = {
  India: {
    101: "winter",
    201: "spring",
    401: "summer",
    601: "monsoon",
    1001: "autumn",
    1201: "winter",
  },
  "India (southeast)": {
    101: "winter",
    201: "spring",
    401: "summer",
    1001: "monsoon",
  },
  Northern: {
    101: "winter",
    301: "spring",
    601: "summer",
    901: "autumn",
    1201: "winter",
  },
  Southern: {
    101: "summer",
    301: "autumn",
    601: "winter",
    901: "spring",
    1201: "summer",
  },
  Tropical: {},
  "East Asia": {
    101: "winter",
    301: "spring",
    601: "summer",
    901: "autumn",
    1201: "winter",
  },
};

// Indian central government holidays. Update from each year's official list.
// https://ctb.rajbhasha.gov.in/pdf/holiday_list_2026.pdf
// https://surveyofindia.gov.in/documents/circulars/document-12720-SoIPP-List%20of%20Holidays-2027.pdf
// Eid al-Fitr may change with local moon sightings. Never extrapolate.
const observed = {
  2026: { lunar: 217, easter: 405, holi: 304, eid: 321, diwali: 1108 },
  2027: { lunar: 206, easter: 328, holi: 323, eid: 310, diwali: 1029 },
};
export const events = {
  lunar: { region: "East Asia", priority: 3 },
  easter: { optIn: true },
  newYear: { day: 101 },
  republic: { day: 126, region: "India" },
  valentine: { day: 214 },
  holi: { region: "India", priority: 3 },
  eid: { region: "India", priority: 3 },
  independence: { day: 815, region: "India" },
  halloween: { day: 1031 },
  diwali: { region: "India", priority: 4 },
  christmas: { day: 1224, duration: 3 },
};

const season = "Seasons",
  special = "Special Atmospheres",
  festival = "Festivals & Events";
function scene(
  name,
  subtitle,
  description,
  kind,
  colors,
  count,
  speed,
  noise,
  category = festival,
) {
  return {
    name,
    subtitle,
    description,
    kind,
    palette: colors.split(" "),
    count,
    speed,
    noise,
    category,
  };
}
export const themes = {
  lunar: scene(
    "Lunar New Year",
    "Lantern Sky",
    "Lanterns and fireworks.",
    "spark",
    "#ff6345 #ffcf7d",
    42,
    -15,
    390,
  ),
  easter: scene(
    "Easter",
    "Orchard Dawn",
    "Blossoms in morning light.",
    "petal",
    "#ffedc7 #ffe6fa",
    48,
    25,
    260,
  ),
  aurora: scene(
    "Aurora",
    "Northern Lights",
    "Artistic night sky, not a visibility forecast.",
    "star",
    "#d8fff4 #ffffff",
    165,
    0,
    240,
    special,
  ),
  neutral: scene(
    "Quiet sky",
    "Cipher AI",
    "Neutral background.",
    "still",
    "#ffffff #ffffff",
    0,
    0,
    0,
    special,
  ),
  ...Object.fromEntries(
    Object.entries({
      clear: "Clear sky",
      night: "Clear night",
      sunrise: "Sunrise",
      sunset: "Sunset",
      cloudy: "Cloud cover",
      fog: "Fog",
      rain: "Rain",
      heavy: "Heavy rain",
      storm: "Thunderstorm",
      snow: "Snow",
    }).map(([id, name]) => {
      const wet = ["rain", "heavy", "storm"].includes(id);
      return [
        id,
        scene(
          name,
          "Local weather",
          "Open-Meteo",
          wet
            ? "rain"
            : id === "snow"
              ? "snow"
              : id === "night"
                ? "star"
                : "still",
          "#c3d6e4 #f6fafa",
          wet
            ? id === "rain"
              ? 178
              : 328
            : id === "snow"
              ? 224
              : id === "night"
                ? 138
                : 0,
          wet ? (id === "rain" ? 390 : 620) : 0,
          wet ? 1450 : 350,
          special,
        ),
      ];
    }),
  ),
  winter: scene(
    "Winter",
    "Frozen Silence",
    "Crystals settle on the composer.",
    "snow",
    "#d6edff #ffffff",
    224,
    1,
    340,
    season,
  ),
  spring: scene(
    "Spring",
    "First Light",
    "Petals and pollen on a soft breeze.",
    "petal",
    "#ffc6cc #ffebc9 #cee3aa",
    60,
    28,
    630,
    season,
  ),
  summer: scene(
    "Summer",
    "Solstice",
    "Sunlit dust above a shimmering horizon.",
    "dust",
    "#ffd291 #fff3cf",
    86,
    -9,
    450,
    season,
  ),
  autumn: scene(
    "Autumn",
    "Falling Embers",
    "Copper leaves turn in drifting air.",
    "leaf",
    "#d88246 #f7bd68 #b54932",
    46,
    38,
    280,
    season,
  ),
  newYear: scene(
    "New Year",
    "Midnight Protocol",
    "Gold trails and distant fireworks.",
    "spark",
    "#f8cf83 #ffefd9",
    66,
    -16,
    500,
  ),
  valentine: scene(
    "Valentine’s Day",
    "Afterglow",
    "Rose petals against burgundy light.",
    "petal",
    "#a62748 #ffd9b6 #ba4862",
    21,
    24,
    380,
  ),
  holi: scene(
    "Holi",
    "Spectrum",
    "Fine pigment in translucent clouds.",
    "powder",
    "#e94497 #32c6c9 #ff913b #ffdb52 #71ae65",
    165,
    46,
    750,
  ),
  eid: scene(
    "Eid",
    "Crescent Night",
    "A gold crescent over a field of stars.",
    "star",
    "#ffdc96 #fff8e0",
    90,
    0,
    310,
  ),
  halloween: scene(
    "Halloween",
    "The Silent Presence",
    "Moonlit mist and drifting ash.",
    "ash",
    "#bcc4cf #e7e2d9",
    46,
    -11,
    180,
  ),
  diwali: scene(
    "Diwali",
    "Festival of Lights",
    "Lamp light, sparks and distant bursts.",
    "spark",
    "#ffad4b #ffe4a8",
    94,
    -29,
    710,
  ),
  christmas: scene(
    "Christmas",
    "Silent Night",
    "A sleigh crosses the snowy sky.",
    "snow",
    "#ffce89 #fff0dc",
    184,
    1,
    305,
  ),
  independence: scene(
    "Independence Day",
    "Tricolor Horizon",
    "The flag at first light.",
    "star",
    "#ff9933 #ffffff #44bd73",
    54,
    0,
    540,
  ),
  republic: scene(
    "Republic Day",
    "The Republic",
    "The flag in the wind.",
    "star",
    "#ff9933 #ffffff #44bd73",
    72,
    0,
    420,
  ),
  monsoon: scene(
    "Monsoon",
    "Rainfall",
    "Slanted rain, glass beads and distant lightning.",
    "rain",
    "#b9d5ea #edf8ff",
    190,
    390,
    1450,
    special,
  ),
};

export const defaults = {
  weather: false,
  zone: "",
  region: "",
  events: {},
  intensity: 85,
  density: 80,
  speed: 100,
  lighting: true,
  environment: true,
  accumulate: true,
  sound: false,
  volume: 35,
  reduced: false,
  economy: false,
};
export function regionOf(p) {
  const zone = p.zone || Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (p.region) return p.region;
  if (/^Asia\/(Shanghai|Hong_Kong|Seoul|Taipei|Macau)$/.test(zone))
    return "East Asia";
  if (/^Asia\/(Kolkata|Calcutta)$/.test(zone)) return "India";
  return /^(Australia\/|Pacific\/(Auckland|Fiji)|America\/(Sao_Paulo|Argentina\/|Santiago)|Africa\/Johannesburg)/.test(
    zone,
  )
    ? "Southern"
    : "Northern";
}
export function dayAt(now, zone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: zone || undefined,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(now);
  const { year, month, day } = Object.fromEntries(
    parts.map((p) => [p.type, +p.value]),
  );
  return Date.UTC(year, month - 1, day);
}
const dayMs = 86400000;
export function enabledEvent(p, id) {
  const event = events[id],
    region = regionOf(p);
  return (
    p.events[id] ??
    (!event.optIn &&
      (!event.region ||
        event.region === region ||
        (event.region === "India" && region === "India (southeast)")))
  );
}
export function schedule(p, day) {
  const date = new Date(day),
    year = date.getUTCFullYear(),
    region = regionOf(p);
  const md = (date.getUTCMonth() + 1) * 100 + date.getUTCDate();
  const season = Object.entries(calendars[region])
    .filter(([start]) => +start <= md)
    .at(-1)?.[1];
  let winner,
    rank = -1;
  const upcoming = [];
  for (const [id, event] of Object.entries(events)) {
    const choice = p.events[id];
    if (!enabledEvent(p, id)) continue;
    for (const y of [year - 1, year, year + 1]) {
      const when = event.day || observed[y]?.[id];
      if (!when) continue;
      const start = Date.UTC(y, Math.floor(when / 100) - 1, when % 100);
      if (start > day && start <= day + 366 * dayMs)
        upcoming.push({ id, start });
      const score = (choice === true ? 100 : 0) + (event.priority || 1);
      if (
        start <= day &&
        day < start + (event.duration || 1) * dayMs &&
        score > rank
      ) {
        winner = id;
        rank = score;
      }
    }
  }
  for (const y of [year, year + 1]) {
    let prev = Object.values(calendars[region]).at(-1);
    for (const [key, id] of Object.entries(calendars[region])) {
      const start = Date.UTC(y, Math.floor(+key / 100) - 1, +key % 100);
      if (id !== prev && start > day && start <= day + 366 * dayMs)
        upcoming.push({ id, start });
      prev = id;
    }
  }
  const automatic = winner || season || null;
  return {
    automatic,
    event: winner,
    season,
    upcoming: upcoming.sort((a, b) => a.start - b.start),
  };
}
