import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import HouseholdShell from "./HouseholdShell";
import useHouseholdProfile from "./useHouseholdProfile";
import { apiRequest } from "../services/api";
import "./HouseholdPages.css";

export default function HouseholdMRF() {
  const { user, household, loading, error: profileError } = useHouseholdProfile();
  const [locations, setLocations] = useState([]);
  const [locationsLoading, setLocationsLoading] = useState(true);
  const [locationsError, setLocationsError] = useState("");
  const [search, setSearch] = useState("");
  const [barangayFilter, setBarangayFilter] = useState("");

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

  const barangays = [...new Set(locations.map((location) => location.barangay).filter(Boolean))].sort();
  const visibleLocations = locations.filter((location) => {
    const matchesBarangay = !barangayFilter || location.barangay === barangayFilter;
    const searchText = `${location.name || ""} ${location.barangay || ""} ${location.address || ""} ${location.description || ""}`.toLowerCase();
    return matchesBarangay && searchText.includes(search.trim().toLowerCase());
  });

  if (loading) {
    return <div className="wr-state"><span className="wr-loader" /><p>Finding local recovery centers…</p></div>;
  }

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
          <p>Explore active MRFs around Roxas, check what’s close by, and open directions before you go.</p>
          <Link to="/household-segregation" className="wr-primary">Learn what goes where <i className="fa-solid fa-arrow-right" /></Link>
        </div>
        <div className="wr-module-art wr-mrf-art" aria-hidden="true"><i className="fa-solid fa-map-location-dot" /><span><i className="fa-solid fa-recycle" /></span></div>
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
        <div className="wr-panel wr-empty-state"><span className="wr-loader" /><p>Loading active recovery facilities…</p></div>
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
