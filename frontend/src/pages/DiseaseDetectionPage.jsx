
import React, { useEffect, useRef, useState } from 'react';

import { useTranslation } from 'react-i18next';

import {
  Bug,
  Upload,
  Image as ImageIcon,
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  RefreshCw,
  Trash2,
  Microscope,
  Info,
  Activity
} from 'lucide-react';

import { apiClient } from '../services/apiClient';

export default function DiseaseDetectionPage() {
  const { t } = useTranslation();

  const fileInputRef = useRef(null);

  const [ponds, setPonds] = useState([]);
  const [selectedPond, setSelectedPond] = useState('');

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  const [loadingPonds, setLoadingPonds] = useState(true);
  const [loading, setLoading] = useState(false);

  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  // ==========================================
  // TRANSLATE DISEASE CLASS NAMES
  // ==========================================

  const getDiseaseLabel = (className) => {
    const labels = {
      Healthy: t('diseasePage.classes.healthy'),
      Black_Gill: t('diseasePage.classes.blackGill'),
      WSSV: t('diseasePage.classes.wssv'),
      Black_Gill_WSSV: t('diseasePage.classes.blackGillWssv')
    };

    return labels[className] || className;
  };

  // ==========================================
  // LOAD FARMER'S PONDS
  // ==========================================

  useEffect(() => {
    let active = true;

    const loadPonds = async () => {
      setLoadingPonds(true);
      setError('');

      try {
        const response = await apiClient.get('/api/ponds');

        const data = response.data;

        const pondList = Array.isArray(data)
          ? data
          : data?.ponds || [];

        if (!active) return;

        setPonds(pondList);

        if (pondList.length > 0) {
          setSelectedPond(String(pondList[0].id));
        }
      } catch (err) {
        console.error('Failed to load ponds:', err);

        if (active) {
          setError(t('diseasePage.errors.loadPonds'));
        }
      } finally {
        if (active) {
          setLoadingPonds(false);
        }
      }
    };

    loadPonds();

    return () => {
      active = false;
    };
  }, []);

  // ==========================================
  // CLEAN UP IMAGE PREVIEW URL
  // ==========================================

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  // ==========================================
  // SELECT IMAGE
  // ==========================================

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setError('');
    setResult(null);

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp'
    ];

    if (!allowedTypes.includes(file.type)) {
      setError(t('diseasePage.errors.invalidFormat'));

      event.target.value = '';

      return;
    }

    const MAX_SIZE = 10 * 1024 * 1024;

    if (file.size > MAX_SIZE) {
      setError(t('diseasePage.errors.fileTooLarge'));

      event.target.value = '';

      return;
    }

    setSelectedFile(file);

    setPreviewUrl(URL.createObjectURL(file));
  };

  // ==========================================
  // REMOVE SELECTED IMAGE
  // ==========================================

  const handleRemoveImage = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setResult(null);
    setError('');

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // ==========================================
  // DISEASE DETECTION API
  // ==========================================

  const handleAnalyze = async () => {
    if (!selectedPond) {
      setError(t('diseasePage.errors.selectPond'));
      return;
    }

    if (!selectedFile) {
      setError(t('diseasePage.errors.uploadImage'));
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const formData = new FormData();

      formData.append('file', selectedFile);
      formData.append('pond_id', selectedPond);

      const response = await apiClient.post(
        '/api/detect-disease',
        formData
      );

      setResult(response.data);

    } catch (err) {
      console.error('Disease detection error:', err);

      const status = err.response?.status;
      const detail = err.response?.data?.detail;

      if (status === 503) {
        setError(
          typeof detail === 'string'
            ? detail
            : t('diseasePage.errors.modelUnavailable')
        );

      } else if (status === 400 || status === 422) {
        setError(
          typeof detail === 'string'
            ? detail
            : t('diseasePage.errors.invalidRequest')
        );

      } else if (status === 401) {
        setError(t('diseasePage.errors.sessionExpired'));

      } else {
        setError(
          typeof detail === 'string'
            ? detail
            : t('diseasePage.errors.processingFailed')
        );
      }

    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // RESET PAGE
  // ==========================================

  const handleReset = () => {
    handleRemoveImage();

    setResult(null);
    setError('');
  };

  // ==========================================
  // FORMAT CLASS SCORES
  // ==========================================

  const classScores = result?.class_scores
    ? Object.entries(result.class_scores).sort(
        (a, b) => Number(b[1]) - Number(a[1])
      )
    : [];

  // ==========================================
  // UI
  // ==========================================

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">

      {/* PAGE HEADER */}

      <div className="pb-5 border-b border-slate-200">

        <div className="flex items-center gap-3">

          <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center">
            <Bug className="w-6 h-6" />
          </div>

          <div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {t('diseasePage.title')}
            </h1>

            <p className="text-sm text-slate-500 mt-1">
              {t('diseasePage.subtitle')}
            </p>

          </div>

        </div>

      </div>

      {/* MODEL STATUS */}

      <div className="bg-purple-50 border border-purple-200 rounded-2xl p-5 flex items-start gap-3">

        <Info className="w-5 h-5 text-purple-700 shrink-0 mt-0.5" />

        <div>

          <h3 className="text-sm font-bold text-purple-900">
            {t('diseasePage.modelStatusTitle')}
          </h3>

          <p className="text-xs text-purple-800 mt-1 leading-relaxed">
            {t('diseasePage.modelStatusDescription')}
          </p>

        </div>

      </div>

      {/* MAIN CONTENT */}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-7 items-start">

        {/* LEFT PANEL - IMAGE UPLOAD */}

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">

          <div className="flex items-center gap-2">

            <Microscope className="w-5 h-5 text-purple-700" />

            <h2 className="text-base font-bold text-slate-900">
              {t('diseasePage.uploadPanelTitle')}
            </h2>

          </div>

          {/* POND SELECT */}

          <div>

            <label className="block text-xs font-bold text-slate-700 mb-2">
              {t('diseasePage.selectPond')}
            </label>

            {loadingPonds ? (

              <div className="w-full rounded-xl border border-slate-200 p-3 text-sm text-slate-500">
                {t('diseasePage.loadingPonds')}
              </div>

            ) : ponds.length > 0 ? (

              <select
                value={selectedPond}
                onChange={(event) => setSelectedPond(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
              >

                {ponds.map((pond) => (

                  <option key={pond.id} value={String(pond.id)}>
                    {pond.name}
                  </option>

                ))}

              </select>

            ) : (

              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                {t('diseasePage.noPonds')}
              </div>

            )}

          </div>

          {/* IMAGE INPUT */}

          <div>

            <label className="block text-xs font-bold text-slate-700 mb-2">
              {t('diseasePage.uploadLabel')}
            </label>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />

            {previewUrl ? (

              <div className="space-y-3">

                <div className="relative rounded-2xl overflow-hidden bg-slate-950 border border-slate-200">

                  <img
                    src={previewUrl}
                    alt={t('diseasePage.selectedImageAlt')}
                    className="w-full max-h-80 object-contain"
                  />

                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">

                  <div>

                    <p className="text-xs font-semibold text-slate-800 break-all">
                      {selectedFile?.name}
                    </p>

                    <p className="text-[11px] text-slate-400 mt-1">
                      {selectedFile
                        ? `${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB`
                        : ''}
                    </p>

                  </div>

                  <div className="flex gap-2">

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-2 rounded-lg bg-purple-50 text-purple-700 text-xs font-semibold hover:bg-purple-100"
                    >
                      {t('diseasePage.changeImage')}
                    </button>

                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100"
                      title={t('diseasePage.removeImage')}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>

                  </div>

                </div>

              </div>

            ) : (

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full border-2 border-dashed border-slate-300 hover:border-purple-400 hover:bg-purple-50/40 rounded-2xl p-10 text-center transition"
              >

                <div className="w-14 h-14 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center mx-auto">

                  <Upload className="w-7 h-7" />

                </div>

                <p className="text-sm font-bold text-slate-800 mt-4">
                  {t('diseasePage.uploadPrompt')}
                </p>

                <p className="text-xs text-slate-400 mt-2">
                  {t('diseasePage.supportedFormats')}
                </p>

              </button>

            )}

          </div>

          {/* ERROR MESSAGE */}

          {error && (

            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2">

              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />

              <p className="text-xs text-rose-700 leading-relaxed">
                {error}
              </p>

            </div>

          )}

          {/* ACTION BUTTONS */}

          <div className="flex flex-col sm:flex-row gap-3">

            <button
              type="button"
              onClick={handleAnalyze}
              disabled={
                loading ||
                loadingPonds ||
                ponds.length === 0 ||
                !selectedPond ||
                !selectedFile
              }
              className="flex-1 py-3 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold text-sm flex items-center justify-center gap-2 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed"
            >

              {loading ? (

                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  {t('diseasePage.processing')}
                </>

              ) : (

                <>
                  <Bug className="w-4 h-4" />
                  {t('diseasePage.analyzeButton')}
                </>

              )}

            </button>

            <button
              type="button"
              onClick={handleReset}
              disabled={loading}
              className="px-5 py-3 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-sm font-semibold disabled:opacity-50"
            >
              {t('diseasePage.reset')}
            </button>

          </div>

        </div>

        {/* RIGHT PANEL - DETECTION RESULT */}

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">

          <div className="flex items-center gap-2">

            <Activity className="w-5 h-5 text-purple-700" />

            <h2 className="text-base font-bold text-slate-900">
              {t('diseasePage.resultTitle')}
            </h2>

          </div>

          {result ? (

            <div className="space-y-5">

              {/* PREDICTED CONDITION */}

              <div className="p-4 rounded-xl bg-purple-50 border border-purple-200">

                <div className="flex items-center gap-2">

                  <CheckCircle2 className="w-5 h-5 text-purple-700" />

                  <h3 className="text-sm font-bold text-purple-900">
                    {t('diseasePage.screeningCompleted')}
                  </h3>

                </div>

                <p className="text-lg font-extrabold text-purple-900 mt-2">
                  {getDiseaseLabel(result.predicted_condition) ||
                    t('diseasePage.resultReceived')}
                </p>

                <p className="text-xs text-purple-700 mt-1">
                  {t('diseasePage.pondLabel')}: {result.pond_name || t('diseasePage.selectedPond')}
                </p>

              </div>

              {/* HIGHEST MODEL SCORE */}

              {result.confidence !== null &&
                result.confidence !== undefined && (

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">

                    <p className="text-xs text-slate-500">
                      {t('diseasePage.highestScore')}
                    </p>

                    <p className="text-3xl font-extrabold text-slate-900 mt-1">
                      {Number(result.confidence).toFixed(2)}%
                    </p>

                    <div className="w-full h-2 bg-slate-200 rounded-full mt-3 overflow-hidden">

                      <div
                        className="h-full bg-purple-600 rounded-full"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.max(0, Number(result.confidence))
                          )}%`
                        }}
                      />

                    </div>

                  </div>

                )}

              {/* ALL FOUR DISEASE CLASS SCORES */}

              {classScores.length > 0 && (

                <div className="space-y-3">

                  <h3 className="text-sm font-bold text-slate-800">
                    {t('diseasePage.classScores')}
                  </h3>

                  <div className="p-4 rounded-xl border border-slate-200 space-y-4">

                    {classScores.map(([className, score]) => {

                      const numericScore = Math.min(
                        100,
                        Math.max(0, Number(score) || 0)
                      );

                      const isHighest =
                        className === result.predicted_condition;

                      return (

                        <div key={className}>

                          <div className="flex justify-between items-center gap-3 mb-2">

                            <span className="text-xs font-semibold text-slate-700">

                              {getDiseaseLabel(className)}

                              {isHighest && (

                                <span className="ml-2 text-purple-700">
                                  ({t('diseasePage.highest')})
                                </span>

                              )}

                            </span>

                            <span className="text-xs font-bold text-slate-900 whitespace-nowrap">
                              {numericScore.toFixed(2)}%
                            </span>

                          </div>

                          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">

                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                isHighest
                                  ? 'bg-purple-600'
                                  : 'bg-slate-400'
                              }`}
                              style={{
                                width: `${numericScore}%`
                              }}
                            />

                          </div>

                        </div>

                      );

                    })}

                  </div>

                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    {t('diseasePage.scoreDisclaimer')}
                  </p>

                </div>

              )}

              {/* GUIDANCE */}

              {result.guidance && (

                <div className="space-y-2">

                  <h3 className="text-sm font-bold text-slate-800">
                    {t('diseasePage.guidanceTitle')}
                  </h3>

                  <div className="p-4 rounded-xl bg-slate-50 text-xs text-slate-700 leading-relaxed">

                    {Array.isArray(result.guidance) ? (

                      <ul className="space-y-2 list-disc pl-4">

                        {result.guidance.map((item, index) => (

                          <li key={index}>
                            {item}
                          </li>

                        ))}

                      </ul>

                    ) : (

                      result.guidance

                    )}

                  </div>

                </div>

              )}

              {/* DISCLAIMER */}

              {result.disclaimer && (

                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">

                  <div className="flex items-start gap-2">

                    <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />

                    <p className="text-xs text-amber-800 leading-relaxed">
                      {result.disclaimer}
                    </p>

                  </div>

                </div>

              )}

            </div>

          ) : (

            <div className="min-h-[360px] flex flex-col items-center justify-center text-center px-5">

              <div className="w-16 h-16 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center">

                <ImageIcon className="w-8 h-8" />

              </div>

              <h3 className="text-base font-bold text-slate-800 mt-5">
                {t('diseasePage.waitingTitle')}
              </h3>

              <p className="text-xs text-slate-500 max-w-sm mt-2 leading-relaxed">
                {t('diseasePage.waitingDescription')}
              </p>

              <div className="mt-5 flex items-center gap-2 text-xs text-green-700 bg-green-50 border border-green-200 rounded-xl px-4 py-2.5">

                <CheckCircle2 className="w-4 h-4" />

                {t('diseasePage.modelConnected')}

              </div>

            </div>

          )}

        </div>

      </div>

      {/* BOTTOM DISCLAIMER */}

      <div className="rounded-2xl bg-slate-50 border border-slate-200 p-5">

        <div className="flex items-start gap-3">

          <Info className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />

          <div>

            <h3 className="text-sm font-bold text-slate-800">
              {t('diseasePage.importantDisclaimerTitle')}
            </h3>

            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              {t('diseasePage.importantDisclaimer')}
            </p>

          </div>

        </div>

      </div>

    </div>
  );
}
