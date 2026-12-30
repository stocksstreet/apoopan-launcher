import type { ApoopanNative } from './native';

/** Stand-in used by `npm run dev`, so the screens can be tried in a browser. */
export class DemoNative implements ApoopanNative {
  private log(what: string, detail?: unknown) {
    console.info(`[demo] ${what}`, detail ?? '');
  }
  async getStatus() {
    return { network: 'wifi' as const, battery: 82, charging: false };
  }
  async isDefaultHome() {
    return { value: false };
  }
  async openSettings(o: { target: string }) {
    this.log('openSettings', o);
  }
  async getInstalledApps() {
    return {
      apps: [
        ['Calculator', 'demo.calculator'], ['Camera', 'demo.camera'],
        ['Facebook', 'com.facebook.katana'], ['Gallery', 'demo.gallery'],
        ['Maps', 'demo.maps'], ['Radio', 'demo.radio'],
        ['WhatsApp', 'com.whatsapp'], ['YouTube', 'com.google.android.youtube'],
      ].map(([name, packageName]) => ({ name, packageName })),
    };
  }
  async launchApp(o: { packageName: string }) {
    this.log('launchApp', o);
    return { launched: true };
  }
  async call(o: { number: string; direct: boolean }) {
    this.log('call', o);
    return { direct: o.direct };
  }
  async composeSms(o: { number: string; body?: string }) {
    this.log('composeSms', o);
  }
  async openSmsApp() {
    this.log('openSmsApp');
    return { launched: true };
  }
  async openWhatsAppChat(o: { number: string }) {
    this.log('openWhatsAppChat', o);
    return { launched: true };
  }
  async getContacts() {
    return {
      contacts: [
        { name: 'അനിൽ', phone: '+91 90000 00001' },
        { name: 'ബിന്ദു', phone: '+91 90000 00002' },
        { name: 'ഡോ. മേനോൻ', phone: '+91 90000 00003' },
        { name: 'രാധാമണി', phone: '+91 90000 00004' },
      ],
    };
  }
  async getSms(o: { ask: boolean }) {
    if (!o.ask) throw new Error('not allowed yet');
    const hour = 3_600_000;
    return {
      messages: [
        { sender: 'അനിൽ', phone: '+91 90000 00001', text: 'അച്ഛാ, വൈകുന്നേരം വിളിക്കാം.', date: Date.now() - hour, unread: true },
        { sender: 'ബിന്ദു', phone: '+91 90000 00002', text: 'മരുന്ന് കഴിച്ചോ?', date: Date.now() - 26 * hour, unread: false },
      ],
    };
  }
  async setTorch(o: { enabled: boolean }) {
    return o;
  }
  async speak(o: { text: string }) {
    this.log('speak', o.text);
    return { spoken: true };
  }
  async stopSpeaking() {}
  async listen() {
    return { transcript: '' };
  }
}
