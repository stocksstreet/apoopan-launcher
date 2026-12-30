import { ChevronLeft, ChevronRight, Volume2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { addDays, civil, dayInfo, endText, keralaTime, today, type CivilDate } from '../calendar/calendar';
import { ENGLISH_MONTHS, WEEKDAYS, WEEKDAYS_SHORT } from '../calendar/names';
import { Button, ScreenFrame } from '../components/ui';
import { describeDay } from './Home';

const same = (a: CivilDate, b: CivilDate) => a.year === b.year && a.month === b.month && a.day === b.day;

export function Calendar({ hijriAdjust, onBack, onRead }: { hijriAdjust: number; onBack: () => void; onRead: (text: string) => void }) {
  const now = today();
  const [picked, setPicked] = useState(now);
  const { year, month } = picked;

  const days = useMemo(() => {
    const first = { year, month, day: 1 };
    const count = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    return Array.from({ length: count }, (_, i) => dayInfo(addDays(first, i), hijriAdjust));
  }, [year, month, hijriAdjust]);

  const info = dayInfo(picked, hijriAdjust);
  const isToday = same(picked, now);
  const move = (by: number) => {
    const first = civil(Date.UTC(year, month + by, 1));
    setPicked(first.year === now.year && first.month === now.month ? now : first);
  };

  const rows: [string, string, string?][] = [
    ['കൊല്ലവർഷം', `${info.kollam.monthName} ${info.kollam.day}, ${info.kollam.year}`],
    ['നക്ഷത്രം', info.star.name, `${endText(info, info.star.endsAt)}, പിന്നെ ${info.star.next}`],
    ['തിഥി', info.tithi.name, endText(info, info.tithi.endsAt)],
    ['ശകവർഷം', `${info.saka.monthName} ${info.saka.day}, ${info.saka.year}`],
    ['ഹിജ്റ', `${info.hijri.monthName} ${info.hijri.day}, ${info.hijri.year}`, 'മാസപ്പിറവി അനുസരിച്ച് ഒരു ദിവസം മാറാം'],
    ['ഉദയം', keralaTime(info.sunrise)],
    ['അസ്തമയം', keralaTime(info.sunset)],
  ];

  return (
    <ScreenFrame
      title="കലണ്ടർ"
      onBack={onBack}
      action={!isToday && <Button onClick={() => setPicked(now)}>ഇന്ന്</Button>}
    >
      <div className="flex items-center justify-between gap-2">
        <Button aria-label="കഴിഞ്ഞ മാസം" onClick={() => move(-1)} className="px-3"><ChevronLeft className="size-6" aria-hidden /></Button>
        <h2 className="text-center text-xl leading-tight font-bold">
          {ENGLISH_MONTHS[month]} {year}
          <span className="block text-base text-teal-800 dark:text-teal-300">
            {days[0].kollam.monthName} – {days.at(-1)!.kollam.monthName} {days.at(-1)!.kollam.year}
          </span>
        </h2>
        <Button aria-label="അടുത്ത മാസം" onClick={() => move(1)} className="px-3"><ChevronRight className="size-6" aria-hidden /></Button>
      </div>

      <div className="card p-1.5">
        <div className="grid grid-cols-7 text-center">
          {WEEKDAYS_SHORT.map((d, i) => (
            <span key={d} aria-hidden className={`py-1 text-sm font-bold ${i === 0 ? 'text-red-700 dark:text-red-400' : 'muted'}`}>{d}</span>
          ))}
          {days.map((d, i) => {
            const active = same(d.date, picked);
            return (
              <button
                key={d.date.day}
                type="button"
                style={i === 0 ? { gridColumnStart: d.weekday + 1 } : undefined}
                aria-pressed={active}
                aria-label={`${ENGLISH_MONTHS[month]} ${d.date.day}, ${WEEKDAYS[d.weekday]}, ${d.kollam.monthName} ${d.kollam.day}, ${d.star.name}`}
                onClick={() => setPicked(d.date)}
                className={`flex min-h-13 flex-col items-center justify-center rounded-xl leading-none ${
                  active ? 'bg-teal-800 text-white dark:bg-teal-700'
                  : same(d.date, now) ? 'ring-2 ring-teal-700 ring-inset'
                  : ''
                } ${!active && d.weekday === 0 ? 'text-red-700 dark:text-red-400' : ''}`}
              >
                <span className="text-xl leading-none font-bold tabular-nums">{d.date.day}</span>
                <span className={`mt-1.5 text-sm leading-none tabular-nums ${active ? '' : 'muted'}`}>{d.kollam.day}</span>
              </button>
            );
          })}
        </div>
      </div>

      <section className="card p-4">
        <div className="flex items-center justify-between gap-3 pb-2">
          <h3 className="text-lg font-bold">{WEEKDAYS[info.weekday]}, {ENGLISH_MONTHS[month]} {picked.day}</h3>
          {isToday && (
            <Button tone="teal" aria-label="വായിച്ചു കേൾക്കുക" onClick={() => onRead(describeDay(info))}><Volume2 className="size-6" aria-hidden /></Button>
          )}
        </div>
        <dl className="divide-y divide-stone-200 dark:divide-zinc-800">
          {rows.map(([label, value, note]) => (
            <div key={label} className="flex gap-3 py-2.5">
              <dt className="muted w-28 shrink-0 text-base">{label}</dt>
              <dd className="min-w-0 text-base font-bold">
                {value}
                {note && <span className="muted block text-sm font-medium">{note}</span>}
              </dd>
            </div>
          ))}
        </dl>
        <p className="muted pt-2 text-sm">സമയങ്ങൾ കേരളത്തിലേത് (ഇന്ത്യൻ സമയം).</p>
      </section>
    </ScreenFrame>
  );
}
