import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { CardHeader, DashboardCard } from "@/components/dashboard/DashboardCard";
import { normalizeTimeline } from "@/components/dashboard/dashboardUtils";

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) {
    return null;
  }

  return (
    <div className="rounded-lg border border-white/10 bg-[#111827]/95 px-3 py-2 text-xs shadow-2xl">
      <p className="font-medium text-slate-100">{label}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className="mt-1" style={{ color: entry.color }}>
          {entry.name}: {entry.value}
        </p>
      ))}
    </div>
  );
}

export function ThreatTimeline({ points = [], loading = false }) {
  const data = normalizeTimeline(points);

  return (
    <DashboardCard className="dashboard-enter min-h-[360px] lg:col-span-2">
      <CardHeader title="Threat Timeline" eyebrow="Last 7 days" />

      <div className="h-[280px]">
        {loading ? (
          <div className="h-full w-full animate-pulse rounded-lg bg-white/10" />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ left: -18, right: 8, top: 8, bottom: 0 }}>
              <defs>
                <linearGradient id="scanFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="threatFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.38} />
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(148,163,184,0.14)" vertical={false} />
              <XAxis
                dataKey="date"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#94a3b8", fontSize: 12 }}
              />
              <YAxis
                axisLine={false}
                allowDecimals={false}
                tickLine={false}
                tick={{ fill: "#94a3b8", fontSize: 12 }}
              />
              <Tooltip content={<ChartTooltip />} />
              <Area
                type="monotone"
                dataKey="scans"
                name="Scans"
                stroke="#38bdf8"
                fill="url(#scanFill)"
                strokeWidth={2.5}
              />
              <Area
                type="monotone"
                dataKey="threats"
                name="Threats"
                stroke="#ef4444"
                fill="url(#threatFill)"
                strokeWidth={2.5}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </DashboardCard>
  );
}
