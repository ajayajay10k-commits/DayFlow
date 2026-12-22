import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { AppProvider } from "./context/AppContext";
import "./styles/global.css";
import "./styles/components.css";
import "./styles/responsive.css";
import "./styles/exerciseHabit.css";
import "./styles/premium.css";
import "./styles/redesign.css";
import "./styles/studio.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <AppProvider>
        <App />
      </AppProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
