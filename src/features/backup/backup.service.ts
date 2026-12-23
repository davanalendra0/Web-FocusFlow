import Dexie, { liveQuery, type Table } from "dexie";
import { db } from "../../data/db";
import type {
  AppSettings,
  AppStats,
  Category,
  FocusSession,
  Task,
  TimerState,
} from "../../data/schema";
import { isOwner } from "../../lib/tabLock";
import { idle } from "../timer/timer.engine";

interface BackupData {
  tasks: Task[];
  categories: Category[];
  focusSessions: FocusSession[];
  appSettings: AppSettings[];
  appStats: AppStats[];
  timerState: TimerState[];
}

export interface Snapshot {
  id: string;
  createdAt: number;
  schemaVersion: number;
  data: BackupData;
}

const backupDb = new Dexie("FocusFlowBackupDB") as Dexie & {
  snapshots: Table<Snapshot, string>;
};
backupDb.version(1).stores({ snapshots: "id, createdAt" });

const tables = () => [
  db.tasks,
  db.categories,
  db.focusSessions,
  db.appSettings,
  db.appStats,
  db.timerState,
];

const readData = (): Promise<BackupData> =>
  db.transaction("r", tables(), async () => ({
    tasks: await db.tasks.toArray(),
    categories: await db.categories.toArray(),
    focusSessions: await db.focusSessions.toArray(),
    appSettings: await db.appSettings.toArray(),
    appStats: await db.appStats.toArray(),
    timerState: await db.timerState.toArray(),
  }));

export function isValid(snapshot: Snapshot): boolean {
  const { schemaVersion, data } = snapshot;
  if (schemaVersion !== 1 || !data) return false;

  const lists: Array<Array<{ id?: unknown }>> = [
    data.tasks,
    data.categories,
    data.focusSessions,
    data.appSettings,
    data.appStats,
    data.timerState,
  ];

  return (
    lists.every(
      (list) =>
        Array.isArray(list) && list.every((row) => typeof row?.id === "string")
    ) &&
    data.tasks.every(
      (t) =>
        Boolean(t.title?.trim()) &&
        ["Low", "Medium", "High"].includes(t.priority)
    ) &&
    Boolean(data.appSettings[0]?.presetDurations) &&
    Boolean(data.appStats[0]) &&
    Boolean(data.timerState[0])
  );
}

export const listBackups = async (): Promise<Snapshot[]> =>
  (await backupDb.snapshots.orderBy("createdAt").reverse().toArray()).filter(
    isValid
  );

const content = (d: BackupData) => JSON.stringify({ ...d, timerState: [] });

async function createBackup() {
  const data = await readData();
  const [latest] = await listBackups();
  if (latest && content(latest.data) === content(data)) return;

  const snapshot: Snapshot = {
    id: crypto.randomUUID(),
    createdAt: Date.now(),
    schemaVersion: 1,
    data,
  };
  if (!isValid(snapshot)) throw new Error("Invalid snapshot");

  await backupDb.snapshots.add(snapshot);
  const old = await backupDb.snapshots
    .orderBy("createdAt")
    .reverse()
    .offset(5)
    .primaryKeys();
  await backupDb.snapshots.bulkDelete(old);
}

/** Backs up a few seconds after data changes. Timer ticks and pauses do not trigger it. */
export function startAutoBackup(onError: () => void) {
  let timeout: number | undefined;
  const sub = liveQuery(async () =>
    content({ ...(await readData()), timerState: [] })
  ).subscribe(() => {
    window.clearTimeout(timeout);
    timeout = window.setTimeout(() => {
      if (isOwner()) void createBackup().catch(onError);
    }, 3000);
  });

  return () => {
    window.clearTimeout(timeout);
    sub.unsubscribe();
  };
}

export async function restoreBackup(snapshot: Snapshot) {
  if (!isValid(snapshot)) throw new Error("Invalid backup");

  const { data } = snapshot;
  const settings = data.appSettings[0];
  const timer = data.timerState[0];
  // The restored timer is always Idle, so an old deadline is never counted.
  const stopped = idle(
    timer,
    timer.cycleIndex,
    settings.presetDurations[timer.presetId]
  );

  await db.transaction("rw", tables(), async () => {
    await Promise.all(tables().map((table) => table.clear()));
    await db.tasks.bulkAdd(data.tasks);
    await db.categories.bulkAdd(data.categories);
    await db.focusSessions.bulkAdd(data.focusSessions);
    await db.appSettings.add(settings);
    await db.appStats.add(data.appStats[0]);
    await db.timerState.add(stopped);
  });
}