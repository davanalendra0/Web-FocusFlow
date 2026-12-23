import { liveQuery } from "dexie";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { db } from "../data/db";
import type { SessionType } from "../data/schema";
import { useTasks } from "../features/tasks/useTasks";
import { formatTime } from "../features/timer/timer.engine";
import { useTimer } from "../features/timer/useTimer";

const fill: Record<SessionType, string> = {
  Focus: "bg-focus",
  "Short Break": "bg-short-break",
  "Long Break": "bg-long-break",
};

const card = "rounded-xl border border-border bg-surface p-4";
const number = "block font-display text-3xl font-extrabold";

export default function DashboardPage() {
  const timer = useTimer();
  const data = useTasks();
  const [stats, setStats] = useState<{
    time: number;
    sessions: number;
    completed: number;
  }>();

  useEffect(() => {
    const sub = liveQuery(async () => {
      const done = await db.focusSessions
        .where("completionStatus")
        .equals("Completed")
        .filter((x) => x.type === "Focus")
        .toArray();
      const appStats = await db.appStats.get("default");
      return {
        time: done.reduce((sum, x) => sum + x.actualDurationMs, 0),
        sessions: done.length,
        completed: appStats?.completedTaskCount ?? 0,
      };
    }).subscribe(setStats);
    return () => sub.unsubscribe();
  }, []);

  if (!timer || !data || !stats) return null;

  const minutes = Math.floor(stats.time / 60_000);
  const upcoming = data.tasks
    .filter((t): t is typeof t & { dueDate: number } => t.dueDate !== null)
    .sort((a, b) => a.dueDate - b.dueDate)
    .slice(0, 5);

  return (
    <>
      <h1 className="font-display text-[22px] font-extrabold">Dashboard</h1>
      {timer.t.status !== "Idle" && (
        <Link
          to="/focus"
          className={`mt-3 flex min-h-11 items-center justify-between rounded-xl px-4 font-bold text-bg ${fill[timer.t.sessionType]}`}
        >
          <span>
            {timer.t.sessionType}
            {timer.t.status === "Paused" && ", paused"},{" "}
            {formatTime(timer.remaining)}
          </span>
          <span className="underline">Open Focus</span>
        </Link>
      )}

      <div className="mt-4 grid grid-cols-3 gap-3">
        <p className="col-span-3 rounded-3xl bg-focus p-6 text-bg">
          Total focus time
          <span className="block font-display text-6xl font-extrabold">
            {Math.floor(minutes / 60)}h {minutes % 60}m
          </span>
        </p>
        <p className={card}>
          <span className={number}>{stats.sessions}</span>Focus sessions
        </p>
        <p className={card}>
          <span className={number}>{data.tasks.length}</span>Active tasks
        </p>
        <p className={card}>
          <span className={number}>{stats.completed}</span>Tasks completed
        </p>
      </div>
      {!stats.sessions && (
        <Link
          to="/focus"
          className="mt-2 inline-flex min-h-11 items-center text-focus underline"
        >
          Start a focus session
        </Link>
      )}

      <h2 className="mt-5 font-bold">Upcoming tasks</h2>
      {!upcoming.length && (
        <p className="mt-2 text-muted">No tasks with a due date.</p>
      )}
      <ul className="mt-2 space-y-2.5">
        {upcoming.map((t) => (
          <li key={t.id}>
            <Link
              to="/tasks"
              state={{ open: t.id }}
              className={`flex items-center justify-between gap-3 ${card}`}
            >
              <span className="min-w-0">
                <span className="block truncate font-bold">{t.title}</span>
                <span className="text-[13px] text-muted">
                  Due{" "}
                  {new Date(t.dueDate).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })}
                  , {t.status === "Todo" ? "todo" : "in progress"}
                </span>
              </span>
              <span className="text-[13px]">{t.priority}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}