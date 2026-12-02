
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
  Clock,
  Eye,
  Filter,
  Trash2,
  X,
  Droplets,
  Bug,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  History,
  Activity,
} from 'lucide-react';

import { apiClient } from '../services/apiClient';

// =========================================================
// HELPERS
// =========================================================

const getRecordType = (item) => {
  const type = String(
    item.analysis_type || item.type || ''
  ).toLowerCase();

  if (type.includes('disease')) return 'disease_detection';
  if (type.includes('water')) return 'water_quality';

  if (
    item.parameter_results ||
    item.overall_status ||
    item.risk_level
  ) {
    return 'water_quality';
  }

  if (item.predicted_condition || item.image_url) {
    return 'disease_detection';
  }

  return 'unknown';
};

const getStatusClass = (status) => {
  const value = String(status || '').toLowerCase();

  if (
    value.includes('critical') ||
    value.includes('high') ||
    value.includes('danger') ||
    value.includes('out_of_range')
  ) {
    return 'bg-red-100 text-red-700 border-red-200';
  }

  if (
    value.includes('warning') ||
    value.includes('moderate') ||
    value.includes('medium')
  ) {
    return 'bg-amber-100 text-amber-700 border-amber-200';
  }

  if (
    value.includes('good') ||
    value.includes('normal') ||
    value.includes('low') ||
    value.includes('healthy') ||
    value.includes('optimal') ||
    value.includes('in_range')
  ) {
    return 'bg-emerald-100 text-emerald-700 border-emerald-200';
  }

  return 'bg-slate-100 text-slate-700 border-slate-200';
};

const getAnalysisId = (item) => item.id ?? item.analysis_id;

const parseValue = (value, fallback = {}) => {
  if (value === null || value === undefined) return fallback;

  if (typeof value === 'string') {
    try {
      return JSON.parse(value) ?? fallback;
    } catch {
      return fallback;
    }
  }

  return value;
};

const getWaterMeasurements = (item) => {
  const parameterResults = parseValue(
    item.parameter_results,
    {}
  );

  if (
    parameterResults &&
    !Array.isArray(parameterResults) &&
    Object.keys(parameterResults).length > 0
  ) {
    return Object.entries(parameterResults)
      .filter(([key, value]) =>
        key !== '_ml_prediction' &&
        value &&
        typeof value === 'object'
      )
      .map(([key, value]) => ({
        key,
        name: value.name || key,
        value: value.value ?? value.measured_value,
        unit: value.unit || '',
        status: value.status || 'Recorded',
        message: value.message || '',
      }));
  }

  if (Array.isArray(parameterResults)) {
    return parameterResults.map((value, index) => ({
      key: value.name || value.parameter || index,
      name: value.name || value.parameter || `Parameter ${index + 1}`,
      value: value.value ?? value.measured_value,
      unit: value.unit || '',
      status: value.status || 'Recorded',
      message: value.message || '',
    }));
  }

  return [
    { key: 'ph', name: 'pH', value: item.ph, unit: '' },
    { key: 'temperature', name: 'Temperature', value: item.temperature, unit: '°C' },
    { key: 'dissolved_oxygen', name: 'Dissolved Oxygen', value: item.dissolved_oxygen, unit: 'mg/L' },
    { key: 'ammonia', name: 'Ammonia', value: item.ammonia, unit: 'mg/L' },
    { key: 'nitrite', name: 'Nitrite', value: item.nitrite, unit: 'mg/L' },
    { key: 'nitrate', name: 'Nitrate', value: item.nitrate, unit: 'mg/L' },
    { key: 'salinity', name: 'Salinity', value: item.salinity, unit: 'ppt' },
    { key: 'alkalinity', name: 'Alkalinity', value: item.alkalinity, unit: 'mg/L' },
    { key: 'hardness', name: 'Hardness', value: item.hardness, unit: 'mg/L' },
  ].filter((measurement) =>
    measurement.value !== null &&
    measurement.value !== undefined
  );
};

// =========================================================
// COMPONENT
// =========================================================

export default function HistoryPage({ setActivePage }) {
  const { t, i18n } = useTranslation();

  const [history, setHistory] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const localeMap = {
    en: 'en-IN',
    te: 'te-IN',
    hi: 'hi-IN',
    ta: 'ta-IN',
  };

  const formatDate = (value) => {
    if (!value) return t('historyPage.dateUnavailable');

    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? t('historyPage.dateUnavailable')
      : date.toLocaleString(
          localeMap[i18n.language?.split('-')[0]] || 'en-IN'
        );
  };

  // =======================================================
  // LOAD HISTORY
  // =======================================================

  const loadHistory = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await apiClient.get(
        '/api/analysis-history?limit=100'
      );

      const records =
        response.data?.analyses ||
        response.data?.history ||
        response.data?.records ||
        [];

      setHistory(Array.isArray(records) ? records : []);
    } catch (err) {
      console.error('History loading error:', err);

      setError(
        err.detail ||
        t('historyPage.errors.load')
      );

      setHistory([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  // Keep selected record in sync after refreshing.
  useEffect(() => {
    if (!selectedItem) return;

    const selectedId = getAnalysisId(selectedItem);
    const selectedType = getRecordType(selectedItem);

    const updated = history.find(
      (record) =>
        getAnalysisId(record) === selectedId &&
        getRecordType(record) === selectedType
    );

    if (updated) {
      setSelectedItem(updated);
    }
  }, [history]);

  // =======================================================
  // FILTERS AND COUNTS
  // =======================================================

  const filteredHistory = useMemo(() => {
    if (filter === 'all') return history;

    return history.filter(
      (item) => getRecordType(item) === filter
    );
  }, [history, filter]);

  const waterCount = history.filter(
    (item) => getRecordType(item) === 'water_quality'
  ).length;

  const diseaseCount = history.filter(
    (item) => getRecordType(item) === 'disease_detection'
  ).length;

  const filters = [
    { label: t('historyPage.filters.all'), value: 'all' },
    { label: t('historyPage.filters.water'), value: 'water_quality' },
    { label: t('historyPage.filters.disease'), value: 'disease_detection' },
  ];

  // =======================================================
  // DELETE RECORD
  // =======================================================

  const handleDelete = async (item) => {
    const id = getAnalysisId(item);
    const type = getRecordType(item);

    if (!id || !['water_quality', 'disease_detection'].includes(type)) {
      setError(t('historyPage.errors.cannotDelete'));
      return;
    }

    if (!window.confirm(
      t('historyPage.confirmDelete')
    )) {
      return;
    }

    setDeletingId(id);
    setError('');

    try {
      await apiClient.delete(
        `/api/analysis-history/${type}/${id}`
      );

      setHistory((previous) =>
        previous.filter(
          (record) =>
            !(
              getAnalysisId(record) === id &&
              getRecordType(record) === type
            )
        )
      );

      setSelectedItem(null);
    } catch (err) {
      console.error('Delete history error:', err);

      setError(
        err.detail || t('historyPage.errors.delete')
      );
    } finally {
      setDeletingId(null);
    }
  };

  // =======================================================
  // WATER MEASUREMENTS
  // =======================================================

  const renderWaterParameters = (item) => {
    const measurements = getWaterMeasurements(item);

    if (measurements.length === 0) {
      return (
        <p className="text-sm text-slate-500">
          {t('historyPage.noMeasurements')}
        </p>
      );
    }

    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {measurements.map((parameter) => (
          <div
            key={parameter.key}
            className="rounded-xl border border-slate-200 bg-slate-50 p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700">
                {parameter.name}
              </span>

              <span
                className={`text-[10px] font-bold px-2 py-1 rounded-full border ${getStatusClass(parameter.status)}`}
              >
                {parameter.status === 'Recorded'
                  ? t('historyPage.recorded')
                  : parameter.status}
              </span>
            </div>

            <p className="text-sm font-bold text-slate-900 mt-2">
              {parameter.value ?? '—'}
              {parameter.unit ? ` ${parameter.unit}` : ''}
            </p>

            {parameter.message && (
              <p className="text-xs text-slate-500 mt-1">
                {parameter.message}
              </p>
            )}
          </div>
        ))}
      </div>
    );
  };

  // =======================================================
  // RECOMMENDATIONS
  // =======================================================

  const renderRecommendations = (item) => {
    const recommendations = parseValue(
      item.recommendations,
      []
    );

    if (
      !Array.isArray(recommendations) ||
      recommendations.length === 0
    ) {
      return null;
    }

    return (
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-slate-800">
          {t('historyPage.recommendations')}
        </h3>

        {recommendations.map((recommendation, index) => (
          <div
            key={index}
            className="flex items-start gap-2 p-3 rounded-xl bg-teal-50 border border-teal-100"
          >
            <CheckCircle2 className="w-4 h-4 text-teal-600 mt-0.5 shrink-0" />

            <div>
              {recommendation.parameter && (
                <p className="text-xs font-bold text-slate-800 capitalize">
                  {recommendation.parameter}
                </p>
              )}

              <p className="text-xs text-slate-700 mt-0.5">
                {typeof recommendation === 'string'
                  ? recommendation
                  : recommendation.advice ||
                    recommendation.message ||
                    recommendation.text ||
                    JSON.stringify(recommendation)}
              </p>
            </div>
          </div>
        ))}
      </div>
    );
  };

  // =======================================================
  // HISTORY CARD
  // =======================================================

  const renderCard = (item) => {
    const type = getRecordType(item);
    const isWater = type === 'water_quality';

    const status = isWater
      ? item.overall_status
      : item.predicted_condition;

    const id = getAnalysisId(item);

    return (
      <div
        key={`${type}-${id}`}
        className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col"
      >
        <div className="p-5 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                isWater
                  ? 'bg-cyan-50 text-cyan-700'
                  : 'bg-purple-50 text-purple-700'
              }`}
            >
              {isWater
                ? <Droplets className="w-5 h-5" />
                : <Bug className="w-5 h-5" />}
            </div>

            <span
              className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${
                getStatusClass(isWater ? item.risk_level : status)
              }`}
            >
              {isWater
                ? item.risk_level || t('historyPage.waterAnalysis')
                : status || t('historyPage.diseaseResult')}
            </span>
          </div>

          <h3 className="font-bold text-slate-900 mt-4">
            {isWater
              ? t('historyPage.waterQualityAnalysis')
              : t('historyPage.shrimpDiseaseDetection')}
          </h3>

          <p className="text-xs text-slate-500 mt-1">
            {t('historyPage.pond')}: {item.pond_name || t('historyPage.unnamedPond')}
          </p>

          <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-3">
            <Clock className="w-3.5 h-3.5" />
            {formatDate(item.created_at)}
          </div>

          {isWater ? (
            <div className="grid grid-cols-2 gap-2 mt-4">
              <div className="bg-slate-50 rounded-lg p-3">
                <p className="text-[10px] text-slate-500">
                  {t('historyPage.critical')}
                </p>

                <p className="font-bold text-red-600">
                  {item.critical_count ?? 0}
                </p>
              </div>

              <div className="bg-slate-50 rounded-lg p-3">
                <p className="text-[10px] text-slate-500">
                  {t('historyPage.warnings')}
                </p>

                <p className="font-bold text-amber-600">
                  {item.warning_count ?? 0}
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-4">
              {item.image_url ? (
                <img
                  src={item.image_url}
                  alt={t('historyPage.shrimpImageAlt')}
                  className="w-full h-36 object-cover rounded-xl border border-slate-200"
                />
              ) : (
                <div className="h-24 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center text-xs text-slate-400">
                  {t('historyPage.noImage')}
                </div>
              )}

              {item.confidence !== null &&
                item.confidence !== undefined && (
                  <p className="text-xs text-slate-500 mt-2">
                    {t('historyPage.confidence')}: {item.confidence}%
                  </p>
                )}
            </div>
          )}
        </div>

        <div className="p-4 border-t border-slate-100 flex gap-2">
          <button
            onClick={() => setSelectedItem(item)}
            className="flex-1 py-2.5 rounded-xl bg-slate-50 hover:bg-cyan-50 text-slate-700 hover:text-cyan-700 text-xs font-semibold flex items-center justify-center gap-2"
          >
            <Eye className="w-4 h-4" />
            {t('historyPage.viewDetails')}
          </button>

          <button
            onClick={() => handleDelete(item)}
            disabled={deletingId === id}
            title={t('historyPage.deleteRecord')}
            aria-label={t('historyPage.deleteRecord')}
            className="px-3 rounded-xl border border-slate-200 text-slate-500 hover:text-red-600 hover:bg-red-50 disabled:opacity-50"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  };

  // =======================================================
  // MAIN PAGE
  // =======================================================

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-7">

      {/* HEADER */}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <History className="w-6 h-6 text-cyan-700" />

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {t('historyPage.title')}
            </h1>
          </div>

          <p className="text-sm text-slate-500 mt-2">
            {t('historyPage.subtitle')}
          </p>
        </div>

        <button
          onClick={loadHistory}
          disabled={loading}
          className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold flex items-center gap-2 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          {t('historyPage.refresh')}
        </button>
      </div>

      {/* SUMMARY */}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center">
              <Activity className="w-5 h-5 text-slate-700" />
            </div>

            <div>
              <p className="text-xs text-slate-500">
                {t('historyPage.totalRecords')}
              </p>

              <p className="text-2xl font-extrabold text-slate-900">
                {history.length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-50 flex items-center justify-center">
              <Droplets className="w-5 h-5 text-cyan-700" />
            </div>

            <div>
              <p className="text-xs text-slate-500">
                {t('historyPage.waterRecords')}
              </p>

              <p className="text-2xl font-extrabold text-slate-900">
                {waterCount}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center">
              <Bug className="w-5 h-5 text-purple-700" />
            </div>

            <div>
              <p className="text-xs text-slate-500">
                {t('historyPage.diseaseRecords')}
              </p>

              <p className="text-2xl font-extrabold text-slate-900">
                {diseaseCount}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* FILTERS */}

      <div className="flex items-center gap-2 flex-wrap">
        <Filter className="w-4 h-4 text-slate-400" />

        {filters.map((item) => (
          <button
            key={item.value}
            onClick={() => setFilter(item.value)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
              filter === item.value
                ? 'bg-cyan-700 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* ERROR */}

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-start gap-2">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <p className="text-sm">{error}</p>
        </div>
      )}

      {/* RECORDS */}

      {loading ? (
        <div className="py-16 text-center">
          <div className="w-8 h-8 border-4 border-cyan-100 border-t-cyan-700 rounded-full animate-spin mx-auto" />

          <p className="text-sm text-slate-500 mt-4">
            {t('historyPage.loading')}
          </p>
        </div>
      ) : filteredHistory.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredHistory.map(renderCard)}
        </div>
      ) : (
        <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-slate-300">
          <History className="w-12 h-12 text-slate-300 mx-auto" />

          <h3 className="text-lg font-bold text-slate-800 mt-4">
            {t('historyPage.emptyTitle')}
          </h3>

          <p className="text-sm text-slate-500 max-w-md mx-auto mt-2">
            {filter === 'all'
              ? t('historyPage.emptyDescription')
              : t('historyPage.emptyFiltered')}
          </p>

          <button
            onClick={() => setActivePage('pond-analysis')}
            className="mt-5 px-5 py-2.5 rounded-xl bg-cyan-700 hover:bg-cyan-800 text-white text-sm font-semibold"
          >
            {t('historyPage.startAnalysis')}
          </button>
        </div>
      )}

      {/* DETAILS MODAL */}

      {selectedItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 relative"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              onClick={() => setSelectedItem(null)}
              className="absolute top-5 right-5 p-2 rounded-full hover:bg-slate-100"
              aria-label={t('historyPage.close')}
            >
              <X className="w-5 h-5" />
            </button>

            {getRecordType(selectedItem) === 'water_quality' ? (
              <div className="space-y-6">

                {/* WATER HEADER */}

                <div>
                  <div className="flex items-center gap-2 text-cyan-700">
                    <Droplets className="w-5 h-5" />

                    <span className="text-xs font-bold uppercase tracking-wide">
                      {t('historyPage.waterQualityAnalysis')}
                    </span>
                  </div>

                  <h2 className="text-2xl font-extrabold text-slate-900 mt-2">
                    {selectedItem.pond_name || t('historyPage.pondAnalysis')}
                  </h2>

                  <p className="text-xs text-slate-500 mt-1">
                    {formatDate(selectedItem.created_at)}
                  </p>
                </div>

                {/* STATUS */}

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-slate-50 rounded-xl p-4">
                    <p className="text-xs text-slate-500">
                      {t('historyPage.overallStatus')}
                    </p>

                    <p className="font-bold mt-1 capitalize">
                      {selectedItem.overall_status || '—'}
                    </p>
                  </div>

                  <div className="bg-slate-50 rounded-xl p-4">
                    <p className="text-xs text-slate-500">
                      {t('historyPage.riskLevel')}
                    </p>

                    <p className="font-bold mt-1 capitalize">
                      {selectedItem.risk_level || '—'}
                    </p>
                  </div>
                </div>

                {/* MEASUREMENTS */}

                <div>
                  <h3 className="text-sm font-bold text-slate-800 mb-3">
                    {t('historyPage.waterMeasurements')}
                  </h3>

                  {renderWaterParameters(selectedItem)}
                </div>

                {/* RECOMMENDATIONS */}

                {renderRecommendations(selectedItem)}
              </div>
            ) : (
              /* DISEASE DETAILS */

              <div className="space-y-5">
                <div className="flex items-center gap-2 text-purple-700">
                  <Bug className="w-5 h-5" />

                  <span className="text-xs font-bold uppercase tracking-wide">
                    {t('historyPage.shrimpDiseaseDetection')}
                  </span>
                </div>

                <div>
                  <h2 className="text-2xl font-extrabold text-slate-900">
                    {selectedItem.predicted_condition || t('historyPage.diseaseRecord')}
                  </h2>

                  <p className="text-xs text-slate-500 mt-2">
                    {t('historyPage.pond')}: {selectedItem.pond_name || t('historyPage.unnamedPond')}
                  </p>

                  <p className="text-xs text-slate-500 mt-1">
                    {formatDate(selectedItem.created_at)}
                  </p>
                </div>

                {selectedItem.image_url && (
                  <img
                    src={selectedItem.image_url}
                    alt={t('historyPage.shrimpImageAlt')}
                    className="w-full max-h-72 object-contain rounded-xl bg-slate-50 border border-slate-200"
                  />
                )}

                {selectedItem.confidence !== null &&
                  selectedItem.confidence !== undefined && (
                    <div className="bg-slate-50 rounded-xl p-4">
                      <p className="text-xs text-slate-500">
                        {t('historyPage.modelConfidence')}
                      </p>

                      <p className="text-xl font-bold text-slate-900 mt-1">
                        {selectedItem.confidence}%
                      </p>
                    </div>
                  )}

                {selectedItem.guidance && (
                  <div>
                    <h3 className="text-sm font-bold text-slate-800 mb-2">
                      {t('historyPage.guidance')}
                    </h3>

                    <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 text-sm text-slate-700 whitespace-pre-line">
                      {Array.isArray(selectedItem.guidance)
                        ? selectedItem.guidance.join('\n')
                        : selectedItem.guidance}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* MODAL FOOTER */}

            <div className="pt-5 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setSelectedItem(null)}
                className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
              >
                {t('historyPage.close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
