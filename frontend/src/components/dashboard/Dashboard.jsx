import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Rocket,
  Sparkles,
} from "lucide-react";
import { useEffect, useState } from "react";

import { seedDemoData } from "@/api/sentinelApi";
import { useDashboardData } from "@/hooks/useDashboardData";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { RiskGauge } from "@/components/dashboard/RiskGauge";
import { ThreatTimeline } from "@/components/dashboard/ThreatTimeline";
import { RiskPieChart } from "@/components/dashboard/RiskPieChart";
import { RecentReports } from "@/components/dashboard/RecentReports";
import { LiveAlerts } from "@/components/dashboard/LiveAlerts";
import { PageHeader } from "@/components/ui/PageHeader";
import { useToast } from "@/components/ui/ToastProvider";
import { getDemoModeLabel, isDemoMode } from "@/demo/demoStore";
import {
  calculateRiskScore,
  formatDateTime,
  formatNumber,
  formatPercent,
} from "@/components/dashboard/dashboardUtils";

export default function Dashboard() {
  const { dashboard, reports, loading, error, refreshedAt, refresh } = useDashboardData();
  const [demoLabel, setDemoLabel] = useState(getDemoModeLabel());
  const { notify } = useToast();
  const riskScore = calculateRiskScore(dashboard?.risk_distribution);
  const recentReports = dashboard?.recent_scans?.length ? dashboard.recent_scans : reports;

  useEffect(() => {
    const syncDemoLabel = () => setDemoLabel(getDemoModeLabel());
    window.addEventListener("sentinel-demo-change", syncDemoLabel);
    return () => window.removeEventListener("sentinel-demo-change", syncDemoLabel);
  }, []);

  const loadSamples = () => {
    const { reports: seededReports } = seedDemoData();
    setDemoLabel(getDemoModeLabel());
    refresh({ silent: true });
    notify({
      title: "Demo data loaded",
      message: `${seededReports.length} realistic sample reports are ready.`,
      type: "success",
    });
  };

  return (
    <>
      <PageHeader
        eyebrow="SEBI Sentinel AI"
        title="Security operations dashboard"
        description="Enterprise fraud monitoring for URL, email, and image intelligence with live risk telemetry."
        action={
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.06] px-3 py-2 text-sm text-slate-300">
              <span
                className={`h-2 w-2 rounded-full ${
                  isDemoMode()
                    ? "bg-sky-300 shadow-[0_0_16px_rgba(125,211,252,0.7)]"
                    : "bg-emerald-400 shadow-[0_0_16px_rgba(52,211,153,0.7)]"
                }`}
              />
              {demoLabel}
            </span>
            <button type="button" onClick={loadSamples} className="primary-button">
              <Rocket className="h-4 w-4" aria-hidden="true" />
              Load demo data
            </button>
            <button type="button" onClick={() => refresh()} className="secondary-button">
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Refresh
            </button>
          </div>
        }
      />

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
          title="Threats Blocked"
          value={formatNumber(dashboard?.threats_detected)}
          icon={AlertTriangle}
          accent="text-red-300"
          detail="High and critical detections"
          loading={loading}
        />
        <MetricCard
          title="Safe Scans"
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
    </>
  );
}
