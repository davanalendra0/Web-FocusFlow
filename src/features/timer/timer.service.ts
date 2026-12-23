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

const DEFAULT_SETTINGS_ID = "default";
const CURRENT_TIMER_ID = "current";
const MS_PER_MINUTE = 60_000;

// Background tabs may tick only once a minute. Anything later means the app was away.
const AWAY_AFTER_MS = 2 * MS_PER_MINUTE;

export interface SessionCompletionNotice {
  finished: SessionType;
  next: SessionType;
  away: boolean;
  sound: boolean;
}

type TimerMutation = (
  timer: TimerState,
  settings: AppSettings,
  now: number
) => Promise<TimerState | void>;

/** Every change reads the latest state inside one transaction, so nothing is counted twice. */
const mutate = async (change: TimerMutation): Promise<void> => {
  await lockReady;
  if (!isOwner()) return;

  await db.transaction(
    "rw",
    db.timerState,
    db.appSettings,
    db.focusSessions,
    async () => {
      const timer = await db.timerState.get(CURRENT_TIMER_ID);
      const settings = await db.appSettings.get(DEFAULT_SETTINGS_ID);
      if (!timer || !settings) return;

      const now = Date.now();
      const next = await change(timer, settings, now);
      if (next) {
        await db.timerState.put({ ...next, updatedAt: now });
      }
    }
  );
};

const record = (
  timer: TimerState,
  settings: AppSettings,
  status: SessionCompletionStatus,
  endedAt: number
): Promise<string> => {
  const config = configOf(timer, settings);
  const plannedMs = minutesFor(timer.sessionType, config) * MS_PER_MINUTE;
  const remainingMs = remainingOf(timer, settings, endedAt);

  return db.focusSessions.put({
    id: timer.sessionId,
    type: timer.sessionType,
    startedAt: timer.sessionStartedAt ?? timer.startedAt ?? endedAt,
    endedAt,
    actualDurationMs: Math.max(0, plannedMs - remainingMs),
    completionStatus: status,
    taskId: timer.linkedTaskId,
    presetId: timer.presetId,
    configSnapshot: config,
  });
};

const following = (timer: TimerState, settings: AppSettings): TimerState => {
  const config = settings.presetDurations[timer.presetId] ?? configOf(timer, settings);
  return idle(timer, (timer.cycleIndex + 1) % totalSteps(config), config);
};

export const start = (): Promise<void> =>
  mutate(async (timer, settings, now) => {
    if (timer.status !== "Running") {
      return run(timer, settings, now);
    }
  });

export const pause = (): Promise<void> =>
  mutate(async (timer, settings, now) => {
    if (timer.status === "Running") {
      return {
        ...timer,
        status: "Paused",
        remainingMs: remainingOf(timer, settings, now),
        expectedEndAt: null,
        startedAt: null,
      };
    }
  });

export const reset = (): Promise<void> =>
  mutate(async (timer, settings) => {
    const config = settings.presetDurations[timer.presetId] ?? configOf(timer, settings);
    return idle(timer, timer.cycleIndex, config);
  });

export const skip = (): Promise<void> =>
  mutate(async (timer, settings, now) => {
    if (timer.status !== "Idle") {
      await record(timer, settings, "Skipped", now);
    }
    return following(timer, settings);
  });

export const completeIfDue = async (
  justOpened = false
): Promise<SessionCompletionNotice | undefined> => {
  let result: SessionCompletionNotice | undefined;

  await mutate(async (timer, settings, now) => {
    const deadline = timer.expectedEndAt;
    if (timer.status !== "Running" || deadline === null || deadline > now) {
      return;
    }

    await record(timer, settings, "Completed", deadline);
    const next = following(timer, settings);
    const away = justOpened || now - deadline > AWAY_AFTER_MS;
    const auto =
      next.sessionType === "Focus"
        ? settings.autoStartFocus
        : settings.autoStartBreaks;

    result = {
      finished: timer.sessionType,
      next: next.sessionType,
      away,
      sound: settings.soundEnabled,
    };

    return auto && !away ? run(next, settings, now) : next;
  });

  return result;
};

export const selectPreset = (presetId: string): Promise<void> =>
  mutate(async (timer, settings) => {
    const config = settings.presetDurations[presetId];
    if (!config) return;

    await db.appSettings.update(DEFAULT_SETTINGS_ID, {
      selectedPresetId: presetId,
      updatedAt: Date.now(),
    });

    return {
      ...idle({ ...timer, presetId }, 0, config),
      focusSessionsCompletedInCycle: 0,
    };
  });

export const linkTask = (linkedTaskId: string | null): Promise<void> =>
  mutate(async (timer) => ({ ...timer, linkedTaskId }));