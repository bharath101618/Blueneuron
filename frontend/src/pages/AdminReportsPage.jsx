
import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  RefreshCw,
  Download,
  FileSpreadsheet,
  Users,
  Droplets,
  Bug,
  BarChart3,
  Calendar,
  AlertCircle,
  CheckCircle,
  FileText,
  Activity,
} from 'lucide-react';

import apiClient from '../services/apiClient';

// ==========================================
// REPORT CONFIGURATION
// ==========================================

const REPORTS = [
  {
    id: 'farmers',
    title: 'Farmer Registration Report',
    description: 'Registered farmers, account status and registration dates.',
    icon: Users,
    color: 'bg-blue-50 text-blue-700',
    endpoint: '/api/admin/reports/farmers.csv',
    filename: 'blueneuron_farmers.csv',
  },
  {
    id: 'water',
    title: 'Water Quality Report',
    description: 'Water quality assessments and recorded pond measurements.',
    icon: Droplets,
    color: 'bg-cyan-50 text-cyan-700',
    endpoint: '/api/admin/reports/water-quality.csv',
    filename: 'blueneuron_water_quality.csv',
  },
  {
    id: 'disease',
    title: 'Shrimp Disease Report',
    description: 'Shrimp disease screening records and detection results.',
    icon: Bug,
    color: 'bg-purple-50 text-purple-700',
    endpoint: '/api/admin/reports/disease-detections.csv',
    filename: 'blueneuron_disease_detections.csv',
  },
  {
    id: 'overview',
    title: 'Platform Overview Report',
    description: 'Summary of farmers, ponds and platform analysis activity.',
    icon: BarChart3,
    color: 'bg-emerald-50 text-emerald-700',
    endpoint: '/api/admin/reports/overview.csv',
    filename: 'blueneuron_platform_overview.csv',
  },
];

// ==========================================
// ERROR MESSAGE HELPER
// ==========================================

function getErrorMessage(err, fallback) {
  return (
    err?.response?.data?.detail ||
    err?.response?.data?.message ||
    err?.detail ||
    err?.message ||
    fallback
  );
}

// ==========================================
// CSV DOWNLOAD HELPER
// ==========================================

function downloadBlob(blob, filename) {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => {
    window.URL.revokeObjectURL(url);
  }, 1000);
}

// ==========================================
// REPORT CARD
// ==========================================

function ReportCard({ report, onDownload, downloading }) {
  const Icon = report.icon;
  const isDownloading = downloading === report.id;

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
      <div>
        <div className="flex items-start justify-between">
          <div className={`rounded-xl p-3 ${report.color}`}>
            <Icon size={24} />
          </div>

          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            CSV Export
          </span>
        </div>

        <h3 className="mt-5 text-lg font-bold text-slate-900">
          {report.title}
        </h3>

        <p className="mt-2 min-h-12 text-sm leading-6 text-slate-500">
          {report.description}
        </p>
      </div>

      <button
        onClick={() => onDownload(report)}
        disabled={Boolean(downloading)}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isDownloading ? (
          <>
            <RefreshCw size={17} className="animate-spin" />
            Downloading...
          </>
        ) : (
          <>
            <Download size={17} />
            Download Report
          </>
        )}
      </button>
    </div>
  );
}

// ==========================================
// MAIN REPORTS PAGE
// ==========================================

export default function AdminReportsPage({ setActivePage }) {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // ==========================================
  // FETCH PLATFORM SUMMARY
  // ==========================================

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await apiClient.get('/api/admin/dashboard');
      setDashboard(response.data);
    } catch (err) {
      setError(
        getErrorMessage(err, 'Unable to load platform summary.')
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  // ==========================================
  // DOWNLOAD REPORT
  // ==========================================

  const downloadReport = async (report) => {
    setDownloading(report.id);
    setError('');
    setSuccess('');

    try {
      const response = await apiClient.get(report.endpoint, {
        responseType: 'blob',
      });

      const contentType = response.headers?.['content-type'] || '';

      if (
        contentType.includes('application/json') ||
        contentType.includes('text/html')
      ) {
        const text = await response.data.text();

        let message = 'The server did not return a valid CSV report.';

        try {
          const parsed = JSON.parse(text);
          message = parsed.detail || parsed.message || message;
        } catch {
          // Keep fallback message.
        }

        throw new Error(message);
      }

      if (!response.data || response.data.size === 0) {
        throw new Error(
          'The report is empty. No data is available to export.'
        );
      }

      downloadBlob(response.data, report.filename);

      setSuccess(`${report.title} downloaded successfully.`);
    } catch (err) {
      let message = getErrorMessage(err, 'Unable to download report.');

      if (err.response?.data instanceof Blob) {
        try {
          const text = await err.response.data.text();

          try {
            const parsed = JSON.parse(text);
            message = parsed.detail || parsed.message || message;
          } catch {
            message = text || message;
          }
        } catch {
          // Keep original error message.
        }
      }

      setError(message);
    } finally {
      setDownloading('');
    }
  };

  // ==========================================
  // DASHBOARD COUNTS
  // ==========================================

  // Backend returns dashboard counts inside the metrics object.
  const metrics = dashboard?.metrics || {};

  const totalFarmers = metrics.total_farmers ?? 0;
  const totalPonds = metrics.total_ponds ?? 0;
  const totalWaterAnalyses = metrics.total_water_analyses ?? 0;
  const totalDiseaseDetections =
    metrics.total_disease_detections ?? 0;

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
              <div className="rounded-xl bg-emerald-100 p-3 text-emerald-700">
                <FileSpreadsheet size={25} />
              </div>

              <div>
                <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                  Reports & Data Export
                </h1>

                <p className="mt-1 text-sm text-slate-500">
                  Generate and download BlueNeuron platform reports.
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={fetchDashboard}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={loading ? 'animate-spin' : ''}
            />
            Refresh Summary
          </button>
        </div>

        {/* SUCCESS MESSAGE */}
        {success && (
          <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            <CheckCircle size={19} />
            {success}
          </div>
        )}

        {/* ERROR MESSAGE */}
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={19} className="mt-0.5 shrink-0" />

            <div>
              <p className="font-semibold">Report error</p>
              <p className="mt-1">{error}</p>
            </div>
          </div>
        )}

        {/* PLATFORM SUMMARY */}
        <div>
          <div className="mb-4 flex items-center gap-2">
            <BarChart3 size={20} className="text-cyan-700" />

            <h2 className="text-lg font-bold text-slate-900">
              Platform Summary
            </h2>
          </div>

          {loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              <RefreshCw size={18} className="mx-auto mb-2 animate-spin" />
              Loading platform statistics...
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <SummaryCard
                title="Total Farmers"
                value={totalFarmers}
                icon={Users}
                color="bg-blue-50 text-blue-700"
              />

              <SummaryCard
                title="Total Ponds"
                value={totalPonds}
                icon={Droplets}
                color="bg-cyan-50 text-cyan-700"
              />

              <SummaryCard
                title="Water Analyses"
                value={totalWaterAnalyses}
                icon={Activity}
                color="bg-emerald-50 text-emerald-700"
              />

              <SummaryCard
                title="Disease Detections"
                value={totalDiseaseDetections}
                icon={Bug}
                color="bg-purple-50 text-purple-700"
              />
            </div>
          )}
        </div>

        {/* AVAILABLE REPORTS */}
        <div>
          <div className="mb-4 flex items-center gap-2">
            <FileText size={20} className="text-cyan-700" />

            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Available Reports
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Select a report to export its records as a CSV file.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {REPORTS.map((report) => (
              <ReportCard
                key={report.id}
                report={report}
                onDownload={downloadReport}
                downloading={downloading}
              />
            ))}
          </div>
        </div>

        {/* REPORT INFORMATION */}
        <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4">
          <div className="flex items-start gap-3">
            <Calendar
              size={19}
              className="mt-0.5 text-emerald-700"
            />

            <div>
              <h3 className="text-sm font-bold text-emerald-900">
                Report Information
              </h3>

              <p className="mt-1 text-xs leading-6 text-emerald-800">
                Reports are requested from the BlueNeuron backend.
                Downloads contain the records returned by the corresponding
                report endpoint. Always verify the exported file before
                sharing it.
              </p>
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-slate-400">
          Generated from BlueNeuron administrative data ·{' '}
          {new Date().toLocaleDateString('en-IN')}
        </p>

      </div>
    </div>
  );
}

// ==========================================
// SUMMARY CARD
// ==========================================

function SummaryCard({ title, value, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-500">{title}</p>

          <h3 className="mt-2 text-2xl font-bold text-slate-900">
            {value}
          </h3>
        </div>

        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={23} />
        </div>
      </div>
    </div>
  );
}
