import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import ChartPanel from "../components/ChartPanel.jsx";
import DataTable from "../components/DataTable.jsx";
import PageHeader from "../components/PageHeader.jsx";
import { useSummary } from "./useSummary.jsx";

const monthlyColumns = [
  { key: "Month", label: "Month" },
  { key: "Month Name", label: "Month Name" },
  { key: "effort_hours", label: "Effort Hours" },
  { key: "cost", label: "Cost" },
  { key: "billing_amount", label: "Billing" },
  { key: "project_count", label: "Projects" },
  { key: "resource_count", label: "Resources" },
  { key: "account_count", label: "Accounts" },
];

export default function MonthlyReportsPage() {
  const { data, error, Guard } = useSummary("monthly-summary", "Loading monthly reports");
  const rows = data?.summary || [];

  return (
    <Guard>
      <PageHeader title="Monthly Reports" subtitle="Monthly effort, cost, billing, projects, and resources." />
      {error && <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
      <div className="grid gap-4">
        <section className="grid gap-4 xl:grid-cols-3">
          <ChartPanel title="Monthly Effort">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={rows}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="Month Name" tick={{ fontSize: 12 }} />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="effort_hours" stroke="#0f766e" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </ChartPanel>
          <ChartPanel title="Monthly Cost">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={rows}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="Month Name" tick={{ fontSize: 12 }} />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="cost" stroke="#d97706" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </ChartPanel>
          <ChartPanel title="Monthly Billing">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={rows}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="Month Name" tick={{ fontSize: 12 }} />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="billing_amount" stroke="#2563eb" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </ChartPanel>
        </section>
        <DataTable title="Month-wise Summary" rows={rows} columns={monthlyColumns} />
      </div>
    </Guard>
  );
}
