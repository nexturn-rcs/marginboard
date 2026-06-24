import { Link } from "react-router-dom";

export default function EmptyState({ title = "No upload selected", actionLabel = "Open upload history", to = "/history" }) {
  return (
    <section className="flex min-h-72 flex-col items-center justify-center rounded-md border border-dashed border-line bg-white p-8 text-center">
      <h1 className="text-xl font-semibold text-slate-950">{title}</h1>
      <Link
        to={to}
        className="focus-ring mt-4 inline-flex h-10 items-center justify-center rounded-md bg-teal-600 px-4 text-sm font-semibold text-white hover:bg-teal-700"
      >
        {actionLabel}
      </Link>
    </section>
  );
}
