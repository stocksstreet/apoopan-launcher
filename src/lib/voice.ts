import type { Contact, Tile } from './store';

export type Screen = 'home' | 'calendar' | 'dialer' | 'contacts' | 'messages' | 'apps';

export type Command =
  | { do: 'emergency' }
  | { do: 'call'; name: string; phone: string }
  | { do: 'whatsapp'; contact: Contact }
  | { do: 'sms'; contact: Contact }
  | { do: 'readSms' }
  | { do: 'today' }
  | { do: 'launch'; tile: Tile }
  | { do: 'open'; screen: Screen }
  | { do: 'noContact' }
  | { do: 'unknown' };

/** Ways people say each relation. Saved contacts are matched against these. */
const RELATIONS: string[][] = [
  ['മരുമകൻ', 'മരുമകനെ', 'മരുമകന്', 'son-in-law'],
  ['മരുമകൾ', 'മരുമകളെ', 'മരുമകൾക്ക്', 'daughter-in-law'],
  ['മകൻ', 'മകനെ', 'മകന്', 'മോൻ', 'മോനെ', 'മോന്', 'son'],
  ['മകൾ', 'മകളെ', 'മകൾക്ക്', 'മോൾ', 'മോളെ', 'മോൾക്ക്', 'daughter'],
  ['ഭാര്യ', 'ഭാര്യയെ', 'ഭാര്യക്ക്', 'ഭാര്യയ്ക്ക്', 'wife'],
  ['ഭർത്താവ്', 'ഭർത്താവിനെ', 'ഭർത്താവിന്', 'husband'],
  ['ഡോക്ടർ', 'ഡോക്ടറെ', 'ഡോക്ടർക്ക്', 'doctor'],
  ['അമ്മ', 'അമ്മയെ', 'അമ്മയ്ക്ക്', 'അമ്മക്ക്', 'mother'],
  ['അച്ഛൻ', 'അച്ഛനെ', 'അച്ഛന്', 'father'],
  ['സഹോദരൻ', 'സഹോദരനെ', 'ചേട്ടൻ', 'ചേട്ടനെ', 'അനിയൻ', 'അനിയനെ', 'brother'],
  ['സഹോദരി', 'സഹോദരിയെ', 'ചേച്ചി', 'ചേച്ചിയെ', 'അനിയത്തി', 'അനിയത്തിയെ', 'sister'],
  ['അയൽവാസി', 'അയൽവാസിയെ', 'neighbour', 'neighbor'],
];

const normalize = (s: string) =>
  s.normalize('NFC').toLowerCase()
    // Old phones write chillu letters as consonant + virama + ZWJ.
    .replace(/ന്\u200d/g, 'ൻ').replace(/ണ്\u200d/g, 'ൺ').replace(/ര്\u200d/g, 'ർ')
    .replace(/ല്\u200d/g, 'ൽ').replace(/ള്\u200d/g, 'ൾ')
    .replace(/[\u200c\u200d]/g, '')
    .replace(/[.,!?'"“”‘’]/g, '')
    .replace(/\s+/g, ' ').trim();

/** Case endings: അനിൽ → അനിലിനെ, ബിന്ദു → ബിന്ദുവിനെ, രാധ → രാധയെ. */
const ENDINGS = ['', 'നെ', 'െ', 'ിനെ', 'വിനെ', 'യെ', 'ന്', 'ിന്', 'വിന്', 'ക്ക്', 'യ്ക്ക്', 'യ്ക്ക്', 'ുമായി', 'യുമായി'];
const CHILLU: Record<string, string> = { ൻ: 'ന', ൽ: 'ല', ൾ: 'ള', ർ: 'റ', ൺ: 'ണ' };

function nameForms(name: string): string[] {
  const last = name.at(-1) ?? '';
  const stems = [name];
  if (CHILLU[last]) stems.push(name.slice(0, -1) + CHILLU[last]);
  if (last === 'ർ') stems.push(name.slice(0, -1) + 'ര');
  if (last === 'ൻ') stems.push(name.slice(0, -1));
  return stems.flatMap((stem) => ENDINGS.map((end) => stem + end));
}

export function findContact(said: string, contacts: Contact[]): Contact | undefined {
  const words = normalize(said).split(' ');
  const text = ` ${words.join(' ')} `;
  // Contacts the family marked come first when two people match.
  const ranked = [...contacts].sort(
    (a, b) => Number(b.sos) - Number(a.sos) || Number(b.favorite) - Number(a.favorite),
  );

  for (const c of ranked) {
    const name = normalize(c.name);
    if (name.length > 1 && nameForms(name).some((form) => text.includes(` ${form} `))) return c;
  }
  for (const forms of RELATIONS) {
    if (!forms.some((form) => words.includes(normalize(form)))) continue;
    const match = ranked.find((c) => c.relation && forms.some((f) => normalize(f) === normalize(c.relation)));
    if (match) return match;
  }
  // First name only: "അനിൽ" for "അനിൽ കുമാർ".
  for (const c of ranked) {
    const first = normalize(c.name).split(' ')[0];
    if (first.length > 2 && nameForms(first).some((form) => words.includes(form))) return c;
  }
}

export function understand(said: string, contacts: Contact[], tiles: Tile[]): Command {
  const text = normalize(said);
  const has = (...keys: string[]) => keys.some((k) => text.includes(normalize(k)));
  if (!text) return { do: 'unknown' };

  if (has('ആംബുലൻസ്', 'അടിയന്തര', 'അത്യാവശ്യം', 'രക്ഷിക്ക', 'ambulance', 'emergency') || text === '108' || text === '112' || text === 'sos')
    return { do: 'emergency' };

  const contact = findContact(said, contacts);

  if (has('വാട്ട്സ്ആപ്പ', 'വാട്സ്ആപ്പ', 'വാട്ട്സാപ്പ', 'വാട്സാപ്പ', 'whatsapp')) {
    if (contact) return { do: 'whatsapp', contact };
    return { do: 'launch', tile: { name: 'വാട്ട്‌സ്ആപ്പ്', packageName: 'com.whatsapp' } };
  }
  if (has('സന്ദേശ', 'മെസ്സേജ്', 'മെസേജ്', 'എസ്എംഎസ്', 'sms', 'message')) {
    if (has('വായിക്ക', 'വായിച്ച', 'read')) return { do: 'readSms' };
    if (contact) return { do: 'sms', contact };
    return { do: 'open', screen: 'messages' };
  }
  if (has('വിളിക്ക', 'വിളി', 'കോൾ', 'call')) {
    if (contact) return { do: 'call', name: contact.name, phone: contact.phone };
    const number = text.replace(/[^\d+]/g, '');
    if (number.length >= 3) return { do: 'call', name: number, phone: number };
    return { do: 'noContact' };
  }
  if (has('കലണ്ടർ', 'calendar')) return { do: 'open', screen: 'calendar' };
  if (has('നക്ഷത്രം', 'നാള്', 'ഇന്നത്തെ', 'തീയതി', 'തിയതി', 'കൊല്ലവർഷം', 'ഹിജ്റ', 'ശകവർഷം', 'today', 'date'))
    return { do: 'today' };
  if (has('ആപ്പുകൾ', 'all apps')) return { do: 'open', screen: 'apps' };
  if (has('കോൺടാക്റ്റ്', 'കോണ്ടാക്ട്', 'നമ്പറുകൾ', 'contacts')) return { do: 'open', screen: 'contacts' };

  const tile = tiles.find((t) => text.includes(normalize(t.name).replace(/്$/, '')));
  if (tile) return { do: 'launch', tile };

  if (has('ഫോൺ', 'ഡയൽ', 'phone', 'dial')) return { do: 'open', screen: 'dialer' };
  if (has('ഹോം', 'തിരികെ', 'home')) return { do: 'open', screen: 'home' };
  if (contact) return { do: 'call', name: contact.name, phone: contact.phone };
  return { do: 'unknown' };
}
