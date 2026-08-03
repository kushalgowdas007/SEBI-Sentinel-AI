export const riskColors = {
  Low: "#22c55e",
  Medium: "#f59e0b",
  High: "#f97316",
  Critical: "#ef4444",
};

export const scanTypeLabels = {
  url: "URL",
  email: "Email",
  image: "Image",
};

export function formatNumber(value) {
  return new Intl.NumberFormat("en-IN").format(Number(value || 0));
}

export function formatPercent(value) {
  return `${Math.round(Number(value || 0) * 100)}%`;
}

export function formatDateTime(value) {
  if (!value) {
    return "Not available";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function normalizeTimeline(points = []) {
  return points.map((point) => ({
    date: new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
    }).format(new Date(point.date)),
    scans: point.scans || 0,
    threats: point.threats || 0,
  }));
}

export function normalizeRiskDistribution(distribution = {}) {
  return ["Low", "Medium", "High", "Critical"].map((level) => ({
    name: level,
    value: distribution[level] || 0,
    color: riskColors[level],
  }));
}

export function calculateRiskScore(distribution = {}) {
  const weights = {
    Low: 18,
    Medium: 46,
    High: 72,
    Critical: 96,
  };

  const entries = Object.entries(weights);
  const total = entries.reduce((sum, [level]) => sum + (distribution[level] || 0), 0);
  if (!total) {
    return 0;
  }

  const weighted = entries.reduce(
    (sum, [level, score]) => sum + (distribution[level] || 0) * score,
    0,
  );

  return Math.round(weighted / total);
}

export function getRiskLabel(score) {
  if (score >= 91) {
    return "Critical";
  }
  if (score >= 76) {
    return "High";
  }
  if (score >= 51) {
    return "Medium";
  }
  return "Low";
}

export function getAlerts(reports = [], recentScans = []) {
  const source = reports.length ? reports : recentScans;
  return source
    .filter((report) => ["High", "Critical"].includes(report.threat_level))
    .slice(0, 5);
}
