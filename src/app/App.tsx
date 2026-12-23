import { Route, Routes } from "react-router-dom";
import AppLayout from "../components/layout/AppLayout";
import PlaceholderPage from "../pages/PlaceholderPage";
import NotFoundPage from "../pages/NotFoundPage";
import FocusPage from "../pages/FocusPage";
import TimerPage from "../pages/TimerPage";
import TasksPage from "../pages/TasksPage";
import { useTimerRunner } from "../features/timer/useTimer";

const pages = [
  { path: "/", title: "Dashboard" },
  { path: "/focus", title: "Focus" },
  { path: "/timer", title: "Timer" },
  { path: "/tasks", title: "Tasks" },
  { path: "/settings", title: "Settings" },
];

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
          {pages.map(({ path, title }) => (
            <Route
              key={path}
              path={path}
              element={
                path === "/focus" ? (
                  <FocusPage />
                ) : path === "/timer" ? (
                  <TimerPage />
                ) : path === "/tasks" ? (
                  <TasksPage />
                ) : (
                  <PlaceholderPage title={title} />
                )
              }
            />
          ))}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </>
  );
}