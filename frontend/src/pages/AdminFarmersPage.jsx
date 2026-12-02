
import { useCallback, useEffect, useState } from 'react';
import {
  Search,
  Users,
  UserCheck,
  UserX,
  Eye,
  Ban,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  ArrowLeft,
  Mail,
  Calendar,
  Droplets,
  Activity,
  AlertCircle,
  X,
} from 'lucide-react';

import apiClient from '../services/apiClient';

const PAGE_SIZE = 10;

const formatDate = (value) => {
  if (!value) return 'Not available';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return 'Not available';

  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const getErrorMessage = (err, fallback) =>
  err?.response?.data?.detail ||
  err?.response?.data?.message ||
  err?.detail ||
  err?.message ||
  fallback;

const getStatus = (farmer) => {
  const active = farmer.is_active === true || farmer.is_active === 1;
  return active ? 'Active' : 'Inactive';
};

function StatusBadge({ farmer }) {
  const active = getStatus(farmer) === 'Active';

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
        active
          ? 'bg-emerald-50 text-emerald-700'
          : 'bg-red-50 text-red-700'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          active ? 'bg-emerald-500' : 'bg-red-500'
        }`}
      />
      {active ? 'Active' : 'Inactive'}
    </span>
  );
}

function StatCard({ title, value, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {value ?? 0}
          </p>
        </div>

        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={22} />
        </div>
      </div>
    </div>
  );
}

export default function AdminFarmersPage({ setActivePage }) {
  const [farmers, setFarmers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);

  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [activeCount, setActiveCount] = useState(0);
  const [inactiveCount, setInactiveCount] = useState(0);

  const [selectedFarmer, setSelectedFarmer] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const [updatingId, setUpdatingId] = useState(null);
  const [actionError, setActionError] = useState('');

  // ==========================================
  // FETCH FARMERS
  // ==========================================

  const fetchFarmers = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const params = {
        page,
        page_size: PAGE_SIZE,
      };

      if (search.trim()) {
        params.search = search.trim();
      }

      // Backend expects account_status, not status.
      if (status !== 'all') {
        params.account_status = status;
      }

      const response = await apiClient.get('/api/admin/farmers', {
        params,
      });

      const data = response.data || {};
      const pagination = data.pagination || {};

      const farmerRecords = Array.isArray(data.farmers)
        ? data.farmers
        : [];

      setFarmers(farmerRecords);

      // Backend returns total and total_pages inside pagination.
      setTotal(Number(pagination.total ?? 0));
      setTotalPages(Math.max(1, Number(pagination.total_pages ?? 1)));

      // Use server-provided global counts if available.
      // Otherwise calculate counts from the returned records.
      if (data.statistics) {
        setActiveCount(Number(data.statistics.active_farmers ?? 0));
        setInactiveCount(Number(data.statistics.inactive_farmers ?? 0));
      } else if (data.stats) {
        setActiveCount(Number(data.stats.active_farmers ?? 0));
        setInactiveCount(Number(data.stats.inactive_farmers ?? 0));
      } else {
        setActiveCount(
          farmerRecords.filter(
            (farmer) => getStatus(farmer) === 'Active'
          ).length
        );

        setInactiveCount(
          farmerRecords.filter(
            (farmer) => getStatus(farmer) === 'Inactive'
          ).length
        );
      }
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          'Unable to load farmer records. Please try again.'
        )
      );

      setFarmers([]);
      setTotal(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    fetchFarmers();
  }, [fetchFarmers]);

  // ==========================================
  // FETCH FARMER DETAILS
  // ==========================================

  const openFarmerDetails = async (farmerId) => {
    setSelectedFarmer(null);
    setDetailsLoading(true);
    setActionError('');

    try {
      const response = await apiClient.get(
        `/api/admin/farmers/${farmerId}`
      );

      setSelectedFarmer(response.data);
    } catch (err) {
      setActionError(
        getErrorMessage(err, 'Unable to load farmer details.')
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  // ==========================================
  // UPDATE FARMER STATUS
  // ==========================================

  const updateFarmerStatus = async (farmer) => {
    const currentlyActive = getStatus(farmer) === 'Active';

    const confirmed = window.confirm(
      currentlyActive
        ? `Deactivate ${farmer.full_name || farmer.name || 'this farmer'}?`
        : `Activate ${farmer.full_name || farmer.name || 'this farmer'}?`
    );

    if (!confirmed) return;

    setUpdatingId(farmer.id);
    setActionError('');

    try {
      await apiClient.patch(
        `/api/admin/farmers/${farmer.id}/status`,
        {
          is_active: !currentlyActive,
        }
      );

      await fetchFarmers();

      if (selectedFarmer?.farmer?.id === farmer.id) {
        await openFarmerDetails(farmer.id);
      }
    } catch (err) {
      setActionError(
        getErrorMessage(err, 'Unable to update farmer status.')
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const handleSearchChange = (event) => {
    setSearch(event.target.value);
    setPage(1);
  };

  const handleStatusChange = (event) => {
    setStatus(event.target.value);
    setPage(1);
  };

  const closeDetails = () => {
    setSelectedFarmer(null);
    setActionError('');
  };

  const farmerDetails = selectedFarmer?.farmer || selectedFarmer;
  const detailPonds = selectedFarmer?.ponds || [];
  const detailWater = selectedFarmer?.water_analyses || [];
  const detailDisease = selectedFarmer?.disease_detections || [];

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
              className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-cyan-700"
            >
              <ArrowLeft size={16} />
              Back to Dashboard
            </button>

            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
              Farmer Management
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              View and manage registered BlueNeuron farmer accounts.
            </p>
          </div>

          <button
            onClick={fetchFarmers}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-100 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? 'animate-spin' : ''}
            />
            Refresh
          </button>
        </div>

        {/* SUMMARY */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard
            title="Total Farmers"
            value={total}
            icon={Users}
            color="bg-cyan-50 text-cyan-700"
          />

          <StatCard
            title="Active Farmers"
            value={activeCount}
            icon={UserCheck}
            color="bg-emerald-50 text-emerald-700"
          />

          <StatCard
            title="Inactive Farmers"
            value={inactiveCount}
            icon={UserX}
            color="bg-red-50 text-red-700"
          />
        </div>

        {/* SEARCH AND FILTERS */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 md:flex-row">
            <div className="relative flex-1">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                value={search}
                onChange={handleSearchChange}
                placeholder="Search by farmer name or email..."
                className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
              />
            </div>

            <select
              value={status}
              onChange={handleStatusChange}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-cyan-500"
            >
              <option value="all">All Farmers</option>
              <option value="active">Active Farmers</option>
              <option value="inactive">Inactive Farmers</option>
            </select>
          </div>
        </div>

        {/* ERRORS */}
        {(error || actionError) && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />

            <div className="flex-1">
              {error || actionError}
            </div>

            <button
              onClick={() => {
                setError('');
                setActionError('');
              }}
              aria-label="Dismiss error"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* FARMERS TABLE */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="font-bold text-slate-900">
                Registered Farmers
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                {total} farmer account(s) found
              </p>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-3 p-12 text-sm text-slate-500">
              <RefreshCw size={18} className="animate-spin" />
              Loading farmer records...
            </div>
          ) : farmers.length === 0 ? (
            <div className="p-12 text-center">
              <Users
                size={36}
                className="mx-auto mb-3 text-slate-300"
              />

              <p className="font-semibold text-slate-700">
                No farmers found
              </p>

              <p className="mt-1 text-sm text-slate-500">
                Try changing your search or filter.
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-4 font-semibold">Farmer</th>
                      <th className="px-5 py-4 font-semibold">Email</th>
                      <th className="px-5 py-4 font-semibold">Ponds</th>
                      <th className="px-5 py-4 font-semibold">Water Analyses</th>
                      <th className="px-5 py-4 font-semibold">Status</th>
                      <th className="px-5 py-4 font-semibold">Joined</th>
                      <th className="px-5 py-4 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {farmers.map((farmer) => (
                      <tr
                        key={farmer.id}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cyan-100 font-bold text-cyan-800">
                              {(farmer.full_name || farmer.name || 'F')
                                .charAt(0)
                                .toUpperCase()}
                            </div>

                            <div>
                              <p className="font-semibold text-slate-800">
                                {farmer.full_name || farmer.name || 'Unnamed Farmer'}
                              </p>

                              <p className="text-xs text-slate-400">
                                ID: {farmer.id}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-600">
                          {farmer.email || '—'}
                        </td>

                        <td className="px-5 py-4 text-sm font-medium text-slate-700">
                          {farmer.pond_count ?? 0}
                        </td>

                        <td className="px-5 py-4 text-sm font-medium text-slate-700">
                          {farmer.water_analysis_count ?? 0}
                        </td>

                        <td className="px-5 py-4">
                          <StatusBadge farmer={farmer} />
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-500">
                          {formatDate(farmer.created_at)}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => openFarmerDetails(farmer.id)}
                              title="View details"
                              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:border-cyan-300 hover:bg-cyan-50 hover:text-cyan-700"
                            >
                              <Eye size={16} />
                            </button>

                            <button
                              onClick={() => updateFarmerStatus(farmer)}
                              disabled={updatingId === farmer.id}
                              title={
                                getStatus(farmer) === 'Active'
                                  ? 'Deactivate farmer'
                                  : 'Activate farmer'
                              }
                              className={`rounded-lg border p-2 disabled:opacity-50 ${
                                getStatus(farmer) === 'Active'
                                  ? 'border-red-200 text-red-600 hover:bg-red-50'
                                  : 'border-emerald-200 text-emerald-600 hover:bg-emerald-50'
                              }`}
                            >
                              {updatingId === farmer.id ? (
                                <RefreshCw size={16} className="animate-spin" />
                              ) : getStatus(farmer) === 'Active' ? (
                                <Ban size={16} />
                              ) : (
                                <CheckCircle size={16} />
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* PAGINATION */}
              <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row">
                <p className="text-sm text-slate-500">
                  Page {page} of {totalPages}
                </p>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                    disabled={page <= 1}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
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
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* FARMER DETAILS MODAL */}
      {(selectedFarmer || detailsLoading) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="sticky top-0 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Farmer Details
                </h2>

                <p className="text-xs text-slate-500">
                  Account information and recent activity
                </p>
              </div>

              <button
                onClick={closeDetails}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                aria-label="Close details"
              >
                <X size={20} />
              </button>
            </div>

            {detailsLoading ? (
              <div className="flex items-center justify-center gap-3 p-12 text-slate-500">
                <RefreshCw size={18} className="animate-spin" />
                Loading details...
              </div>
            ) : farmerDetails ? (
              <div className="space-y-6 p-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="text-xl font-bold text-slate-900">
                      {farmerDetails.full_name || farmerDetails.name || 'Farmer'}
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                      Farmer ID: {farmerDetails.id}
                    </p>
                  </div>

                  <StatusBadge farmer={farmerDetails} />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl bg-slate-50 p-4">
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <Mail size={16} />
                      Email
                    </div>

                    <p className="mt-2 break-all font-semibold text-slate-800">
                      {farmerDetails.email || '—'}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-4">
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <Calendar size={16} />
                      Joined
                    </div>

                    <p className="mt-2 font-semibold text-slate-800">
                      {formatDate(farmerDetails.created_at)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 p-4">
                    <Droplets className="text-cyan-600" size={20} />

                    <p className="mt-2 text-2xl font-bold text-slate-900">
                      {farmerDetails.pond_count ?? detailPonds.length}
                    </p>

                    <p className="text-xs text-slate-500">Ponds</p>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-4">
                    <Activity className="text-emerald-600" size={20} />

                    <p className="mt-2 text-2xl font-bold text-slate-900">
                      {farmerDetails.water_analysis_count ?? detailWater.length}
                    </p>

                    <p className="text-xs text-slate-500">Water analyses</p>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-4">
                    <Activity className="text-purple-600" size={20} />

                    <p className="mt-2 text-2xl font-bold text-slate-900">
                      {farmerDetails.disease_detection_count ?? detailDisease.length}
                    </p>

                    <p className="text-xs text-slate-500">Disease detections</p>
                  </div>
                </div>

                <div>
                  <h4 className="mb-3 font-bold text-slate-900">
                    Recent Ponds
                  </h4>

                  {detailPonds.length ? (
                    <div className="space-y-2">
                      {detailPonds.map((pond, index) => (
                        <div
                          key={pond.id ?? index}
                          className="flex justify-between rounded-lg bg-slate-50 p-3 text-sm"
                        >
                          <span className="font-medium text-slate-700">
                            {pond.pond_name || pond.name || `Pond ${index + 1}`}
                          </span>

                          <span className="text-slate-500">
                            {formatDate(pond.created_at)}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
                      No pond records available.
                    </p>
                  )}
                </div>

                <div className="flex justify-end border-t border-slate-100 pt-4">
                  <button
                    onClick={() => updateFarmerStatus(farmerDetails)}
                    disabled={updatingId === farmerDetails.id}
                    className={`rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-50 ${
                      getStatus(farmerDetails) === 'Active'
                        ? 'bg-red-600 text-white hover:bg-red-700'
                        : 'bg-emerald-600 text-white hover:bg-emerald-700'
                    }`}
                  >
                    {getStatus(farmerDetails) === 'Active'
                      ? 'Deactivate Account'
                      : 'Activate Account'}
                  </button>
                </div>
              </div>
            ) : (
              <p className="p-8 text-center text-sm text-slate-500">
                Farmer details could not be loaded.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
