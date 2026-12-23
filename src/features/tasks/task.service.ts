import { db } from "../../data/db";
import type { Task } from "../../data/schema";

const DEFAULT_STATS_ID = "default";
const CURRENT_TIMER_ID = "current";

export type TaskInput = Pick<
  Task,
  "title" | "description" | "categoryId" | "priority" | "status" | "dueDate"
>;

export async function saveTask(input: TaskInput, id?: string): Promise<void> {
  const title = input.title.trim();
  if (!title) return;

  const now = Date.now();
  const payload: TaskInput & { updatedAt: number } = {
    ...input,
    title,
    updatedAt: now,
  };

  if (id) {
    await db.tasks.update(id, payload);
  } else {
    await db.tasks.add({
      ...payload,
      id: crypto.randomUUID(),
      createdAt: now,
    });
  }
}

/** Deleting and completing share this; only completing raises the counter. */
const remove = (id: string, completed: boolean): Promise<void> =>
  db.transaction(
    "rw",
    [
      db.tasks,
      db.completedTasks,
      db.categories,
      db.appStats,
      db.focusSessions,
      db.timerState,
    ],
    async () => {
      const task = await db.tasks.get(id);
      if (!task) return;

      const now = Date.now();

      if (completed) {
        const category = task.categoryId
          ? await db.categories.get(task.categoryId)
          : undefined;

        await db.completedTasks.add({
          ...task,
          categoryName: category?.name ?? null,
          completedAt: now,
        });

        await db.appStats
          .where("id")
          .equals(DEFAULT_STATS_ID)
          .modify((stats) => {
            stats.completedTaskCount += 1;
            stats.updatedAt = now;
          });
      }

      await db.tasks.delete(id);

      // Completed tasks live on in history, so their sessions stay linked to them.
      if (!completed) {
        await db.focusSessions.where("taskId").equals(id).modify({ taskId: null });
      }

      const timer = await db.timerState.get(CURRENT_TIMER_ID);
      if (timer?.linkedTaskId === id) {
        await db.timerState.update(CURRENT_TIMER_ID, { linkedTaskId: null });
      }
    }
  );

export const completeTask = (id: string): Promise<void> => remove(id, true);
export const deleteTask = (id: string): Promise<void> => remove(id, false);

/** Creates or renames a category. Returns a message when it cannot be saved. */
export async function saveCategory(
  name: string,
  id?: string
): Promise<string | void> {
  const clean = name.trim();
  if (!clean) return "Enter a category name.";

  const normalized = clean.toLowerCase();
  const duplicate = await db.categories
    .filter((category) => category.id !== id && category.name.toLowerCase() === normalized)
    .count();

  if (duplicate > 0) {
    return "A category with that name already exists.";
  }

  const now = Date.now();
  if (id) {
    await db.categories.update(id, { name: clean, updatedAt: now });
  } else {
    await db.categories.add({
      id: crypto.randomUUID(),
      name: clean,
      createdAt: now,
      updatedAt: now,
    });
  }
}

export const deleteCategory = (id: string): Promise<void> =>
  db.transaction("rw", db.categories, db.tasks, async () => {
    await db.tasks.where("categoryId").equals(id).modify({ categoryId: null });
    await db.categories.delete(id);
  });