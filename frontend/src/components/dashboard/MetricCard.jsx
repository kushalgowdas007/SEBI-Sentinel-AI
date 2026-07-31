import { ArrowDownRight, ArrowUpRight } from "lucide-react";

import { DashboardCard } from "@/components/dashboard/DashboardCard";

export function MetricCard({
  title,
  value,
  icon: Icon,
  accent = "text-sky-300",
  detail,
  trend,
  loading = false,
}) {
  return (
    <DashboardCard className="dashboard-enter min-h-[156px]">
      <div className="flex items-start justify-between gap-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/[0.08]">
          {Icon ? <Icon className={`h-5 w-5 ${accent}`} aria-hidden="true" /> : null}
        </div>
        {trend ? (
          <span
            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium ${
              trend.direction === "down"
                ? "bg-emerald-400/10 text-emerald-300"
                : "bg-sky-400/10 text-sky-200"
            }`}
          >
            {trend.direction === "down" ? (
              <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {trend.label}
          </span>
        ) : null}
      </div>

      <div className="mt-6">
        <p className="text-sm text-slate-400">{title}</p>
        {loading ? (
          <div className="mt-3 h-9 w-28 animate-pulse rounded-md bg-white/10" />
        ) : (
          <p className="mt-2 text-3xl font-semibold text-white">{value}</p>
        )}
        {detail ? <p className="mt-3 text-sm text-slate-400">{detail}</p> : null}
      </div>
    </DashboardCard>
  );
}
