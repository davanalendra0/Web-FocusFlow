import TimerBlock from "../components/timer/TimerBlock";
import { PRESET_NAMES } from "../data/presets";
import * as timerActions from "../features/timer/timer.service";
import { useTimer } from "../features/timer/useTimer";

export default function TimerPage() {
  const timer = useTimer();

  if (!timer) return null;

  const { t, s, remaining } = timer;

  const choose = (id: string) => {
    if (id === t.presetId) return;
    if (
      t.status !== "Idle" &&
      !window.confirm("Changing preset restarts the timer. Continue?")
    ) {
      return;
    }
    void timerActions.selectPreset(id);
  };

  return (
    <>
      <h1 className="font-display text-[22px] font-extrabold">Timer</h1>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Object.entries(PRESET_NAMES).map(([id, name]) => {
          const d = s.presetDurations[id];
          const selected = id === t.presetId;
          return (
            <button
              key={id}
              aria-pressed={selected}
              onClick={() => choose(id)}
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
      </div>

      <div className="mt-5">
        <TimerBlock t={t} s={s} remaining={remaining} />
      </div>
    </>
  );
}