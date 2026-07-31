import { Component } from "react";
import { AlertTriangle } from "lucide-react";

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#090d14] px-4 text-slate-100">
          <div className="dashboard-card max-w-lg text-center">
            <AlertTriangle className="mx-auto h-10 w-10 text-red-300" aria-hidden="true" />
            <h1 className="mt-4 text-2xl font-semibold text-white">Something went wrong</h1>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              The console failed to render this view. Refresh the page or return to the dashboard.
            </p>
            <a
              href="/dashboard"
              className="mt-5 inline-flex rounded-lg border border-sky-300/30 bg-sky-400/10 px-4 py-2 text-sm font-medium text-sky-100"
            >
              Back to dashboard
            </a>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
