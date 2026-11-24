import { useEffect, useRef, useState } from "react";
import { lazy, Suspense } from "react";
import { Link, useLocation } from "react-router-dom";
import { apiRequest } from "../services/api";
import RoleShell from "./RoleShell";
import useRoleAccess from "./useRoleAccess";
import LiveCollectorMap from "./LiveCollectorMap";
import LoadingSkeleton, { SkeletonRows } from "./LoadingSkeleton";
import { dateKey, formatDate, formatTime, todayDateKey } from "../utils/dateTime";
import Pagination from "./Pagination";

const WasteReportsMap = lazy(() => import("./WasteReportsMap"));

function dateLabel(value) {
  return formatDate(value, { weekday: "short" });
}

export default function CollectorDashboard() {
  const location = useLocation();
  const { user, loading: authLoading, error: authError } = useRoleAccess("collector");
  const routesPage = location.pathname.endsWith("/routes");
  const [schedules, setSchedules] = useState([]);
  const [wasteReports, setWasteReports] = useState([]);
  const [reportsError, setReportsError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [savingId, setSavingId] = useState(null);
  const [sharingScheduleId, setSharingScheduleId] = useState(null);
  const [schedulePage, setSchedulePage] = useState(1);
  const [locationError, setLocationError] = useState("");
  const [currentLocation, setCurrentLocation] = useState(null);
  const watchRef = useRef(null);
  const lastSentAtRef = useRef(0);
  const locationRequestRef = useRef(false);

  useEffect(() => {
    setSchedulePage(1);
  }, [routesPage]);

  function clearLocationWatch(scheduleId) {
    if (watchRef.current) {
      navigator.geolocation.clearWatch(watchRef.current.id);
      watchRef.current = null;
    }
    if (!scheduleId || sharingScheduleId === scheduleId) setSharingScheduleId(null);
  }

  useEffect(() => {
    if (!user) return undefined;
    let active = true;

    async function loadRoutes(showLoader = true) {
      if (showLoader) setLoading(true);
      setError("");
      try {
        const [routesResult, reportsResult] = await Promise.allSettled([
          apiRequest("/collector/collection-schedules", { cache: false }),
          apiRequest("/collector/waste-reports", { cache: false }),
        ]);
        if (routesResult.status === "rejected") throw routesResult.reason;
        if (active) {
          setSchedules(Array.isArray(routesResult.value?.data) ? routesResult.value.data : []);
          if (reportsResult.status === "fulfilled") {
            setWasteReports(Array.isArray(reportsResult.value?.data) ? reportsResult.value.data : []);
            setReportsError("");
          } else {
            setReportsError(reportsResult.reason?.message || "Could not load waste report locations.");
          }
        }
      } catch (loadError) {
        if (active) setError(loadError.message || "Could not load your assigned collections.");
      } finally {
        if (active && showLoader) setLoading(false);
      }
    }

    loadRoutes(true);
    const refreshTimer = window.setInterval(() => loadRoutes(false), 20_000);
    return () => {
      active = false;
      window.clearInterval(refreshTimer);
    };
  }, [user]);

  useEffect(() => () => {
    const activeWatch = watchRef.current;
    if (activeWatch) navigator.geolocation.clearWatch(activeWatch.id);
  }, []);

  if (authLoading) return <LoadingSkeleton label="Loading the collector route portal" />;
  if (authError) return <div className="wr-state wr-state-error"><div className="wr-state-icon">!</div><h2>Route portal paused</h2><p>{authError}</p><button onClick={() => window.location.reload()}>Try again</button></div>;

  async function completeRoute(schedule) {
    setSavingId(schedule.id);
    setError("");
    setNotice("");
    try {
      await apiRequest(`/collector/collection-schedules/${schedule.id}/complete`, { method: "POST" });
      if (watchRef.current?.scheduleId === schedule.id) clearLocationWatch(schedule.id);
      setCurrentLocation(null);
      setSchedules((current) => current.map((item) => item.id === schedule.id
        ? { ...item, status: "completed", collector_location: null }
        : item));
      setNotice(`"${schedule.title}" marked complete.`);
    } catch (completionError) {
      setError(completionError.message || "Could not update this collection.");
    } finally {
      setSavingId(null);
    }
  }

  function startLocationSharing(schedule) {
    setLocationError("");
    setError("");
    if (!navigator.geolocation) {
      setLocationError("This browser does not support location sharing.");
      return;
    }
    if (watchRef.current) {
      setLocationError("Stop the current location share before starting another route.");
      return;
    }

    lastSentAtRef.current = 0;
    const watchId = navigator.geolocation.watchPosition(
      async ({ coords }) => {
        const point = {
          latitude: coords.latitude,
          longitude: coords.longitude,
          accuracy: Math.round(coords.accuracy),
          last_updated_at: new Date().toISOString(),
        };
        setCurrentLocation(point);
        if (locationRequestRef.current || Date.now() - lastSentAtRef.current < 15_000) return;
        lastSentAtRef.current = Date.now();
        locationRequestRef.current = true;
        try {
          await apiRequest(`/collector/collection-schedules/${schedule.id}/location`, {
            method: "POST",
            body: JSON.stringify(point),
          });
          setLocationError("");
          setSchedules((current) => current.map((item) => item.id === schedule.id
            ? { ...item, collector_location: point }
            : item));
        } catch (locationUpdateError) {
          setLocationError(locationUpdateError.message || "Could not update your shared location.");
        } finally {
          locationRequestRef.current = false;
        }
      },
      (geoError) => {
        const messages = {
          1: "Location permission was denied. Allow location access in your browser to share your route.",
          2: "Your location is currently unavailable. Try again when GPS is available.",
          3: "GPS took too long to respond. Please try again.",
        };
        setLocationError(messages[geoError.code] || "Could not access your location.");
        if (watchRef.current?.scheduleId === schedule.id) {
          navigator.geolocation.clearWatch(watchRef.current.id);
          watchRef.current = null;
          setSharingScheduleId(null);
        }
      },
      { enableHighAccuracy: true, maximumAge: 5_000, timeout: 20_000 },
    );
    watchRef.current = { id: watchId, scheduleId: schedule.id };
    setSharingScheduleId(schedule.id);
  }

  async function stopLocationSharing(schedule) {
    setLocationError("");
    if (watchRef.current?.scheduleId === schedule.id) clearLocationWatch(schedule.id);
    setCurrentLocation(null);
    setSchedules((current) => current.map((item) => item.id === schedule.id
      ? { ...item, collector_location: null }
      : item));
    try {
      await apiRequest(`/collector/collection-schedules/${schedule.id}/location/stop`, { method: "POST" });
    } catch (stopError) {
      setLocationError(stopError.message || "Could not stop location sharing.");
    }
  }

  async function stopLocationSharingBeforeLogout() {
    const activeWatch = watchRef.current;
    if (!activeWatch) return;
    navigator.geolocation.clearWatch(activeWatch.id);
    watchRef.current = null;
    setSharingScheduleId(null);
    await apiRequest(`/collector/collection-schedules/${activeWatch.scheduleId}/location/stop`, { method: "POST" });
  }

  const today = todayDateKey();
  const pendingSchedules = schedules.filter((schedule) => schedule.status === "scheduled");
  const upcomingSchedules = pendingSchedules
    .filter((schedule) => dateKey(schedule.collection_date) >= today)
    .sort((left, right) => dateKey(left.collection_date).localeCompare(dateKey(right.collection_date)));
  const sortedSchedules = [...schedules].sort((left, right) => {
    const leftDate = dateKey(left.collection_date);
    const rightDate = dateKey(right.collection_date);
    const leftPast = leftDate && leftDate < today;
    const rightPast = rightDate && rightDate < today;
    if (leftPast !== rightPast) return leftPast ? 1 : -1;
    return leftPast ? rightDate.localeCompare(leftDate) : leftDate.localeCompare(rightDate);
  });
  const pageSize = 5;
  const visibleSchedules = (routesPage ? sortedSchedules : upcomingSchedules).slice((schedulePage - 1) * pageSize, schedulePage * pageSize);
  const pageTitle = routesPage ? "Assigned collections" : "My route overview";

  return (
    <RoleShell
      role="collector"
      activePage={routesPage ? "routes" : "overview"}
      user={user}
      beforeLogout={stopLocationSharingBeforeLogout}
      eyebrow="FIELD COLLECTION PORTAL"
      title={pageTitle}
      description="See your assigned collection stops and keep completion status up to date."
    >
      {error && <div className="wr-alert" role="alert"><i className="fa-solid fa-circle-exclamation" />{error}</div>}
      {notice && <div className="wr-success" role="status"><i className="fa-solid fa-circle-check" />{notice}</div>}
      {locationError && <div className="wr-alert" role="alert"><i className="fa-solid fa-location-crosshairs" />{locationError}</div>}
      {reportsError && <div className="wr-alert" role="alert"><i className="fa-solid fa-map-location-dot" />{reportsError}</div>}

      {!routesPage && (
        <>
          <section className="wr-role-hero wr-collector-hero">
            <div><span className="wr-pill"><i className="fa-solid fa-truck-fast" /> YOUR COMMUNITY ROUTE</span><h2>Every pickup moves<br /><em>Roxas forward.</em></h2><p>Stay on top of your assigned collection days and report completed stops.</p><Link className="wr-primary" to="/collector-dashboard/routes">View my route <i className="fa-solid fa-arrow-right" /></Link></div>
            <span className="wr-role-hero-icon" aria-hidden="true"><i className="fa-solid fa-truck-fast" /></span>
          </section>
          <section className="wr-admin-stats wr-collector-stats">
            <div className="wr-panel wr-admin-stat"><span className="wr-admin-stat-icon"><i className="fa-solid fa-route" /></span><small>ASSIGNED STOPS</small><b>{schedules.length}</b><em>Across all your routes</em></div>
            <div className="wr-panel wr-admin-stat"><span className="wr-admin-stat-icon"><i className="fa-solid fa-clock" /></span><small>UPCOMING</small><b>{upcomingSchedules.length}</b><em>Scheduled collection stops</em></div>
            <div className="wr-panel wr-admin-stat"><span className="wr-admin-stat-icon"><i className="fa-solid fa-circle-check" /></span><small>COMPLETED</small><b>{schedules.filter((schedule) => schedule.status === "completed").length}</b><em>Collection stops finished</em></div>
          </section>
        </>
      )}

      {routesPage && (
        <div className="wr-location-consent">
          <i className="fa-solid fa-shield-halved" />
          <p>Live location is optional. When you choose to share it, households in this scheduled barangay and the MENRO can see your recent position. Sharing stops when you stop it or complete the collection.</p>
        </div>
      )}

      <section className="wr-panel wr-collector-reports-panel">
        <div className="wr-panel-head"><div><span className="wr-kicker">LIVE COMMUNITY SIGNALS</span><h2>Waste reported nearby <span className="wr-count">{wasteReports.length}</span></h2></div><span className="wr-calendar-icon wr-report-map-trophy"><i className="fa-solid fa-location-dot" /></span></div>
        <p className="wr-collector-reports-intro">Help clear these community hotspots. Pins pulse at the exact locations shared by households in your assigned barangays.</p>
        {wasteReports.length ? <div className="wr-collector-reports-map"><Suspense fallback={<div className="wr-map-loading">Loading report map…</div>}><WasteReportsMap reports={wasteReports} /></Suspense></div> : <div className="wr-collector-reports-empty"><i className="fa-solid fa-map-location-dot" /><span>No mapped waste reports on your assigned routes right now.</span></div>}
      </section>

      <div className="wr-section-title wr-page-section-title">
        <div><span className="wr-kicker">{routesPage ? "YOUR FULL ASSIGNMENT" : "COMING UP"}</span><h2>{routesPage ? "Collection stops" : "Next collection stops"} <span className="wr-count">{routesPage ? schedules.length : upcomingSchedules.length}</span></h2><p>Schedule assignments are provided by the MENRO team.</p></div>
        {!routesPage && <Link to="/collector-dashboard/routes">All assigned <i className="fa-solid fa-arrow-right" /></Link>}
      </div>

      {loading ? (
        <div className="wr-panel wr-empty-state"><SkeletonRows count={2} label="Loading your assigned route" /></div>
      ) : (routesPage ? sortedSchedules : upcomingSchedules).length ? (
        <section className="wr-collector-route-list">
          {visibleSchedules.map((schedule) => (
            <article className={`wr-panel wr-collector-stop${schedule.status === "completed" ? " is-complete" : ""}`} key={schedule.id}>
              <span className="wr-collector-stop-icon"><i className={`fa-solid ${schedule.status === "completed" ? "fa-check" : "fa-truck"}`} /></span>
              <div className="wr-collector-stop-details">
                <div className="wr-schedule-title-row"><h3>{schedule.title}</h3><span className={`wr-status is-${schedule.status}`}>{schedule.status}</span></div>
                <div className="wr-collector-stop-meta"><span><i className="fa-solid fa-calendar-days" />{dateLabel(schedule.collection_date)}</span><span><i className="fa-solid fa-clock" />{formatTime(schedule.collection_time)}</span><span><i className="fa-solid fa-location-dot" />{schedule.address || schedule.barangay}</span></div>
                {schedule.description && <p>{schedule.description}</p>}
                {sharingScheduleId === schedule.id && currentLocation && <LiveCollectorMap location={currentLocation} label="Your shared live location" />}
                {sharingScheduleId !== schedule.id && schedule.collector_location && <LiveCollectorMap location={schedule.collector_location} label="Your last shared location" />}
              </div>
              {schedule.status === "scheduled" && (
                <div className="wr-collector-stop-actions">
                  {sharingScheduleId === schedule.id || schedule.collector_location
                    ? <button type="button" className="wr-secondary" onClick={() => stopLocationSharing(schedule)}>Stop sharing</button>
                    : <button type="button" className="wr-secondary" onClick={() => startLocationSharing(schedule)} disabled={Boolean(sharingScheduleId)}>Share live location</button>}
                  <button type="button" className="wr-primary wr-complete-button" onClick={() => completeRoute(schedule)} disabled={savingId === schedule.id}>{savingId === schedule.id ? "Updatingâ€¦" : "Mark complete"} <i className="fa-solid fa-check" /></button>
                </div>
              )}
            </article>
          ))}
          <Pagination page={schedulePage} totalItems={routesPage ? sortedSchedules.length : upcomingSchedules.length} pageSize={pageSize} onPageChange={setSchedulePage} label="collection stops" />
        </section>
      ) : (
        <div className="wr-panel wr-empty-state"><span className="wr-empty-icon"><i className="fa-solid fa-route" /></span><h3>{routesPage ? "No collection routes assigned" : "No upcoming stops"}</h3><p>The MENRO team will assign a collection schedule to your account when a route is ready.</p></div>
      )}
    </RoleShell>
  );
}
