import type { SessionConfigSnapshot } from "./schema";

const preset = (
  focus: number,
  short: number,
  long: number
): SessionConfigSnapshot => ({
  focusDurationMinutes: focus,
  shortBreakMinutes: short,
  longBreakMinutes: long,
  sessionsBeforeLongBreak: 4,
});

export const PRESET_NAMES: Record<string, string> = {
  classic: "Classic",
  "extended-focus": "Extended Focus",
  "short-focus": "Short Focus",
  "deep-work": "Deep Work",
};

export const DEFAULT_DURATIONS: Record<string, SessionConfigSnapshot> = {
  classic: preset(25, 5, 15),
  "extended-focus": preset(50, 10, 30),
  "short-focus": preset(15, 3, 10),
  "deep-work": preset(90, 10, 20),
};