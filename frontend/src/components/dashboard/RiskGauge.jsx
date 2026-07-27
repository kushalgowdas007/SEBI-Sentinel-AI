import { ShieldAlert } from "lucide-react";

import { CardHeader, DashboardCard } from "@/components/dashboard/DashboardCard";
import { getRiskLabel, riskColors } from "@/components/dashboard/dashboardUtils";

export function RiskGauge({ score = 0, loading = false }) {
  const normalized = Math.max(0, Math.min(100, score));
  const label = getRiskLabel(normalized);
  const color = riskColors[label];
  const rotation = -90 + normalized * 1.8;

  return (
    <DashboardCard className="dashboard-enter min-h-[300px]">
      <CardHeader
        title="Risk Gauge"
        eyebrow="Exposure"
        action={<ShieldAlert className="h-5 w-5 text-sky-300" aria-hidden="true" />}
      />

      <div className="flex h-[220px] items-center justify-center">
        {loading ? (
          <div className="h-40 w-40 animate-pulse rounded-full bg-white/10" />
        ) : (
          <div className="relative h-48 w-64">
            <svg viewBox="0 0 220 140" className="h-full w-full overflow-visible">
              <path
                d="M 25 115 A 85 85 0 0 1 195 115"
                fill="none"
                stroke="rgba(255,255,255,0.12)"
                strokeLinecap="round"
                strokeWidth="18"
              />
              <path
                d="M 25 115 A 85 85 0 0 1 195 115"
                fill="none"
                pathLength="100"
                stroke={color}
                strokeDasharray={`${normalized} 100`}
                strokeLinecap="round"
                strokeWidth="18"
                className="transition-all duration-700 ease-out"
              />
              <line
                x1="110"
                y1="115"
                x2="110"
                y2="42"
                stroke="white"
                strokeLinecap="round"
                strokeWidth="4"
                style={{
                  transform: `rotate(${rotation}deg)`,
                  transformBox: "fill-box",
                  transformOrigin: "110px 115px",
                  transition: "transform 700ms ease",
                }}
              />
              <circle cx="110" cy="115" r="9" fill="white" />
            </svg>

            <div className="absolute inset-x-0 bottom-0 text-center">
              <p className="text-4xl font-semibold text-white">{normalized}</p>
              <p className="mt-1 text-sm font-medium" style={{ color }}>
                {label} risk
              </p>
            </div>
          </div>
        )}
      </div>
    </DashboardCard>
  );
}
