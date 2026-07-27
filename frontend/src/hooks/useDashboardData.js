import { useCallback, useEffect, useState } from "react";

import { apiClient } from "@/api/client";

const initialState = {
  dashboard: null,
  reports: [],
  loading: true,
  error: "",
  refreshedAt: null,
};

export function useDashboardData({ refreshMs = 30000 } = {}) {
  const [state, setState] = useState(initialState);

  const load = useCallback(async ({ silent = false } = {}) => {
    setState((current) => ({
      ...current,
      loading: silent ? current.loading : true,
      error: "",
    }));

    try {
      const [dashboardResponse, reportsResponse] = await Promise.all([
        apiClient.get("/dashboard"),
        apiClient.get("/reports", { params: { limit: 12 } }),
      ]);

      setState({
        dashboard: dashboardResponse.data,
        reports: reportsResponse.data?.items || [],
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
    if (!refreshMs) {
      return undefined;
    }

    const timer = window.setInterval(() => load({ silent: true }), refreshMs);
    return () => window.clearInterval(timer);
  }, [load, refreshMs]);

  return { ...state, refresh: load };
}
