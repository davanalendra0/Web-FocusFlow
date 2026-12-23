import { Route, Routes } from "react-router-dom";
import AppLayout from "../components/layout/AppLayout";
import DashboardPage from "../pages/DashboardPage";
import FocusPage from "../pages/FocusPage";
import NotFoundPage from "../pages/NotFoundPage";
import SettingsPage from "../pages/SettingsPage";
import TasksPage from "../pages/TasksPage";
import TimerPage from "../pages/TimerPage";
import { useTimerRunner } from "../features/timer/useTimer";

export default function App() {
  const notice = useTimerRunner();

  return (
    <>
      <div
        role="status"
        className="pointer-events-none fixed inset-x-0 bottom-20 z-10 flex justify-center px-5 sm:bottom-6"
      >
        {notice && (
          <p className="rounded-xl border border-border bg-surface px-4 py-3">
            {notice}
          </p>
        )}
      </div>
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