import axios from "axios";

import { env } from "@/utils/env";

export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => ({
  ...config,
  baseURL: localStorage.getItem("sentinel:apiBaseUrl") || env.apiBaseUrl,
}));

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
