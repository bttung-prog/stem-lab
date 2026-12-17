import axios from "axios";

const DEFAULT_API_BASE_URL = "http://localhost:8000/api/v1";

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_BASE_URL
).replace(/\/+$/, "");

const ACCESS_TOKEN_STORAGE_KEY = "stem_lab_access_token";

let accessToken = null;
let refreshPromise = null;
let onAuthExpired = null;

function readStoredAccessToken() {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return window.localStorage.getItem(ACCESS_TOKEN_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

function writeStoredAccessToken(token) {
  if (typeof window === "undefined") {
    return;
  }
  try {
    if (token) {
      window.localStorage.setItem(ACCESS_TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(ACCESS_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Skip if the browser blocks localStorage
  }
}

export function getAccessToken() {
  if (!accessToken) {
    accessToken = readStoredAccessToken();
  }
  return accessToken;
}

export function setAccessToken(token) {
  accessToken = token || null;
  writeStoredAccessToken(accessToken);
}

export function clearAccessToken() {
  accessToken = null;
  writeStoredAccessToken(null);
}

export function setOnAuthExpired(handler) {
  onAuthExpired = typeof handler === "function" ? handler : null;
}

const commonConfig = {
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
};

// Dedicated instance for refresh-token requests to avoid interceptor loops
const rawAxios = axios.create(commonConfig);

// Main instance used for all API requests across the app
const api = axios.create(commonConfig);

const AUTH_NO_REFRESH_PATHS = [
  "/auth/login",
  "/auth/register",
  "/auth/google",
  "/auth/refresh-token",
  "/auth/logout",
  "/auth/forgot-password/",
];

function shouldSkipRefresh(config) {
  if (!config || config._retry || config.skipAuthRefresh) {
    return true;
  }

  const url = String(config.url || "");
  return AUTH_NO_REFRESH_PATHS.some((path) => url.includes(path));
}

export async function refreshAccessToken() {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = rawAxios
    .post("/auth/refresh-token")
    .then((response) => {
      const nextToken = response?.data?.data?.accessToken || null;
      if (!nextToken) {
        throw new Error("Không nhận được access token mới từ máy chủ.");
      }
      setAccessToken(nextToken);
      return nextToken;
    })
    .catch((error) => {
      clearAccessToken();
      throw error;
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
}

// Request interceptor: attach the Bearer access token to outgoing requests
api.interceptors.request.use(
  (config) => {
    const token = getAccessToken();
    // Skip attaching auth header for public endpoints that opt out via skipAuth
    if (token && !config.skipAuth) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// Response interceptor: refresh the access token on 401 and retry the failed request once
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error?.response?.status;
    const originalRequest = error?.config;

    if (status === 401 && !shouldSkipRefresh(originalRequest)) {
      // Mark request to prevent infinite retry loops if it still returns 401
      originalRequest._retry = true;
      try {
        // Request a new access token and replay the original request with it
        const nextToken = await refreshAccessToken();
        originalRequest.headers = originalRequest.headers || {};
        originalRequest.headers.Authorization = `Bearer ${nextToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        // Refresh failed (session expired): clear token and notify AuthContext
        clearAccessToken();
        onAuthExpired?.();
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  },
);

export function getApiFieldErrors(error) {
  const errors = error?.response?.data?.errors;
  if (errors && typeof errors === "object" && !Array.isArray(errors)) {
    return errors;
  }
  return {};
}

export function getApiErrorMessage(
  error,
  fallbackMessage = "Đã xảy ra lỗi. Vui lòng thử lại sau.",
) {
  const data = error?.response?.data;

  if (data) {
    const fieldErrors = data.errors;
    if (
      fieldErrors &&
      typeof fieldErrors === "object" &&
      !Array.isArray(fieldErrors)
    ) {
      for (const value of Object.values(fieldErrors)) {
        if (Array.isArray(value) && value.length > 0 && value[0]) {
          return String(value[0]);
        }
        if (typeof value === "string" && value.trim()) {
          return value;
        }
      }
    }

    if (typeof data.message === "string" && data.message.trim()) {
      return data.message;
    }
  }

  if (!error?.response) {
    return "Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối và thử lại.";
  }

  return fallbackMessage;
}

export default api;
