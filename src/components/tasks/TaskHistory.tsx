import { liveQuery } from "dexie";
import { useEffect, useState } from "react";
import { db } from "../../data/db";
import type { CompletedTask } from "../../data/schema";

const formatCompletedAt = (timestamp: number): string =>
  new Date(timestamp).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });

export default function TaskHistory() {
  const [items, setItems] = useState<CompletedTask[]>();
  const [error, setError] = useState(false);

  useEffect(() => {
    const sub = liveQuery(() =>
      db.completedTasks.orderBy("completedAt").reverse().toArray()
    ).subscribe({
      next: (nextItems) => {
        setItems(nextItems);
        setError(false);
      },
      error: () => {
        setError(true);
      },
    });
    return () => sub.unsubscribe();
  }, []);

  if (error) {
    return (
      <p role="alert" className="mt-4 text-focus">
        Completed tasks could not be loaded.
      </p>
    );
  }

  if (!items) return null;

  if (!items.length) {
    return <p className="mt-4 text-muted">No completed tasks yet.</p>;
  }

  return (
    <ul className="mt-4 space-y-2.5">
      {items.map((task) => (
        <li
          key={task.id}
          className="rounded-xl border border-border bg-surface px-4 py-3"
        >
          <p className="break-words font-bold">{task.title}</p>
          {task.description && (
            <p className="break-words text-[13px]">{task.description}</p>
          )}
          <p className="text-[13px] text-muted">
            {task.categoryName ?? "Uncategorized"}, {task.priority} priority,
            completed {formatCompletedAt(task.completedAt)}
          </p>
        </li>
      ))}
    </ul>
  );
}