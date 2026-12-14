import { Navigate } from "react-router-dom";

/** The guides library is the published writing. /blog redirects there. */
export default function Blog() {
  return <Navigate to="/guides/" replace />;
}
