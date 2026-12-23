import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Category, Task } from "../../data/schema";
import {
  deleteTask,
  saveTask,
  type TaskInput,
} from "../../features/tasks/task.service";
import { confirmDialog } from "../feedback/dialogs";

const field = "mt-1 min-h-11 w-full rounded-xl border border-border bg-bg px-3";

interface TaskFormProps {
  task?: Task;
  categories: Category[];
  onClose: () => void;
}

const toInitialForm = (task?: Task): TaskInput =>
  task
    ? {
        title: task.title,
        description: task.description ?? "",
        categoryId: task.categoryId,
        priority: task.priority,
        status: task.status,
        dueDate: task.dueDate,
      }
    : {
        title: "",
        description: "",
        categoryId: null,
        priority: "Medium",
        status: "Todo",
        dueDate: null,
      };

const formatDateInput = (timestamp: number | null): string =>
  timestamp ? new Date(timestamp).toLocaleDateString("en-CA") : "";

const parseDateInput = (value: string): number | null =>
  value ? new Date(`${value}T00:00`).getTime() : null;

export default function TaskForm({ task, categories, onClose }: TaskFormProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [form, setForm] = useState<TaskInput>(() => toInitialForm(task));
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const set = (change: Partial<TaskInput>) =>
    setForm((prev) => ({ ...prev, ...change }));

  useEffect(() => {
    setForm(toInitialForm(task));
    setError("");
  }, [task]);

  useEffect(() => {
    if (!dialog.current?.open) {
      dialog.current?.showModal();
    }
  }, []);

  const busy = saving || deleting;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;

    const trimmedTitle = form.title.trim();
    if (!trimmedTitle) {
      setError("Title is required.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      await saveTask({ ...form, title: trimmedTitle }, task?.id);
      onClose();
    } catch {
      setError("Could not save task. Please try again.");
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!task || busy) return;

    const confirmed = await confirmDialog(
      "Delete this task?",
      "This cannot be undone.",
      "Delete"
    );
    if (!confirmed) return;

    setDeleting(true);
    setError("");
    try {
      await deleteTask(task.id);
      onClose();
    } catch {
      setError("Could not delete task. Please try again.");
      setDeleting(false);
    }
  };

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-label={task ? "Edit task" : "New task"}
      className="h-full max-h-none w-full max-w-none bg-surface p-5 text-text backdrop:bg-black/60 sm:h-auto sm:max-w-md sm:rounded-2xl"
    >
      <form onSubmit={(e) => void submit(e)} className="space-y-3">
        <label className="block">
          Title
          <input
            className={field}
            required
            autoFocus
            disabled={busy}
            value={form.title}
            onChange={(e) => set({ title: e.target.value })}
          />
        </label>
        <label className="block">
          Description
          <textarea
            className={field}
            disabled={busy}
            value={form.description ?? ""}
            onChange={(e) => set({ description: e.target.value })}
          />
        </label>
        <label className="block">
          Category
          <select
            className={field}
            disabled={busy}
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
            disabled={busy}
            value={form.priority}
            onChange={(e) =>
              set({ priority: e.target.value as Task["priority"] })
            }
          >
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
          </select>
        </label>
        <label className="block">
          Status
          <select
            className={field}
            disabled={busy}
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
            disabled={busy}
            value={formatDateInput(form.dueDate)}
            onChange={(e) => set({ dueDate: parseDateInput(e.target.value) })}
          />
        </label>

        {error && (
          <p role="alert" className="text-sm text-focus">
            {error}
          </p>
        )}

        <div className="flex flex-wrap gap-2 pt-2">
          <button
            type="submit"
            disabled={busy}
            className="min-h-11 rounded-full bg-focus px-5 font-bold text-bg disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save changes"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="min-h-11 rounded-full border border-border px-5 disabled:opacity-50"
          >
            Cancel
          </button>
          {task && (
            <button
              type="button"
              disabled={busy}
              className="min-h-11 px-3 underline disabled:opacity-50"
              onClick={() => void handleDelete()}
            >
              {deleting ? "Deleting..." : "Delete task"}
            </button>
          )}
        </div>
      </form>
    </dialog>
  );
}