import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { applyThemeToDocument, loadStoredTheme } from "./services/theme.ts";

// Apply persisted theme synchronously before first render to prevent FOUC
applyThemeToDocument(loadStoredTheme());

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
