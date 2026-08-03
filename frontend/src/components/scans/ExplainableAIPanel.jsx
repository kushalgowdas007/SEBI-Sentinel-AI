import { BrainCircuit } from "lucide-react";

import { CardHeader, DashboardCard } from "@/components/dashboard/DashboardCard";
import { riskColors } from "@/components/dashboard/dashboardUtils";
import { Markdown } from "@/components/ui/Markdown";

export function ExplainableAIPanel({ result }) {
  if (!result) {
    return null;
  }

  const panel = result.explainable_ai;
  const color = riskColors[result.threat_level] || "#38bdf8";
  const suspiciousPhrases = [
    ...(result.highlighted_phrases || []).map((item) => item.phrase),
    ...(result.indicators || []).map((item) => item.label),
  ].slice(0, 8);
  const markdown =
    panel?.markdown ||
    result.explanation ||
    [
      "### Summary",
      result.ai_output?.Threat || result.threat_type || "Scan complete",
      "",
      "### Reason",
      result.ai_output?.Reason || result.reasons?.[0] || "No reason available",
      "",
      "### Recommendation",
      result.ai_output?.Recommendation || result.recommendation || "No recommendation available",
    ].join("\n");

  return (
    <DashboardCard className="dashboard-enter">
      <CardHeader
        title="Explainable AI"
        eyebrow={panel?.provider === "gemini" ? "Gemini generated" : "AI explanation"}
        action={<BrainCircuit className="h-5 w-5 text-sky-300" aria-hidden="true" />}
      />
      <div className="mb-5 grid gap-3 md:grid-cols-5">
        <Insight label="Threat Summary" value={panel?.summary || result.threat_type} />
        <Insight label="Category" value={result.category || result.metadata?.category || result.threat_type} />
        <Insight label="Risk Level" value={result.threat_level} accent={color} />
        <Insight label="Confidence" value={`${Math.round((result.confidence || 0) * 100)}%`} />
        <Insight label="Recommended Action" value={result.recommendation} />
      </div>
      {suspiciousPhrases.length ? (
        <div className="mb-5 rounded-lg border border-white/10 bg-white/[0.035] p-4">
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-500">
            Highlighted suspicious signals
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {suspiciousPhrases.map((phrase) => (
              <span
                key={phrase}
                className="rounded-md border border-sky-300/20 bg-sky-400/10 px-2.5 py-1 text-xs font-medium text-sky-100"
              >
                {phrase}
              </span>
            ))}
          </div>
        </div>
      ) : null}
      <Markdown content={markdown} />
    </DashboardCard>
  );
}

function Insight({ label, value, accent }) {
  return (
    <div className="rounded-lg border border-white/10 bg-white/[0.04] p-3">
      <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-500">{label}</p>
      <p className="mt-2 line-clamp-2 text-sm font-semibold text-slate-100" style={accent ? { color: accent } : undefined}>
        {value}
      </p>
    </div>
  );
}
