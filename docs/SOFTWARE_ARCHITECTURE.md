# FocusFlow — Software Architecture Document

**Version:** 2.0  
**Status:** Technical baseline  
**Frontend architecture:** React SPA with modular client-side services

## 1. Purpose

This document defines the implementation architecture, technology stack, source organization, module boundaries, and engineering conventions for FocusFlow.

## 2. Architecture Principles

1. **Local-first:** core functionality and data remain on the user's device.
2. **No backend dependency:** application behavior must not require a server API.
3. **Clear boundaries:** UI components, application state, business logic, and persistence are separated.
4. **Minimal dependencies:** use browser capabilities and the selected stack before adding libraries.
5. **Typed domain model:** use TypeScript for application and persistence contracts.
6. **Reliable timekeeping:** calculate timer state from timestamps, not interval counts.
7. **Accessible by default:** semantic controls, keyboard support, and visible focus states.
8. **Single source of truth:** the UI/UX document governs visual and interaction requirements.

## 3. Technology Stack

| Area | Technology | Responsibility |
|---|---|---|
| UI | React | Component-based interface |
| Language | TypeScript | Static typing |
| Build and development | Vite | Development server and production build |
| Styling | Tailwind CSS | Utility-first styling |
| Routing | React Router | Client-side route handling |
| State | React Context + `useReducer` | Shared application state |
| Local database | Dexie.js | Typed wrapper around IndexedDB |
| Icons | Lucide React | Interface icons |
| Version control | Git and GitHub | Source control and collaboration |
| Deployment | Vercel | Static application hosting |

### 3.1 Dependency Policy

Keep external dependencies minimal. Do not introduce a state-management framework such as Redux or Zustand.
Use native `Date` and `Intl` APIs unless a concrete requirement justifies an additional dependency.

## 4. Application Architecture

```mermaid
flowchart TB
    subgraph Presentation
      APP[App Shell]
      ROUTES[React Router]
      PAGES[Page Components]
      UI[Reusable UI Components]
    end
    subgraph State
      CTX[React Context]
      REDUCER[useReducer]
      HOOKS[Feature Hooks]
    end
    subgraph Application
      SERVICES[Application Services]
      TIMER[Timer Engine]
      TASK[Task Use Cases]
      BACKUP[Backup Service]
      STATS[Statistics]
    end
    subgraph Infrastructure
      REPOS[Repositories]
      DEXIE[Dexie.js]
      IDB[(IndexedDB)]
      BROWSER[Browser APIs]
    end
    APP --> ROUTES --> PAGES --> UI
    PAGES --> HOOKS
    HOOKS --> CTX --> REDUCER
    REDUCER --> SERVICES
    SERVICES --> TIMER
    SERVICES --> TASK
    SERVICES --> BACKUP
    SERVICES --> STATS
    TIMER --> REPOS
    TASK --> REPOS
    BACKUP --> DEXIE
    STATS --> REPOS
    REPOS --> DEXIE --> IDB
    TIMER --> BROWSER
```

## 5. Project Structure

The following structure is the recommended starting point. Files may be split further as implementation grows,
while preserving module boundaries.

```text
focusflow/
├── public/
│   └── favicon.svg
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   ├── router.tsx
│   │   └── providers/
│   │       └── AppProviders.tsx
│   ├── components/
│   │   ├── layout/
│   │   │   ├── AppHeader.tsx
│   │   │   ├── DesktopNavigation.tsx
│   │   │   └── MobileTabBar.tsx
│   │   ├── timer/
│   │   │   ├── TimerBlock.tsx
│   │   │   ├── TimerControls.tsx
│   │   │   ├── CycleIndicator.tsx
│   │   │   └── PresetCard.tsx
│   │   ├── tasks/
│   │   │   ├── TaskRow.tsx
│   │   │   ├── TaskForm.tsx
│   │   │   └── TaskFilters.tsx
│   │   └── feedback/
│   │       ├── Toast.tsx
│   │       └── ConfirmDialog.tsx
│   ├── pages/
│   │   ├── DashboardPage.tsx
│   │   ├── FocusPage.tsx
│   │   ├── TimerPage.tsx
│   │   ├── TasksPage.tsx
│   │   ├── SettingsPage.tsx
│   │   └── NotFoundPage.tsx
│   ├── features/
│   │   ├── timer/
│   │   │   ├── timer.types.ts
│   │   │   ├── timer.reducer.ts
│   │   │   ├── timer.context.tsx
│   │   │   ├── timer.engine.ts
│   │   │   ├── timer.recovery.ts
│   │   │   └── timer.selectors.ts
│   │   ├── tasks/
│   │   │   ├── task.types.ts
│   │   │   ├── task.service.ts
│   │   │   └── task.selectors.ts
│   │   ├── categories/
│   │   │   ├── category.types.ts
│   │   │   └── category.service.ts
│   │   ├── settings/
│   │   │   ├── settings.types.ts
│   │   │   └── settings.service.ts
│   │   ├── statistics/
│   │   │   └── statistics.service.ts
│   │   └── backup/
│   │       ├── backup.types.ts
│   │       └── backup.service.ts
│   ├── data/
│   │   ├── db.ts
│   │   ├── backupDb.ts
│   │   ├── schema.ts
│   │   ├── repositories/
│   │   │   ├── task.repository.ts
│   │   │   ├── category.repository.ts
│   │   │   ├── session.repository.ts
│   │   │   └── settings.repository.ts
│   │   └── migrations/
│   ├── hooks/
│   ├── lib/
│   │   ├── date.ts
│   │   ├── formatTime.ts
│   │   └── audio.ts
│   ├── styles/
│   │   └── index.css
│   ├── types/
│   └── main.tsx
├── docs/
│   ├── PRD.md
│   ├── SYSTEM_DESIGN.md
│   ├── SOFTWARE_ARCHITECTURE.md
│   ├── DATABASE_ERD.md
│   └── UI_UX_DESIGN.md
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.ts
├── vercel.json
├── README.md
└── CONTRIBUTING.md
```

## 6. Module Responsibilities

### 6.1 Pages

Pages compose feature components and connect route-level interactions. They should not contain database query logic or complex domain rules.

### 6.2 Components

Reusable components render interface elements and expose callbacks. They should remain focused on presentation and accessible interaction.

### 6.3 Features

Feature modules contain domain types, use cases, state transitions, and selectors.

### 6.4 Data Layer

The data layer owns Dexie database instances, schema versions, migrations, and repositories. UI components must not access IndexedDB directly.

### 6.5 Application Services

Services coordinate business operations that span repositories or feature modules. Examples include task completion, timer completion, backup creation, and restore.

## 7. State Management

Use React Context + `useReducer` for shared state.

Recommended state domains:
- Timer state.
- Settings state.
- Database/application readiness.
- Transient UI state where it is genuinely shared.

Task and category collections may be loaded through feature hooks and repositories rather than copying the entire database into global context.

Guidelines:
- Keep reducer functions pure.
- Perform asynchronous database operations in services or hooks, not inside reducers.
- Dispatch state updates after persistence succeeds.
- Avoid duplicating values that can be derived through selectors.
- Keep transient dialog and toast state close to the relevant feature when possible.

## 8. Routing

Use React Router with these routes:

```tsx
/
  -> DashboardPage
/focus
  -> FocusPage
/timer
  -> TimerPage
/tasks
  -> TasksPage
/settings
  -> SettingsPage
*
  -> NotFoundPage
```

The application shell and providers should remain mounted across route transitions so the timer is not reset by navigation.

Vercel must rewrite application routes to the SPA entry point. Direct navigation to `/focus`, `/timer`, `/tasks`, and `/settings` must work.

## 9. Data Architecture

- Use Dexie.js for all primary IndexedDB access.
- Keep the primary and backup databases as separate Dexie database instances.
- Define schema versions and migrations centrally.
- Encapsulate data access in repositories.
- Use IndexedDB transactions for operations that update multiple related records.

The canonical entities and indexes are specified in `DATABASE_ERD.md`.

## 10. Timer Engineering

### 10.1 Time Source

Persist `startedAt` and `expectedEndAt` for a running session. Compute remaining time from the expected end timestamp. Do not treat `setInterval` as the authoritative clock.

### 10.2 UI Refresh

A lightweight interval may refresh the visible countdown. It must not be responsible for determining whether a session has completed.

### 10.3 Recovery

On startup, reconcile the stored timer state against the current time. Process elapsed session transitions in order and ensure each completion is recorded once.

### 10.4 Multi-Tab Ownership

Use a single-writer approach. Prefer BroadcastChannel plus an ownership lease/heartbeat. Secondary tabs are read-only for timer operations and show the specified notice. Protect writes against stale state and duplicate completion.

### 10.5 Audio

Play the configured sound only when enabled and allowed by browser policy. Always show a visual completion notification. Do not replay sounds for events that occurred while the browser was closed.

## 11. Task Operations and Transactions

Task completion must be implemented as a dedicated use case and transaction:
- Verify task existence.
- Increment aggregate completed-task count once.
- Delete task.
- Detach references from session records and active timer state.
- Commit atomically.

Manual deletion must not increment the completed-task count.

Category deletion must remove the category and set affected task `categoryId` values to null in one transaction.

## 12. Backup Architecture

- Create snapshots after important mutations using a debounced scheduler.
- Validate data and schema version before storing.
- Keep a bounded set of valid snapshots; five retained versions is the proposed default.
- Restore only after explicit confirmation.
- Do not silently clear primary data after a failed backup or restore.
- Keep backup failures non-blocking for normal application usage.

## 13. Styling and Design System

Use Tailwind CSS with centralized design tokens matching `UI_UX_DESIGN.md`.

Selected fonts:
- Bricolage Grotesque, weight 800: logo, page titles, timer numerals.
- DM Sans, weights 400, 500, 700: body, labels, buttons, inputs.

Selected icon library: Lucide React.

The interface is dark-only. Do not add a theme switch or `theme` field to application settings.

## 14. Error Handling

- Database initialization errors are handled at the application shell.
- Feature services return or throw typed errors that the UI can translate into user-facing messages.
- Backup errors are reported without disabling unrelated features.
- Restore errors must preserve a recoverable state and be surfaced clearly.
- Browser API failures (audio, BroadcastChannel) require safe fallbacks.

## 15. Testing Strategy

Introduce tests incrementally, prioritizing business rules and data integrity.

Recommended priorities:
1. Timer cycle transition and duration calculations.
2. Timer recovery and idempotent session completion.
3. Task completion transaction and counter increment.
4. Manual deletion and category deletion.
5. Backup validation and restore.
6. Route rendering and critical user flows.
7. Accessibility and responsive behavior.

Use the lightest testing setup that supports reliable coverage; do not add testing libraries without an implementation need.

## 16. Environment and Deployment

- Build tool: Vite.
- Source control: Git and GitHub.
- Hosting: Vercel.
- No environment variables are required for remote application services in the current architecture.
- Configure SPA route fallback in Vercel.

## 17. Related Documents

- `PRD.md`
- `SYSTEM_DESIGN.md`
- `DATABASE_ERD.md`
- `UI_UX_DESIGN.md`