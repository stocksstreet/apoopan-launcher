import { useEffect, useState } from 'react';

export type TextScale = 'normal' | 'large' | 'xlarge';
export type WidgetId = 'calendar' | 'quickContacts' | 'reminder' | 'tools';

export interface Contact {
  id: string;
  name: string;
  /** മകൻ, മകൾ… Empty for numbers copied from the phone. */
  relation: string;
  phone: string;
  favorite: boolean;
  sos: boolean;
}
export type NewContact = Omit<Contact, 'id'>;

export interface Tile {
  name: string;
  packageName: string;
}

export interface Settings {
  textScale: TextScale;
  theme: 'day' | 'night';
  voice: boolean;
  directCall: boolean;
  widgets: WidgetId[];
  reminder: string;
  /** Apps on the front screen. WhatsApp and Facebook to begin with. */
  tiles: Tile[];
  /** Days to move the Hijri date by, to match the local moon sighting. */
  hijriAdjust: number;
}

export const DEFAULT_SETTINGS: Settings = {
  textScale: 'large',
  theme: 'day',
  voice: true,
  directCall: false,
  widgets: ['calendar'],
  reminder: '',
  tiles: [
    { name: 'വാട്ട്‌സ്ആപ്പ്', packageName: 'com.whatsapp' },
    { name: 'ഫേസ്ബുക്ക്', packageName: 'com.facebook.katana' },
  ],
  hijriAdjust: 0,
};

/** Social apps offered in Settings, with Malayalam names. */
export const SOCIAL_APPS: Tile[] = [
  { name: 'വാട്ട്‌സ്ആപ്പ്', packageName: 'com.whatsapp' },
  { name: 'വാട്ട്‌സ്ആപ്പ് ബിസിനസ്', packageName: 'com.whatsapp.w4b' },
  { name: 'ഫേസ്ബുക്ക്', packageName: 'com.facebook.katana' },
  { name: 'ഫേസ്ബുക്ക് ലൈറ്റ്', packageName: 'com.facebook.lite' },
  { name: 'മെസ്സഞ്ചർ', packageName: 'com.facebook.orca' },
  { name: 'യൂട്യൂബ്', packageName: 'com.google.android.youtube' },
  { name: 'ഇൻസ്റ്റഗ്രാം', packageName: 'com.instagram.android' },
  { name: 'ടെലിഗ്രാം', packageName: 'org.telegram.messenger' },
  { name: 'ഗൂഗിൾ മീറ്റ്', packageName: 'com.google.android.apps.tachyon' },
];

/** Opened instead when the first app is not on the phone. */
export const ALTERNATIVES: Record<string, string> = {
  'com.whatsapp': 'com.whatsapp.w4b',
  'com.facebook.katana': 'com.facebook.lite',
};

export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const value = JSON.parse(raw);
    if (Array.isArray(fallback)) return Array.isArray(value) ? (value as T) : fallback;
    return { ...fallback, ...value };
  } catch {
    return fallback;
  }
}

/** State that is kept on the phone. */
export function useStored<T>(key: string, fallback: T) {
  const [value, setValue] = useState<T>(() => load(key, fallback));
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage full or blocked: keep working from memory */
    }
  }, [key, value]);
  return [value, setValue] as const;
}

export const newId = () => crypto.randomUUID();
