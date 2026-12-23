import type {
  AppSettings,
  SessionConfigSnapshot,
  SessionType,
  TimerState,
} from "../../data/schema";

export const totalSteps = (c: SessionConfigSnapshot) =>
  c.sessionsBeforeLongBreak * 2;

export const typeAt = (step: number, c: SessionConfigSnapshot): SessionType =>
  step % 2 === 0
    ? "Focus"
    : step === totalSteps(c) - 1
      ? "Long Break"
      : "Short Break";

export const minutesFor = (type: SessionType, c: SessionConfigSnapshot) =>
  type === "Focus"
    ? c.focusDurationMinutes
    : type === "Short Break"
      ? c.shortBreakMinutes
      : c.longBreakMinutes;

/** A running or paused session keeps the settings it started with. */
export const configOf = (t: TimerState, s: AppSettings) =>
  t.configSnapshot ?? s.presetDurations[t.presetId];

export const remainingOf = (t: TimerState, s: AppSettings, now: number) => {
  if (t.status === "Running") return Math.max(0, (t.expectedEndAt ?? now) - now);
  if (t.status === "Paused") return t.remainingMs;
  return minutesFor(t.sessionType, configOf(t, s)) * 60_000;
};

export const idle = (
  t: TimerState,
  step: number,
  config: SessionConfigSnapshot
): TimerState => {
  const sessionType = typeAt(step, config);
  return {
    ...t,
    status: "Idle",
    sessionType,
    cycleIndex: step,
    configSnapshot: null,
    remainingMs: minutesFor(sessionType, config) * 60_000,
    startedAt: null,
    sessionStartedAt: null,
    expectedEndAt: null,
    sessionId: crypto.randomUUID(),
  };
};

export const run = (t: TimerState, s: AppSettings, now: number): TimerState => {
  const remainingMs = remainingOf(t, s, now);
  return {
    ...t,
    status: "Running",
    configSnapshot: configOf(t, s),
    remainingMs,
    startedAt: now,
    sessionStartedAt: t.sessionStartedAt ?? now,
    expectedEndAt: now + remainingMs,
  };
};

export const formatTime = (ms: number) => {
  const seconds = Math.ceil(ms / 1000);
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
};