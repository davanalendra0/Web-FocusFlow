import { liveQuery } from "dexie";
import { useEffect, useState } from "react";
import { db } from "../../data/db";
import type { AppSettings, TimerState } from "../../data/schema";
import { playChime } from "../../lib/audio";
import { formatTime, remainingOf } from "./timer.engine";
import { completeIfDue } from "./timer.service";

const DEFAULT_SETTINGS_ID = "default";
const CURRENT_TIMER_ID = "current";
const TICK_INTERVAL_MS = 250;
const NOTICE_TIMEOUT_MS = 5_000;
const FLASH_TIMEOUT_MS = 1_500;

export interface TimerSnapshot {
  t: TimerState;
  s: AppSettings;
  remaining: number;
}

export function useTimer(): TimerSnapshot | undefined {
  const [data, setData] = useState<{ t: TimerState; s: AppSettings }>();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const sub = liveQuery(async () => {
      const [t, s] = await Promise.all([
        db.timerState.get(CURRENT_TIMER_ID),
        db.appSettings.get(DEFAULT_SETTINGS_ID),
      ]);
      if (!t || !s) return undefined;
      return { t, s };
    }).subscribe({
      next: (value) => {
        setNow(Date.now());
        setData(value);
      },
      error: (err: unknown) => {
        console.error(err);
      },
    });

    // Only refreshes the screen; useTimerRunner completes sessions.
    const intervalId = window.setInterval(() => setNow(Date.now()), TICK_INTERVAL_MS);

    return () => {
      sub.unsubscribe();
      window.clearInterval(intervalId);
    };
  }, []);

  if (!data) return undefined;

  return {
    ...data,
    remaining: remainingOf(data.t, data.s, now),
  };
}

/** Mounted once in App: completes sessions, sets the tab title and returns the notice to show. */
export function useTimerRunner(): string {
  const timer = useTimer();
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let stopped = false;
    let intervalId: number | undefined;
    let flashTimeoutId: number | undefined;
    let checking = false;

    const check = async (justOpened: boolean) => {
      if (checking || stopped) return;
      checking = true;

      try {
        const done = await completeIfDue(justOpened);
        if (!done || stopped) return;

        if (done.away) {
          setNotice("Your timer was updated while you were away.");
          return;
        }

        setNotice(
          done.finished === "Focus"
            ? `Focus session complete. Time for a ${done.next.toLowerCase()}.`
            : "Break complete. Time to focus."
        );

        if (done.sound) playChime();

        document.documentElement.dataset.flash = "";
        window.clearTimeout(flashTimeoutId);
        flashTimeoutId = window.setTimeout(() => {
          delete document.documentElement.dataset.flash;
        }, FLASH_TIMEOUT_MS);
      } catch (err: unknown) {
        console.error(err);
      } finally {
        checking = false;
      }
    };

    void check(true).then(() => {
      if (!stopped) {
        intervalId = window.setInterval(() => void check(false), TICK_INTERVAL_MS);
      }
    });

    return () => {
      stopped = true;
      window.clearInterval(intervalId);
      window.clearTimeout(flashTimeoutId);
    };
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timeoutId = window.setTimeout(() => setNotice(""), NOTICE_TIMEOUT_MS);
    return () => window.clearTimeout(timeoutId);
  }, [notice]);

  const title =
    timer?.t.status === "Running"
      ? `${formatTime(timer.remaining)} ${timer.t.sessionType}`
      : "FocusFlow";

  useEffect(() => {
    document.title = title;
  }, [title]);

  return notice;
}