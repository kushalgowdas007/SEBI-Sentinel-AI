import { Database, Save, Settings, Trash2 } from "lucide-react";
import { useState } from "react";

import { seedDemoData } from "@/api/sentinelApi";
import { DashboardCard } from "@/components/dashboard/DashboardCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { useToast } from "@/components/ui/ToastProvider";
import { clearDemoReports, isDemoMode, setDemoMode } from "@/demo/demoStore";
import { env } from "@/utils/env";

export default function SettingsPage() {
  const [settings, setSettings] = useState(() => ({
    apiBaseUrl: localStorage.getItem("sentinel:apiBaseUrl") || env.apiBaseUrl,
    autoRefresh: localStorage.getItem("sentinel:autoRefresh") || "30",
    reportFormat: localStorage.getItem("sentinel:reportFormat") || "html",
    demoMode: isDemoMode(),
  }));
  const { notify } = useToast();

  const save = (event) => {
    event.preventDefault();
    const apiBaseUrl = settings.apiBaseUrl.trim().replace(/\/+$/, "");
    localStorage.setItem("sentinel:apiBaseUrl", apiBaseUrl || env.apiBaseUrl);
    localStorage.setItem("sentinel:autoRefresh", settings.autoRefresh);
    localStorage.setItem("sentinel:reportFormat", settings.reportFormat);
    setSettings((current) => ({ ...current, apiBaseUrl: apiBaseUrl || env.apiBaseUrl }));
    setDemoMode(settings.demoMode);
    notify({ title: "Settings saved", message: "Workspace preferences updated.", type: "success" });
  };

  const loadSamples = () => {
    const { reports } = seedDemoData();
    setSettings((current) => ({ ...current, demoMode: true }));
    notify({ title: "Demo dataset ready", message: `${reports.length} reports loaded.`, type: "success" });
  };

  const clearSamples = () => {
    clearDemoReports();
    notify({ title: "Demo reports cleared", type: "info" });
  };

  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="Settings"
        description="Configure analyst preferences for API visibility, refresh cadence, and export defaults."
      />
      <DashboardCard className="dashboard-enter max-w-3xl">
        <form onSubmit={save} className="space-y-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-sky-400/10">
            <Settings className="h-6 w-6 text-sky-300" aria-hidden="true" />
          </div>
          <Field
            label="API Base URL"
            value={settings.apiBaseUrl}
            onChange={(value) => setSettings((current) => ({ ...current, apiBaseUrl: value }))}
          />
          <Field
            label="Auto Refresh Seconds"
            value={settings.autoRefresh}
            onChange={(value) => setSettings((current) => ({ ...current, autoRefresh: value }))}
          />
          <label className="block text-sm font-medium text-slate-200">
            Report format
            <select
              value={settings.reportFormat}
              onChange={(event) => setSettings((current) => ({ ...current, reportFormat: event.target.value }))}
              className="mt-2 w-full rounded-lg border border-white/10 bg-[#111827] px-3 py-3 text-sm text-white outline-none focus:border-sky-300/60"
            >
              <option value="html">Printable HTML</option>
            </select>
          </label>
          <label className="flex items-center justify-between gap-4 rounded-lg border border-white/10 bg-white/[0.04] p-4">
            <span>
              <span className="block text-sm font-medium text-slate-100">Demo mode</span>
              <span className="mt-1 block text-xs text-slate-500">
                Use local sample data and instant AI responses without internet or API keys.
              </span>
            </span>
            <input
              type="checkbox"
              checked={settings.demoMode}
              onChange={(event) => setSettings((current) => ({ ...current, demoMode: event.target.checked }))}
              className="h-5 w-5 rounded border-white/20 bg-white/10 text-sky-400"
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <button type="button" onClick={loadSamples} className="primary-button">
              <Database className="h-4 w-4" aria-hidden="true" />
              Load demo samples
            </button>
            <button type="button" onClick={clearSamples} className="secondary-button">
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Clear demo reports
            </button>
          </div>
          <button type="submit" className="primary-button">
            <Save className="h-4 w-4" aria-hidden="true" />
            Save settings
          </button>
        </form>
      </DashboardCard>
    </>
  );
}

function Field({ label, value, onChange }) {
  const id = label.toLowerCase().replaceAll(" ", "-");
  return (
    <label htmlFor={id} className="block text-sm font-medium text-slate-200">
      {label}
      <input
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 py-3 text-sm text-white outline-none focus:border-sky-300/60"
      />
    </label>
  );
}
