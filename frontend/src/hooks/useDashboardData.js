import { useCallback, useEffect, useState } from "react";

import { getDashboard, getReports } from "@/api/sentinelApi";

const initialState = {
  dashboard: null,
  reports: [],
  loading: true,
  error: "",
  refreshedAt: null,
};

export function useDashboardData({ refreshMs } = {}) {
  const [state, setState] = useState(initialState);
  const configuredRefreshMs =
    refreshMs ?? Math.max(5, Number(localStorage.getItem("sentinel:autoRefresh") || 30)) * 1000;

  const load = useCallback(async ({ silent = false } = {}) => {
    setState((current) => ({
      ...current,
      loading: silent ? current.loading : true,
      error: "",
    }));

    try {
      const [dashboardResponse, reportsResponse] = await Promise.all([
        getDashboard(),
        getReports({ limit: 12 }),
      ]);

      setState({
        dashboard: dashboardResponse,
        reports: reportsResponse?.items || [],
        loading: false,
        error: "",
        refreshedAt: new Date(),
      });
    } catch (error) {
      setState((current) => ({
        ...current,
        loading: false,
        error: error.message || "Unable to load dashboard data",
      }));
    }
  }, []);

  useEffect(() => {
    load();
    if (!configuredRefreshMs) {
      return undefined;
    }

    const timer = window.setInterval(() => load({ silent: true }), configuredRefreshMs);
    return () => window.clearInterval(timer);
  }, [load, configuredRefreshMs]);

  useEffect(() => {
    const refreshOnDemoChange = () => load({ silent: true });
    window.addEventListener("sentinel-demo-change", refreshOnDemoChange);
    return () => window.removeEventListener("sentinel-demo-change", refreshOnDemoChange);
  }, [load]);

  return { ...state, refresh: load };
}
