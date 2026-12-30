import { Mic, Send } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { native } from '../lib/native';
import { Button, Sheet } from './ui';

const EXAMPLES = ['മകനെ വിളിക്കൂ', 'വാട്ട്‌സ്ആപ്പ് തുറക്കൂ', 'ഇന്നത്തെ നക്ഷത്രം', 'സന്ദേശം വായിക്കൂ', 'കലണ്ടർ തുറക്കൂ', 'ആംബുലൻസ് വിളിക്കൂ'];

/** `onCommand` returns a reply to show, or nothing when it has acted. */
export function Voice({ onCommand, onClose }: { onCommand: (said: string) => string | void; onClose: () => void }) {
  const [listening, setListening] = useState(false);
  const [said, setSaid] = useState('');
  const [reply, setReply] = useState('');
  const [typed, setTyped] = useState('');
  const started = useRef(false);

  function submit(text: string) {
    setSaid(text);
    setReply(onCommand(text) ?? '');
  }

  async function listen() {
    setReply('');
    setListening(true);
    try {
      const { transcript } = await native.listen();
      if (transcript.trim()) submit(transcript.trim());
    } catch {
      setReply('ഈ ഫോണിൽ ശബ്ദം തിരിച്ചറിയാൻ കഴിയുന്നില്ല. താഴെ തൊടുകയോ എഴുതുകയോ ചെയ്യാം.');
    } finally {
      setListening(false);
    }
  }

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void listen();
  }, []);

  return (
    <Sheet title="സംസാരിക്കൂ" onClose={onClose}>
      <div className="flex flex-col items-center gap-3 text-center">
        <button
          type="button"
          onClick={listen}
          disabled={listening}
          aria-label="വീണ്ടും സംസാരിക്കുക"
          className={`flex size-26 items-center justify-center rounded-full text-white transition active:scale-95 ${listening ? 'animate-pulse bg-red-700' : 'bg-teal-800 dark:bg-teal-700'}`}
        >
          <Mic className="size-12" aria-hidden />
        </button>
        <p className="text-lg font-bold">{listening ? 'കേൾക്കുന്നു…' : 'പറയാൻ മൈക്കിൽ തൊടൂ'}</p>
      </div>
      {said && (
        <div className="card p-4">
          <p className="muted text-sm">നിങ്ങൾ പറഞ്ഞത്</p>
          <p className="text-lg font-bold">{said}</p>
        </div>
      )}
      {reply && <p role="status" className="rounded-3xl bg-teal-50 p-4 text-base font-bold text-teal-950 dark:bg-teal-950 dark:text-teal-50">{reply}</p>}
      <div className="grid grid-cols-2 gap-2.5">
        {EXAMPLES.map((text) => (
          <Button key={text} className="text-sm" onClick={() => submit(text)}>{text}</Button>
        ))}
      </div>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (typed.trim()) submit(typed.trim());
          setTyped('');
        }}
      >
        <input className="field" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="ഇവിടെ എഴുതാം" aria-label="ആജ്ഞ എഴുതുക" />
        <Button type="submit" tone="teal" aria-label="അയക്കുക" disabled={!typed.trim()}><Send className="size-6" aria-hidden /></Button>
      </form>
    </Sheet>
  );
}
