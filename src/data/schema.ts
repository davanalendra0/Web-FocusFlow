import type { PresetId } from "./presets";

export type TaskPriority = "Low" | "Medium" | "High";
export type TaskStatus = "Todo" | "In Progress";
export type SessionType = "Focus" | "Short Break" | "Long Break";
export type SessionCompletionStatus = "Completed" | "Skipped" | "Interrupted";
export type TimerStatus = "Idle" | "Running" | "Paused";

export interface Task {
  id: string;
  title: string;
  description?: string;
  categoryId: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: number | null;
  createdAt: number;
  updatedAt: number;
}

export interface CompletedTask extends Task {
  categoryName: string | null;
  completedAt: number;
}

export interface Category {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
}

export interface SessionConfigSnapshot {
  focusDurationMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  sessionsBeforeLongBreak: number;
}

export interface FocusSession {
  id: string;
  type: SessionType;
  startedAt: number;
  endedAt: number | null;
  actualDurationMs: number;
  completionStatus: SessionCompletionStatus;
  taskId: string | null;
  presetId: PresetId | (string & {});
  configSnapshot: SessionConfigSnapshot;
}

export interface AppSettings {
  id: "default";
  selectedPresetId: PresetId | (string & {});
  presetDurations: Record<string, SessionConfigSnapshot>;
  autoStartBreaks: boolean;
  autoStartFocus: boolean;
  soundEnabled: boolean;
  updatedAt: number;
}

export interface AppStats {
  id: "default";
  completedTaskCount: number;
  updatedAt: number;
}

export interface TimerState {
  id: "current";
  sessionType: SessionType;
  status: TimerStatus;
  presetId: PresetId | (string & {});
  configSnapshot: SessionConfigSnapshot | null;
  remainingMs: number;
  startedAt: number | null;
  expectedEndAt: number | null;
  cycleIndex: number;
  focusSessionsCompletedInCycle: number;
  linkedTaskId: string | null;
  sessionId: string;
  sessionStartedAt?: number | null;
  updatedAt: number;
}