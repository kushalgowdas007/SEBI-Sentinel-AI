import { formatDateTime } from "@/components/dashboard/dashboardUtils";

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function markdownToHtml(markdown = "") {
  return markdown
    .split("\n")
    .map((line) => {
      const escaped = escapeHtml(line).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
      if (escaped.startsWith("### ")) return `<h3>${escaped.slice(4)}</h3>`;
      if (escaped.startsWith("## ")) return `<h2>${escaped.slice(3)}</h2>`;
      if (escaped.startsWith("- ")) return `<li>${escaped.slice(2)}</li>`;
      if (!escaped.trim()) return "";
      return `<p>${escaped}</p>`;
    })
    .join("\n")
    .replace(/(<li>.*<\/li>\n?)+/g, (match) => `<ul>${match}</ul>`);
}

function reportToHtml(report) {
  const explainable = report.explainable_ai;
  const threat = report.threat_type || report.ai_output?.Threat || "Not available";
  const category = report.category || report.metadata?.category || "Not available";
  const safeToVisit =
    typeof report.safe_to_visit === "boolean" ? (report.safe_to_visit ? "Yes" : "No") : "Review required";
  const riskScore = report.risk_score ?? report.ai_output?.["Risk Score"] ?? "Not available";
  const confidence = Math.round((report.confidence || report.ai_output?.Confidence || 0) * 100);
  const recommendation = report.recommendation || report.ai_output?.Recommendation || "Not available";
  const reasons = report.reasons || [];
  const explanation = explainable?.markdown || report.explanation || "Not available";

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>SEBI Sentinel AI Incident Report</title>
  <style>
    body { margin: 0; font-family: Inter, Segoe UI, Arial, sans-serif; color: #0f172a; background: #f8fafc; }
    main { max-width: 920px; margin: 0 auto; padding: 40px 28px; }
    header { border-radius: 18px; padding: 28px; color: white; background: linear-gradient(135deg, #0f172a, #075985); }
    h1 { margin: 0; font-size: 30px; }
    h2 { margin-top: 28px; color: #075985; }
    h3 { margin-top: 20px; color: #0f172a; }
    .meta { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-top: 20px; }
    .card { border: 1px solid #dbeafe; border-radius: 14px; padding: 16px; background: white; box-shadow: 0 10px 30px rgba(15, 23, 42, 0.08); }
    .label { font-size: 11px; color: #64748b; text-transform: uppercase; letter-spacing: .12em; }
    .value { margin-top: 8px; font-weight: 700; }
    ul { padding-left: 20px; }
    @media print { body { background: white; } main { padding: 0; } .card { box-shadow: none; } }
    @media (max-width: 720px) { .meta { grid-template-columns: 1fr 1fr; } }
  </style>
</head>
<body>
  <main>
    <header>
      <p class="label" style="color:#bae6fd">SEBI Sentinel AI</p>
      <h1>Incident Report</h1>
      <p>Generated ${escapeHtml(formatDateTime(report.created_at || report.scan_time || new Date()))}</p>
    </header>
    <section class="meta">
      <div class="card"><div class="label">Threat</div><div class="value">${escapeHtml(threat)}</div></div>
      <div class="card"><div class="label">Category</div><div class="value">${escapeHtml(category)}</div></div>
      <div class="card"><div class="label">Risk Score</div><div class="value">${escapeHtml(riskScore)}</div></div>
      <div class="card"><div class="label">Level</div><div class="value">${escapeHtml(report.threat_level || "Not available")}</div></div>
      <div class="card"><div class="label">Confidence</div><div class="value">${confidence}%</div></div>
      <div class="card"><div class="label">Safe to Visit</div><div class="value">${escapeHtml(safeToVisit)}</div></div>
    </section>
    <section class="card" style="margin-top:18px">
      <h2>Recommendation</h2>
      <p>${escapeHtml(recommendation)}</p>
      <h2>Reasons</h2>
      <ul>${reasons.map((reason) => `<li>${escapeHtml(reason)}</li>`).join("") || "<li>Not available</li>"}</ul>
      <h2>AI Explanation</h2>
      ${markdownToHtml(explanation)}
    </section>
  </main>
</body>
</html>`;
}

export function downloadReport(report) {
  const fileName = `sebi-sentinel-report-${report.report_id || report.scan_id || Date.now()}.html`;
  const blob = new Blob([reportToHtml(report)], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
