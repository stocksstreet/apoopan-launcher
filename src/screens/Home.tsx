import {
  BatteryCharging, BatteryMedium, CalendarDays, ChevronRight, Flashlight, House, LayoutGrid,
  MessageSquare, Mic, Phone, Settings as SettingsIcon, ShieldAlert, Signal, SlidersHorizontal,
  StickyNote, Users, Volume2, Wifi, WifiOff,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { dayInfo, endText, partOfDay, today, type DayInfo } from '../calendar/calendar';
import { ENGLISH_MONTHS, WEEKDAYS } from '../calendar/names';
import { AppIcon, Button, Letter } from '../components/ui';
import { native, type InstalledApp, type PhoneStatus } from '../lib/native';
import type { Contact, Settings, Tile, WidgetId } from '../lib/store';
import type { Screen } from '../lib/voice';

/** What the speaker button reads out. */
export function describeDay(i: DayInfo): string {
  return (
    `ഇന്ന് ${WEEKDAYS[i.weekday]}, ${ENGLISH_MONTHS[i.date.month]} ${i.date.day}. ` +
    `കൊല്ലവർഷം ${i.kollam.year}, ${i.kollam.monthName} ${i.kollam.day}. ` +
    `നക്ഷത്രം ${i.star.name}. ` +
    `ശകവർഷം ${i.saka.year}, ${i.saka.monthName} ${i.saka.day}. ` +
    `ഹിജ്റ ${i.hijri.year}, ${i.hijri.monthName} ${i.hijri.day}.`
  );
}

function StatusLine() {
  const [status, setStatus] = useState<PhoneStatus>();
  useEffect(() => {
    let live = true;
    const read = () => {
      if (document.visibilityState !== 'visible') return;
      native.getStatus().then((s) => live && setStatus(s)).catch(() => {});
    };
    read();
    const timer = setInterval(read, 15_000);
    document.addEventListener('visibilitychange', read);
    return () => {
      live = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', read);
    };
  }, []);
  if (!status) return <span />;
  const low = status.battery <= 20 && !status.charging;
  const [NetIcon, net] =
    status.network === 'wifi' ? [Wifi, 'വൈ-ഫൈ'] as const
    : status.network === 'cellular' ? [Signal, 'മൊബൈൽ'] as const
    : [WifiOff, 'ഓഫ്‌ലൈൻ'] as const;
  const BatteryIcon = status.charging ? BatteryCharging : BatteryMedium;
  return (
    <span className="muted flex items-center gap-3 text-sm font-bold">
      <span className="flex items-center gap-1.5"><NetIcon className="size-5" aria-hidden />{net}</span>
      <span className={`flex items-center gap-1.5 tabular-nums ${low ? 'text-red-700 dark:text-red-400' : ''}`}>
        <BatteryIcon className="size-5" aria-label="ബാറ്ററി" />{status.battery}%
      </span>
    </span>
  );
}

function BigTile({ label, hint, icon, onClick }: { label: string; hint?: string; icon: ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="card flex min-h-25 min-w-0 flex-col items-center justify-center gap-1.5 px-1 py-2 text-center transition active:scale-[0.97]">
      {icon}
      <span className="max-w-full text-base leading-tight font-bold break-words">{label}</span>
      {hint && <span className="text-sm leading-tight font-bold text-amber-800 dark:text-amber-300">{hint}</span>}
    </button>
  );
}

const iconBox = 'flex size-12 items-center justify-center rounded-2xl text-white';

interface Props {
  settings: Settings;
  contacts: Contact[];
  apps: InstalledApp[];
  unread: number;
  torch: boolean;
  isDefaultHome: boolean;
  onOpen: (screen: Screen) => void;
  onLaunch: (tile: Tile) => void;
  onCall: (name: string, phone: string) => void;
  onRead: (text: string) => void;
  onTorch: () => void;
  onSos: () => void;
  onVoice: () => void;
  onSettings: () => void;
}

export function Home(p: Props) {
  const { settings, contacts } = p;
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const tick = () => setNow(new Date());
    const timer = setInterval(tick, 5_000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);

  const info = dayInfo(today(now), settings.hijriAdjust);
  const hour = now.getHours();
  const icons = new Map(p.apps.map((a) => [a.packageName, a.icon]));
  const favorites = contacts.filter((c) => c.favorite).slice(0, 4);
  const firstSos = contacts.find((c) => c.sos);

  const widgets: Record<WidgetId, ReactNode> = {
    calendar: (
      <section key="calendar" className="card flex items-stretch overflow-hidden">
        <button type="button" onClick={() => p.onOpen('calendar')} className="min-w-0 flex-1 space-y-1 p-3.5 text-left" aria-label="കലണ്ടർ തുറക്കുക">
          <p className="flex items-center gap-1 text-xl leading-snug font-bold">
            {info.kollam.monthName} {info.kollam.day}, {info.kollam.year}
            <ChevronRight className="size-5 text-stone-500" aria-hidden />
          </p>
          <p className="text-base leading-snug">
            <b className="text-teal-800 dark:text-teal-300">{info.star.name}</b>{' '}
            <span className="muted text-sm">{endText(info, info.star.endsAt)}</span>
          </p>
          <p className="muted text-sm leading-snug">
            <span className="inline-block">ശക: {info.saka.monthName} {info.saka.day}, {info.saka.year}</span>
            <br />
            <span className="inline-block">ഹിജ്റ: {info.hijri.monthName} {info.hijri.day}, {info.hijri.year}</span>
          </p>
        </button>
        <button type="button" onClick={() => p.onRead(describeDay(info))} aria-label="ഇന്നത്തെ ദിവസം വായിച്ചു കേൾക്കുക" className="flex w-16 shrink-0 items-center justify-center bg-teal-800 text-white dark:bg-teal-700">
          <Volume2 className="size-7" aria-hidden />
        </button>
      </section>
    ),
    quickContacts: (
      <section key="quickContacts" className="grid grid-cols-2 gap-2.5">
        {favorites.map((c) => (
          <button key={c.id} type="button" onClick={() => p.onCall(c.name, c.phone)} aria-label={`${c.name} വിളിക്കുക`} className="card flex min-h-16 items-center gap-2.5 p-2.5 text-left transition active:scale-[0.97]">
            <Letter name={c.name} className="size-11 text-lg" />
            <span className="min-w-0">
              <span className="line-clamp-2 text-base leading-tight font-bold break-words">{c.name}</span>
              {c.relation && <span className="muted block truncate text-sm">{c.relation}</span>}
            </span>
          </button>
        ))}
        {favorites.length === 0 && (
          <Button className="col-span-2" onClick={() => p.onOpen('contacts')}>പ്രിയപ്പെട്ട നമ്പറുകൾ ചേർക്കുക</Button>
        )}
      </section>
    ),
    reminder: (
      <button key="reminder" type="button" onClick={() => (settings.reminder ? p.onRead(settings.reminder) : p.onSettings())} className="card flex w-full items-center gap-3 p-3.5 text-left">
        <StickyNote className="size-6 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden />
        <span className="text-base font-bold">{settings.reminder || 'മരുന്ന് / ഓർമ്മക്കുറിപ്പ് എഴുതുക'}</span>
      </button>
    ),
    tools: (
      <section key="tools" className="grid grid-cols-2 gap-2.5">
        <Button tone={p.torch ? 'amber' : 'plain'} aria-pressed={p.torch} onClick={p.onTorch}><Flashlight className="size-5" aria-hidden />ടോർച്ച്</Button>
        <Button onClick={() => native.openSettings({ target: 'system' })}><SlidersHorizontal className="size-5" aria-hidden />ഫോൺ സെറ്റിംഗ്സ്</Button>
      </section>
    ),
  };

  return (
    <div className="screen">
      <main className="flex-1 space-y-3 overflow-y-auto px-4 pt-2 pb-3">
        <div className="flex items-center justify-between">
          <StatusLine />
          <button type="button" onClick={p.onSettings} aria-label="ക്രമീകരണങ്ങൾ" className="-mr-2 flex size-12 items-center justify-center rounded-2xl">
            <SettingsIcon className="muted size-6" aria-hidden />
          </button>
        </div>

        <div className="text-center">
          <p className="flex items-baseline justify-center gap-2">
            <span className="muted text-lg font-bold">{partOfDay(hour)}</span>
            <span className="text-5xl leading-none font-bold tabular-nums">
              {hour % 12 || 12}:{String(now.getMinutes()).padStart(2, '0')}
            </span>
          </p>
          <p className="mt-1.5 text-lg font-bold">
            {WEEKDAYS[now.getDay()]}, {ENGLISH_MONTHS[now.getMonth()]} {now.getDate()}
          </p>
        </div>

        {!p.isDefaultHome && (
          <Button tone="blue" className="w-full" onClick={() => native.openSettings({ target: 'home' })}>
            <House className="size-5 shrink-0" aria-hidden />ഇത് ഹോം സ്ക്രീൻ ആക്കുക
          </Button>
        )}

        {settings.widgets.map((id) => widgets[id])}

        <nav className="grid grid-cols-2 gap-2.5">
          <BigTile label="ഫോൺ" onClick={() => p.onOpen('dialer')} icon={<span className={`${iconBox} bg-emerald-700`}><Phone className="size-6" aria-hidden /></span>} />
          <BigTile label="നമ്പറുകൾ" onClick={() => p.onOpen('contacts')} icon={<span className={`${iconBox} bg-blue-700`}><Users className="size-6" aria-hidden /></span>} />
          <BigTile label="സന്ദേശം" hint={p.unread > 0 ? `${p.unread} പുതിയത്` : undefined} onClick={() => p.onOpen('messages')} icon={<span className={`${iconBox} bg-amber-700`}><MessageSquare className="size-6" aria-hidden /></span>} />
          {!settings.widgets.includes('calendar') && (
            <BigTile label="കലണ്ടർ" onClick={() => p.onOpen('calendar')} icon={<span className={`${iconBox} bg-teal-700`}><CalendarDays className="size-6" aria-hidden /></span>} />
          )}
          {settings.tiles.map((t) => (
            <BigTile key={t.packageName} label={t.name} onClick={() => p.onLaunch(t)} icon={<AppIcon name={t.name} icon={icons.get(t.packageName)} />} />
          ))}
          <BigTile label="എല്ലാ ആപ്പുകളും" onClick={() => p.onOpen('apps')} icon={<span className={`${iconBox} bg-stone-600`}><LayoutGrid className="size-6" aria-hidden /></span>} />
        </nav>
      </main>

      <footer className="grid grid-cols-2 gap-2.5 border-t border-stone-200 px-4 py-3 dark:border-zinc-800">
        <Button tone="red" className="min-h-18 flex-col gap-0.5 rounded-3xl px-2" onClick={p.onSos}>
          <span className="flex items-center gap-2 text-xl"><ShieldAlert className="size-6" aria-hidden />SOS</span>
          <span className="max-w-full truncate text-sm leading-tight">{firstSos ? `108 · ${firstSos.name}` : 'അടിയന്തര സഹായം'}</span>
        </Button>
        <Button tone="teal" className="min-h-18 flex-col gap-0.5 rounded-3xl px-2" onClick={p.onVoice}>
          <Mic className="size-6" aria-hidden />
          <span className="text-base leading-tight">സംസാരിക്കൂ</span>
        </Button>
      </footer>
    </div>
  );
}
