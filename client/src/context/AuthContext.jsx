import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { getMe } from '../services/api';

const AuthContext = createContext(null);

const INACTIVITY_TIMEOUT_MS = 15 * 60 * 1000;

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);
  const inactivityTimer = useRef(null);

  const clearAuth = useCallback((expired = false) => {
    localStorage.removeItem('token');
    localStorage.removeItem('expiresAt');
    setUser(null);
    if (expired) {
      setSessionExpired(true);
    }
    if (inactivityTimer.current) {
      clearTimeout(inactivityTimer.current);
    }
  }, []);

  const resetInactivityTimer = useCallback(() => {
    if (inactivityTimer.current) {
      clearTimeout(inactivityTimer.current);
    }
    inactivityTimer.current = setTimeout(() => {
      clearAuth(true);
    }, INACTIVITY_TIMEOUT_MS);
  }, [clearAuth]);

  const checkSession = useCallback(async () => {
    const token = localStorage.getItem('token');
    const expiresAt = localStorage.getItem('expiresAt');

    if (!token || !expiresAt) {
      setLoading(false);
      return;
    }

    if (new Date(expiresAt) <= new Date()) {
      clearAuth(true);
      setLoading(false);
      return;
    }

    try {
      const data = await getMe();
      const normalizedUser = {
        ...data.user,
        role: data.user?.role || 'student',
      };
      setUser(normalizedUser);
      setSessionExpired(false);
      resetInactivityTimer();
    } catch {
      clearAuth(true);
    } finally {
      setLoading(false);
    }
  }, [clearAuth, resetInactivityTimer]);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  useEffect(() => {
    const events = ['mousedown', 'keydown', 'scroll', 'touchstart'];
    function handleActivity() {
      if (user) resetInactivityTimer();
    }
    events.forEach((e) => window.addEventListener(e, handleActivity));
    return () => events.forEach((e) => window.removeEventListener(e, handleActivity));
  }, [user, resetInactivityTimer]);

  const loginSuccess = useCallback((token, expiresAt, userData) => {
    const normalizedUser = {
      ...userData,
      role: userData?.role || 'student',
    };
    localStorage.setItem('token', token);
    localStorage.setItem('expiresAt', expiresAt);
    setUser(normalizedUser);
    setSessionExpired(false);
    resetInactivityTimer();
  }, [resetInactivityTimer]);

  const dismissExpired = useCallback(() => {
    setSessionExpired(false);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, sessionExpired, loginSuccess, logout: clearAuth, dismissExpired, checkSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
