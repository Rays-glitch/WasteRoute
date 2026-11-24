import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import HouseholdShell from "./HouseholdShell";
import useHouseholdProfile from "./useHouseholdProfile";
import { apiRequest } from "../services/api";
import LoadingSkeleton, { SkeletonRows } from "./LoadingSkeleton";
import "./HouseholdPages.css";

export default function HouseholdMRF() {
  const { user, household, loading, error: profileError } = useHouseholdProfile();
  const [locations, setLocations] = useState([]);
  const [locationsLoading, setLocationsLoading] = useState(true);
  const [locationsError, setLocationsError] = useState("");
  const [search, setSearch] = useState("");
  const [barangayFilter, setBarangayFilter] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [suggestionForm, setSuggestionForm] = useState({ name: "", barangay: "", address: "", description: "" });
  const [suggestionLocation, setSuggestionLocation] = useState(null);
  const [suggestionLoading, setSuggestionLoading] = useState(false);
  const [suggestionSaving, setSuggestionSaving] = useState(false);
  const [suggestionMessage, setSuggestionMessage] = useState("");
  const [suggestionError, setSuggestionError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadLocations() {
      try {
        const response = await apiRequest("/active-mrfs", { method: "GET" });
        if (active) setLocations(Array.isArray(response?.data) ? response.data : []);
      } catch (loadError) {
        if (active) setLocationsError(loadError.message || "Could not load MRF locations.");
      } finally {
        if (active) setLocationsLoading(false);
      }
    }

    loadLocations();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest("/household/mrf-suggestions", { cache: false })
      .then((response) => { if (active) setSuggestions(Array.isArray(response?.data) ? response.data : []); })
      .catch((loadError) => { if (active) setSuggestionError(loadError.message || "Could not load your MRF suggestions."); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const receiveLocation = (event) => {
      const point = event.detail;
      if (point?.error) {
        setSuggestionError(point.error);
        setSuggestionLoading(false);
        return;
      }
      if (Number.isFinite(Number(point?.latitude)) && Number.isFinite(Number(point?.longitude))) {
        setSuggestionLocation({ latitude: Number(point.latitude), longitude: Number(point.longitude) });
        setSuggestionError("");
      }
      setSuggestionLoading(false);
    };
    window.addEventListener("wasteroute-mrf-location", receiveLocation);
    return () => window.removeEventListener("wasteroute-mrf-location", receiveLocation);
  }, []);

  function captureSuggestionLocation() {
    setSuggestionError("");
    setSuggestionLoading(true);
    if (window.ReactNativeWebView?.postMessage) {
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: "wasteroute_request_mrf_location" }));
      return;
    }
    if (!navigator.geolocation) {
      setSuggestionLoading(false);
      setSuggestionError("Location is not supported on this device.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setSuggestionLocation({ latitude: coords.latitude, longitude: coords.longitude });
        setSuggestionLoading(false);
      },
      (geoError) => {
        setSuggestionError(geoError.code === 1 ? "Allow location access to pin this drop-off point." : "Could not get your location. Turn on GPS and try again.");
        setSuggestionLoading(false);
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 },
    );
  }

  async function submitSuggestion(event) {
    event.preventDefault();
    if (!suggestionLocation) {
      setSuggestionError("Add the drop-off point location before sending your suggestion.");
      return;
    }
    setSuggestionSaving(true);
    setSuggestionError("");
    setSuggestionMessage("");
    try {
      const response = await apiRequest("/household/mrf-suggestions", {
        method: "POST",
        body: JSON.stringify({
          ...suggestionForm,
          barangay: suggestionForm.barangay || household?.barangay || "",
          latitude: suggestionLocation.latitude,
          longitude: suggestionLocation.longitude,
        }),
      });
      const suggestion = response?.data?.data ?? response?.data;
      if (!suggestion?.id) throw new Error("The suggestion could not be confirmed.");
      setSuggestions((current) => [suggestion, ...current]);
      setSuggestionForm({ name: "", barangay: household?.barangay || "", address: "", description: "" });
      setSuggestionLocation(null);
      setSuggestionMessage("Suggestion sent! MENRO will verify it. Earn 20 eco points when it is approved.");
    } catch (submitError) {
      setSuggestionError(submitError.message || "Could not send your MRF suggestion.");
    } finally {
      setSuggestionSaving(false);
    }
  }

  const barangays = [...new Set(locations.map((location) => location.barangay).filter(Boolean))].sort();
  const visibleLocations = locations.filter((location) => {
    const matchesBarangay = !barangayFilter || location.barangay === barangayFilter;
    const searchText = `${location.name || ""} ${location.barangay || ""} ${location.address || ""} ${location.description || ""}`.toLowerCase();
    return matchesBarangay && searchText.includes(search.trim().toLowerCase());
  });

  if (loading) { return <LoadingSkeleton label="Loading recovery centers" />; }

  return (
    <HouseholdShell
      activePage="mrf"
      user={user}
      household={household}
      eyebrow="EXPLORE LOCAL DROP-OFFS"
      title="MRF explorer"
      description="Find active Materials Recovery Facilities and choose a responsible place to drop off recyclables."
    >
      {(profileError || locationsError) && <div className="wr-alert" role="alert"><i className="fa-solid fa-circle-exclamation" />{profileError || locationsError}</div>}

      <section className="wr-hero wr-module-hero wr-mrf-hero">
        <div className="wr-hero-copy">
          <span className="wr-pill"><i className="fa-solid fa-map-location-dot" /> RECOVERY POINTS NEAR YOU</span>
          <h2>Give useful materials<br /><em>a second life.</em></h2>
          <p>Explore active MRFs around Roxas, check whatâ€™s close by, and open directions before you go.</p>
          <Link to="/household-segregation" className="wr-primary">Learn what goes where <i className="fa-solid fa-arrow-right" /></Link>
        </div>
        <div className="wr-module-art wr-mrf-art" aria-hidden="true"><i className="fa-solid fa-map-location-dot" /><span><i className="fa-solid fa-recycle" /></span></div>
      </section>

      {(suggestionError || suggestionMessage) && <div className={suggestionError ? "wr-alert" : "wr-success"} role={suggestionError ? "alert" : "status"}><i className={`fa-solid ${suggestionError ? "fa-circle-exclamation" : "fa-circle-check"}`} />{suggestionError || suggestionMessage}</div>}

      <section className="wr-mrf-community-grid">
        <div className="wr-panel wr-mrf-suggest-panel">
          <div className="wr-panel-head"><div><span className="wr-kicker">HELP YOUR COMMUNITY LEVEL UP</span><h2>Suggest a drop-off point</h2></div><span className="wr-calendar-icon wr-mrf-reward-icon"><i className="fa-solid fa-gift" /></span></div>
          <p className="wr-mrf-suggest-intro">Know a place that accepts recyclables or other waste? Pin it for MENRO to verify. Approved suggestions earn <b>+20 eco points</b>.</p>
          <form className="wr-mrf-suggest-form" onSubmit={submitSuggestion}>
            <label><span>Facility or drop-off name</span><input value={suggestionForm.name} onChange={(event) => setSuggestionForm((current) => ({ ...current, name: event.target.value }))} maxLength="255" placeholder="e.g. Community recycling shed" required /></label>
            <label><span>Barangay</span><input value={suggestionForm.barangay || household?.barangay || ""} onChange={(event) => setSuggestionForm((current) => ({ ...current, barangay: event.target.value }))} maxLength="100" placeholder="Barangay" required /></label>
            <label><span>Address or landmark</span><textarea value={suggestionForm.address} onChange={(event) => setSuggestionForm((current) => ({ ...current, address: event.target.value }))} maxLength="1000" rows="2" placeholder="Street, purok, or nearby landmark" required /></label>
            <label><span>What can people drop off? <small>Optional</small></span><textarea value={suggestionForm.description} onChange={(event) => setSuggestionForm((current) => ({ ...current, description: event.target.value }))} maxLength="2000" rows="2" placeholder="Mention accepted materials or opening hours" /></label>
            <div className="wr-mrf-suggest-location"><div><i className="fa-solid fa-location-crosshairs" /><span><b>{suggestionLocation ? "Map pin added" : "Pin the drop-off location"}</b><small>{suggestionLocation ? `${suggestionLocation.latitude.toFixed(5)}, ${suggestionLocation.longitude.toFixed(5)}` : "Stand at the site and use its current GPS location."}</small></span></div><button type="button" onClick={captureSuggestionLocation} disabled={suggestionLoading}>{suggestionLoading ? "Getting pin…" : suggestionLocation ? "Update pin" : "Add map pin"}</button></div>
            <button type="submit" className="wr-primary wr-mrf-suggest-submit" disabled={suggestionSaving || !suggestionLocation}>{suggestionSaving ? "Sending suggestion…" : "Submit for MENRO review"} <i className="fa-solid fa-arrow-right" /></button>
          </form>
        </div>
        <div className="wr-panel wr-mrf-suggestion-history">
          <div className="wr-panel-head"><div><span className="wr-kicker">YOUR COMMUNITY QUESTS</span><h2>My suggestions</h2></div><span className="wr-calendar-icon"><i className="fa-solid fa-list-check" /></span></div>
          {suggestions.length ? <div className="wr-mrf-suggestion-list">{suggestions.map((suggestion) => <article className="wr-mrf-suggestion-item" key={suggestion.id}><span className="wr-mrf-suggestion-mark"><i className={`fa-solid ${suggestion.status === "approved" ? "fa-circle-check" : suggestion.status === "rejected" ? "fa-circle-xmark" : "fa-hourglass-half"}`} /></span><div><b>{suggestion.name}</b><small>{suggestion.barangay} · {suggestion.address}</small></div><span className={`wr-status is-${suggestion.status}`}>{suggestion.status}</span>{Number(suggestion.points_awarded) > 0 && <strong className="wr-mrf-earned-points">+{suggestion.points_awarded} pts</strong>}</article>)}</div> : <div className="wr-mrf-suggestions-empty"><i className="fa-solid fa-map-location-dot" /><b>No suggestions yet</b><small>Verified places become visible to nearby households.</small></div>}
        </div>
      </section>

      <div className="wr-section-title wr-page-section-title">
        <div><span className="wr-kicker">ROXAS RECOVERY NETWORK</span><h2>Active facilities <span className="wr-count">{visibleLocations.length}</span></h2><p>Search by facility, address, or barangay.</p></div>
      </div>

      <section className="wr-panel wr-mrf-tools" aria-label="Search recovery facilities">
        <label className="wr-search-field">
          <i className="fa-solid fa-magnifying-glass" />
          <span className="wr-visually-hidden">Search MRFs</span>
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search facilities or locations" />
        </label>
        <label className="wr-select-field">
          <span className="wr-visually-hidden">Filter by barangay</span>
          <i className="fa-solid fa-map" />
          <select value={barangayFilter} onChange={(event) => setBarangayFilter(event.target.value)}>
            <option value="">All barangays</option>
            {barangays.map((barangay) => <option key={barangay} value={barangay}>{barangay}</option>)}
          </select>
        </label>
      </section>

      {locationsLoading ? (
        <div className="wr-panel wr-empty-state"><SkeletonRows count={3} label="Loading active recovery facilities" /></div>
      ) : visibleLocations.length ? (
        <section className="wr-mrf-grid" aria-label="Materials recovery facilities">
          {visibleLocations.map((location) => {
            const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${location.latitude},${location.longitude}`)}`;
            return (
              <article className="wr-panel wr-mrf-card" key={location.id}>
                <div className="wr-mrf-card-head">
                  <span className="wr-mrf-icon"><i className="fa-solid fa-recycle" /></span>
                  <span className="wr-status is-active">ACTIVE</span>
                </div>
                <span className="wr-kicker">{location.barangay || "ROXAS"}</span>
                <h3>{location.name}</h3>
                <p className="wr-mrf-address"><i className="fa-solid fa-location-dot" />{location.address}</p>
                {location.description && <p className="wr-mrf-description">{location.description}</p>}
                <div className="wr-mrf-contact">
                  {location.contact_person && <span><i className="fa-solid fa-user" />{location.contact_person}</span>}
                  {location.contact_number && <a href={`tel:${location.contact_number}`}><i className="fa-solid fa-phone" />{location.contact_number}</a>}
                </div>
                <a className="wr-primary wr-mrf-directions" href={directionsUrl} target="_blank" rel="noopener noreferrer">
                  Get directions <i className="fa-solid fa-arrow-up-right-from-square" />
                </a>
              </article>
            );
          })}
        </section>
      ) : (
        <div className="wr-panel wr-empty-state">
          <span className="wr-empty-icon"><i className="fa-solid fa-map-location-dot" /></span>
          <h3>{locations.length ? "No facilities match that search" : "No active MRFs available yet"}</h3>
          <p>{locations.length ? "Try a different search term or barangay." : "Active recovery facilities will show here when they are added by your local team."}</p>
          {locations.length > 0 && <button type="button" className="wr-secondary" onClick={() => { setSearch(""); setBarangayFilter(""); }}>Clear filters <i className="fa-solid fa-rotate-right" /></button>}
        </div>
      )}
    </HouseholdShell>
  );
}
