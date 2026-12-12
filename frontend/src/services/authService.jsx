import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { apiRequest, getAuthToken, setAuthToken } from "./api";

const USER_STORAGE_KEY = "rescueconnect_user";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(USER_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(Boolean(getAuthToken()));

  const persistUser = (userData) => {
    setUser(userData);
    if (userData) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(userData));
    } else {
      localStorage.removeItem(USER_STORAGE_KEY);
    }
  };

  const refreshProfile = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      setLoading(false);
      return null;
    }
    try {
      const res = await apiRequest("/auth/me");
      if (res?.user) {
        persistUser(res.user);
      }
      return res;
    } catch (err) {
      if (err.status === 401) {
        setAuthToken(null);
        persistUser(null);
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const login = async (email, password) => {
    const res = await apiRequest("/auth/login", {
      method: "POST",
      body: { email, password },
    });
    setAuthToken(res.access_token);
    persistUser(res.user);
    return res.user;
  };

  const register = async (formData) => {
    const res = await apiRequest("/auth/register", {
      method: "POST",
      body: formData,
    });
    setAuthToken(res.access_token);
    persistUser(res.user);
    return res.user;
  };

  const logout = () => {
    setAuthToken(null);
    persistUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user && getAuthToken()),
        isAdmin: user?.role === "admin",
        login,
        register,
        logout,
        refreshProfile,
        setUser: persistUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
