import { startTheme } from "@tolerl1/tideline";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";

// The same key as the boot script's data-storage-key in index.html.
startTheme({ storageKey: "tideline-example.theme" });

const root = document.getElementById("root");
if (root !== null) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
