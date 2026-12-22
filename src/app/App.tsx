import { Route, Routes } from "react-router-dom";
import AppLayout from "../components/layout/AppLayout";
import PlaceholderPage from "../pages/PlaceholderPage";
import NotFoundPage from "../pages/NotFoundPage";

const pages = [
  { path: "/", title: "Dashboard" },
  { path: "/focus", title: "Focus" },
  { path: "/timer", title: "Timer" },
  { path: "/tasks", title: "Tasks" },
  { path: "/settings", title: "Settings" },
];

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        {pages.map(({ path, title }) => (
          <Route
            key={path}
            path={path}
            element={<PlaceholderPage title={title} />}
          />
        ))}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}