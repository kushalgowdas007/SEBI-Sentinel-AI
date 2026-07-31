import { BarChart3, Layers, ShieldAlert, TrendingUp } from "lucide-react";

import { LiveAlerts } from "@/components/dashboard/LiveAlerts";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { RiskPieChart } from "@/components/dashboard/RiskPieChart";
import { ThreatTimeline } from "@/components/dashboard/ThreatTimeline";
import { formatNumber, formatPercent } from "@/components/dashboard/dashboardUtils";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { useDashboardData } from "@/hooks/useDashboardData";

export default function AnalyticsPage() {
  const { dashboard, reports, loading } = useDashboardData({ refreshMs: 45000 });
  const categoryCount = dashboard?.threat_categories?.reduce((sum, item) => sum + item.count, 0) || 0;

  return (
    <>
      <PageHeader
        eyebrow="Security analytics"
        title="Analytics"
        description="Track scan volume, severity distribution, live alerts, and threat category concentration."
      />

      {loading ? (
        <PageSkeleton />
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard title="Total Scans" value={formatNumber(dashboard?.total_scans)} icon={BarChart3} />
            <MetricCard
              title="Threat Categories"
              value={formatNumber(categoryCount)}
              icon={Layers}
              accent="text-blue-300"
            />
            <MetricCard
              title="Threats Blocked"
              value={formatNumber(dashboard?.threats_detected)}
              icon={ShieldAlert}
              accent="text-red-300"
            />
            <MetricCard
              title="AI Confidence"
              value={formatPercent(dashboard?.ai_confidence)}
              icon={TrendingUp}
              accent="text-emerald-300"
            />
          </section>

          <section className="grid gap-4 lg:grid-cols-3">
            <ThreatTimeline points={dashboard?.threat_timeline || []} />
            <RiskPieChart distribution={dashboard?.risk_distribution || {}} />
          </section>

          <section className="grid gap-4 lg:grid-cols-3">
            <LiveAlerts reports={reports} recentScans={dashboard?.recent_scans || []} />
            <div className="dashboard-card dashboard-enter lg:col-span-2">
              <h2 className="text-sm font-semibold text-slate-100">Threat Categories</h2>
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {(dashboard?.threat_categories || []).map((category) => (
                  <div key={category.category} className="rounded-lg border border-white/10 bg-white/[0.04] p-4">
                    <div className="flex items-center justify-between gap-4">
                      <p className="text-sm font-medium text-slate-200">{category.category}</p>
                      <span className="text-sm font-semibold text-sky-200">{category.count}</span>
                    </div>
                    <div className="mt-3 h-2 rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-sky-300"
                        style={{
                          width: `${Math.min(100, Math.round((category.count / Math.max(1, categoryCount)) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
                {!(dashboard?.threat_categories || []).length ? (
                  <div className="col-span-full flex h-44 items-center justify-center rounded-lg border border-dashed border-white/10 text-sm text-slate-500">
                    No category analytics available
                  </div>
                ) : null}
              </div>
            </div>
          </section>
        </>
      )}
    </>
  );
}
