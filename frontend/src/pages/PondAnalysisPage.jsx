
import React, { useEffect, useState } from 'react';

import {
  Droplets,
  Activity,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  ArrowRight,
  ClipboardList,
  Waves,
  ShieldAlert,
  Loader2,
  Info
} from 'lucide-react';

import { apiClient } from '../services/apiClient';


// ======================================================
// FIVE WATER QUALITY PARAMETERS
// ======================================================

const WATER_FIELDS = [
  {
    key: 'dissolved_oxygen',
    label: 'Dissolved Oxygen (DO)',
    unit: 'mg/L',
    min: 0,
    max: 30,
    step: 0.1,
    placeholder: 'Example: 5.5',
    description: 'Oxygen available in pond water',
    machine: 'Digital DO meter'
  },
  {
    key: 'ph',
    label: 'pH',
    unit: '',
    min: 0,
    max: 14,
    step: 0.1,
    placeholder: 'Example: 8.0',
    description: 'Measures water acidity or alkalinity',
    machine: 'Digital pH meter'
  },
  {
    key: 'temperature',
    label: 'Water Temperature',
    unit: '°C',
    min: 0,
    max: 50,
    step: 0.1,
    placeholder: 'Example: 29',
    description: 'Current pond water temperature',
    machine: 'Digital water thermometer'
  },
  {
    key: 'salinity',
    label: 'Salinity',
    unit: 'ppt',
    min: 0,
    max: 100,
    step: 0.1,
    placeholder: 'Example: 20',
    description: 'Salt concentration in pond water',
    machine: 'Salinity meter or refractometer'
  },
  {
    key: 'hardness',
    label: 'Total Water Hardness',
    unit: 'mg/L as CaCO₃',
    min: 0,
    max: 10000,
    step: 1,
    placeholder: 'Example: 1500',
    description: 'Measures dissolved calcium and magnesium',
    machine: 'Total hardness test kit'
  }
];


// ======================================================
// EMPTY FORM VALUES
// ======================================================

const EMPTY_VALUES = Object.fromEntries(
  WATER_FIELDS.map((field) => [field.key, ''])
);


// ======================================================
// HELPER FUNCTIONS
// ======================================================

function parseJsonValue(value, fallback) {
  if (typeof value !== 'string') {
    return value ?? fallback;
  }

  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}


function getErrorMessage(error) {
  const detail =
    error?.response?.data?.detail ??
    error?.detail;

  if (typeof detail === 'string') {
    return detail;
  }

  if (Array.isArray(detail)) {
    return detail
      .map((item) => item.msg || String(item))
      .join(', ');
  }

  return (
    error?.message ||
    'Something went wrong. Please try again.'
  );
}


// ======================================================
// FARMER-FRIENDLY STATUS
// ======================================================

function getStatusStyle(status) {
  const normalized = String(status || '').toLowerCase();

  if (
    normalized === 'critical' ||
    normalized === 'high'
  ) {
    return {
      label: 'Critical',
      description: 'One or more measurements need prompt attention.',
      className: 'bg-rose-50 text-rose-700 border-rose-200',
      icon: AlertTriangle
    };
  }

  if (
    normalized === 'warning' ||
    normalized === 'moderate'
  ) {
    return {
      label: 'Needs Attention',
      description: 'Some measurements need monitoring.',
      className: 'bg-amber-50 text-amber-800 border-amber-200',
      icon: AlertTriangle
    };
  }

  return {
    label: 'Good',
    description: 'All measured parameters are within configured target ranges.',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: CheckCircle2
  };
}


// ======================================================
// DATE FORMAT
// ======================================================

function formatDate(value) {
  if (!value) return 'Not available';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleString();
}


// ======================================================
// PARAMETER STATUS
// ======================================================

function getParameterStatus(status) {
  const normalized = String(status || '').toLowerCase();

  if (normalized === 'critical') {
    return {
      label: 'Critical',
      className: 'bg-rose-50 text-rose-700 border-rose-200',
      icon: AlertTriangle
    };
  }

  if (normalized === 'warning') {
    return {
      label: 'Needs Attention',
      className: 'bg-amber-50 text-amber-800 border-amber-200',
      icon: AlertTriangle
    };
  }

  return {
    label: 'Good',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: CheckCircle2
  };
}


// ======================================================
// MAIN COMPONENT
// ======================================================

export default function PondAnalysisPage({
  setActivePage,
  isBackendOnline
}) {
  const [ponds, setPonds] = useState([]);
  const [selectedPondId, setSelectedPondId] = useState('');
  const [values, setValues] = useState(EMPTY_VALUES);
  const [loadingPonds, setLoadingPonds] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);


  // ====================================================
  // LOAD FARMER PONDS
  // ====================================================

  const loadPonds = async () => {
    setLoadingPonds(true);
    setError('');

    try {
      const response = await apiClient.get('/api/ponds');

      const data = response.data;

      const pondList = Array.isArray(data)
        ? data
        : Array.isArray(data?.ponds)
          ? data.ponds
          : [];

      setPonds(pondList);

      setSelectedPondId((previous) => {
        const existingPond = pondList.find(
          (pond) => String(pond.id) === String(previous)
        );

        if (existingPond) {
          return String(existingPond.id);
        }

        return pondList.length > 0
          ? String(pondList[0].id)
          : '';
      });

      if (pondList.length === 0) {
        setError(
          'No ponds found. Please add a pond from your dashboard first.'
        );
      }
    } catch (err) {
      console.error('Pond loading error:', err);

      setPonds([]);
      setSelectedPondId('');

      setError(
        `Unable to load your ponds: ${getErrorMessage(err)}`
      );
    } finally {
      setLoadingPonds(false);
    }
  };


  useEffect(() => {
    loadPonds();
  }, []);


  // ====================================================
  // INPUT HANDLING
  // ====================================================

  const handleInputChange = (key, value) => {
    setValues((previous) => ({
      ...previous,
      [key]: value
    }));

    setResult(null);
    setError('');
  };


  // ====================================================
  // FORM VALIDATION
  // ====================================================

  const validateForm = () => {
    if (!selectedPondId) {
      return 'Please select a pond before submitting.';
    }

    for (const field of WATER_FIELDS) {
      const rawValue = values[field.key];

      if (rawValue === '' || rawValue === null) {
        return `Please enter ${field.label}.`;
      }

      const numberValue = Number(rawValue);

      if (!Number.isFinite(numberValue)) {
        return `Please enter a valid number for ${field.label}.`;
      }

      if (
        numberValue < field.min ||
        numberValue > field.max
      ) {
        return `${field.label} must be between ${field.min} and ${field.max} ${field.unit}.`;
      }
    }

    return '';
  };


  // ====================================================
  // ANALYZE WATER QUALITY
  // ====================================================

  const handleAnalyze = async (event) => {
    event.preventDefault();

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    // Five measurements sent to FastAPI.
    // Backend must accept the "hardness" field.

    const payload = {
      pond_id: Number(selectedPondId),
      dissolved_oxygen: Number(values.dissolved_oxygen),
      ph: Number(values.ph),
      temperature: Number(values.temperature),
      salinity: Number(values.salinity),
      hardness: Number(values.hardness)
    };

    try {
      const response = await apiClient.post(
        '/api/analyze-pond',
        payload
      );

      const data = response.data?.analysis || response.data;

      const parameterResults = parseJsonValue(
        data.parameter_results,
        {}
      );

      const recommendations = parseJsonValue(
        data.recommendations,
        []
      );

      setResult({
        ...data,
        parameter_results: parameterResults,
        recommendations: recommendations,
        measurements: data.measurements || payload
      });
    } catch (err) {
      console.error('Water quality analysis error:', err);
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };


  // ====================================================
  // RESET FORM
  // ====================================================

  const resetForm = () => {
    setValues({ ...EMPTY_VALUES });
    setResult(null);
    setError('');
  };


  // ====================================================
  // RESULT DATA
  // ====================================================

  const parameterResults = Array.isArray(
    result?.parameter_results
  )
    ? result.parameter_results
    : result?.parameter_results &&
      typeof result.parameter_results === 'object'
      ? Object.entries(result.parameter_results)
          .filter(([key]) => !key.startsWith('_'))
          .map(([key, value]) => ({
            key,
            ...value
          }))
      : [];

  const recommendations = Array.isArray(
    result?.recommendations
  )
    ? result.recommendations
    : [];

  const overallStatus = getStatusStyle(
    result?.overall_status
  );


  // ====================================================
  // BUTTON STATE
  // ====================================================

  const canAnalyze =
    isBackendOnline &&
    !loadingPonds &&
    !loading &&
    ponds.length > 0 &&
    Boolean(selectedPondId);


  // ====================================================
  // UI
  // ====================================================

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-7">

      {/* PAGE HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">

        <div>
          <span className="inline-block px-2.5 py-1 rounded-full bg-ocean-600 text-white text-[10px] font-bold uppercase tracking-wider mb-2">
            Water Quality Monitoring
          </span>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Pond Water Quality Analysis
          </h1>

          <p className="text-sm text-slate-500 mt-2 max-w-2xl">
            Enter five simple water-test readings to understand
            your shrimp pond's water conditions.
          </p>
        </div>

        <div
          className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
            isBackendOnline
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              isBackendOnline
                ? 'bg-emerald-500'
                : 'bg-rose-500'
            }`}
          />

          {isBackendOnline
            ? 'Backend Connected'
            : 'Backend Offline'}
        </div>
      </div>


      {/* IMPORTANT NOTICE */}

      <div className="flex items-start gap-3 rounded-2xl border border-sky-200 bg-sky-50 p-4">

        <Info className="w-5 h-5 text-sky-700 shrink-0 mt-0.5" />

        <div>
          <h3 className="text-sm font-bold text-sky-900">
            Five important water measurements
          </h3>

          <p className="text-xs text-sky-800 mt-1 leading-relaxed">
            Use a calibrated DO meter, pH meter, thermometer,
            salinity meter or refractometer, and a total hardness
            test kit. Record hardness in mg/L as CaCO₃, following
            the instructions supplied with your test kit.
          </p>
        </div>
      </div>


      {/* MAIN CONTENT */}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">

        {/* MEASUREMENT FORM */}

        <div className="lg:col-span-7">

          <form
            onSubmit={handleAnalyze}
            className="bg-white rounded-2xl border border-slate-200 shadow-soft p-5 sm:p-7 space-y-6"
          >

            {/* FORM HEADING */}

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-ocean-50 text-ocean-700 flex items-center justify-center">
                <Droplets className="w-5 h-5" />
              </div>

              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Water Measurements
                </h2>

                <p className="text-xs text-slate-500">
                  Five readings required
                </p>
              </div>
            </div>


            {/* POND SELECTION */}

            <div>

              <div className="flex items-center justify-between mb-2">

                <label className="block text-xs font-bold text-slate-700">
                  Select Your Pond
                </label>

                <button
                  type="button"
                  onClick={loadPonds}
                  disabled={loadingPonds}
                  className="text-xs text-ocean-700 hover:text-ocean-900 font-semibold flex items-center gap-1 disabled:opacity-50"
                >
                  <RefreshCw
                    className={`w-3 h-3 ${
                      loadingPonds ? 'animate-spin' : ''
                    }`}
                  />
                  Refresh
                </button>
              </div>


              {loadingPonds ? (

                <div className="w-full p-3 rounded-xl border border-slate-200 text-sm text-slate-500 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Loading your ponds...
                </div>

              ) : ponds.length > 0 ? (

                <select
                  value={selectedPondId}
                  onChange={(event) => {
                    setSelectedPondId(event.target.value);
                    setResult(null);
                    setError('');
                  }}
                  required
                  className="w-full px-3 py-3 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-ocean-500"
                >
                  <option value="" disabled>
                    Select a pond
                  </option>

                  {ponds.map((pond) => (
                    <option
                      key={pond.id}
                      value={String(pond.id)}
                    >
                      {pond.name}
                    </option>
                  ))}
                </select>

              ) : (

                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                  <strong>No ponds found.</strong>

                  <p className="mt-1">
                    Add a pond to your account before submitting
                    water measurements.
                  </p>

                  <button
                    type="button"
                    onClick={() => setActivePage?.('dashboard')}
                    className="mt-3 font-bold underline"
                  >
                    Go to Dashboard to add a pond
                  </button>
                </div>

              )}

            </div>


            {/* MEASUREMENT INPUTS */}

            <div className="border-t border-slate-100 pt-5">

              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-slate-800">
                  Enter Your Test Results
                </h3>

                <span className="text-[10px] text-slate-400">
                  5 fields required
                </span>
              </div>


              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                {WATER_FIELDS.map((field, index) => (
                  <div
                    key={field.key}
                    className="rounded-xl border border-slate-100 p-3"
                  >

                    <label
                      htmlFor={field.key}
                      className="block text-xs font-bold text-slate-700 mb-1.5"
                    >
                      {index + 1}. {field.label}

                      {field.unit && (
                        <span className="font-medium text-slate-400">
                          {' '}({field.unit})
                        </span>
                      )}
                    </label>


                    <input
                      id={field.key}
                      type="number"
                      inputMode="decimal"
                      min={field.min}
                      max={field.max}
                      step={field.step}
                      required
                      value={values[field.key]}
                      onChange={(event) =>
                        handleInputChange(
                          field.key,
                          event.target.value
                        )
                      }
                      placeholder={field.placeholder}
                      className="w-full px-3 py-3 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-ocean-500 focus:border-ocean-500 focus:bg-white transition"
                    />

                    <p className="text-[10px] text-slate-400 mt-2">
                      {field.description}
                    </p>

                    <p className="text-[10px] text-ocean-700 mt-1 font-medium">
                      Equipment: {field.machine}
                    </p>

                  </div>
                ))}

              </div>
            </div>


            {/* ERROR MESSAGE */}

            {error && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}


            {/* BUTTONS */}

            <div className="flex flex-wrap gap-3 pt-2 border-t border-slate-100">

              <button
                type="submit"
                disabled={!canAnalyze}
                className="flex-1 min-w-[180px] py-3.5 px-5 rounded-xl bg-ocean-600 hover:bg-ocean-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-sm font-bold flex items-center justify-center gap-2 transition"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Analyzing Water...
                  </>
                ) : (
                  <>
                    <Activity className="w-4 h-4" />
                    Analyze Water Quality
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={resetForm}
                disabled={loading}
                className="px-5 py-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold disabled:opacity-50"
              >
                Reset
              </button>

            </div>


            {!isBackendOnline && (
              <p className="text-xs text-rose-600">
                Connect the backend server before submitting your readings.
              </p>
            )}

          </form>
        </div>


        {/* RESULTS PANEL */}

        <div className="lg:col-span-5 space-y-5">

          {!result ? (

            <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-7 sm:p-9 text-center">

              <div className="w-16 h-16 rounded-2xl bg-ocean-50 text-ocean-600 flex items-center justify-center mx-auto">
                <Waves className="w-8 h-8" />
              </div>

              <h2 className="text-base font-bold text-slate-800 mt-4">
                Water Analysis Results
              </h2>

              <p className="text-xs text-slate-500 leading-relaxed mt-2 max-w-sm mx-auto">
                Your assessment will appear here after you enter
                the five measurements and submit the form.
              </p>

              <div className="mt-6 pt-5 border-t border-slate-100 text-left space-y-3">
                {[
                  'Individual parameter status',
                  'Overall water-quality assessment',
                  'Practical recommendations'
                ].map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-2 text-xs text-slate-600"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    {item}
                  </div>
                ))}
              </div>
            </div>

          ) : (

            <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-5 space-y-5">

              {/* REPORT HEADER */}

              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Pond Assessment Report
                  </h2>

                  <p className="text-xs text-slate-500 mt-1">
                    {result.pond_name || 'Selected pond'}
                  </p>
                </div>

                <ClipboardList className="w-6 h-6 text-ocean-600" />
              </div>


              {/* OVERALL STATUS */}

              <div className={`rounded-xl border p-4 ${overallStatus.className}`}>
                <div className="flex items-center gap-2">
                  <overallStatus.icon className="w-5 h-5" />

                  <span className="text-xs font-bold uppercase tracking-wide">
                    Overall Water Quality
                  </span>
                </div>

                <p className="text-2xl font-extrabold mt-2">
                  {result.status_label || overallStatus.label}
                </p>

                <p className="text-xs mt-2 leading-relaxed">
                  {result.summary || overallStatus.description}
                </p>
              </div>


              {/* STATUS COUNTS */}

              <div className="grid grid-cols-3 gap-2">

                <div className="rounded-xl bg-emerald-50 p-3 text-center">
                  <p className="text-xl font-extrabold text-emerald-700">
                    {result.optimal_count ?? '—'}
                  </p>
                  <p className="text-[10px] font-semibold text-emerald-700">
                    Good
                  </p>
                </div>

                <div className="rounded-xl bg-amber-50 p-3 text-center">
                  <p className="text-xl font-extrabold text-amber-700">
                    {result.warning_count ?? 0}
                  </p>
                  <p className="text-[10px] font-semibold text-amber-700">
                    Attention
                  </p>
                </div>

                <div className="rounded-xl bg-rose-50 p-3 text-center">
                  <p className="text-xl font-extrabold text-rose-700">
                    {result.critical_count ?? 0}
                  </p>
                  <p className="text-[10px] font-semibold text-rose-700">
                    Critical
                  </p>
                </div>

              </div>


              {/* INDIVIDUAL PARAMETER RESULTS */}

              <div>
                <h3 className="text-xs font-bold text-slate-800 mb-3">
                  Individual Measurement Results
                </h3>

                {parameterResults.length > 0 ? (
                  <div className="space-y-2">
                    {parameterResults.map((item, index) => {
                      const status = getParameterStatus(item.status);
                      const StatusIcon = status.icon;

                      return (
                        <div
                          key={item.key || item.name || index}
                          className="p-3 rounded-xl border border-slate-100 bg-slate-50"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <p className="text-xs font-bold text-slate-800">
                                {item.name || item.key || `Parameter ${index + 1}`}
                              </p>

                              <p className="text-xs text-slate-600 mt-1">
                                {item.value ?? item.measured_value ?? '—'} {item.unit || ''}
                              </p>
                            </div>

                            <span className={`px-2 py-1 rounded-lg border text-[10px] font-bold flex items-center gap-1 ${status.className}`}>
                              <StatusIcon className="w-3 h-3" />
                              {status.label}
                            </span>
                          </div>

                          {item.message && (
                            <p className="text-[11px] text-slate-500 mt-2 leading-relaxed">
                              {item.message}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 p-3 rounded-xl bg-slate-50">
                    Individual measurement results are unavailable.
                  </p>
                )}
              </div>


              {/* RECOMMENDATIONS */}

              <div>
                <h3 className="text-xs font-bold text-slate-800 mb-3">
                  Recommended Actions
                </h3>

                {recommendations.length > 0 ? (
                  <div className="space-y-2">
                    {recommendations.map((recommendation, index) => (
                      <div
                        key={index}
                        className="flex items-start gap-2 p-3 rounded-xl bg-teal-50 border border-teal-100"
                      >
                        <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />

                        <div>
                          <p className="text-xs text-teal-900 leading-relaxed">
                            {typeof recommendation === 'string'
                              ? recommendation
                              : recommendation.advice ||
                                recommendation.message ||
                                recommendation.text ||
                                'Review this water-quality measurement.'}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-100">
                    <p className="text-xs text-emerald-800">
                      No immediate corrective actions were identified
                      by the configured parameter checks.
                    </p>
                  </div>
                )}
              </div>


              {/* REPORT ACTIONS */}

              <div className="pt-3 border-t border-slate-100 space-y-3">

                <p className="text-[10px] text-slate-400">
                  Analysis time: {formatDate(
                    result.analysis_timestamp || result.created_at
                  )}
                </p>

                <button
                  type="button"
                  onClick={() => setActivePage?.('history')}
                  className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-2"
                >
                  View Analysis History
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={resetForm}
                  className="w-full py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold"
                >
                  Analyze Another Reading
                </button>

              </div>
            </div>
          )}


          {/* IMPORTANT GUIDANCE */}

          <div className="rounded-2xl border border-sky-100 bg-sky-50 p-4 flex items-start gap-3">

            <ShieldAlert className="w-5 h-5 text-sky-700 shrink-0 mt-0.5" />

            <div>
              <h3 className="text-xs font-bold text-sky-900">
                Important Water Quality Guidance
              </h3>

              <p className="text-[11px] text-sky-800 mt-1 leading-relaxed">
                This assessment is a screening aid, not a guarantee
                of pond safety. Reference ranges depend on shrimp
                species, culture stage and farming system. Repeat
                concerning measurements and seek qualified
                aquaculture guidance before major treatment decisions.
              </p>
            </div>

          </div>

        </div>
      </div>
    </div>
  );
}
