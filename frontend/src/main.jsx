import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { lazy, Suspense } from "react";
import { useLocation } from "react-router-dom";
import Home from "./pages/Home";
import "./styles/global.css";
import "./styles/components.css";
import "./styles/responsive.css";
import "./styles/exerciseHabit.css";
import "./styles/premium.css";
import "./styles/redesign.css";
import "./styles/studio.css";

const AppRuntime = lazy(() => import("./AppRuntime"));

function Site() {
  const { pathname } = useLocation();
  return pathname === "/" ? <Home /> : (
    <Suspense fallback={<p role="status">Loading DayFlow…</p>}>
      <AppRuntime />
    </Suspense>
  );
}

const root = document.getElementById("root");
const site = (
  <React.StrictMode>
    <BrowserRouter>
      <Site />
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
