
import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  Waves,
  Cpu,
  Layers,
  ShieldCheck,
  Database,
  Microscope,
  Award,
  BookOpen,
  LineChart,
  CheckCircle,
  AlertTriangle,
  Droplets,
  Fish
} from 'lucide-react';

export default function AboutPage({ setActivePage }) {
  const { t } = useTranslation();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">

      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-ocean-50 text-ocean-700 text-xs font-semibold border border-ocean-200">
          <Waves className="w-3.5 h-3.5" />
          <span>{t('aboutPage.badge')}</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight">
          {t('aboutPage.title')}
        </h1>

        <p className="text-base text-slate-600 leading-relaxed">
          {t('aboutPage.description')}
        </p>
      </div>

      {/* Project Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-soft space-y-3">
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
            <Droplets className="w-5 h-5" />
          </div>

          <h3 className="text-base font-bold text-slate-900">
            {t('aboutPage.waterTitle')}
          </h3>

          <p className="text-xs text-slate-600 leading-relaxed">
            {t('aboutPage.waterDescription')}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-soft space-y-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Fish className="w-5 h-5" />
          </div>

          <h3 className="text-base font-bold text-slate-900">
            {t('aboutPage.diseaseTitle')}
          </h3>

          <p className="text-xs text-slate-600 leading-relaxed">
            {t('aboutPage.diseaseDescription')}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-soft space-y-3">
          <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center">
            <LineChart className="w-5 h-5" />
          </div>

          <h3 className="text-base font-bold text-slate-900">
            {t('aboutPage.historyTitle')}
          </h3>

          <p className="text-xs text-slate-600 leading-relaxed">
            {t('aboutPage.historyDescription')}
          </p>
        </div>

      </div>

      {/* Technology Overview */}
      <div className="bg-white rounded-3xl p-8 sm:p-10 border border-slate-200 shadow-soft space-y-8">

        <div className="max-w-2xl space-y-2">
          <div className="text-xs uppercase font-bold tracking-widest text-ocean-600">
            {t('aboutPage.technologyEyebrow')}
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {t('aboutPage.technologyTitle')}
          </h2>

          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {t('aboutPage.technologyDescription')}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <Cpu className="w-5 h-5 text-ocean-600" />
            <span className="font-bold text-slate-900 block">
              {t('aboutPage.frontend')}
            </span>
            <span className="text-slate-600">
              React.js, Tailwind CSS and JavaScript.
            </span>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <Layers className="w-5 h-5 text-ocean-600" />
            <span className="font-bold text-slate-900 block">
              {t('aboutPage.backend')}
            </span>
            <span className="text-slate-600">
              Python and FastAPI.
            </span>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <Database className="w-5 h-5 text-ocean-600" />
            <span className="font-bold text-slate-900 block">
              {t('aboutPage.database')}
            </span>
            <span className="text-slate-600">
              SQLite / PostgreSQL.
            </span>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <Microscope className="w-5 h-5 text-ocean-600" />
            <span className="font-bold text-slate-900 block">
              {t('aboutPage.ai')}
            </span>
            <span className="text-slate-600">
              TensorFlow and image classification.
            </span>
          </div>

        </div>

        {/* Project Modules */}
        <div className="border-t border-slate-200 pt-6 space-y-4">
          <h3 className="text-lg font-bold text-slate-900">
            {t('aboutPage.modulesTitle')}
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

            <div className="flex items-start gap-3 p-4 rounded-xl bg-sky-50">
              <Droplets className="w-5 h-5 text-sky-600 shrink-0" />

              <div>
                <h4 className="font-bold text-slate-900 text-sm">
                  {t('aboutPage.waterModule')}
                </h4>

                <p className="text-xs text-slate-600 mt-1">
                  {t('aboutPage.waterModuleDescription')}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-4 rounded-xl bg-emerald-50">
              <Fish className="w-5 h-5 text-emerald-600 shrink-0" />

              <div>
                <h4 className="font-bold text-slate-900 text-sm">
                  {t('aboutPage.diseaseModule')}
                </h4>

                <p className="text-xs text-slate-600 mt-1">
                  {t('aboutPage.diseaseModuleDescription')}
                </p>
              </div>
            </div>

          </div>
        </div>

        {/* Scientific Disclaimer */}
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 flex items-start gap-3 text-xs leading-relaxed">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />

          <div>
            <span className="font-bold block uppercase tracking-wider text-[11px] text-amber-900 mb-1">
              {t('aboutPage.disclaimerTitle')}
            </span>

            {t('aboutPage.disclaimer')}
          </div>
        </div>

      </div>

      {/* Project Values */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

        <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-2">
          <ShieldCheck className="w-6 h-6 text-emerald-600" />
          <h3 className="font-bold text-slate-900">
            {t('aboutPage.reliableTitle')}
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            {t('aboutPage.reliableDescription')}
          </p>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-2">
          <BookOpen className="w-6 h-6 text-ocean-600" />
          <h3 className="font-bold text-slate-900">
            {t('aboutPage.accessTitle')}
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            {t('aboutPage.accessDescription')}
          </p>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-2">
          <Award className="w-6 h-6 text-violet-600" />
          <h3 className="font-bold text-slate-900">
            {t('aboutPage.innovationTitle')}
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            {t('aboutPage.innovationDescription')}
          </p>
        </div>

      </div>

      {/* Call to Action */}
      <div className="text-center py-6 space-y-4">
        <div className="flex justify-center">
          <CheckCircle className="w-8 h-8 text-emerald-600" />
        </div>

        <h2 className="text-2xl font-bold text-slate-900">
          {t('aboutPage.ctaTitle')}
        </h2>

        <p className="text-sm text-slate-600">
          {t('aboutPage.ctaDescription')}
        </p>

        <button
          onClick={() => setActivePage?.('pond-analysis')}
          className="px-8 py-3.5 rounded-xl bg-ocean-600 hover:bg-ocean-700 text-white font-bold text-sm shadow-md transition"
        >
          {t('aboutPage.ctaButton')}
        </button>
      </div>

    </div>
  );
}
