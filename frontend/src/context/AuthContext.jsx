import { createContext, useContext, useMemo, useState } from "react";
import { login as loginRequest } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("pad_token"));
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem("pad_user");
    return raw ? JSON.parse(raw) : null;
  });

  async function signIn(email, password) {
    const data = await loginRequest(email, password);
    localStorage.setItem("pad_token", data.access_token);
    localStorage.setItem("pad_user", JSON.stringify(data.user));
    setToken(data.access_token);
    setUser(data.user);
    return data.user;
  }

  function signOut() {
    localStorage.removeItem("pad_token");
    localStorage.removeItem("pad_user");
    localStorage.removeItem("pad_current_upload");
    setToken(null);
    setUser(null);
  }

  const value = useMemo(
    () => ({ token, user, isAuthenticated: Boolean(token), signIn, signOut }),
    [token, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
