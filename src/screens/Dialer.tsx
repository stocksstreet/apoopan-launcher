import { Delete, Phone } from 'lucide-react';
import { useState } from 'react';
import { Button, Letter, ScreenFrame } from '../components/ui';
import { phoneKey } from '../lib/phone';
import type { Contact } from '../lib/store';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];

export function Dialer({ contacts, onBack, onCall }: { contacts: Contact[]; onBack: () => void; onCall: (name: string, phone: string) => void }) {
  const [number, setNumber] = useState('');
  const favorites = contacts.filter((c) => c.favorite).slice(0, 4);
  const known = number.length >= 5 ? contacts.find((c) => phoneKey(c.phone) === phoneKey(number)) : undefined;

  return (
    <ScreenFrame title="ഫോൺ" onBack={onBack}>
      {favorites.length > 0 && (
        <div className="grid grid-cols-2 gap-2.5">
          {favorites.map((c) => (
            <button key={c.id} type="button" onClick={() => onCall(c.name, c.phone)} className="card flex min-h-16 items-center gap-2.5 p-2.5 text-left transition active:scale-[0.97]">
              <Letter name={c.name} className="size-11 text-lg" />
              <span className="min-w-0">
                <span className="line-clamp-2 text-base leading-tight font-bold break-words">{c.name}</span>
                {c.relation && <span className="muted block truncate text-sm">{c.relation}</span>}
              </span>
            </button>
          ))}
        </div>
      )}
      <div className="card flex min-h-18 items-center gap-2 px-4">
        <div className="min-w-0 flex-1" aria-live="polite">
          {number
            ? <p className="truncate text-3xl font-bold tracking-wide tabular-nums" dir="rtl"><bdi dir="ltr">{number}</bdi></p>
            : <p className="muted text-lg">നമ്പർ അമർത്തുക</p>}
          {known && <p className="truncate text-right text-base font-bold text-teal-800 dark:text-teal-300">{known.name}</p>}
        </div>
        {number && (
          <button type="button" aria-label="ഒരക്കം മായ്ക്കുക" onClick={() => setNumber((n) => n.slice(0, -1))} className="flex size-14 shrink-0 items-center justify-center">
            <Delete className="size-8" aria-hidden />
          </button>
        )}
      </div>
      <div className="grid grid-cols-3 gap-2.5">
        {KEYS.map((k) => (
          <button key={k} type="button" onClick={() => setNumber((n) => (n.length < 16 ? n + k : n))} className="card min-h-16 text-3xl font-bold tabular-nums transition active:scale-95 active:bg-stone-200 dark:active:bg-zinc-700">
            {k}
          </button>
        ))}
      </div>
      <Button tone="green" disabled={!number} className="min-h-17 w-full rounded-3xl text-xl" onClick={() => onCall(known?.name ?? number, number)}>
        <Phone className="size-7" aria-hidden /> വിളിക്കുക
      </Button>
    </ScreenFrame>
  );
}
