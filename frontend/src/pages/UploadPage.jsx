import { FileSpreadsheet, UploadCloud } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import PageHeader from "../components/PageHeader.jsx";
import { apiErrorMessage, uploadExcel } from "../services/api.js";

export default function UploadPage() {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (!file) return;
    setError("");
    setStatus("");
    setLoading(true);
    setProgress(0);
    try {
      const result = await uploadExcel(file, (progressEvent) => {
        if (progressEvent.total) setProgress(Math.round((progressEvent.loaded * 100) / progressEvent.total));
      });
      localStorage.setItem("pad_current_upload", result.upload_id);
      setStatus(result.message);
      navigate(`/dashboard/${result.upload_id}`);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageHeader title="Upload Excel" subtitle="Create a processed analytics dataset from an .xlsx workbook." />
      <form onSubmit={submit} className="grid gap-4 rounded-md border border-line bg-white p-5 shadow-sm">
        {error && <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
        {status && <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{status}</div>}
        <label className="grid cursor-pointer place-items-center gap-3 rounded-md border border-dashed border-slate-300 bg-slate-50 p-8 text-center hover:bg-white">
          <FileSpreadsheet className="text-teal-600" size={34} />
          <span className="text-sm font-semibold text-slate-800">{file?.name || "Select .xlsx file"}</span>
          <input
            className="sr-only"
            type="file"
            accept=".xlsx"
            onChange={(event) => setFile(event.target.files?.[0] || null)}
          />
        </label>
        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full bg-teal-600 transition-all" style={{ width: `${progress}%` }} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-slate-500">Required columns are validated by the API before reports are saved.</div>
          <button
            type="submit"
            disabled={!file || loading}
            className="focus-ring inline-flex h-11 items-center justify-center gap-2 rounded-md bg-teal-600 px-4 text-sm font-semibold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <UploadCloud size={18} />
            {loading ? "Processing" : "Upload"}
          </button>
        </div>
      </form>
    </>
  );
}
