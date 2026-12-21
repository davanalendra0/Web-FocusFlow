# FocusFlow — UI/UX Design Document

**Version:** 1.1  
**Status:** Design baseline  
**Theme:** Dark only  
**Visual direction:** Calm layout, dark focus theme, bold color blocks  
**Application language:** English  

## 1. Purpose

This document defines the visual design, layout, page behavior, component rules, accessibility requirements,
and interface copy for FocusFlow.

It is the source of truth for UI/UX requirements. If another document contains conflicting interface details, this document takes precedence.

## 2. Design Goals

- **Calm and focused:** keep the interface quiet so the timer remains the center of attention.
- **Clean and minimal:** use few elements per screen and generous spacing.
- **Distinctive:** use large rounded color blocks and oversized timer numerals.
- **Readable at a glance:** make session type, remaining time, and cycle position immediately understandable.
- **Fast to use:** starting a session, adding a task, and completing a task should require one or two interactions.
- **Accessible:** include contrast, touch target, keyboard, and reduced-motion requirements from the start.

## 3. Visual Direction

Option D combines:
- Option A: clean structure, simple top navigation, generous empty space, and a restrained type system.
- Option B: dark theme with an amber accent.
- Option C: a large rounded timer color block and oversized numerals.

FocusFlow has no light mode. Do not add a theme setting to application settings.

## 4. Design Tokens

### 4.1 Color

| Token | Value | Use |
|---|---|---|
| `bg` | `#12161F` | Page background and dark text on colored blocks |
| `surface` | `#1B212D` | Cards, inputs, tab bar |
| `border` | `#262C3A` | Borders, dividers, finished cycle steps |
| `text` | `#EDEFF4` | Main text |
| `muted` | `#9AA3B5` | Secondary text, inactive navigation, upcoming steps |
| `focus` | `#F5B544` | Focus sessions, primary buttons, selected states |
| `short-break` | `#5EC8B0` | Short break sessions |
| `long-break` | `#8FA3FF` | Long break sessions |

Rules:
- Use dark `bg` text on focus, short-break, and long-break blocks.
- Never communicate priority by color alone. Always show High, Medium, or Low.
- Only one session color should dominate a screen at a time.
- All text/background pairs must meet WCAG AA contrast (4.5:1). Verify final combinations during implementation.

### 4.2 Typography

| Role | Typeface | Weight |
|---|---|---:|
| Logo, page titles, timer numerals | Bricolage Grotesque | 800 |
| Body, labels, buttons, inputs | DM Sans | 400, 500, 700 |

| Style | Size | Use |
|---|---:|---|
| Timer (desktop) | 100–130 px | Main timer on Timer page |
| Timer (Focus page) | 96 px | Timer block beside tasks |
| Timer (mobile) | 92 px | Mobile timer block |
| Page title | 22 px | Page heading |
| Section title | 16 px | Section headings |
| Body | 14–15 px | Main interface text |
| Small | 13 px | Descriptions and helper text |
| Micro | 12 px | Cycle labels and preset durations |

Timer numerals use tabular figures. Body text lines should stay under 80 characters where practical.

### 4.3 Shape and Spacing

| Element | Value |
|---|---:|
| Timer block radius | 24–28 px |
| Card radius | 12–14 px |
| Input radius | 10–12 px |
| Button and chip radius | Full / pill |
| Desktop page padding | 24 px vertical, 28 px horizontal |
| Mobile page padding | 20 px |
| Card gap | 10–12 px |
| Major section gap | 14–20 px |

Use borders and surface colors for elevation rather than shadows.

## 5. Navigation and Layout

### 5.1 Pages and Routes

| Route | Page | Purpose |
|---|---|---|
| `/` | Dashboard | Progress overview and upcoming tasks |
| `/focus` | Focus | Timer and tasks together |
| `/timer` | Timer | Standalone timer, presets, and cycle |
| `/tasks` | Tasks | Full task management |
| `/settings` | Settings | Timer, automation, sound, and backup |
| `*` | Not Found | Unknown routes |

The timer continues logically while the user navigates between pages.

### 5.2 Desktop and Tablet Navigation

The top bar contains:
- FocusFlow logo on the left.
- Five text links on the right: Dashboard, Focus, Timer, Tasks, Settings.

The active link uses the main text color and bold weight. Inactive links use the muted color.

### 5.3 Mobile Navigation

- The top bar shows only the logo.
- A bottom tab bar contains five equal tabs: Home, Focus, Timer, Tasks, Settings.
- The active tab uses main text color, bold weight, and a 2 px focus line on top.
- Each tab is at least 56 px high.

### 5.4 Breakpoints

| Name | Width | Layout |
|---|---|---|
| Mobile | Below 640 px | Single column and bottom tab bar |
| Tablet | 640–1023 px | Top bar; one or two columns depending on page |
| Desktop | 1024 px and above | Top bar; two-column layouts where specified |

Content has a maximum width of about 1100 px and is centered on large screens.

## 6. Session Types and Pomodoro Cycle

### 6.1 Presets

| Preset | Focus | Short break | Long break |
|---|---:|---:|---:|
| Classic | 25 min | 5 min | 15 min |
| Extended Focus | 50 min | 10 min | 30 min |
| Short Focus | 15 min | 3 min | 10 min |
| Deep Work | 90 min | 10 min | 20 min |

All values can be customized in Settings.

### 6.2 Cycle

The default is four focus sessions before a long break:

`Focus → Short break → Focus → Short break → Focus → Short break → Focus → Long break`

After the long break, a new cycle starts. If the user changes Sessions before long break, the cycle changes accordingly.

### 6.3 Session Colors

| Session | Block color |
|---|---|
| Focus | Focus amber |
| Short break | Short-break teal |
| Long break | Long-break blue-violet |

Always show the session type as text, for example: “Short break, after focus 2 of 4”.

### 6.4 Cycle Bar

The cycle appears as a row of steps on the Timer page or thin segments on the Focus page and mobile.

| State | Appearance |
|---|---|
| Finished | Filled with border; text muted |
| Current | Filled with current session color; bold dark text |
| Upcoming | Outline only, in the color of that session type |

The Focus and mobile screens also show the next step, for example “Next: short break, 5 min”.

## 7. Page Specifications

### 7.1 Dashboard (`/`)

Shows aggregate information:
- Four stat cards: Total focus time (amber block and largest), Focus sessions, Active tasks, Tasks completed.
- Upcoming tasks list showing up to the next few tasks by due date.
- Each upcoming task shows title, due text, status, and priority word.
- Values come from stored data and aggregate counters.
- Selecting an upcoming task opens it on the Tasks page.
- If a timer is active, show a compact timer strip at the top with session color, remaining time, and a link to Focus.

### 7.2 Focus (`/focus`)

The combined page for using the timer and tasks together.

**Timer panel** (about 330 px wide):
- Preset name and position, for example “Classic, focus 2 of 4”.
- Linked task name, if any.
- Remaining time.
- Start, Pause, or Resume control.
- Reset and Skip controls.
- Cycle segments and a Next line.

**Task panel:**
- Heading “Tasks”.
- Quick-add task field and Add button.
- Pressing Enter also adds the task.
- New tasks default to Todo, Medium priority, and no category.
- Each task row shows completion control, title, a description line (category, due date, status), and priority word.
- Selecting a task links it to the timer.
- Linked task has an amber outline and “In focus now” label.
- Completing a task removes it immediately.

On mobile, the timer block appears above the task panel.

### 7.3 Timer (`/timer`)

A standalone timer page for users who only want the timer.

- Show four preset cards in one row on desktop: Classic, Extended Focus, Short Focus, Deep Work.
- Each card shows focus / short / long durations.
- Selected preset uses focus fill. Unselected preset uses surface and border.
- Center a timer block about 520 px wide.
- Timer block uses current session color and includes session label, optional linked-task selector, remaining time, Start/Pause/Resume, Reset, and Skip.
- Show the cycle bar and a one-line cycle explanation.
- During breaks, hide the linked-task selector and Reset button.
- On mobile, preset cards use a 2×2 grid.
- Changing preset while a session is running requires confirmation because it restarts the timer.

### 7.4 Tasks (`/tasks`)

- Page title “Tasks” and New task button.
- Search field.
- Filter chips: All, In progress, one per category, and High priority.
- Chips support status, category, and priority filters.
- Selected chip uses focus fill.
- Sort control: created date, due date, priority.
- Task rows follow the Focus page task-row design.
- Selecting a row opens a task form to edit title, description, category, priority, status, and due date, or delete the task.
- Category management is available from the category filter area.
- Users can create, rename, and delete categories.
- Deleting a category requires confirmation; affected tasks become Uncategorized.

### 7.5 Settings (`/settings`)

Use two columns on desktop and one column on mobile.

**Timer**
- Preset chips: Classic, Extended Focus, Short Focus, Deep Work.
- Fields: Focus, Short break, Long break (minutes), Sessions before long break.

**Automation and sound**
- “Start next session automatically”.
- “Start breaks automatically”.
- “Play sound when a session ends”.

**Backups**
- Number of stored versions.
- Time of latest backup.
- Restore action.
- Restore opens a list of valid backups with dates and asks for confirmation before replacing current data.

Toggles always show On or Off in text. No theme setting is present.

## 8. Components

### 8.1 Timer Block

A large rounded block in the current session color. It contains session label, optional task, timer numerals, controls, and cycle segments where appropriate. All text inside uses the dark `bg` color.

### 8.2 Buttons

| Type | Appearance | Use |
|---|---|---|
| Primary on page | Focus fill, dark text | New task, Add |
| Primary in timer block | Dark fill, session-colored text | Start, Pause, Resume |
| Secondary in timer block | Transparent, dark 2 px outline | Reset, Skip |
| Secondary on page | 1 px outline, text color | Restore, Cancel |
| Destructive | Outline or text, with confirmation | Delete task, delete category |

Minimum button height is 44 px. Primary actions use verbs: Start, Pause, Resume, Add, Save changes, Delete task.

### 8.3 Task Row

- Height about 58 px.
- 44 px circular completion button on the left.
- Accessible name: “Complete task”.
- Priority word is always visible.
- Linked task uses an amber outline.

### 8.4 Task Form

Fields:
- Title (required).
- Description.
- Category.
- Priority: Low, Medium, High.
- Status: Todo, In progress.
- Due date.

Actions: Save changes, Cancel, Delete task.

On mobile, open as a full-screen sheet. On desktop, use a centered dialog.

### 8.5 Preset Card

A button showing preset name and durations. Selected state uses focus fill. Unselected state uses surface with a border.

### 8.6 Filter Chip and Toggle

Pill shape, minimum height 44 px including padding. Selected state uses focus fill and dark text; unselected state uses an outline.

### 8.7 Inputs

- Surface fill and border outline.
- 10–12 px radius.
- Minimum height 44 px.
- Visible label or accessible label.
- 2 px focus outline.

### 8.8 Dialogs and Toasts

Confirmation dialog:
- Title.
- One sentence explaining the consequence.
- Secondary Cancel action.
- Clear confirm action, such as “Delete category”.

Toast:
- Short message at the bottom.
- Closes after about five seconds.
- Announced to screen readers.

## 9. Task Completion Behavior

Completing a task permanently deletes it and increments the Tasks completed counter.

- The completion circle shows a short check animation, then the row is removed.
- Show: “Task completed. It has been removed from your list.”
- There is no Undo or reopen action.
- Dashboard Tasks completed counter increases by one.
- If the completed task is linked to the running timer, the timer continues and the linked-task label disappears.
- Manual task deletion always requires confirmation and does not change the completed counter.

## 10. Timer Behavior

| Action | Result |
|---|---|
| Start | Starts the current session; button changes to Pause |
| Pause | Freezes remaining time; button changes to Resume |
| Resume | Continues from remaining time |
| Reset | Returns current session to full duration and idle state |
| Skip | Ends current session early and moves to the next step; skipped focus session is not completed |

Additional behavior:
- When a session ends, the next step starts automatically or waits according to Settings.
- If it waits, show the next session and a Start button.
- Play sound if enabled and permitted.
- Always show a visual notification: one block flash and a toast.
- Example toast: “Focus session complete. Time for a short break.”
- Browser tab title shows remaining time and session type, for example “18:42 Focus”.
- On return after browser closure, show “Your timer was updated while you were away.”
- Do not play sound for sessions that ended while the browser was closed.

## 11. States and Feedback

| Situation | Design |
|---|---|
| No tasks | “No tasks yet. Add your first task.” with Add field focused |
| No focus sessions | Dashboard shows zero values and “Start a focus session” link |
| No search results | “No tasks match your search.” and Clear filters |
| Loading data | Full-page loading state; app is not interactive until database is ready |
| Database unavailable | Full-page error with cause and recovery guidance; never silently reset data |
| Backup failed | Non-blocking toast: “Backup could not be saved. Your tasks and timer are not affected.” |
| Backup restore | Confirm: “Restoring replaces your current data with the backup from [date]. This cannot be undone.” |
| Sound blocked | Visual notification only; Settings note explains sound requires a first click |
| Another tab owns timer | “FocusFlow is running in another tab.” Current tab is read-only for timer changes |
| Not Found | Short message and link to Dashboard |

Error text should explain what happened and what to do next. It should not apologize or blame the user.

## 12. Accessibility

- Text and interactive elements meet WCAG AA contrast.
- Touch targets are at least 44 px.
- Use semantic buttons, links, inputs, and selects.
- All controls are keyboard reachable in a logical order.
- Focus is always visible with a 2 px outline.
- Icon-only controls have accessible names.
- Priority, session type, toggle state, and filter selection are written in words, not color alone.
- Do not announce the timer every second.
- Announce session changes, completion, pause, and resume to screen readers.
- Respect reduced-motion preferences. With reduced motion, replace the check animation and block flash with immediate state changes.

## 13. Motion

Motion appears only in response to user action or session changes:
- Button press: immediate color change.
- Task completion: brief check, then row collapse (about 200 ms).
- Session change: block color transition (about 300 ms).
- Session end: one short block flash.
- No decorative or looping animation.

## 14. Microcopy

- Use sentence case and plain verbs.
- Use the same name for the same action everywhere.
- Use labels such as “Focus, session 2 of 4”, “Short break, after focus 2 of 4”, and “Long break, 4 focus sessions done”.
- Application language is English.

## 15. Reference Mockups

The mockup the final direction screens:
- Focus.
- Timer (focus, short break, long break).
- Dashboard.
- Tasks.
- Settings.
- Mobile Focus.

## 16. Open Design Decisions

The following items remain open and should not be treated as finalized product requirements:
- Exact tablet layouts for Dashboard, Tasks, and Settings.
- Final sound used at session end.
- Whether the browser tab title countdown can be disabled in Settings.

Lucide React is the selected icon library in the current technology baseline.