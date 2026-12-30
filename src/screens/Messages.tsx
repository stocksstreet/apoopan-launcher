import { ExternalLink, MessageSquareText, PenLine, Phone, Reply, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { ENGLISH_MONTHS } from '../calendar/names';
import { partOfDay } from '../calendar/calendar';
import { Button, ScreenFrame, Sheet } from '../components/ui';
import { native, type SmsMessage } from '../lib/native';
import { cleanNumber } from '../lib/phone';
import type { Contact } from '../lib/store';

const QUICK = ['ഞാൻ സുഖമായിരിക്കുന്നു', 'തിരിച്ചു വിളിക്കാം', 'ശരി, മനസ്സിലായി', 'മരുന്ന് കഴിച്ചു', 'വീട്ടിലുണ്ട്', 'ദയവായി വിളിക്കൂ'];

export interface Recipient { name: string; phone: string }

function when(ms: number) {
  const d = new Date(ms);
  const time = `${partOfDay(d.getHours())} ${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`;
  return new Date().toDateString() === d.toDateString() ? `ഇന്ന് ${time}` : `${ENGLISH_MONTHS[d.getMonth()]} ${d.getDate()}, ${time}`;
}

interface Props {
  messages: SmsMessage[] | undefined;
  contacts: Contact[];
  writeTo?: Recipient;
  onBack: () => void;
  onAllow: () => void;
  onRead: (text: string) => void;
  onCall: (name: string, phone: string) => void;
  onSend: (phone: string, body: string) => void;
}

export function Messages(p: Props) {
  const [writing, setWriting] = useState<Recipient | 'new' | undefined>(p.writeTo);
  return (
    <ScreenFrame
      title="സന്ദേശം"
      onBack={p.onBack}
      action={<Button tone="amber" aria-label="പുതിയ സന്ദേശം" onClick={() => setWriting('new')}><PenLine className="size-6" aria-hidden /></Button>}
    >
      {p.messages === undefined && (
        <div className="card space-y-3 p-4">
          <p className="text-lg">വന്ന SMS സന്ദേശങ്ങൾ ഇവിടെ വലുതായി വായിക്കാനും കേൾക്കാനും അനുമതി നൽകുക.</p>
          <Button tone="amber" className="w-full" onClick={p.onAllow}><MessageSquareText className="size-5" aria-hidden />SMS കാണിക്കുക</Button>
        </div>
      )}
      {p.messages?.length === 0 && <p className="muted py-6 text-center text-lg">സന്ദേശങ്ങൾ ഒന്നും ഇല്ല</p>}
      {p.messages?.map((m, i) => (
        <article key={`${m.date}-${i}`} className={`card space-y-2 p-4 ${m.unread ? 'border-2 border-amber-600 dark:border-amber-500' : ''}`}>
          <h2 className="text-lg leading-tight font-bold">{m.sender}{m.unread && <span className="text-base text-amber-800 dark:text-amber-300"> · പുതിയത്</span>}</h2>
          <p className="muted text-sm">{when(m.date)}</p>
          <p className="text-lg break-words whitespace-pre-wrap select-text">{m.text}</p>
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <Button aria-label="വായിച്ചു കേൾക്കുക" className="col-span-2" onClick={() => p.onRead(`${m.sender}. ${m.text}`)}><Volume2 className="size-6" aria-hidden />കേൾക്കുക</Button>
            {cleanNumber(m.phone).length >= 5 && !/[a-z]/i.test(m.phone) && (
              <>
                <Button aria-label="മറുപടി എഴുതുക" onClick={() => setWriting({ name: m.sender, phone: m.phone })}><Reply className="size-6" aria-hidden /></Button>
                <Button tone="green" aria-label={`${m.sender} വിളിക്കുക`} onClick={() => p.onCall(m.sender, m.phone)}><Phone className="size-6" aria-hidden /></Button>
              </>
            )}
          </div>
        </article>
      ))}
      <Button className="w-full" onClick={() => native.openSmsApp()}><ExternalLink className="size-5" aria-hidden />ഫോണിലെ SMS ആപ്പ് തുറക്കുക</Button>

      {writing && <Compose to={writing === 'new' ? undefined : writing} contacts={p.contacts} onSend={p.onSend} onClose={() => setWriting(undefined)} />}
    </ScreenFrame>
  );
}

function Compose({ to, contacts, onSend, onClose }: { to?: Recipient; contacts: Contact[]; onSend: Props['onSend']; onClose: () => void }) {
  const [person, setPerson] = useState(to);
  const [query, setQuery] = useState('');
  const [text, setText] = useState('');
  const search = query.trim().toLowerCase();
  const matches = contacts
    .filter((c) => (search ? c.name.toLowerCase().includes(search) || c.relation.includes(search) || c.phone.includes(search) : c.favorite || c.sos))
    .slice(0, 6);
  const typedNumber = cleanNumber(query);

  const send = (body: string) => {
    if (!person) return;
    onSend(person.phone, body);
    onClose();
  };

  if (!person)
    return (
      <Sheet title="ആർക്കാണ് സന്ദേശം?" onClose={onClose}>
        <input className="field" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="പേര് അല്ലെങ്കിൽ നമ്പർ" aria-label="പേര് അല്ലെങ്കിൽ നമ്പർ" />
        <div className="grid gap-2.5">
          {matches.map((c) => <Button key={c.id} className="justify-start text-lg" onClick={() => setPerson(c)}>{c.name}{c.relation && <span className="muted text-base font-medium">{c.relation}</span>}</Button>)}
          {typedNumber.length >= 5 && <Button tone="amber" onClick={() => setPerson({ name: typedNumber, phone: typedNumber })}>{typedNumber} എന്ന നമ്പറിലേക്ക്</Button>}
        </div>
      </Sheet>
    );

  return (
    <Sheet title={person.name} onClose={onClose}>
      <p className="muted text-base">ഒന്നിൽ തൊടുമ്പോൾ SMS ആപ്പ് തുറക്കും. അവിടെ “Send” അമർത്തിയാൽ സന്ദേശം പോകും.</p>
      <div className="grid gap-2.5">
        {QUICK.map((q) => <Button key={q} className="justify-start text-left text-lg" onClick={() => send(q)}>{q}</Button>)}
      </div>
      <form className="space-y-2.5" onSubmit={(e) => { e.preventDefault(); if (text.trim()) send(text.trim()); }}>
        <input className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder="സന്ദേശം എഴുതുക" aria-label="സന്ദേശം" />
        <Button type="submit" tone="amber" className="w-full" disabled={!text.trim()}>SMS ആപ്പിൽ തുറക്കുക</Button>
      </form>
    </Sheet>
  );
}
