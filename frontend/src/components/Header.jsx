import { Bell, Download, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";

export default function Header({ title, breadcrumb = "Workspace" }) {
  const { user } = useApp();
  const navigate = useNavigate();
  const [installPrompt, setInstallPrompt] = useState(null);
  const [showInstallHelp, setShowInstallHelp] = useState(false);
  const [installed, setInstalled] = useState(() => window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true);
  useEffect(() => {
    const onPrompt = (event) => { event.preventDefault(); setInstallPrompt(event); };
    const onInstalled = () => { setInstalled(true); setInstallPrompt(null); setShowInstallHelp(false); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);
  const install = async () => {
    if (!installPrompt) { setShowInstallHelp((visible) => !visible); return; }
    await installPrompt.prompt();
    const result = await installPrompt.userChoice;
    if (result?.outcome === "accepted") setInstalled(true);
    setInstallPrompt(null);
  };
  return (
    <header className="topbar">
      <span className="breadcrumb"><span>{breadcrumb}</span><span className="breadcrumb-divider" aria-hidden="true">/</span><strong>{title}</strong></span>
      <div className="topbar-right">
        {!installed && <div className="install-app-wrap">
          <button className="install-app-button" type="button" onClick={install} aria-expanded={showInstallHelp}>
            <Download size={16} /> <span>Install app</span>
          </button>
          {showInstallHelp && <div className="install-app-help" role="dialog" aria-label="Install DayFlow">
            <button type="button" className="install-help-close" onClick={() => setShowInstallHelp(false)} aria-label="Close install help"><X size={15}/></button>
            <strong>Use DayFlow like an app</strong>
            <p>Android or desktop: open your browser menu and choose <b>Install app</b> or <b>Add to Home screen</b>.</p>
            <p>iPhone: tap <b>Share</b>, then <b>Add to Home Screen</b>.</p>
          </div>}
        </div>}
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
