import { ExternalLink } from "lucide-react";

import { CardHeader, DashboardCard } from "@/components/dashboard/DashboardCard";
import {
  formatDateTime,
  scanTypeLabels,
  riskColors,
} from "@/components/dashboard/dashboardUtils";

export function RecentReports({ reports = [], loading = false }) {
  return (
    <DashboardCard className="dashboard-enter min-h-[420px] lg:col-span-2">
      <CardHeader
        title="Recent Reports"
        eyebrow="Incidents"
        action={<ExternalLink className="h-4 w-4 text-slate-400" aria-hidden="true" />}
      />

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="h-16 animate-pulse rounded-lg bg-white/10" />
          ))}
        </div>
      ) : reports.length ? (
        <div className="overflow-hidden rounded-lg border border-white/10">
          <div className="grid grid-cols-[90px_1fr_96px_96px] gap-3 border-b border-white/10 bg-white/5 px-4 py-3 text-xs font-medium uppercase tracking-[0.14em] text-slate-400 max-md:hidden">
            <span>Type</span>
            <span>Threat</span>
            <span>Risk</span>
            <span>Time</span>
          </div>
          <div className="divide-y divide-white/10">
            {reports.slice(0, 8).map((report) => (
              <article
                key={report.report_id}
                className="grid gap-3 px-4 py-3 transition-colors hover:bg-white/[0.04] md:grid-cols-[90px_1fr_96px_96px]"
              >
                <span className="text-sm font-medium text-sky-200">
                  {scanTypeLabels[report.scan_type] || report.scan_type}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-100">{report.threat_type}</p>
                  <p className="mt-1 truncate text-xs text-slate-400">{report.input_summary || report.input}</p>
                </div>
                <span
                  className="inline-flex w-fit items-center rounded-md px-2 py-1 text-xs font-semibold"
                  style={{
                    backgroundColor: `${riskColors[report.threat_level] || "#38bdf8"}20`,
                    color: riskColors[report.threat_level] || "#38bdf8",
                  }}
                >
                  {report.risk_score}
                </span>
                <span className="text-xs text-slate-400">{formatDateTime(report.created_at || report.scan_time)}</span>
              </article>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-white/10 text-sm text-slate-400">
          No reports have been generated
        </div>
      )}
    </DashboardCard>
  );
}
