import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Category, Task } from "../../data/schema";
import { deleteTask, saveTask, type TaskInput } from "../../features/tasks/task.service";

const field = "mt-1 min-h-11 w-full rounded-xl border border-border bg-bg px-3";

export default function TaskForm({
  task,
  categories,
  onClose,
}: {
  task?: Task;
  categories: Category[];
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [form, setForm] = useState<TaskInput>(
    task ?? {
      title: "",
      description: "",
      categoryId: null,
      priority: "Medium",
      status: "Todo",
      dueDate: null,
    }
  );
  const set = (change: Partial<TaskInput>) =>
    setForm((f) => ({ ...f, ...change }));

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.title.trim()) return;
    await saveTask(form, task?.id);
    onClose();
  };

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-label={task ? "Edit task" : "New task"}
      className="h-full max-h-none w-full max-w-none bg-surface p-5 text-text backdrop:bg-black/60 sm:h-auto sm:max-w-md sm:rounded-2xl"
    >
      <form onSubmit={submit} className="space-y-3">
        <label className="block">
          Title
          <input
            className={field}
            required
            autoFocus
            value={form.title}
            onChange={(e) => set({ title: e.target.value })}
          />
        </label>
        <label className="block">
          Description
          <textarea
            className={field}
            value={form.description ?? ""}
            onChange={(e) => set({ description: e.target.value })}
          />
        </label>
        <label className="block">
          Category
          <select
            className={field}
            value={form.categoryId ?? ""}
            onChange={(e) => set({ categoryId: e.target.value || null })}
          >
            <option value="">Uncategorized</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          Priority
          <select
            className={field}
            value={form.priority}
            onChange={(e) =>
              set({ priority: e.target.value as Task["priority"] })
            }
          >
            <option>Low</option>
            <option>Medium</option>
            <option>High</option>
          </select>
        </label>
        <label className="block">
          Status
          <select
            className={field}
            value={form.status}
            onChange={(e) => set({ status: e.target.value as Task["status"] })}
          >
            <option value="Todo">Todo</option>
            <option value="In Progress">In progress</option>
          </select>
        </label>
        <label className="block">
          Due date
          <input
            type="date"
            className={field}
            value={
              form.dueDate
                ? new Date(form.dueDate).toLocaleDateString("en-CA")
                : ""
            }
            onChange={(e) =>
              set({
                dueDate: e.target.value
                  ? new Date(`${e.target.value}T00:00`).getTime()
                  : null,
              })
            }
          />
        </label>
        <div className="flex flex-wrap gap-2 pt-2">
          <button className="min-h-11 rounded-full bg-focus px-5 font-bold text-bg">
            Save changes
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-full border border-border px-5"
          >
            Cancel
          </button>
          {task && (
            <button
              type="button"
              className="min-h-11 px-3 underline"
              onClick={async () => {
                if (!window.confirm("Delete this task? This cannot be undone."))
                  return;
                await deleteTask(task.id);
                onClose();
              }}
            >
              Delete task
            </button>
          )}
        </div>
      </form>
    </dialog>
  );
}