import type { Category, Task } from "../../data/schema";

export default function TaskRow({ task: t, categories, linked, onSelect, onComplete }:
  { task: Task; categories: Category[]; linked?: boolean; onSelect: () => void; onComplete: () => void }) {
  return (
          <li className={`flex items-center gap-3 rounded-xl border bg-surface p-2 ${linked ? "border-focus ring-1 ring-focus" : "border-border"}`}>
            <button aria-label="Complete task" className="h-11 w-11 shrink-0 rounded-full border-2 border-muted"
              onClick={onComplete} />
            <button className="min-h-11 min-w-0 flex-1 text-left" aria-pressed={linked} onClick={onSelect}>
              {linked && <span className="block text-xs text-focus">In focus now</span>}
              <span className="block truncate font-bold">{t.title}</span>
              <span className="block truncate text-[13px] text-muted">
                {categories.find((c) => c.id === t.categoryId)?.name ?? "Uncategorized"}
                {t.dueDate && `, due ${new Date(t.dueDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`}
                {`, ${t.status === "Todo" ? "todo" : "in progress"}`}
              </span>
            </button>
            <span className="pr-2 text-[13px]">{t.priority}</span>
          </li>
  );
}
