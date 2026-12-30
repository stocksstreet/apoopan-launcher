import { ShieldAlert, Star } from 'lucide-react';
import { useState } from 'react';
import { cleanNumber } from '../lib/phone';
import type { Contact, NewContact } from '../lib/store';
import { Button, Sheet, Toggle } from './ui';

const RELATIONS = ['മകൻ', 'മകൾ', 'ഭാര്യ', 'ഭർത്താവ്', 'മരുമകൻ', 'മരുമകൾ', 'സഹോദരൻ', 'സഹോദരി', 'അയൽവാസി', 'ഡോക്ടർ'];

export function ContactForm({
  contact, sos = false, onSave, onClose,
}: { contact?: Contact; sos?: boolean; onSave: (c: NewContact) => void; onClose: () => void }) {
  const [form, setForm] = useState<NewContact>(
    contact ?? { name: '', relation: '', phone: '', favorite: true, sos },
  );
  const set = (part: Partial<NewContact>) => setForm((f) => ({ ...f, ...part }));
  const ready = form.name.trim() !== '' && cleanNumber(form.phone).length >= 3;

  return (
    <Sheet title={contact ? 'നമ്പർ തിരുത്തുക' : 'പുതിയ നമ്പർ'} onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!ready) return;
          onSave({ ...form, name: form.name.trim(), relation: form.relation.trim(), phone: form.phone.trim() });
          onClose();
        }}
      >
        <label className="block space-y-1.5">
          <span className="text-base font-bold">പേര്</span>
          <input className="field" value={form.name} onChange={(e) => set({ name: e.target.value })} />
        </label>
        <label className="block space-y-1.5">
          <span className="text-base font-bold">ഫോൺ നമ്പർ</span>
          <input className="field tabular-nums" type="tel" value={form.phone} onChange={(e) => set({ phone: e.target.value })} />
        </label>
        <div className="space-y-2">
          <label className="block space-y-1.5">
            <span className="text-base font-bold">ബന്ധം</span>
            <input className="field" value={form.relation} onChange={(e) => set({ relation: e.target.value })} />
          </label>
          <div className="flex flex-wrap gap-2">
            {RELATIONS.map((r) => (
              <Button key={r} tone={form.relation === r ? 'teal' : 'plain'} className="min-h-11 px-3 text-sm" onClick={() => set({ relation: r })}>
                {r}
              </Button>
            ))}
          </div>
        </div>
        <Toggle label="പ്രിയപ്പെട്ടത്" hint="വേഗത്തിൽ വിളിക്കാനുള്ള പട്ടികയിൽ കാണിക്കും" icon={<Star className="size-6 shrink-0" aria-hidden />} on={form.favorite} onChange={(favorite) => set({ favorite })} />
        <Toggle label="SOS നമ്പർ" hint="അടിയന്തര ഘട്ടത്തിൽ വിളിക്കാൻ" icon={<ShieldAlert className="size-6 shrink-0 text-red-700 dark:text-red-400" aria-hidden />} on={form.sos} onChange={(sosOn) => set({ sos: sosOn })} />
        <Button type="submit" tone="blue" disabled={!ready} className="min-h-15 w-full text-lg">സേവ് ചെയ്യുക</Button>
      </form>
    </Sheet>
  );
}
