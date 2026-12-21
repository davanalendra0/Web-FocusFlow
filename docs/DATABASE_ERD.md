# FocusFlow — Database Entity Relationship Document

**Version:** 2.0  
**Status:** Data model baseline  
**Database technology:** IndexedDB through Dexie.js

## 1. Purpose

This document defines the local data model, entity relationships, TypeScript interfaces, indexes, and transaction rules for FocusFlow.

## 2. Database Strategy

FocusFlow uses IndexedDB for browser-local persistence and Dexie.js as its application-facing database wrapper.

Two logical databases are used:
1. **Primary database:** current application data.
2. **Backup database:** validated local snapshots of primary data.

Both databases remain within the browser's local storage environment. They do not provide off-device backup or cross-device synchronization.

## 3. Entity Relationship Diagram

```mermaid
erDiagram
    CATEGORY ||--o{ TASK : classifies
    TASK o|--o{ FOCUS_SESSION : "may be linked to"
    APP_SETTINGS ||--|| TIMER_STATE : configures
    APP_STATS ||--|| "application aggregate" : stores

    CATEGORY {
      string id PK
      string name
      number createdAt
      number updatedAt
    }

    TASK {
      string id PK
      string title
      string description
      string categoryId FK
      string priority
      string status
      number dueDate
      number createdAt
      number updatedAt
    }

    FOCUS_SESSION {
      string id PK
      string type
      number startedAt
      number endedAt
      number actualDurationMs
      string completionStatus
      string taskId FK
      string presetId
      number focusDurationMinutes
      number shortBreakMinutes
      number longBreakMinutes
      number sessionsBeforeLongBreak
    }

    APP_SETTINGS {
      string id PK
      string selectedPresetId
      number focusDurationMinutes
      number shortBreakMinutes
      number longBreakMinutes
      number sessionsBeforeLongBreak
      boolean autoStartNextSession
      boolean autoStartBreaks
      boolean soundEnabled
      number updatedAt
    }

    APP_STATS {
      string id PK
      number completedTaskCount
      number updatedAt
    }

    TIMER_STATE {
      string id PK
      string sessionType
      string status
      string presetId
      number remainingMs
      number startedAt
      number expectedEndAt
      number cycleIndex
      number focusSessionsCompletedInCycle
      string linkedTaskId
      string sessionId
      number updatedAt
    }
```

`TASK` and `FOCUS_SESSION` have an optional relationship. A task can be linked to multiple historical sessions over time. When a task is deleted, the related session's `taskId` is set to null so historical session records remain valid.

## 4. Entities

### 4.1 Task

Stores an active task.

| Field | Type | Required | Description |
|---|---|---:|---|
| `id` | string | Yes | Unique task identifier |
| `title` | string | Yes | Task title |
| `description` | string | No | Additional details |
| `categoryId` | string \| null | No | Category reference |
| `priority` | `TaskPriority` | Yes | Low, Medium, or High |
| `status` | `TaskStatus` | Yes | Todo or In Progress |
| `dueDate` | number \| null | No | Due date as epoch milliseconds |
| `createdAt` | number | Yes | Creation timestamp |
| `updatedAt` | number | Yes | Last update timestamp |

Completed tasks are deleted rather than retained as task records.

### 4.2 Category

Stores a user-defined task category.

| Field | Type | Required | Description |
|---|---|---:|---|
| `id` | string | Yes | Unique category identifier |
| `name` | string | Yes | Category name |
| `createdAt` | number | Yes | Creation timestamp |
| `updatedAt` | number | Yes | Last update timestamp |

Category names should be validated for non-empty values and duplicate handling.

### 4.3 FocusSession

Stores a focus or break session record.

| Field | Type | Required | Description |
|---|---|---:|---|
| `id` | string | Yes | Unique session identifier |
| `type` | `SessionType` | Yes | Focus, Short Break, Long Break |
| `startedAt` | number | Yes | Actual start timestamp |
| `endedAt` | number \| null | No | End timestamp |
| `actualDurationMs` | number | Yes | Actual elapsed duration |
| `completionStatus` | `SessionCompletionStatus` | Yes | Completed, Skipped, Interrupted |
| `taskId` | string \| null | No | Optional linked task |
| `presetId` | string | Yes | Preset/custom configuration identity |
| `configSnapshot` | `SessionConfigSnapshot` | Yes | Configuration used by this session |

Only completed Focus sessions contribute to focus statistics. Skipped or interrupted Focus sessions do not.

### 4.4 AppSettings

Stores user preferences.

| Field | Type | Required | Description |
|---|---|---:|---|
| `id` | `"default"` | Yes | Singleton record key |
| `selectedPresetId` | string | Yes | Selected preset |
| `focusDurationMinutes` | number | Yes | Focus duration |
| `shortBreakMinutes` | number | Yes | Short break duration |
| `longBreakMinutes` | number | Yes | Long break duration |
| `sessionsBeforeLongBreak` | number | Yes | Focus sessions before long break |
| `autoStartNextSession` | boolean | Yes | Automatically start the next session |
| `autoStartBreaks` | boolean | Yes | Automatically start break sessions |
| `soundEnabled` | boolean | Yes | Play sound when a session ends |
| `updatedAt` | number | Yes | Last update timestamp |

There is no `theme` field because FocusFlow is dark-only.

### 4.5 AppStats

Stores aggregate counters that must survive task deletion.

| Field | Type | Required | Description |
|---|---|---:|---|
| `id` | `"default"` | Yes | Singleton record key |
| `completedTaskCount` | number | Yes | Number of tasks completed |
| `updatedAt` | number | Yes | Last update timestamp |

Focus time and completed focus-session count should be derivable from completed Focus session records.
If cached aggregates are introduced later, they must be transactionally maintained and rebuildable.

### 4.6 TimerState

Stores the current timer state needed for navigation and restart recovery.

| Field | Type | Required | Description |
|---|---|---:|---|
| `id` | `"current"` | Yes | Singleton record key |
| `sessionType` | `SessionType` | Yes | Current session type |
| `status` | `TimerStatus` | Yes | Idle, Running, or Paused |
| `presetId` | string | Yes | Active preset |
| `remainingMs` | number | Yes | Remaining duration when idle or paused |
| `startedAt` | number \| null | No | Start timestamp for current running period |
| `expectedEndAt` | number \| null | No | Expected end timestamp |
| `cycleIndex` | number | Yes | Position in the cycle |
| `focusSessionsCompletedInCycle` | number | Yes | Completed focus sessions in current cycle |
| `linkedTaskId` | string \| null | No | Optional task currently linked |
| `sessionId` | string | Yes | Unique identity for current session |
| `updatedAt` | number | Yes | Last update timestamp |

The timer UI may refresh on an interval, but `expectedEndAt` and persisted state remain authoritative.

## 5. TypeScript Domain Types

```ts
export type TaskPriority = "Low" | "Medium" | "High";

export type TaskStatus = "Todo" | "In Progress";

export type SessionType =
  | "Focus"
  | "Short Break"
  | "Long Break";

export type SessionCompletionStatus =
  | "Completed"
  | "Skipped"
  | "Interrupted";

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
  presetId: string;
  configSnapshot: SessionConfigSnapshot;
}

export interface AppSettings {
  id: "default";
  selectedPresetId: string;
  focusDurationMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  sessionsBeforeLongBreak: number;
  autoStartNextSession: boolean;
  autoStartBreaks: boolean;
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
  presetId: string;
  remainingMs: number;
  startedAt: number | null;
  expectedEndAt: number | null;
  cycleIndex: number;
  focusSessionsCompletedInCycle: number;
  linkedTaskId: string | null;
  sessionId: string;
  updatedAt: number;
}
```

## 6. Preset Definitions

Presets are configuration values, not separate database entities unless implementation requires user-editable preset records.

```ts
export interface TimerPreset {
  id: string;
  name: string;
  focusDurationMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  sessionsBeforeLongBreak: number;
}

export const DEFAULT_PRESETS: TimerPreset[] = [
  {
    id: "classic",
    name: "Classic",
    focusDurationMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    sessionsBeforeLongBreak: 4,
  },
  {
    id: "extended-focus",
    name: "Extended Focus",
    focusDurationMinutes: 50,
    shortBreakMinutes: 10,
    longBreakMinutes: 30,
    sessionsBeforeLongBreak: 4,
  },
  {
    id: "short-focus",
    name: "Short Focus",
    focusDurationMinutes: 15,
    shortBreakMinutes: 3,
    longBreakMinutes: 10,
    sessionsBeforeLongBreak: 4,
  },
  {
    id: "deep-work",
    name: "Deep Work",
    focusDurationMinutes: 90,
    shortBreakMinutes: 10,
    longBreakMinutes: 20,
    sessionsBeforeLongBreak: 4,
  },
];
```

## 7. Dexie.js Schema

Example initial schema. Add schema versions and migrations as the application evolves.

```ts
import Dexie, { type Table } from "dexie";
import type {
  Task,
  Category,
  FocusSession,
  AppSettings,
  AppStats,
  TimerState,
} from "./schema";

export class FocusFlowDatabase extends Dexie {
  tasks!: Table<Task, string>;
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
  }
}

export const db = new FocusFlowDatabase();
```

Dexie index syntax should be adjusted if query patterns or schema constraints change.
Do not index every field without a query requirement.

## 8. Backup Data Model

The backup database stores versioned snapshots.

```ts
export interface BackupSnapshot {
  id: string;
  createdAt: number;
  schemaVersion: number;
  appVersion: string;
  data: {
    tasks: Task[];
    categories: Category[];
    focusSessions: FocusSession[];
    appSettings: AppSettings[];
    appStats: AppStats[];
    timerState: TimerState[];
  };
}
```

The backup database should index `id` and `createdAt`. The retention policy is bounded;
five valid versions is the proposed default.

## 9. Relationships and Deletion Rules

| Operation | Data behavior |
|---|---|
| Delete category | Delete category; set affected task `categoryId` to null |
| Complete task | Delete task; increment `completedTaskCount`; detach session/timer references |
| Manually delete task | Delete task after confirmation; do not increment completion count; detach references |
| Delete linked task during timer | Keep timer running; clear linked task reference |
| Delete task linked to historical session | Keep session; set `taskId` to null |

## 10. Transaction Requirements

### 10.1 Complete Task

Use one Dexie transaction spanning `tasks`, `appStats`, `focusSessions`, and `timerState` as needed.

The transaction must:
1. Confirm the task exists.
2. Confirm it has not already been processed.
3. Increment `completedTaskCount`.
4. Delete the task.
5. Null references in historical sessions.
6. Clear the active timer link if it points to the task.

### 10.2 Manual Task Deletion

Use a transaction to delete the task and detach references. Do not update `completedTaskCount`.

### 10.3 Category Deletion

Use a transaction to delete the category and update affected tasks to `categoryId: null`.

### 10.4 Session Completion

Use a transaction and unique `sessionId` to ensure that a completed focus session is recorded and counted only once.

### 10.5 Backup Restore

Validate the snapshot before replacing primary records. Use a transaction for primary-store replacement where supported. Do not mark the application ready with a partially restored data set.

## 11. Data Validation

- Task title must not be empty after trimming.
- Priority must be one of Low, Medium, High.
- Status must be Todo or In Progress.
- Session type and completion status must match their unions.
- Duration values must be positive and within implementation-defined safe limits.
- Timestamps must be valid finite numbers.
- Optional references may be null after deletion.
- Backup schema version must be supported before restore.

## 12. Open Implementation Details

The following are implementation details rather than confirmed product features:
- Exact duration validation bounds.
- Whether preset customization updates a built-in preset or stores a custom preset identity.
- Whether a backup stores a full snapshot or an optimized representation.
- Exact backup retention behavior when fewer than five valid backups exist.

## 13. Related Documents

- `PRD.md`
- `SYSTEM_DESIGN.md`
- `SOFTWARE_ARCHITECTURE.md`
- `UI_UX_DESIGN.md`