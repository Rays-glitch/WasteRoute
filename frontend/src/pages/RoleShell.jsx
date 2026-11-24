import { Fragment } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest, clearApiCache } from "../services/api";
import AccessibilitySettings from "./AccessibilitySettings";
import "./HouseholdDashboard.css";
import "./RoleDashboard.css";
import "./MobileShell.css";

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
      { id: "schedules", label: "Schedule", icon: "fa-calendar-days", to: "/menro-dashboard/schedules" },
      { id: "mrfs", label: "MRF", icon: "fa-map-location-dot", to: "/menro-dashboard/mrfs" },
      { id: "suggestions", label: "Suggestions", icon: "fa-lightbulb", to: "/menro-dashboard/suggestions" },
      { id: "reports", label: "Reports", icon: "fa-clipboard-list", to: "/menro-dashboard/reports" },
    ]
    : [
      { id: "overview", label: "My Overview", icon: "fa-gauge-high", to: "/collector-dashboard" },
      { id: "routes", label: "My routes", icon: "fa-truck", to: "/collector-dashboard/routes" },
    ];
  const primaryAction = role === "menro"
    ? { id: "schedules", label: "New", icon: "fa-plus", to: "/menro-dashboard/schedules", ariaLabel: "Create a collection schedule" }
    : { id: "routes", label: "Start", icon: "fa-play", to: "/collector-dashboard/routes", ariaLabel: "Open assigned routes and start a collection" };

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
          {links.map((link, index) => {
            const active = activePage === link.id;
            return (
              <Fragment key={link.id}>
                {index === (role === "menro" ? 2 : 1) && (
                  <Link
                    to={primaryAction.to}
                    className={`wr-nav-cta${activePage === primaryAction.id ? " is-active" : ""}`}
                    aria-label={primaryAction.ariaLabel}
                    aria-current={activePage === primaryAction.id ? "page" : undefined}
                  >
                    <i className={`fa-solid ${primaryAction.icon}`} aria-hidden="true" />
                    <span>{primaryAction.label}</span>
                  </Link>
                )}
                <Link
                  to={link.to}
                  className={`wr-nav-link${active ? " is-active" : ""}`}
                  aria-current={active ? "page" : undefined}
                >
                  <i className={`fa-solid ${link.icon}`} />{link.label}
                  {active && <span className="wr-nav-dot" />}
                </Link>
              </Fragment>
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
            <button type="button" className="wr-mobile-logout" onClick={logout} aria-label="Sign out"><i className="fa-solid fa-arrow-right-from-bracket" /></button>
          </div>
        </header>
        {children}
        <footer className="wr-footer"><span>♻ WasteRoute <b>·</b> LGU Roxas, Oriental Mindoro</span><span>ONE COMMUNITY. A GREENER FUTURE.</span></footer>
      </main>
    </div>
  );
}
