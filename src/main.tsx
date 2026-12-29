import { createRoot } from "react-dom/client";
import App from "./App";
import { loadHomePage } from "./lib/homePage";
import { httpsUpgradeUrl } from "./lib/httpsGuard";
import "./index.css";

// WS-001: never run the app (or sign in) over plain http on a public host.
const httpsTarget = httpsUpgradeUrl(window.location);

if (httpsTarget) {
  window.location.replace(httpsTarget);
} else {
  // GoogleOAuthProvider now wraps only the sign-in page (src/pages/Login.tsx), so Google's
  // sign-in script no longer loads on the home page and other public pages.
  const root = document.getElementById("root");
  const start = () => createRoot(root).render(<App />);
  // The home page is prerendered, so the visitor already sees it. Mounting before its code is
  // here would cover it with the full-screen loader, so wait for the code first.
  const homeIsShowing = window.location.pathname === "/" && Boolean(root?.childElementCount);
  if (homeIsShowing) void loadHomePage().then(start, start);
  else start();
}
