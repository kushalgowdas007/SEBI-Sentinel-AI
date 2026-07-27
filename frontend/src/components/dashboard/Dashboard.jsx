import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Shield,
  Sparkles,
} from "lucide-react";

import { useDashboardData } from "@/hooks/useDashboardData";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { RiskGauge } from "@/components/dashboard/RiskGauge";
import { ThreatTimeline } from "@/components/dashboard/ThreatTimeline";
import { RiskPieChart } from "@/components/dashboard/RiskPieChart";
import { RecentReports } from "@/components/dashboard/RecentReports";
import { LiveAlerts } from "@/components/dashboard/LiveAlerts";
import {
  calculateRiskScore,
  formatDateTime,
  formatNumber,
  formatPercent,
} from "@/components/dashboard/dashboardUtils";

export default function Dashboard() {
  const { dashboard, reports, loading, error, refreshedAt, refresh } = useDashboardData();
  const riskScore = calculateRiskScore(dashboard?.risk_distribution);
  const recentReports = dashboard?.recent_scans?.length ? dashboard.recent_scans : reports;

  return (
    <div className="min-h-screen bg-[#090d14] text-slate-100">
      <div className="dashboard-grid-bg min-h-screen">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-5 sm:px-6 lg:px-8">
          <header className="dashboard-enter flex flex-col gap-4 rounded-lg border border-white/10 bg-white/[0.055] p-4 backdrop-blur-xl md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-sky-300/30 bg-sky-400/10 shadow-glow">
                <Shield className="h-6 w-6 text-sky-200" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.2em] text-sky-300/80">
                  SEBI Sentinel AI
                </p>
                <h1 className="mt-1 text-2xl font-semibold text-white sm:text-3xl">
                  Security operations dashboard
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.06] px-3 py-2 text-sm text-slate-300">
                <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_16px_rgba(52,211,153,0.7)]" />
                Live monitoring
              </span>
              <button
                type="button"
                onClick={() => refresh()}
                className="inline-flex items-center gap-2 rounded-lg border border-sky-300/30 bg-sky-400/10 px-3 py-2 text-sm font-medium text-sky-100 transition hover:border-sky-200/60 hover:bg-sky-400/15 focus:outline-none focus:ring-2 focus:ring-sky-300/50"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Refresh
              </button>
            </div>
          </header>

          {error ? (
            <div className="dashboard-enter rounded-lg border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm text-red-100">
              {error}
            </div>
          ) : null}

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              title="Total Scans"
              value={formatNumber(dashboard?.total_scans)}
              icon={Activity}
              detail={`Updated ${refreshedAt ? formatDateTime(refreshedAt) : "after first sync"}`}
              loading={loading}
            />
            <MetricCard
              title="Threats Detected"
              value={formatNumber(dashboard?.threats_detected)}
              icon={AlertTriangle}
              accent="text-red-300"
              detail="High and critical detections"
              loading={loading}
            />
            <MetricCard
              title="Safe Files"
              value={formatNumber(dashboard?.safe_files)}
              icon={CheckCircle2}
              accent="text-emerald-300"
              detail="Low-risk scan outcomes"
              loading={loading}
            />
            <MetricCard
              title="AI Confidence"
              value={formatPercent(dashboard?.ai_confidence)}
              icon={Sparkles}
              accent="text-blue-300"
              detail="Average model confidence"
              loading={loading}
            />
          </section>

          <section className="grid gap-4 lg:grid-cols-3">
            <RiskGauge score={riskScore} loading={loading} />
            <ThreatTimeline points={dashboard?.threat_timeline || []} loading={loading} />
          </section>

          <section className="grid gap-4 lg:grid-cols-3">
            <RiskPieChart distribution={dashboard?.risk_distribution || {}} loading={loading} />
            <RecentReports reports={recentReports || []} loading={loading} />
          </section>

          <section className="grid gap-4 lg:grid-cols-3">
            <LiveAlerts
              reports={reports}
              recentScans={dashboard?.recent_scans || []}
              loading={loading}
            />
            <div className="dashboard-card dashboard-enter lg:col-span-2">
              <div className="grid gap-4 md:grid-cols-3">
                {(dashboard?.threat_categories || []).slice(0, 6).map((category) => (
                  <div
                    key={category.category}
                    className="rounded-lg border border-white/10 bg-white/[0.045] p-4"
                  >
                    <p className="line-clamp-2 min-h-[40px] text-sm font-medium text-slate-100">
                      {category.category}
                    </p>
                    <p className="mt-4 text-2xl font-semibold text-sky-200">{category.count}</p>
                  </div>
                ))}
                {!loading && !(dashboard?.threat_categories || []).length ? (
                  <div className="col-span-full flex h-40 items-center justify-center rounded-lg border border-dashed border-white/10 text-sm text-slate-400">
                    No threat categories available
                  </div>
                ) : null}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
