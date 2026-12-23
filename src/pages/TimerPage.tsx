import { confirmDialog } from "../components/feedback/dialogs";
import TimerBlock from "../components/timer/TimerBlock";
import { PRESET_NAMES } from "../data/presets";
import * as timerActions from "../features/timer/timer.service";
import { useTimer } from "../features/timer/useTimer";
import { useTabOwner } from "../lib/tabLock";

export default function TimerPage() {
  const timer = useTimer();
  const owner = useTabOwner();

  if (!timer) return null;

  const { t, s, remaining } = timer;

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
    void timerActions.selectPreset(id);
  };

  return (
    <>
      <h1 className="font-display text-[22px] font-extrabold">Timer</h1>

      <fieldset
        disabled={!owner}
        className="mt-4 grid min-w-0 grid-cols-2 gap-3 disabled:opacity-60 sm:grid-cols-4"
      >
        {Object.entries(PRESET_NAMES).map(([id, name]) => {
          const d = s.presetDurations[id];
          const selected = id === t.presetId;
          return (
            <button
              key={id}
              aria-pressed={selected}
              onClick={() => void choose(id)}
              className={`min-h-11 rounded-xl border p-3 text-left ${
                selected
                  ? "border-focus bg-focus text-bg"
                  : "border-border bg-surface"
              }`}
            >
              <span className="block font-bold">{name}</span>
              <span className="text-xs">
                {d.focusDurationMinutes} / {d.shortBreakMinutes} /{" "}
                {d.longBreakMinutes} min
              </span>
            </button>
          );
        })}
      </fieldset>

      <div className="mt-5">
        <TimerBlock t={t} s={s} remaining={remaining} />
      </div>
    </>
  );
}