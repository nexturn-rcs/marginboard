import { Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "./components/AppLayout.jsx";
import { useAuth } from "./context/AuthContext.jsx";
import AccountAnalyticsPage from "./pages/AccountAnalyticsPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import ExportPage from "./pages/ExportPage.jsx";
import HistoryPage from "./pages/HistoryPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import MonthlyReportsPage from "./pages/MonthlyReportsPage.jsx";
import ProjectAnalyticsPage from "./pages/ProjectAnalyticsPage.jsx";
import QuarterlyReportsPage from "./pages/QuarterlyReportsPage.jsx";
import ResourceAnalyticsPage from "./pages/ResourceAnalyticsPage.jsx";
import UploadPage from "./pages/UploadPage.jsx";

function PrivateRoute({ children }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <PrivateRoute>
            <AppLayout />
          </PrivateRoute>
        }
      >
        <Route index element={<Navigate to="/upload" replace />} />
        <Route path="upload" element={<UploadPage />} />
        <Route path="history" element={<HistoryPage />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="dashboard/:uploadId" element={<DashboardPage />} />
        <Route path="projects" element={<ProjectAnalyticsPage />} />
        <Route path="projects/:uploadId" element={<ProjectAnalyticsPage />} />
        <Route path="resources" element={<ResourceAnalyticsPage />} />
        <Route path="resources/:uploadId" element={<ResourceAnalyticsPage />} />
        <Route path="accounts" element={<AccountAnalyticsPage />} />
        <Route path="accounts/:uploadId" element={<AccountAnalyticsPage />} />
        <Route path="monthly" element={<MonthlyReportsPage />} />
        <Route path="monthly/:uploadId" element={<MonthlyReportsPage />} />
        <Route path="quarterly" element={<QuarterlyReportsPage />} />
        <Route path="quarterly/:uploadId" element={<QuarterlyReportsPage />} />
        <Route path="export" element={<ExportPage />} />
        <Route path="export/:uploadId" element={<ExportPage />} />
      </Route>
    </Routes>
  );
}
