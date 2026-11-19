import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../services/api";
import HouseholdShell from "./HouseholdShell";
import LiveCollectorMap from "./LiveCollectorMap";

const missions = [
  { icon: "fa-recycle", type: "DAILY QUEST", title: "Sort your waste", detail: "Separate biodegradable, recyclable, and residual waste.", reward: "+20 XP", link: "/household-segregation", color: "mint" },
  { icon: "fa-calendar-check", type: "COMMUNITY QUEST", title: "Check collection day", detail: "Stay ready for your barangay's next collection.", reward: "+10 XP", link: "/household-schedule", color: "lime" },
  { icon: "fa-map-location-dot", type: "EXPLORATION", title: "Find an MRF nearby", detail: "Discover a proper drop-off point in your area.", reward: "+15 XP", link: "/household-mrf", color: "blue" },
];

function HouseholdDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [household, setHousehold] = useState(null);
  const [dashboard, setDashboard] = useState(null);
  const [nextSchedule, setNextSchedule] = useState(null);
  const [scheduleError, setScheduleError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadDashboard = async () => {
      const token = localStorage.getItem("wasteroute_token");
      if (!token) {
        navigate("/login");
        return;
      }

      try {
        setLoading(true);
        setError("");

        const [userResponse, householdResponse] = await Promise.all([
          apiRequest("/user", { method: "GET" }),
          apiRequest("/household", { method: "GET" }),
        ]);

        if (!active) return;

        const userData = userResponse?.user ?? userResponse?.data?.user ?? userResponse;
        const householdData =
          householdResponse?.data?.household ??
          householdResponse?.household ??
          householdResponse?.data ??
          householdResponse;
        const dashboardData =
          householdResponse?.data?.dashboard ??
          householdResponse?.dashboard ??
          null;

        setUser(userData);
        setHousehold(householdData);
        setDashboard(dashboardData);
      } catch (err) {
        console.error("Failed to load household dashboard:", err);

        if (err?.status === 401 || err?.response?.status === 401) {
          localStorage.removeItem("wasteroute_token");
          localStorage.removeItem("wasteroute_user");
          navigate("/login");
          return;
        }

        if (active) {
          setError(err?.message || "Unable to load your household dashboard. Please try again.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadDashboard();
    return () => {
      active = false;
    };
  }, [navigate]);

  useEffect(() => {
    if (!user) return undefined;
    let active = true;

    async function loadNextSchedule() {
      try {
        const response = await apiRequest("/household/collection-schedules", { cache: false });
        if (!active) return;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const upcoming = (Array.isArray(response?.data) ? response.data : [])
          .filter((schedule) => schedule.status === "scheduled")
          .sort((left, right) => {
            const liveRouteOrder = Number(Boolean(right.collector_location)) - Number(Boolean(left.collector_location));
            if (liveRouteOrder) return liveRouteOrder;
            const leftDate = new Date(`${String(left.collection_date || "").slice(0, 10)}T00:00:00`);
            const rightDate = new Date(`${String(right.collection_date || "").slice(0, 10)}T00:00:00`);
            const leftIsPast = !Number.isNaN(leftDate.getTime()) && leftDate < today;
            const rightIsPast = !Number.isNaN(rightDate.getTime()) && rightDate < today;
            if (leftIsPast !== rightIsPast) return leftIsPast ? 1 : -1;
            return leftIsPast
              ? String(right.collection_date).localeCompare(String(left.collection_date))
              : String(left.collection_date).localeCompare(String(right.collection_date));
          });
        setNextSchedule(upcoming[0] || null);
        setScheduleError("");
      } catch (requestError) {
        if (active) setScheduleError(requestError.message || "Could not load your next collection.");
      }
    }

    loadNextSchedule();
    const timer = window.setInterval(loadNextSchedule, 20_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [user]);

  if (loading) {
    return (
      <div className="wr-state">
        <span className="wr-loader" />
        <p>Preparing your eco-adventure…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="wr-state wr-state-error">
        <div className="wr-state-icon">!</div>
        <h2>Quest paused</h2>
        <p>{error}</p>
        <button onClick={() => window.location.reload()}>Try again</button>
      </div>
    );
  }

  const householdName =
    household?.name || household?.household_name || user?.name || "Household";
  const address = household?.address || user?.address || "Address not available";
  const barangay = household?.barangay || user?.barangay || "Barangay not available";

  const xp = Number(dashboard?.xp ?? household?.xp ?? 0);
  const ecoPoints = Number(dashboard?.eco_points ?? household?.eco_points ?? 0);
  const level = Math.max(1, Number(dashboard?.level ?? household?.level ?? 1));
  const xpNeeded = 100;
  const xpProgress = Math.min(100, Math.max(0, xp % xpNeeded));
  const levelName = level <= 1 ? "Seedling" : level <= 3 ? "Sprout" : level <= 5 ? "Sapling" : "Eco Guardian";
  const nextLevelName = level <= 1 ? "Sprout" : level <= 3 ? "Sapling" : level <= 5 ? "Eco Guardian" : "the next level";

  return (
    <HouseholdShell
      activePage="dashboard"
      user={user}
      household={household}
      eyebrow="YOUR ECO ADVENTURE"
      title="Your eco journey"
      description="Small habits today. A greener Roxas tomorrow."
    >
        {scheduleError && <div className="wr-alert" role="alert"><i className="fa-solid fa-circle-exclamation" />{scheduleError}</div>}
        <section className="wr-hero">
          <div className="wr-hero-copy">
            <span className="wr-pill"><i className="fa-solid fa-seedling" /> YOUR JOURNEY STARTS HERE</span>
            <h2>Hey, {householdName.split(" ")[0]}!<br /><em>Ready to make an impact?</em></h2>
            <p>Complete eco-missions, build greener habits, and help make Roxas a cleaner place to live.</p>
            <Link to="/household-segregation" className="wr-primary">Explore today's quests <i className="fa-solid fa-arrow-right" /></Link>
          </div>
          <div className="wr-hero-art" aria-hidden="true">
            <div className="wr-orbit orbit-one" /><div className="wr-orbit orbit-two" />
            <div className="wr-planet"><i className="fa-solid fa-earth-asia" /></div>
            <span className="wr-art-leaf leaf-one">✦</span><span className="wr-art-leaf leaf-two">✧</span>
            <div className="wr-art-tag"><i className="fa-solid fa-leaf" /> ECO HERO</div>
          </div>
          <div className="wr-hero-foot"><span><i className="fa-solid fa-location-dot" /> {barangay}, Roxas</span><span>LET'S GROW TOGETHER <i className="fa-solid fa-arrow-trend-up" /></span></div>
        </section>

        <section className="wr-level-panel">
          <div className="wr-level-badge"><i className="fa-solid fa-seedling" /><small>LVL</small><b>{String(level).padStart(2, "0")}</b></div>
          <div className="wr-level-info">
            <div className="wr-level-title">
              <div><span className="wr-kicker">YOUR ECO RANK</span><h3>{levelName} <span>· Level {level}</span></h3></div>
              <b>{xpProgress} <small>/ {xpNeeded} XP</small></b>
            </div>
            <div className="wr-xp-track"><span style={{ width: `${xpProgress}%` }} /></div>
            <p>Complete missions to grow into a greener hero. <b>{xpNeeded - xpProgress} XP</b> to reach {nextLevelName}.</p>
          </div>
          <div className="wr-points"><span className="wr-coin"><i className="fa-solid fa-leaf" /></span><div><b>{ecoPoints.toLocaleString()}</b><small>Eco points</small></div></div>
        </section>

        <div className="wr-section-title"><div><span className="wr-kicker">MAKE A DIFFERENCE</span><h2>Today's missions <span className="wr-count">03</span></h2><p>Pick a quest and keep your eco-streak alive.</p></div><Link to="/household-segregation">All missions <i className="fa-solid fa-arrow-right" /></Link></div>
        <section className="wr-missions">
          {missions.map((mission) => <Link to={mission.link} className="wr-mission" key={mission.title}>
            <div className={`wr-mission-icon ${mission.color}`}><i className={`fa-solid ${mission.icon}`} /></div>
            <div className="wr-mission-content"><span className="wr-kicker">{mission.type}</span><h3>{mission.title}</h3><p>{mission.detail}</p><div className="wr-mission-progress"><span /><small>Not started</small></div></div>
            <div className="wr-reward"><i className="fa-solid fa-bolt" />{mission.reward}<span>GO <i className="fa-solid fa-arrow-up-right-from-square" /></span></div>
          </Link>)}
        </section>

        <div className="wr-lower-grid">
          <section className="wr-panel wr-profile-panel"><div className="wr-panel-head"><div><span className="wr-kicker">YOUR COMMUNITY</span><h2>Household profile</h2></div><Link to="/household-profile" aria-label="View profile"><i className="fa-solid fa-arrow-up-right-from-square" /></Link></div>
            <div className="wr-profile-row"><span className="wr-profile-icon"><i className="fa-solid fa-house" /></span><div><small>HOUSEHOLD NAME</small><b>{householdName}</b></div></div>
            <div className="wr-profile-row"><span className="wr-profile-icon"><i className="fa-solid fa-location-dot" /></span><div><small>ADDRESS</small><b>{address}</b></div></div>
            <div className="wr-profile-row"><span className="wr-profile-icon"><i className="fa-solid fa-map" /></span><div><small>BARANGAY</small><b>{barangay}</b></div></div>
          </section>
          <section className="wr-panel wr-collection-panel"><div className="wr-panel-head"><div><span className="wr-kicker">DON'T MISS IT</span><h2>{nextSchedule ? "Collection schedule" : "Next collection"}</h2></div><span className="wr-calendar-icon"><i className="fa-solid fa-calendar-check" /></span></div>
            {nextSchedule ? (
              <div className="wr-collection-next">
                <span className="wr-collection-date"><i className="fa-solid fa-calendar-day" />{new Intl.DateTimeFormat("en-PH", { month: "short", day: "numeric", year: "numeric" }).format(new Date(`${String(nextSchedule.collection_date).slice(0, 10)}T00:00:00`))}</span>
                <h3>{nextSchedule.title}</h3>
                {new Date(`${String(nextSchedule.collection_date).slice(0, 10)}T00:00:00`) < new Date(new Date().setHours(0, 0, 0, 0))
                  && <p className="wr-household-schedule-overdue"><i className="fa-solid fa-triangle-exclamation" /> The listed collection date has passed. Please check with MENRO for an updated schedule.</p>}
                <p><i className="fa-solid fa-clock" /> {nextSchedule.collection_time ? new Intl.DateTimeFormat("en-PH", { hour: "numeric", minute: "2-digit" }).format(new Date(`2000-01-01T${String(nextSchedule.collection_time).slice(0, 5)}:00`)) : "Time to be announced"}</p>
                <p><i className="fa-solid fa-location-dot" /> {nextSchedule.address || nextSchedule.barangay}</p>
                {nextSchedule.collector?.name && <p><i className="fa-solid fa-truck" /> {nextSchedule.collector.name}</p>}
                {nextSchedule.collector_location && <LiveCollectorMap location={nextSchedule.collector_location} label={`${nextSchedule.collector?.name || "Collector"} live location`} />}
                <Link to="/household-schedule" className="wr-secondary">View all updates <i className="fa-solid fa-arrow-right" /></Link>
              </div>
            ) : (
              <div className="wr-collection-empty"><div className="wr-bin-illustration">♻</div><b>Stay collection-ready</b><p>Check your barangay schedule to know when to put your waste out.</p><Link to="/household-schedule" className="wr-secondary">View schedule <i className="fa-solid fa-arrow-right" /></Link></div>
            )}
          </section>
        </div>
    </HouseholdShell>
  );
}

export default HouseholdDashboard;
