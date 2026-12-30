import { FileUp, MessageCircle, MessageSquare, Pencil, Phone, Smartphone, Trash2, UserPlus } from 'lucide-react';
import { useDeferredValue, useMemo, useRef, useState } from 'react';
import { ContactForm } from '../components/ContactForm';
import { Button, Letter, ScreenFrame, type ConfirmRequest } from '../components/ui';
import type { PhoneContact } from '../lib/native';
import type { Contact, NewContact } from '../lib/store';
import { parseVcf } from '../lib/vcard';

const PAGE = 40;

interface Props {
  contacts: Contact[];
  onBack: () => void;
  onCall: (name: string, phone: string) => void;
  onSms: (c: Contact) => void;
  onWhatsApp: (c: Contact) => void;
  onAdd: (c: NewContact) => void;
  onUpdate: (c: Contact) => void;
  onDelete: (id: string) => void;
  onImport: (list: PhoneContact[]) => void;
  onCopyFromPhone: () => Promise<void>;
  confirm: (request: ConfirmRequest) => void;
}

export function Contacts(p: Props) {
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Contact | 'new'>();
  const [open, setOpen] = useState<string>();
  const [shown, setShown] = useState(PAGE);
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const search = useDeferredValue(query.trim().toLowerCase());

  const found = useMemo(() => {
    const digits = search.replace(/\D/g, '');
    return p.contacts
      .filter((c) => !search || c.name.toLowerCase().includes(search) || c.relation.includes(search) || (digits !== '' && c.phone.replace(/\D/g, '').includes(digits)))
      .sort((a, b) => Number(b.favorite || b.sos) - Number(a.favorite || a.sos) || a.name.localeCompare(b.name, 'ml'));
  }, [p.contacts, search]);

  async function copy() {
    setBusy(true);
    await p.onCopyFromPhone();
    setBusy(false);
  }

  return (
    <ScreenFrame
      title="നമ്പറുകൾ"
      onBack={p.onBack}
      action={<Button tone="blue" aria-label="പുതിയ നമ്പർ ചേർക്കുക" onClick={() => setEditing('new')}><UserPlus className="size-6" aria-hidden /></Button>}
    >
      {p.contacts.length > 3 && (
        <input className="field" type="search" value={query} placeholder="പേര് തിരയുക" aria-label="പേര് തിരയുക" onChange={(e) => { setQuery(e.target.value); setShown(PAGE); }} />
      )}

      {p.contacts.length === 0 && (
        <p className="text-lg">നമ്പറുകൾ ഒന്നും ഇല്ല. ഫോണിലുള്ളവ എടുക്കുകയോ പുതിയത് ചേർക്കുകയോ ചെയ്യാം.</p>
      )}
      {p.contacts.length > 0 && found.length === 0 && <p className="muted py-6 text-center text-lg">ആരെയും കണ്ടെത്തിയില്ല</p>}

      <ul className="space-y-2.5">
        {found.slice(0, shown).map((c) => (
          <li key={c.id} className="card p-3">
            <div className="flex items-center gap-3">
              <button type="button" aria-expanded={open === c.id} onClick={() => setOpen(open === c.id ? undefined : c.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                <Letter name={c.name} className="size-14 text-2xl" />
                <span className="min-w-0">
                  <span className="block text-lg leading-tight font-bold">{c.name}</span>
                  <span className="muted block text-sm tabular-nums">{c.relation || c.phone}{c.sos && <b className="text-red-700 dark:text-red-400"> · SOS</b>}</span>
                </span>
              </button>
              <Button tone="green" aria-label={`${c.name} വിളിക്കുക`} className="size-15 shrink-0 px-0" onClick={() => p.onCall(c.name, c.phone)}>
                <Phone className="size-7" aria-hidden />
              </Button>
            </div>
            {open === c.id && (
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                {c.relation && <p className="col-span-2 text-lg tabular-nums">{c.phone}</p>}
                <Button tone="amber" className="flex-col gap-1" onClick={() => p.onSms(c)}><MessageSquare className="size-5" aria-hidden />സന്ദേശം</Button>
                <Button tone="green" className="flex-col gap-1 px-1" onClick={() => p.onWhatsApp(c)}><MessageCircle className="size-5" aria-hidden />വാട്ട്‌സ്ആപ്പ്</Button>
                <Button className="flex-col gap-1" onClick={() => setEditing(c)}><Pencil className="size-5" aria-hidden />തിരുത്തുക</Button>
                <Button className="flex-col gap-1 text-red-700 dark:text-red-400" onClick={() => p.confirm({ text: `${c.name} എന്ന നമ്പർ ഈ ലോഞ്ചറിൽ നിന്ന് മായ്ക്കട്ടെ? ഫോണിലെ കോൺടാക്റ്റ് മായില്ല.`, yes: 'മായ്ക്കുക', onYes: () => p.onDelete(c.id) })}>
                  <Trash2 className="size-5" aria-hidden />മായ്ക്കുക
                </Button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {found.length > shown && <Button className="w-full" onClick={() => setShown((n) => n + PAGE)}>കൂടുതൽ കാണിക്കുക ({found.length - shown})</Button>}

      <div className="grid gap-2.5">
        <Button tone={p.contacts.length === 0 ? 'blue' : 'plain'} disabled={busy} onClick={copy}>
          <Smartphone className="size-5 shrink-0" aria-hidden />ഫോണിലെ നമ്പറുകൾ എടുക്കുക
        </Button>
        <Button onClick={() => file.current?.click()}><FileUp className="size-5 shrink-0" aria-hidden />.vcf ഫയലിൽ നിന്ന് എടുക്കുക</Button>
        <input
          ref={file} type="file" accept=".vcf,text/vcard,text/x-vcard" className="hidden"
          onChange={async (e) => {
            const chosen = e.target.files?.[0];
            e.target.value = '';
            if (chosen) p.onImport(parseVcf(await chosen.text()));
          }}
        />
      </div>

      {editing && (
        <ContactForm
          contact={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(undefined)}
          onSave={(c) => (editing === 'new' ? p.onAdd(c) : p.onUpdate({ ...c, id: editing.id }))}
        />
      )}
    </ScreenFrame>
  );
}
