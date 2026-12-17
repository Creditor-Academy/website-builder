import { createRoot } from "react-dom/client";
import App from "./App";
import { httpsUpgradeUrl } from "./lib/httpsGuard";
import "./index.css";

// WS-001: never run the app (or sign in) over plain http on a public host.
const httpsTarget = httpsUpgradeUrl(window.location);

if (httpsTarget) {
  window.location.replace(httpsTarget);
} else {
  const root = document.getElementById("root");
  if (root) createRoot(root).render(<App />);
}
