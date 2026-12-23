import { liveQuery } from "dexie";
import { useEffect, useState } from "react";
import { db } from "../../data/db";
import type { CompletedTask } from "../../data/schema";

export default function TaskHistory() {
  const [items, setItems] = useState<CompletedTask[]>();

  useEffect(() => {
    const sub = liveQuery(() => db.completedTasks.orderBy("completedAt").reverse().toArray()).subscribe(setItems);
    return () => sub.unsubscribe();
  }, []);

  if (!items) return null;
  if (!items.length) return <p className="mt-4 text-muted">No completed tasks yet.</p>;

  return (
    <ul className="mt-4 space-y-2.5">
      {items.map((t) => (
        <li key={t.id} className="rounded-xl border border-border bg-surface px-4 py-3">
          <p className="break-words font-bold">{t.title}</p>
          {t.description && <p className="break-words text-[13px]">{t.description}</p>}
          <p className="text-[13px] text-muted">
            {t.categoryName ?? "Uncategorized"}, {t.priority} priority, completed{" "}
            {new Date(t.completedAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}
          </p>
        </li>
      ))}
    </ul>
  );
}