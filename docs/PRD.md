# FocusFlow — Product Requirements Document

**Version:** 2.0  
**Status:** Product baseline  
**Product type:** Local-first productivity web application  
**Application language:** English

## 1. Product Overview

FocusFlow is a local-first productivity web application that brings two independently usable tools into one workspace: a Pomodoro timer and a to-do list.

Users can use the timer without creating tasks, manage tasks without starting a timer, or combine both by linking a task to a focus session.

**Product positioning:** One workspace. Two productivity tools.

FocusFlow runs in the browser and stores user data locally. It does not require an account, backend service, or network connection for its core functionality.

## 2. Product Goals

- Provide a clear, low-friction Pomodoro timer.
- Provide practical task management without unnecessary complexity.
- Let users optionally connect a task to a focus session.
- Preserve data locally across page navigation and browser restarts, subject to browser storage availability.
- Present progress through a concise dashboard.
- Provide a calm, accessible, dark-only interface.

## 3. Non-Goals

The following are outside the current product scope:

- User registration, login, or account management.
- Backend APIs or server-side application logic.
- Cloud database, cloud synchronization, or cross-device synchronization.
- Collaboration, shared workspaces, or team task management.
- Manual data export/import in the MVP.
- PWA installation and offline-install experience as a dedicated feature.
- Separate task-completion archive or task reopening workflow.
- A dedicated session-history page.
- Light theme or theme switching.

## 4. Target Users

FocusFlow is intended for general productivity users who want a straightforward way to manage personal tasks and work in timed focus sessions. No specialized profession or user segment is required.

## 5. Product Structure and Navigation

| Route | Page | Purpose |
|---|---|---|
| `/` | Dashboard | Progress overview and upcoming tasks |
| `/focus` | Focus | Combined timer and task workspace |
| `/timer` | Timer | Standalone Pomodoro timer |
| `/tasks` | Tasks | Full task management |
| `/settings` | Settings | Timer preferences, automation, sound, and backups |
| `*` | Not Found | Unknown route |

The timer must continue logically while users navigate between pages.

## 6. Functional Requirements

### 6.1 Dashboard

The Dashboard presents aggregate information and upcoming work.

It must include:
- Total focus time.
- Number of completed focus sessions.
- Number of active tasks.
- Number of completed tasks.
- An upcoming task list ordered by due date, showing title, due information, status, and priority.
- A compact active-timer strip when a timer is active, linking to the Focus page.
- A link to start a focus session when no focus sessions exist.

Selecting an upcoming task opens that task in the Tasks page.

### 6.2 Pomodoro Timer

The timer is usable independently of the task manager.

#### Presets

| Preset | Focus | Short break | Long break |
|---|---:|---:|---:|
| Classic | 25 min | 5 min | 15 min |
| Extended Focus | 50 min | 10 min | 30 min |
| Short Focus | 15 min | 3 min | 10 min |
| Deep Work | 90 min | 10 min | 20 min |

All preset durations can be customized in Settings.

#### Cycle

The default is four focus sessions before a long break:

`Focus → Short break → Focus → Short break → Focus → Short break → Focus → Long break`

The number of focus sessions before a long break is configurable.

#### Controls

| Action | Requirement |
|---|---|
| Start | Starts the current idle session |
| Pause | Pauses the active session and preserves remaining time |
| Resume | Continues a paused session |
| Reset | Returns the current session to its full duration and idle state |
| Skip | Ends the current session early and advances to the next step |

A skipped focus session does not count as completed.

At session end, the next session follows the automation settings. The user may configure automatic next-session and automatic break starts separately.

### 6.3 Task Management

Users can create, view, edit, search, filter, sort, and delete tasks.

Each task contains:
- ID.
- Title (required).
- Description (optional).
- Category (optional).
- Priority: Low, Medium, or High.
- Status: Todo or In Progress.
- Due date (optional).
- Created and updated timestamps.

Task requirements:
- Create a task with a title.
- Edit task details and status.
- Delete a task after confirmation.
- Search tasks.
- Filter by status, category, and high priority.
- Sort by creation date, due date, or priority.
- Create, rename, and delete categories.
- When a category is deleted, unfinished tasks in that category remain and become Uncategorized.

Completing a task is a distinct action from deleting it. Completion permanently removes the task record and increments the aggregate completed-task counter. There is no undo or reopen flow. Manual deletion does not increment the completed-task counter.

### 6.4 Focus Page

The Focus page combines the timer and task list.

- The timer is displayed beside the task panel on wider screens.
- The timer appears above the task panel on mobile.
- Users can add tasks directly from this page.
- New tasks created here default to Todo, Medium priority, and no category.
- Selecting a task links it to the current timer context.
- The linked task is visually identified with an amber outline and the label “In focus now”.
- Completing a linked task removes the task and detaches it from the timer without stopping the timer.

### 6.5 Settings

Settings must provide:
- Preset selection and editable focus, short-break, and long-break durations.
- Sessions-before-long-break configuration.
- “Start next session automatically” toggle.
- “Start breaks automatically” toggle.
- “Play sound when a session ends” toggle.
- Local backup information and restore controls.

Toggle states must be represented by text (“On” / “Off”), not color alone.

There is no theme setting.

### 6.6 Local Backup

FocusFlow uses automatic local backups.

Requirements:
- Create backups after important data changes, using a debounce to avoid excessive writes.
- Keep multiple valid backup versions; the proposed default retention is five versions.
- Show the number of stored versions and the latest backup time.
- Allow restoring a valid backup after explicit confirmation.
- Validate backup data before restoring.
- Do not silently reset primary data when storage or backup operations fail.
- A backup failure must not block normal task or timer use.

Backups are stored locally in a separate IndexedDB database through Dexie.js. This is logical separation within the same browser storage environment, not protection against all browser-data deletion, profile loss, or device loss.

### 6.7 Persistence and Timer Recovery

- Task and application data persist in IndexedDB through Dexie.js.
- Timer state persists across route navigation and page reloads.
- Timer calculations use persisted timestamps/deadlines and elapsed-time reconciliation, not only interval tick counts.
- On reopening after the browser was closed, the application reconciles elapsed time and updates the timer state.
- The application cannot guarantee JavaScript execution or sound playback while the browser is closed.
- No sound is played retroactively for sessions that ended while the browser was closed.
- Reconciliation must be idempotent so reloads do not duplicate completed sessions or statistics.
- When multiple tabs are open, one tab is authoritative for timer mutations. A secondary tab displays the notice “FocusFlow is running in another tab.” and must not mutate the timer.

### 6.8 Focus Session Records and Statistics

A focus session record stores its type, timestamps, actual duration, completion status, optional linked task, and a snapshot of the timer configuration.

Only completed focus sessions contribute to focus-session count and total focus time.

Historical focus-session records remain when a linked task is deleted. The task reference is detached.

## 7. User Experience Requirements

- Dark-only visual theme.
- Visual direction D: calm layout, dark focus theme, bold session-color blocks.
- Responsive desktop, tablet, and mobile layouts.
- Application interface language is English.
- Meet WCAG AA contrast requirements.
- Minimum touch target: 44 px.
- Visible keyboard focus indicator.
- Respect reduced-motion preferences.
- Session type, priority, toggle state, and filter state must not rely on color alone.

Detailed visual specifications, component behavior, responsive rules, and microcopy are defined in `UI_UX_DESIGN.md`, which is the source of truth for interface requirements.

## 8. Reliability and Error Handling

- Show a loading state until the local database is ready.
- If the database is unavailable, explain the likely cause and a next step.
- Never silently replace or reset user data.
- Show non-blocking feedback for backup failures.
- Use visual session-end notifications even when sound is disabled or blocked.
- Handle browser audio restrictions gracefully.

## 9. MVP Acceptance Criteria

The MVP is acceptable when:
1. Users can use the timer without creating tasks.
2. Users can manage tasks without using the timer.
3. Users can optionally link a task to a focus session.
4. All four presets and custom durations work.
5. Timer state is reconciled after reload and browser restart.
6. Completed focus sessions are counted once and only once.
7. Completing a task permanently removes it and increments the aggregate counter once.
8. Manual task deletion does not increment the completion counter.
9. Category deletion leaves affected tasks Uncategorized.
10. Data persists locally through Dexie.js and IndexedDB.
11. Automatic local backup and confirmed restore work.
12. The five defined application routes are available and responsive.
13. The interface follows `UI_UX_DESIGN.md`.

## 10. Constraints and Known Limitations

- Browser storage can be cleared by the user, browser policies, or storage pressure.
- Local backups do not provide off-device disaster recovery.
- Browser closure prevents guaranteed real-time timer execution and sound.
- Browser clock changes may affect elapsed-time reconciliation.
- Sound playback depends on browser audio policies and user interaction.
- Tablet-specific layouts for some pages may be refined during implementation.

## 11. Related Documents

- `SYSTEM_DESIGN.md`
- `SOFTWARE_ARCHITECTURE.md`
- `DATABASE_ERD.md`
- `UI_UX_DESIGN.md`