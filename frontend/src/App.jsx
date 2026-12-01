
import React, { useState, useEffect } from 'react';

import Navbar from './components/Navbar';
import Footer from './components/Footer';

// FARMER PAGES
import HomePage from './pages/HomePage';
import DashboardPage from './pages/DashboardPage';
import PondAnalysisPage from './pages/PondAnalysisPage';
import DiseaseDetectionPage from './pages/DiseaseDetectionPage';
import HistoryPage from './pages/HistoryPage';
import AboutPage from './pages/AboutPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ProfilePage from './pages/ProfilePage';

// ADMIN PAGES
import AdminLoginPage from './pages/AdminLoginPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import AdminFarmersPage from './pages/AdminFarmersPage';
import AdminAnalyticsPage from './pages/AdminAnalyticsPage';
import AdminActivityPage from './pages/AdminActivityPage';
import AdminReportsPage from './pages/AdminReportsPage';
import AdminSettingsPage from './pages/AdminSettingsPage';

// AUTHENTICATION
import { useAuth } from './contexts/AuthContext';

// API
import { checkBackendHealth } from './services/api';

// FARMER PROTECTED PAGES
const FARMER_PROTECTED_PAGES = [
  'dashboard',
  'pond-analysis',
  'disease-detection',
  'history',
  'profile',
];

// ADMIN PROTECTED PAGES
const ADMIN_PROTECTED_PAGES = [
  'admin-dashboard',
  'admin-farmers',
  'admin-analytics',
  'admin-activity',
  'admin-reports',
  'admin-settings',
];

export default function App() {
  const [activePage, setActivePage] = useState('home');
  const [isBackendOnline, setIsBackendOnline] = useState(false);

  // SIDEBAR STATE
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const {
    user,
    isAuthenticated,
    isLoading,
    isAdmin,
    isFarmer,
    logout,
    updateProfile,
  } = useAuth();

  // BACKEND HEALTH MONITORING
  useEffect(() => {
    let mounted = true;

    const verifyHealth = async () => {
      try {
        const online = await checkBackendHealth();

        if (mounted) {
          setIsBackendOnline(online);
        }
      } catch (error) {
        if (mounted) {
          setIsBackendOnline(false);
        }
      }
    };

    verifyHealth();

    const interval = setInterval(verifyHealth, 10000);

    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  // ROLE-BASED NAVIGATION
  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated) {
      if (FARMER_PROTECTED_PAGES.includes(activePage)) {
        setActivePage('login');
        return;
      }

      if (ADMIN_PROTECTED_PAGES.includes(activePage)) {
        setActivePage('admin-login');
        return;
      }

      return;
    }

    if (isAdmin) {
      if (
        activePage === 'admin-login' ||
        activePage === 'login' ||
        activePage === 'register' ||
        FARMER_PROTECTED_PAGES.includes(activePage) ||
        activePage === 'home'
      ) {
        setActivePage('admin-dashboard');
      }

      return;
    }

    if (isFarmer) {
      if (
        activePage === 'admin-login' ||
        ADMIN_PROTECTED_PAGES.includes(activePage)
      ) {
        setActivePage('dashboard');
        return;
      }

      if (
        activePage === 'login' ||
        activePage === 'register'
      ) {
        setActivePage('dashboard');
      }
    }
  }, [
    activePage,
    isAuthenticated,
    isLoading,
    isAdmin,
    isFarmer,
  ]);

  // LOGOUT
  const handleLogout = async () => {
    const wasAdmin = isAdmin;

    try {
      await logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setSidebarCollapsed(false);
      setActivePage(wasAdmin ? 'admin-login' : 'home');
    }
  };

  // PROFILE UPDATE
  const handleUserUpdate = async (updatedProfile) => {
    try {
      const result = await updateProfile(updatedProfile);

      if (result && typeof result.ok === 'boolean') {
        return result;
      }

      return {
        ok: true,
        data: result,
      };
    } catch (error) {
      console.error('Profile update error:', error);

      return {
        ok: false,
        error: error.message || 'Unable to update profile.',
      };
    }
  };

  // LOADING SCREEN
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-ocean-200 border-t-ocean-600 rounded-full animate-spin mx-auto" />

          <p className="text-sm font-medium text-slate-600">
            Loading BlueNeuron...
          </p>
        </div>
      </div>
    );
  }

  // PAGE RENDERING
  const renderCurrentPage = () => {

    // ADMIN LOGIN
    if (activePage === 'admin-login') {
      if (isAuthenticated && isAdmin) {
        return (
          <AdminDashboardPage
            setActivePage={setActivePage}
          />
        );
      }

      return (
        <AdminLoginPage
          setActivePage={setActivePage}
        />
      );
    }

    // ADMIN DASHBOARD
    if (activePage === 'admin-dashboard') {
      if (!isAuthenticated || !isAdmin) {
        return (
          <AdminLoginPage
            setActivePage={setActivePage}
          />
        );
      }

      return (
        <AdminDashboardPage
          setActivePage={setActivePage}
        />
      );
    }

    // ADMIN FARMERS
    if (activePage === 'admin-farmers') {
      if (!isAuthenticated || !isAdmin) {
        return (
          <AdminLoginPage
            setActivePage={setActivePage}
          />
        );
      }

      return (
        <AdminFarmersPage
          setActivePage={setActivePage}
        />
      );
    }

    // ADMIN ANALYTICS
    if (activePage === 'admin-analytics') {
      if (!isAuthenticated || !isAdmin) {
        return (
          <AdminLoginPage
            setActivePage={setActivePage}
          />
        );
      }

      return (
        <AdminAnalyticsPage
          setActivePage={setActivePage}
        />
      );
    }

    // ADMIN ACTIVITY
    if (activePage === 'admin-activity') {
      if (!isAuthenticated || !isAdmin) {
        return (
          <AdminLoginPage
            setActivePage={setActivePage}
          />
        );
      }

      return (
        <AdminActivityPage
          setActivePage={setActivePage}
        />
      );
    }

    // ADMIN REPORTS
    if (activePage === 'admin-reports') {
      if (!isAuthenticated || !isAdmin) {
        return (
          <AdminLoginPage
            setActivePage={setActivePage}
          />
        );
      }

      return (
        <AdminReportsPage
          setActivePage={setActivePage}
        />
      );
    }

    // ADMIN SETTINGS
    if (activePage === 'admin-settings') {
      if (!isAuthenticated || !isAdmin) {
        return (
          <AdminLoginPage
            setActivePage={setActivePage}
          />
        );
      }

      return (
        <AdminSettingsPage
          setActivePage={setActivePage}
        />
      );
    }

    // FARMER ROUTE PROTECTION
    if (
      FARMER_PROTECTED_PAGES.includes(activePage) &&
      (!isAuthenticated || !isFarmer)
    ) {
      return (
        <LoginPage
          setActivePage={setActivePage}
        />
      );
    }

    // FARMER AND PUBLIC PAGES
    switch (activePage) {
      case 'home':
        return (
          <HomePage
            setActivePage={setActivePage}
            isBackendOnline={isBackendOnline}
          />
        );

      case 'dashboard':
        return (
          <DashboardPage
            setActivePage={setActivePage}
          />
        );

      case 'pond-analysis':
        return (
          <PondAnalysisPage
            setActivePage={setActivePage}
            isBackendOnline={isBackendOnline}
          />
        );

      case 'disease-detection':
        return (
          <DiseaseDetectionPage
            setActivePage={setActivePage}
          />
        );

      case 'history':
        return (
          <HistoryPage
            setActivePage={setActivePage}
          />
        );

      case 'about':
        return (
          <AboutPage
            setActivePage={setActivePage}
          />
        );

      case 'login':
        return (
          <LoginPage
            setActivePage={setActivePage}
          />
        );

      case 'register':
        return (
          <RegisterPage
            setActivePage={setActivePage}
          />
        );

      case 'forgot-password':
        return (
          <ForgotPasswordPage
            setActivePage={setActivePage}
          />
        );

      case 'profile':
        return (
          <ProfilePage
            user={user}
            setUser={handleUserUpdate}
            setActivePage={setActivePage}
          />
        );

      default:
        return (
          <HomePage
            setActivePage={setActivePage}
            isBackendOnline={isBackendOnline}
          />
        );
    }
  };

  // ADMIN LAYOUT
  if (
    (isAuthenticated && isAdmin) ||
    activePage === 'admin-login'
  ) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-800">
        <main className="min-h-screen">
          {renderCurrentPage()}
        </main>
      </div>
    );
  }

  // FARMER LAYOUT
  const isFarmerLoggedIn = isAuthenticated && isFarmer;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans selection:bg-ocean-100 selection:text-ocean-900">

      <Navbar
        activePage={activePage}
        setActivePage={setActivePage}
        isBackendOnline={isBackendOnline}
        user={isFarmerLoggedIn ? user : null}
        onLogout={handleLogout}
        onSidebarCollapseChange={setSidebarCollapsed}
      />

      {/* MAIN CONTENT */}
      <div
        className={
          isFarmerLoggedIn
            ? `min-h-screen pt-16 lg:pt-0 ${
                sidebarCollapsed
                  ? 'lg:ml-20'
                  : 'lg:ml-[270px]'
              }`
            : 'min-h-screen flex flex-col'
        }
      >
        <main className="flex-1">
          {renderCurrentPage()}
        </main>

        <Footer
          setActivePage={setActivePage}
        />
      </div>

    </div>
  );
}
