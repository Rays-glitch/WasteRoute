import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "../services/api";

function getUser(response) {
  return response?.user ?? response?.data?.user ?? response;
}

function getHousehold(response) {
  return (
    response?.data?.household ??
    response?.household?.data ??
    response?.household ??
    response?.data ??
    response
  );
}

export default function useHouseholdProfile({
  includeHouseholdSize = false,
  includeDashboard = false,
} = {}) {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [household, setHousehold] = useState(null);
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      if (!localStorage.getItem("wasteroute_token")) {
        navigate("/login");
        return;
      }

      try {
        const query = new URLSearchParams();
        if (includeHouseholdSize) query.set("include_household_size", "true");
        if (!includeDashboard) query.set("include_dashboard", "false");
        const queryString = query.toString();
        const householdResponse = await apiRequest(
          `/household${queryString ? `?${queryString}` : ""}`,
          { method: "GET" },
        );
        const userResponse = householdResponse?.data?.user
          || await apiRequest("/user", { method: "GET" });
        if (!active) return;

        setUser(getUser(userResponse));
        setHousehold(getHousehold(householdResponse));
        setDashboard(householdResponse?.data?.dashboard ?? householdResponse?.dashboard ?? null);
      } catch (loadError) {
        if (active) setError(loadError.message || "Could not load household profile.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProfile();
    return () => {
      active = false;
    };
  }, [includeDashboard, includeHouseholdSize, navigate]);

  return { user, household, setHousehold, dashboard, loading, error, setError };
}
