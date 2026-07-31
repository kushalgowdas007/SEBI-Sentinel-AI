import { ArrowLeft, SearchX } from "lucide-react";
import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-[calc(100vh-2.5rem)] items-center justify-center">
      <div className="dashboard-card dashboard-enter max-w-lg text-center">
        <SearchX className="mx-auto h-11 w-11 text-sky-300" aria-hidden="true" />
        <p className="mt-4 text-xs font-medium uppercase tracking-[0.2em] text-sky-300/80">404</p>
        <h1 className="mt-2 text-3xl font-semibold text-white">Page not found</h1>
        <p className="mt-3 text-sm leading-6 text-slate-400">
          The requested security workspace route does not exist.
        </p>
        <Link to="/dashboard" className="primary-button mt-6">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
