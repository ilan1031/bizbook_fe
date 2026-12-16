// How many requests to the server are in flight, so the app can show that it is working.
type Listener = (count: number) => void;

let count = 0;
const listeners = new Set<Listener>();
const emit = () => listeners.forEach((l) => l(count));

export const requestStarted = () => {
  count += 1;
  emit();
};

export const requestFinished = () => {
  count = Math.max(0, count - 1);
  emit();
};

export const onPendingChange = (listener: Listener) => {
  listeners.add(listener);
  listener(count);
  return () => {
    listeners.delete(listener);
  };
};
