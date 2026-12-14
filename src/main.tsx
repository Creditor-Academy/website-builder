import { createRoot } from "react-dom/client";
import { GoogleOAuthProvider } from "@react-oauth/google";
import App from "./App";
import { httpsUpgradeUrl } from "./lib/httpsGuard";
import "./index.css";

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || "YOUR_GOOGLE_CLIENT_ID";

// WS-001: never run the app (or sign in) over plain http on a public host.
const httpsTarget = httpsUpgradeUrl(window.location);

if (httpsTarget) {
  window.location.replace(httpsTarget);
} else {
  createRoot(document.getElementById("root")).render(
    <GoogleOAuthProvider clientId={googleClientId}>
      <App />
    </GoogleOAuthProvider>
  );
}
