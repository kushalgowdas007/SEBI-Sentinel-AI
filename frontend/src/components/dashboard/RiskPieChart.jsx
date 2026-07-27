import { Pie, PieChart, ResponsiveContainer, Tooltip, Cell } from "recharts";

import { CardHeader, DashboardCard } from "@/components/dashboard/DashboardCard";
import { normalizeRiskDistribution } from "@/components/dashboard/dashboardUtils";

function PieTooltip({ active, payload }) {
  if (!active || !payload?.length) {
    return null;
  }

  const item = payload[0].payload;
  return (
    <div className="rounded-lg border border-white/10 bg-[#111827]/95 px-3 py-2 text-xs shadow-2xl">
      <p className="font-medium text-slate-100">{item.name}</p>
      <p className="mt-1 text-slate-300">{item.value} scans</p>
    </div>
  );
}

export function RiskPieChart({ distribution = {}, loading = false }) {
  const data = normalizeRiskDistribution(distribution);
  const total = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <DashboardCard className="dashboard-enter min-h-[360px]">
      <CardHeader title="Pie Chart" eyebrow="Risk mix" />

      {loading ? (
        <div className="h-[280px] animate-pulse rounded-lg bg-white/10" />
      ) : total ? (
        <div className="grid h-[280px] grid-cols-1 items-center gap-2 sm:grid-cols-[1fr_140px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius="56%"
                outerRadius="82%"
                paddingAngle={3}
                stroke="rgba(15,23,42,0.7)"
                strokeWidth={2}
              >
                {data.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={<PieTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-3">
            {data.map((entry) => (
              <div key={entry.name} className="flex items-center justify-between gap-3 text-sm">
                <span className="flex items-center gap-2 text-slate-300">
                  <span
                    className="h-2.5 w-2.5 rounded-sm"
                    style={{ backgroundColor: entry.color }}
                  />
                  {entry.name}
                </span>
                <span className="font-medium text-slate-100">{entry.value}</span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex h-[280px] items-center justify-center rounded-lg border border-dashed border-white/10 text-sm text-slate-400">
          No risk distribution available
        </div>
      )}
    </DashboardCard>
  );
}
