import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./app/App";
import DatabaseGate from "./app/DatabaseGate";
import "./styles/index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <DatabaseGate>
        <App />
      </DatabaseGate>
    </BrowserRouter>
  </StrictMode>,
);