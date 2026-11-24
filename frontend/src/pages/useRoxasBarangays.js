import { useEffect, useState } from "react";
import { apiRequest } from "../services/api";

export default function useRoxasBarangays() {
  const [barangays, setBarangays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    apiRequest("/locations/barangays")
      .then((response) => {
        const values = response?.data;
        if (!Array.isArray(values) || values.length !== 20) {
          throw new Error("The Roxas barangay list could not be verified.");
        }
        if (active) setBarangays(values);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || "Could not load Roxas barangays.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return { barangays, loading, error };
}
