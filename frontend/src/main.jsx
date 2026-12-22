import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { useLocation } from "react-router-dom";
import Home from "./pages/Home";
import AppRuntime from "./AppRuntime";
import LoadErrorBoundary from "./components/LoadErrorBoundary";
import "./styles/global.css";
import "./styles/components.css";
import "./styles/responsive.css";
import "./styles/exerciseHabit.css";
import "./styles/premium.css";
import "./styles/redesign.css";
import "./styles/studio.css";

function Site() {
  const { pathname } = useLocation();
  return pathname === "/" ? <Home /> : <AppRuntime />;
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
