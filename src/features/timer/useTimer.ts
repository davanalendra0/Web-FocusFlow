import { liveQuery } from "dexie";
import { useEffect, useState } from "react";
import { db } from "../../data/db";
import type { AppSettings, TimerState } from "../../data/schema";
import { playChime } from "../../lib/audio";
import { formatTime, remainingOf } from "./timer.engine";
import { completeIfDue } from "./timer.service";

export function useTimer() {
  const [data, setData] = useState<{ t: TimerState; s: AppSettings }>();
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const sub = liveQuery(async () => {
      const [t, s] = await Promise.all([
        db.timerState.get("current"),
        db.appSettings.get("default"),
      ]);
      return t && s ? { t, s } : undefined;
    }).subscribe((value) => {
      setNow(Date.now());
      setData(value);
    });
    // Only refreshes the screen; useTimerRunner completes sessions.
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => {
      sub.unsubscribe();
      clearInterval(id);
    };
  }, []);

  return data && { ...data, remaining: remainingOf(data.t, data.s, now) };
}

/** Mounted once in App: completes sessions, sets the tab title and returns the notice to show. */
export function useTimerRunner() {
  const timer = useTimer();
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let stopped = false;
    let id: number | undefined;
    const check = async (justOpened: boolean) => {
      const done = await completeIfDue(justOpened);
      if (!done) return;
      if (done.away) {
        return setNotice("Your timer was updated while you were away.");
      }
      setNotice(
        done.finished === "Focus"
          ? `Focus session complete. Time for a ${done.next.toLowerCase()}.`
          : "Break complete. Time to focus."
      );
      if (done.sound) playChime();
      document.documentElement.dataset.flash = "";
      setTimeout(() => delete document.documentElement.dataset.flash, 1500);
    };
    void check(true).then(() => {
      if (!stopped) id = window.setInterval(() => void check(false), 250);
    });
    return () => {
      stopped = true;
      clearInterval(id);
    };
  }, []);

  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(""), 5000);
    return () => clearTimeout(id);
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