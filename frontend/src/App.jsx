import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import Login from "./pages/Login";
import { useApp } from "./context/AppContext";

const Dashboard = lazy(() => import("./pages/Dashboard"));
const Habits = lazy(() => import("./pages/Habits"));
const Calendar = lazy(() => import("./pages/Calendar"));
const Analytics = lazy(() => import("./pages/Analytics"));
const Settings = lazy(() => import("./pages/Settings"));
const Assistant = lazy(() => import("./pages/Assistant"));
const Register = lazy(() => import("./pages/Register"));

function PageLoading() {
  return (
    <main className="main-content page-loading" aria-busy="true">
      <div className="topbar">
        <span className="skeleton skeleton-short" />
        <span className="skeleton skeleton-avatar" />
      </div>
      <div className="dashboard-content">
        <span className="skeleton skeleton-title" />
        <span className="skeleton skeleton-copy" />
        <div className="skeleton-grid">
          {Array.from({ length: 4 }, (_, index) => (
            <span className="skeleton skeleton-card" key={index} />
          ))}
        </div>
      </div>
    </main>
  );
}

function AuthPendingPage() {
  return (
    <main className="main-content page-loading" aria-busy="true">
      <div className="topbar">
        <span className="skeleton skeleton-short" />
        <span className="skeleton skeleton-avatar" />
      </div>
      <div className="dashboard-content">
        <span className="skeleton skeleton-title" />
        <span className="skeleton skeleton-copy" />
        <div className="skeleton-grid">
          {Array.from({ length: 4 }, (_, index) => (
            <span className="skeleton skeleton-card" key={index} />
          ))}
        </div>
      </div>
    </main>
  );
}

function ProtectedLayout() {
  return (
    <div className="app-container">
      <Sidebar />
      <Suspense fallback={<PageLoading />}>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/habits" element={<Habits />} />
          <Route path="/calendar" element={<Calendar />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/assistant" element={<Assistant />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Suspense>
    </div>
  );
}

function App() {
  const { authStatus, isGuest } = useApp();

  if (authStatus === "loading") return <AuthPendingPage />;

  return (
    <Suspense fallback={<PageLoading />}>
      <Routes>
        <Route
          path="/login"
          element={
            authStatus === "authenticated" || isGuest
              ? <Navigate to="/dashboard" replace />
              : <Login />
          }
        />
        <Route
          path="/register"
          element={
            authStatus === "authenticated" || isGuest
              ? <Navigate to="/dashboard" replace />
              : <Register />
          }
        />
        <Route
          path="/*"
          element={
            authStatus === "authenticated" || isGuest
              ? <ProtectedLayout />
              : <Navigate to="/login" replace />
          }
        />
      </Routes>
    </Suspense>
  );
}

export default App;
