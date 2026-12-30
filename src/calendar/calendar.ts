/**
 * Everything the calendar shows for one day. No internet is needed.
 *
 * All rules follow Kerala practice and Indian Standard Time, even when the
 * phone is set to another time zone.
 */
import {
  DAY_MS, elongation, nextCrossing, siderealMoon, siderealSun, sunTimes,
} from './astronomy';
import { HIJRI_MONTHS, KOLLAM_MONTHS, SAKA_MONTHS, STARS, TITHIS } from './names';

export interface CivilDate {
  year: number;
  /** 0 = January */
  month: number;
  day: number;
}

export interface DayInfo {
  date: CivilDate;
  weekday: number;
  kollam: { year: number; month: number; monthName: string; day: number };
  star: { index: number; name: string; endsAt: number; next: string };
  tithi: { index: number; name: string; endsAt: number };
  saka: { year: number; month: number; monthName: string; day: number };
  hijri: { year: number; month: number; monthName: string; day: number };
  sunrise: number;
  sunset: number;
}

const IST_MS = 5.5 * 3_600_000;

/** Midnight UTC of a civil date: a plain day counter, not a real moment. */
const serial = (d: CivilDate) => Date.UTC(d.year, d.month, d.day);

export function civil(ms: number): CivilDate {
  const d = new Date(ms);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth(), day: d.getUTCDate() };
}
export const addDays = (d: CivilDate, n: number) => civil(serial(d) + n * DAY_MS);

/** The date shown on the phone right now. */
export const today = (now = new Date()): CivilDate => ({
  year: now.getFullYear(), month: now.getMonth(), day: now.getDate(),
});

/* ---------- Kollavarsham ---------- */

/**
 * Kerala rule: a month begins on the day the Sun enters the new rasi, if that
 * happens before the end of the third fifth of daytime (about 1:12 pm IST).
 * Otherwise it begins the next day.
 */
function solarMonth(d: CivilDate): number {
  const { sunrise, sunset } = sunTimes(d.year, d.month, d.day);
  const cutoff = sunrise + (sunset - sunrise) * 0.6;
  return Math.floor(siderealSun(cutoff) / 30);
}

export function kollavarsham(d: CivilDate): DayInfo['kollam'] {
  const month = solarMonth(d);
  let day = 1;
  while (day < 33 && solarMonth(addDays(d, -day)) === month) day++;
  // The year changes on Chingam 1 (mid August).
  const afterChingam = month >= 4 && month <= 8 && d.month >= 7;
  return {
    year: d.year - (afterChingam ? 824 : 825),
    month,
    monthName: KOLLAM_MONTHS[month],
    day,
  };
}

/* ---------- Star and tithi ---------- */

const STAR_ARC = 360 / 27;

/** The star of the day is the one the Moon is in at sunrise. */
function starAt(sunrise: number): DayInfo['star'] {
  const index = Math.floor(siderealMoon(sunrise) / STAR_ARC) % 27;
  const next = (index + 1) % 27;
  return {
    index,
    name: STARS[index],
    endsAt: nextCrossing(siderealMoon, next * STAR_ARC, sunrise),
    next: STARS[next],
  };
}

function tithiAt(sunrise: number): DayInfo['tithi'] {
  const index = Math.floor(elongation(sunrise) / 12) % 30;
  const name =
    index === 14 ? 'പൗർണ്ണമി'
    : index === 29 ? 'അമാവാസി'
    : `${index < 15 ? 'വെളുത്ത' : 'കറുത്ത'} ${TITHIS[index % 15]}`;
  return { index, name, endsAt: nextCrossing(elongation, ((index + 1) % 30) * 12, sunrise) };
}

/* ---------- Saka (Indian national calendar) ---------- */

const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

export function saka(d: CivilDate): DayInfo['saka'] {
  const newYear = (y: number) => Date.UTC(y, 2, isLeap(y) ? 21 : 22);
  const started = serial(d) >= newYear(d.year);
  const startYear = started ? d.year : d.year - 1;
  let left = Math.round((serial(d) - newYear(startYear)) / DAY_MS);
  const lengths = [isLeap(startYear) ? 31 : 30, 31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 30];
  let month = 0;
  while (left >= lengths[month]) left -= lengths[month++];
  return { year: startYear - 78, month, monthName: SAKA_MONTHS[month], day: left + 1 };
}

/* ---------- Hijri ---------- */

/** Mean length of a lunar month, and a new moon to count from. */
const SYNODIC = 29.530588853;
const NEW_MOON_2000 = Date.UTC(2000, 0, 6, 18, 14);
/** That new moon began Shawwal 1420, counted in months since Muharram 1 AH. */
const LUNATION_OFFSET = 1419 * 12 + 9;

/**
 * Smallest Moon–Sun separation at Kerala sunset for which the crescent is
 * taken as sighted. Tuned to announced Kerala dates (see calendar.test.ts).
 */
const CRESCENT_DEGREES = 10.5;

/** First day of the Hijri month that follows lunation `k`. */
function hijriMonthStart(k: number): CivilDate {
  const approx = NEW_MOON_2000 + k * SYNODIC * DAY_MS;
  const newMoon = nextCrossing(elongation, 0, approx - DAY_MS, 3);
  let d = civil(newMoon + IST_MS);
  for (;;) {
    const { sunset } = sunTimes(d.year, d.month, d.day);
    if (sunset > newMoon && elongation(sunset) >= CRESCENT_DEGREES && elongation(sunset) < 180) {
      return addDays(d, 1);
    }
    d = addDays(d, 1);
  }
}

/**
 * Estimated Hijri date. The real month depends on the moon being sighted, so
 * `adjust` lets the family shift it by a day to match the local announcement.
 */
export function hijri(date: CivilDate, adjust = 0): DayInfo['hijri'] {
  const d = addDays(date, adjust);
  let k = Math.floor((serial(d) - NEW_MOON_2000) / (SYNODIC * DAY_MS)) + 1;
  let start = hijriMonthStart(k);
  while (serial(start) > serial(d)) start = hijriMonthStart(--k);
  const months = LUNATION_OFFSET + k;
  const month = ((months % 12) + 12) % 12;
  return {
    year: Math.floor(months / 12) + 1,
    month,
    monthName: HIJRI_MONTHS[month],
    day: Math.round((serial(d) - serial(start)) / DAY_MS) + 1,
  };
}

/* ---------- All together ---------- */

const cache = new Map<string, DayInfo>();

export function dayInfo(d: CivilDate, hijriAdjust = 0): DayInfo {
  const key = `${serial(d)}:${hijriAdjust}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const { sunrise, sunset } = sunTimes(d.year, d.month, d.day);
  const info: DayInfo = {
    date: d,
    weekday: new Date(serial(d)).getUTCDay(),
    kollam: kollavarsham(d),
    star: starAt(sunrise),
    tithi: tithiAt(sunrise),
    saka: saka(d),
    hijri: hijri(d, hijriAdjust),
    sunrise,
    sunset,
  };
  if (cache.size > 400) cache.clear();
  cache.set(key, info);
  return info;
}

/** Clock time in India, for example "രാവിലെ 6:32". */
export function keralaTime(ms: number): string {
  const d = new Date(ms + IST_MS);
  const h = d.getUTCHours();
  return `${partOfDay(h)} ${h % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

export function partOfDay(hour: number): string {
  if (hour < 4) return 'രാത്രി';
  if (hour < 12) return 'രാവിലെ';
  if (hour < 16) return 'ഉച്ചയ്ക്ക്';
  if (hour < 19) return 'വൈകുന്നേരം';
  return 'രാത്രി';
}

/** A star or tithi can end after midnight. Says so, to avoid confusion. */
export function endText(info: DayInfo, endsAt: number): string {
  const end = civil(endsAt + IST_MS);
  const days = Math.round((serial(end) - serial(info.date)) / DAY_MS);
  const prefix = days === 0 ? '' : days === 1 ? 'നാളെ ' : 'മറ്റന്നാൾ ';
  return `${prefix}${keralaTime(endsAt)} വരെ`;
}
