import { useLocation } from "react-router-dom";
import { useEffect } from "react";

const NotFound = () => {
  const location = useLocation();
  useEffect(() => { console.error("404 Error:", location.pathname); }, [location.pathname]);
  return (
    <main id="main-content" tabIndex={-1} className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-900">
      <div className="text-center">
        <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-600">404</p>
        <h1 className="mb-4 text-4xl font-bold">Page not found</h1>
        <p className="mb-4 text-xl text-slate-600">This address is not a page on Athena Web Studio.</p>
        <a href="/" className="text-blue-700 underline hover:text-blue-800">Return to Home</a>
      </div>
    </main>
  );
};

export default NotFound;
