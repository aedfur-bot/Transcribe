import { useEffect, useRef } from 'react';

/** Returns a function that schedules `save(value)` after `delay` ms; pending saves flush on unmount. */
export function useDebouncedSave<T>(save: (value: T) => void, delay = 400) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<{ value: T } | null>(null);
  const saveRef = useRef(save);
  saveRef.current = save;

  const flush = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (pending.current) {
      const { value } = pending.current;
      pending.current = null;
      saveRef.current(value);
    }
  };

  useEffect(() => flush, []);

  const schedule = (value: T) => {
    pending.current = { value };
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, delay);
  };

  return { schedule, flush };
}
