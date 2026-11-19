import { Link, useNavigate } from "react-router-dom";
import { apiRequest, clearApiCache } from "../services/api";
import useRoxasBarangays from "./useRoxasBarangays";
import "./HouseholdDashboard.css";
import AccessibilitySettings from "./AccessibilitySettings";

const navigation = [
  { id: "dashboard", label: "Dashboard", icon: "fa-house", to: "/household-dashboard" },
  { id: "schedule", label: "Collection Schedule", icon: "fa-calendar-days", to: "/household-schedule" },
  { id: "segregation", label: "Waste Segregation", icon: "fa-recycle", to: "/household-segregation" },
  { id: "mrf", label: "MRF Explorer", icon: "fa-map-location-dot", to: "/household-mrf" },
  { id: "reports", label: "Waste Reports", icon: "fa-clipboard-list", to: "/household-reports" },
  { id: "profile", label: "My Profile", icon: "fa-user", to: "/household-profile" },
];

export default function HouseholdShell({
  activePage,
  user,
  household,
  eyebrow,
  title,
  description,
  children,
}) {
  const navigate = useNavigate();
  const { barangays, loading: barangaysLoading, error: barangaysError } = useRoxasBarangays();
  const householdName =
    household?.name || household?.household_name || user?.name || "Household";
  const initials = householdName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  const legacyBarangay = household?.barangay
    && !barangaysLoading
    && !barangaysError
    && !barangays.includes(household.barangay);

  async function logout() {
    try {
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

  return (
    <div className="wr-dashboard">
      <aside className="wr-sidebar">
        <Link to="/household-dashboard" className="wr-brand">
          <span className="wr-brand-mark"><i className="fa-solid fa-leaf" /></span>
          <span><b>Waste<span>Route</span></b><small>HOUSEHOLD ECO-PORTAL</small></span>
        </Link>
        <div className="wr-side-caption">YOUR SPACE</div>
        <nav className="wr-nav" aria-label="Household navigation">
          {navigation.map((item) => {
            const active = activePage === item.id;
            return (
              <Link
                key={item.id}
                to={item.to}
                className={`wr-nav-link${active ? " is-active" : ""}`}
                aria-current={active ? "page" : undefined}
              >
                <i className={`fa-solid ${item.icon}`} />{item.label}
                {active && <span className="wr-nav-dot" />}
              </Link>
            );
          })}
        </nav>
        <div className="wr-sidebar-bottom">
          <div className="wr-side-tip"><span>🌱</span><b>Every little action counts.</b><p>Keep your community clean, one habit at a time.</p></div>
          <button type="button" className="wr-logout" onClick={logout}><i className="fa-solid fa-arrow-right-from-bracket" /> Sign out</button>
        </div>
      </aside>

      <main className="wr-main">
        <header className="wr-topbar">
          <div>
            <div className="wr-eyebrow">{eyebrow}</div>
            <h1>{title}</h1>
            <p>{description}</p>
          </div>
          <div className="wr-topbar-actions">
            <AccessibilitySettings />
            <div className="wr-account">
              <div className="wr-avatar">{initials || "H"}</div>
              <div><b>{householdName}</b><small>Household Explorer</small></div>
              <span className="wr-online" />
            </div>
          </div>
        </header>
        {legacyBarangay && (
          <div className="wr-legacy-barangay" role="status">
            <i className="fa-solid fa-location-dot" />
            Your saved barangay, “{household.barangay}”, is not in Roxas’s current official list. Update it in <Link to="/household-profile">My Profile</Link> so you receive the correct collection schedule.
          </div>
        )}
        {children}
        <footer className="wr-footer"><span>♻ WasteRoute <b>·</b> LGU Roxas, Oriental Mindoro</span><span>ONE COMMUNITY. A GREENER FUTURE.</span></footer>
      </main>
    </div>
  );
}
