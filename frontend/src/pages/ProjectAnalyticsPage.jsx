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
import PageHeader from "../components/PageHeader.jsx";
import { aggregateBy, chartColors, projectColumns } from "./pageUtils.js";
import { useSummary } from "./useSummary.jsx";

export default function ProjectAnalyticsPage() {
  const { data, error, Guard } = useSummary("project-summary", "Loading project analytics");
  const summary = data?.summary || [];
  const monthly = aggregateBy(data?.monthly_trend || [], "Month Name", ["effort_hours", "cost", "billing_amount"]);
  const distribution = data?.distribution || [];

  return (
    <Guard>
      <PageHeader title="Project Analytics" subtitle="Project-wise effort, cost, billing, resources, and status." />
      {error && <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
      <div className="grid gap-4">
        <section className="grid gap-4 xl:grid-cols-2">
          <ChartPanel title="Project Effort">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="Project" tick={{ fontSize: 12 }} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="effort_hours" fill="#0f766e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartPanel>
          <ChartPanel title="Project Billing">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="Project" tick={{ fontSize: 12 }} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="billing_amount" fill="#2563eb" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartPanel>
          <ChartPanel title="Project Monthly Trend">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="Month Name" tick={{ fontSize: 12 }} />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="effort_hours" stroke="#0f766e" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="billing_amount" stroke="#2563eb" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </ChartPanel>
          <ChartPanel title="Project Distribution">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={distribution} dataKey="value" nameKey="Project" outerRadius={105} paddingAngle={2}>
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
        <DataTable title="Project Summary" rows={summary} columns={projectColumns} />
        <DataTable title="Project Status" rows={data?.status_summary || []} />
      </div>
    </Guard>
  );
}
