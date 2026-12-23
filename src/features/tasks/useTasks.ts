import { liveQuery } from "dexie";
import { useEffect, useState } from "react";
import { db } from "../../data/db";
import type { Category, Task } from "../../data/schema";

export interface TasksState {
  tasks: Task[];
  categories: Category[];
}

export function useTasks(): TasksState | undefined {
  const [data, setData] = useState<TasksState>();
  const [error, setError] = useState<unknown>();

  useEffect(() => {
    const sub = liveQuery<TasksState>(async () => {
      const [tasks, categories] = await Promise.all([
        db.tasks.orderBy("createdAt").reverse().toArray(),
        db.categories.orderBy("createdAt").toArray(),
      ]);
      return { tasks, categories };
    }).subscribe({
      next: (nextData) => {
        setData(nextData);
        setError(undefined);
      },
      error: (err: unknown) => {
        console.error(err);
        setError(err);
      },
    });

    return () => sub.unsubscribe();
  }, []);

  if (error) {
    return undefined;
  }

  return data;
}