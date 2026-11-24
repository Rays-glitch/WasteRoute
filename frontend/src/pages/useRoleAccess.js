import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "../services/api";

const roleHome = {
  household: "/household-dashboard",
  menro: "/menro-dashboard",
  collector: "/collector-dashboard",
};

export default function useRoleAccess(expectedRole) {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function verifyRole() {
      if (!localStorage.getItem("wasteroute_token")) {
        navigate("/login", { replace: true });
        return;
      }

      try {
        const response = await apiRequest("/user", { method: "GET" });
        const account = response?.user ?? response?.data?.user ?? response?.data ?? response;
        if (!active) return;

        if (account?.role !== expectedRole) {
          navigate(roleHome[account?.role] || "/login", { replace: true });
          return;
        }

        setUser(account);
      } catch (requestError) {
        if (!active) return;
        if (requestError.status === 401) {
          localStorage.removeItem("wasteroute_token");
          localStorage.removeItem("wasteroute_user");
          navigate("/login", { replace: true });
          return;
        }
        setError(requestError.message || "Could not verify your account.");
      } finally {
        if (active) setLoading(false);
      }
    }

    verifyRole();
    return () => {
      active = false;
    };
  }, [expectedRole, navigate]);

  return { user, loading, error, setError };
}
