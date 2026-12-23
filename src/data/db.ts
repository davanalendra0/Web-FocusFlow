import Dexie, { type Table } from "dexie";
import { DEFAULT_DURATIONS } from "./presets";
import type { AppSettings, AppStats, Category, CompletedTask, FocusSession, Task, TimerState } from "./schema";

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
    this.version(2).stores({ completedTasks: "id, completedAt" });

    // Runs only once, when the database is first created.
    this.on("populate", () => {
      const now = Date.now();
      this.appSettings.add({
        id: "default",
        selectedPresetId: "classic",
        presetDurations: DEFAULT_DURATIONS,
        autoStartBreaks: false,
        autoStartFocus: false,
        soundEnabled: true,
        updatedAt: now,
      });
      this.appStats.add({ id: "default", completedTaskCount: 0, updatedAt: now });
      this.timerState.add({
        id: "current",
        sessionType: "Focus",
        status: "Idle",
        presetId: "classic",
        configSnapshot: null,
        remainingMs: DEFAULT_DURATIONS.classic.focusDurationMinutes * 60_000,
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