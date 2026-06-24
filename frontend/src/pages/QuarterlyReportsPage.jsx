import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import ChartPanel from "../components/ChartPanel.jsx";
import DataTable from "../components/DataTable.jsx";
import PageHeader from "../components/PageHeader.jsx";
import { useSummary } from "./useSummary.jsx";

const quarterlyColumns = [
  { key: "Quarter", label: "Quarter" },
  { key: "effort_hours", label: "Effort Hours" },
  { key: "cost", label: "Cost" },
  { key: "billing_amount", label: "Billing" },
  { key: "project_count", label: "Projects" },
  { key: "resource_count", label: "Resources" },
  { key: "account_count", label: "Accounts" },
];

export default function QuarterlyReportsPage() {
  const { data, error, Guard } = useSummary("quarterly-summary", "Loading quarterly reports");
  const rows = data?.summary || [];

  return (
    <Guard>
      <PageHeader title="Quarterly Reports" subtitle="Quarterly effort, cost, billing, projects, and accounts." />
      {error && <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
      <div className="grid gap-4">
        <section className="grid gap-4 xl:grid-cols-3">
          <ChartPanel title="Quarterly Effort">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="Quarter" tick={{ fontSize: 12 }} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="effort_hours" fill="#0f766e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartPanel>
          <ChartPanel title="Quarterly Cost">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="Quarter" tick={{ fontSize: 12 }} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="cost" fill="#d97706" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartPanel>
          <ChartPanel title="Quarterly Billing">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={rows}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="Quarter" tick={{ fontSize: 12 }} />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="billing_amount" stroke="#2563eb" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </ChartPanel>
        </section>
        <DataTable title="Quarter-wise Summary" rows={rows} columns={quarterlyColumns} />
      </div>
    </Guard>
  );
}
