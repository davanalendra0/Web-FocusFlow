import Dexie, { liveQuery, type Table } from "dexie";
import { db } from "../../data/db";
import type {
  AppSettings,
  AppStats,
  Category,
  CompletedTask,
  FocusSession,
  Task,
  TimerState,
} from "../../data/schema";
import { isOwner } from "../../lib/tabLock";
import { idle } from "../timer/timer.engine";

const BACKUP_DB_NAME = "FocusFlowBackupDB";
const BACKUP_SCHEMA_VERSION = 1;
const MAX_BACKUPS_KEPT = 5;
const AUTO_BACKUP_DEBOUNCE_MS = 3_000;
const VALID_PRIORITIES = new Set<Task["priority"]>(["Low", "Medium", "High"]);

export interface BackupData {
  tasks: Task[];
  categories: Category[];
  focusSessions: FocusSession[];
  appSettings: AppSettings[];
  appStats: AppStats[];
  timerState: TimerState[];
  completedTasks?: CompletedTask[]; // absent in backups made before History existed
}

export interface Snapshot {
  id: string;
  createdAt: number;
  schemaVersion: number;
  data: BackupData;
}

class BackupDatabase extends Dexie {
  snapshots!: Table<Snapshot, string>;

  constructor() {
    super(BACKUP_DB_NAME);
    this.version(BACKUP_SCHEMA_VERSION).stores({
      snapshots: "id, createdAt",
    });
  }
}

const backupDb = new BackupDatabase();

const allTables = () => [
  db.tasks,
  db.categories,
  db.focusSessions,
  db.appSettings,
  db.appStats,
  db.timerState,
  db.completedTasks,
];

const hasStringId = (record: unknown): record is { id: string } =>
  typeof record === "object" &&
  record !== null &&
  typeof (record as { id?: unknown }).id === "string";

const readData = (): Promise<BackupData> =>
  db.transaction("r", allTables(), async () => ({
    tasks: await db.tasks.toArray(),
    categories: await db.categories.toArray(),
    focusSessions: await db.focusSessions.toArray(),
    appSettings: await db.appSettings.toArray(),
    appStats: await db.appStats.toArray(),
    timerState: await db.timerState.toArray(),
    completedTasks: await db.completedTasks.toArray(),
  }));

export function isValid(snapshot: Snapshot | undefined): snapshot is Snapshot {
  if (!snapshot || snapshot.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    return false;
  }

  const { data } = snapshot;
  if (!data) return false;

  const lists: unknown[][] = [
    data.tasks,
    data.categories,
    data.focusSessions,
    data.appSettings,
    data.appStats,
    data.timerState,
    data.completedTasks ?? [],
  ];

  const hasValidShape = lists.every(
    (list) => Array.isArray(list) && list.every(hasStringId)
  );
  if (!hasValidShape) return false;

  const hasValidTasks = data.tasks.every(
    (task) =>
      typeof task.title === "string" &&
      task.title.trim().length > 0 &&
      VALID_PRIORITIES.has(task.priority)
  );

  return (
    hasValidTasks &&
    Boolean(data.appSettings[0]?.presetDurations) &&
    Boolean(data.appStats[0]) &&
    Boolean(data.timerState[0])
  );
}

export const listBackups = async (): Promise<Snapshot[]> => {
  const rows = await backupDb.snapshots
    .orderBy("createdAt")
    .reverse()
    .toArray();
  return rows.filter(isValid);
};

const contentSignature = (data: BackupData): string =>
  JSON.stringify({ ...data, timerState: [] });

async function createBackup(): Promise<void> {
  const data = await readData();
  const [latest] = await listBackups();
  if (latest && contentSignature(latest.data) === contentSignature(data)) {
    return;
  }

  const snapshot: Snapshot = {
    id: crypto.randomUUID(),
    createdAt: Date.now(),
    schemaVersion: BACKUP_SCHEMA_VERSION,
    data,
  };

  if (!isValid(snapshot)) {
    throw new Error("Invalid snapshot");
  }

  await backupDb.snapshots.add(snapshot);
  const expiredKeys = await backupDb.snapshots
    .orderBy("createdAt")
    .reverse()
    .offset(MAX_BACKUPS_KEPT)
    .primaryKeys();

  if (expiredKeys.length > 0) {
    await backupDb.snapshots.bulkDelete(expiredKeys);
  }
}

/** Backs up a few seconds after data changes. Timer ticks and pauses do not trigger it. */
export function startAutoBackup(onError: () => void): () => void {
  let timeout: number | undefined;
  let lastSignature: string | undefined;

  const sub = liveQuery(async () => contentSignature(await readData())).subscribe({
    next: (signature) => {
      if (signature === lastSignature) return;
      lastSignature = signature;

      window.clearTimeout(timeout);
      timeout = window.setTimeout(() => {
        if (isOwner()) {
          void createBackup().catch(onError);
        }
      }, AUTO_BACKUP_DEBOUNCE_MS);
    },
    error: onError,
  });

  return () => {
    window.clearTimeout(timeout);
    sub.unsubscribe();
  };
}

export async function restoreBackup(snapshot: Snapshot): Promise<void> {
  if (!isValid(snapshot)) {
    throw new Error("Invalid backup");
  }

  const { data } = snapshot;
  const settings = data.appSettings[0];
  const timer = data.timerState[0];
  const presetConfig = settings.presetDurations[timer.presetId];

  // The restored timer is always Idle, so an old deadline is never counted.
  const stopped = idle(timer, timer.cycleIndex, presetConfig);

  await db.transaction("rw", allTables(), async () => {
    await Promise.all(allTables().map((table) => table.clear()));
    await db.tasks.bulkAdd(data.tasks);
    await db.categories.bulkAdd(data.categories);
    await db.focusSessions.bulkAdd(data.focusSessions);
    await db.appSettings.add(settings);
    await db.appStats.add(data.appStats[0]);
    await db.timerState.add(stopped);
    await db.completedTasks.bulkAdd(data.completedTasks ?? []);
  });
}