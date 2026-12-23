import { useEffect, useState } from "react";
import { Route, Routes } from "react-router-dom";
import DialogHost from "../components/feedback/DialogHost";
import AppLayout from "../components/layout/AppLayout";
import { startAutoBackup } from "../features/backup/backup.service";
import { useTimerRunner } from "../features/timer/useTimer";
import { useTabOwner } from "../lib/tabLock";
import DashboardPage from "../pages/DashboardPage";
import FocusPage from "../pages/FocusPage";
import NotFoundPage from "../pages/NotFoundPage";
import SettingsPage from "../pages/SettingsPage";
import TasksPage from "../pages/TasksPage";
import TimerPage from "../pages/TimerPage";

export default function App() {
  const notice = useTimerRunner();
  const owner = useTabOwner();
  const [backupError, setBackupError] = useState("");

  useEffect(() => {
    let timeout: number | undefined;
    const stop = startAutoBackup(() => {
      setBackupError(
        "Backup could not be saved. Your tasks and timer are not affected."
      );
      window.clearTimeout(timeout);
      timeout = window.setTimeout(() => setBackupError(""), 5000);
    });

    return () => {
      window.clearTimeout(timeout);
      stop();
    };
  }, []);

  const statusMessage = notice || backupError;

  return (
    <>
      <DialogHost />
      <div
        role="status"
        className="pointer-events-none fixed inset-x-0 bottom-20 z-10 flex justify-center px-5 sm:bottom-6"
      >
        {statusMessage && (
          <p className="rounded-xl border border-border bg-surface px-4 py-3">
            {statusMessage}
          </p>
        )}
      </div>
      {owner === false && (
        <p role="alert" className="bg-surface p-3 text-center">
          FocusFlow is running in another tab.
        </p>
      )}
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/focus" element={<FocusPage />} />
          <Route path="/timer" element={<TimerPage />} />
          <Route path="/tasks" element={<TasksPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </>
  );
}