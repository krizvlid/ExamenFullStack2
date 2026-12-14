import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { api, clearSession, getSession, saveSession } from "../servicioApi.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(getSession);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    function syncSession() {
      setSession(getSession());
    }
    function expireSession() {
      setSession(null);
      const from = `${location.pathname}${location.search}`;
      navigate("/tienda/login", { replace: true, state: { from, sessionExpired: true } });
    }
    window.addEventListener("sake:session-changed", syncSession);
    window.addEventListener("storage", syncSession);
    window.addEventListener("sake:session-expired", expireSession);
    return () => {
      window.removeEventListener("sake:session-changed", syncSession);
      window.removeEventListener("storage", syncSession);
      window.removeEventListener("sake:session-expired", expireSession);
    };
  }, [location.pathname, location.search, navigate]);

  const signIn = useCallback(async (credentials) => {
    const tokens = await api.post("/api/v1/auth/login", credentials);
    return saveSession(tokens);
  }, []);

  const signInWithGoogle = useCallback(async (credential) => {
    const tokens = await api.post("/api/v1/auth/google", { credential });
    return saveSession(tokens);
  }, []);

  const register = useCallback((details) => api.post("/api/v1/auth/register", details), []);

  const signOut = useCallback(async () => {
    let requestError;
    if (getSession()) {
      try {
        await api.post("/api/v1/auth/logout", {});
      } catch (error) {
        requestError = error;
      }
    }
    clearSession();
    setSession(null);
    if (requestError) throw requestError;
  }, []);

  const value = useMemo(() => ({
    session,
    user: session?.usuario ?? null,
    signIn,
    signInWithGoogle,
    register,
    signOut,
  }), [session, signIn, signInWithGoogle, register, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth debe usarse dentro de AuthProvider.");
  return context;
}
