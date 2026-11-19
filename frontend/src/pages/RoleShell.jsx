import { Link, useNavigate } from "react-router-dom";
import { apiRequest, clearApiCache } from "../services/api";
import AccessibilitySettings from "./AccessibilitySettings";
import "./HouseholdDashboard.css";
import "./RoleDashboard.css";

export default function RoleShell({
  role,
  activePage,
  user,
  eyebrow,
  title,
  description,
  beforeLogout,
  children,
}) {
  const navigate = useNavigate();
  const links = role === "menro"
    ? [
      { id: "overview", label: "Overview", icon: "fa-gauge-high", to: "/menro-dashboard" },
      { id: "schedules", label: "Collection Schedules", icon: "fa-calendar-days", to: "/menro-dashboard/schedules" },
      { id: "mrfs", label: "MRF Locations", icon: "fa-map-location-dot", to: "/menro-dashboard/mrfs" },
      { id: "reports", label: "Waste Reports", icon: "fa-clipboard-list", to: "/menro-dashboard/reports" },
    ]
    : [
      { id: "overview", label: "My Overview", icon: "fa-gauge-high", to: "/collector-dashboard" },
      { id: "routes", label: "Assigned Collections", icon: "fa-truck", to: "/collector-dashboard/routes" },
    ];

  async function logout() {
    try {
      if (beforeLogout) await beforeLogout();
      await apiRequest("/logout", { method: "POST" });
    } catch (error) {
      console.error("Logout request failed:", error);
    } finally {
      localStorage.removeItem("wasteroute_token");
      localStorage.removeItem("wasteroute_user");
      clearApiCache();
      navigate("/login");
    }
  }

  const initials = (user?.name || "WasteRoute")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <div className={`wr-dashboard wr-role-dashboard wr-${role}-dashboard`}>
      <aside className="wr-sidebar">
        <Link to={links[0].to} className="wr-brand">
          <span className="wr-brand-mark"><i className={`fa-solid ${role === "menro" ? "fa-leaf" : "fa-truck-fast"}`} /></span>
          <span><b>Waste<span>Route</span></b><small>{role === "menro" ? "MENRO CONTROL CENTER" : "COLLECTOR FIELD PORTAL"}</small></span>
        </Link>
        <div className="wr-side-caption">OPERATIONS</div>
        <nav className="wr-nav" aria-label={`${role} navigation`}>
          {links.map((link) => {
            const active = activePage === link.id;
            return (
              <Link
                key={link.id}
                to={link.to}
                className={`wr-nav-link${active ? " is-active" : ""}`}
                aria-current={active ? "page" : undefined}
              >
                <i className={`fa-solid ${link.icon}`} />{link.label}
                {active && <span className="wr-nav-dot" />}
              </Link>
            );
          })}
        </nav>
        <div className="wr-sidebar-bottom">
          <div className="wr-side-tip"><span>{role === "menro" ? "🌿" : "🚛"}</span><b>{role === "menro" ? "Lead a cleaner Roxas." : "Every pickup makes a difference."}</b><p>{role === "menro" ? "Keep local waste services coordinated and on track." : "Keep your route updated for your community."}</p></div>
          <button type="button" className="wr-logout" onClick={logout}><i className="fa-solid fa-arrow-right-from-bracket" /> Sign out</button>
        </div>
      </aside>
      <main className="wr-main">
        <header className="wr-topbar">
          <div><div className="wr-eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>
          <div className="wr-topbar-actions">
            <AccessibilitySettings />
            <div className="wr-account"><div className="wr-avatar">{initials}</div><div><b>{user?.name}</b><small>{role === "menro" ? "MENRO Administrator" : "Waste Collector"}</small></div><span className="wr-online" /></div>
          </div>
        </header>
        {children}
        <footer className="wr-footer"><span>♻ WasteRoute <b>·</b> LGU Roxas, Oriental Mindoro</span><span>ONE COMMUNITY. A GREENER FUTURE.</span></footer>
      </main>
    </div>
  );
}
