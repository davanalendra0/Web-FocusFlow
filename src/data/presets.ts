import type { SessionConfigSnapshot } from "./schema";

export const PRESET_IDS = [
  "classic",
  "extended-focus",
  "short-focus",
  "deep-work",
] as const;

export type PresetId = (typeof PRESET_IDS)[number];

const createPreset = (
  focusDurationMinutes: number,
  shortBreakMinutes: number,
  longBreakMinutes: number,
  sessionsBeforeLongBreak = 4
): SessionConfigSnapshot => ({
  focusDurationMinutes,
  shortBreakMinutes,
  longBreakMinutes,
  sessionsBeforeLongBreak,
});

export const PRESET_NAMES: Record<PresetId, string> = {
  classic: "Classic",
  "extended-focus": "Extended Focus",
  "short-focus": "Short Focus",
  "deep-work": "Deep Work",
};

export const DEFAULT_DURATIONS: Record<PresetId, SessionConfigSnapshot> = {
  classic: createPreset(25, 5, 15),
  "extended-focus": createPreset(50, 10, 30),
  "short-focus": createPreset(15, 3, 10),
  "deep-work": createPreset(90, 10, 20),
};