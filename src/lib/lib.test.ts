import { describe, expect, it } from 'vitest';
import { onlyNew, phoneKey, whatsAppNumber } from './phone';
import type { Contact } from './store';
import { parseVcf } from './vcard';
import { understand } from './voice';

const contact = (name: string, relation: string, phone: string): Contact => ({
  id: name, name, relation, phone, favorite: true, sos: false,
});
const contacts = [
  contact('അനിൽ കുമാർ', 'മകൻ', '9000000001'),
  contact('ബിന്ദു', 'മകൾ', '9000000002'),
  contact('സുരേഷ്', 'മരുമകൻ', '9000000003'),
  contact('രാധ', '', '9000000004'),
];
const tiles = [
  { name: 'ഫേസ്ബുക്ക്', packageName: 'com.facebook.katana' },
  { name: 'യൂട്യൂബ്', packageName: 'com.google.android.youtube' },
];
const hear = (said: string) => understand(said, contacts, tiles);

describe('voice commands', () => {
  it.each([
    ['മകനെ വിളിക്കൂ', '9000000001'],
    ['മോളെ വിളിക്കൂ', '9000000002'],
    ['മരുമകനെ വിളിക്കൂ', '9000000003'],
    ['അനിലിനെ വിളിക്കൂ', '9000000001'],
    ['ബിന്ദുവിനെ വിളിക്കൂ', '9000000002'],
    ['രാധയെ വിളിക്കൂ', '9000000004'],
    ['call 98765 43210', '9876543210'],
  ])('%s', (said, phone) => {
    expect(hear(said)).toMatchObject({ do: 'call', phone });
  });

  it.each([
    ['ആംബുലൻസ് വിളിക്കൂ', { do: 'emergency' }],
    ['വാട്ട്‌സ്ആപ്പ് തുറക്കൂ', { do: 'launch', tile: { packageName: 'com.whatsapp' } }],
    ['വാട്സാപ്പിൽ മകളെ വിളിക്കൂ', { do: 'whatsapp', contact: { phone: '9000000002' } }],
    ['മകന് സന്ദേശം അയക്കൂ', { do: 'sms', contact: { phone: '9000000001' } }],
    ['സന്ദേശം വായിക്കൂ', { do: 'readSms' }],
    ['ഇന്നത്തെ നക്ഷത്രം ഏതാണ്', { do: 'today' }],
    ['കലണ്ടർ തുറക്കൂ', { do: 'open', screen: 'calendar' }],
    ['ഫേസ്ബുക്ക് തുറക്കൂ', { do: 'launch', tile: { packageName: 'com.facebook.katana' } }],
    ['ഫോൺ തുറക്കൂ', { do: 'open', screen: 'dialer' }],
    ['കൃഷ്ണനെ വിളിക്കൂ', { do: 'noContact' }],
    ['ചായ വേണം', { do: 'unknown' }],
  ])('%s', (said, expected) => {
    expect(hear(said)).toMatchObject(expected);
  });
});

describe('phone numbers', () => {
  it('treats +91, 0 and plain numbers as the same person', () => {
    expect(phoneKey('+91 90000 00001')).toBe(phoneKey('090000-00001'));
    expect(onlyNew(contacts, [{ name: 'A', phone: '+91 9000000001' }, { name: 'B', phone: '123456' }])).toHaveLength(1);
  });
  it('adds the country code for WhatsApp', () => {
    expect(whatsAppNumber('09000000001')).toBe('919000000001');
    expect(whatsAppNumber('+254 700 000 000')).toBe('254700000000');
  });
});

describe('vcf import', () => {
  it('reads plain, grouped and quoted-printable cards', () => {
    const vcf = [
      'BEGIN:VCARD', 'VERSION:3.0', 'FN:Anil', 'item1.TEL;TYPE=CELL:+91 90000 00001', 'END:VCARD',
      'BEGIN:VCARD', 'N;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:;=E0=B4=85=E0=B4=AE=E0=B5=8D=E0=B4=AE;;;',
      'TEL:12345', 'END:VCARD',
      'BEGIN:VCARD', 'FN:No number', 'END:VCARD',
    ].join('\r\n');
    expect(parseVcf(vcf)).toEqual([
      { name: 'Anil', phone: '+91 90000 00001' },
      { name: 'അമ്മ', phone: '12345' },
    ]);
  });
});
