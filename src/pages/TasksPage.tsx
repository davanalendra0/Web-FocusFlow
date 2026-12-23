import { liveQuery } from "dexie";
import { useEffect, useState } from "react";
import TaskForm from "../components/tasks/TaskForm";
import { db } from "../data/db";
import type { Category, Task } from "../data/schema";
import {
  completeTask,
  deleteCategory,
  saveCategory,
} from "../features/tasks/task.service";

const rank = { High: 0, Medium: 1, Low: 2 };
const sorts: Record<string, (a: Task, b: Task) => number> = {
  created: (a, b) => b.createdAt - a.createdAt,
  due: (a, b) => (a.dueDate ?? Infinity) - (b.dueDate ?? Infinity) || 0,
  priority: (a, b) => rank[a.priority] - rank[b.priority],
};
const chip = (on: boolean) =>
  `min-h-11 rounded-full border px-4 ${
    on ? "border-focus bg-focus text-bg" : "border-border"
  }`;

export default function TasksPage() {
  const [data, setData] = useState<{ tasks: Task[]; categories: Category[] }>();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("created");
  const [editing, setEditing] = useState<Task | "new">();
  const [message, setMessage] = useState("");

  useEffect(() => {
    const sub = liveQuery(async () => ({
      tasks: await db.tasks.toArray(),
      categories: await db.categories.orderBy("createdAt").toArray(),
    })).subscribe(setData);
    return () => sub.unsubscribe();
  }, []);

  if (!data) return null;
  const { tasks, categories } = data;
  const selected = categories.find((c) => c.id === filter);
  const visible = tasks
    .filter((t) =>
      `${t.title} ${t.description ?? ""}`
        .toLowerCase()
        .includes(search.trim().toLowerCase())
    )
    .filter(
      (t) =>
        filter === "all" ||
        (filter === "progress"
          ? t.status === "In Progress"
          : filter === "high"
          ? t.priority === "High"
          : t.categoryId === filter)
    )
    .sort(sorts[sort]);
  const chips = [
    ["all", "All"],
    ["progress", "In progress"],
    ...categories.map((c) => [c.id, c.name]),
    ["high", "High priority"],
  ];
  const input = "min-h-11 rounded-xl border border-border bg-surface px-3";

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="font-display text-[22px] font-extrabold">Tasks</h1>
        <button
          className="min-h-11 rounded-full bg-focus px-5 font-bold text-bg"
          onClick={() => setEditing("new")}
        >
          New task
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <input
          aria-label="Search tasks"
          placeholder="Search tasks"
          className={`${input} flex-1`}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          aria-label="Sort by"
          className={input}
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="created">Created date</option>
          <option value="due">Due date</option>
          <option value="priority">Priority</option>
        </select>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {chips.map(([id, name]) => (
          <button
            key={id}
            aria-pressed={filter === id}
            className={chip(filter === id)}
            onClick={() => setFilter(id)}
          >
            {name}
          </button>
        ))}
        <button
          className="min-h-11 px-3 underline"
          onClick={() => {
            const name = window.prompt("New category name");
            if (name) void saveCategory(name);
          }}
        >
          Add category
        </button>
        {selected && (
          <>
            <button
              className="min-h-11 px-3 underline"
              onClick={() => {
                const name = window.prompt("Rename category", selected.name);
                if (name) void saveCategory(name, selected.id);
              }}
            >
              Rename
            </button>
            <button
              className="min-h-11 px-3 underline"
              onClick={() => {
                if (
                  !window.confirm(
                    `Delete "${selected.name}"? Its tasks become Uncategorized.`
                  )
                )
                  return;
                setFilter("all");
                void deleteCategory(selected.id);
              }}
            >
              Delete category
            </button>
          </>
        )}
      </div>

      <p role="status" className="mt-3 text-muted">
        {message}
      </p>

      <ul className="space-y-2.5">
        {visible.map((t) => (
          <li
            key={t.id}
            className="flex items-center gap-3 rounded-xl border border-border bg-surface p-2"
          >
            <button
              aria-label="Complete task"
              className="h-11 w-11 shrink-0 rounded-full border-2 border-muted"
              onClick={async () => {
                await completeTask(t.id);
                setMessage("Task completed. It has been removed from your list.");
                setTimeout(() => setMessage(""), 5000);
              }}
            />
            <button
              className="min-h-11 min-w-0 flex-1 text-left"
              onClick={() => setEditing(t)}
            >
              <span className="block truncate font-bold">{t.title}</span>
              <span className="block truncate text-[13px] text-muted">
                {categories.find((c) => c.id === t.categoryId)?.name ??
                  "Uncategorized"}
                {t.dueDate &&
                  `, due ${new Date(t.dueDate).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })}`}
                {`, ${t.status === "Todo" ? "todo" : "in progress"}`}
              </span>
            </button>
            <span className="pr-2 text-[13px]">{t.priority}</span>
          </li>
        ))}
      </ul>

      {!tasks.length && (
        <p className="text-muted">No tasks yet. Add your first task.</p>
      )}
      {!!tasks.length && !visible.length && (
        <p className="text-muted">
          No tasks match your search.{" "}
          <button
            className="min-h-11 underline"
            onClick={() => {
              setSearch("");
              setFilter("all");
            }}
          >
            Clear filters
          </button>
        </p>
      )}

      {editing && (
        <TaskForm
          task={editing === "new" ? undefined : editing}
          categories={categories}
          onClose={() => setEditing(undefined)}
        />
      )}
    </>
  );
}