import { db } from "../../data/db";
import type {
  AppSettings,
  SessionCompletionStatus,
  SessionType,
  TimerState,
} from "../../data/schema";
import { isOwner, lockReady } from "../../lib/tabLock";
import {
  configOf,
  idle,
  minutesFor,
  remainingOf,
  run,
  totalSteps,
} from "./timer.engine";

/** Every change reads the latest state inside one transaction, so nothing is counted twice. */
const mutate = async (
  change: (
    t: TimerState,
    s: AppSettings,
    now: number
  ) => Promise<TimerState | void>
) => {
  await lockReady;
  if (!isOwner()) return;

  await db.transaction(
    "rw",
    db.timerState,
    db.appSettings,
    db.focusSessions,
    async () => {
      const t = await db.timerState.get("current");
      const s = await db.appSettings.get("default");
      if (!t || !s) return;
      const now = Date.now();
      const next = await change(t, s, now);
      if (next) await db.timerState.put({ ...next, updatedAt: now });
    }
  );
};

const record = (
  t: TimerState,
  s: AppSettings,
  status: SessionCompletionStatus,
  endedAt: number
) => {
  const config = configOf(t, s);
  return db.focusSessions.put({
    id: t.sessionId,
    type: t.sessionType,
    startedAt: t.sessionStartedAt ?? endedAt,
    endedAt,
    actualDurationMs:
      minutesFor(t.sessionType, config) * 60_000 - remainingOf(t, s, endedAt),
    completionStatus: status,
    taskId: t.linkedTaskId,
    presetId: t.presetId,
    configSnapshot: config,
  });
};

const following = (t: TimerState, s: AppSettings) => {
  const config = s.presetDurations[t.presetId];
  return idle(t, (t.cycleIndex + 1) % totalSteps(config), config);
};

export const start = () =>
  mutate(async (t, s, now) => {
    if (t.status !== "Running") return run(t, s, now);
  });

export const pause = () =>
  mutate(async (t, s, now) => {
    if (t.status === "Running") {
      return {
        ...t,
        status: "Paused",
        remainingMs: remainingOf(t, s, now),
        expectedEndAt: null,
        startedAt: null,
      };
    }
  });

export const reset = () =>
  mutate(async (t, s) => idle(t, t.cycleIndex, s.presetDurations[t.presetId]));

export const skip = () =>
  mutate(async (t, s, now) => {
    if (t.status !== "Idle") await record(t, s, "Skipped", now);
    return following(t, s);
  });

// Background tabs may tick only once a minute. Anything later means the app was away.
const AWAY_AFTER_MS = 2 * 60_000;

export const completeIfDue = async (justOpened = false) => {
  let result:
    | {
        finished: SessionType;
        next: SessionType;
        away: boolean;
        sound: boolean;
      }
    | undefined;

  await mutate(async (t, s, now) => {
    const endAt = t.expectedEndAt ?? now;
    if (t.status !== "Running" || endAt > now) return;
    await record(t, s, "Completed", endAt);
    const next = following(t, s);
    const away = justOpened || now - endAt > AWAY_AFTER_MS;
    const auto =
      next.sessionType === "Focus" ? s.autoStartFocus : s.autoStartBreaks;
    result = {
      finished: t.sessionType,
      next: next.sessionType,
      away,
      sound: s.soundEnabled,
    };
    return auto && !away ? run(next, s, now) : next;
  });

  return result;
};

export const selectPreset = (presetId: string) =>
  mutate(async (t, s) => {
    await db.appSettings.update("default", { selectedPresetId: presetId });
    return {
      ...idle({ ...t, presetId }, 0, s.presetDurations[presetId]),
      focusSessionsCompletedInCycle: 0,
    };
  });

export const linkTask = (linkedTaskId: string | null) =>
  mutate(async (t) => ({ ...t, linkedTaskId }));