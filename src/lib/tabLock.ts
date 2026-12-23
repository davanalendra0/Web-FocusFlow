import { useSyncExternalStore } from "react";

// The first tab holds a Web Lock until it closes; the browser then hands it to the next tab.
const NAME = "focusflow-timer";
const listeners = new Set<() => void>();
let owner: boolean | undefined;
let decided: () => void;

export const lockReady = new Promise<void>((resolve) => (decided = resolve));
export const isOwner = () => owner === true;

const set = (value: boolean) => {
  owner = value;
  decided();
  listeners.forEach((notify) => notify());
};
const hold = () => {
  set(true);
  return new Promise<never>(() => {});
};

if (!navigator.locks) set(true);
else void navigator.locks.request(NAME, { ifAvailable: true }, (lock) => {
  if (lock) return hold();
  set(false);
  void navigator.locks.request(NAME, hold);
});

/** undefined while the browser is still deciding. */
export const useTabOwner = () =>
  useSyncExternalStore((notify) => {
    listeners.add(notify);
    return () => listeners.delete(notify);
  }, () => owner);