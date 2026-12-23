import { useSyncExternalStore } from "react";

// The first tab holds a Web Lock until it closes; the browser then hands it to the next tab.
const NAME = "focusflow-timer";
const listeners = new Set<() => void>();
let owner: boolean | undefined;
let resolveReady!: () => void;

export const lockReady = new Promise<void>((resolve) => {
  resolveReady = resolve;
});

export const isOwner = () => owner === true;

const setOwner = (value: boolean) => {
  owner = value;
  resolveReady();
  listeners.forEach((notify) => notify());
};

const hold = () => {
  setOwner(true);
  return new Promise<never>(() => {});
};

if (!navigator.locks) {
  setOwner(true);
} else {
  void navigator.locks.request(NAME, { ifAvailable: true }, (lock) => {
    if (lock) return hold();
    setOwner(false);
    return navigator.locks.request(NAME, hold);
  });
}

/** undefined while the browser is still deciding. */
export const useTabOwner = () =>
  useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    () => owner
  );