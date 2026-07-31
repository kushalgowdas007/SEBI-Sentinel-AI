import { apiClient } from "@/api/client";
import {
  demoScanEmail,
  demoScanImage,
  demoScanUrl,
  getDemoDashboard,
  getDemoReportsResponse,
  isDemoMode,
  loadDemoDataset,
} from "@/demo/demoStore";

export async function getDashboard() {
  if (isDemoMode()) {
    return getDemoDashboard();
  }

  const response = await apiClient.get("/dashboard");
  return response.data;
}

export async function getReports(params = {}) {
  if (isDemoMode()) {
    return getDemoReportsResponse(params);
  }

  const response = await apiClient.get("/reports", { params });
  return response.data;
}

export async function scanUrl(url) {
  if (isDemoMode()) {
    return demoScanUrl(url);
  }

  const response = await apiClient.post("/scan/url", { url });
  return response.data;
}

export async function scanEmail(payload) {
  if (isDemoMode()) {
    return demoScanEmail(payload);
  }

  const response = await apiClient.post("/scan/email", payload);
  return response.data;
}

export async function scanImage({ file, ocrText }) {
  if (isDemoMode()) {
    return demoScanImage({ file, ocrText });
  }

  const formData = new FormData();
  formData.append("file", file);
  if (ocrText?.trim()) {
    formData.append("ocr_text", ocrText.trim());
  }

  const response = await apiClient.post("/scan/image", formData);
  return response.data;
}

export function seedDemoData() {
  return loadDemoDataset();
}
