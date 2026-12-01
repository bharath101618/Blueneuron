
import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  RefreshCw,
  Users,
  Droplets,
  Activity,
  Bug,
  TrendingUp,
  CalendarDays,
  AlertCircle,
  BarChart3,
} from 'lucide-react';

import apiClient from '../services/apiClient';

// ==========================================
// HELPERS
// ==========================================

const PERIODS = [
  { label: '7 Days', value: '7d' },
  { label: '30 Days', value: '30d' },
  { label: '90 Days', value: '90d' },
  { label: '1 Year', value: '365d' },
];

const COLORS = [
  '#0891b2',
  '#6366f1',
  '#10b981',
  '#f59e0b',
  '#8b5cf6',
  '#ef4444',
];

const getNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const formatDate = (value) => {
  if (!value) return '';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
  });
};

const normalizeSeries = (items) => {
  if (!Array.isArray(items)) return [];

  return items.map((item, index) => {
    if (typeof item === 'number') {
      return {
        label: String(index + 1),
        value: getNumber(item),
      };
    }

    return {
      label:
        item.date ||
        item.day ||
        item.label ||
        item.category ||
        item.name ||
        String(index + 1),

      value: getNumber(
        item.count ??
        item.total ??
        item.value ??
        item.registrations ??
        item.analyses ??
        item.detections ??
        0
      ),
    };
  });
};

const normalizeDistribution = (items) => {
  if (Array.isArray(items)) {
    return items.map((item, index) => ({
      label:
        item.label ||
        item.name ||
        item.status ||
        item.category ||
        `Category ${index + 1}`,

      value: getNumber(
        item.count ?? item.total ?? item.value ?? 0
      ),
    }));
  }

  if (items && typeof items === 'object') {
    return Object.entries(items).map(([label, value]) => ({
      label,
      value: getNumber(
        typeof value === 'object'
          ? value.count ?? value.total ?? value.value ?? 0
          : value
      ),
    }));
  }

  return [];
};

// ==========================================
// STAT CARD
// ==========================================

function StatCard({ title, value, description, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">
            {title}
          </p>

          <h3 className="mt-2 text-3xl font-bold text-slate-900">
            {value}
          </h3>

          <p className="mt-2 text-xs text-slate-400">
            {description}
          </p>
        </div>

        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={23} />
        </div>
      </div>
    </div>
  );
}

// ==========================================
// BAR CHART
// ==========================================

function BarChart({ title, subtitle, data, color = '#0891b2' }) {
  const maximum = Math.max(
    1,
    ...data.map((item) => item.value)
  );

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-6">
        <h3 className="font-bold text-slate-900">{title}</h3>
        <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
      </div>

      {data.length === 0 ? (
        <div className="py-12 text-center text-sm text-slate-400">
          No chart data available for this period.
        </div>
      ) : (
        <div className="space-y-4">
          {data.map((item, index) => {
            const percentage = (item.value / maximum) * 100;

            return (
              <div key={`${item.label}-${index}`}>
                <div className="mb-1.5 flex items-center justify-between gap-3">
                  <span className="truncate text-sm text-slate-600">
                    {formatDate(item.label)}
                  </span>

                  <span className="text-sm font-bold text-slate-800">
                    {item.value}
                  </span>
                </div>

                <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${percentage}%`,
                      backgroundColor: color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ==========================================
// DISTRIBUTION CHART
// ==========================================

function DistributionChart({ title, subtitle, data }) {
  const total = data.reduce(
    (sum, item) => sum + item.value,
    0
  );

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-5">
        <h3 className="font-bold text-slate-900">{title}</h3>
        <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
      </div>

      {data.length === 0 ? (
        <div className="py-12 text-center text-sm text-slate-400">
          No distribution data available.
        </div>
      ) : (
        <>
          <div className="mb-6 flex h-5 overflow-hidden rounded-full bg-slate-100">
            {data.map((item, index) => (
              <div
                key={`${item.label}-${index}`}
                title={`${item.label}: ${item.value}`}
                style={{
                  width: total
                    ? `${(item.value / total) * 100}%`
                    : '0%',
                  backgroundColor: COLORS[index % COLORS.length],
                }}
              />
            ))}
          </div>

          <div className="space-y-4">
            {data.map((item, index) => {
              const percentage = total
                ? ((item.value / total) * 100).toFixed(1)
                : '0.0';

              return (
                <div
                  key={`${item.label}-${index}`}
                  className="flex items-center justify-between gap-3"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-3 w-3 shrink-0 rounded-sm"
                      style={{
                        backgroundColor:
                          COLORS[index % COLORS.length],
                      }}
                    />

                    <span className="truncate text-sm text-slate-600">
                      {item.label}
                    </span>
                  </div>

                  <div className="shrink-0 text-right">
                    <span className="text-sm font-bold text-slate-800">
                      {item.value}
                    </span>

                    <span className="ml-2 text-xs text-slate-400">
                      {percentage}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-5 border-t border-slate-100 pt-4">
            <p className="text-sm text-slate-500">
              Total records:{' '}
              <span className="font-bold text-slate-900">
                {total}
              </span>
            </p>
          </div>
        </>
      )}
    </div>
  );
}

// ==========================================
// MAIN ANALYTICS PAGE
// ==========================================

export default function AdminAnalyticsPage({ setActivePage }) {
  const [period, setPeriod] = useState('30d');
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // ==========================================
  // FETCH ANALYTICS
  // ==========================================

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await apiClient.get(
        '/api/admin/analytics',
        {
          params: { period },
        }
      );

      setAnalytics(response.data);
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
        err?.response?.data?.message ||
        err?.detail ||
        err?.message ||
        'Unable to load analytics data.'
      );
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  // ==========================================
  // NORMALIZE BACKEND DATA
  // IMPORTANT: These names match admin.py
  // ==========================================

  const dailyRegistrations = normalizeSeries(
    analytics?.registration_trend
  );

  const dailyWaterAnalyses = normalizeSeries(
    analytics?.water_analysis_trend
  );

  const dailyDiseaseDetections = normalizeSeries(
    analytics?.disease_detection_trend
  );

  const waterStatus = normalizeDistribution(
    analytics?.water_quality_status
  );

  const diseaseCategories = normalizeDistribution(
    analytics?.disease_categories
  );

  const waterProblems = normalizeDistribution(
    analytics?.water_problems
  );

  // ==========================================
  // PERIOD TOTALS
  // ==========================================

  const registrationTotal = dailyRegistrations.reduce(
    (sum, item) => sum + item.value,
    0
  );

  const waterTotal = dailyWaterAnalyses.reduce(
    (sum, item) => sum + item.value,
    0
  );

  const diseaseTotal = dailyDiseaseDetections.reduce(
    (sum, item) => sum + item.value,
    0
  );

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* HEADER */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <button
              onClick={() => setActivePage('admin-dashboard')}
              className="mb-3 flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-cyan-700"
            >
              <ArrowLeft size={16} />
              Back to Overview
            </button>

            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-cyan-100 p-3 text-cyan-700">
                <BarChart3 size={25} />
              </div>

              <div>
                <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                  Platform Analytics
                </h1>

                <p className="mt-1 text-sm text-slate-500">
                  Monitor BlueNeuron platform performance and trends.
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={fetchAnalytics}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={loading ? 'animate-spin' : ''}
            />
            Refresh
          </button>
        </div>

        {/* PERIOD FILTER */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <CalendarDays size={19} className="text-cyan-700" />

            <div>
              <h3 className="text-sm font-bold text-slate-800">
                Analytics Period
              </h3>

              <p className="text-xs text-slate-500">
                Select a time range for platform statistics.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {PERIODS.map((item) => (
              <button
                key={item.value}
                onClick={() => setPeriod(item.value)}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  period === item.value
                    ? 'bg-cyan-700 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* ERROR */}
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={19} className="mt-0.5 shrink-0" />

            <div>
              <p className="font-semibold">Analytics unavailable</p>
              <p className="mt-1">{error}</p>
            </div>
          </div>
        )}

        {/* LOADING */}
        {loading && (
          <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-12 text-sm text-slate-500">
            <RefreshCw size={19} className="animate-spin" />
            Loading analytics...
          </div>
        )}

        {/* ANALYTICS CONTENT */}
        {!loading && analytics && (
          <>
            {/* SUMMARY CARDS */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                title="Farmer Registrations"
                value={registrationTotal}
                description="In selected period"
                icon={Users}
                color="bg-blue-50 text-blue-700"
              />

              <StatCard
                title="Water Analyses"
                value={waterTotal}
                description="Water quality assessments"
                icon={Droplets}
                color="bg-cyan-50 text-cyan-700"
              />

              <StatCard
                title="Disease Detections"
                value={diseaseTotal}
                description="Shrimp image assessments"
                icon={Bug}
                color="bg-purple-50 text-purple-700"
              />

              <StatCard
                title="Water Status Categories"
                value={waterStatus.length}
                description="Recorded status categories"
                icon={Activity}
                color="bg-emerald-50 text-emerald-700"
              />
            </div>

            {/* TREND CHARTS */}
            <div>
              <div className="mb-4 flex items-center gap-2">
                <TrendingUp size={20} className="text-cyan-700" />

                <h2 className="text-lg font-bold text-slate-900">
                  Activity Trends
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                <BarChart
                  title="Farmer Registrations"
                  subtitle="New farmer registrations over time"
                  data={dailyRegistrations}
                  color="#2563eb"
                />

                <BarChart
                  title="Water Quality Analyses"
                  subtitle="Water assessment activity over time"
                  data={dailyWaterAnalyses}
                  color="#0891b2"
                />

                <BarChart
                  title="Shrimp Disease Detections"
                  subtitle="Disease screening activity over time"
                  data={dailyDiseaseDetections}
                  color="#8b5cf6"
                />
              </div>
            </div>

            {/* DISTRIBUTION */}
            <div>
              <div className="mb-4 flex items-center gap-2">
                <Activity size={20} className="text-cyan-700" />

                <h2 className="text-lg font-bold text-slate-900">
                  Analysis Distribution
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                <DistributionChart
                  title="Water Quality Status"
                  subtitle="Distribution of water assessment results"
                  data={waterStatus}
                />

                <DistributionChart
                  title="Shrimp Disease Categories"
                  subtitle="Distribution of disease detection results"
                  data={diseaseCategories}
                />
              </div>
            </div>

            {/* WATER PROBLEMS */}
            <DistributionChart
              title="Water Quality Parameter Problems"
              subtitle="Reported water parameter issues"
              data={waterProblems}
            />

            {/* DATA INFORMATION */}
            <div className="rounded-xl border border-cyan-100 bg-cyan-50 p-4">
              <div className="flex items-start gap-3">
                <Activity
                  size={19}
                  className="mt-0.5 text-cyan-700"
                />

                <div>
                  <h3 className="text-sm font-bold text-cyan-900">
                    Analytics Information
                  </h3>

                  <p className="mt-1 text-xs leading-6 text-cyan-800">
                    Statistics are retrieved from the BlueNeuron backend.
                    The selected period controls the analytics query.
                    Empty chart sections indicate that the backend returned
                    no records for those categories during the selected period.
                  </p>
                </div>
              </div>
            </div>
          </>
        )}

        {!loading && !error && !analytics && (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
            No analytics information was returned by the server.
          </div>
        )}

      </div>
    </div>
  );
}
