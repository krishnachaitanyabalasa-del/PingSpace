import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import {
  fetchCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from '@/api/authApi';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);

  const hydrateSession = useCallback(async () => {
    setInitializing(true);
    try {
      const response = await fetchCurrentUser();
      setUser(response.data?.user || null);
    } catch {
      setUser(null);
    } finally {
      setInitializing(false);
    }
  }, []);

  useEffect(() => {
    hydrateSession();
  }, [hydrateSession]);

  const register = useCallback(async (payload) => {
    const response = await registerUser(payload);
    setUser(response.data?.user || null);
    return response.data;
  }, []);

  const login = useCallback(async (payload) => {
    const response = await loginUser(payload);
    setUser(response.data?.user || null);
    return response.data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } finally {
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
      refreshSession: hydrateSession,
    }),
    [user, initializing, register, login, logout, hydrateSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthContext;
