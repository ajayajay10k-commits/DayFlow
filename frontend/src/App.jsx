import { lazy, Suspense } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import { RewardsProvider } from "./context/RewardsContext";
import { WorkspaceProvider } from "./context/WorkspaceContext";
import Login from "./pages/Login";
import Home from "./pages/Home";
import { useApp } from "./context/AppContext";

const Rewards = lazy(() => import("./pages/Rewards"));
const Invite = lazy(() => import("./pages/Invite"));
const Studio = lazy(() => import("./pages/Studio"));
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
  const { user, isGuest } = useApp();
  return (
    <WorkspaceProvider key={isGuest ? "guest" : user?.id || "local"} account={isGuest ? "guest" : user?.id || "local"}>
    <RewardsProvider><div className="app-container">
      <Sidebar />
      <Suspense fallback={<PageLoading />}>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/habits" element={<Habits />} />
          <Route path="/calendar" element={<Calendar />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/assistant" element={<Assistant />} />
          <Route path="/studio" element={<Studio />} />
          <Route path="/rewards" element={<Rewards />} />
          <Route path="/fitness" element={<Navigate to="/habits" replace />} />
          <Route path="/home-workout/*" element={<Navigate to="/habits" replace />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Suspense>
    </div></RewardsProvider>
    </WorkspaceProvider>
  );
}

function App() {
  const { authStatus, isGuest } = useApp();
  const location = useLocation();

  // Keep the public homepage accessible while authentication loads.
  if (authStatus === "loading" && !["/", "/login", "/register"].includes(location.pathname)) {
    return <AuthPendingPage />;
  }

  return (
    <Suspense fallback={<PageLoading />}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/invite/:code" element={<Invite />} />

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

