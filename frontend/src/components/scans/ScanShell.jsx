import { Loader2 } from "lucide-react";

import { ScanResult } from "@/components/scans/ScanResult";

export function ScanShell({ children, result, loading, onDownload }) {
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <div className="dashboard-card dashboard-enter">{children}</div>
      <div className="min-h-[360px]">
        {loading ? (
          <div className="dashboard-card dashboard-enter flex min-h-[360px] flex-col items-center justify-center text-center">
            <Loader2 className="h-9 w-9 animate-spin text-sky-300" aria-hidden="true" />
            <p className="mt-4 text-sm font-medium text-slate-200">Analyzing threat signals</p>
            <p className="mt-1 text-sm text-slate-500">Generating explainable AI output</p>
          </div>
        ) : result ? (
          <ScanResult result={result} onDownload={onDownload} />
        ) : (
          <div className="dashboard-card dashboard-enter flex min-h-[360px] items-center justify-center text-center text-sm text-slate-500">
            Scan results and Explainable AI output will appear here.
          </div>
        )}
      </div>
    </div>
  );
}
