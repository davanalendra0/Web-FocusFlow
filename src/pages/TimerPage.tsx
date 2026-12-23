import { unlockAudio } from "../lib/audio";
import { PRESET_NAMES } from "../data/presets";
import { configOf, formatTime, totalSteps, typeAt, minutesFor } from "../features/timer/timer.engine";
import * as timerActions from "../features/timer/timer.service";
import { useTimer } from "../features/timer/useTimer";

const fill = { Focus: "bg-focus", "Short Break": "bg-short-break", "Long Break": "bg-long-break" };
const ink = { Focus: "text-focus", "Short Break": "text-short-break", "Long Break": "text-long-break" };
const outline = { Focus: "border-focus", "Short Break": "border-short-break", "Long Break": "border-long-break" };
const secondary = "min-h-11 rounded-full border-2 border-bg px-5 font-bold focus-visible:outline-bg";

export default function TimerPage() {
  const timer = useTimer();
  if (!timer) return null;
  const { t, s, remaining } = timer;
  const config = configOf(t, s);
  const isFocus = t.sessionType === "Focus";
  const round = `${Math.floor(t.cycleIndex / 2) + 1} of ${config.sessionsBeforeLongBreak}`;
  const label = isFocus ? `Focus ${round}` : `${t.sessionType}, after focus ${round}`;

  const choose = (id: string) => {
    if (id === t.presetId) return;
    if (t.status !== "Idle" && !window.confirm("Changing preset restarts the timer. Continue?")) return;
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
            <button key={id} aria-pressed={selected} onClick={() => choose(id)}
              className={`min-h-11 rounded-xl border p-3 text-left ${
                selected ? "border-focus bg-focus text-bg" : "border-border bg-surface"}`}>
              <span className="block font-bold">{name}</span>
              <span className="text-xs">{d.focusDurationMinutes} / {d.shortBreakMinutes} / {d.longBreakMinutes} min</span>
            </button>
          );
        })}
      </div>

      <section className={`timer-block mx-auto mt-5 max-w-[520px] rounded-3xl p-6 text-center text-bg ${fill[t.sessionType]}`}>
        <p className="font-bold" aria-live="polite">{label}{t.status === "Paused" && ", paused"}</p>
        <p role="timer" className="font-display text-[92px] font-extrabold leading-tight tabular-nums sm:text-[120px]">
          {formatTime(remaining)}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            className={`min-h-11 rounded-full bg-bg px-8 font-bold focus-visible:outline-bg ${ink[t.sessionType]}`}
            onClick={() => {
              unlockAudio();
              void (t.status === "Running" ? timerActions.pause() : timerActions.start());
            }}>
            {t.status === "Running" ? "Pause" : t.status === "Paused" ? "Resume" : "Start"}
          </button>
          {isFocus && <button className={secondary} onClick={() => void timerActions.reset()}>Reset</button>}
          <button className={secondary} onClick={() => void timerActions.skip()}>Skip</button>
        </div>
      </section>

      <ol className="mx-auto mt-4 flex max-w-[520px] gap-1" aria-label="Cycle">
        {Array.from({ length: totalSteps(config) }, (_, i) => {
          const type = typeAt(i, config);
          const state = i < t.cycleIndex ? "finished" : i === t.cycleIndex ? "current" : "upcoming";
          return (
            <li key={i} aria-label={`${type}, ${state}`} aria-current={state === "current" ? "step" : undefined}
              className={`h-2 flex-1 rounded-full border ${
                state === "finished" ? "border-border bg-border"
                  : state === "current" ? `${outline[type]} ${fill[type]}` : outline[type]}`} />
          );
        })}
      </ol>
      <p className="mt-3 text-center text-[13px] text-muted">
        Next: {typeAt((t.cycleIndex + 1) % totalSteps(config), config).toLowerCase()},{" "}
        {minutesFor(typeAt((t.cycleIndex + 1) % totalSteps(config), config), config)} min
      </p>
    </>
  );
}