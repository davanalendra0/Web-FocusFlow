# FocusFlow

**One workspace. Two productivity tools.**

FocusFlow is a local-first web app that combines a Pomodoro timer and a to-do list. Use either one on its own, or link a task to a focus session. No account or backend is required, and your data stays in your browser.

**Live demo:** https://pomodoro-task-dn.vercel.app/

## Features

- **Pomodoro timer** with Start, Pause, Resume, Reset, and Skip
- **Four presets** with customizable durations per preset
- **Task management**: create, edit, delete, search, filter, and sort, with categories, priorities, and due dates
- **Focus page**: timer and tasks side by side
- **Dashboard**: total focus time, focus sessions, active and completed tasks, and upcoming tasks
- **History** of completed tasks
- **Separate auto-start settings** for breaks and focus sessions
- **Timer recovery** after a reload or browser restart
- **Automatic local backups** with confirmed restore
- **Single-tab control**: only one tab can change the timer
- Responsive, dark-only interface

## Presets

| Preset | Focus | Short break | Long break |
|---|---:|---:|---:|
| Classic | 25 min | 5 min | 15 min |
| Extended Focus | 50 min | 10 min | 30 min |
| Short Focus | 15 min | 3 min | 10 min |
| Deep Work | 90 min | 10 min | 20 min |

By default, a long break follows every four focus sessions.

## Pages

| Route | Description |
|---|---|
| `/` | Dashboard |
| `/focus` | Timer and tasks together |
| `/timer` | Standalone timer |
| `/tasks` | Full task management |
| `/settings` | Timer, automation, sound, and backups |

## How It Works

- Only completed focus sessions count toward statistics. Skipped sessions do not.
- The timer configuration is saved when a session starts.
- After the browser is reopened, recovery finishes only the session that was running. No sound is played for it retroactively.
- Restoring a backup leaves the timer idle.

## Tech Stack

React, TypeScript, Vite, Tailwind CSS, React Router, React Context with `useReducer`, Dexie.js (IndexedDB), and Lucide React. Deployed on Vercel.

## Getting Started

You need [Node.js](https://nodejs.org/) (current LTS) and npm.

```bash
git clone <repository-url>
cd <project-folder>
npm install
npm run dev
```

Open the local URL shown in the terminal.

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run preview` | Preview the production build |

No environment variables are required.

## Data and Privacy

All data is stored in IndexedDB in your browser. Backups are kept in a separate local database, so they **do not** protect against cleared browser data, a lost browser profile, or a lost device. There is no cloud sync.

## Limitations

- Sound depends on browser audio policies and may require a first click.
- A closed browser cannot play sounds or run the timer in real time.
- Changing the system clock may affect timer calculations.

## Documentation

- [Product Requirements](docs/PRD.md)
- [System Design](docs/SYSTEM_DESIGN.md)
- [Software Architecture](docs/SOFTWARE_ARCHITECTURE.md)
- [Database ERD](docs/DATABASE_ERD.md)
- [UI/UX Design](docs/UI_UX_DESIGN.md)