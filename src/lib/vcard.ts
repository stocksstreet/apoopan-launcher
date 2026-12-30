import type { PhoneContact } from './native';

function decodeQuotedPrintable(text: string): string {
  const bytes: number[] = [];
  const encoder = new TextEncoder();
  for (let i = 0; i < text.length; i++) {
    const hex = text.slice(i + 1, i + 3);
    if (text[i] === '=' && /^[0-9a-f]{2}$/i.test(hex)) {
      bytes.push(parseInt(hex, 16));
      i += 2;
    } else bytes.push(...encoder.encode(text[i]));
  }
  return new TextDecoder().decode(new Uint8Array(bytes));
}

/** Reads names and first phone numbers from a .vcf file. */
export function parseVcf(text: string): PhoneContact[] {
  const cards = text
    .replace(/\r\n?/g, '\n')
    .replace(/=\n/g, '') // soft line break in quoted-printable
    .replace(/\n[ \t]/g, '') // folded line
    .split(/BEGIN:VCARD/i)
    .slice(1);

  const result: PhoneContact[] = [];
  for (const card of cards) {
    let fullName = '';
    let parts = '';
    let phone = '';
    for (const line of card.split('\n')) {
      const colon = line.indexOf(':');
      if (colon < 0) continue;
      const key = line.slice(0, colon).trim().toUpperCase().replace(/^ITEM\d+\./, '');
      let value = line.slice(colon + 1).trim();
      if (key.includes('QUOTED-PRINTABLE')) value = decodeQuotedPrintable(value);
      const field = key.split(';')[0];
      if (field === 'FN') fullName = value;
      else if (field === 'N') {
        const [last = '', first = ''] = value.split(';');
        parts = `${first} ${last}`.trim();
      } else if (field === 'TEL' && !phone) phone = value.replace(/^tel:/i, '');
    }
    const name = fullName || parts;
    if (name && phone.replace(/\D/g, '').length >= 3) result.push({ name, phone });
  }
  return result;
}
