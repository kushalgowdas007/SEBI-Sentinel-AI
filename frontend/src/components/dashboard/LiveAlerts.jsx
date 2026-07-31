import { BellRing, ShieldCheck } from "lucide-react";

import { CardHeader, DashboardCard } from "@/components/dashboard/DashboardCard";
import { formatDateTime, getAlerts, riskColors } from "@/components/dashboard/dashboardUtils";

export function LiveAlerts({ reports = [], recentScans = [], loading = false }) {
  const alerts = getAlerts(reports, recentScans);

  return (
    <DashboardCard className="dashboard-enter min-h-[420px]">
      <CardHeader
        title="Live Alerts"
        eyebrow="High priority"
        action={<BellRing className="h-5 w-5 text-sky-300" aria-hidden="true" />}
      />

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-20 animate-pulse rounded-lg bg-white/10" />
          ))}
        </div>
      ) : alerts.length ? (
        <div className="space-y-3">
          {alerts.map((alert) => {
            const color = riskColors[alert.threat_level] || "#38bdf8";
            return (
              <article
                key={alert.report_id}
                className="relative overflow-hidden rounded-lg border border-white/10 bg-white/[0.04] p-4"
              >
                <span
                  className="absolute left-0 top-0 h-full w-1"
                  style={{ backgroundColor: color }}
                />
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-slate-100">{alert.threat_level}</p>
                  <span className="rounded-md bg-white/[0.08] px-2 py-1 text-xs text-slate-300">
                    Risk {alert.risk_score}
                  </span>
                </div>
                <p className="mt-2 line-clamp-2 text-sm text-slate-300">{alert.threat_type}</p>
                <p className="mt-3 text-xs text-slate-500">
                  {formatDateTime(alert.created_at || alert.scan_time)}
                </p>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="flex h-64 flex-col items-center justify-center rounded-lg border border-dashed border-white/10 text-center">
          <ShieldCheck className="h-8 w-8 text-emerald-300" aria-hidden="true" />
          <p className="mt-3 text-sm font-medium text-slate-200">No active high-priority alerts</p>
          <p className="mt-1 text-xs text-slate-500">Critical and high-risk scans will appear here.</p>
        </div>
      )}
    </DashboardCard>
  );
}
