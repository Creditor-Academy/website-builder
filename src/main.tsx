import { createRoot } from "react-dom/client";
import App from "./App";
import { httpsUpgradeUrl } from "./lib/httpsGuard";
import "./index.css";

// WS-001: never run the app (or sign in) over plain http on a public host.
const httpsTarget = httpsUpgradeUrl(window.location);

if (httpsTarget) {
  window.location.replace(httpsTarget);
} else {
  // GoogleOAuthProvider now wraps only the sign-in page (src/pages/Login.tsx), so Google's
  // sign-in script no longer loads on the home page and other public pages.
  createRoot(document.getElementById("root")).render(<App />);
}
