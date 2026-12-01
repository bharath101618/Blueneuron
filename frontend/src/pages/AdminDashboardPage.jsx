
import React, { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Users,
  Droplets,
  Bug,
  Activity,
  ShieldCheck,
  RefreshCw,
  LogOut,
  Waves,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  TrendingUp,
  Menu,
  X,
  BarChart3,
  FileSpreadsheet,
  Settings,
} from 'lucide-react';

import { apiClient } from '../services/apiClient';
import { useAuth } from '../contexts/AuthContext';

// ==========================================
// FORMAT HELPERS
// ==========================================

const formatNumber = (value) =>
  Number(value || 0).toLocaleString('en-IN');

const formatDate = (value) => {
  if (!value) return 'Never';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return 'Unknown';

  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

// ==========================================
// STAT CARD
// ==========================================

function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  color,
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
      <div className="flex justify-between items-start">
        <div>
          <p className="text-sm text-slate-500 font-medium">
            {title}
          </p>

          <h3 className="text-3xl font-bold text-slate-900 mt-3">
            {formatNumber(value)}
          </h3>

          <p className="text-xs text-slate-400 mt-2">
            {subtitle}
          </p>
        </div>

        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
          <Icon size={23} />
        </div>
      </div>
    </div>
  );
}

// ==========================================
// STATUS CARD
// ==========================================

function StatusCard({ title, value, icon: Icon, color }) {
  return (
    <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${color}`}>
          <Icon size={20} />
        </div>

        <span className="text-sm font-medium text-slate-600">
          {title}
        </span>
      </div>

      <span className="text-xl font-bold text-slate-900">
        {formatNumber(value)}
      </span>
    </div>
  );
}

// ==========================================
// SIMPLE BAR CHART
// ==========================================

function DistributionChart({ data, title }) {
  const entries = Object.entries(data || {});

  const maximum = Math.max(
    1,
    ...entries.map(([, value]) => Number(value || 0))
  );

  if (!entries.length) {
    return (
      <div className="py-8 text-center text-sm text-slate-400">
        No records available yet.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <h3 className="font-semibold text-slate-800">
        {title}
      </h3>

      {entries.map(([name, value]) => (
        <div key={name}>
          <div className="flex justify-between text-sm mb-2">
            <span className="text-slate-600">
              {name}
            </span>

            <span className="font-semibold text-slate-800">
              {formatNumber(value)}
            </span>
          </div>

          <div className="h-3 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-cyan-600 transition-all duration-500"
              style={{
                width: `${(Number(value || 0) / maximum) * 100}%`,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

// ==========================================
// MAIN ADMIN DASHBOARD
// ==========================================

export default function AdminDashboardPage({ setActivePage }) {
  const { user, logout } = useAuth();

  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // ==========================================
  // FETCH DASHBOARD DATA
  // ==========================================

  const fetchDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError('');

    try {
      const response = await apiClient.get('/api/admin/dashboard');
      setDashboard(response.data);
    } catch (err) {
      setError(
        err?.detail ||
        err?.message ||
        'Unable to load administrator dashboard.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  // ==========================================
  // LOGOUT
  // ==========================================

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      setActivePage('admin-login');
    }
  };

  // ==========================================
  // CSV EXPORT
  // ==========================================

  const handleExport = async () => {
    try {
      const response = await apiClient.get(
        '/api/admin/reports/farmers.csv',
        {
          responseType: 'blob',
        }
      );

      const url = window.URL.createObjectURL(
        new Blob([response.data], { type: 'text/csv' })
      );

      const link = document.createElement('a');

      link.href = url;
      link.download = 'blueneuron_farmer_report.csv';

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError('Unable to export farmer report.');
    }
  };

  const metrics = dashboard?.metrics || {};

  // ==========================================
  // SIDEBAR
  // ==========================================

  const sidebarItems = [
    {
      label: 'Overview',
      icon: LayoutDashboard,
      action: () => setActivePage('admin-dashboard'),
    },
    {
      label: 'Farmer Management',
      icon: Users,
      action: () => setActivePage('admin-farmers'),
    },
    {
      label: 'Analytics',
      icon: BarChart3,
      action: () => setActivePage('admin-analytics'),
    },
    {
      label: 'Activity Logs',
      icon: Activity,
      action: () => setActivePage('admin-activity'),
    },
    {
      label: 'Reports',
      icon: FileSpreadsheet,
      action: () => setActivePage('admin-reports'),
    },
    {
      label: 'Settings',
      icon: Settings,
      action: () => setActivePage('admin-settings'),
    },
  ];

  // ==========================================
  // LOADING SCREEN
  // ==========================================

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <RefreshCw
            className="animate-spin text-cyan-700 mx-auto mb-4"
            size={34}
          />

          <p className="text-slate-600 font-medium">
            Loading BlueNeuron Admin Dashboard...
          </p>
        </div>
      </div>
    );
  }

  // ==========================================
  // ERROR SCREEN
  // ==========================================

  if (error && !dashboard) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md w-full bg-white rounded-2xl border p-8 text-center">
          <AlertTriangle
            className="mx-auto text-red-500 mb-4"
            size={40}
          />

          <h2 className="text-xl font-bold text-slate-900">
            Dashboard unavailable
          </h2>

          <p className="text-sm text-slate-500 mt-2">
            {error}
          </p>

          <button
            onClick={() => fetchDashboard()}
            className="mt-6 px-5 py-3 bg-cyan-700 text-white rounded-xl font-semibold"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  // ==========================================
  // DASHBOARD UI
  // ==========================================

  return (
    <div className="min-h-screen bg-slate-50 flex">

      {/* MOBILE SIDEBAR BACKDROP */}

      {sidebarOpen && (
        <button
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/40 z-30 lg:hidden"
        />
      )}

      {/* SIDEBAR */}

      <aside
        className={`
          fixed lg:sticky top-0 left-0 z-40
          w-64 h-screen bg-slate-950 text-white
          flex flex-col
          transition-transform duration-300
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        <div className="h-20 flex items-center justify-between px-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-cyan-600 rounded-xl flex items-center justify-center">
              <Waves size={23} />
            </div>

            <div>
              <h1 className="font-bold text-lg">
                BlueNeuron
              </h1>

              <p className="text-xs text-cyan-300">
                Admin Portal
              </p>
            </div>
          </div>

          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-slate-400"
          >
            <X size={22} />
          </button>
        </div>

        <div className="px-4 py-6">
          <p className="text-xs text-slate-500 uppercase tracking-widest px-3 mb-4">
            Administration
          </p>

          <nav className="space-y-2">
            {sidebarItems.map((item) => {
              const Icon = item.icon;

              const active = item.label === 'Overview';

              return (
                <button
                  key={item.label}
                  onClick={() => {
                    item.action();
                    setSidebarOpen(false);
                  }}
                  className={`
                    w-full flex items-center gap-3 px-4 py-3 rounded-xl
                    text-sm font-medium transition
                    ${active
                      ? 'bg-cyan-600 text-white shadow-lg'
                      : 'text-slate-400 hover:bg-white/5 hover:text-white'
                    }
                  `}
                >
                  <Icon size={19} />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* ADMIN ACCOUNT */}

        <div className="mt-auto p-4 border-t border-white/10">
          <div className="flex items-center gap-3 px-2 mb-5">
            <div className="w-10 h-10 bg-cyan-900 rounded-full flex items-center justify-center">
              <ShieldCheck size={20} className="text-cyan-300" />
            </div>

            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">
                {user?.full_name || 'Administrator'}
              </p>

              <p className="text-xs text-slate-400 truncate">
                {user?.email}
              </p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-300 hover:bg-red-500/10 transition text-sm"
          >
            <LogOut size={19} />
            Sign out
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}

      <main className="flex-1 min-w-0">

        {/* HEADER */}

        <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-5 md:px-8 py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-lg hover:bg-slate-100"
              >
                <Menu size={22} />
              </button>

              <div>
                <h2 className="text-xl md:text-2xl font-bold text-slate-900">
                  Admin Dashboard
                </h2>

                <p className="text-xs md:text-sm text-slate-500 mt-1">
                  Monitor and manage your aquaculture platform.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => fetchDashboard(true)}
                disabled={refreshing}
                className="flex items-center gap-2 px-3 md:px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw
                  size={17}
                  className={refreshing ? 'animate-spin' : ''}
                />

                <span className="hidden sm:inline">
                  Refresh
                </span>
              </button>
            </div>
          </div>
        </header>

        <div className="p-5 md:p-8 space-y-8 max-w-7xl mx-auto">

          {/* ERROR BANNER */}

          {error && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          {/* WELCOME */}

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h3 className="text-xl font-bold text-slate-900">
                Welcome, {user?.full_name || 'Administrator'}
              </h3>

              <p className="text-sm text-slate-500 mt-1">
                Here is the latest overview of BlueNeuron.
              </p>
            </div>

            <div className="inline-flex items-center gap-2 text-sm text-green-700 bg-green-50 border border-green-200 rounded-full px-4 py-2 w-fit">
              <span className="w-2 h-2 rounded-full bg-green-500" />
              Platform statistics loaded
            </div>
          </div>

          {/* MAIN STATISTICS */}

          <section>
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp size={19} className="text-cyan-700" />

              <h3 className="font-bold text-slate-800">
                Platform Overview
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
              <StatCard
                title="Total Farmers"
                value={metrics.total_farmers}
                subtitle={`${formatNumber(metrics.active_farmers)} active accounts`}
                icon={Users}
                color="bg-blue-50 text-blue-700"
              />

              <StatCard
                title="Total Ponds"
                value={metrics.total_ponds}
                subtitle="Registered aquaculture ponds"
                icon={Waves}
                color="bg-cyan-50 text-cyan-700"
              />

              <StatCard
                title="Water Analyses"
                value={metrics.total_water_analyses}
                subtitle="Water quality assessments"
                icon={Droplets}
                color="bg-sky-50 text-sky-700"
              />

              <StatCard
                title="Disease Detections"
                value={metrics.total_disease_detections}
                subtitle="Shrimp image assessments"
                icon={Bug}
                color="bg-purple-50 text-purple-700"
              />
            </div>
          </section>

          {/* ACCOUNT STATISTICS */}

          <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h3 className="font-bold text-slate-800 mb-5">
                Farmer Accounts
              </h3>

              <div className="space-y-3">
                <StatusCard
                  title="Active Farmers"
                  value={metrics.active_farmers}
                  icon={CheckCircle2}
                  color="bg-green-100 text-green-700"
                />

                <StatusCard
                  title="Inactive Farmers"
                  value={metrics.inactive_farmers}
                  icon={AlertTriangle}
                  color="bg-orange-100 text-orange-700"
                />

                <StatusCard
                  title="New Farmers (30 Days)"
                  value={metrics.new_farmers_30_days}
                  icon={TrendingUp}
                  color="bg-blue-100 text-blue-700"
                />
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h3 className="font-bold text-slate-800 mb-5">
                Analysis Activity
              </h3>

              <div className="space-y-3">
                <StatusCard
                  title="Total Analyses"
                  value={metrics.total_analyses}
                  icon={Activity}
                  color="bg-cyan-100 text-cyan-700"
                />

                <StatusCard
                  title="Water Quality"
                  value={metrics.total_water_analyses}
                  icon={Droplets}
                  color="bg-sky-100 text-sky-700"
                />

                <StatusCard
                  title="Disease Detection"
                  value={metrics.total_disease_detections}
                  icon={Bug}
                  color="bg-purple-100 text-purple-700"
                />
              </div>
            </div>
          </section>

          {/* WATER AND DISEASE DISTRIBUTION */}

          <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-6">
                <Droplets className="text-cyan-700" size={21} />

                <h3 className="font-bold text-slate-800">
                  Water Quality Distribution
                </h3>
              </div>

              <DistributionChart
                title="Recorded water-quality statuses"
                data={dashboard?.water_quality_breakdown}
              />
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-6">
                <Bug className="text-purple-700" size={21} />

                <h3 className="font-bold text-slate-800">
                  Disease Detection Distribution
                </h3>
              </div>

              <DistributionChart
                title="Recorded disease categories"
                data={dashboard?.disease_breakdown}
              />
            </div>
          </section>

          {/* RECENT FARMERS */}

          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-6 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-900">
                  Recently Registered Farmers
                </h3>

                <p className="text-sm text-slate-500 mt-1">
                  Latest farmer accounts registered on the platform.
                </p>
              </div>

              <button
                onClick={() => setActivePage('admin-farmers')}
                className="inline-flex items-center gap-2 text-sm font-semibold text-cyan-700 hover:text-cyan-900"
              >
                View all farmers
                <ChevronRight size={17} />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50">
                  <tr className="text-xs uppercase tracking-wide text-slate-500">
                    <th className="px-6 py-4 font-semibold">
                      Farmer
                    </th>

                    <th className="px-6 py-4 font-semibold">
                      Email
                    </th>

                    <th className="px-6 py-4 font-semibold">
                      Farm
                    </th>

                    <th className="px-6 py-4 font-semibold">
                      Registered
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {(dashboard?.recent_farmers || []).map((farmer) => (
                    <tr key={farmer.id} className="hover:bg-slate-50">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-sm text-slate-800">
                          {farmer.full_name}
                        </div>
                      </td>

                      <td className="px-6 py-4 text-sm text-slate-600">
                        {farmer.email}
                      </td>

                      <td className="px-6 py-4 text-sm text-slate-600">
                        {farmer.farm_name || 'Not provided'}
                      </td>

                      <td className="px-6 py-4 text-sm text-slate-500">
                        {formatDate(farmer.created_at)}
                      </td>
                    </tr>
                  ))}

                  {(!dashboard?.recent_farmers ||
                    dashboard.recent_farmers.length === 0) && (
                    <tr>
                      <td
                        colSpan="4"
                        className="text-center px-6 py-10 text-sm text-slate-400"
                      >
                        No farmer registrations available yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* QUICK ACTIONS */}

          <section>
            <h3 className="font-bold text-slate-800 mb-4">
              Quick Actions
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <button
                onClick={() => setActivePage('admin-farmers')}
                className="bg-white border border-slate-200 hover:border-cyan-400 rounded-2xl p-5 text-left transition"
              >
                <Users className="text-cyan-700 mb-3" size={25} />

                <h4 className="font-semibold text-slate-800">
                  Manage Farmers
                </h4>

                <p className="text-sm text-slate-500 mt-1">
                  View and manage farmer accounts.
                </p>
              </button>

              <button
                onClick={() => setActivePage('admin-analytics')}
                className="bg-white border border-slate-200 hover:border-cyan-400 rounded-2xl p-5 text-left transition"
              >
                <BarChart3 className="text-cyan-700 mb-3" size={25} />

                <h4 className="font-semibold text-slate-800">
                  View Analytics
                </h4>

                <p className="text-sm text-slate-500 mt-1">
                  Explore platform performance.
                </p>
              </button>

              <button
                onClick={handleExport}
                className="bg-white border border-slate-200 hover:border-cyan-400 rounded-2xl p-5 text-left transition"
              >
                <FileSpreadsheet className="text-cyan-700 mb-3" size={25} />

                <h4 className="font-semibold text-slate-800">
                  Export Reports
                </h4>

                <p className="text-sm text-slate-500 mt-1">
                  Download farmer information as CSV.
                </p>
              </button>

              <button
                onClick={() => setActivePage('admin-settings')}
                className="bg-white border border-slate-200 hover:border-cyan-400 rounded-2xl p-5 text-left transition"
              >
                <Settings className="text-cyan-700 mb-3" size={25} />

                <h4 className="font-semibold text-slate-800">
                  Admin Settings
                </h4>

                <p className="text-sm text-slate-500 mt-1">
                  Update administrator profile and password.
                </p>
              </button>
            </div>
          </section>

          {/* FOOTER */}

          <footer className="text-center text-xs text-slate-400 py-4">
            BlueNeuron Aquaculture Platform · Administrator Portal
          </footer>
        </div>
      </main>
    </div>
  );
}
