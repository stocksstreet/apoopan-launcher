import { MessageSquare, Phone, UserPlus } from 'lucide-react';
import type { Contact } from '../lib/store';
import { Button, Letter, Sheet } from './ui';

export const SOS_MESSAGE = 'അടിയന്തര സഹായം ആവശ്യമുണ്ട്! ദയവായി ഉടൻ വിളിക്കൂ.';

/** Indian emergency numbers. */
export const EMERGENCY = [
  { name: 'ആംബുലൻസ്', number: '108' },
  { name: 'പൊലീസ് / എല്ലാ സഹായവും', number: '112' },
];

export function Sos({
  contacts, onClose, onCall, onSms, onAdd,
}: {
  contacts: Contact[];
  onClose: () => void;
  onCall: (name: string, phone: string) => void;
  onSms: (phone: string, body: string) => void;
  onAdd: () => void;
}) {
  return (
    <Sheet title="SOS · അടിയന്തര സഹായം" onClose={onClose}>
      <div className="space-y-3">
        {EMERGENCY.map(({ name, number }) => (
          <Button key={number} tone="red" className="min-h-19 w-full justify-between rounded-3xl px-5 text-left" onClick={() => onCall(name, number)}>
            <span>
              <span className="block text-2xl tabular-nums">{number}</span>
              <span className="block text-base">{name}</span>
            </span>
            <Phone className="size-8 shrink-0" aria-hidden />
          </Button>
        ))}
        <p className="muted text-sm">നമ്പർ ഫോണിൽ തെളിയും. വിളിക്കാൻ പച്ച ബട്ടൺ അമർത്തുക.</p>
      </div>

      <div className="space-y-3">
        <h3 className="text-base font-bold">കുടുംബാംഗങ്ങൾ</h3>
        {contacts.map((c) => (
          <div key={c.id} className="card space-y-3 p-4">
            <div className="flex items-center gap-3">
              <Letter name={c.name} />
              <div className="min-w-0">
                <p className="truncate text-lg font-bold">{c.name}</p>
                <p className="muted truncate text-sm tabular-nums">{[c.relation, c.phone].filter(Boolean).join(' · ')}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <Button tone="green" className="flex-col gap-1" onClick={() => onCall(c.name, c.phone)}>
                <Phone className="size-5" aria-hidden /> വിളിക്കുക
              </Button>
              <Button tone="amber" className="flex-col gap-1" onClick={() => onSms(c.phone, SOS_MESSAGE)}>
                <MessageSquare className="size-5" aria-hidden /> SOS SMS
              </Button>
            </div>
          </div>
        ))}
        {contacts.length === 0 && (
          <p className="muted text-base">അടിയന്തര ഘട്ടത്തിൽ വിളിക്കേണ്ടവരുടെ നമ്പർ ഇവിടെ ചേർക്കാം.</p>
        )}
        <Button className="w-full" onClick={onAdd}>
          <UserPlus className="size-5" aria-hidden /> SOS നമ്പർ ചേർക്കുക
        </Button>
      </div>
    </Sheet>
  );
}
