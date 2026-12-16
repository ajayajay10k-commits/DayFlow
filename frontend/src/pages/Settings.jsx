import { useEffect, useState } from "react";
import { LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Header from "../components/Header";
import { useApp } from "../context/AppContext";

export default function Settings() {
  const { user, saveUser, updateProfile, theme, notifications, settings, saveSettings, remoteMode } = useApp();
  const navigate = useNavigate();
  const [profile, setProfile] = useState({
    name: user?.name || "",
    email: user?.email || "",
  });
  const [saved, setSaved] = useState(false);
  const [preferences, setPreferences] = useState({
    timezone: settings.timezone,
    weekStartsOn: settings.weekStartsOn,
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setProfile({ name: user?.name || "", email: user?.email || "" });
  }, [user?.name, user?.email]);

  useEffect(() => {
    setPreferences({ timezone: settings.timezone, weekStartsOn: settings.weekStartsOn });
  }, [settings.timezone, settings.weekStartsOn]);

  const persistSettings = async (updates) => {
    setError("");
    try {
      await saveSettings(updates);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <main className="main-content">
      <Header title="Settings" />
      <div className="dashboard-content">
        {error && <div className="form-error" role="alert">{error}</div>}
        <section className="page-heading">
          <div>
            <p className="date-label">PREFERENCES</p>
            <h1>Settings</h1>
            <p>Personalize DayFlow and manage your account.</p>
          </div>
        </section>

        <div className="settings-layout">
          <section className="settings-card">
            <h2>Appearance</h2>
            <p>Choose how DayFlow looks on this device.</p>
            <div className="theme-options">
              <button
                type="button"
                className={theme === "light" ? "active" : ""}
                onClick={() => void persistSettings({ theme: "light" })}
              >
                <span className="theme-preview light-preview">☀</span>
                Light
              </button>
              <button
                type="button"
                className={theme === "dark" ? "active" : ""}
                onClick={() => void persistSettings({ theme: "dark" })}
              >
                <span className="theme-preview dark-preview">☾</span>
                Dark
              </button>
            </div>
          </section>

          <section className="settings-card">
            <h2>Profile</h2>
            <form
              className="settings-form"
              onSubmit={(event) => {
                event.preventDefault();
                setError("");
                setSaving(true);
                updateProfile(profile)
                  .then(() => {
                    setSaved(true);
                    window.setTimeout(() => setSaved(false), 1800);
                  })
                  .catch((requestError) => setError(requestError.message))
                  .finally(() => setSaving(false));
              }}
            >
              <label>Name<input value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} maxLength={100} required /></label>
              <label>Email<input type="email" value={profile.email} onChange={(event) => setProfile({ ...profile, email: event.target.value })} required /></label>
              <button type="submit" className="primary-button" disabled={saving}>{saved ? "Saved" : saving ? "Saving..." : "Save profile"}</button>
            </form>
          </section>

          <section className="settings-card">
            <h2>Notifications</h2>
            {!remoteMode && <p>These preferences are saved on this device when the API is disconnected.</p>}
            <label className="toggle-row">
              <span><strong>Daily reminder</strong><small>Store a daily reminder preference</small></span>
              <input type="checkbox" checked={notifications.dailyReminder} onChange={(event) => void persistSettings({ dailyReminder: event.target.checked })} />
            </label>
            <label className="toggle-row">
              <span><strong>Weekly summary</strong><small>Store a weekly summary preference</small></span>
              <input type="checkbox" checked={notifications.weeklySummary} onChange={(event) => void persistSettings({ weeklySummary: event.target.checked })} />
            </label>
            <label className="toggle-row">
              <span><strong>Browser reminder</strong><small>Store a browser reminder preference</small></span>
              <input type="checkbox" checked={notifications.browserReminder || false} onChange={(event) => void persistSettings({ browserReminder: event.target.checked })} />
            </label>
            <p>Reminder delivery is not configured.</p>
          </section>

          <section className="settings-card">
            <h2>Time and calendar</h2>
            <p>Used for completion dates and analytics.</p>
            <form
              className="settings-form"
              onSubmit={(event) => {
                event.preventDefault();
                void persistSettings({
                  timezone: preferences.timezone.trim(),
                  weekStartsOn: Number(preferences.weekStartsOn),
                });
              }}
            >
              <label>
                Timezone
                <input
                  value={preferences.timezone}
                  onChange={(event) => setPreferences({ ...preferences, timezone: event.target.value })}
                  placeholder="Asia/Kolkata"
                  required
                />
              </label>
              <label>
                Week starts on
                <select
                  value={preferences.weekStartsOn}
                  onChange={(event) => setPreferences({ ...preferences, weekStartsOn: event.target.value })}
                >
                  {["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map((day, index) => (
                    <option key={day} value={index}>{day}</option>
                  ))}
                </select>
              </label>
              <button type="submit" className="primary-button">Save preferences</button>
            </form>
          </section>

          <section className="settings-card danger-card">
            <h2>Account</h2>
            <p>Sign out of DayFlow on this device.</p>
            <button type="button" className="danger-outline-button" onClick={() => { saveUser(null); navigate("/login"); }}>
              <LogOut size={16} /> Logout
            </button>
          </section>
        </div>
      </div>
    </main>
  );
}
