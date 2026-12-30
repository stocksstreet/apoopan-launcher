import { describe, expect, it } from 'vitest';
import { addDays, dayInfo, endText, hijri, kollavarsham, saka } from './calendar';

const d = (iso: string) => {
  const [year, month, day] = iso.split('-').map(Number);
  return { year, month: month - 1, day };
};

describe('Kollavarsham', () => {
  it.each([
    ['2026-08-17', 1202, 'ചിങ്ങം', 1], // Malayalam new year
    ['2026-08-19', 1202, 'ചിങ്ങം', 3],
    ['2026-04-14', 1201, 'മേടം', 1], // Vishu was kept the next day in 2026
    ['2026-01-14', 1201, 'ധനു', 30], // Sun moved in the afternoon, so…
    ['2026-01-15', 1201, 'മകരം', 1], // …the month begins the day after
  ])('%s', (iso, year, monthName, day) => {
    expect(kollavarsham(d(iso))).toMatchObject({ year, monthName, day });
  });

  it('never skips or repeats a day over 20 years', () => {
    let date = d('2020-01-01');
    let previous = kollavarsham(date);
    for (let i = 0; i < 7300; i++) {
      date = addDays(date, 1);
      const now = kollavarsham(date);
      if (now.day === 1) {
        expect(now.month).toBe((previous.month + 1) % 12);
        expect(now.year).toBe(previous.year + (now.month === 4 ? 1 : 0));
        expect(previous.day).toBeGreaterThanOrEqual(29);
      } else {
        expect(now).toMatchObject({ year: previous.year, month: previous.month, day: previous.day + 1 });
      }
      previous = now;
    }
  });
});

describe('star', () => {
  it.each(['2023-08-29', '2024-09-15', '2025-09-05', '2026-08-26'])(
    'is Thiruvonam on Onam day %s',
    (iso) => {
      const info = dayInfo(d(iso));
      expect(info.star.name).toBe('തിരുവോണം');
      expect(info.kollam.monthName).toBe('ചിങ്ങം');
    },
  );

  it('ends after sunrise and hands over to the next star', () => {
    const info = dayInfo(d('2026-12-30'));
    expect(info.star.endsAt).toBeGreaterThan(info.sunrise);
    expect(endText(info, info.star.endsAt)).toMatch(/വരെ$/);
  });
});

describe('Saka', () => {
  it.each([
    ['2026-03-22', 1948, 0, 1],
    ['2024-03-21', 1946, 0, 1], // leap year
    ['2026-01-26', 1947, 10, 6], // Republic Day
    ['2026-08-15', 1948, 4, 24], // Independence Day
    ['2026-03-21', 1947, 11, 30],
  ])('%s', (iso, year, month, day) => {
    expect(saka(d(iso))).toMatchObject({ year, month, day });
  });
});

describe('Hijri estimate', () => {
  // Dates announced in Kerala.
  it.each([
    ['2024-03-12', 1445, 'റമദാൻ', 1],
    ['2024-04-10', 1445, 'ശവ്വാൽ', 1],
    ['2025-03-02', 1446, 'റമദാൻ', 1],
    ['2025-03-31', 1446, 'ശവ്വാൽ', 1],
    ['2025-06-07', 1446, 'ദുൽഹിജ്ജ', 10],
    ['2026-05-28', 1447, 'ദുൽഹിജ്ജ', 10],
  ])('%s', (iso, year, monthName, day) => {
    expect(hijri(d(iso))).toMatchObject({ year, monthName, day });
  });

  it('can be moved by a day when the local sighting differs (Eid 2026)', () => {
    expect(hijri(d('2026-03-20'))).toMatchObject({ monthName: 'റമദാൻ', day: 30 });
    expect(hijri(d('2026-03-20'), 1)).toMatchObject({ monthName: 'ശവ്വാൽ', day: 1 });
  });

  it('has months of 29 or 30 days, in order', () => {
    let date = d('2020-01-01');
    let previous = hijri(date);
    for (let i = 0; i < 4000; i++) {
      date = addDays(date, 1);
      const now = hijri(date);
      if (now.day === 1) {
        expect(now.month).toBe((previous.month + 1) % 12);
        expect([29, 30]).toContain(previous.day);
      } else expect(now.day).toBe(previous.day + 1);
      previous = now;
    }
  });
});
