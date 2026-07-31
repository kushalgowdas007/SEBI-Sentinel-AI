import { Download, Filter, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";

import { getReports } from "@/api/sentinelApi";
import { DashboardCard } from "@/components/dashboard/DashboardCard";
import { formatDateTime, riskColors, scanTypeLabels } from "@/components/dashboard/dashboardUtils";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/ToastProvider";
import { downloadReport } from "@/utils/reportDownload";

const filters = {
  scan_type: ["", "url", "email", "image"],
  threat_level: ["", "Low", "Medium", "High", "Critical"],
};

export default function ReportsPage() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ scan_type: "", threat_level: "" });
  const { notify } = useToast();

  const loadReports = async () => {
    setLoading(true);
    try {
      const params = {
        limit: 50,
        ...(filter.scan_type ? { scan_type: filter.scan_type } : {}),
        ...(filter.threat_level ? { threat_level: filter.threat_level } : {}),
      };
      const response = await getReports(params);
      setReports(response.items || []);
    } catch (error) {
      notify({ title: "Reports unavailable", message: error.message, type: "error" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, [filter.scan_type, filter.threat_level]);

  const handleDownload = (report) => {
    downloadReport(report);
    notify({ title: "Report downloaded", type: "success" });
  };

  return (
    <>
      <PageHeader
        eyebrow="Incident management"
        title="Reports"
        description="Review generated incident reports, filter by scan type or severity, and export printable HTML reports."
        action={
          <button type="button" onClick={loadReports} className="secondary-button">
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Refresh
          </button>
        }
      />

      <DashboardCard className="dashboard-enter">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-300">
            <Filter className="h-4 w-4 text-sky-300" aria-hidden="true" />
            Filters
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Select
              label="Scan type"
              value={filter.scan_type}
              options={filters.scan_type}
              onChange={(value) => setFilter((current) => ({ ...current, scan_type: value }))}
            />
            <Select
              label="Threat level"
              value={filter.threat_level}
              options={filters.threat_level}
              onChange={(value) => setFilter((current) => ({ ...current, threat_level: value }))}
            />
          </div>
        </div>
      </DashboardCard>

      {loading ? (
        <PageSkeleton />
      ) : (
        <DashboardCard className="dashboard-enter">
          {reports.length ? (
            <div className="overflow-hidden rounded-lg border border-white/10">
              <div className="grid grid-cols-[100px_1fr_120px_130px_80px] gap-3 border-b border-white/10 bg-white/5 px-4 py-3 text-xs font-medium uppercase tracking-[0.14em] text-slate-400 max-lg:hidden">
                <span>Type</span>
                <span>Threat</span>
                <span>Risk</span>
                <span>Time</span>
                <span>Export</span>
              </div>
              <div className="divide-y divide-white/10">
                {reports.map((report) => (
                  <article
                    key={report.report_id}
                    className="grid gap-3 px-4 py-4 transition hover:bg-white/[0.04] lg:grid-cols-[100px_1fr_120px_130px_80px]"
                  >
                    <span className="text-sm font-medium text-sky-200">
                      {scanTypeLabels[report.scan_type] || report.scan_type}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-100">{report.threat_type}</p>
                      <p className="mt-1 truncate text-xs text-slate-500">{report.input}</p>
                    </div>
                    <span
                      className="w-fit rounded-md px-2 py-1 text-xs font-semibold"
                      style={{
                        backgroundColor: `${riskColors[report.threat_level] || "#38bdf8"}20`,
                        color: riskColors[report.threat_level] || "#38bdf8",
                      }}
                    >
                      {report.threat_level} {report.risk_score}
                    </span>
                    <span className="text-xs text-slate-400">{formatDateTime(report.scan_time)}</span>
                    <button
                      type="button"
                      onClick={() => handleDownload(report)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-sky-200 transition hover:bg-sky-400/10"
                      aria-label="Download report"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </article>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex h-72 items-center justify-center rounded-lg border border-dashed border-white/10 text-sm text-slate-500">
              No reports match the selected filters
            </div>
          )}
        </DashboardCard>
      )}
    </>
  );
}

function Select({ label, value, options, onChange }) {
  return (
    <label className="text-xs font-medium uppercase tracking-[0.14em] text-slate-500">
      {label}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 w-full rounded-lg border border-white/10 bg-[#111827] px-3 py-2 text-sm normal-case tracking-normal text-white outline-none focus:border-sky-300/60"
      >
        {options.map((option) => (
          <option key={option || "all"} value={option}>
            {option || "All"}
          </option>
        ))}
      </select>
    </label>
  );
}
