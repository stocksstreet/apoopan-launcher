import type { Contact, NewContact } from './store';

/** Keeps digits and a leading +. Star and hash are kept for service codes. */
export const cleanNumber = (n: string) => n.replace(/[^\d+*#]/g, '');

/** Last ten digits: the same person with or without +91 or a leading 0. */
export function phoneKey(n: string): string {
  const digits = n.replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

/** WhatsApp needs the country code. Ten-digit numbers are taken as Indian. */
export function whatsAppNumber(n: string): string {
  const digits = n.replace(/\D/g, '').replace(/^0+/, '');
  return digits.length === 10 ? `91${digits}` : digits;
}

/** Contacts from `incoming` that are not in `existing` yet. */
export function onlyNew(existing: Contact[], incoming: { name: string; phone: string }[]): NewContact[] {
  const seen = new Set(existing.map((c) => phoneKey(c.phone)));
  const result: NewContact[] = [];
  for (const { name, phone } of incoming) {
    const key = phoneKey(phone);
    if (!name.trim() || key.length < 3 || seen.has(key)) continue;
    seen.add(key);
    result.push({ name: name.trim(), phone: phone.trim(), relation: '', favorite: false, sos: false });
  }
  return result;
}
