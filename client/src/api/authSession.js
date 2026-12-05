import axios from 'axios';
import { normalizeClientError } from '@/utils/errorHandler';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';
const AUTH_CHANNEL_NAME = 'pingspace_auth_channel';
const REFRESH_LOCK_NAME = 'pingspace_auth_refresh_lock';

const TAB_ID =
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `tab-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

// In-memory access token only (never persisted to localStorage/sessionStorage)
let accessToken = null;
let sessionGeneration = 0;
let refreshPromise = null;

const invalidatedListeners = new Set();
const restoredListeners = new Set();
const crossTabLoginListeners = new Set();
const crossTabLogoutListeners = new Set();

const refreshHttpClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

let authChannel = null;
const getAuthChannel = () => {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
    return null;
  }
  if (!authChannel) {
    authChannel = new BroadcastChannel(AUTH_CHANNEL_NAME);
    authChannel.onmessage = (event) => {
      const data = event?.data;
      if (!data || data.senderId === TAB_ID) return;

      if (data.type === 'LOGOUT') {
        sessionGeneration += 1;
        accessToken = null;
        crossTabLogoutListeners.forEach((listener) => listener());
      } else if (data.type === 'LOGIN') {
        crossTabLoginListeners.forEach((listener) => listener());
      }
    };
  }
  return authChannel;
};

// Initialize BroadcastChannel listener immediately in browser environments
if (typeof window !== 'undefined') {
  getAuthChannel();
}

const broadcastAuthEvent = (type) => {
  try {
    getAuthChannel()?.postMessage({ type, senderId: TAB_ID, timestamp: Date.now() });
  } catch {
    // Ignore BroadcastChannel errors in restricted contexts
  }
};

const withRefreshLock = async (task) => {
  if (typeof navigator !== 'undefined' && navigator.locks?.request) {
    return navigator.locks.request(REFRESH_LOCK_NAME, task);
  }
  return task();
};

export const getAccessToken = () => accessToken;

export const setAccessToken = (token) => {
  accessToken = typeof token === 'string' && token.trim() ? token.trim() : null;
};

export const clearAccessToken = () => {
  accessToken = null;
};

export const beginAuthenticatedSession = ({ token, user } = {}) => {
  sessionGeneration += 1;
  setAccessToken(token);
  if (user) {
    restoredListeners.forEach((listener) => listener({ user, accessToken }));
  }
  broadcastAuthEvent('LOGIN');
};

export const invalidateLocalSession = ({ broadcast = false } = {}) => {
  sessionGeneration += 1;
  accessToken = null;
  invalidatedListeners.forEach((listener) => listener());
  if (broadcast) {
    broadcastAuthEvent('LOGOUT');
  }
};

export const onSessionInvalidated = (listener) => {
  invalidatedListeners.add(listener);
  return () => invalidatedListeners.delete(listener);
};

export const onSessionRestored = (listener) => {
  restoredListeners.add(listener);
  return () => restoredListeners.delete(listener);
};

export const onCrossTabLogin = (listener) => {
  crossTabLoginListeners.add(listener);
  return () => crossTabLoginListeners.delete(listener);
};

export const onCrossTabLogout = (listener) => {
  crossTabLogoutListeners.add(listener);
  return () => crossTabLogoutListeners.delete(listener);
};

/**
 * Refreshes the in-memory access token using the HttpOnly refresh cookie.
 * Deduplicates concurrent calls within this tab and serializes across browser tabs
 * using the Web Locks API so single-use refresh token rotation never collides.
 */
export const refreshAccessToken = ({ notifyOnFailure = true } = {}) => {
  if (refreshPromise) {
    return refreshPromise;
  }

  const generationAtStart = sessionGeneration;

  refreshPromise = withRefreshLock(async () => {
    if (generationAtStart !== sessionGeneration) {
      throw normalizeClientError({
        message: 'Session state changed before refresh completed',
        code: 'SESSION_CANCELLED',
        statusCode: 401,
      });
    }

    try {
      const response = await refreshHttpClient.post('/auth/refresh');
      const payload = response.data;
      const nextToken = payload?.data?.accessToken || null;
      const user = payload?.data?.user || null;

      if (generationAtStart !== sessionGeneration) {
        throw normalizeClientError({
          message: 'Session was logged out while refreshing',
          code: 'SESSION_CANCELLED',
          statusCode: 401,
        });
      }

      if (!nextToken || !user) {
        throw normalizeClientError({
          message: 'Invalid refresh response from server',
          code: 'INVALID_REFRESH_RESPONSE',
          statusCode: 401,
        });
      }

      setAccessToken(nextToken);
      restoredListeners.forEach((listener) => listener({ user, accessToken: nextToken }));

      return { user, accessToken: nextToken };
    } catch (error) {
      const normalized =
        error?.statusCode !== undefined && error?.code ? error : normalizeClientError(error);

      if (normalized.statusCode === 401 || normalized.statusCode === 403) {
        clearAccessToken();
        if (notifyOnFailure && generationAtStart === sessionGeneration) {
          invalidatedListeners.forEach((listener) => listener(normalized));
        }
      }

      throw normalized;
    }
  }).finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
};

/**
 * Coordinates logout across locks and tabs so an in-flight refresh cannot
 * race ahead of server-side session revocation.
 */
export const performLogoutRequest = async () => {
  const tokenBeforeClear = accessToken;
  sessionGeneration += 1;
  clearAccessToken();

  try {
    await withRefreshLock(async () => {
      await refreshHttpClient.post(
        '/auth/logout',
        {},
        tokenBeforeClear
          ? {
              headers: {
                Authorization: `Bearer ${tokenBeforeClear}`,
              },
            }
          : undefined
      );
    });
  } finally {
    broadcastAuthEvent('LOGOUT');
  }
};
