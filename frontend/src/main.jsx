import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { useLocation } from "react-router-dom";
import Home from "./pages/Home";
import { lazy, Suspense } from "react";
import LoadErrorBoundary from "./components/LoadErrorBoundary";
import "./styles/global.css";

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch((error) => {
      console.warn("DayFlow offline support could not start", error);
    });
  });
}

const AppRuntime = lazy(() => import("./AppRuntime"));

function Site() {
  const { pathname } = useLocation();
  return pathname === "/" ? <Home /> : <Suspense fallback={<p role="status">Loading DayFlow…</p>}><AppRuntime /></Suspense>;
}

const root = document.getElementById("root");
const site = (
  <React.StrictMode>
    <BrowserRouter>
      <LoadErrorBoundary><Site /></LoadErrorBoundary>
    </BrowserRouter>
  </React.StrictMode>
);

if (window.location.pathname === "/" && root?.querySelector(".public-home")) {
  ReactDOM.hydrateRoot(root, site);
} else if (root) {
  ReactDOM.createRoot(root).render(site);
} else {
  console.error("DayFlow startup failed: root element #root was not found.");
}
