export default function ChartPanel({ title, children, actions }) {
  return (
    <section className="rounded-md border border-line bg-white p-4 shadow-sm">
      <div className="mb-3 flex min-h-8 items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-slate-950">{title}</h2>
        {actions}
      </div>
      <div className="h-72 min-h-72">{children}</div>
    </section>
  );
}
