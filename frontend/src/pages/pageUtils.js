import { useEffect } from "react";
import { useParams } from "react-router-dom";

export const chartColors = ["#0f766e", "#2563eb", "#d97706", "#7c3aed", "#db2777", "#475569", "#16a34a"];

export function useActiveUpload() {
  const { uploadId } = useParams();
  useEffect(() => {
    if (uploadId) localStorage.setItem("pad_current_upload", uploadId);
  }, [uploadId]);
  return uploadId || localStorage.getItem("pad_current_upload");
}

export function formatNumber(value) {
  const number = Number(value || 0);
  return number.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

export function formatMoney(value) {
  const number = Number(value || 0);
  return number.toLocaleString(undefined, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
}

export function formatPercent(value) {
  return `${formatNumber(value)}%`;
}

export function aggregateBy(rows = [], key, metrics = []) {
  const map = new Map();
  rows.forEach((row) => {
    const groupKey = row[key] || "Unknown";
    const current = map.get(groupKey) || { [key]: groupKey };
    metrics.forEach((metric) => {
      current[metric] = Number(current[metric] || 0) + Number(row[metric] || 0);
    });
    map.set(groupKey, current);
  });
  return Array.from(map.values());
}

export const projectColumns = [
  { key: "Project", label: "Project" },
  { key: "effort_hours", label: "Effort Hours" },
  { key: "cost", label: "Cost" },
  { key: "billing_amount", label: "Billing" },
  { key: "resource_count", label: "Resources" },
  { key: "account_count", label: "Accounts" },
];

export const resourceColumns = [
  { key: "Resource", label: "Resource" },
  { key: "effort_hours", label: "Effort Hours" },
  { key: "utilization", label: "Utilization %" },
  { key: "cost", label: "Cost" },
  { key: "project_count", label: "Projects" },
  { key: "account_count", label: "Accounts" },
];

export const accountColumns = [
  { key: "Account", label: "Account" },
  { key: "project_count", label: "Projects" },
  { key: "effort_hours", label: "Effort Hours" },
  { key: "cost", label: "Cost" },
  { key: "billing_amount", label: "Billing" },
  { key: "resource_count", label: "Resources" },
];

export const periodColumns = [
  { key: "Month", label: "Month" },
  { key: "Quarter", label: "Quarter" },
  { key: "effort_hours", label: "Effort Hours" },
  { key: "cost", label: "Cost" },
  { key: "billing_amount", label: "Billing" },
  { key: "project_count", label: "Projects" },
  { key: "resource_count", label: "Resources" },
  { key: "account_count", label: "Accounts" },
];
