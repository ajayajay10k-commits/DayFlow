import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  BarChart3,
  Bot,
  CalendarDays,
  CheckSquare,
  LayoutDashboard,
  Sparkles,
  LogOut,
  Gift,
  Menu,
  Settings,
  X,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { useRewards } from "../context/RewardsContext";

const links = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/habits", label: "My Habits", icon: CheckSquare },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/assistant", label: "AI Assistant", icon: Bot },
  { to: "/studio", label: "Habit Studio", icon: Sparkles },
  { to: "/rewards", label: "Rewards", icon: Gift },
  { to: "/settings", label: "Settings", icon: Settings },
];

export default function Sidebar() {
  const [open, setOpen] = useState(false);
  const { user, isGuest, logout: logoutUser } = useApp();
  const navigate = useNavigate();
  const { rewards } = useRewards();

  const logout = () => {
    logoutUser();
    navigate("/login");
  };

  return (
    <>
      <button
        className="mobile-menu-button"
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open navigation"
      >
        <Menu size={20} />
      </button>

      {open && (
        <button
          className="sidebar-backdrop"
          type="button"
          aria-label="Close navigation"
          onClick={() => setOpen(false)}
        />
      )}

      <aside className={`sidebar ${open ? "open" : ""}`}>
        <div className="sidebar-logo">
          <div className="logo-icon"><img src="/favicon.png" alt="DayFlow" /></div>
          <h2>DayFlow</h2>
          <button
            className="sidebar-close"
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <div className="sidebar-section">
          <p className="sidebar-label">WORKSPACE</p>
          <nav className="sidebar-menu">
            {links.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `sidebar-link ${isActive ? "active" : ""}`
                }
                onClick={() => setOpen(false)}
              >
                <Icon size={17} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="sidebar-bottom">
          <div className="sidebar-upgrade">
            <div className="upgrade-icon">✦</div>
            <h3>Stay Consistent!</h3>
            <p>Small habits create big changes.</p>
          </div>
          <div className="sidebar-profile">
            <div className="profile-avatar">
              {(isGuest ? "Guest" : user?.name || "DayFlow User").charAt(0).toUpperCase()}
            </div>
            <div className="profile-copy">
              <h4>{isGuest ? "Guest workspace" : user?.name || "DayFlow User"} {rewards?.equipped?.badge && <span aria-label={rewards.equipped.badge === "trophy-legend" ? "Legend trophy" : "Spark badge"}>{rewards.equipped.badge === "trophy-legend" ? "🏆" : "✦"}</span>}</h4>
              <p>
                {isGuest
                  ? "Login / Sign Up to save new progress"
                  : user?.email || "Personal workspace"}
              </p>
            </div>
            <button
              type="button"
              onClick={logout}
              aria-label={isGuest ? "Exit guest mode" : "Logout"}
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      <nav className="mobile-bottom-nav" aria-label="Primary navigation">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `mobile-bottom-link ${isActive ? "active" : ""}`
            }
            aria-label={label}
          >
            <Icon size={20} />
            <span>{label === "AI Assistant" ? "Coach" : label === "My Habits" ? "Habits" : label === "Habit Studio" ? "Studio" : label}</span>
          </NavLink>
        ))}
      </nav>
    </>
  );
}
