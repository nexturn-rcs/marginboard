import { RotateCcw } from "lucide-react";

const fields = [
  { key: "project", label: "Project", source: "projects" },
  { key: "resource", label: "Resource", source: "resources" },
  { key: "account", label: "Account", source: "accounts" },
  { key: "month", label: "Month", source: "months" },
  { key: "quarter", label: "Quarter", source: "quarters" },
  { key: "year", label: "Year", source: "years" },
  { key: "status", label: "Status", source: "statuses" },
];

export const emptyFilters = {
  project: "",
  resource: "",
  account: "",
  month: "",
  quarter: "",
  year: "",
  status: "",
};

export default function FilterBar({ options = {}, filters, onChange }) {
  function update(key, value) {
    onChange({ ...filters, [key]: value });
  }

  return (
    <section className="rounded-md border border-line bg-white p-4 shadow-sm">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8">
        {fields.map((field) => (
          <label key={field.key} className="grid gap-1 text-sm">
            <span className="font-medium text-slate-600">{field.label}</span>
            <select
              className="focus-ring h-10 min-w-0 rounded-md border border-line bg-white px-3 text-sm"
              value={filters[field.key] || ""}
              onChange={(event) => update(field.key, event.target.value)}
            >
              <option value="">All</option>
              {(options[field.source] || []).map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
        ))}
        <button
          type="button"
          onClick={() => onChange(emptyFilters)}
          className="focus-ring mt-6 inline-flex h-10 items-center justify-center gap-2 rounded-md border border-line bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RotateCcw size={16} />
          Reset
        </button>
      </div>
    </section>
  );
}
