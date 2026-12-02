
import {
  apiClient,
  clearAuthToken,
  setAuthToken,
} from './apiClient';

/**
 * Authentication Service.
 * Supports Farmer and Administrator authentication.
 */

export const authService = {

  // ==========================================
  // FARMER LOGIN
  // ==========================================

  async login({ identifier, password }) {
    const response = await apiClient.post('/api/auth/login', {
      email: identifier.trim().toLowerCase(),
      password,
    });

    const data = response.data;

    if (data?.token) {
      setAuthToken(data.token);
    }

    return data;
  },


  // ==========================================
  // ADMIN LOGIN
  // ==========================================

  async adminLogin({ identifier, password }) {
    const response = await apiClient.post('/api/admin/login', {
      email: identifier.trim().toLowerCase(),
      password,
    });

    const data = response.data;

    if (data?.token && data?.user?.role === 'admin') {
      setAuthToken(data.token);
    } else {
      clearAuthToken();

      throw new Error(
        'Administrator authentication failed. Invalid account role.'
      );
    }

    return data;
  },


  // ==========================================
  // FARMER REGISTRATION
  // ==========================================

  async register(payload) {
    const response = await apiClient.post('/api/auth/register', {
      full_name: payload.full_name.trim(),
      email: payload.email.trim().toLowerCase(),
      password: payload.password,
      farm_name: payload.farm_name.trim(),
      farm_location: payload.farm_location.trim(),
      pond_count: Number(payload.pond_count),
    });

    const data = response.data;

    if (data?.token) {
      setAuthToken(data.token);
    }

    return data;
  },


  // ==========================================
  // FORGOT PASSWORD
  // ==========================================

  async forgotPassword({ email }) {
    const response = await apiClient.post(
      '/api/auth/forgot-password',
      {
        email: email.trim().toLowerCase(),
      }
    );

    return response.data;
  },


  // ==========================================
  // GET LOGGED-IN USER PROFILE
  // ==========================================

  async getProfile() {
    const response = await apiClient.get('/api/auth/profile');

    return response.data;
  },


  // ==========================================
  // UPDATE FARMER PROFILE
  // ==========================================

  async updateProfile(payload) {
    const response = await apiClient.put('/api/auth/profile', {
      full_name: payload.full_name.trim(),
      farm_name: payload.farm_name?.trim() || null,
      farm_location: payload.farm_location?.trim() || null,
      pond_count: Number(payload.pond_count),
    });

    return response.data;
  },


  // ==========================================
  // CHANGE PASSWORD
  // ==========================================

  async changePassword() {
    throw new Error(
      'Password change is not yet available. The backend endpoint needs to be implemented.'
    );
  },


  // ==========================================
  // LOGOUT
  // ==========================================

  async logout() {
    clearAuthToken();
  },

};
