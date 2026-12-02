
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

import { authService } from '../services/authService';

import {
  clearAuthToken,
  getAuthToken,
  registerUnauthorizedHandler,
} from '../services/apiClient';

const AuthContext = createContext(null);

const REQUIRE_AUTH = import.meta.env.VITE_REQUIRE_AUTH === 'true';


export function AuthProvider({ children }) {

  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [backendConnected, setBackendConnected] = useState(false);


  // ==========================================
  // ROLE INFORMATION
  // ==========================================

  const isAdmin = user?.role === 'admin';
  const isFarmer = user?.role === 'farmer';


  // ==========================================
  // CLEAR AUTHENTICATION SESSION
  // ==========================================

  const clearSession = useCallback(() => {
    clearAuthToken();
    setUser(null);
    setIsAuthenticated(false);
  }, []);


  // ==========================================
  // HANDLE EXPIRED OR INVALID SESSIONS
  // ==========================================

  const handleUnauthorized = useCallback(() => {
    clearSession();
  }, [clearSession]);


  useEffect(() => {

    registerUnauthorizedHandler(handleUnauthorized);

    return () => {
      registerUnauthorizedHandler(null);
    };

  }, [handleUnauthorized]);


  // ==========================================
  // REFRESH FARMER PROFILE
  // ==========================================

  const refreshProfile = useCallback(async () => {

    if (!getAuthToken()) {
      clearSession();
      return null;
    }

    try {

      const profile = await authService.getProfile();

      const currentUser = profile?.user || profile;

      if (!currentUser?.id || currentUser.role !== 'farmer') {
        clearSession();
        return null;
      }

      setUser(currentUser);
      setIsAuthenticated(true);
      setBackendConnected(true);

      return currentUser;

    } catch (error) {

      if (
        error.response?.status === 401 ||
        error.response?.status === 403
      ) {
        clearSession();
      } else if (error.isBackendUnavailable) {
        setBackendConnected(false);
      }

      return null;
    }

  }, [clearSession]);


  // ==========================================
  // RESTORE SESSION ON APPLICATION START
  // ==========================================

  useEffect(() => {

    let active = true;

    const initializeAuth = async () => {

      try {

        if (getAuthToken()) {
          await refreshProfile();
        }

      } finally {

        if (active) {
          setIsLoading(false);
        }

      }

    };

    initializeAuth();

    return () => {
      active = false;
    };

  }, [refreshProfile]);


  // ==========================================
  // FARMER LOGIN
  // ==========================================

  const login = useCallback(async (credentials) => {

    setIsLoading(true);

    // Avoid accidentally retaining a previous account's token.
    clearAuthToken();

    try {

      const data = await authService.login(credentials);

      setBackendConnected(true);

      const loggedInUser = data?.user;

      if (
        !data?.token ||
        !loggedInUser?.id ||
        loggedInUser.role !== 'farmer'
      ) {
        clearAuthToken();

        throw new Error(
          'Farmer login failed. Please verify your account.'
        );
      }

      setUser(loggedInUser);
      setIsAuthenticated(true);

      return {
        ok: true,
        data: {
          ...data,
          user: loggedInUser,
        },
      };

    } catch (error) {

      clearAuthToken();

      if (error.isBackendUnavailable) {
        setBackendConnected(false);
      }

      return {
        ok: false,
        error,
      };

    } finally {

      setIsLoading(false);

    }

  }, []);


  // ==========================================
  // ADMIN LOGIN
  // ==========================================

  const adminLogin = useCallback(async (credentials) => {

    setIsLoading(true);

    clearAuthToken();

    try {

      const data = await authService.adminLogin(credentials);

      setBackendConnected(true);

      const loggedInUser = data?.user;

      if (
        !data?.token ||
        !loggedInUser?.id ||
        loggedInUser.role !== 'admin'
      ) {
        clearAuthToken();

        throw new Error(
          'Administrator authentication failed. '
          + 'Please use a valid administrator account.'
        );
      }

      setUser(loggedInUser);
      setIsAuthenticated(true);

      return {
        ok: true,
        data: {
          ...data,
          user: loggedInUser,
        },
      };

    } catch (error) {

      clearAuthToken();

      if (error.isBackendUnavailable) {
        setBackendConnected(false);
      }

      return {
        ok: false,
        error,
      };

    } finally {

      setIsLoading(false);

    }

  }, []);


  // ==========================================
  // FARMER REGISTRATION
  // ==========================================

  const register = useCallback(async (payload) => {

    setIsLoading(true);
    clearAuthToken();

    try {

      const data = await authService.register(payload);

      setBackendConnected(true);

      if (
        !data?.token ||
        !data?.user?.id ||
        data.user.role !== 'farmer'
      ) {
        clearAuthToken();

        throw new Error(
          'Registration succeeded, but a valid farmer session '
          + 'could not be established.'
        );
      }

      setUser(data.user);
      setIsAuthenticated(true);

      return {
        ok: true,
        data,
      };

    } catch (error) {

      clearAuthToken();

      if (error.isBackendUnavailable) {
        setBackendConnected(false);
      }

      return {
        ok: false,
        error,
      };

    } finally {

      setIsLoading(false);

    }

  }, []);


  // ==========================================
  // UPDATE FARMER PROFILE
  // ==========================================

  const updateProfile = useCallback(async (payload) => {

    setIsLoading(true);

    try {

      if (!isAuthenticated || !isFarmer) {
        throw new Error(
          'Only authenticated farmers can update their profile.'
        );
      }

      const data = await authService.updateProfile(payload);

      const updatedUser = data?.user || data;

      setUser(updatedUser);
      setBackendConnected(true);

      return {
        ok: true,
        data,
      };

    } catch (error) {

      if (error.isBackendUnavailable) {
        setBackendConnected(false);
      }

      return {
        ok: false,
        error,
      };

    } finally {

      setIsLoading(false);

    }

  }, [isAuthenticated, isFarmer]);


  // ==========================================
  // LOGOUT
  // ==========================================

  const logout = useCallback(async () => {

    try {

      await authService.logout();

    } finally {

      clearSession();

    }

  }, [clearSession]);


  // ==========================================
  // CONTEXT VALUE
  // ==========================================

  const value = {

    // User information
    user,

    // Authentication state
    isAuthenticated,
    isLoading,
    backendConnected,
    requireAuth: REQUIRE_AUTH,

    // Role information
    isAdmin,
    isFarmer,
    role: user?.role || null,

    // Authentication methods
    login,
    adminLogin,
    register,

    // Profile methods
    updateProfile,
    refreshProfile,

    // Session management
    logout,
    clearSession,

  };


  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );

}


// ==========================================
// CUSTOM AUTH HOOK
// ==========================================

export function useAuth() {

  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth must be used within an AuthProvider'
    );
  }

  return context;

}
