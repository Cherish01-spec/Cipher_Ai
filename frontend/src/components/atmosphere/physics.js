// Screen-space parameters. Speeds are CSS pixels/s, accelerations px/s²,
// durations seconds, densities dimensionless. These are artistic settings.
export const physics = {
  rain: {
    drag: 4.3,
    wind: 12,
    gust: 21,
    gravity: 570,
    sprayLife: 0.68,
    exposure: 0.017,
  },
  air: { cloud: 1.45, fog: 1.2, storm: 2.3, drift: 0.012 },
  sky: { horizon: 0.3, haze: 0.76, opticalDepth: 0.16, sunRadius: 0.021 },
  storm: {
    interval: 7,
    jitter: 5,
    cooldown: 2,
    decay: 0.19,
    echo: 0.38,
    soundSpeed: 343,
    nearMetres: 360,
    rangeMetres: 780,
  },
  transitionMs: 2600,
};
export function seeded(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
// NOAA fractional-year approximation. UTC minutes + longitude are equivalent
// to local civil minutes minus the UTC offset, including across DST changes.
// https://gml.noaa.gov/grad/solcalc/solareqns.PDF
const { PI, sin, cos, asin, acos, atan2, tan } = Math,
  rad = PI / 180;
export function sunAt(ms, { latitude, longitude }) {
  const year = new Date(ms).getUTCFullYear(),
    start = Date.UTC(year, 0),
    end = Date.UTC(year + 1, 0);
  const gamma = (2 * PI * (ms - start - 43200000)) / (end - start);
  const eq =
    229.18 *
    (0.000075 +
      0.001868 * cos(gamma) -
      0.032077 * sin(gamma) -
      0.014615 * cos(2 * gamma) -
      0.040849 * sin(2 * gamma));
  const dec =
    0.006918 -
    0.399912 * cos(gamma) +
    0.070257 * sin(gamma) -
    0.006758 * cos(2 * gamma) +
    0.000907 * sin(2 * gamma) -
    0.002697 * cos(3 * gamma) +
    0.00148 * sin(3 * gamma);
  const lat = latitude * rad;
  const day = 86400000;
  const noon =
    Math.floor((ms + (4 * longitude + eq) * 60000) / day) * day +
    (720 - 4 * longitude - eq) * 60000;
  const hour = ((ms - noon) / day) * 2 * PI;
  const altitude =
    asin(
      Math.min(
        1,
        Math.max(-1, sin(lat) * sin(dec) + cos(lat) * cos(dec) * cos(hour)),
      ),
    ) / rad;
  const azimuth =
    (180 + atan2(sin(hour), cos(hour) * sin(lat) - tan(dec) * cos(lat)) / rad) %
    360;
  const span =
    (acos((cos(90.833 * rad) - sin(lat) * sin(dec)) / (cos(lat) * cos(dec))) /
      rad) *
    240000;
  return {
    altitude,
    azimuth,
    sunrise: Number.isFinite(span) ? noon - span : null,
    sunset: Number.isFinite(span) ? noon + span : null,
  };
}
