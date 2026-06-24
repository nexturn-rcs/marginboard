import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import ChartPanel from "../components/ChartPanel.jsx";
import DataTable from "../components/DataTable.jsx";
import PageHeader from "../components/PageHeader.jsx";
import { aggregateBy, resourceColumns } from "./pageUtils.js";
import { useSummary } from "./useSummary.jsx";

export default function ResourceAnalyticsPage() {
  const { data, error, Guard } = useSummary("resource-summary", "Loading resource analytics");
  const summary = data?.summary || [];
  const monthly = aggregateBy(data?.monthly_effort || [], "Month Name", ["effort_hours"]);

  return (
    <Guard>
      <PageHeader title="Resource Analytics" subtitle="Resource utilization, allocation, cost, and monthly effort." />
      {error && <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
      <div className="grid gap-4">
        <section className="grid gap-4 xl:grid-cols-2">
          <ChartPanel title="Resource Utilization">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="Resource" tick={{ fontSize: 12 }} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="utilization" fill="#0f766e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartPanel>
          <ChartPanel title="Monthly Resource Effort">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="Month Name" tick={{ fontSize: 12 }} />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="effort_hours" stroke="#2563eb" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </ChartPanel>
        </section>
        <DataTable title="Resource Summary" rows={summary} columns={resourceColumns} />
        <DataTable title="Resource Allocation" rows={data?.allocation || []} />
        <section className="grid gap-4 xl:grid-cols-2">
          <DataTable title="Underutilized Resources" rows={data?.underutilized || []} columns={resourceColumns} />
          <DataTable title="Overallocated Resources" rows={data?.overallocated || []} columns={resourceColumns} />
        </section>
      </div>
    </Guard>
  );
}
