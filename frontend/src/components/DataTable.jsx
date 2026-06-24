import { ArrowDownUp, Search } from "lucide-react";
import { useMemo, useState } from "react";

function formatValue(value) {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return Number.isInteger(value) ? value.toLocaleString() : value.toLocaleString(undefined, { maximumFractionDigits: 2 });
  return String(value);
}

export default function DataTable({ title, rows = [], columns }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState({ key: null, direction: "asc" });

  const tableColumns = useMemo(() => {
    if (columns?.length) return columns;
    const first = rows[0] || {};
    return Object.keys(first).map((key) => ({ key, label: key.replaceAll("_", " ") }));
  }, [columns, rows]);

  const visibleRows = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    let filtered = rows;
    if (normalizedQuery) {
      filtered = rows.filter((row) =>
        tableColumns.some((column) => String(row[column.key] ?? "").toLowerCase().includes(normalizedQuery))
      );
    }
    if (!sort.key) return filtered;
    return [...filtered].sort((a, b) => {
      const left = a[sort.key];
      const right = b[sort.key];
      const direction = sort.direction === "asc" ? 1 : -1;
      if (typeof left === "number" && typeof right === "number") return (left - right) * direction;
      return String(left ?? "").localeCompare(String(right ?? "")) * direction;
    });
  }, [query, rows, sort, tableColumns]);

  function toggleSort(key) {
    setSort((current) => ({
      key,
      direction: current.key === key && current.direction === "asc" ? "desc" : "asc",
    }));
  }

  return (
    <section className="rounded-md border border-line bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4">
        <h2 className="text-base font-semibold text-slate-950">{title}</h2>
        <label className="relative block min-w-56">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          <input
            className="focus-ring h-10 w-full rounded-md border border-line bg-white pl-9 pr-3 text-sm"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search table"
          />
        </label>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              {tableColumns.map((column) => (
                <th key={column.key} className="border-b border-line px-4 py-3 font-semibold">
                  <button
                    type="button"
                    onClick={() => toggleSort(column.key)}
                    className="inline-flex items-center gap-2 text-left"
                  >
                    <span>{column.label}</span>
                    <ArrowDownUp size={14} className="text-slate-400" />
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleRows.length ? (
              visibleRows.map((row, index) => (
                <tr key={`${index}-${JSON.stringify(row).slice(0, 40)}`} className="border-b border-slate-100 hover:bg-slate-50">
                  {tableColumns.map((column) => (
                    <td key={column.key} className="px-4 py-3 text-slate-700">
                      {formatValue(row[column.key])}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td className="px-4 py-8 text-center text-slate-500" colSpan={tableColumns.length || 1}>
                  No rows available
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
