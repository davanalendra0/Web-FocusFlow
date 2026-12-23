import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { confirmDialog, promptDialog } from "../components/feedback/dialogs";
import TaskForm from "../components/tasks/TaskForm";
import TaskHistory from "../components/tasks/TaskHistory";
import TaskRow from "../components/tasks/TaskRow";
import type { Task } from "../data/schema";
import {
  completeTask,
  deleteCategory,
  saveCategory,
} from "../features/tasks/task.service";
import { useTasks } from "../features/tasks/useTasks";

const rank: Record<Task["priority"], number> = {
  High: 0,
  Medium: 1,
  Low: 2,
};

const sorts: Record<string, (a: Task, b: Task) => number> = {
  created: (a, b) => b.createdAt - a.createdAt,
  due: (a, b) => (a.dueDate ?? Infinity) - (b.dueDate ?? Infinity) || 0,
  priority: (a, b) => rank[a.priority] - rank[b.priority],
};

const chip = (on: boolean) =>
  `min-h-11 rounded-full border px-4 ${
    on ? "border-focus bg-focus text-bg" : "border-border"
  }`;

const input = "min-h-11 rounded-xl border border-border bg-surface px-3";

type LocationState = { open?: string } | null;

export default function TasksPage() {
  const data = useTasks();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("created");
  const [editing, setEditing] = useState<Task | "new">();
  const [message, setMessage] = useState("");
  const [view, setView] = useState<"active" | "history">("active");

  const location = useLocation();
  const navigate = useNavigate();
  const openId = (location.state as LocationState)?.open;

  // Opens the task that was picked on the Dashboard.
  useEffect(() => {
    const task = data?.tasks.find((t) => t.id === openId);
    if (!task) return;
    setEditing(task);
    navigate(".", { replace: true, state: null });
  }, [data, openId, navigate]);

  if (!data) return null;

  const { tasks, categories } = data;
  const selected = categories.find((c) => c.id === filter);
  const query = search.trim().toLowerCase();

  const visible = tasks
    .filter((t) =>
      `${t.title} ${t.description ?? ""}`.toLowerCase().includes(query)
    )
    .filter((t) =>
      filter === "all"
        ? true
        : filter === "progress"
          ? t.status === "In Progress"
          : filter === "high"
            ? t.priority === "High"
            : t.categoryId === filter
    )
    .sort(sorts[sort]);

  const chips: Array<[string, string]> = [
    ["all", "All"],
    ["progress", "In progress"],
    ...categories.map((c): [string, string] => [c.id, c.name]),
    ["high", "High priority"],
  ];

  const notify = (text: string) => {
    setMessage(text);
    window.setTimeout(() => setMessage(""), 5000);
  };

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

      <div className="mt-4 flex gap-2">
        <button
          aria-pressed={view === "active"}
          className={chip(view === "active")}
          onClick={() => setView("active")}
        >
          Active
        </button>
        <button
          aria-pressed={view === "history"}
          className={chip(view === "history")}
          onClick={() => setView("history")}
        >
          History
        </button>
      </div>

      {view === "history" ? (
        <TaskHistory />
      ) : (
        <>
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
              onClick={() =>
                void promptDialog("New category", "Category name", "", (name) =>
                  saveCategory(name)
                )
              }
            >
              Add category
            </button>
            {selected && (
              <>
                <button
                  className="min-h-11 px-3 underline"
                  onClick={() =>
                    void promptDialog(
                      "Rename category",
                      "Category name",
                      selected.name,
                      (name) => saveCategory(name, selected.id)
                    )
                  }
                >
                  Rename
                </button>
                <button
                  className="min-h-11 px-3 underline"
                  onClick={async () => {
                    const ok = await confirmDialog(
                      `Delete "${selected.name}"?`,
                      "Its tasks become Uncategorized.",
                      "Delete"
                    );
                    if (!ok) return;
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
              <TaskRow
                key={t.id}
                task={t}
                categories={categories}
                onSelect={() => setEditing(t)}
                onComplete={async () => {
                  await completeTask(t.id);
                  notify("Task completed. It was moved to History.");
                }}
              />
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
        </>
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