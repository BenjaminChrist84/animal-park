// Day and night on the island: maps a moment in time to the sun, the moon and
// the colours of sky and light. Pure functions without Three.js, so they can be tested.
//
// The sun follows an approximate solar formula (NOAA) for a fixed latitude, so
// sunrise and sunset shift with the seasons. No geolocation is asked for: the
// longitude defaults to the meridian of the device's standard time zone.
// Colours are sRGB hex numbers.

const DEG = Math.PI / 180;
const DAY_MS = 86400000;

// Between southern Sweden and northern Germany.
export const DEFAULT_LATITUDE = 57;

const SYNODIC_MONTH = 29.530588853;
// A known new moon: 2000-01-06 18:14 UTC.
const KNOWN_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);

export function smoothstep(edge0, edge1, x) {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Longitude (degrees east) of the device's standard time zone, without summer time.
export function standardMeridian(date) {
  const year = date.getFullYear();
  const offset = Math.max(new Date(year, 0, 1).getTimezoneOffset(), new Date(year, 6, 1).getTimezoneOffset());
  return -offset / 4;
}

// Elevation and azimuth (degrees; azimuth from north, clockwise) of a body
// with the given declination and hour angle.
function horizontal(latitude, declination, hourAngle) {
  const lat = latitude * DEG;
  const sinElevation = Math.sin(lat) * Math.sin(declination) + Math.cos(lat) * Math.cos(declination) * Math.cos(hourAngle);
  const elevation = Math.asin(Math.max(-1, Math.min(1, sinElevation)));
  const fromSouth = Math.atan2(Math.sin(hourAngle), Math.cos(hourAngle) * Math.sin(lat) - Math.tan(declination) * Math.cos(lat));
  const azimuth = (fromSouth / DEG + 180 + 360) % 360;
  return { elevation: elevation / DEG, azimuth };
}

// Sun declination (radians) and hour angle (radians, 0 at solar noon).
export function sunAngles(date, longitude) {
  const start = Date.UTC(date.getUTCFullYear(), 0, 1);
  const days = (date.getTime() - start) / DAY_MS;
  const gamma = (2 * Math.PI / 365) * (days - 0.5);
  const equationOfTime =
    229.18 * (0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma) - 0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma));
  const declination =
    0.006918 - 0.399912 * Math.cos(gamma) + 0.070257 * Math.sin(gamma) - 0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) - 0.002697 * Math.cos(3 * gamma) + 0.00148 * Math.sin(3 * gamma);
  const utcMinutes = date.getUTCHours() * 60 + date.getUTCMinutes() + date.getUTCSeconds() / 60;
  const solarMinutes = utcMinutes + equationOfTime + 4 * longitude;
  const hourAngle = (solarMinutes / 4 - 180) * DEG;
  return { declination, hourAngle };
}

// Moon phase 0..1: 0 new moon, 0.25 first quarter, 0.5 full moon, 0.75 last quarter.
export function moonPhase(date) {
  const lunations = (date.getTime() - KNOWN_NEW_MOON) / DAY_MS / SYNODIC_MONTH;
  return lunations - Math.floor(lunations);
}

// --- Colours ------------------------------------------------------------------

function lerpHex(a, b, t) {
  const channel = (shift) => {
    const from = (a >> shift) & 0xff;
    const to = (b >> shift) & 0xff;
    return Math.round(from + (to - from) * t) << shift;
  };
  return channel(16) | channel(8) | channel(0);
}

// Interpolates a value along keyframes [[sunElevation, value], ...].
function along(keys, elevation, lerp = (a, b, t) => a + (b - a) * t) {
  if (elevation <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [e1, v1] = keys[i];
    if (elevation <= e1) {
      const [e0, v0] = keys[i - 1];
      return lerp(v0, v1, (elevation - e0) / (e1 - e0));
    }
  }
  return keys[keys.length - 1][1];
}
const colorAlong = (keys, elevation) => along(keys, elevation, lerpHex);

// Keyframes over the sun elevation in degrees. The night stays readable for children.
const SKY_ZENITH = [[-16, 0x0b1636], [-8, 0x1a2a5e], [-3, 0x33468c], [0, 0x4a6cb5], [5, 0x5a98dc], [12, 0x5bb8f5]];
const SKY_HORIZON = [[-16, 0x1a2a55], [-8, 0x3a3f7c], [-3, 0xd9816f], [0, 0xffa06a], [5, 0xffd0a0], [12, 0xd4efff]];
const SUN_COLOR = [[0, 0xff8040], [5, 0xffb870], [14, 0xfff0d6]];
const SUN_INTENSITY = [[-3, 0], [1, 0.7], [8, 1.7], [20, 2.3]];
const HEMI_SKY = [[-16, 0x5a6fb0], [-6, 0x7078b8], [0, 0xffc0a0], [10, 0xe4f4ff]];
const HEMI_GROUND = [[-16, 0x223448], [-2, 0x5a6a58], [10, 0x8fae6a]];
const HEMI_INTENSITY = [[-16, 0.85], [-6, 0.9], [0, 1.15], [10, 1.5]];
const CLOUD_GLOW = [[-16, 0x141d3c], [-6, 0x4a4a80], [-2, 0xe08a8a], [2, 0xffa47a], [7, 0xffdcc0], [14, 0xdde8f0]];
const MOON_COLOR = 0xa9c2ff;

function phaseName(elevation, morning) {
  if (elevation < -8) return 'night';
  if (elevation < 0) return morning ? 'dawn' : 'dusk';
  if (elevation < 8) return 'golden';
  return 'day';
}

// Everything the island needs to know about the light at `date`.
export function computeDaylight(date, { latitude = DEFAULT_LATITUDE, longitude = standardMeridian(date) } = {}) {
  const { declination, hourAngle } = sunAngles(date, longitude);
  const sun = horizontal(latitude, declination, hourAngle);
  const elevation = sun.elevation;

  // The moon trails the sun by its phase: new moon rises with the sun,
  // full moon rises at sunset. Its declination mirrors the sun's at full moon.
  const phase = moonPhase(date);
  const moonDeclination = declination * Math.cos(2 * Math.PI * phase);
  const moon = horizontal(latitude, moonDeclination, hourAngle - 2 * Math.PI * phase);
  const moonIllumination = (1 - Math.cos(2 * Math.PI * phase)) / 2;

  const darkness = 1 - smoothstep(-8, -3, elevation);
  const moonUp = smoothstep(-2, 8, moon.elevation);

  return {
    sunElevation: elevation,
    sunAzimuth: sun.azimuth,
    moonElevation: moon.elevation,
    moonAzimuth: moon.azimuth,
    moonPhase: phase,
    moonIllumination,
    phase: phaseName(elevation, Math.sin(hourAngle) < 0),
    // 0 = lamps off, 1 = all lamps on. They switch on around sunset.
    lightsOn: 1 - smoothstep(-4, 3, elevation),
    stars: 1 - smoothstep(-11, -3, elevation),
    // Warm glow of the sky around the sun at sunrise and sunset.
    sunGlow: smoothstep(-8, -1, elevation) * (1 - smoothstep(5, 16, elevation)),
    sunVisible: smoothstep(-2, 1, elevation),
    skyZenith: colorAlong(SKY_ZENITH, elevation),
    skyHorizon: colorAlong(SKY_HORIZON, elevation),
    sunColor: colorAlong(SUN_COLOR, elevation),
    sunIntensity: along(SUN_INTENSITY, elevation),
    moonColor: MOON_COLOR,
    moonIntensity: 0.75 * darkness * moonUp * (0.4 + 0.6 * moonIllumination),
    hemisphereSky: colorAlong(HEMI_SKY, elevation),
    hemisphereGround: colorAlong(HEMI_GROUND, elevation),
    hemisphereIntensity: along(HEMI_INTENSITY, elevation),
    cloudGlow: colorAlong(CLOUD_GLOW, elevation),
  };
}

// Direction (unit vector) towards a body in world space: north is -z, east is +x, up is +y.
export function directionOf(elevation, azimuth) {
  const e = elevation * DEG;
  const a = azimuth * DEG;
  return { x: Math.cos(e) * Math.sin(a), y: Math.sin(e), z: -Math.cos(e) * Math.cos(a) };
}

// A clock for the island. For debugging, the URL can override the time:
//   ?time=21:30            today at 21:30 (device-local time)
//   ?date=2026-06-21       that day, at the current time
//   ?speed=600             time runs 600 times as fast (a day in 2.4 minutes)
// The overridden clock runs on from the given moment.
export function createClock(search = '', now = () => new Date()) {
  const params = new URLSearchParams(search);
  const time = /^(\d{1,2}):(\d{2})$/.exec(params.get('time') ?? '');
  const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(params.get('date') ?? '');
  const speed = Number(params.get('speed')) || 1;
  if (!time && !day && speed === 1) return { now, overridden: false, speed };

  const start = now();
  const base = new Date(start.getTime());
  if (day) base.setFullYear(Number(day[1]), Number(day[2]) - 1, Number(day[3]));
  if (time) base.setHours(Number(time[1]), Number(time[2]), 0, 0);
  return {
    now: () => new Date(base.getTime() + (now().getTime() - start.getTime()) * speed),
    overridden: true,
    speed,
  };
}
