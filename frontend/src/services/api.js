import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

export const api = axios.create({
  baseURL: API_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("pad_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export async function login(email, password) {
  const { data } = await api.post("/auth/login", { email, password });
  return data;
}

export async function uploadExcel(file, onUploadProgress) {
  const form = new FormData();
  form.append("file", file);
  const { data } = await api.post("/upload", form, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress,
  });
  return data;
}

export async function getUploads() {
  const { data } = await api.get("/uploads");
  return data.uploads || [];
}

export async function getSummary(uploadId, endpoint) {
  const { data } = await api.get(`/dashboard/${uploadId}/${endpoint}`);
  return data;
}

export async function getFilteredData(uploadId, filters) {
  const { data } = await api.get(`/dashboard/${uploadId}/filtered-data`, { params: cleanParams(filters) });
  return data;
}

export async function getFilterOptions(uploadId) {
  const { data } = await api.get(`/dashboard/${uploadId}/filter-options`);
  return data;
}

export async function downloadReport(uploadId, type, filters) {
  const extension = type === "export-pdf" ? "pdf" : type === "export-csv" ? "csv" : "xlsx";
  const { data } = await api.get(`/reports/${uploadId}/${type}`, {
    params: cleanParams(filters),
    responseType: "blob",
  });
  const url = window.URL.createObjectURL(new Blob([data]));
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", `project-analytics-${uploadId}.${extension}`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

export function cleanParams(filters = {}) {
  return Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value !== "" && value !== null && value !== undefined)
  );
}

export function apiErrorMessage(error) {
  const detail = error?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  if (detail?.message) {
    const missing = detail.missing_columns?.length ? ` Missing: ${detail.missing_columns.join(", ")}.` : "";
    return `${detail.message}${missing}`;
  }
  return error?.message || "Something went wrong.";
}
