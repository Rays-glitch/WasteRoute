import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import HouseholdShell from "./HouseholdShell";
import useHouseholdProfile from "./useHouseholdProfile";
import { apiRequest } from "../services/api";
import LiveCollectorMap from "./LiveCollectorMap";
import LoadingSkeleton, { SkeletonRows } from "./LoadingSkeleton";
import Pagination from "./Pagination";
import { dateKey, formatDate, formatTime, todayDateKey, formatTimestamp } from "../utils/dateTime";
import "./HouseholdPages.css";

function formatScheduleDate(value, options) {
  return formatDate(value, options, "Date to be announced");
}

export default function HouseholdSchedule() {
  const { user, household, loading, error: profileError } = useHouseholdProfile();
  const [schedules, setSchedules] = useState([]);
  const [scheduleLoading, setScheduleLoading] = useState(true);
  const [scheduleError, setScheduleError] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [schedulePage, setSchedulePage] = useState(1);

  useEffect(() => {
    let active = true;

    async function loadSchedules(showLoader = false) {
      if (showLoader) setScheduleLoading(true);
      try {
        const response = await apiRequest("/household/collection-schedules", { method: "GET", cache: false });
        if (active) setSchedules(Array.isArray(response?.data) ? response.data : []);
      } catch (loadError) {
        if (active) setScheduleError(loadError.message || "Could not load collection schedules.");
      } finally {
        if (active && showLoader) setScheduleLoading(false);
      }
    }

    loadSchedules(true);
    const refreshTimer = window.setInterval(() => loadSchedules(), 20_000);
    return () => {
      active = false;
      window.clearInterval(refreshTimer);
    };
  }, []);

  const today = todayDateKey();
  const visibleSchedules = schedules.filter((schedule) => {
    if (showAll) return true;
    return schedule.status === "scheduled";
  }).sort((left, right) => {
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
  const nextSchedule = visibleSchedules[0];
  const pageSize = 5;
  const schedulePageItems = visibleSchedules.slice((schedulePage - 1) * pageSize, schedulePage * pageSize);
  const barangay = household?.barangay || "your barangay";
  const error = profileError || scheduleError;

  if (loading) { return <LoadingSkeleton label="Loading your collection calendar" />; }

  return (
    <HouseholdShell
      activePage="schedule"
      user={user}
      household={household}
      eyebrow="STAY COLLECTION-READY"
      title="Collection schedule"
      description={`Know when your barangay is collecting and get your waste ready on time.`}
    >
      {error && <div className="wr-alert" role="alert"><i className="fa-solid fa-circle-exclamation" />{error}</div>}

      <section className="wr-hero wr-module-hero wr-schedule-hero">
        <div className="wr-hero-copy">
          <span className="wr-pill"><i className="fa-solid fa-calendar-check" /> COMMUNITY PICKUP CALENDAR</span>
          <h2>Good habits start<br /><em>before collection day.</em></h2>
          <p>Collection updates for <b>{barangay}</b>. Keep recyclables sorted and your household ready.</p>
          <Link to="/household-segregation" className="wr-primary">Review waste sorting <i className="fa-solid fa-arrow-right" /></Link>
        </div>
        <div className="wr-module-art" aria-hidden="true"><i className="fa-solid fa-calendar-days" /><span>â™»</span></div>
      </section>

      <section className="wr-schedule-summary" aria-label="Collection summary">
        <div className="wr-panel wr-schedule-summary-card">
          <span className="wr-summary-icon"><i className="fa-solid fa-location-dot" /></span>
          <div><small>YOUR BARANGAY</small><b>{barangay}</b></div>
        </div>
        <div className="wr-panel wr-schedule-summary-card">
          <span className="wr-summary-icon"><i className="fa-solid fa-clock" /></span>
          <div><small>{nextSchedule ? "NEXT COLLECTION" : "UPCOMING COLLECTIONS"}</small>
            <b>{nextSchedule ? formatScheduleDate(nextSchedule.collection_date, { month: "short", day: "numeric", year: "numeric" }) : `${visibleSchedules.length} scheduled`}</b>
          </div>
        </div>
        <Link to="/household-reports" className="wr-schedule-action">
          <span className="wr-summary-icon"><i className="fa-solid fa-clipboard-list" /></span>
          <span><small>NEED A CLEANUP?</small><b>Submit a waste report <i className="fa-solid fa-arrow-right" /></b></span>
        </Link>
      </section>

      <div className="wr-section-title wr-page-section-title">
        <div><span className="wr-kicker">PLAN AHEAD</span><h2>Pickup calendar <span className="wr-count">{visibleSchedules.length}</span></h2><p>Schedules are shared by your local collection team.</p></div>
        <div className="wr-filter-switch" role="group" aria-label="Filter schedules">
          <button type="button" className={!showAll ? "is-selected" : ""} onClick={() => { setShowAll(false); setSchedulePage(1); }}>Scheduled</button>
          <button type="button" className={showAll ? "is-selected" : ""} onClick={() => { setShowAll(true); setSchedulePage(1); }}>All updates</button>
        </div>
      </div>

      {scheduleLoading ? (
        <div className="wr-panel wr-empty-state"><SkeletonRows count={3} label="Loading collection days" /></div>
      ) : visibleSchedules.length ? (
        <section className="wr-schedule-list" aria-label="Collection schedules">
          {schedulePageItems.map((schedule) => (
            <article className="wr-panel wr-schedule-card" key={schedule.id}>
              <div className="wr-date-badge">
                <b>{formatScheduleDate(schedule.collection_date, { day: "2-digit" })}</b>
                <small>{formatScheduleDate(schedule.collection_date, { month: "short" }).toUpperCase()}</small>
              </div>
              <div className="wr-schedule-details">
                <div className="wr-schedule-title-row">
                  <h3>{schedule.title}</h3>
                  <span className={`wr-status is-${String(schedule.status || "scheduled").toLowerCase()}`}>{schedule.status || "scheduled"}</span>
                </div>
                <p>{schedule.description || "Collection service is scheduled for your area."}</p>
                {schedule.status === "scheduled"
                  && Boolean(dateKey(schedule.collection_date))
                  && dateKey(schedule.collection_date) < today
                  && <p className="wr-household-schedule-overdue"><i className="fa-solid fa-triangle-exclamation" /> The listed collection date has passed. Please check with MENRO for an updated schedule.</p>}
                <div className="wr-schedule-meta">
                  <span><i className="fa-solid fa-clock" />{formatTime(schedule.collection_time)}</span>
                  <span><i className="fa-solid fa-location-dot" />{schedule.address || schedule.barangay || barangay}</span>
                  {schedule.collector?.name && <span><i className="fa-solid fa-truck" />{schedule.collector.name}</span>}
                </div>
                {schedule.collector && (
                  <p className={`wr-household-location-status${schedule.collector_location ? " is-live" : ""}`}>
                    <i className={`fa-solid ${schedule.collector_location ? "fa-location-crosshairs" : "fa-location-dot"}`} />
                    {schedule.collector_location
                      ? `Live location shared Â· Updated ${formatTimestamp(schedule.collector_location.last_updated_at)}`
                      : "The collector's live location isn't being shared right now."}
                  </p>
                )}
                {schedule.collector_location && <LiveCollectorMap location={schedule.collector_location} label={`${schedule.collector?.name || "Collector"} live location`} />}
              </div>
            </article>
          ))}
          <Pagination page={schedulePage} totalItems={visibleSchedules.length} pageSize={pageSize} onPageChange={setSchedulePage} label="schedules" />
        </section>
      ) : (
        <div className="wr-panel wr-empty-state">
          <span className="wr-empty-icon"><i className="fa-solid fa-calendar-xmark" /></span>
          <h3>{showAll ? "No schedule updates yet" : "No upcoming collections posted"}</h3>
          <p>When your collection team publishes a schedule for {barangay}, it will appear here.</p>
          <Link to="/household-dashboard" className="wr-secondary">Back to your journey <i className="fa-solid fa-arrow-right" /></Link>
        </div>
      )}
    </HouseholdShell>
  );
}
