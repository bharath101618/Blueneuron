
import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  RefreshCw,
  Search,
  History,
  ShieldCheck,
  User,
  Calendar,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Activity,
  Filter,
} from 'lucide-react';

import apiClient from '../services/apiClient';

// ==========================================
// HELPERS
// ==========================================

const PAGE_SIZE = 10;

const formatDateTime = (value) => {
  if (!value) return 'Date unavailable';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const getActionStyle = (action = '') => {
  const value = action.toLowerCase();

  if (
    value.includes('deactivat') ||
    value.includes('delet') ||
    value.includes('suspend')
  ) {
    return 'bg-red-50 text-red-700';
  }

  if (
    value.includes('activat') ||
    value.includes('creat') ||
    value.includes('add')
  ) {
    return 'bg-emerald-50 text-emerald-700';
  }

  if (
    value.includes('updat') ||
    value.includes('edit')
  ) {
    return 'bg-blue-50 text-blue-700';
  }

  return 'bg-purple-50 text-purple-700';
};

const getActionLabel = (action = '') => {
  return action
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
};

// ==========================================
// ACTIVITY CARD
// ==========================================

function ActivityCard({ activity }) {
  const action = activity.action || 'Admin Action';

  const adminName =
    activity.admin_name ||
    activity.admin_email ||
    `Admin #${activity.admin_id ?? 'Unknown'}`;

  const target = activity.target_user_id
    ? `Farmer ID: ${activity.target_user_id}`
    : 'No specific farmer';

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-cyan-200 hover:shadow-sm">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">

        <div className="flex min-w-0 gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700">
            <ShieldCheck size={21} />
          </div>

          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <h3 className="font-bold text-slate-900">
                {getActionLabel(action)}
              </h3>

              <span
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getActionStyle(action)}`}
              >
                {action}
              </span>
            </div>

            <p className="break-words text-sm leading-6 text-slate-600">
              {activity.details || 'No additional details provided.'}
            </p>

            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500">
              <span className="flex items-center gap-1.5">
                <User size={14} />
                {adminName}
              </span>

              <span className="flex items-center gap-1.5">
                <Activity size={14} />
                {target}
              </span>

              <span className="flex items-center gap-1.5">
                <Calendar size={14} />
                {formatDateTime(activity.created_at)}
              </span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

// ==========================================
// MAIN ACTIVITY PAGE
// ==========================================

export default function AdminActivityPage({ setActivePage }) {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // ==========================================
  // FETCH ACTIVITY LOGS
  // ==========================================

  const fetchActivities = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await apiClient.get(
        '/api/admin/activity',
        {
          params: {
            page,
            page_size: PAGE_SIZE,
          },
        }
      );

      const data = response.data;

      const logs =
        data.activities ||
        data.logs ||
        data.items ||
        [];

      setActivities(Array.isArray(logs) ? logs : []);
      setTotal(Number(data.total ?? logs.length));
      setTotalPages(
        Math.max(
          1,
          Number(
            data.total_pages ??
            Math.ceil(
              Number(data.total ?? logs.length) / PAGE_SIZE
            )
          )
        )
      );
    } catch (err) {
      setError(
        err.detail ||
        err.message ||
        'Unable to load activity logs.'
      );
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchActivities();
  }, [fetchActivities]);

  // ==========================================
  // SEARCH FILTER
  // ==========================================

  const filteredActivities = activities.filter((activity) => {
    const searchText = search.trim().toLowerCase();

    if (!searchText) return true;

    const searchableText = [
      activity.action,
      activity.details,
      activity.admin_name,
      activity.admin_email,
      activity.admin_id,
      activity.target_user_id,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    return searchableText.includes(searchText);
  });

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
              <div className="rounded-xl bg-purple-100 p-3 text-purple-700">
                <History size={25} />
              </div>

              <div>
                <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                  Activity Logs
                </h1>

                <p className="mt-1 text-sm text-slate-500">
                  Monitor administrative actions and platform activity.
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={fetchActivities}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={loading ? 'animate-spin' : ''}
            />
            Refresh Logs
          </button>
        </div>

        {/* SUMMARY */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Total Recorded Activities
                </p>

                <h2 className="mt-2 text-3xl font-bold text-slate-900">
                  {total}
                </h2>

                <p className="mt-2 text-xs text-slate-400">
                  Administrative audit records
                </p>
              </div>

              <div className="rounded-xl bg-purple-50 p-3 text-purple-700">
                <History size={24} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Current Page Records
                </p>

                <h2 className="mt-2 text-3xl font-bold text-slate-900">
                  {activities.length}
                </h2>

                <p className="mt-2 text-xs text-slate-400">
                  Showing page {page} of {totalPages}
                </p>
              </div>

              <div className="rounded-xl bg-cyan-50 p-3 text-cyan-700">
                <Activity size={24} />
              </div>
            </div>
          </div>
        </div>

        {/* SEARCH */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-bold text-slate-900">
                Administrative History
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Review actions recorded by administrators.
              </p>
            </div>

            <div className="relative w-full sm:max-w-sm">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search actions, admin or farmer ID..."
                className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
              />
            </div>
          </div>
        </div>

        {/* ERROR */}
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={19} className="mt-0.5 shrink-0" />

            <div>
              <p className="font-semibold">
                Unable to retrieve activity logs
              </p>

              <p className="mt-1">{error}</p>
            </div>
          </div>
        )}

        {/* ACTIVITY LIST */}
        <div className="space-y-4">

          {loading ? (
            <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-14 text-sm text-slate-500">
              <RefreshCw size={19} className="animate-spin" />
              Loading administrative activity...
            </div>
          ) : filteredActivities.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-14 text-center">
              <Filter
                size={35}
                className="mx-auto mb-3 text-slate-300"
              />

              <h3 className="font-bold text-slate-800">
                No activity records found
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                {search
                  ? 'Try another search term.'
                  : 'Administrative actions will appear here when recorded.'}
              </p>
            </div>
          ) : (
            filteredActivities.map((activity, index) => (
              <ActivityCard
                key={activity.id ?? `${activity.action}-${index}`}
                activity={activity}
              />
            ))
          )}

        </div>

        {/* PAGINATION */}
        {!loading && activities.length > 0 && (
          <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 sm:flex-row">
            <p className="text-sm text-slate-500">
              Page {page} of {totalPages} · {total} total records
            </p>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page <= 1}
                className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={16} />
                Previous
              </button>

              <button
                onClick={() =>
                  setPage((current) =>
                    Math.min(totalPages, current + 1)
                  )
                }
                disabled={page >= totalPages}
                className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}

        {/* INFORMATION */}
        <div className="rounded-xl border border-purple-100 bg-purple-50 p-4">
          <div className="flex items-start gap-3">
            <ShieldCheck
              size={19}
              className="mt-0.5 text-purple-700"
            />

            <div>
              <h3 className="text-sm font-bold text-purple-900">
                Audit Log Security
              </h3>

              <p className="mt-1 text-xs leading-6 text-purple-800">
                These records are retrieved from the backend administrative
                audit log. This page provides read-only access to recorded
                administrative activity.
              </p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
