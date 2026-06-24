import { useEffect, useState } from "react";
import EmptyState from "../components/EmptyState.jsx";
import LoadingState from "../components/LoadingState.jsx";
import { apiErrorMessage, getSummary } from "../services/api.js";
import { useActiveUpload } from "./pageUtils.js";

export function useSummary(endpoint, loadingLabel) {
  const uploadId = useActiveUpload();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(Boolean(uploadId));

  useEffect(() => {
    if (!uploadId) return;
    setLoading(true);
    setError("");
    getSummary(uploadId, endpoint)
      .then(setData)
      .catch((err) => setError(apiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [endpoint, uploadId]);

  function Guard({ children }) {
    if (!uploadId) return <EmptyState />;
    if (loading) return <LoadingState label={loadingLabel} />;
    return children;
  }

  return { uploadId, data, error, Guard };
}
