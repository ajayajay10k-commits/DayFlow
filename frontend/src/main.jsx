import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { useLocation } from "react-router-dom";
import Home from "./pages/Home";
<<<<<<< HEAD
import { lazy, Suspense } from "react";
=======
import AppRuntime from "./AppRuntime";
>>>>>>> 5a0bbe9ff8e776d157a1c8fca5c8558316772835
import LoadErrorBoundary from "./components/LoadErrorBoundary";
import "./styles/global.css";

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
