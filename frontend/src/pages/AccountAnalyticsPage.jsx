import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import ChartPanel from "../components/ChartPanel.jsx";
import DataTable from "../components/DataTable.jsx";
import PageHeader from "../components/PageHeader.jsx";
import { accountColumns, aggregateBy } from "./pageUtils.js";
import { useSummary } from "./useSummary.jsx";

export default function AccountAnalyticsPage() {
  const { data, error, Guard } = useSummary("account-summary", "Loading account analytics");
  const summary = data?.summary || [];
  const monthly = aggregateBy(data?.monthly_trend || [], "Month Name", ["effort_hours", "cost", "billing_amount"]);
  const quarterly = data?.quarterly_trend || [];

  return (
    <Guard>
      <PageHeader title="Account Analytics" subtitle="Account-wise projects, effort, cost, billing, and trends." />
      {error && <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
      <div className="grid gap-4">
        <section className="grid gap-4 xl:grid-cols-2">
          <ChartPanel title="Billing by Account">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="Account" tick={{ fontSize: 12 }} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="billing_amount" fill="#2563eb" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartPanel>
          <ChartPanel title="Account Monthly Trend">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="Month Name" tick={{ fontSize: 12 }} />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="billing_amount" stroke="#0f766e" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="cost" stroke="#d97706" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </ChartPanel>
        </section>
        <DataTable title="Account Summary" rows={summary} columns={accountColumns} />
        <DataTable title="Account Quarterly Trend" rows={quarterly} />
      </div>
    </Guard>
  );
}
