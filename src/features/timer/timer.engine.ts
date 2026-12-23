import type {
  AppSettings,
  SessionConfigSnapshot,
  SessionType,
  TimerState,
} from "../../data/schema";

const MS_PER_SECOND = 1_000;
const MS_PER_MINUTE = 60_000;
const SECONDS_PER_MINUTE = 60;

export const totalSteps = (config: SessionConfigSnapshot): number =>
  config.sessionsBeforeLongBreak * 2;

export const typeAt = (
  step: number,
  config: SessionConfigSnapshot
): SessionType => {
  if (step % 2 === 0) return "Focus";
  return step === totalSteps(config) - 1 ? "Long Break" : "Short Break";
};

export const minutesFor = (
  type: SessionType,
  config: SessionConfigSnapshot
): number => {
  switch (type) {
    case "Focus":
      return config.focusDurationMinutes;
    case "Short Break":
      return config.shortBreakMinutes;
    case "Long Break":
      return config.longBreakMinutes;
  }
};

/** A running or paused session keeps the settings it started with. */
export const configOf = (
  timer: TimerState,
  settings: AppSettings
): SessionConfigSnapshot =>
  timer.configSnapshot ?? settings.presetDurations[timer.presetId];

export const remainingOf = (
  timer: TimerState,
  settings: AppSettings,
  now: number
): number => {
  if (timer.status === "Running") {
    const deadline = timer.expectedEndAt ?? now;
    return Math.max(0, deadline - now);
  }
  if (timer.status === "Paused") {
    return timer.remainingMs;
  }
  return minutesFor(timer.sessionType, configOf(timer, settings)) * MS_PER_MINUTE;
};

export const idle = (
  timer: TimerState,
  step: number,
  config: SessionConfigSnapshot
): TimerState => {
  const sessionType = typeAt(step, config);

  return {
    ...timer,
    status: "Idle",
    sessionType,
    cycleIndex: step,
    configSnapshot: null,
    remainingMs: minutesFor(sessionType, config) * MS_PER_MINUTE,
    startedAt: null,
    sessionStartedAt: null,
    expectedEndAt: null,
    sessionId: crypto.randomUUID(),
  };
};

export const run = (
  timer: TimerState,
  settings: AppSettings,
  now: number
): TimerState => {
  const remainingMs = remainingOf(timer, settings, now);

  return {
    ...timer,
    status: "Running",
    configSnapshot: configOf(timer, settings),
    remainingMs,
    startedAt: now,
    sessionStartedAt: timer.sessionStartedAt ?? now,
    expectedEndAt: now + remainingMs,
  };
};

export const formatTime = (ms: number): string => {
  const clampedMs = Math.max(0, ms);
  const totalSeconds = Math.ceil(clampedMs / MS_PER_SECOND);
  const minutes = Math.floor(totalSeconds / SECONDS_PER_MINUTE);
  const seconds = totalSeconds % SECONDS_PER_MINUTE;

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
};