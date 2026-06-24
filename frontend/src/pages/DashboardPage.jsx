import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import ChartPanel from "../components/ChartPanel.jsx";
import DataTable from "../components/DataTable.jsx";
import EmptyState from "../components/EmptyState.jsx";
import FilterBar, { emptyFilters } from "../components/FilterBar.jsx";
import KpiCard from "../components/KpiCard.jsx";
import LoadingState from "../components/LoadingState.jsx";
import PageHeader from "../components/PageHeader.jsx";
import { apiErrorMessage, getFilteredData, getFilterOptions } from "../services/api.js";
import {
  accountColumns,
  chartColors,
  formatMoney,
  formatNumber,
  formatPercent,
  projectColumns,
  resourceColumns,
  useActiveUpload,
} from "./pageUtils.js";

function kpiCards(kpis = {}) {
  return [
    ["Total Projects", formatNumber(kpis.total_projects), "slate"],
    ["Total Resources", formatNumber(kpis.total_resources), "slate"],
    ["Total Accounts", formatNumber(kpis.total_accounts), "slate"],
    ["Effort Hours", formatNumber(kpis.total_effort_hours), "teal"],
    ["Total Cost", formatMoney(kpis.total_cost), "amber"],
    ["Billing", formatMoney(kpis.total_billing_amount), "blue"],
    ["Avg Utilization", formatPercent(kpis.average_utilization), "teal"],
    ["MoM Growth", formatPercent(kpis.month_over_month_growth), "slate"],
    ["QoQ Growth", formatPercent(kpis.quarter_over_quarter_growth), "slate"],
  ];
}

export default function DashboardPage() {
  const uploadId = useActiveUpload();
  const [filters, setFilters] = useState(emptyFilters);
  const [filterOptions, setFilterOptions] = useState({});
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(Boolean(uploadId));
  const [error, setError] = useState("");

  useEffect(() => {
    if (!uploadId) return;
    getFilterOptions(uploadId)
      .then(setFilterOptions)
      .catch((err) => setError(apiErrorMessage(err)));
  }, [uploadId]);

  useEffect(() => {
    if (!uploadId) return;
    setLoading(true);
    setError("");
    getFilteredData(uploadId, filters)
      .then(setData)
      .catch((err) => setError(apiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [uploadId, filters]);

  if (!uploadId) return <EmptyState />;
  if (loading && !data) return <LoadingState label="Loading dashboard" />;

  const projects = data?.project_summary?.summary || [];
  const resources = data?.resource_summary?.summary || [];
  const accounts = data?.account_summary?.summary || [];
  const monthly = data?.monthly_summary?.summary || [];
  const distribution = data?.project_summary?.distribution || [];

  return (
    <>
      <PageHeader title="Dashboard" subtitle={`Filtered rows: ${formatNumber(data?.row_count || 0)}`} />
      {error && <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
      <div className="grid gap-4">
        <FilterBar options={filterOptions} filters={filters} onChange={setFilters} />
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
          {kpiCards(data?.kpis).map(([label, value, tone]) => (
            <KpiCard key={label} label={label} value={value} tone={tone} />
          ))}
        </section>
        <section className="grid gap-4 xl:grid-cols-2">
          <ChartPanel title="Effort by Project">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={projects}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="Project" tick={{ fontSize: 12 }} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="effort_hours" fill="#0f766e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartPanel>
          <ChartPanel title="Cost by Project">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={projects}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="Project" tick={{ fontSize: 12 }} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="cost" fill="#d97706" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartPanel>
          <ChartPanel title="Monthly Billing">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="Month Name" tick={{ fontSize: 12 }} />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="billing_amount" stroke="#2563eb" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </ChartPanel>
          <ChartPanel title="Project Distribution">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={distribution} dataKey="value" nameKey="Project" innerRadius={60} outerRadius={100} paddingAngle={2}>
                  {distribution.map((entry, index) => (
                    <Cell key={entry.Project} fill={chartColors[index % chartColors.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </ChartPanel>
        </section>
        <section className="grid gap-4">
          <DataTable title="Project Summary" rows={projects} columns={projectColumns} />
          <DataTable title="Resource Summary" rows={resources} columns={resourceColumns} />
          <DataTable title="Account Summary" rows={accounts} columns={accountColumns} />
        </section>
      </div>
    </>
  );
}
