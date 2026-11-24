import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import HouseholdShell from "./HouseholdShell";
import useHouseholdProfile from "./useHouseholdProfile";
import { apiRequest } from "../services/api";
import LoadingSkeleton, { SkeletonRows } from "./LoadingSkeleton";
import Pagination from "./Pagination";
import { formatDate } from "../utils/dateTime";
import "./HouseholdPages.css";

const wasteTypes = [
  { value: "biodegradable", label: "Biodegradable", icon: "fa-seedling" },
  { value: "recyclable", label: "Recyclable", icon: "fa-recycle" },
  { value: "residual", label: "Residual", icon: "fa-trash-can" },
  { value: "hazardous", label: "Hazardous", icon: "fa-triangle-exclamation" },
];

function displayDate(value) {
  return formatDate(value, {}, "Recently submitted");
}

export default function HouseholdReports() {
  const { user, household, loading, error: profileError } = useHouseholdProfile();
  const [reports, setReports] = useState([]);
  const [reportsLoading, setReportsLoading] = useState(true);
  const [reportsError, setReportsError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState("");
  const [reportLocation, setReportLocation] = useState(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationMessage, setLocationMessage] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [reportPage, setReportPage] = useState(1);
  const [form, setForm] = useState({ waste_type: "biodegradable", quantity_kg: "", description: "" });

  useEffect(() => {
    let active = true;

    async function loadReports() {
      try {
        const response = await apiRequest("/my-waste-reports", { method: "GET" });
        if (active) setReports(Array.isArray(response) ? response : Array.isArray(response?.data) ? response.data : []);
      } catch (loadError) {
        if (active) setReportsError(loadError.message || "Could not load your waste reports.");
      } finally {
        if (active) setReportsLoading(false);
      }
    }

    loadReports();
    return () => {
      active = false;
    };
  }, []);

  const visibleReports = useMemo(
    () => [...(statusFilter === "all" ? reports : reports.filter((report) => (report.status || "pending") === statusFilter))]
      .sort((left, right) => new Date(right.created_at || 0) - new Date(left.created_at || 0)),
    [reports, statusFilter],
  );
  const pageSize = 5;
  const reportPageItems = visibleReports.slice((reportPage - 1) * pageSize, reportPage * pageSize);
  const totalQuantity = reports.reduce((sum, report) => sum + Number(report.quantity_kg || 0), 0);

  useEffect(() => {
    const receiveLocation = (event) => {
      const point = event.detail;
      if (point?.error) {
        setLocationMessage(point.error);
        setLocationLoading(false);
        return;
      }
      if (Number.isFinite(Number(point?.latitude)) && Number.isFinite(Number(point?.longitude))) {
        setReportLocation({ latitude: Number(point.latitude), longitude: Number(point.longitude) });
        setLocationMessage("Pin saved. The collector can find this report on the map.");
      }
      setLocationLoading(false);
    };
    window.addEventListener("wasteroute-report-location", receiveLocation);
    return () => window.removeEventListener("wasteroute-report-location", receiveLocation);
  }, []);

  function captureReportLocation() {
    setLocationMessage("");
    setLocationLoading(true);
    if (window.ReactNativeWebView?.postMessage) {
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: "wasteroute_request_report_location" }));
      return;
    }
    if (!navigator.geolocation) {
      setLocationLoading(false);
      setLocationMessage("Location is not supported on this device.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setReportLocation({ latitude: coords.latitude, longitude: coords.longitude });
        setLocationMessage("Pin saved. The collector can find this report on the map.");
        setLocationLoading(false);
      },
      (geoError) => {
        const messages = {
          1: "Allow location access to pin where the waste was left.",
          2: "Your location is unavailable. Turn on GPS and try again.",
          3: "GPS took too long. Please try again.",
        };
        setLocationMessage(messages[geoError.code] || "Could not get your location.");
        setLocationLoading(false);
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 },
    );
  }

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submitReport(event) {
    event.preventDefault();
    setSubmitting(true);
    setReportsError("");
    setSuccess("");

    try {
      const response = await apiRequest("/waste-reports", {
        method: "POST",
        body: JSON.stringify({
          waste_type: form.waste_type,
          quantity_kg: Number(form.quantity_kg),
          description: form.description.trim() || null,
          latitude: reportLocation.latitude,
          longitude: reportLocation.longitude,
        }),
      });
      const report = response?.data?.data ?? response?.data ?? response?.report;
      if (!report?.id) throw new Error("The report was submitted, but its details could not be loaded.");
      setReports((current) => [report, ...current]);
      setReportPage(1);
      setForm({ waste_type: "biodegradable", quantity_kg: "", description: "" });
      setReportLocation(null);
      setLocationMessage("");
      setSuccess(response?.message || "Your waste report was submitted for review.");
    } catch (submitError) {
      setReportsError(submitError.message || "Could not submit your waste report.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) { return <LoadingSkeleton label="Loading community reports" />; }

  return (
    <HouseholdShell
      activePage="reports"
      user={user}
      household={household}
      eyebrow="MAKE YOUR COMMUNITY VISIBLE"
      title="Waste reports"
      description="Submit a local waste concern and follow the status of reports from your household."
    >
      {(profileError || reportsError) && <div className="wr-alert" role="alert"><i className="fa-solid fa-circle-exclamation" />{profileError || reportsError}</div>}
      {success && <div className="wr-success" role="status"><i className="fa-solid fa-circle-check" />{success}</div>}

      <section className="wr-hero wr-module-hero wr-reports-hero">
        <div className="wr-hero-copy">
          <span className="wr-pill"><i className="fa-solid fa-clipboard-list" /> HOUSEHOLD IMPACT LOG</span>
          <h2>Small reports can make<br /><em>a cleaner community.</em></h2>
          <p>Share waste details with the local team and keep a record of what your household has reported.</p>
          <Link to="/household-schedule" className="wr-primary">Check collection schedule <i className="fa-solid fa-arrow-right" /></Link>
        </div>
        <div className="wr-module-art wr-report-art" aria-hidden="true"><i className="fa-solid fa-clipboard-check" /><span><i className="fa-solid fa-leaf" /></span></div>
      </section>

      <section className="wr-report-stats" aria-label="Waste report summary">
        <div className="wr-panel"><small>REPORTS SUBMITTED</small><b>{reports.length}</b><span><i className="fa-solid fa-clipboard-list" /> Household reports</span></div>
        <div className="wr-panel"><small>WASTE REPORTED</small><b>{totalQuantity.toLocaleString("en-PH", { maximumFractionDigits: 2 })} <em>kg</em></b><span><i className="fa-solid fa-scale-balanced" /> Across all reports</span></div>
        <div className="wr-panel"><small>AWAITING REVIEW</small><b>{reports.filter((report) => (report.status || "pending") === "pending").length}</b><span><i className="fa-solid fa-hourglass-half" /> Pending reports</span></div>
      </section>

      <section className="wr-lower-grid wr-reports-layout">
        <section className="wr-panel wr-report-form-panel">
          <div className="wr-panel-head"><div><span className="wr-kicker">SEND TO THE LOCAL TEAM</span><h2>Submit a waste report</h2></div><span className="wr-calendar-icon"><i className="fa-solid fa-plus" /></span></div>
          <form className="wr-report-form" onSubmit={submitReport}>
            <div className="wr-report-location-control">
              <div className="wr-report-location-heading"><span className="wr-report-location-icon"><i className="fa-solid fa-location-crosshairs" /></span><div><b>Pin where the waste was left</b><small>Required so your collector can spot it on their map.</small></div></div>
              <button type="button" className={`wr-report-location-button${reportLocation ? " is-set" : ""}`} onClick={captureReportLocation} disabled={locationLoading}>{locationLoading ? <><i className="fa-solid fa-spinner fa-spin" /> Getting location…</> : reportLocation ? <><i className="fa-solid fa-circle-check" /> Update report pin</> : <><i className="fa-solid fa-location-dot" /> Use current location</>}</button>
              {reportLocation && <small className="wr-report-location-coordinates">{reportLocation.latitude.toFixed(5)}, {reportLocation.longitude.toFixed(5)}</small>}
              {locationMessage && <small className={`wr-report-location-message${reportLocation ? " is-success" : ""}`} role="status">{locationMessage}</small>}
            </div>
            <label>
              <span>Waste category</span>
              <select name="waste_type" value={form.waste_type} onChange={updateField} required>
                {wasteTypes.map((type) => <option value={type.value} key={type.value}>{type.label}</option>)}
              </select>
            </label>
            <label>
              <span>Approximate quantity (kg)</span>
              <input name="quantity_kg" type="number" min="0.01" max="999999" step="0.01" value={form.quantity_kg} onChange={updateField} placeholder="e.g. 2.5" required />
            </label>
            <label>
              <span>Additional details <small>Optional</small></span>
              <textarea name="description" rows="4" maxLength="2000" value={form.description} onChange={updateField} placeholder="Add helpful context for the MENRO team" />
            </label>
            <p className="wr-form-note"><i className="fa-solid fa-circle-info" /> Reports are sent to the local team for review.</p>
            <button type="submit" className="wr-primary" disabled={submitting || !reportLocation}>{submitting ? "Submitting reportâ€¦" : "Submit report"} <i className="fa-solid fa-arrow-right" /></button>
          </form>
        </section>

        <section className="wr-panel wr-report-list-panel">
          <div className="wr-panel-head wr-report-list-head">
            <div><span className="wr-kicker">YOUR HOUSEHOLD</span><h2>Report history</h2></div>
            <label className="wr-report-filter"><span className="wr-visually-hidden">Filter reports by status</span><select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setReportPage(1); }}><option value="all">All status</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select></label>
          </div>
          {reportsLoading ? (
            <div className="wr-report-loading"><SkeletonRows count={3} label="Loading reports" /></div>
          ) : visibleReports.length ? (
            <div className="wr-report-list">
              {reportPageItems.map((report) => {
                const wasteType = wasteTypes.find((type) => type.value === report.waste_type);
                const status = (report.status || "pending").toLowerCase();
                return (
                  <article className="wr-report-item" key={report.id}>
                    <span className={`wr-report-type-icon is-${report.waste_type}`}><i className={`fa-solid ${wasteType?.icon || "fa-trash-can"}`} /></span>
                    <div className="wr-report-copy">
                      <div className="wr-report-title"><b>{wasteType?.label || report.waste_type}</b><span className={`wr-status is-${status}`}>{status}</span></div>
                      <p>{report.description || "No additional details provided."}</p>
                      {report.menro_remarks && <p className="wr-report-remarks"><b>Team note:</b> {report.menro_remarks}</p>}
                      <small>{displayDate(report.created_at)} <span>Â·</span> {Number(report.quantity_kg || 0).toLocaleString("en-PH", { maximumFractionDigits: 2 })} kg</small>
                    </div>
                  </article>
                );
              })}
              <Pagination page={reportPage} totalItems={visibleReports.length} pageSize={pageSize} onPageChange={setReportPage} label="reports" />
            </div>
          ) : (
            <div className="wr-empty-state wr-report-empty">
              <span className="wr-empty-icon"><i className="fa-solid fa-inbox" /></span>
              <h3>{reports.length ? "No reports with this status" : "Your report history starts here"}</h3>
              <p>{reports.length ? "Choose another status filter to see more reports." : "Submit your first report to help keep your community informed."}</p>
            </div>
          )}
        </section>
      </section>
    </HouseholdShell>
  );
}
