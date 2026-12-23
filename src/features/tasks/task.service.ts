import { db } from "../../data/db";
import type { Task } from "../../data/schema";

export type TaskInput = Pick<
  Task,
  "title" | "description" | "categoryId" | "priority" | "status" | "dueDate"
>;

export async function saveTask(input: TaskInput, id?: string) {
  const title = input.title.trim();
  if (!title) return;
  const now = Date.now();
  if (id) {
    await db.tasks.update(id, { ...input, title, updatedAt: now });
  } else {
    await db.tasks.add({
      ...input,
      title,
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
    });
  }
}

/** Deleting and completing share this; only completing raises the counter. */
const remove = (id: string, completed: boolean) =>
  db.transaction(
    "rw",
    db.tasks,
    db.appStats,
    db.focusSessions,
    db.timerState,
    async () => {
      if (!(await db.tasks.get(id))) return;
      if (completed) {
        await db.appStats
          .where("id")
          .equals("default")
          .modify((stats) => {
            stats.completedTaskCount += 1;
            stats.updatedAt = Date.now();
          });
      }
      await db.tasks.delete(id);
      await db.focusSessions.where("taskId").equals(id).modify({ taskId: null });
      const timer = await db.timerState.get("current");
      if (timer?.linkedTaskId === id) {
        await db.timerState.update("current", { linkedTaskId: null });
      }
    }
  );

export const completeTask = (id: string) => remove(id, true);
export const deleteTask = (id: string) => remove(id, false);

/** Creates a category, or renames it when an id is given. */
export async function saveCategory(name: string, id?: string) {
  const clean = name.trim();
  if (!clean) return;
  const duplicate = await db.categories
    .filter(
      (c) => c.id !== id && c.name.toLowerCase() === clean.toLowerCase()
    )
    .count();
  if (duplicate) {
    return window.alert("A category with that name already exists.");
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

export const deleteCategory = (id: string) =>
  db.transaction("rw", db.categories, db.tasks, async () => {
    await db.tasks.where("categoryId").equals(id).modify({ categoryId: null });
    await db.categories.delete(id);
  });