import { Bell } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";

export default function Header({ title, breadcrumb = "Workspace" }) {
  const { user } = useApp();
  const navigate = useNavigate();
  return (
    <header className="topbar">
      <span className="breadcrumb"><span>{breadcrumb}</span><span className="breadcrumb-divider" aria-hidden="true">/</span><strong>{title}</strong></span>
      <div className="topbar-right">
        <button
          className="icon-button"
          type="button"
          aria-label="Manage notification preferences"
          title="Manage notification preferences"
          onClick={() => navigate("/settings")}
        >
          <Bell size={18} />
        </button>
        <button type="button" className="topbar-avatar avatar-settings" onClick={() => navigate("/settings")} aria-label="Open settings" title="Settings">
          {(user?.name || "User").charAt(0).toUpperCase()}
        </button>
      </div>
    </header>
  );
}
