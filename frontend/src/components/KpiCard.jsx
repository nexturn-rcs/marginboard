export default function KpiCard({ label, value, tone = "slate" }) {
  const toneClass = {
    slate: "border-slate-200 bg-white",
    teal: "border-teal-100 bg-teal-50",
    amber: "border-amber-100 bg-amber-50",
    blue: "border-blue-100 bg-blue-50",
  }[tone];

  return (
    <div className={`rounded-md border p-4 shadow-sm ${toneClass}`}>
      <div className="text-sm font-medium text-slate-500">{label}</div>
      <div className="mt-2 truncate text-2xl font-semibold text-slate-950">{value}</div>
    </div>
  );
}
