import { liveQuery } from "dexie";
import { useEffect, useState } from "react";
import { db } from "../../data/db";
import type { Category, Task } from "../../data/schema";

export function useTasks() {
  const [data, setData] = useState<{ tasks: Task[]; categories: Category[] }>();

  useEffect(() => {
    const sub = liveQuery(async () => ({
      tasks: await db.tasks.orderBy("createdAt").reverse().toArray(),
      categories: await db.categories.orderBy("createdAt").toArray(),
    })).subscribe(setData);
    return () => sub.unsubscribe();
  }, []);

  return data;
}