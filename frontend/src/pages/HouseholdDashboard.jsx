import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../services/api";
import HouseholdShell from "./HouseholdShell";
import LiveCollectorMap from "./LiveCollectorMap";
import LoadingSkeleton from "./LoadingSkeleton";
import { dateKey, formatDate, formatTime, todayDateKey } from "../utils/dateTime";

const missions = [
  { icon: "fa-recycle", type: "POINTS CHALLENGE", title: "Sort your waste", detail: "Answer waste-sorting questions and earn XP for correct choices.", reward: "EARN XP", link: "/household-segregation", color: "mint" },
  { icon: "fa-calendar-check", type: "COMMUNITY QUEST", title: "Check collection day", detail: "Stay ready for your barangay's next collection.", reward: "ECO HABIT", link: "/household-schedule", color: "lime" },
  { icon: "fa-map-location-dot", type: "EXPLORATION", title: "Find an MRF nearby", detail: "Discover a proper drop-off point in your area.", reward: "EXPLORE", link: "/household-mrf", color: "blue" },
];

const badges = [
  { icon: "fa-recycle", title: "First Sort", detail: "Earn eco points from a sorting challenge.", unlocked: (stats) => stats.ecoPoints > 0 },
  { icon: "fa-seedling", title: "Growing Sprout", detail: "Reach Level 2 through earned XP.", unlocked: (stats) => stats.level >= 2 },
  { icon: "fa-trophy", title: "Barangay Top 3", detail: "Reach the top three in your barangay.", unlocked: (stats) => stats.rank > 0 && stats.rank <= 3 },
];

function HouseholdDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [household, setHousehold] = useState(null);
  const [dashboard, setDashboard] = useState(null);
  const [nextSchedule, setNextSchedule] = useState(null);
  const [leaderboard, setLeaderboard] = useState(null);
  const [leaderboardError, setLeaderboardError] = useState("");
  const [leaderboardLoading, setLeaderboardLoading] = useState(true);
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

    apiRequest("/household/leaderboard", { cache: false })
      .then((response) => {
        if (active) {
          setLeaderboard(response?.data || null);
          setLeaderboardError("");
          setLeaderboardLoading(false);
        }
      })
      .catch((requestError) => {
        if (active) {
          setLeaderboardError(requestError.message || "Could not load your barangay leaderboard.");
          setLeaderboardLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    if (!user) return undefined;
    let active = true;

    async function loadNextSchedule() {
      try {
        const response = await apiRequest("/household/collection-schedules", { cache: false });
        if (!active) return;
        const today = todayDateKey();
        const upcoming = (Array.isArray(response?.data) ? response.data : [])
          .filter((schedule) => schedule.status === "scheduled")
          .sort((left, right) => {
            const liveRouteOrder = Number(Boolean(right.collector_location)) - Number(Boolean(left.collector_location));
            if (liveRouteOrder) return liveRouteOrder;
            const leftDate = dateKey(left.collection_date);
            const rightDate = dateKey(right.collection_date);
            const leftIsPast = Boolean(leftDate) && leftDate < today;
            const rightIsPast = Boolean(rightDate) && rightDate < today;
            if (leftIsPast !== rightIsPast) return leftIsPast ? 1 : -1;
            return leftIsPast
              ? rightDate.localeCompare(leftDate)
              : leftDate.localeCompare(rightDate);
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

  if (loading) { return <LoadingSkeleton label="Loading your eco dashboard" />; }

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
  const barangay = household?.barangay || user?.barangay || "Barangay not available";

  const xp = Number(dashboard?.xp ?? household?.xp ?? 0);
  const ecoPoints = Number(dashboard?.eco_points ?? household?.eco_points ?? 0);
  const level = Math.max(1, Number(dashboard?.level ?? household?.level ?? 1));
  const xpNeeded = 100;
  const xpProgress = Math.min(100, Math.max(0, xp % xpNeeded));
  const levelName = level <= 1 ? "Seedling" : level <= 3 ? "Sprout" : level <= 5 ? "Sapling" : "Eco Guardian";
  const nextLevelName = level <= 1 ? "Sprout" : level <= 3 ? "Sapling" : level <= 5 ? "Eco Guardian" : "the next level";
  const earnedBadges = badges.filter((badge) => badge.unlocked({ ecoPoints, level, rank: Number(leaderboard?.current_user_rank || 0) }));
  const podiumEntries = [...(leaderboard?.entries || [])].slice(0, 3).sort((a, b) => {
    const podiumOrder = { 2: 0, 1: 1, 3: 2 };
    return podiumOrder[a.rank] - podiumOrder[b.rank];
  });
  const otherLeaders = (leaderboard?.entries || []).filter((entry) => entry.rank > 3).slice(0, 3);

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
            <span className="wr-art-leaf leaf-one"><i className="fa-solid fa-sparkles" /></span><span className="wr-art-leaf leaf-two"><i className="fa-solid fa-leaf" /></span>
            <div className="wr-art-tag"><i className="fa-solid fa-leaf" /> ECO HERO</div>
          </div>
          <div className="wr-hero-foot"><span><i className="fa-solid fa-location-dot" /> {barangay}, Roxas</span><span>LET'S GROW TOGETHER <i className="fa-solid fa-arrow-trend-up" /></span></div>
        </section>

        <section className="wr-level-panel">
          <div className="wr-level-badge"><i className="fa-solid fa-seedling" /><small>LVL</small><b>{String(level).padStart(2, "0")}</b></div>
          <div className="wr-level-info">
            <div className="wr-level-title">
              <div><span className="wr-kicker">YOUR ECO RANK</span><h3>{levelName} <span>Â· Level {level}</span></h3></div>
              <b>{xpProgress} <small>/ {xpNeeded} XP</small></b>
            </div>
            <div className="wr-xp-track"><span style={{ width: `${xpProgress}%` }} /></div>
            <p>Complete missions to grow into a greener hero. <b>{xpNeeded - xpProgress} XP</b> to reach {nextLevelName}.</p>
          </div>
          <div className="wr-points"><span className="wr-coin"><i className="fa-solid fa-leaf" /></span><div><b>{ecoPoints.toLocaleString()}</b><small>Eco points</small></div></div>
        </section>

        <section className="wr-achievements-panel" aria-labelledby="wr-achievements-title">
          <div className="wr-achievements-heading"><div><span className="wr-kicker">COLLECT AS YOU GROW</span><h2 id="wr-achievements-title">Your achievements</h2><p>Badges unlock from your real sorting points, level, and barangay ranking.</p></div><b>{earnedBadges.length}<small> / {badges.length} unlocked</small></b></div>
          <div className="wr-achievement-list">
            {badges.map((badge) => {
              const unlocked = badge.unlocked({ ecoPoints, level, rank: Number(leaderboard?.current_user_rank || 0) });
              return <article className={`wr-achievement${unlocked ? " is-unlocked" : " is-locked"}`} key={badge.title}>
                <span className="wr-achievement-icon"><i className={`fa-solid ${badge.icon}`} /></span>
                <span className="wr-achievement-copy"><b>{badge.title}</b><small>{badge.detail}</small></span>
                <i className={`wr-achievement-state fa-solid ${unlocked ? "fa-circle-check" : "fa-lock"}`} aria-label={unlocked ? "Unlocked" : "Locked"} />
              </article>;
            })}
          </div>
        </section>

        <div className="wr-section-title"><div><span className="wr-kicker">MAKE A DIFFERENCE</span><h2>Choose your next quest</h2><p>Each action takes you to a real WasteRoute service.</p></div></div>
        <section className="wr-missions">
          {missions.map((mission) => <Link to={mission.link} className="wr-mission" key={mission.title}>
            <div className={`wr-mission-icon ${mission.color}`}><i className={`fa-solid ${mission.icon}`} /></div>
            <div className="wr-mission-content"><span className="wr-kicker">{mission.type}</span><h3>{mission.title}</h3><p>{mission.detail}</p></div>
            <div className="wr-reward"><i className="fa-solid fa-bolt" />{mission.reward}<span>GO <i className="fa-solid fa-arrow-up-right-from-square" /></span></div>
          </Link>)}
        </section>

        <div className="wr-lower-grid">
          <section className="wr-panel wr-leaderboard-panel">
            <div className="wr-panel-head"><div><span className="wr-kicker">YOUR BARANGAY</span><h2>Eco leaderboard</h2></div><span className="wr-calendar-icon"><i className="fa-solid fa-trophy" /></span></div>
            {leaderboardError ? <p className="wr-leaderboard-message" role="status">{leaderboardError}</p> : leaderboard?.entries?.length ? (
              <>
                <div className="wr-podium" aria-label="Top three households by eco points">
                  {podiumEntries.map((entry) => <div className={`wr-podium-place place-${entry.rank}${entry.is_current_user ? " is-you" : ""}`} key={entry.rank}>
                    <div className="wr-podium-avatar"><i className={`fa-solid ${entry.rank === 1 ? "fa-crown" : entry.rank === 2 ? "fa-medal" : "fa-award"}`} /></div>
                    <b className="wr-podium-name">{entry.display_name}</b>
                    <span className="wr-podium-score"><i className="fa-solid fa-leaf" /> {Number(entry.eco_points).toLocaleString()}</span>
                    <div className="wr-podium-step"><strong>{entry.rank}</strong><small>{entry.is_current_user ? "YOU" : entry.rank === 1 ? "CHAMPION" : entry.rank === 2 ? "RUNNER UP" : "THIRD PLACE"}</small></div>
                  </div>)}
                </div>
                {otherLeaders.length > 0 && <div className="wr-leaderboard-list" aria-label="More leaderboard ranks">{otherLeaders.map((entry) => <div className={`wr-leaderboard-row${entry.is_current_user ? " is-you" : ""}`} key={entry.rank}><span className="wr-leaderboard-rank">#{entry.rank}</span><span className="wr-leaderboard-name">{entry.display_name}{entry.is_current_user && <small>YOU</small>}</span><span className="wr-leaderboard-score"><i className="fa-solid fa-leaf" aria-hidden="true" /> {Number(entry.eco_points).toLocaleString()}</span></div>)}</div>}
                {leaderboard.current_user_rank > 10 && <div className="wr-leaderboard-your-rank"><b>Your rank</b><span>#{leaderboard.current_user_rank}</span></div>}
                <p className="wr-leaderboard-foot">Top households · {leaderboard.total_households} in your barangay</p>
              </>
            ) : <p className="wr-leaderboard-message">{leaderboardLoading ? "Loading your barangay rankings…" : "Play a sorting challenge to earn points and join the rankings."}</p>}
          </section>
          <section className="wr-panel wr-collection-panel"><div className="wr-panel-head"><div><span className="wr-kicker">DON'T MISS IT</span><h2>{nextSchedule ? "Collection schedule" : "Next collection"}</h2></div><span className="wr-calendar-icon"><i className="fa-solid fa-calendar-check" /></span></div>
            {nextSchedule ? (
              <div className="wr-collection-next">
                <span className="wr-collection-date"><i className="fa-solid fa-calendar-day" />{formatDate(nextSchedule.collection_date)}</span>
                <h3>{nextSchedule.title}</h3>
                {Boolean(dateKey(nextSchedule.collection_date)) && dateKey(nextSchedule.collection_date) < todayDateKey()
                  && <p className="wr-household-schedule-overdue"><i className="fa-solid fa-triangle-exclamation" /> The listed collection date has passed. Please check with MENRO for an updated schedule.</p>}
                <p><i className="fa-solid fa-clock" /> {formatTime(nextSchedule.collection_time)}</p>
                <p><i className="fa-solid fa-location-dot" /> {nextSchedule.address || nextSchedule.barangay}</p>
                {nextSchedule.collector?.name && <p><i className="fa-solid fa-truck" /> {nextSchedule.collector.name}</p>}
                {nextSchedule.collector_location && <LiveCollectorMap location={nextSchedule.collector_location} label={`${nextSchedule.collector?.name || "Collector"} live location`} />}
                <Link to="/household-schedule" className="wr-secondary">View all updates <i className="fa-solid fa-arrow-right" /></Link>
              </div>
            ) : (
              <div className="wr-collection-empty"><div className="wr-bin-illustration"><i className="fa-solid fa-recycle" /></div><b>Stay collection-ready</b><p>Check your barangay schedule to know when to put your waste out.</p><Link to="/household-schedule" className="wr-secondary">View schedule <i className="fa-solid fa-arrow-right" /></Link></div>
            )}
          </section>
        </div>
    </HouseholdShell>
  );
}

export default HouseholdDashboard;
