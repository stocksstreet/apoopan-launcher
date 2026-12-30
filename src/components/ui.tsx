import { ChevronLeft, X } from 'lucide-react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { useBack } from '../lib/back';

const TONES = {
  teal: 'bg-teal-800 text-white dark:bg-teal-700',
  green: 'bg-emerald-700 text-white',
  blue: 'bg-blue-700 text-white',
  amber: 'bg-amber-700 text-white',
  red: 'bg-red-700 text-white',
  plain: 'border border-stone-300 bg-white text-stone-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white',
};
export type Tone = keyof typeof TONES;

export function Button({
  tone = 'plain', className = '', ...props
}: { tone?: Tone } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={`btn ${TONES[tone]} ${className}`}
      {...props}
    />
  );
}

/** A full screen with a large Home button on the left. */
export function ScreenFrame({
  title, onBack, action, children,
}: { title: string; onBack: () => void; action?: ReactNode; children: ReactNode }) {
  useBack(onBack);
  return (
    <div className="screen">
      <header className="flex items-center gap-3 border-b border-stone-200 px-3 py-2.5 dark:border-zinc-800">
        <Button onClick={onBack} className="shrink-0 pl-2.5">
          <ChevronLeft className="size-6" aria-hidden />
          ഹോം
        </Button>
        <h1 className="min-w-0 flex-1 truncate text-xl font-bold">{title}</h1>
        {action}
      </header>
      <main className="flex-1 space-y-4 overflow-y-auto p-4">{children}</main>
    </div>
  );
}

/** A panel over the current screen. */
export function Sheet({
  title, onClose, children, tall = false,
}: { title: string; onClose: () => void; children: ReactNode; tall?: boolean }) {
  useBack(onClose);
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/60" onClick={onClose}>
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className={`flex w-full max-w-xl flex-col rounded-t-3xl bg-paper text-stone-900 dark:bg-zinc-900 dark:text-white ${tall ? 'h-[92%]' : 'max-h-[92%]'}`}
      >
        <header className="flex items-center justify-between gap-3 px-5 pt-4 pb-3">
          <h2 className="text-xl font-bold">{title}</h2>
          <Button onClick={onClose} aria-label="അടയ്ക്കുക" className="w-13 shrink-0 px-0">
            <X className="size-6" aria-hidden />
          </Button>
        </header>
        <div
          className="space-y-5 overflow-y-auto px-5 pb-6"
          style={{ paddingBottom: 'calc(1.5rem + var(--safe-area-inset-bottom, 0px))' }}
        >
          {children}
        </div>
      </section>
    </div>
  );
}

export interface ConfirmRequest {
  text: string;
  yes: string;
  onYes: () => void;
}

export function Confirm({ request, onClose }: { request: ConfirmRequest; onClose: () => void }) {
  return (
    <Sheet title="ഉറപ്പാണോ?" onClose={onClose}>
      <p className="text-lg">{request.text}</p>
      <div className="grid grid-cols-2 gap-3">
        <Button onClick={onClose} className="min-h-15">വേണ്ട</Button>
        <Button tone="red" className="min-h-15" onClick={() => { onClose(); request.onYes(); }}>
          {request.yes}
        </Button>
      </div>
    </Sheet>
  );
}

export function Toggle({
  label, hint, on, onChange, icon,
}: { label: string; hint?: string; on: boolean; onChange: (on: boolean) => void; icon?: ReactNode }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className="card flex w-full items-center gap-3 p-4 text-left"
    >
      {icon}
      <span className="min-w-0 flex-1">
        <span className="block text-base font-bold">{label}</span>
        {hint && <span className="muted block text-sm">{hint}</span>}
      </span>
      <span className={`shrink-0 rounded-xl px-3 py-2 text-sm font-bold ${on ? TONES.teal : 'bg-stone-200 text-stone-800 dark:bg-zinc-700 dark:text-white'}`}>
        {on ? 'ഓൺ' : 'ഓഫ്'}
      </span>
    </button>
  );
}

const COLORS = ['#0f766e', '#1d4ed8', '#b45309', '#6d28d9', '#0369a1', '#be185d'];

/** First letter on a color that stays the same for the same name. */
export function Letter({ name, className = 'size-12 text-xl' }: { name: string; className?: string }) {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.codePointAt(0)!) >>> 0;
  // Keeps a Malayalam letter together with its vowel sign.
  const first = [...new Intl.Segmenter('ml', { granularity: 'grapheme' }).segment(name)][0]?.segment ?? '?';
  return (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center rounded-2xl font-bold text-white ${className}`}
      style={{ backgroundColor: COLORS[hash % COLORS.length] }}
    >
      <span className={first.length > 1 ? 'text-[0.72em]' : undefined}>{first.toUpperCase()}</span>
    </span>
  );
}

export function AppIcon({ name, icon, className = 'size-12 text-xl' }: { name: string; icon?: string; className?: string }) {
  return icon
    ? <img src={icon} alt="" className={`shrink-0 object-contain ${className}`} />
    : <Letter name={name} className={className} />;
}
