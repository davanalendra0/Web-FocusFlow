import Dexie, { type Table } from "dexie";
import { DEFAULT_DURATIONS } from "./presets";
import type {
  AppSettings,
  AppStats,
  Category,
  CompletedTask,
  FocusSession,
  Task,
  TimerState,
} from "./schema";

const DEFAULT_SETTINGS_ID = "default";
const DEFAULT_STATS_ID = "default";
const CURRENT_TIMER_ID = "current";
const MS_PER_MINUTE = 60_000;

class FocusFlowDatabase extends Dexie {
  tasks!: Table<Task, string>;
  completedTasks!: Table<CompletedTask, string>;
  categories!: Table<Category, string>;
  focusSessions!: Table<FocusSession, string>;
  appSettings!: Table<AppSettings, string>;
  appStats!: Table<AppStats, string>;
  timerState!: Table<TimerState, string>;

  constructor() {
    super("FocusFlowDB");

    this.version(1).stores({
      tasks: "id, status, priority, categoryId, dueDate, createdAt, updatedAt",
      categories: "id, name, createdAt",
      focusSessions: "id, type, startedAt, endedAt, completionStatus, taskId",
      appSettings: "id",
      appStats: "id",
      timerState: "id, status, expectedEndAt",
    });

    // Version 2 adds task history. Existing data is kept.
    this.version(2).stores({
      completedTasks: "id, completedAt",
    });

    // Runs only once, when the database is first created.
    this.on("populate", () => {
      const now = Date.now();
      const classicFocusMs =
        DEFAULT_DURATIONS.classic.focusDurationMinutes * MS_PER_MINUTE;

      this.appSettings.add({
        id: DEFAULT_SETTINGS_ID,
        selectedPresetId: "classic",
        presetDurations: DEFAULT_DURATIONS,
        autoStartBreaks: false,
        autoStartFocus: false,
        soundEnabled: true,
        updatedAt: now,
      });

      this.appStats.add({
        id: DEFAULT_STATS_ID,
        completedTaskCount: 0,
        updatedAt: now,
      });

      this.timerState.add({
        id: CURRENT_TIMER_ID,
        sessionType: "Focus",
        status: "Idle",
        presetId: "classic",
        configSnapshot: null,
        remainingMs: classicFocusMs,
        startedAt: null,
        expectedEndAt: null,
        cycleIndex: 0,
        focusSessionsCompletedInCycle: 0,
        linkedTaskId: null,
        sessionId: crypto.randomUUID(),
        updatedAt: now,
      });
    });
  }
}

export const db = new FocusFlowDatabase();