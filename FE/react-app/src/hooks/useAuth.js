import { useCallback } from "react";
import { useNavigate } from "react-router-dom";

/**
 * Reads the current user from localStorage without altering auth behavior.
 */
export function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem("currentuser") || "null");
  } catch {
    return null;
  }
}

/**
 * Provides the stored user and a logout handler that clears localStorage and redirects to /login.
 */
export function useAuth() {
  const navigate = useNavigate();
  const user = getStoredUser();

  const logout = useCallback(() => {
    localStorage.removeItem("currentuser");
    navigate("/login");
  }, [navigate]);

  return { user, logout };
}
