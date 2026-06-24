import { FileDown, FileSpreadsheet, FileText } from "lucide-react";
import { useEffect, useState } from "react";
import EmptyState from "../components/EmptyState.jsx";
import FilterBar, { emptyFilters } from "../components/FilterBar.jsx";
import PageHeader from "../components/PageHeader.jsx";
import { apiErrorMessage, downloadReport, getFilterOptions } from "../services/api.js";
import { useActiveUpload } from "./pageUtils.js";

export default function ExportPage() {
  const uploadId = useActiveUpload();
  const [filters, setFilters] = useState(emptyFilters);
  const [options, setOptions] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  useEffect(() => {
    if (!uploadId) return;
    getFilterOptions(uploadId)
      .then(setOptions)
      .catch((err) => setError(apiErrorMessage(err)));
  }, [uploadId]);

  async function exportFile(type) {
    setBusy(type);
    setError("");
    try {
      await downloadReport(uploadId, type, filters);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setBusy("");
    }
  }

  if (!uploadId) return <EmptyState />;

  return (
    <>
      <PageHeader title="Export" subtitle="Download filtered analytics reports and processed data." />
      {error && <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
      <div className="grid gap-4">
        <FilterBar options={options} filters={filters} onChange={setFilters} />
        <section className="grid gap-4 md:grid-cols-3">
          <button
            type="button"
            onClick={() => exportFile("export-excel")}
            disabled={Boolean(busy)}
            className="focus-ring flex min-h-28 items-center justify-center gap-3 rounded-md border border-line bg-white p-4 text-sm font-semibold text-slate-800 shadow-sm hover:bg-slate-50 disabled:opacity-60"
          >
            <FileSpreadsheet className="text-teal-600" size={24} />
            {busy === "export-excel" ? "Preparing Excel" : "Excel Report"}
          </button>
          <button
            type="button"
            onClick={() => exportFile("export-pdf")}
            disabled={Boolean(busy)}
            className="focus-ring flex min-h-28 items-center justify-center gap-3 rounded-md border border-line bg-white p-4 text-sm font-semibold text-slate-800 shadow-sm hover:bg-slate-50 disabled:opacity-60"
          >
            <FileText className="text-blue-600" size={24} />
            {busy === "export-pdf" ? "Preparing PDF" : "PDF Report"}
          </button>
          <button
            type="button"
            onClick={() => exportFile("export-csv")}
            disabled={Boolean(busy)}
            className="focus-ring flex min-h-28 items-center justify-center gap-3 rounded-md border border-line bg-white p-4 text-sm font-semibold text-slate-800 shadow-sm hover:bg-slate-50 disabled:opacity-60"
          >
            <FileDown className="text-amber-600" size={24} />
            {busy === "export-csv" ? "Preparing CSV" : "Processed CSV"}
          </button>
        </section>
      </div>
    </>
  );
}
