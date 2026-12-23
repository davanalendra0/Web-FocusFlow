import { useEffect, useRef, useState, type FormEvent } from "react";
import TaskRow from "../components/tasks/TaskRow";
import TimerBlock from "../components/timer/TimerBlock";
import { completeTask, saveTask } from "../features/tasks/task.service";
import { useTasks } from "../features/tasks/useTasks";
import { linkTask } from "../features/timer/timer.service";
import { useTimer } from "../features/timer/useTimer";

export default function FocusPage() {
  const timer = useTimer();
  const data = useTasks();
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const noticeTimeout = useRef<number | undefined>(undefined);

  useEffect(() => {
    return () => window.clearTimeout(noticeTimeout.current);
  }, []);

  if (!timer || !data) return null;

  const { tasks, categories } = data;
  const linkedId = timer.t.linkedTaskId;
  const linkedTaskTitle = tasks.find((t) => t.id === linkedId)?.title;

  const notify = (text: string) => {
    setMessage(text);
    window.clearTimeout(noticeTimeout.current);
    noticeTimeout.current = window.setTimeout(() => setMessage(""), 5000);
  };

  const add = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    await saveTask({
      title: trimmed,
      categoryId: null,
      priority: "Medium",
      status: "Todo",
      dueDate: null,
    });
    setTitle("");
  };

  return (
    <>
      <h1 className="font-display text-[22px] font-extrabold">Focus</h1>
      <div className="mt-4 grid items-start gap-5 lg:grid-cols-[330px_1fr]">
        <TimerBlock
          t={timer.t}
          s={timer.s}
          remaining={timer.remaining}
          compact
        >
          {linkedTaskTitle && (
            <p className="truncate text-[13px]">{linkedTaskTitle}</p>
          )}
        </TimerBlock>

        <section aria-labelledby="tasks-heading" className="min-w-0">
          <h2 id="tasks-heading" className="font-bold">
            Tasks
          </h2>
          <form onSubmit={add} className="mt-2 flex gap-2">
            <input
              aria-label="New task title"
              placeholder="Add a task"
              value={title}
              autoFocus={!tasks.length}
              onChange={(e) => setTitle(e.target.value)}
              className="min-h-11 min-w-0 flex-1 rounded-xl border border-border bg-surface px-3"
            />
            <button className="min-h-11 rounded-full bg-focus px-5 font-bold text-bg">
              Add
            </button>
          </form>
          <p role="status" className="my-2 text-muted">
            {message}
          </p>
          <ul className="space-y-2.5">
            {tasks.map((t) => (
              <TaskRow
                key={t.id}
                task={t}
                categories={categories}
                linked={t.id === linkedId}
                onSelect={() => void linkTask(t.id === linkedId ? null : t.id)}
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
        </section>
      </div>
    </>
  );
}