import { useEffect, useRef } from 'react';

/** Open sheets and screens, newest last. The Back button closes the newest. */
const stack: { run: () => void }[] = [];

export function useBack(onBack: () => void, active = true) {
  const latest = useRef(onBack);
  latest.current = onBack;
  useEffect(() => {
    if (!active) return;
    const entry = { run: () => latest.current() };
    stack.push(entry);
    return () => {
      stack.splice(stack.indexOf(entry), 1);
    };
  }, [active]);
}

const goBack = () => stack.at(-1)?.run();

// Sent by MainActivity.java.
window.addEventListener('apoopanBack', goBack);
window.addEventListener('keydown', (e) => e.key === 'Escape' && goBack());
