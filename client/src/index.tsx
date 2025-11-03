import { createRoot } from "react-dom/client";
import { App } from "./routes/app.tsx";
import "./styles/index.ts";

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Root element not found");
}

console.log("Mounting React app...");
try {
  createRoot(rootElement).render(<App />);
  console.log("React app mounted successfully");
} catch (error) {
  console.error("Failed to mount React app:", error);
  rootElement.innerHTML = `<div style="padding: 20px; color: red;">Error: ${error instanceof Error ? error.message : String(error)}</div>`;
}
