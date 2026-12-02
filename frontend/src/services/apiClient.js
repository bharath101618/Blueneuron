
import axios from 'axios';

// ==========================================
// AUTHENTICATION TOKEN MANAGEMENT
// ==========================================

// JWT is stored in memory only.
let inMemoryToken = null;
let unauthorizedHandler = null;

export function setAuthToken(token) {
  inMemoryToken = token || null;
}

export function getAuthToken() {
  return inMemoryToken;
}

export function clearAuthToken() {
  inMemoryToken = null;
}

export function registerUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

// ==========================================
// API CONFIGURATION
// ==========================================

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    Accept: 'application/json',
  },
});

// ==========================================
// REQUEST INTERCEPTOR
// ==========================================

apiClient.interceptors.request.use(
  (config) => {
    // Attach JWT to protected requests.
    if (inMemoryToken) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${inMemoryToken}`;
    }

    // Handle image uploads using FormData.
    if (
      typeof FormData !== 'undefined' &&
      config.data instanceof FormData
    ) {
      if (config.headers) {
        delete config.headers['Content-Type'];
        delete config.headers['content-type'];
      }
    } else if (config.data !== undefined && config.data !== null) {
      config.headers = config.headers || {};
      config.headers['Content-Type'] = 'application/json';
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// ==========================================
// RESPONSE INTERCEPTOR
// ==========================================

apiClient.interceptors.response.use(
  (response) => response,

  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || '';

    // Do not log out users when login credentials are incorrect.
    const isLoginRequest =
      requestUrl.includes('/auth/login') ||
      requestUrl.includes('/admin/login');

    if (status === 401 && !isLoginRequest) {
      clearAuthToken();

      if (typeof unauthorizedHandler === 'function') {
        unauthorizedHandler();
      }
    }

    return Promise.reject(normalizeApiError(error));
  }
);

// ==========================================
// ERROR NORMALIZATION
// ==========================================

export function normalizeApiError(error) {
  // Backend/network unavailable.
  if (!error.response) {
    return {
      status: 0,
      code: 'BACKEND_UNAVAILABLE',
      isBackendUnavailable: true,
      isUnauthorized: false,
      isModelNotConnected: false,
      messageKey: 'errors.backendUnavailable',
      detail:
        'Backend API server is not connected. Please check your backend.',
    };
  }

  const { status, data } = error.response;

  const detail =
    typeof data?.detail === 'string'
      ? data.detail
      : data?.message || 'Unable to process request.';

  // Unauthorized request.
  if (status === 401) {
    return {
      status,
      code: 'UNAUTHORIZED',
      isUnauthorized: true,
      isBackendUnavailable: false,
      isModelNotConnected: false,
      messageKey: 'errors.unauthorized',
      detail:
        detail || 'Your session has expired. Please log in again.',
    };
  }

  // Disease model unavailable.
  if (
    status === 503 ||
    status === 501 ||
    data?.code === 'MODEL_NOT_CONNECTED'
  ) {
    return {
      status,
      code: 'MODEL_NOT_CONNECTED',
      isModelNotConnected: true,
      isBackendUnavailable: false,
      isUnauthorized: false,
      messageKey: 'errors.modelNotConnected',
      detail:
        detail ||
        'The trained disease detection model is not connected yet.',
    };
  }

  // API endpoint unavailable.
  if (status === 404) {
    return {
      status,
      code: 'ENDPOINT_NOT_READY',
      isBackendUnavailable: false,
      isUnauthorized: false,
      isModelNotConnected: false,
      messageKey: 'errors.endpointNotReady',
      detail:
        detail || 'The requested API endpoint is not available.',
    };
  }

  // Backend errors.
  if (status >= 500) {
    return {
      status,
      code: 'BACKEND_ERROR',
      isBackendUnavailable: true,
      isUnauthorized: false,
      isModelNotConnected: false,
      messageKey: 'errors.backendUnavailable',
      detail: detail || 'The backend encountered an error.',
    };
  }

  // Validation and other API errors.
  return {
    status,
    code: data?.code || 'API_ERROR',
    isBackendUnavailable: false,
    isUnauthorized: false,
    isModelNotConnected: false,
    messageKey: 'errors.requestFailed',
    detail,
  };
}

// ==========================================
// EXPORTS
// ==========================================

// Supports both import styles:
//
// import apiClient from './services/apiClient';
// import { apiClient } from './services/apiClient';

export { apiClient };
export default apiClient;
