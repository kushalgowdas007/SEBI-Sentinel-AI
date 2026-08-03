import axios from "axios";

import { env } from "@/utils/env";

export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 30000,
});

apiClient.interceptors.request.use((config) => {
  const configuredBaseUrl = localStorage.getItem("sentinel:apiBaseUrl") || env.apiBaseUrl;
  const headers = { ...(config.headers || {}) };

  if (config.data instanceof FormData) {
    delete headers["Content-Type"];
  } else if (!headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  return {
    ...config,
    baseURL: configuredBaseUrl.trim().replace(/\/+$/, ""),
    headers,
  };
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.error ||
      error.response?.data?.detail ||
      error.response?.data?.message ||
      error.message ||
      "Unable to complete request";

    return Promise.reject(new Error(message));
  },
);
