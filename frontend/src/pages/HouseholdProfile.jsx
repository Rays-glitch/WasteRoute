import { useState } from "react";
import { Link } from "react-router-dom";
import HouseholdShell from "./HouseholdShell";
import useHouseholdProfile from "./useHouseholdProfile";
import { apiRequest } from "../services/api";
import useRoxasBarangays from "./useRoxasBarangays";
import LoadingSkeleton from "./LoadingSkeleton";
import "./HouseholdPages.css";

export default function HouseholdProfile() {
  const { barangays, loading: barangaysLoading, error: barangaysError } = useRoxasBarangays();
  const {
    user,
    household,
    setHousehold,
    dashboard,
    loading,
    error,
    setError,
  } = useHouseholdProfile({ includeHouseholdSize: true });
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");

  async function saveProfile(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    const formData = new FormData(event.currentTarget);
    const address = String(formData.get("address") || "").trim();
    const barangay = String(formData.get("barangay") || "").trim();
    const householdSize = Number(formData.get("household_size"));

    try {
      const response = await apiRequest("/household", {
        method: "PUT",
        body: JSON.stringify({
          address,
          barangay,
          household_size: householdSize,
        }),
      });
      const updatedHousehold =
        response?.household?.data ??
        response?.household ??
        response?.data?.household?.data ??
        response?.data?.household ??
        response?.data ??
        household;
      setHousehold((current) => ({
        ...current,
        ...updatedHousehold,
        household_size: updatedHousehold.household_size ?? householdSize,
      }));
      setSuccess(response?.message || "Your household profile was updated.");
    } catch (saveError) {
      setError(saveError.message || "Could not save your household profile.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) { return <LoadingSkeleton label="Loading your household profile" />; }

  const householdName = household?.name || household?.household_name || user?.name || "Household";
  const level = Math.max(1, Number(dashboard?.level ?? household?.level ?? 1));
  const ecoPoints = Number(dashboard?.eco_points ?? household?.eco_points ?? 0);
  const xp = Number(dashboard?.xp ?? household?.xp ?? 0);
  const levelName = level <= 1 ? "Seedling" : level <= 3 ? "Sprout" : level <= 5 ? "Sapling" : "Eco Guardian";

  return (
    <HouseholdShell
      activePage="profile"
      user={user}
      household={household}
      eyebrow="YOUR HOUSEHOLD ACCOUNT"
      title="My profile"
      description="Keep your household details up to date so local services can reach your community."
    >
      {error && <div className="wr-alert" role="alert"><i className="fa-solid fa-circle-exclamation" />{error}</div>}
      {success && <div className="wr-success" role="status"><i className="fa-solid fa-circle-check" />{success}</div>}

      <section className="wr-hero wr-module-hero wr-profile-hero">
        <div className="wr-hero-copy">
          <span className="wr-pill"><i className="fa-solid fa-house" /> YOUR COMMUNITY PROFILE</span>
          <h2>One household.<br /><em>One greener future.</em></h2>
          <p>These details connect your household to local collection schedules, recovery facilities, and community reports.</p>
          <Link to="/household-dashboard" className="wr-primary">Back to your journey <i className="fa-solid fa-arrow-right" /></Link>
        </div>
        <div className="wr-module-art wr-profile-art" aria-hidden="true"><i className="fa-solid fa-house-user" /><span><i className="fa-solid fa-seedling" /></span></div>
      </section>

      <section className="wr-profile-overview">
        <div className="wr-panel wr-profile-identity">
          <div className="wr-profile-avatar">{householdName.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "H"}</div>
          <div><span className="wr-kicker">HOUSEHOLD EXPLORER</span><h2>{householdName}</h2><p>{user?.email || "Account email not available"}</p></div>
        </div>
        <div className="wr-panel wr-profile-rank">
          <span className="wr-rank-icon"><i className="fa-solid fa-seedling" /></span>
          <div><small>YOUR ECO RANK</small><b>{levelName} <span>Â· Lvl {level}</span></b><p>{xp.toLocaleString()} XP <span>Â·</span> {ecoPoints.toLocaleString()} eco points</p></div>
        </div>
      </section>

      <section className="wr-panel wr-profile-edit">
        <div className="wr-panel-head"><div><span className="wr-kicker">LOCAL SERVICE DETAILS</span><h2>Household information</h2></div><span className="wr-calendar-icon"><i className="fa-solid fa-pen-to-square" /></span></div>
        <form className="wr-profile-form" onSubmit={saveProfile}>
          <label className="wr-profile-form-wide"><span>Home address</span><input name="address" defaultValue={household?.address || ""} maxLength="255" autoComplete="street-address" required /></label>
          <label><span>Barangay</span><select name="barangay" defaultValue={household?.barangay || ""} autoComplete="address-level3" required disabled={barangaysLoading || Boolean(barangaysError)}><option value="">Select your barangay</option>{household?.barangay && !barangays.includes(household.barangay) && <option value={household.barangay} disabled>{household.barangay} â€” choose a current barangay</option>}{barangays.map((barangay) => <option key={barangay} value={barangay}>{barangay}</option>)}</select>{barangaysError && <small className="wr-field-error">{barangaysError}</small>}</label>
          <label><span>Household size</span><input name="household_size" type="number" min="1" step="1" defaultValue={household?.household_size || 1} required /><small>Number of people in your household</small></label>
          <div className="wr-profile-form-actions"><p><i className="fa-solid fa-circle-info" /> Your account name and email are managed by your sign-in profile.</p><button type="submit" className="wr-primary" disabled={saving}>{saving ? "Saving changesâ€¦" : "Save changes"} <i className="fa-solid fa-check" /></button></div>
        </form>
      </section>
    </HouseholdShell>
  );
}
