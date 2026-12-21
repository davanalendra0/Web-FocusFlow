# FocusFlow — System Design Document

**Version:** 2.0  
**Status:** Technical baseline  
**Architecture style:** Client-side, local-first web application

## 1. Purpose

This document describes the runtime system, application modules, data flow, persistence behavior, timer lifecycle, and major technical constraints of FocusFlow.

## 2. System Context

FocusFlow is a browser-based application. All core application logic and user data reside on the client.

### 2.1 System Boundary

Inside the application:
- React user interface.
- Client-side application state.
- Timer and session lifecycle logic.
- Task and category management.
- Dexie.js data-access layer.
- Primary IndexedDB database.
- Separate local backup database.
- Browser notifications, audio, and document-title integration.

Outside the application:
- Browser runtime and storage implementation.
- User's operating system and device.
- Vercel static hosting and delivery.

The application does not depend on an application backend, remote database, authentication provider, or cloud synchronization service.

## 3. High-Level Architecture

```mermaid
flowchart TD
    U[User] --> UI[React UI]
    UI --> ROUTER[React Router]
    ROUTER --> PAGES[Dashboard / Focus / Timer / Tasks / Settings]
    PAGES --> STATE[React Context + useReducer]
    STATE --> SERVICES[Application Services]
    SERVICES --> TIMER[Timer and Session Engine]
    SERVICES --> TASKS[Task and Category Services]
    SERVICES --> BACKUP[Backup Service]
    SERVICES --> STATS[Statistics Service]
    TIMER --> DB[Dexie Data Access]
    TASKS --> DB
    STATS --> DB
    BACKUP --> BDB[Backup Dexie Database]
    DB --> IDB[(Primary IndexedDB)]
    BDB --> BIDB[(Backup IndexedDB)]
    TIMER --> BROWSER[Browser APIs]
```

## 4. Application Modules

### 4.1 Application Shell and Navigation

Responsibilities:
- Initialize the application.
- Wait for database readiness before enabling interactive pages.
- Render the shared navigation shell.
- Resolve routes.
- Render a Not Found page for unknown routes.
- Maintain shared application providers.

Routes:
- `/` — Dashboard
- `/focus` — Focus
- `/timer` — Timer
- `/tasks` — Tasks
- `/settings` — Settings
- `*` — Not Found

### 4.2 Dashboard Module

Responsibilities:
- Read aggregate statistics.
- Read upcoming tasks.
- Display an active timer summary when applicable.
- Navigate to task details or the Focus page.

### 4.3 Focus Module

Responsibilities:
- Present timer and tasks together.
- Create quick tasks.
- Select and link a task to the timer.
- Complete tasks.
- Reflect task deletion or completion in the linked timer context.

### 4.4 Timer Module

Responsibilities:
- Present presets and the standalone timer.
- Manage Start, Pause, Resume, Reset, and Skip actions.
- Render cycle position and next-session information.
- Request confirmation before changing a preset while a session is running.

### 4.5 Task Module

Responsibilities:
- Create, edit, and manually delete tasks.
- Complete tasks.
- Search, filter, and sort tasks.
- Manage categories.
- Preserve task records when categories are deleted by setting their category reference to null.

### 4.6 Settings Module

Responsibilities:
- Persist timer duration and cycle settings.
- Persist automatic transition settings.
- Persist sound preference.
- Display backup status and allow validated restore.
- No theme configuration is provided.

### 4.7 Timer and Session Engine

Responsibilities:
- Maintain the current session state.
- Calculate remaining time from timestamps.
- Advance the Pomodoro cycle.
- Apply automatic transition preferences.
- Persist state transitions.
- Record completed sessions exactly once.
- Reconcile elapsed time after reload or browser restart.
- Coordinate timer ownership across tabs.

### 4.8 Persistence Module

Responsibilities:
- Provide typed data access through Dexie.js.
- Encapsulate database schema and migrations.
- Expose repositories or focused data-access functions.
- Handle transaction boundaries for related updates.
- Keep primary application data separate from backup records.

### 4.9 Backup Module

Responsibilities:
- Create debounced automatic snapshots after important changes.
- Validate backup structure and supported schema version.
- Retain a bounded set of valid backups (proposed default: five).
- Restore a selected valid backup after confirmation.
- Report backup failures without blocking normal application use.

## 5. Data Storage Design

### 5.1 Primary Database

Use Dexie.js as the application-facing wrapper around IndexedDB.

Logical stores:
- `tasks`
- `categories`
- `focusSessions`
- `appSettings`
- `appStats`
- `timerState`

The final Dexie schema and indexes are defined in `DATABASE_ERD.md`.

### 5.2 Backup Database

Use a separate Dexie database for backup snapshots. A backup contains a consistent snapshot of the primary application data and metadata such as backup ID, creation timestamp, and schema version.

The backup database is separate at the logical database level but remains within the same browser profile and storage environment.

## 6. Timer State Model

A timer state must contain enough information to reconstruct the timer without relying on an in-memory interval.

Conceptual fields:
- Current session type.
- Current session status: idle, running, or paused.
- Current preset identifier or custom configuration.
- Current cycle position.
- Session start timestamp when running.
- Expected end timestamp when running.
- Remaining milliseconds when paused or idle.
- Optional linked task ID.
- Session identity used for idempotent completion.

### 6.1 Timer Calculation

For a running session:

`remainingMs = max(0, expectedEndAt - currentTime)`

The UI may refresh the displayed value periodically, but the persisted deadline is the source of truth.

For a paused session, remaining time is stored directly. Resume creates a new expected end timestamp from the remaining duration.

### 6.2 Session Transitions

- Start changes an idle session to running.
- Pause stores remaining time and changes status to paused.
- Resume recalculates the expected end timestamp.
- Reset restores the full configured duration and idle status.
- Skip advances the cycle without marking the skipped focus session completed.
- Natural completion records a completed focus session if and only if the session type is Focus.
- After completion, the next session starts or waits according to settings.

### 6.3 Recovery After Browser Restart

On application initialization:
1. Load persisted timer state.
2. If the timer was not running, restore its stored state.
3. If it was running, compare the expected end timestamp with current time.
4. If the deadline has not passed, display the remaining time.
5. If the deadline has passed, reconcile the elapsed timeline and required transitions.
6. Persist the reconciled state transactionally.
7. Show “Your timer was updated while you were away.” when recovery changed the state.

Sound is not replayed for sessions that ended while the browser was closed.

Reconciliation must be idempotent. A session completion must not be recorded twice if initialization is repeated.

### 6.4 Automatic Transition Settings

Two independent settings control transition behavior:
- `autoStartNextSession`: automatically starts the next session after the current session ends.
- `autoStartBreaks`: automatically starts break sessions.

When a setting requires waiting, the next session is prepared in idle state and the interface presents Start.

### 6.5 Multi-Tab Coordination

Only one tab may mutate the timer at a time.

Recommended implementation:
- Use `BroadcastChannel` for same-origin tab communication where available.
- Maintain a persisted or in-memory ownership lease with an expiry and heartbeat.
- The authoritative tab performs timer transitions and writes.
- Secondary tabs subscribe to state updates and render a read-only timer.
- Secondary tabs display “FocusFlow is running in another tab.”
- Reconcile ownership after tab closure or lease expiry.
- Guard writes with session identity and state checks to avoid stale updates.

Fallback behavior must be defined if BroadcastChannel is unavailable. The implementation must not assume that tab coordination is infallible.

## 7. Task Lifecycle and Data Integrity

### 7.1 Task Completion

Task completion is an atomic operation:
1. Verify that the task exists and is not already completed/deleted.
2. Increment `completedTaskCount`.
3. Delete the task record.
4. Detach any active or historical focus-session references to the task as required by the data model.
5. Commit all related changes in one IndexedDB transaction.

The transaction prevents duplicate counter increments and partial completion.

Historical focus sessions remain. Their `taskId` becomes null when the referenced task is removed.

### 7.2 Manual Task Deletion

Manual deletion requires confirmation. It removes the task and detaches references but does not increment `completedTaskCount`.

### 7.3 Category Deletion

Deleting a category requires confirmation. In a transaction:
- Delete the category.
- Set `categoryId` to null for its tasks.
- Preserve those tasks.

## 8. Statistics

The Dashboard reads:
- Total focus time from completed focus-session records or a verified aggregate.
- Completed focus-session count.
- Active task count from current task records.
- Completed task count from `appStats`.

Only completed Focus sessions contribute to focus time and focus-session count. Break sessions do not.

If aggregates are maintained, updates must be transactional and idempotent. A rebuild or consistency check may derive focus statistics from session records.

## 9. Backup Flow

```mermaid
flowchart TD
    CHANGE[Important data change] --> DEBOUNCE[Debounce backup request]
    DEBOUNCE --> SNAPSHOT[Read consistent primary snapshot]
    SNAPSHOT --> VALIDATE[Validate snapshot]
    VALIDATE --> SAVE[Write backup database]
    SAVE --> RETAIN[Retain latest valid versions]
    RETAIN --> DONE[Update backup status]
    VALIDATE --> FAIL[Report non-blocking failure]
    SAVE --> FAIL
```

Restore flow:
1. Load available backup metadata.
2. Validate the selected backup.
3. Ask the user for explicit confirmation.
4. Validate schema compatibility and data integrity.
5. Replace primary data transactionally where possible.
6. Reinitialize application state from restored data.
7. Preserve the selected backup unless a documented retention policy requires otherwise.

A failed restore must not leave the application presenting partially restored data as valid.

## 10. Browser Integrations

- `document.title` displays remaining time and session type while the timer runs.
- Browser audio is used only when sound is enabled and playback is permitted.
- A visual toast and timer-block flash always announce a session end.
- The application must not announce timer updates every second to assistive technology.
- Reduced-motion preferences are respected.

## 11. Error and Loading States

- Database initialization: full-page loading state.
- Database unavailable: full-page explanation and actionable recovery guidance.
- Backup failure: non-blocking toast; core tasks and timer remain usable.
- Sound blocked: visual notification and a Settings note.
- Secondary tab: read-only timer notice.
- Unknown route: Not Found page with Dashboard link.

## 12. Non-Functional Requirements

### Performance
- Keep the application client-side and lightweight.
- Avoid unnecessary database reads and writes.
- Debounce automatic backups.
- Use indexes for common task filters and date sorting.

### Reliability
- Use transactions for multi-record operations.
- Use idempotent timer completion and recovery.
- Never silently reset user data.
- Validate backup data before restore.

### Accessibility
- Follow the requirements in `UI_UX_DESIGN.md`.
- Use semantic controls and keyboard-accessible interactions.
- Keep status information available as text.

### Privacy
- User data remains in browser-local storage.
- No account or remote synchronization is part of the product.

## 13. Deployment

The application is built with Vite and deployed as a static client-side application on Vercel.

Vercel must be configured to serve the application entry point for valid client-side routes so direct navigation and page refresh work with React Router.

## 14. Related Documents

- `PRD.md`
- `SOFTWARE_ARCHITECTURE.md`
- `DATABASE_ERD.md`
- `UI_UX_DESIGN.md`