import type { ReactNode } from "react";
import { PRESET_NAMES } from "../../data/presets";
import type { AppSettings, SessionType, TimerState } from "../../data/schema";
import {
  configOf,
  formatTime,
  minutesFor,
  totalSteps,
  typeAt,
} from "../../features/timer/timer.engine";
import * as timerActions from "../../features/timer/timer.service";
import { unlockAudio } from "../../lib/audio";
import { useTabOwner } from "../../lib/tabLock";

const fill: Record<SessionType, string> = {
  Focus: "bg-focus",
  "Short Break": "bg-short-break",
  "Long Break": "bg-long-break",
};

const ink: Record<SessionType, string> = {
  Focus: "text-focus",
  "Short Break": "text-short-break",
  "Long Break": "text-long-break",
};

const outline: Record<SessionType, string> = {
  Focus: "border-focus",
  "Short Break": "border-short-break",
  "Long Break": "border-long-break",
};

const secondary =
  "min-h-11 rounded-full border-2 border-bg px-4 font-bold focus-visible:outline-bg";

interface TimerBlockProps {
  t: TimerState;
  s: AppSettings;
  remaining: number;
  compact?: boolean;
  children?: ReactNode;
}

export default function TimerBlock({
  t,
  s,
  remaining,
  compact,
  children,
}: TimerBlockProps) {
  const owner = useTabOwner();
  const config = configOf(t, s);
  const steps = totalSteps(config);
  const nextIndex = (t.cycleIndex + 1) % steps;
  const nextType = typeAt(nextIndex, config);
  const nextMinutes = minutesFor(nextType, config);

  const isFocus = t.sessionType === "Focus";
  const round = `${Math.floor(t.cycleIndex / 2) + 1} of ${config.sessionsBeforeLongBreak}`;
  const label = isFocus ? `Focus ${round}` : `${t.sessionType}, after focus ${round}`;
  const presetLabel = (PRESET_NAMES as Partial<Record<string, string>>)[t.presetId] ?? t.presetId;

  const handlePrimaryAction = () => {
    unlockAudio();
    void (t.status === "Running" ? timerActions.pause() : timerActions.start());
  };

  const primaryLabel =
    t.status === "Running"
      ? "Pause"
      : t.status === "Paused"
        ? "Resume"
        : "Start";

  return (
    <fieldset disabled={!owner} className="min-w-0 disabled:opacity-60">
      <section
        className={`timer-block mx-auto max-w-[520px] rounded-3xl p-6 text-center text-bg ${fill[t.sessionType]}`}
      >
        <p className="font-bold" aria-live="polite">
          {compact && `${presetLabel}, `}
          {label}
          {t.status === "Paused" && ", paused"}
        </p>
        {children}
        <p
          role="timer"
          className={`font-display text-[92px] leading-tight font-extrabold tabular-nums ${
            compact ? "sm:text-[96px]" : "sm:text-[120px]"
          }`}
        >
          {formatTime(remaining)}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <button
            type="button"
            className={`min-h-11 rounded-full bg-bg px-6 font-bold focus-visible:outline-bg ${ink[t.sessionType]}`}
            onClick={handlePrimaryAction}
          >
            {primaryLabel}
          </button>
          {isFocus && (
            <button
              type="button"
              className={secondary}
              onClick={() => void timerActions.reset()}
            >
              Reset
            </button>
          )}
          <button
            type="button"
            className={secondary}
            onClick={() => void timerActions.skip()}
          >
            Skip
          </button>
        </div>
      </section>

      <ol className="mx-auto mt-4 flex max-w-[520px] gap-1" aria-label="Cycle">
        {Array.from({ length: steps }, (_, i) => {
          const type = typeAt(i, config);
          const state =
            i < t.cycleIndex
              ? "finished"
              : i === t.cycleIndex
                ? "current"
                : "upcoming";
          return (
            <li
              key={i}
              aria-label={`${type}, ${state}`}
              aria-current={state === "current" ? "step" : undefined}
              className={`h-2 flex-1 rounded-full border ${
                state === "finished"
                  ? "border-border bg-border"
                  : state === "current"
                    ? `${outline[type]} ${fill[type]}`
                    : outline[type]
              }`}
            />
          );
        })}
      </ol>
      <p className="mt-3 text-center text-[13px] text-muted">
        Next: {nextType.toLowerCase()}, {nextMinutes} min
      </p>
    </fieldset>
  );
}