import { Pin, PinOff, RefreshCw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AppIcon, Button, ScreenFrame } from '../components/ui';
import type { InstalledApp } from '../lib/native';
import type { Tile } from '../lib/store';

export function Apps({ apps, tiles, onBack, onLaunch, onPin, onRefresh }: {
  apps: InstalledApp[];
  tiles: Tile[];
  onBack: () => void;
  onLaunch: (tile: Tile) => void;
  onPin: (tile: Tile) => void;
  onRefresh: () => void;
}) {
  const [query, setQuery] = useState('');
  const search = query.trim().toLowerCase();
  const found = useMemo(() => apps.filter((a) => a.name.toLowerCase().includes(search)), [apps, search]);
  const pinned = new Set(tiles.map((t) => t.packageName));

  return (
    <ScreenFrame title="ആപ്പുകൾ" onBack={onBack} action={<Button aria-label="പുതുക്കുക" onClick={onRefresh}><RefreshCw className="size-6" aria-hidden /></Button>}>
      <input className="field" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ആപ്പ് തിരയുക" aria-label="ആപ്പ് തിരയുക" />
      {found.length === 0 && <p className="muted py-6 text-center text-lg">ആപ്പുകൾ കണ്ടെത്തിയില്ല</p>}
      <ul className="space-y-2.5">
        {found.map((a) => {
          const on = pinned.has(a.packageName);
          return (
            <li key={a.packageName} className="card flex items-center gap-2 p-2.5">
              <button type="button" onClick={() => onLaunch(a)} className="flex min-h-14 min-w-0 flex-1 items-center gap-3 text-left">
                <AppIcon name={a.name} icon={a.icon} />
                <span className="text-lg leading-tight font-bold">{a.name}</span>
              </button>
              <Button tone={on ? 'teal' : 'plain'} aria-pressed={on} aria-label={on ? `${a.name} ഹോമിൽ നിന്ന് മാറ്റുക` : `${a.name} ഹോമിൽ ചേർക്കുക`} onClick={() => onPin({ name: a.name, packageName: a.packageName })}>
                {on ? <PinOff className="size-6" aria-hidden /> : <Pin className="size-6" aria-hidden />}
              </Button>
            </li>
          );
        })}
      </ul>
      <p className="muted text-sm">പിൻ അമർത്തിയാൽ ആ ആപ്പ് ഹോം സ്ക്രീനിൽ വരും.</p>
    </ScreenFrame>
  );
}
