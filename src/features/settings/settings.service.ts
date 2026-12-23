import { db } from "../../data/db";
import type { AppSettings, SessionConfigSnapshot } from "../../data/schema";
import { isOwner } from "../../lib/tabLock";
import { idle, totalSteps } from "../timer/timer.engine";

type ToggleKey = "autoStartBreaks" | "autoStartFocus" | "soundEnabled";

export const setToggle = (key: ToggleKey, value: boolean) => {
  const change: Partial<AppSettings> = {
    [key]: value,
    updatedAt: Date.now(),
  };
  return db.appSettings.update("default", change);
};

export const saveDuration = (
  presetId: string,
  key: keyof SessionConfigSnapshot,
  value: number
) =>
  db.transaction("rw", db.appSettings, db.timerState, async () => {
    const settings = await db.appSettings.get("default");
    if (!settings) return;

    const config: SessionConfigSnapshot = {
      ...settings.presetDurations[presetId],
      [key]: value,
    };

    await db.appSettings.update("default", {
      presetDurations: { ...settings.presetDurations, [presetId]: config },
      updatedAt: Date.now(),
    });

    // An idle timer follows the new values; a running or paused one keeps its own.
    const timer = await db.timerState.get("current");
    if (isOwner() && timer?.status === "Idle" && timer.presetId === presetId) {
      const step = timer.cycleIndex < totalSteps(config) ? timer.cycleIndex : 0;
      await db.timerState.put(idle(timer, step, config));
    }
  });