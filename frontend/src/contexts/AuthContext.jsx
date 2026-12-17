"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  clearAccessToken,
  getAccessToken,
  setAccessToken,
  setOnAuthExpired,
} from "@/lib/axios";
import {
  getCurrentUser,
  loginAccount,
  loginWithGoogleToken,
  logoutAccount,
} from "@/services/authService";

const AuthContext = createContext(null);

// Deduplicate the initial session restore (prevents React StrictMode double-mount from rotating the refresh token twice)
let initialBootstrapPromise = null;

// Restores the user session once on app load using the stored accessToken (cached in initialBootstrapPromise)
function runInitialBootstrap() {
  if (!initialBootstrapPromise) {
    initialBootstrapPromise = (async () => {
      const existingToken = getAccessToken();
      if (!existingToken) {
        return null;
      }

      try {
        // If the stored accessToken is expired, the Axios interceptor will refresh it and retry automatically
        const meResponse = await getCurrentUser();
        return meResponse?.data || null;
      } catch {
        clearAccessToken();
        return null;
      }
    })();
  }

  return initialBootstrapPromise;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    setOnAuthExpired(() => {
      if (active) {
        setUser(null);
      }
    });

    runInitialBootstrap()
      .then((hydratedUser) => {
        if (active) {
          setUser(hydratedUser);
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
      setOnAuthExpired(null);
    };
  }, []);

  const login = useCallback(async ({ username, password }) => {
    const result = await loginAccount({ username, password });
    const nextToken = result?.data?.accessToken || null;
    const nextUser = result?.data?.user || null;

    setAccessToken(nextToken);
    setUser(nextUser);
    initialBootstrapPromise = Promise.resolve(nextUser);

    return result;
  }, []);

  const loginWithGoogle = useCallback(async (idToken) => {
    const result = await loginWithGoogleToken(idToken);
    const nextToken = result?.data?.accessToken || null;
    const nextUser = result?.data?.user || null;

    setAccessToken(nextToken);
    setUser(nextUser);
    initialBootstrapPromise = Promise.resolve(nextUser);

    return result;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutAccount();
    } catch {
      // Always clear client session state even on network errors so the user can still sign out
    } finally {
      clearAccessToken();
      setUser(null);
      initialBootstrapPromise = Promise.resolve(null);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const meResponse = await getCurrentUser();
    const nextUser = meResponse?.data || null;
    setUser(nextUser);
    initialBootstrapPromise = Promise.resolve(nextUser);
    return nextUser;
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      login,
      loginWithGoogle,
      logout,
      refreshUser,
    }),
    [user, isLoading, login, loginWithGoogle, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth phải được gọi bên trong AuthProvider.");
  }
  return context;
}
