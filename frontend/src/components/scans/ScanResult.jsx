import { Download, ShieldAlert } from "lucide-react";

import { DashboardCard } from "@/components/dashboard/DashboardCard";
import { riskColors } from "@/components/dashboard/dashboardUtils";
import { ExplainableAIPanel } from "@/components/scans/ExplainableAIPanel";
import { downloadReport } from "@/utils/reportDownload";

export function ScanResult({ result, onDownload }) {
  if (!result) {
    return null;
  }

  const color = riskColors[result.threat_level] || "#38bdf8";

  const handleDownload = () => {
    downloadReport(result);
    onDownload?.();
  };

  return (
    <div className="space-y-4">
      <DashboardCard className="dashboard-enter">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="flex gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-white/[0.08]">
              <ShieldAlert className="h-6 w-6" style={{ color }} aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-500">
                Scan complete
              </p>
              <h2 className="mt-1 text-xl font-semibold text-white">{result.threat_type}</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
                {result.ai_output?.Reason || result.reasons?.[0] || result.recommendation}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-sky-300/30 bg-sky-400/10 px-3 py-2 text-sm font-medium text-sky-100 transition hover:bg-sky-400/15"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Download report
          </button>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Metric label="Threat" value={result.ai_output?.Threat || result.threat_type} />
          <Metric label="Category" value={result.category || result.metadata?.category || result.threat_type} />
          <Metric
            label="Safe to Visit"
            value={typeof result.safe_to_visit === "boolean" ? (result.safe_to_visit ? "Yes" : "No") : "Review"}
            accent={result.safe_to_visit ? "#22c55e" : "#ef4444"}
          />
          <Metric label="Confidence" value={`${Math.round((result.confidence || 0) * 100)}%`} />
          <Metric label="Risk Score" value={result.risk_score} accent={color} />
        </div>
      </DashboardCard>
      <ExplainableAIPanel result={result} />
    </div>
  );
}

function Metric({ label, value, accent }) {
  return (
    <div className="rounded-lg border border-white/10 bg-white/[0.04] p-4">
      <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-500">{label}</p>
      <p className="mt-2 text-lg font-semibold text-white" style={accent ? { color: accent } : undefined}>
        {value}
      </p>
    </div>
  );
}
