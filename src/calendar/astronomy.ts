/**
 * Sun and Moon positions, computed offline.
 *
 * Series are the leading terms from Jean Meeus, "Astronomical Algorithms".
 * Typical error: Sun about 0.01°, Moon about 0.02°. That moves the time at
 * which a star or tithi changes by a couple of minutes at most.
 */

const RAD = Math.PI / 180;
export const DAY_MS = 86_400_000;

/** Reference place for sunrise, sunset and moon sighting: central Kerala. */
export const KERALA = { latitude: 10.52, longitude: 76.21 };

export const norm360 = (deg: number) => ((deg % 360) + 360) % 360;

/** Julian day (UT) of a JavaScript timestamp. */
export const toJulianDay = (ms: number) => ms / DAY_MS + 2440587.5;

/** Centuries since J2000 in Terrestrial Time (about 69 s ahead of UT now). */
const centuriesTT = (ms: number) =>
  (toJulianDay(ms) + 69 / 86400 - 2451545) / 36525;

/** Lahiri (Chitrapaksha) ayanamsa, in degrees. */
export function ayanamsa(ms: number): number {
  const t = centuriesTT(ms);
  return 23.857092 + 1.396971 * t + 0.000308 * t * t;
}

/** Apparent tropical longitude of the Sun, in degrees. */
export function sunLongitude(ms: number): number {
  const t = centuriesTT(ms);
  const mean = 280.46646 + 36000.76983 * t + 0.0003032 * t * t;
  const m = (357.52911 + 35999.05029 * t - 0.0001537 * t * t) * RAD;
  const centre =
    (1.914602 - 0.004817 * t - 0.000014 * t * t) * Math.sin(m) +
    (0.019993 - 0.000101 * t) * Math.sin(2 * m) +
    0.000289 * Math.sin(3 * m);
  const omega = (125.04 - 1934.136 * t) * RAD;
  return norm360(mean + centre - 0.00569 - 0.00478 * Math.sin(omega));
}

/** Tropical longitude of the Moon, in degrees. */
export function moonLongitude(ms: number): number {
  const t = centuriesTT(ms);
  const mean = 218.3164477 + 481267.88123421 * t - 0.0015786 * t * t;
  const d = (297.8501921 + 445267.1114034 * t - 0.0018819 * t * t) * RAD;
  const m = (357.5291092 + 35999.0502909 * t - 0.0001536 * t * t) * RAD;
  const mp = (134.9633964 + 477198.8675055 * t + 0.0087414 * t * t) * RAD;
  const f = (93.272095 + 483202.0175233 * t - 0.0036539 * t * t) * RAD;
  const e = 1 - 0.002516 * t - 0.0000074 * t * t;
  const s = Math.sin;
  const omega = (125.04 - 1934.136 * t) * RAD;
  return norm360(
    mean -
      0.00478 * s(omega) +
      6.288774 * s(mp) +
      1.274027 * s(2 * d - mp) +
      0.658314 * s(2 * d) +
      0.213618 * s(2 * mp) -
      0.185116 * e * s(m) -
      0.114332 * s(2 * f) +
      0.058793 * s(2 * d - 2 * mp) +
      0.057066 * e * s(2 * d - m - mp) +
      0.053322 * s(2 * d + mp) +
      0.045758 * e * s(2 * d - m) -
      0.040923 * e * s(m - mp) -
      0.03472 * s(d) -
      0.030383 * e * s(m + mp) +
      0.015327 * s(2 * d - 2 * f) -
      0.012528 * s(mp + 2 * f) +
      0.01098 * s(mp - 2 * f) +
      0.010675 * s(4 * d - mp) +
      0.010034 * s(3 * mp) +
      0.008548 * s(4 * d - 2 * mp) -
      0.007888 * e * s(2 * d + m - mp) -
      0.006766 * e * s(2 * d + m) -
      0.005163 * s(d - mp) +
      0.004987 * e * s(d + m) +
      0.004036 * e * s(2 * d - m + mp),
  );
}

export const siderealSun = (ms: number) =>
  norm360(sunLongitude(ms) - ayanamsa(ms));
export const siderealMoon = (ms: number) =>
  norm360(moonLongitude(ms) - ayanamsa(ms));

/** Moon minus Sun, 0–360°. 0 is new moon, 180 is full moon. */
export const elongation = (ms: number) =>
  norm360(moonLongitude(ms) - sunLongitude(ms));

/**
 * Sunrise and sunset in Kerala for a civil date. Times are timestamps, so they
 * are right whatever time zone the phone is set to.
 */
export function sunTimes(year: number, month: number, day: number) {
  const solve = (rising: boolean) => {
    // Start from 6 am / 6 pm in India and refine.
    let ms = Date.UTC(year, month, day, rising ? 0 : 12, 30);
    for (let i = 0; i < 3; i++) {
      const t = centuriesTT(ms);
      const lambda = sunLongitude(ms) * RAD;
      const eps = (23.439291 - 0.0130042 * t) * RAD;
      const decl = Math.asin(Math.sin(eps) * Math.sin(lambda));
      const ra = Math.atan2(
        Math.cos(eps) * Math.sin(lambda),
        Math.cos(lambda),
      );
      const lat = KERALA.latitude * RAD;
      const cosH =
        (Math.sin(-0.8333 * RAD) - Math.sin(lat) * Math.sin(decl)) /
        (Math.cos(lat) * Math.cos(decl));
      const h = Math.acos(cosH) / RAD;
      const sidereal = norm360(
        280.46061837 +
          360.98564736629 * (toJulianDay(ms) - 2451545) +
          KERALA.longitude,
      );
      const hourAngle = norm360(sidereal - ra / RAD);
      let diff = (rising ? 360 - h : h) - hourAngle;
      if (diff > 180) diff -= 360;
      if (diff < -180) diff += 360;
      ms += (diff / 360.98564736629) * DAY_MS;
    }
    return ms;
  };
  return { sunrise: solve(true), sunset: solve(false) };
}

/** First moment after `from` at which `angle` reaches `target` degrees. */
export function nextCrossing(
  angle: (ms: number) => number,
  target: number,
  from: number,
  maxDays = 2,
): number {
  const ahead = (ms: number) => norm360(target - angle(ms));
  const step = DAY_MS / 24;
  let lo = from;
  for (let ms = from + step; ms <= from + maxDays * DAY_MS; ms += step) {
    if (ahead(ms) > 180) {
      let hi = ms;
      while (hi - lo > 1000) {
        const mid = (lo + hi) / 2;
        if (ahead(mid) > 180) hi = mid;
        else lo = mid;
      }
      return hi;
    }
    lo = ms;
  }
  return from + maxDays * DAY_MS;
}
