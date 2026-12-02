
import React, { useEffect, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Waves,
  Activity,
  Bug,
  Plus,
  RefreshCw,
  MapPin,
  Ruler,
  Fish,
  CalendarDays,
  ArrowRight,
  AlertCircle,
  X,
  Droplets,
  ShieldCheck,
} from 'lucide-react';

import { apiClient } from '../services/apiClient';

const initialPondForm = {
  name: '',
  location: '',
  area_sqm: '',
  species: 'Pacific White Shrimp (L. vannamei)',
  doc: '0',
  population: '',
  density_per_sqm: '',
};

export default function DashboardPage({ setActivePage }) {
  const { t } = useTranslation();

  const [ponds, setPonds] = useState([]);
  const [analysisCounts, setAnalysisCounts] = useState({
    waterQuality: 0,
    disease: 0,
  });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAddPondModal, setShowAddPondModal] = useState(false);
  const [newPondForm, setNewPondForm] = useState(initialPondForm);
  const [savingPond, setSavingPond] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // LOAD PONDS AND DASHBOARD COUNTS

  const loadPonds = useCallback(async () => {
    try {
      setError('');

      const [pondsResult, dashboardResult] = await Promise.allSettled([
        apiClient.get('/api/ponds'),
        apiClient.get('/api/dashboard'),
      ]);

      if (pondsResult.status === 'fulfilled') {
        const result = pondsResult.value.data;

        const pondList = Array.isArray(result)
          ? result
          : result?.ponds || [];

        setPonds(pondList);
      } else {
        throw pondsResult.reason;
      }

      if (dashboardResult.status === 'fulfilled') {
        const dashboard = dashboardResult.value.data || {};
        const metrics = dashboard.metrics || {};

        setAnalysisCounts({
          waterQuality: Number(metrics.total_water_analyses ?? 0),
          disease: Number(metrics.total_disease_detections ?? 0),
        });
      } else {
        console.warn(
          'Unable to load dashboard analysis totals:',
          dashboardResult.reason
        );

        setAnalysisCounts({
          waterQuality: 0,
          disease: 0,
        });
      }
    } catch (err) {
      console.error('Error loading dashboard:', err);

      setError(
        err.response?.data?.detail ||
        t('dashboardPage.loadError')
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [t]);

  useEffect(() => {
    loadPonds();
  }, [loadPonds]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadPonds();
  };

  // ADD NEW POND

  const handleAddPondSubmit = async (e) => {
    e.preventDefault();

    if (savingPond) return;

    const area = Number(newPondForm.area_sqm);
    const doc = Number(newPondForm.doc);
    const population = Number(newPondForm.population);

    const density = newPondForm.density_per_sqm
      ? Number(newPondForm.density_per_sqm)
      : area > 0
        ? population / area
        : 0;

    if (
      !newPondForm.name.trim() ||
      area <= 0 ||
      doc < 0 ||
      population <= 0 ||
      density <= 0
    ) {
      setError(t('pondForm.validationError'));
      return;
    }

    try {
      setSavingPond(true);
      setError('');
      setSuccess('');

      const payload = {
        name: newPondForm.name.trim(),
        location: newPondForm.location.trim() || null,
        area_sqm: area,
        species: newPondForm.species,
        doc,
        population,
        density_per_sqm: density,
      };

      await apiClient.post('/api/ponds', payload);

      setShowAddPondModal(false);
      setNewPondForm(initialPondForm);

      setSuccess(t('pondForm.registerSuccess'));

      await loadPonds();
    } catch (err) {
      console.error('Error adding pond:', err);

      setError(
        err.response?.data?.detail ||
        t('pondForm.registerError')
      );
    } finally {
      setSavingPond(false);
    }
  };

  // LOADING SCREEN

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center">
        <div className="w-12 h-12 border-4 border-ocean-200 border-t-ocean-600 rounded-full animate-spin mb-4" />

        <p className="text-sm font-semibold text-slate-600">
          {t('dashboardPage.loading')}
        </p>
      </div>
    );
  }

  // DASHBOARD UI

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">

      {/* HEADER */}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {t('dashboardPage.title')}
            </h1>

            <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-200">
              BlueNeuron
            </span>
          </div>

          <p className="text-sm text-slate-500 mt-1">
            {t('dashboardPage.subtitle')}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-2 transition disabled:opacity-50"
          >
            <RefreshCw
              className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`}
            />
            {t('dashboardPage.refresh')}
          </button>

          <button
            onClick={() => {
              setError('');
              setShowAddPondModal(true);
            }}
            className="px-4 py-2.5 rounded-xl bg-ocean-600 hover:bg-ocean-700 text-white text-xs font-bold flex items-center gap-2 transition"
          >
            <Plus className="w-4 h-4" />
            {t('dashboardPage.addPond')}
          </button>
        </div>
      </div>

      {/* NOTIFICATIONS */}

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <p className="text-sm">{error}</p>
        </div>
      )}

      {success && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-between gap-3">
          <p className="text-sm font-medium">{success}</p>

          <button onClick={() => setSuccess('')}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* FOUR DASHBOARD CARDS */}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">

        {/* REGISTERED PONDS */}

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500 font-medium">
                {t('dashboardPage.registeredPonds')}
              </p>

              <h2 className="text-3xl font-extrabold text-slate-900 mt-2">
                {ponds.length}
              </h2>

              <p className="text-xs text-slate-400 mt-1">
                {t('dashboardPage.registeredPondsHint')}
              </p>
            </div>

            <div className="w-12 h-12 rounded-xl bg-ocean-50 text-ocean-600 flex items-center justify-center">
              <Waves className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* MONITORING MODULES */}

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500 font-medium">
                {t('dashboardPage.monitoringModules')}
              </p>

              <h2 className="text-3xl font-extrabold text-slate-900 mt-2">
                2
              </h2>

              <p className="text-xs text-slate-400 mt-1">
                {t('dashboardPage.monitoringModulesHint')}
              </p>
            </div>

            <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* WATER QUALITY ANALYSES */}

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500 font-medium">
                {t('dashboardPage.waterAnalyses')}
              </p>

              <h2 className="text-3xl font-extrabold text-slate-900 mt-2">
                {analysisCounts.waterQuality.toLocaleString()}
              </h2>

              <p className="text-xs text-slate-400 mt-1">
                {t('dashboardPage.waterAnalysesHint')}
              </p>
            </div>

            <div className="w-12 h-12 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
              <Droplets className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* DISEASE DETECTIONS */}

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500 font-medium">
                {t('dashboardPage.diseaseDetections')}
              </p>

              <h2 className="text-3xl font-extrabold text-slate-900 mt-2">
                {analysisCounts.disease.toLocaleString()}
              </h2>

              <p className="text-xs text-slate-400 mt-1">
                {t('dashboardPage.diseaseDetectionsHint')}
              </p>
            </div>

            <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <Bug className="w-6 h-6" />
            </div>
          </div>
        </div>

      </div>

      {/* MONITORING MODULES */}

      <section>
        <div className="mb-5">
          <h2 className="text-lg font-extrabold text-slate-900">
            {t('dashboardPage.modulesHeading')}
          </h2>

          <p className="text-sm text-slate-500 mt-1">
            {t('dashboardPage.modulesSubtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

          {/* WATER QUALITY */}

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition">
            <div className="w-12 h-12 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center mb-4">
              <Droplets className="w-6 h-6" />
            </div>

            <h3 className="text-lg font-extrabold text-slate-900">
              {t('dashboardPage.waterModuleTitle')}
            </h3>

            <p className="text-sm text-slate-500 leading-relaxed mt-2">
              {t('dashboardPage.waterModuleDescription')}
            </p>

            <button
              onClick={() => setActivePage('pond-analysis')}
              className="mt-5 w-full py-3 rounded-xl bg-ocean-600 hover:bg-ocean-700 text-white text-sm font-bold flex items-center justify-center gap-2 transition"
            >
              {t('dashboardPage.analyzeWater')}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* DISEASE DETECTION */}

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition">
            <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mb-4">
              <Bug className="w-6 h-6" />
            </div>

            <h3 className="text-lg font-extrabold text-slate-900">
              {t('dashboardPage.diseaseModuleTitle')}
            </h3>

            <p className="text-sm text-slate-500 leading-relaxed mt-2">
              {t('dashboardPage.diseaseModuleDescription')}
            </p>

            <button
              onClick={() => setActivePage('disease-detection')}
              className="mt-5 w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold flex items-center justify-center gap-2 transition"
            >
              {t('dashboardPage.openDiseaseDetection')}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

        </div>
      </section>

      {/* REGISTERED PONDS */}

      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">

        <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              {t('dashboardPage.yourPonds')}
            </h2>

            <p className="text-sm text-slate-500 mt-1">
              {t('dashboardPage.yourPondsSubtitle')}
            </p>
          </div>

          <button
            onClick={() => setActivePage('history')}
            className="text-sm font-bold text-ocean-600 hover:text-ocean-700"
          >
            {t('dashboardPage.viewHistory')} →
          </button>
        </div>

        {ponds.length === 0 ? (
          <div className="p-10 text-center">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-4">
              <Waves className="w-8 h-8" />
            </div>

            <h3 className="text-base font-bold text-slate-800">
              {t('dashboardPage.noPonds')}
            </h3>

            <p className="text-sm text-slate-500 mt-2 max-w-md mx-auto">
              {t('dashboardPage.noPondsDescription')}
            </p>

            <button
              onClick={() => setShowAddPondModal(true)}
              className="mt-5 px-5 py-2.5 rounded-xl bg-ocean-600 hover:bg-ocean-700 text-white text-sm font-bold"
            >
              <Plus className="w-4 h-4 inline mr-1" />
              {t('dashboardPage.registerFirstPond')}
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {ponds.map((pond) => (
              <div
                key={pond.id}
                className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 hover:bg-slate-50/70 transition"
              >
                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 rounded-xl bg-ocean-50 text-ocean-600 flex items-center justify-center shrink-0">
                    <Waves className="w-5 h-5" />
                  </div>

                  <div>
                    <h3 className="font-bold text-slate-900">
                      {pond.name}
                    </h3>

                    <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {pond.location || t('dashboardPage.locationNotProvided')}
                    </p>

                    <div className="flex flex-wrap gap-x-4 gap-y-2 mt-3 text-xs text-slate-500">
                      <span className="flex items-center gap-1">
                        <Ruler className="w-3.5 h-3.5" />
                        {pond.area_sqm ?? '—'} m²
                      </span>

                      <span className="flex items-center gap-1">
                        <Fish className="w-3.5 h-3.5" />
                        {pond.population != null
                          ? Number(pond.population).toLocaleString()
                          : '—'} PL
                      </span>

                      <span className="flex items-center gap-1">
                        <CalendarDays className="w-3.5 h-3.5" />
                        DOC {pond.doc ?? '—'}
                      </span>
                    </div>

                    {pond.species && (
                      <p className="text-xs text-slate-400 mt-2">
                        {t('dashboardPage.species')}: {pond.species}
                      </p>
                    )}
                  </div>
                </div>

                <button
                  onClick={() => setActivePage('pond-analysis')}
                  className="px-4 py-2.5 rounded-xl border border-ocean-200 text-ocean-700 hover:bg-ocean-50 text-xs font-bold flex items-center justify-center gap-2 transition"
                >
                  <Activity className="w-4 h-4" />
                  {t('dashboardPage.analyzePond')}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ADD POND MODAL */}

      {showAddPondModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl relative my-auto">

            <button
              onClick={() => setShowAddPondModal(false)}
              disabled={savingPond}
              className="absolute top-5 right-5 p-2 rounded-full hover:bg-slate-100 text-slate-400"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="text-xl font-extrabold text-slate-900">
              {t('pondForm.title')}
            </h2>

            <p className="text-sm text-slate-500 mt-1 mb-6">
              {t('pondForm.subtitle')}
            </p>

            <form onSubmit={handleAddPondSubmit} className="space-y-4">

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t('pondForm.pondName')} *
                </label>

                <input
                  type="text"
                  required
                  maxLength={100}
                  value={newPondForm.name}
                  onChange={(e) =>
                    setNewPondForm({
                      ...newPondForm,
                      name: e.target.value,
                    })
                  }
                  placeholder={t('pondForm.pondNamePlaceholder')}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-ocean-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t('pondForm.pondLocation')}
                </label>

                <input
                  type="text"
                  value={newPondForm.location}
                  onChange={(e) =>
                    setNewPondForm({
                      ...newPondForm,
                      location: e.target.value,
                    })
                  }
                  placeholder={t('pondForm.pondLocationPlaceholder')}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-ocean-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t('pondForm.species')}
                </label>

                <select
                  value={newPondForm.species}
                  onChange={(e) =>
                    setNewPondForm({
                      ...newPondForm,
                      species: e.target.value,
                    })
                  }
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-ocean-500"
                >
                  <option value="Pacific White Shrimp (L. vannamei)">
                    {t('pondForm.pacificWhiteShrimp')}
                  </option>

                  <option value="Black Tiger Shrimp (P. monodon)">
                    {t('pondForm.blackTigerShrimp')}
                  </option>

                  <option value="Other">{t('pondForm.otherSpecies')}</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {t('pondForm.pondArea')} *
                  </label>

                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    value={newPondForm.area_sqm}
                    onChange={(e) =>
                      setNewPondForm({
                        ...newPondForm,
                        area_sqm: e.target.value,
                      })
                    }
                    placeholder="3000"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-ocean-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {t('pondForm.cultureAge')} *
                  </label>

                  <input
                    type="number"
                    min="0"
                    required
                    value={newPondForm.doc}
                    onChange={(e) =>
                      setNewPondForm({
                        ...newPondForm,
                        doc: e.target.value,
                      })
                    }
                    placeholder="25"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-ocean-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t('pondForm.shrimpPopulation')} *
                </label>

                <input
                  type="number"
                  min="1"
                  required
                  value={newPondForm.population}
                  onChange={(e) =>
                    setNewPondForm({
                      ...newPondForm,
                      population: e.target.value,
                    })
                  }
                  placeholder="120000"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-ocean-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t('pondForm.stockingDensity')}
                </label>

                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={newPondForm.density_per_sqm}
                  onChange={(e) =>
                    setNewPondForm({
                      ...newPondForm,
                      density_per_sqm: e.target.value,
                    })
                  }
                  placeholder={t('pondForm.densityPlaceholder')}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-ocean-500"
                />

                <p className="text-[11px] text-slate-400 mt-1">
                  {t('pondForm.densityHint')}
                </p>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={savingPond}
                className="w-full py-3.5 rounded-xl bg-ocean-600 hover:bg-ocean-700 disabled:opacity-50 text-white text-sm font-bold transition flex items-center justify-center gap-2"
              >
                {savingPond ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    {t('pondForm.saving')}
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" />
                    {t('pondForm.save')}
                  </>
                )}
              </button>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
