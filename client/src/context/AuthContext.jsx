import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AuthContext } from '@/context/contexts';
import {
  fetchCurrentUser,
  loginUser,
  logoutAllSessions,
  logoutUser,
  registerUser,
} from '@/api/authApi';
import {
  beginAuthenticatedSession,
  clearAccessToken,
  getAccessToken,
  invalidateLocalSession,
  onCrossTabLogin,
  onCrossTabLogout,
  onSessionInvalidated,
  onSessionRestored,
  refreshAccessToken,
} from '@/api/authSession';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const hydrateSession = useCallback(async () => {
    setInitializing(true);
    try {
      if (getAccessToken()) {
        const response = await fetchCurrentUser();
        if (mountedRef.current) {
          setUser(response.data?.user || null);
        }
      } else {
        const { user: refreshedUser } = await refreshAccessToken({
          notifyOnFailure: false,
        });
        if (mountedRef.current) {
          setUser(refreshedUser || null);
        }
      }
    } catch {
      clearAccessToken();
      if (mountedRef.current) {
        setUser(null);
      }
    } finally {
      if (mountedRef.current) {
        setInitializing(false);
      }
    }
  }, []);

  useEffect(() => {
    hydrateSession();
  }, [hydrateSession]);

  useEffect(() => {
    const unsubInvalidated = onSessionInvalidated(() => {
      if (mountedRef.current) {
        setUser(null);
        setInitializing(false);
      }
    });

    const unsubRestored = onSessionRestored(({ user: nextUser }) => {
      if (mountedRef.current && nextUser) {
        setUser(nextUser);
      }
    });

    const unsubCrossTabLogout = onCrossTabLogout(() => {
      if (mountedRef.current) {
        setUser(null);
        setInitializing(false);
      }
    });

    const unsubCrossTabLogin = onCrossTabLogin(() => {
      if (!getAccessToken()) {
        hydrateSession();
      }
    });

    return () => {
      unsubInvalidated();
      unsubRestored();
      unsubCrossTabLogout();
      unsubCrossTabLogin();
    };
  }, [hydrateSession]);

  const register = useCallback(async (payload) => {
    const response = await registerUser(payload);
    const nextUser = response.data?.user || null;
    const accessToken = response.data?.accessToken || null;
    beginAuthenticatedSession({ token: accessToken, user: nextUser });
    setUser(nextUser);
    return response.data;
  }, []);

  const login = useCallback(async (payload) => {
    const response = await loginUser(payload);
    const nextUser = response.data?.user || null;
    const accessToken = response.data?.accessToken || null;
    beginAuthenticatedSession({ token: accessToken, user: nextUser });
    setUser(nextUser);
    return response.data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } finally {
      setUser(null);
    }
  }, []);

  const logoutAll = useCallback(async () => {
    try {
      await logoutAllSessions();
    } finally {
      invalidateLocalSession({ broadcast: true });
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      initializing,
      setUser,
      register,
      login,
      logout,
      logoutAll,
      refreshSession: hydrateSession,
    }),
    [user, initializing, register, login, logout, logoutAll, hydrateSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
