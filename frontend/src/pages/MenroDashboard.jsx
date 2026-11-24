import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { apiRequest } from "../services/api";
import RoleShell from "./RoleShell";
import useRoleAccess from "./useRoleAccess";
import useRoxasBarangays from "./useRoxasBarangays";
import LiveCollectorMap from "./LiveCollectorMap";
import LoadingSkeleton, { SkeletonRows } from "./LoadingSkeleton";
import Pagination from "./Pagination";
import { dateKey, formatDate, formatDateParts, todayDateKey } from "../utils/dateTime";

function unwrapList(response) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  return [];
}

function dateLabel(value) {
  return formatDate(value);
}

function statusClass(status) {
  return `wr-status is-${String(status || "pending").toLowerCase()}`;
}

export default function MenroDashboard() {
  const location = useLocation();
  const { user, loading: authLoading, error: authError } = useRoleAccess("menro");
  const { barangays, loading: barangaysLoading, error: barangaysError } = useRoxasBarangays();
  const section = location.pathname.split("/")[2] || "overview";
  const [schedules, setSchedules] = useState([]);
  const [collectors, setCollectors] = useState([]);
  const [mrfs, setMrfs] = useState([]);
  const [reports, setReports] = useState([]);
  const [mrfSuggestions, setMrfSuggestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editingSchedule, setEditingSchedule] = useState(null);
  const [editingMrf, setEditingMrf] = useState(null);
  const [remarks, setRemarks] = useState({});
  const [saving, setSaving] = useState(false);
  const [schedulePage, setSchedulePage] = useState(1);
  const [reportPage, setReportPage] = useState(1);

  useEffect(() => {
    if (!user) return undefined;
    let active = true;

    async function loadSection() {
      setLoading(true);
      setError("");
      setNotice("");
      try {
        if (section === "overview") {
          const [scheduleResponse, mrfResponse, reportResponse] = await Promise.all([
            apiRequest("/collection-schedules"),
            apiRequest("/mrfs"),
            apiRequest("/waste-reports"),
          ]);
          if (!active) return;
          setSchedules(unwrapList(scheduleResponse));
          setMrfs(unwrapList(mrfResponse));
          setReports(unwrapList(reportResponse));
        } else if (section === "schedules") {
          const [scheduleResponse, collectorResponse] = await Promise.all([
            apiRequest("/collection-schedules"),
            apiRequest("/menro/collectors"),
          ]);
          if (!active) return;
          setSchedules(unwrapList(scheduleResponse));
          setCollectors(unwrapList(collectorResponse));
        } else if (section === "mrfs") {
          const response = await apiRequest("/mrfs");
          if (!active) return;
          setMrfs(unwrapList(response));
        } else if (section === "reports") {
          const response = await apiRequest("/waste-reports");
          if (!active) return;
          setReports(unwrapList(response));
        } else if (section === "suggestions") {
          const response = await apiRequest("/mrf-suggestions", { cache: false });
          if (!active) return;
          setMrfSuggestions(unwrapList(response));
        }
      } catch (loadError) {
        if (active) setError(loadError.message || "Could not load operations data.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadSection();
    return () => {
      active = false;
    };
  }, [section, user]);

  useEffect(() => {
    setSchedulePage(1);
    setReportPage(1);
  }, [section]);

  useEffect(() => {
    if (!user || !["overview", "schedules"].includes(section)) return undefined;
    let active = true;
    const refreshLiveSchedules = async () => {
      try {
        const response = await apiRequest("/collection-schedules", { cache: false });
        if (active) setSchedules(unwrapList(response));
      } catch (loadError) {
        if (active) setError(loadError.message || "Could not refresh collector locations.");
      }
    };
    const timer = window.setInterval(refreshLiveSchedules, 15_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [section, user]);

  if (authLoading) return <LoadingSkeleton label="Loading MENRO operations" />;
  if (authError) return <div className="wr-state wr-state-error"><div className="wr-state-icon">!</div><h2>Operations paused</h2><p>{authError}</p><button onClick={() => window.location.reload()}>Try again</button></div>;

  async function refresh() {
    setLoading(true);
    setError("");
    try {
      const endpoints = section === "overview"
        ? [apiRequest("/collection-schedules"), apiRequest("/mrfs"), apiRequest("/waste-reports")]
        : section === "schedules"
          ? [apiRequest("/collection-schedules"), apiRequest("/menro/collectors")]
          : section === "mrfs"
            ? [apiRequest("/mrfs")]
            : section === "suggestions"
              ? [apiRequest("/mrf-suggestions", { cache: false })]
              : [apiRequest("/waste-reports")];
      const responses = await Promise.all(endpoints);
      if (section === "overview") {
        setSchedules(unwrapList(responses[0]));
        setMrfs(unwrapList(responses[1]));
        setReports(unwrapList(responses[2]));
      } else if (section === "schedules") {
        setSchedules(unwrapList(responses[0]));
        setCollectors(unwrapList(responses[1]));
      } else if (section === "mrfs") {
        setMrfs(unwrapList(responses[0]));
      } else if (section === "suggestions") {
        setMrfSuggestions(unwrapList(responses[0]));
      } else {
        setReports(unwrapList(responses[0]));
      }
    } catch (loadError) {
      setError(loadError.message || "Could not refresh operations data.");
    } finally {
      setLoading(false);
      setSaving(false);
    }
  }

  async function saveSchedule(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const payload = {
      title: String(formData.get("title") || "").trim(),
      description: String(formData.get("description") || "").trim() || null,
      barangay: String(formData.get("barangay") || "").trim(),
      address: String(formData.get("address") || "").trim() || null,
      collection_date: formData.get("collection_date"),
      collection_time: formData.get("collection_time") || null,
      collector_id: formData.get("collector_id") || null,
    };
    if (editingSchedule) payload.status = formData.get("status");
    setSaving(true);
    setError("");
    try {
      await apiRequest(
        editingSchedule ? `/collection-schedules/${editingSchedule.id}` : "/collection-schedules",
        { method: editingSchedule ? "PUT" : "POST", body: JSON.stringify(payload) },
      );
      setNotice(editingSchedule ? "Collection schedule updated." : "Collection schedule published.");
      setEditingSchedule(null);
      await refresh();
    } catch (saveError) {
      setError(saveError.message || "Could not save this collection schedule.");
      setSaving(false);
    }
  }

  async function deleteSchedule(schedule) {
    if (!window.confirm(`Delete "${schedule.title}"?`)) return;
    setSaving(true);
    setError("");
    try {
      await apiRequest(`/collection-schedules/${schedule.id}`, { method: "DELETE" });
      setNotice("Collection schedule deleted.");
      await refresh();
    } catch (deleteError) {
      setError(deleteError.message || "Could not delete this collection schedule.");
      setSaving(false);
    }
  }

  async function saveMrf(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const payload = {
      name: String(formData.get("name") || "").trim(),
      barangay: String(formData.get("barangay") || "").trim(),
      address: String(formData.get("address") || "").trim(),
      latitude: Number(formData.get("latitude")),
      longitude: Number(formData.get("longitude")),
      contact_person: String(formData.get("contact_person") || "").trim() || null,
      contact_number: String(formData.get("contact_number") || "").trim() || null,
      description: String(formData.get("description") || "").trim() || null,
      status: formData.get("status"),
    };
    setSaving(true);
    setError("");
    try {
      await apiRequest(editingMrf ? `/mrfs/${editingMrf.id}` : "/mrfs", {
        method: editingMrf ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });
      setNotice(editingMrf ? "Recovery facility updated." : "Recovery facility added.");
      setEditingMrf(null);
      await refresh();
    } catch (saveError) {
      setError(saveError.message || "Could not save this MRF location.");
      setSaving(false);
    }
  }

  async function deleteMrf(mrf) {
    if (!window.confirm(`Delete "${mrf.name}"?`)) return;
    setSaving(true);
    setError("");
    try {
      await apiRequest(`/mrfs/${mrf.id}`, { method: "DELETE" });
      setNotice("Recovery facility deleted.");
      await refresh();
    } catch (deleteError) {
      setError(deleteError.message || "Could not delete this MRF location.");
      setSaving(false);
    }
  }

  async function reviewReport(report, status) {
    setSaving(true);
    setError("");
    try {
      await apiRequest(`/waste-reports/${report.id}/review`, {
        method: "PUT",
        body: JSON.stringify({
          status,
          menro_remarks: remarks[report.id] ?? report.menro_remarks ?? "",
        }),
      });
      setNotice(`Report #${report.id} ${status}.`);
      await refresh();
    } catch (reviewError) {
      setError(reviewError.message || "Could not review this waste report.");
      setSaving(false);
    }
  }

  async function reviewMrfSuggestion(suggestion, status) {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await apiRequest(`/mrf-suggestions/${suggestion.id}/review`, {
        method: "PUT",
        body: JSON.stringify({ status }),
      });
      const points = Number(response?.points_awarded || 0);
      setNotice(status === "approved"
        ? `Suggestion approved and added to active MRFs.${points ? ` ${points} eco points awarded to the household.` : ""}`
        : "MRF suggestion rejected.");
      await refresh();
    } catch (reviewError) {
      setError(reviewError.message || "Could not review this MRF suggestion.");
      setSaving(false);
    }
  }

  const pageInfo = {
    overview: ["MENRO OPERATIONS", "Operations overview", "Coordinate collection schedules, recovery facilities, and household reports."],
    schedules: ["COLLECTION OPERATIONS", "Collection schedules", "Publish pickup schedules and assign collectors to local routes."],
    mrfs: ["RECOVERY NETWORK", "MRF locations", "Manage the recovery facilities households can discover."],
    suggestions: ["COMMUNITY DISCOVERIES", "MRF suggestions", "Verify household-submitted drop-off locations and award eco points."],
    reports: ["COMMUNITY INBOX", "Waste reports", "Review household submissions and share follow-up notes."],
  }[section] || ["MENRO OPERATIONS", "Operations overview", "Coordinate local waste services."];
  const pageSize = 6;
  const orderedSchedules = [...schedules].sort((left, right) => {
    const leftDate = dateKey(left.collection_date);
    const rightDate = dateKey(right.collection_date);
    const today = todayDateKey();
    const leftPast = leftDate && leftDate < today;
    const rightPast = rightDate && rightDate < today;
    if (leftPast !== rightPast) return leftPast ? 1 : -1;
    return leftPast ? rightDate.localeCompare(leftDate) : leftDate.localeCompare(rightDate);
  });
  const schedulePageItems = orderedSchedules.slice((schedulePage - 1) * pageSize, schedulePage * pageSize);
  const orderedReports = [...reports].sort((left, right) => new Date(right.created_at || 0) - new Date(left.created_at || 0));
  const reportPageItems = orderedReports.slice((reportPage - 1) * pageSize, reportPage * pageSize);

  return (
    <RoleShell role="menro" activePage={section} user={user} eyebrow={pageInfo[0]} title={pageInfo[1]} description={pageInfo[2]}>
      {error && <div className="wr-alert" role="alert"><i className="fa-solid fa-circle-exclamation" />{error}</div>}
      {notice && <div className="wr-success" role="status"><i className="fa-solid fa-circle-check" />{notice}</div>}
      {loading ? <div className="wr-panel wr-empty-state"><SkeletonRows count={4} label="Loading operations" /></div> : null}

      {!loading && section === "overview" && (
        <>
          <section className="wr-role-hero wr-menro-hero">
            <div><span className="wr-pill"><i className="fa-solid fa-leaf" /> ROXAS WASTE OPERATIONS</span><h2>Better coordination.<br /><em>Cleaner communities.</em></h2><p>Keep collections moving and turn community feedback into action.</p><Link className="wr-primary" to="/menro-dashboard/schedules">Manage schedules <i className="fa-solid fa-arrow-right" /></Link></div>
            <span className="wr-role-hero-icon" aria-hidden="true"><i className="fa-solid fa-earth-asia" /></span>
          </section>
          <section className="wr-admin-stats">
            <Link to="/menro-dashboard/schedules" className="wr-panel wr-admin-stat"><span className="wr-admin-stat-icon"><i className="fa-solid fa-calendar-days" /></span><small>COLLECTION SCHEDULES</small><b>{schedules.length}</b><em>Manage pickup plans <i className="fa-solid fa-arrow-right" /></em></Link>
            <Link to="/menro-dashboard/mrfs" className="wr-panel wr-admin-stat"><span className="wr-admin-stat-icon"><i className="fa-solid fa-recycle" /></span><small>RECOVERY FACILITIES</small><b>{mrfs.length}</b><em>Update MRF locations <i className="fa-solid fa-arrow-right" /></em></Link>
            <Link to="/menro-dashboard/reports" className="wr-panel wr-admin-stat"><span className="wr-admin-stat-icon"><i className="fa-solid fa-inbox" /></span><small>PENDING REPORTS</small><b>{reports.filter((report) => (report.status || "pending") === "pending").length}</b><em>Review household reports <i className="fa-solid fa-arrow-right" /></em></Link>
          </section>
          <div className="wr-section-title wr-page-section-title"><div><span className="wr-kicker">WHAT NEEDS ATTENTION</span><h2>Next collection plans</h2><p>Upcoming schedules managed by your team.</p></div><Link to="/menro-dashboard/schedules">All schedules <i className="fa-solid fa-arrow-right" /></Link></div>
          <section className="wr-schedule-list">
            {schedules.slice(0, 4).map((schedule) => {
              const dateParts = formatDateParts(schedule.collection_date);
              return <article className="wr-panel wr-schedule-card" key={schedule.id}><div className="wr-date-badge"><b>{dateParts.day}</b><small>{dateParts.month}</small></div><div className="wr-schedule-details"><div className="wr-schedule-title-row"><h3>{schedule.title}</h3><span className={statusClass(schedule.status)}>{schedule.status}</span></div><div className="wr-schedule-meta"><span><i className="fa-solid fa-location-dot" />{schedule.barangay}</span><span><i className="fa-solid fa-truck" />{schedule.collector?.name || "Unassigned"}</span></div></div></article>;
            })}
            {!schedules.length && <div className="wr-panel wr-empty-state"><span className="wr-empty-icon"><i className="fa-solid fa-calendar-plus" /></span><h3>No collection schedules yet</h3><p>Create a schedule to coordinate your first pickup route.</p><Link to="/menro-dashboard/schedules" className="wr-secondary">Create a schedule <i className="fa-solid fa-arrow-right" /></Link></div>}
          </section>
        </>
      )}

      {!loading && section === "schedules" && (
        <div className="wr-admin-layout">
          <section className="wr-panel wr-admin-form-panel">
            <div className="wr-panel-head"><div><span className="wr-kicker">{editingSchedule ? "UPDATE ROUTE DETAILS" : "PUBLISH A PICKUP"}</span><h2>{editingSchedule ? "Edit schedule" : "New schedule"}</h2></div><span className="wr-calendar-icon"><i className="fa-solid fa-calendar-plus" /></span></div>
            <form className="wr-admin-form" key={editingSchedule?.id || "new-schedule"} onSubmit={saveSchedule}>
              <label><span>Schedule title</span><input name="title" defaultValue={editingSchedule?.title || ""} maxLength="255" required /></label>
              <label><span>Barangay</span><select name="barangay" defaultValue={editingSchedule?.barangay || ""} required disabled={barangaysLoading || Boolean(barangaysError)}><option value="">Select a barangay</option>{editingSchedule?.barangay && !barangays.includes(editingSchedule.barangay) && <option value={editingSchedule.barangay} disabled>{editingSchedule.barangay} â€” choose a current barangay</option>}{barangays.map((barangay) => <option key={barangay} value={barangay}>{barangay}</option>)}</select>{barangaysError && <small className="wr-form-error">{barangaysError}</small>}</label>
              <label><span>Collection address <small>Optional</small></span><input name="address" defaultValue={editingSchedule?.address || ""} maxLength="255" /></label>
              <div className="wr-admin-form-grid"><label><span>Collection date <small>Use the phone calendar picker</small></span><input name="collection_date" type="date" lang="en-PH" min={editingSchedule && dateKey(editingSchedule.collection_date) < todayDateKey() ? dateKey(editingSchedule.collection_date) : todayDateKey()} defaultValue={dateKey(editingSchedule?.collection_date) || ""} aria-label="Collection date" required /></label><label><span>Pickup time</span><input name="collection_time" type="time" lang="en-PH" defaultValue={editingSchedule?.collection_time?.slice(0, 5) || ""} aria-label="Pickup time" /></label></div>
              <label><span>Assigned collector</span><select name="collector_id" defaultValue={editingSchedule?.collector_id || ""} required><option value="">Select a collector</option>{collectors.map((collector) => <option value={collector.id} key={collector.id}>{collector.name} Â· {collector.email}</option>)}</select></label>
              {editingSchedule && <label><span>Status</span><select name="status" defaultValue={editingSchedule.status}><option value="scheduled">Scheduled</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select></label>}
              <label><span>Route notes <small>Optional</small></span><textarea name="description" rows="3" defaultValue={editingSchedule?.description || ""} /></label>
              <div className="wr-admin-form-actions"><button type="submit" className="wr-primary" disabled={saving}>{saving ? "Savingâ€¦" : editingSchedule ? "Save changes" : "Publish schedule"} <i className="fa-solid fa-arrow-right" /></button>{editingSchedule && <button type="button" className="wr-secondary" onClick={() => setEditingSchedule(null)}>Cancel edit</button>}</div>
            </form>
          </section>
          <section className="wr-admin-records">
            <div className="wr-section-title wr-page-section-title"><div><span className="wr-kicker">YOUR TEAM'S CALENDAR</span><h2>Published schedules <span className="wr-count">{schedules.length}</span></h2><p>Every schedule is assigned to a collector and shared with households in its barangay.</p></div></div>
            {schedulePageItems.map((schedule) => <article className="wr-panel wr-admin-record" key={schedule.id}><div className="wr-admin-record-row"><div className="wr-admin-record-main"><span className="wr-summary-icon"><i className="fa-solid fa-truck" /></span><div><div className="wr-schedule-title-row"><h3>{schedule.title}</h3><span className={statusClass(schedule.status)}>{schedule.status}</span></div><p>{dateLabel(schedule.collection_date)} Â· {schedule.barangay} Â· {schedule.collector?.name || "Unassigned"}</p></div></div><div className="wr-record-actions"><button type="button" className="wr-icon-button" aria-label={`Edit ${schedule.title}`} onClick={() => setEditingSchedule(schedule)}><i className="fa-solid fa-pen" /></button><button type="button" className="wr-icon-button is-danger" aria-label={`Delete ${schedule.title}`} onClick={() => deleteSchedule(schedule)} disabled={saving}><i className="fa-solid fa-trash" /></button></div></div>{schedule.collector_location ? <LiveCollectorMap location={schedule.collector_location} label={`${schedule.collector?.name || "Collector"} live location`} /> : schedule.collector_id && schedule.status === "scheduled" ? <p className="wr-location-waiting"><i className="fa-solid fa-location-dot" /> Waiting for collector to share location on an active route.</p> : null}</article>)}
            <Pagination page={schedulePage} totalItems={orderedSchedules.length} pageSize={pageSize} onPageChange={setSchedulePage} label="schedules" />
            {!schedules.length && <div className="wr-panel wr-empty-state"><p>No schedules have been created yet.</p></div>}
          </section>
        </div>
      )}

      {!loading && section === "mrfs" && (
        <div className="wr-admin-layout">
          <section className="wr-panel wr-admin-form-panel">
            <div className="wr-panel-head"><div><span className="wr-kicker">{editingMrf ? "UPDATE THE DIRECTORY" : "ADD A DROP-OFF POINT"}</span><h2>{editingMrf ? "Edit MRF" : "New MRF location"}</h2></div><span className="wr-calendar-icon"><i className="fa-solid fa-map-location-dot" /></span></div>
            <form className="wr-admin-form" key={editingMrf?.id || "new-mrf"} onSubmit={saveMrf}>
              <label><span>Facility name</span><input name="name" defaultValue={editingMrf?.name || ""} maxLength="255" required /></label>
              <label><span>Barangay</span><select name="barangay" defaultValue={editingMrf?.barangay || ""} required disabled={barangaysLoading || Boolean(barangaysError)}><option value="">Select a barangay</option>{editingMrf?.barangay && !barangays.includes(editingMrf.barangay) && <option value={editingMrf.barangay} disabled>{editingMrf.barangay} â€” choose a current barangay</option>}{barangays.map((barangay) => <option key={barangay} value={barangay}>{barangay}</option>)}</select>{barangaysError && <small className="wr-form-error">{barangaysError}</small>}</label>
              <label><span>Street address</span><textarea name="address" rows="2" defaultValue={editingMrf?.address || ""} required /></label>
              <div className="wr-admin-form-grid"><label><span>Latitude</span><input name="latitude" type="number" step="any" min="-90" max="90" defaultValue={editingMrf?.latitude || ""} required /></label><label><span>Longitude</span><input name="longitude" type="number" step="any" min="-180" max="180" defaultValue={editingMrf?.longitude || ""} required /></label></div>
              <div className="wr-admin-form-grid"><label><span>Contact person</span><input name="contact_person" defaultValue={editingMrf?.contact_person || ""} maxLength="255" /></label><label><span>Contact number</span><input name="contact_number" type="tel" defaultValue={editingMrf?.contact_number || ""} maxLength="20" /></label></div>
              <label><span>Description <small>Optional</small></span><textarea name="description" rows="2" defaultValue={editingMrf?.description || ""} /></label>
              <label><span>Directory status</span><select name="status" defaultValue={editingMrf?.status || "active"}><option value="active">Active</option><option value="inactive">Inactive</option></select></label>
              <div className="wr-admin-form-actions"><button type="submit" className="wr-primary" disabled={saving}>{saving ? "Savingâ€¦" : editingMrf ? "Save MRF" : "Add MRF"} <i className="fa-solid fa-arrow-right" /></button>{editingMrf && <button type="button" className="wr-secondary" onClick={() => setEditingMrf(null)}>Cancel edit</button>}</div>
            </form>
          </section>
          <section className="wr-admin-records">
            <div className="wr-section-title wr-page-section-title"><div><span className="wr-kicker">ROXAS RECOVERY NETWORK</span><h2>All facilities <span className="wr-count">{mrfs.length}</span></h2><p>Only active locations are shown to households.</p></div></div>
            <div className="wr-mrf-grid wr-admin-mrf-grid">{mrfs.map((mrf) => <article className="wr-panel wr-mrf-card" key={mrf.id}><div className="wr-mrf-card-head"><span className="wr-mrf-icon"><i className="fa-solid fa-recycle" /></span><span className={statusClass(mrf.status)}>{mrf.status}</span></div><span className="wr-kicker">{mrf.barangay}</span><h3>{mrf.name}</h3><p className="wr-mrf-address"><i className="fa-solid fa-location-dot" />{mrf.address}</p><div className="wr-record-actions"><button type="button" className="wr-secondary" onClick={() => setEditingMrf(mrf)}><i className="fa-solid fa-pen" /> Edit</button><button type="button" className="wr-icon-button is-danger" aria-label={`Delete ${mrf.name}`} onClick={() => deleteMrf(mrf)} disabled={saving}><i className="fa-solid fa-trash" /></button></div></article>)}</div>
            {!mrfs.length && <div className="wr-panel wr-empty-state"><span className="wr-empty-icon"><i className="fa-solid fa-map-location-dot" /></span><h3>No MRF locations yet</h3><p>Add a facility to make it available in the household explorer.</p></div>}
          </section>
        </div>
      )}

      {!loading && section === "suggestions" && (
        <>
          <section className="wr-admin-stats wr-mrf-suggestion-stats"><div className="wr-panel"><small>PENDING REVIEW</small><b>{mrfSuggestions.filter((suggestion) => suggestion.status === "pending").length}</b><span>Community discoveries to verify</span></div><div className="wr-panel"><small>APPROVED</small><b>{mrfSuggestions.filter((suggestion) => suggestion.status === "approved").length}</b><span>Added to the MRF directory</span></div><div className="wr-panel"><small>HOUSEHOLD REWARD</small><b>+20 <em>pts</em></b><span>For every approved location</span></div></section>
          <section className="wr-menro-report-list wr-mrf-suggestions-review-list">
            {mrfSuggestions.map((suggestion) => <article className="wr-panel wr-mrf-review-card" key={suggestion.id}>
              <div className="wr-menro-report-top"><span className="wr-report-type-icon"><i className="fa-solid fa-map-location-dot" /></span><div className="wr-menro-report-heading"><div><b>{suggestion.name}</b><span className={statusClass(suggestion.status)}>{suggestion.status}</span></div><p>{suggestion.household?.user?.name || `Household #${suggestion.household_id}`} · {suggestion.barangay}</p></div>{suggestion.status === "approved" && <strong>+{suggestion.points_awarded || 20} pts</strong>}</div>
              <p className="wr-menro-report-description"><i className="fa-solid fa-location-dot" /> {suggestion.address}<br /><i className="fa-solid fa-crosshairs" /> {Number(suggestion.latitude).toFixed(5)}, {Number(suggestion.longitude).toFixed(5)}</p>
              {suggestion.description && <p className="wr-menro-report-description">{suggestion.description}</p>}
              <div className="wr-record-actions"><a className="wr-secondary" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${suggestion.latitude},${suggestion.longitude}`)}`} target="_blank" rel="noreferrer"><i className="fa-solid fa-map" /> Verify on map</a>{suggestion.status === "pending" && <><button type="button" className="wr-secondary" onClick={() => reviewMrfSuggestion(suggestion, "rejected")} disabled={saving}><i className="fa-solid fa-xmark" /> Reject</button><button type="button" className="wr-primary" onClick={() => reviewMrfSuggestion(suggestion, "approved")} disabled={saving}><i className="fa-solid fa-check" /> Approve · +20 pts</button></>}</div>
            </article>)}
            {!mrfSuggestions.length && <div className="wr-panel wr-empty-state"><span className="wr-empty-icon"><i className="fa-solid fa-lightbulb" /></span><h3>No MRF suggestions yet</h3><p>Household-submitted drop-off locations will show here for verification.</p></div>}
          </section>
        </>
      )}

      {!loading && section === "reports" && (
        <>
          <section className="wr-admin-stats wr-report-stats"><div className="wr-panel"><small>TOTAL REPORTS</small><b>{reports.length}</b><span>Community submissions</span></div><div className="wr-panel"><small>PENDING REVIEW</small><b>{reports.filter((report) => report.status === "pending").length}</b><span>Waiting for your team</span></div><div className="wr-panel"><small>APPROVED</small><b>{reports.filter((report) => report.status === "approved").length}</b><span>Confirmed reports</span></div></section>
          <section className="wr-menro-report-list">{reportPageItems.map((report) => <article className="wr-panel wr-menro-report" key={report.id}><div className="wr-menro-report-top"><span className="wr-report-type-icon"><i className="fa-solid fa-recycle" /></span><div className="wr-menro-report-heading"><div><b>{report.waste_type}</b><span className={statusClass(report.status)}>{report.status || "pending"}</span></div><p>{report.household_name || `Household #${report.household_id || "â€”"}`} Â· {report.barangay || "Barangay not set"} Â· {dateLabel(report.created_at)}</p></div><strong>{Number(report.quantity_kg || 0).toLocaleString()} kg</strong></div><p className="wr-menro-report-description">{report.description || "No details provided."}</p><label className="wr-menro-remarks"><span>Follow-up note</span><textarea rows="2" maxLength="2000" placeholder="Add a note for the household" value={remarks[report.id] ?? report.menro_remarks ?? ""} onChange={(event) => setRemarks((current) => ({ ...current, [report.id]: event.target.value }))} /></label><div className="wr-record-actions"><button type="button" className="wr-secondary" onClick={() => reviewReport(report, "rejected")} disabled={saving}><i className="fa-solid fa-xmark" /> Reject</button><button type="button" className="wr-primary" onClick={() => reviewReport(report, "approved")} disabled={saving}><i className="fa-solid fa-check" /> Approve</button></div></article>)}{!reports.length && <div className="wr-panel wr-empty-state"><span className="wr-empty-icon"><i className="fa-solid fa-inbox" /></span><h3>No household reports yet</h3><p>Community submissions will appear here for review.</p></div>}<Pagination page={reportPage} totalItems={orderedReports.length} pageSize={pageSize} onPageChange={setReportPage} label="reports" /></section>
        </>
      )}
    </RoleShell>
  );
}
