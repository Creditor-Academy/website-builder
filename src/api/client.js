import axios from 'axios';
import { isProtectedAppPath } from '@/lib/authPaths';
import { secureApiBaseUrl } from '@/lib/httpsGuard';

export const API_BASE_URL = secureApiBaseUrl(
  import.meta.env.VITE_API_BASE_URL || 'https://api.webstudio.lmsathena.com/api/v1',
  typeof window !== 'undefined' ? window.location?.protocol : undefined,
);
/** Platform host for published subdomains (no protocol). */
export const SITE_HOST = String(import.meta.env.VITE_SITE_HOST || 'webstudio.lmsathena.com')
  .replace(/^https?:\/\//, '')
  .replace(/\/$/, '');

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 20000,
});

let csrfToken = null;
let csrfTokenPromise = null;

export const fetchCsrfToken = async () => {
  if (csrfToken) return csrfToken;
  if (!csrfTokenPromise) {
    csrfTokenPromise = axios.get(`${API_BASE_URL}/csrf-token`, { withCredentials: true })
      .then(res => {
        csrfToken = res.data.token;
        return csrfToken;
      })
      .catch(err => {
        console.error('Failed to fetch CSRF token', err);
        csrfTokenPromise = null;
        return null;
      });
  }
  return csrfTokenPromise;
};

export const clearCsrfToken = () => {
  csrfToken = null;
  csrfTokenPromise = null;
};

const removeCsrfHeader = (headers) => {
  if (!headers) return;
  if (typeof headers.delete === 'function') {
    headers.delete('x-csrf-token');
    return;
  }
  for (const key of Object.keys(headers)) {
    if (key.toLowerCase() === 'x-csrf-token') {
      delete headers[key];
    }
  }
};

const markSessionExpired = () => {
  try {
    sessionStorage.setItem('authRedirectReason', 'session-expired');
  } catch {
    /* ignore */
  }
};

const clearStoredUserLocal = () => {
  localStorage.removeItem('user');
  clearCsrfToken();
};

const notifySessionExpired = () => {
  const hadUser = !!localStorage.getItem('user');
  clearStoredUserLocal();
  if (!hadUser) return;
  markSessionExpired();
  window.dispatchEvent(new CustomEvent('auth:session-expired'));
};

const redirectToLogin = () => {
  const { pathname } = window.location;
  if (!isProtectedAppPath(pathname)) return;
  window.location.href = '/login';
};

apiClient.interceptors.request.use(async (config) => {
  const method = config.method?.toLowerCase();
  if (method && ['post', 'put', 'patch', 'delete'].includes(method)) {
    const token = await fetchCsrfToken();
    if (token) {
      config.headers['x-csrf-token'] = token;
    }
  }
  return config;
});

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve();
  });
  failedQueue = [];
};

apiClient.interceptors.response.use(
  (response) => {
    // If we just logged in or registered, clear the CSRF token so the next request fetches a new one bound to the new session
    if (response.config.url?.includes('/auth/login') || response.config.url?.includes('/auth/register') || response.config.url?.includes('/auth/google')) {
      clearCsrfToken();
    }
    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      const hasStoredUser = Boolean(localStorage.getItem('user'));
      const skipRedirect = Boolean(originalRequest.skipAuthRedirect) || !isProtectedAppPath(window.location.pathname);

      // Don't retry refresh if:
      // 1) The client has no stored user (unauthenticated visitor / already logged out)
      // 2) The request explicitly opted out of auth refresh
      // 3) The failed request is already a refresh or login request
      if (
        !hasStoredUser ||
        Boolean(originalRequest.skipAuthRefresh) ||
        originalRequest.url?.includes('/auth/refresh-token') ||
        originalRequest.url?.includes('/auth/login') ||
        originalRequest.url?.includes('/auth/google')
      ) {
        if (!skipRedirect && hasStoredUser) {
          notifySessionExpired();
          redirectToLogin();
        }
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then(() => {
          originalRequest._retry = true;
          removeCsrfHeader(originalRequest.headers);
          return apiClient(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        await axios.post(`${API_BASE_URL}/auth/refresh-token`, {}, { withCredentials: true });
        clearCsrfToken();
        removeCsrfHeader(originalRequest.headers);
        processQueue(null);
        return apiClient(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError);
        const status = refreshError?.response?.status;
        if (status === 401 || status === 403) {
          clearStoredUserLocal();
          if (!skipRedirect) {
            notifySessionExpired();
            redirectToLogin();
          }
        }
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;