import { demoAdvertisements, demoEmails, demoUrls, suspiciousTerms } from "@/demo/demoData";

const DEMO_MODE_KEY = "sentinel:demoMode";
const DEMO_REPORTS_KEY = "sentinel:demoReports";

export function isDemoMode() {
  return localStorage.getItem(DEMO_MODE_KEY) === "enabled";
}

export function setDemoMode(enabled) {
  localStorage.setItem(DEMO_MODE_KEY, enabled ? "enabled" : "disabled");
  window.dispatchEvent(new Event("sentinel-demo-change"));
}

export function getDemoModeLabel() {
  return isDemoMode() ? "Demo mode enabled" : "Live API mode";
}

export function getDemoReports() {
  try {
    return JSON.parse(localStorage.getItem(DEMO_REPORTS_KEY) || "[]");
  } catch {
    return [];
  }
}

export function clearDemoReports() {
  localStorage.removeItem(DEMO_REPORTS_KEY);
  window.dispatchEvent(new Event("sentinel-demo-change"));
}

export function loadDemoDataset() {
  const scans = [
    ...demoUrls.map((sample) => buildUrlScan(sample.url, { sourceLabel: sample.label })),
    ...demoEmails.map((sample) => buildEmailScan(sample, { sourceLabel: sample.label })),
    ...demoAdvertisements.map((sample) => buildImageScan(sample, { sourceLabel: sample.label })),
  ];
  const reports = scans.map(scanToReport).sort((a, b) => new Date(b.scan_time) - new Date(a.scan_time));
  localStorage.setItem(DEMO_REPORTS_KEY, JSON.stringify(reports));
  setDemoMode(true);
  return { scans, reports };
}

export function getDemoDashboard() {
  const reports = getDemoReports();
  const levels = ["Low", "Medium", "High", "Critical"];
  const riskDistribution = Object.fromEntries(
    levels.map((level) => [level, reports.filter((report) => report.threat_level === level).length]),
  );
  const threatsDetected = reports.filter((report) => ["High", "Critical"].includes(report.threat_level)).length;
  const safeFiles = reports.filter((report) => report.threat_level === "Low").length;
  const aiConfidence = reports.length
    ? round(reports.reduce((sum, report) => sum + report.confidence, 0) / reports.length)
    : 0;

  return {
    total_scans: reports.length,
    threats_detected: threatsDetected,
    safe_files: safeFiles,
    ai_confidence: aiConfidence,
    risk_distribution: riskDistribution,
    threat_categories: topCategories(reports),
    threat_timeline: timeline(reports),
    recent_scans: reports.slice(0, 8).map(reportToSummary),
    generated_at: new Date().toISOString(),
  };
}

export function getDemoReportsResponse(params = {}) {
  let reports = getDemoReports();
  if (params.scan_type) {
    reports = reports.filter((report) => report.scan_type === params.scan_type);
  }
  if (params.threat_level) {
    reports = reports.filter((report) => report.threat_level === params.threat_level);
  }
  const limit = Number(params.limit || 50);
  return {
    items: reports.slice(0, limit),
    total: reports.length,
    generated_at: new Date().toISOString(),
  };
}

export function demoScanUrl(url) {
  return saveScan(buildUrlScan(url, { sourceLabel: "Live Demo URL" }));
}

export function demoScanEmail(payload) {
  return saveScan(buildEmailScan(payload, { sourceLabel: "Live Demo Email" }));
}

export function demoScanImage({ file, ocrText }) {
  return saveScan(
    buildImageScan(
      {
        fileName: file?.name || "uploaded_demo_image.png",
        ocrText: ocrText || file?.name || "Uploaded image for OCR scan",
      },
      { sourceLabel: "Live Demo Image" },
    ),
  );
}

function saveScan(scan) {
  const reports = [scanToReport(scan), ...getDemoReports()].slice(0, 200);
  localStorage.setItem(DEMO_REPORTS_KEY, JSON.stringify(reports));
  window.dispatchEvent(new Event("sentinel-demo-change"));
  return scan;
}

function buildUrlScan(url, { sourceLabel }) {
  const lowered = url.toLowerCase();
  const risky = scoreText(lowered) + (lowered.startsWith("http://") ? 18 : 0) + (lowered.includes("bit.ly") ? 18 : 0);
  const score = clamp(risky || 14);
  const threatType = score >= 51 ? "Suspicious investment phishing URL" : "No URL threat detected";
  const reasons =
    score >= 51
      ? ["URL contains brand impersonation, verification language, or obfuscation patterns."]
      : ["URL does not contain high-risk phishing indicators in demo analysis."];
  return buildScan({
    scanType: "url",
    input: url,
    threatType,
    riskScore: score,
    confidence: score >= 51 ? 0.94 : 0.72,
    reasons,
    recommendation:
      score >= 51
        ? "Block this URL and verify the destination through official SEBI or SBI channels."
        : "No immediate action required. Continue normal browsing safeguards.",
    extra: {
      scanned_url: url,
      normalized_host: safeHost(url),
      category: score >= 51 ? "Phishing" : "Safe",
      safe_to_visit: score < 26,
      metadata: { demo_source: sourceLabel },
    },
  });
}

function buildEmailScan(payload, { sourceLabel }) {
  const text = [payload.sender, payload.subject, payload.content, ...(payload.attachments || [])].join(" ");
  const score = clamp(scoreText(text) + ((payload.attachments || []).some((name) => /\.zip|\.xlsm|\.exe/i.test(name)) ? 14 : 0));
  const threatType = score >= 51 ? "Bank credential phishing" : "No email threat detected";
  const phrases = highlightTerms(text);
  const reasons =
    score >= 51
      ? ["Email uses urgency, credential requests, suspicious links, or unrealistic investment promises."]
      : ["Email content does not contain strong phishing language in demo analysis."];
  return buildScan({
    scanType: "email",
    input: payload.subject || payload.sender || payload.content.slice(0, 80),
    threatType,
    riskScore: score || 16,
    confidence: score >= 51 ? 0.96 : 0.7,
    reasons,
    recommendation:
      score >= 51
        ? "Do not click links, open attachments, or share OTP. Report the email for review."
        : "No immediate threat detected. Verify unusual requests through official channels.",
    extra: {
      sender: payload.sender || null,
      subject: payload.subject || null,
      extracted_urls: extractUrls(text),
      highlighted_phrases: phrases.map((phrase) => ({ phrase, category: "Demo signal", severity: "high" })),
      metadata: { demo_source: sourceLabel },
    },
  });
}

function buildImageScan(payload, { sourceLabel }) {
  const text = `${payload.fileName} ${payload.ocrText}`;
  const score = clamp(scoreText(text) + (/guaranteed|telegram|whatsapp|allotment/i.test(text) ? 18 : 0));
  const threatType = score >= 51 ? "Fake investment advertisement" : "No image threat detected";
  const reasons =
    score >= 51
      ? ["OCR text contains fake investment, verification, or social-channel solicitation signals."]
      : ["Image text appears consistent with investor education or routine communication."];
  return buildScan({
    scanType: "image",
    input: payload.fileName,
    threatType,
    riskScore: score || 18,
    confidence: score >= 51 ? 0.93 : 0.68,
    reasons,
    recommendation:
      score >= 51
        ? "Do not follow links or contact details in the creative. Verify offers on official portals."
        : "No immediate image-based fraud action required.",
    extra: {
      file_name: payload.fileName,
      content_type: payload.fileName?.endsWith(".jpg") ? "image/jpeg" : "image/png",
      image_width: 1280,
      image_height: 720,
      extracted_text: payload.ocrText,
      ocr_status: "completed",
      fraud_probability: round((score || 18) / 100),
      metadata: { demo_source: sourceLabel, ocr: { engine: "demo-ocr", source: "mock", confidence: 0.92 } },
    },
  });
}

function buildScan({ scanType, input, threatType, riskScore, confidence, reasons, recommendation, extra }) {
  const threatLevel = levelForScore(riskScore);
  const scanId = `demo-${scanType}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
  const summary = `${label(scanType)} scan completed with ${threatLevel} risk.`;
  const reason = reasons[0];
  const threatExplanation =
    riskScore >= 51
      ? `The analysis classified this as **${threatType}** because the submitted content matches known phishing or investor-fraud patterns.`
      : `The analysis classified this as **${threatType}** because high-risk fraud signals were not present.`;
  const markdown = [
    "### Summary",
    summary,
    "",
    "### Reason",
    reason,
    "",
    "### Threat Explanation",
    threatExplanation,
    "",
    "### Recommendation",
    recommendation,
  ].join("\n");

  return {
    scan_id: scanId,
    scan_type: scanType,
    risk_score: riskScore,
    threat_level: threatLevel,
    risk_level: threatLevel,
    category: extra.category,
    safe_to_visit: extra.safe_to_visit,
    threat_type: threatType,
    confidence,
    reasons,
    indicators: reasons.map((detail, index) => ({
      code: `demo_signal_${index + 1}`,
      label: riskScore >= 51 ? "Demo threat signal" : "Demo safe signal",
      detail,
      severity: riskScore >= 51 ? "high" : "low",
      weight: riskScore >= 51 ? 24 : 6,
    })),
    recommendation,
    explanation: markdown,
    explainable_ai: {
      summary,
      reason,
      threat_explanation: threatExplanation,
      recommendation,
      markdown,
      provider: "demo",
    },
    ai_output: {
      Threat: threatType,
      Confidence: confidence,
      "Risk Score": riskScore,
      Reason: reason,
      Recommendation: recommendation,
    },
    metadata: { ...(extra.metadata || {}), demo_mode: true, input },
    created_at: new Date(Date.now() - Math.floor(Math.random() * 6 * 86400000)).toISOString(),
    ...extra,
  };
}

function scanToReport(scan) {
  return {
    report_id: scan.scan_id,
    scan_time: scan.created_at,
    input: scan.scanned_url || scan.subject || scan.file_name || scan.metadata?.input || scan.threat_type,
    scan_type: scan.scan_type,
    threat_type: scan.threat_type,
    confidence: scan.confidence,
    risk_score: scan.risk_score,
    threat_level: scan.threat_level,
    recommendation: scan.recommendation,
    reasons: scan.reasons,
    explanation: scan.explanation,
    explainable_ai: scan.explainable_ai,
    ai_output: scan.ai_output,
  };
}

function reportToSummary(report) {
  return {
    report_id: report.report_id,
    scan_type: report.scan_type,
    input_summary: report.input,
    threat_type: report.threat_type,
    risk_score: report.risk_score,
    threat_level: report.threat_level,
    confidence: report.confidence,
    recommendation: report.recommendation,
    created_at: report.scan_time,
  };
}

function topCategories(reports) {
  const counts = reports
    .filter((report) => ["Medium", "High", "Critical"].includes(report.threat_level))
    .reduce((acc, report) => {
      acc[report.threat_type] = (acc[report.threat_type] || 0) + 1;
      return acc;
    }, {});
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([category, count]) => ({ category, count }));
}

function timeline(reports) {
  const today = new Date();
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (6 - index));
    const key = date.toISOString().slice(0, 10);
    const dayReports = reports.filter((report) => report.scan_time?.slice(0, 10) === key);
    return {
      date: key,
      scans: dayReports.length,
      threats: dayReports.filter((report) => ["High", "Critical"].includes(report.threat_level)).length,
    };
  });
}

function scoreText(value = "") {
  const lowered = value.toLowerCase();
  const hits = suspiciousTerms.filter((term) => lowered.includes(term));
  return clamp(12 + hits.length * 14);
}

function highlightTerms(value = "") {
  const lowered = value.toLowerCase();
  return suspiciousTerms.filter((term) => lowered.includes(term));
}

function extractUrls(value = "") {
  return value.match(/\bhttps?:\/\/[^\s]+/gi) || [];
}

function safeHost(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

function levelForScore(score) {
  if (score >= 91) return "Critical";
  if (score >= 76) return "High";
  if (score >= 51) return "Medium";
  return "Low";
}

function label(scanType) {
  return scanType === "url" ? "URL" : scanType === "email" ? "Email" : "Image";
}

function clamp(value) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function round(value) {
  return Math.round(value * 100) / 100;
}
