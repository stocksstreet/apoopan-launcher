import { ArrowDown, ArrowUp, House, Moon, PhoneCall, RotateCcw, SlidersHorizontal, Sun, Volume2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button, Sheet, Toggle, type ConfirmRequest } from '../components/ui';
import { dayInfo, today } from '../calendar/calendar';
import { native, type InstalledApp } from '../lib/native';
import { SOCIAL_APPS, type Settings as SettingsType, type Tile, type WidgetId } from '../lib/store';

const WIDGETS: { id: WidgetId; label: string; hint: string }[] = [
  { id: 'calendar', label: 'കലണ്ടർ', hint: 'കൊല്ലവർഷം, നക്ഷത്രം, ശകവർഷം, ഹിജ്റ' },
  { id: 'quickContacts', label: 'പ്രിയപ്പെട്ടവർ', hint: 'ഒറ്റ തൊടലിൽ വിളിക്കാൻ' },
  { id: 'reminder', label: 'മരുന്ന് / ഓർമ്മക്കുറിപ്പ്', hint: 'എപ്പോഴും കാണേണ്ട ഒരു കുറിപ്പ്' },
  { id: 'tools', label: 'ടോർച്ച്', hint: 'ടോർച്ചും ഫോൺ സെറ്റിംഗ്സും' },
];

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2.5">
      <h3 className="text-lg font-bold">{title}</h3>
      {children}
    </section>
  );
}

export function Settings({ settings, apps, onChange, onClose, onReset, confirm }: {
  settings: SettingsType;
  apps: InstalledApp[];
  onChange: (part: Partial<SettingsType>) => void;
  onClose: () => void;
  onReset: () => void;
  confirm: (r: ConfirmRequest) => void;
}) {
  const { widgets, tiles, hijriAdjust } = settings;
  const installed = new Set(apps.map((a) => a.packageName));
  const isTile = (t: Tile) => tiles.some((x) => x.packageName === t.packageName);
  const social = SOCIAL_APPS.filter((t) => installed.has(t.packageName) || isTile(t));
  const others = tiles.filter((t) => !SOCIAL_APPS.some((s) => s.packageName === t.packageName));
  const h = dayInfo(today(), hijriAdjust).hijri;

  const toggleTile = (t: Tile) =>
    onChange({ tiles: isTile(t) ? tiles.filter((x) => x.packageName !== t.packageName) : [...tiles, t] });
  const moveWidget = (id: WidgetId, by: number) => {
    const next = widgets.filter((w) => w !== id);
    next.splice(widgets.indexOf(id) + by, 0, id);
    onChange({ widgets: next });
  };

  return (
    <Sheet title="ക്രമീകരണങ്ങൾ" onClose={onClose} tall>
      <Group title="അക്ഷര വലിപ്പം">
        <div className="grid grid-cols-3 gap-2">
          {([['normal', 'സാധാരണ'], ['large', 'വലുത്'], ['xlarge', 'വളരെ വലുത്']] as const).map(([id, label]) => (
            <Button key={id} aria-pressed={settings.textScale === id} tone={settings.textScale === id ? 'teal' : 'plain'} className="px-1 text-sm" onClick={() => onChange({ textScale: id })}>{label}</Button>
          ))}
        </div>
      </Group>

      <Group title="നിറം">
        <div className="grid grid-cols-2 gap-2">
          <Button aria-pressed={settings.theme === 'day'} tone={settings.theme === 'day' ? 'teal' : 'plain'} onClick={() => onChange({ theme: 'day' })}><Sun className="size-5" aria-hidden />പകൽ</Button>
          <Button aria-pressed={settings.theme === 'night'} tone={settings.theme === 'night' ? 'teal' : 'plain'} onClick={() => onChange({ theme: 'night' })}><Moon className="size-5" aria-hidden />രാത്രി</Button>
        </div>
      </Group>

      <Group title="ഹോമിലെ സോഷ്യൽ ആപ്പുകൾ">
        {social.map((t) => (
          <Toggle key={t.packageName} label={t.name} hint={apps.length > 0 && !installed.has(t.packageName) ? 'ഈ ഫോണിൽ ഇല്ല' : undefined} on={isTile(t)} onChange={() => toggleTile(t)} />
        ))}
        {others.map((t) => <Toggle key={t.packageName} label={t.name} on onChange={() => toggleTile(t)} />)}
        <p className="muted text-sm">മറ്റ് ആപ്പുകൾ ചേർക്കാൻ: എല്ലാ ആപ്പുകളും → പിൻ.</p>
      </Group>

      <Group title="ഹോമിൽ കാണിക്കേണ്ടവ">
        {WIDGETS.map(({ id, label, hint }) => {
          const at = widgets.indexOf(id);
          return (
            <div key={id} className="space-y-2">
              <Toggle label={label} hint={hint} on={at >= 0} onChange={(on) => onChange({ widgets: on ? [...widgets, id] : widgets.filter((w) => w !== id) })} />
              {at >= 0 && widgets.length > 1 && (
                <div className="flex justify-end gap-2">
                  <Button aria-label={`${label} മുകളിലേക്ക്`} disabled={at === 0} onClick={() => moveWidget(id, -1)}><ArrowUp className="size-5" aria-hidden /></Button>
                  <Button aria-label={`${label} താഴേക്ക്`} disabled={at === widgets.length - 1} onClick={() => moveWidget(id, 1)}><ArrowDown className="size-5" aria-hidden /></Button>
                </div>
              )}
              {id === 'reminder' && at >= 0 && (
                <input className="field" value={settings.reminder} onChange={(e) => onChange({ reminder: e.target.value })} placeholder="ഉദാ: രാവിലെ 8 മണിക്ക് ഗുളിക" aria-label="ഓർമ്മക്കുറിപ്പ്" />
              )}
            </div>
          );
        })}
      </Group>

      <Group title="ഹിജ്റ തീയതി">
        <div className="card flex items-center gap-2 p-3">
          <Button aria-label="ഒരു ദിവസം കുറയ്ക്കുക" disabled={hijriAdjust <= -2} onClick={() => onChange({ hijriAdjust: hijriAdjust - 1 })}>−</Button>
          <p className="flex-1 text-center text-base font-bold">ഇന്ന് {h.monthName} {h.day}</p>
          <Button aria-label="ഒരു ദിവസം കൂട്ടുക" disabled={hijriAdjust >= 2} onClick={() => onChange({ hijriAdjust: hijriAdjust + 1 })}>+</Button>
        </div>
        <p className="muted text-sm">മാസപ്പിറവി പ്രഖ്യാപനവുമായി ഒത്തുപോകുന്നില്ലെങ്കിൽ ഇവിടെ മാറ്റാം.</p>
      </Group>

      <Group title="ഫോണും ശബ്ദവും">
        <Toggle label="ഉടൻ വിളിക്കുക" hint="ഓൺ: തൊട്ടാൽ ഉടൻ കോൾ പോകും. ഓഫ്: ആദ്യം നമ്പർ കാണിക്കും." icon={<PhoneCall className="size-6 shrink-0" aria-hidden />} on={settings.directCall} onChange={(directCall) => onChange({ directCall })} />
        <Toggle label="ശബ്ദ മറുപടി" hint="സംസാരിക്കുമ്പോൾ മലയാളത്തിൽ മറുപടി പറയും" icon={<Volume2 className="size-6 shrink-0" aria-hidden />} on={settings.voice} onChange={(voice) => onChange({ voice })} />
        <Button className="w-full" onClick={() => native.openSettings({ target: 'speech' })}>മലയാളം ശബ്ദം ചേർക്കുക</Button>
        <Button className="w-full" onClick={() => native.openSettings({ target: 'home' })}><House className="size-5" aria-hidden />ഹോം ആപ്പ് മാറ്റുക</Button>
        <Button className="w-full" onClick={() => native.openSettings({ target: 'system' })}><SlidersHorizontal className="size-5" aria-hidden />ഫോൺ സെറ്റിംഗ്സ്</Button>
      </Group>

      <Button className="w-full text-red-700 dark:text-red-400" onClick={() => confirm({ text: 'ലോഞ്ചറിലെ എല്ലാ ക്രമീകരണങ്ങളും ചേർത്ത നമ്പറുകളും മായും.', yes: 'എല്ലാം മായ്ക്കുക', onYes: onReset })}>
        <RotateCcw className="size-5" aria-hidden />ആദ്യം മുതൽ തുടങ്ങുക
      </Button>
    </Sheet>
  );
}
