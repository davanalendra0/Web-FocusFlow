import { confirmDialog } from "../components/feedback/dialogs";
import Backups from "../components/settings/Backups";
import { PRESET_NAMES } from "../data/presets";
import type { SessionConfigSnapshot } from "../data/schema";
import { saveDuration, setToggle } from "../features/settings/settings.service";
import { selectPreset } from "../features/timer/timer.service";
import { useTimer } from "../features/timer/useTimer";
import { useTabOwner } from "../lib/tabLock";

const fields: Array<[keyof SessionConfigSnapshot, string, number]> = [
  ["focusDurationMinutes", "Focus (minutes)", 180],
  ["shortBreakMinutes", "Short break (minutes)", 60],
  ["longBreakMinutes", "Long break (minutes)", 90],
  ["sessionsBeforeLongBreak", "Sessions before long break", 12],
];

const toggles = [
  ["autoStartBreaks", "Start breaks automatically"],
  ["autoStartFocus", "Start focus sessions automatically"],
  ["soundEnabled", "Play sound when a session ends"],
] as const;

export default function SettingsPage() {
  const timer = useTimer();
  const owner = useTabOwner();

  if (!timer) return null;

  const { t, s } = timer;
  const durations = s.presetDurations[t.presetId];

  const choose = async (id: string) => {
    if (id === t.presetId) return;
    if (t.status !== "Idle") {
      const confirmed = await confirmDialog(
        "Change preset?",
        "Changing the preset restarts the timer.",
        "Change preset"
      );
      if (!confirmed) return;
    }
    void selectPreset(id);
  };

  return (
    <>
      <h1 className="font-display text-[22px] font-extrabold">Settings</h1>
      <div className="mt-4 grid items-start gap-5 sm:grid-cols-2">
        <section>
          <h2 className="font-bold">Timer</h2>
          <fieldset
            disabled={!owner}
            className="mt-2 flex min-w-0 flex-wrap gap-2 disabled:opacity-60"
          >
            {Object.entries(PRESET_NAMES).map(([id, name]) => (
              <button
                key={id}
                aria-pressed={id === t.presetId}
                onClick={() => void choose(id)}
                className={`min-h-11 rounded-full border px-4 ${
                  id === t.presetId
                    ? "border-focus bg-focus text-bg"
                    : "border-border"
                }`}
              >
                {name}
              </button>
            ))}
          </fieldset>
          {fields.map(([key, label, max]) => (
            <label
              key={`${t.presetId}-${key}-${durations[key]}`}
              className="mt-3 block"
            >
              {label}
              <input
                type="number"
                min={1}
                max={max}
                defaultValue={durations[key]}
                className="mt-1 min-h-11 w-full rounded-xl border border-border bg-surface px-3"
                onBlur={(e) => {
                  const value = Math.round(Number(e.target.value));
                  if (value >= 1 && value <= max) {
                    void saveDuration(t.presetId, key, value);
                  } else {
                    e.target.value = String(durations[key]);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.currentTarget.blur();
                }}
              />
            </label>
          ))}
          {t.status !== "Idle" && (
            <p className="mt-2 text-[13px] text-muted">
              Changes apply from the next session.
            </p>
          )}
        </section>

        <section>
          <h2 className="font-bold">Automation and sound</h2>
          {toggles.map(([key, label]) => (
            <div
              key={key}
              className="mt-2 flex items-center justify-between gap-3"
            >
              <span id={key}>{label}</span>
              <button
                role="switch"
                aria-checked={s[key]}
                aria-labelledby={key}
                onClick={() => void setToggle(key, !s[key])}
                className={`min-h-11 w-16 shrink-0 rounded-full border font-bold ${
                  s[key]
                    ? "border-focus bg-focus text-bg"
                    : "border-border"
                }`}
              >
                {s[key] ? "On" : "Off"}
              </button>
            </div>
          ))}
        </section>

        <Backups />
      </div>
    </>
  );
}