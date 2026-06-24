import { LayoutDashboard, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import LoadingState from "../components/LoadingState.jsx";
import PageHeader from "../components/PageHeader.jsx";
import { apiErrorMessage, getUploads } from "../services/api.js";

export default function HistoryPage() {
  const [uploads, setUploads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadUploads() {
    setLoading(true);
    setError("");
    try {
      setUploads(await getUploads());
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUploads();
  }, []);

  if (loading) return <LoadingState label="Loading uploads" />;

  return (
    <>
      <PageHeader
        title="Upload History"
        subtitle="Files and generated reports stored for the signed-in user."
        actions={
          <button
            type="button"
            onClick={loadUploads}
            className="focus-ring inline-flex h-10 items-center gap-2 rounded-md border border-line bg-white px-3 text-sm font-semibold hover:bg-slate-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        }
      />
      {error && <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
      <section className="overflow-hidden rounded-md border border-line bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">File</th>
                <th className="px-4 py-3">Upload date</th>
                <th className="px-4 py-3">Uploaded by</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Reports</th>
              </tr>
            </thead>
            <tbody>
              {uploads.map((upload) => (
                <tr key={upload.upload_id} className="border-t border-line">
                  <td className="px-4 py-3 font-medium text-slate-900">{upload.file_name}</td>
                  <td className="px-4 py-3 text-slate-600">{new Date(upload.upload_date).toLocaleString()}</td>
                  <td className="px-4 py-3 text-slate-600">{upload.uploaded_by}</td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">{upload.status}</span>
                  </td>
                  <td className="px-4 py-3">
                    {upload.status === "completed" ? (
                      <Link
                        to={`/dashboard/${upload.upload_id}`}
                        onClick={() => localStorage.setItem("pad_current_upload", upload.upload_id)}
                        className="focus-ring inline-flex h-9 items-center gap-2 rounded-md bg-teal-600 px-3 text-sm font-semibold text-white hover:bg-teal-700"
                      >
                        <LayoutDashboard size={16} />
                        Open
                      </Link>
                    ) : (
                      <span className="text-slate-500">{upload.error || "Unavailable"}</span>
                    )}
                  </td>
                </tr>
              ))}
              {!uploads.length && (
                <tr>
                  <td colSpan="5" className="px-4 py-10 text-center text-slate-500">
                    No uploads found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
