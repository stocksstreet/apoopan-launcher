import { registerPlugin } from '@capacitor/core';

export interface InstalledApp {
  name: string;
  packageName: string;
  /** PNG data URL */
  icon?: string;
}

export interface PhoneContact { name: string; phone: string }

export interface SmsMessage {
  sender: string;
  phone: string;
  text: string;
  /** Timestamp */
  date: number;
  unread: boolean;
}

export interface PhoneStatus {
  network: 'wifi' | 'cellular' | 'offline';
  battery: number;
  charging: boolean;
}

/** Everything that needs Android. See ApoopanNativePlugin.java. */
export interface ApoopanNative {
  getStatus(): Promise<PhoneStatus>;
  isDefaultHome(): Promise<{ value: boolean }>;
  openSettings(o: { target: 'system' | 'home' | 'speech' }): Promise<void>;

  getInstalledApps(): Promise<{ apps: InstalledApp[] }>;
  launchApp(o: { packageName: string }): Promise<{ launched: boolean }>;

  /** `direct` calls at once; otherwise the phone's dialer opens with the number. */
  call(o: { number: string; direct: boolean }): Promise<{ direct: boolean }>;
  composeSms(o: { number: string; body?: string }): Promise<void>;
  openSmsApp(): Promise<{ launched: boolean }>;
  openWhatsAppChat(o: { number: string }): Promise<{ launched: boolean }>;

  getContacts(): Promise<{ contacts: PhoneContact[] }>;
  /** With `ask: false` this fails quietly when permission was not given yet. */
  getSms(o: { ask: boolean }): Promise<{ messages: SmsMessage[] }>;

  setTorch(o: { enabled: boolean }): Promise<{ enabled: boolean }>;

  /** `spoken` is false when the phone has no Malayalam voice. */
  speak(o: { text: string }): Promise<{ spoken: boolean }>;
  stopSpeaking(): Promise<void>;
  listen(): Promise<{ transcript: string }>;
}

/** On Android this is the Java plugin. In a browser it is a harmless demo. */
export const native = registerPlugin<ApoopanNative>('ApoopanNative', {
  web: () => import('./demo').then((m) => new m.DemoNative()),
});
