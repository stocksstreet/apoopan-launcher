import { useCallback, useEffect, useRef, useState } from 'react';
import { dayInfo, today } from './calendar/calendar';
import { ContactForm } from './components/ContactForm';
import { Sos } from './components/Sos';
import { Confirm, type ConfirmRequest } from './components/ui';
import { Voice } from './components/Voice';
import { native, type InstalledApp, type PhoneContact, type SmsMessage } from './lib/native';
import { cleanNumber, onlyNew, whatsAppNumber } from './lib/phone';
import { ALTERNATIVES, DEFAULT_SETTINGS, newId, useStored, type Contact, type NewContact, type Tile } from './lib/store';
import { understand, type Screen } from './lib/voice';
import { Apps } from './screens/Apps';
import { Calendar } from './screens/Calendar';
import { Contacts } from './screens/Contacts';
import { Dialer } from './screens/Dialer';
import { describeDay, Home } from './screens/Home';
import { Messages, type Recipient } from './screens/Messages';
import { Settings } from './screens/Settings';

type Overlay = 'sos' | 'addSos' | 'voice' | 'settings';

export function App() {
  const [settings, setSettings] = useStored('apoopan.settings', DEFAULT_SETTINGS);
  const [contacts, setContacts] = useStored<Contact[]>('apoopan.contacts', []);
  const [screen, setScreen] = useState<Screen>('home');
  const [overlay, setOverlay] = useState<Overlay>();
  const [confirm, setConfirm] = useState<ConfirmRequest>();
  const [toast, setToast] = useState('');
  const [apps, setApps] = useState<InstalledApp[]>([]);
  /** Read from the phone each time and never stored. */
  const [messages, setMessages] = useState<SmsMessage[]>();
  const [writeTo, setWriteTo] = useState<Recipient>();
  const [torch, setTorch] = useState(false);
  const [isDefaultHome, setDefaultHome] = useState(true);

  /* ---------- Appearance ---------- */

  useEffect(() => {
    document.documentElement.dataset.scale = settings.textScale;
    document.documentElement.classList.toggle('dark', settings.theme === 'night');
  }, [settings.textScale, settings.theme]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  /* ---------- Keeping up with the phone ---------- */

  const loadApps = useCallback(() => {
    native.getInstalledApps().then((r) => setApps(r.apps)).catch(() => {});
  }, []);

  const lastApps = useRef(0);
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== 'visible') return;
      native.isDefaultHome().then((r) => setDefaultHome(r.value)).catch(() => {});
      native.getSms({ ask: false }).then((r) => setMessages(r.messages)).catch(() => {});
      // Icons are heavy, so at most once every ten minutes.
      if (Date.now() - lastApps.current > 600_000) {
        lastApps.current = Date.now();
        loadApps();
      }
    };
    refresh();
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  }, [loadApps]);

  /* ---------- Actions ---------- */

  const open = (next: Screen) => {
    void native.stopSpeaking();
    setOverlay(undefined);
    setWriteTo(undefined);
    setScreen(next);
  };
  const goHome = () => open('home');

  // The phone's Home button, sent by MainActivity.java.
  useEffect(() => {
    const onHome = () => {
      void native.stopSpeaking();
      setConfirm(undefined);
      setOverlay(undefined);
      setWriteTo(undefined);
      setScreen('home');
    };
    window.addEventListener('apoopanHome', onHome);
    return () => window.removeEventListener('apoopanHome', onHome);
  }, []);

  async function speak(text: string) {
    try {
      const { spoken } = await native.speak({ text });
      if (!spoken) setToast('ഫോണിൽ മലയാളം ശബ്ദം ഇല്ല. ക്രമീകരണങ്ങളിൽ നിന്ന് ചേർക്കാം.');
    } catch {
      setToast('വായിക്കാൻ കഴിഞ്ഞില്ല');
    }
  }

  async function call(name: string, phone: string) {
    setOverlay(undefined);
    try {
      await native.call({ number: cleanNumber(phone), direct: settings.directCall });
    } catch {
      setToast(`${name} വിളിക്കാൻ കഴിഞ്ഞില്ല`);
    }
  }

  async function sendSms(phone: string, body: string) {
    setOverlay(undefined);
    try {
      await native.composeSms({ number: cleanNumber(phone), body });
      setToast('അയക്കാൻ SMS ആപ്പിൽ “Send” അമർത്തുക');
    } catch {
      setToast('SMS ആപ്പ് തുറക്കാൻ കഴിഞ്ഞില്ല');
    }
  }

  async function launch(tile: Tile) {
    for (const packageName of [tile.packageName, ALTERNATIVES[tile.packageName]]) {
      if (!packageName) continue;
      const result = await native.launchApp({ packageName }).catch(() => undefined);
      if (result?.launched) return;
    }
    setToast(`${tile.name} ഈ ഫോണിൽ ഇല്ല`);
  }

  async function whatsApp(c: Contact) {
    const result = await native.openWhatsAppChat({ number: whatsAppNumber(c.phone) }).catch(() => undefined);
    if (!result?.launched) setToast('വാട്ട്‌സ്ആപ്പ് ഈ ഫോണിൽ ഇല്ല');
  }

  async function toggleTorch() {
    try {
      setTorch((await native.setTorch({ enabled: !torch })).enabled);
    } catch {
      setToast('ടോർച്ച് ലഭ്യമല്ല');
    }
  }

  async function readSmsWithPermission() {
    try {
      const list = (await native.getSms({ ask: true })).messages;
      setMessages(list);
      return list;
    } catch {
      setToast('SMS വായിക്കാൻ അനുമതി ലഭിച്ചില്ല');
    }
  }

  /* ---------- Contacts ---------- */

  const addContact = (c: NewContact) => {
    setContacts((all) => [{ ...c, id: newId() }, ...all]);
    setToast(`${c.name} ചേർത്തു`);
  };

  function importContacts(list: PhoneContact[]) {
    const added = onlyNew(contacts, list);
    setContacts((all) => [...all, ...added.map((c) => ({ ...c, id: newId() }))]);
    setToast(
      added.length > 0 ? `${added.length} നമ്പർ ചേർത്തു`
      : list.length > 0 ? 'എല്ലാ നമ്പറുകളും നേരത്തേ ചേർത്തിട്ടുണ്ട്'
      : 'നമ്പറുകൾ ഒന്നും കണ്ടെത്തിയില്ല',
    );
  }

  async function copyFromPhone() {
    try {
      importContacts((await native.getContacts()).contacts);
    } catch {
      setToast('കോൺടാക്റ്റുകൾ എടുക്കാൻ അനുമതി ലഭിച്ചില്ല');
    }
  }

  /* ---------- Voice ---------- */

  function runCommand(said: string): string | void {
    const reply = (text: string) => {
      if (settings.voice) void speak(text);
      return text;
    };
    const command = understand(said, contacts, settings.tiles);
    switch (command.do) {
      case 'emergency':
        setOverlay('sos');
        return;
      case 'call':
        void call(command.name, command.phone);
        return;
      case 'whatsapp':
        setOverlay(undefined);
        void whatsApp(command.contact);
        return;
      case 'sms':
        open('messages');
        setWriteTo(command.contact);
        return;
      case 'readSms':
        void readSmsWithPermission().then((list) => {
          if (!list) return;
          open('messages');
          const m = list[0];
          void speak(m ? `${m.sender} അയച്ച സന്ദേശം. ${m.text}` : 'സന്ദേശങ്ങൾ ഒന്നും ഇല്ല');
        });
        return;
      case 'today':
        return reply(describeDay(dayInfo(today(), settings.hijriAdjust)));
      case 'launch':
        setOverlay(undefined);
        void launch(command.tile);
        return;
      case 'open':
        open(command.screen);
        return;
      case 'noContact':
        return reply('ആ പേരിൽ ഒരു നമ്പർ ഇവിടെ ഇല്ല.');
      default:
        return reply('മനസ്സിലായില്ല. ഒന്നുകൂടി പറയാമോ?');
    }
  }

  /* ---------- Screens ---------- */

  return (
    <>
      {screen === 'home' && (
        <Home
          settings={settings} contacts={contacts} apps={apps} torch={torch} isDefaultHome={isDefaultHome}
          unread={messages?.filter((m) => m.unread).length ?? 0}
          onOpen={open} onLaunch={launch} onCall={call} onRead={speak} onTorch={toggleTorch}
          onSos={() => setOverlay('sos')} onVoice={() => setOverlay('voice')} onSettings={() => setOverlay('settings')}
        />
      )}
      {screen === 'calendar' && <Calendar hijriAdjust={settings.hijriAdjust} onBack={goHome} onRead={speak} />}
      {screen === 'dialer' && <Dialer contacts={contacts} onBack={goHome} onCall={call} />}
      {screen === 'contacts' && (
        <Contacts
          contacts={contacts} onBack={goHome} onCall={call} onWhatsApp={whatsApp} onAdd={addContact}
          onSms={(c) => { open('messages'); setWriteTo(c); }}
          onUpdate={(c) => setContacts((all) => all.map((x) => (x.id === c.id ? c : x)))}
          onDelete={(id) => setContacts((all) => all.filter((x) => x.id !== id))}
          onImport={importContacts} onCopyFromPhone={copyFromPhone} confirm={setConfirm}
        />
      )}
      {screen === 'messages' && (
        <Messages messages={messages} contacts={contacts} writeTo={writeTo} onBack={goHome} onAllow={readSmsWithPermission} onRead={speak} onCall={call} onSend={sendSms} />
      )}
      {screen === 'apps' && (
        <Apps
          apps={apps} tiles={settings.tiles} onBack={goHome} onLaunch={launch} onRefresh={loadApps}
          onPin={(t) => setSettings((s) => ({
            ...s,
            tiles: s.tiles.some((x) => x.packageName === t.packageName)
              ? s.tiles.filter((x) => x.packageName !== t.packageName)
              : [...s.tiles, t],
          }))}
        />
      )}

      {overlay === 'sos' && (
        <Sos contacts={contacts.filter((c) => c.sos)} onClose={() => setOverlay(undefined)} onCall={call} onSms={sendSms} onAdd={() => setOverlay('addSos')} />
      )}
      {overlay === 'addSos' && <ContactForm sos onSave={addContact} onClose={() => setOverlay('sos')} />}
      {overlay === 'voice' && <Voice onCommand={runCommand} onClose={() => { void native.stopSpeaking(); setOverlay(undefined); }} />}
      {overlay === 'settings' && (
        <Settings
          settings={settings} apps={apps} confirm={setConfirm} onClose={() => setOverlay(undefined)}
          onChange={(part) => setSettings((s) => ({ ...s, ...part }))}
          onReset={() => { setSettings(DEFAULT_SETTINGS); setContacts([]); setOverlay(undefined); }}
        />
      )}
      {confirm && <Confirm request={confirm} onClose={() => setConfirm(undefined)} />}

      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 top-20 z-50 mx-auto max-w-lg">
        {toast && <p className="rounded-2xl bg-stone-900 px-4 py-3 text-center text-base font-bold text-white shadow-lg dark:bg-white dark:text-stone-900">{toast}</p>}
      </div>
    </>
  );
}
