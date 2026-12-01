
import React from 'react';

import {
  Bug,
  ArrowRight,
  CheckCircle,
  Sparkles,
  Droplets,
  LayoutDashboard,
} from 'lucide-react';

export default function HomePage({ setActivePage }) {
  return (
    <div className="w-full overflow-hidden bg-slate-50">

      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-br from-white via-slate-50 to-teal-50/60 py-12 lg:py-16">

        <div className="pointer-events-none absolute -right-20 top-0 h-80 w-80 rounded-full bg-ocean-200/20 blur-3xl" />

        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">

          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-6">

            {/* LEFT SIDE - CONTENT */}
            <div className="space-y-6 text-center lg:col-span-7 lg:text-left">

              <div className="inline-flex items-center gap-2 rounded-full border border-ocean-200 bg-ocean-50 px-4 py-2 text-xs font-semibold text-ocean-800">
                <Sparkles size={15} className="text-ocean-600" />
                BlueNeuron • Precision Aquaculture AI
              </div>

              <h1 className="text-4xl font-extrabold leading-[1.12] tracking-tight text-slate-900 sm:text-5xl lg:text-6xl xl:text-7xl">
                Smart Aquaculture.
                <br />
                <span className="bg-gradient-to-r from-ocean-600 via-sky-500 to-teal-500 bg-clip-text text-transparent">
                  Healthier Shrimp.
                </span>
                <br />
                Better Harvests.
              </h1>

              <p className="mx-auto max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg lg:mx-0">
                Empowering shrimp farmers with intelligent water-quality
                monitoring and AI-assisted disease screening to support
                healthier ponds and smarter farming decisions.
              </p>

              {/* BUTTONS */}
              <div className="flex flex-col justify-center gap-3 pt-2 sm:flex-row lg:justify-start">

                <button
                  onClick={() => setActivePage('pond-analysis')}
                  className="group flex items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-ocean-600 to-ocean-700 px-6 py-4 text-base font-semibold text-white shadow-lg shadow-ocean-600/20 transition hover:-translate-y-0.5 hover:from-ocean-700 hover:to-ocean-800"
                >
                  <Droplets size={20} />
                  Water Quality Analysis
                  <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
                </button>

                <button
                  onClick={() => setActivePage('dashboard')}
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-4 text-base font-semibold text-slate-800 transition hover:border-ocean-400 hover:bg-ocean-50"
                >
                  <LayoutDashboard size={19} />
                  Explore Dashboard
                </button>

              </div>

              {/* TRUST INDICATORS */}
              <div className="grid max-w-2xl grid-cols-1 gap-4 border-t border-slate-200/80 pt-5 text-left sm:grid-cols-3">

                {[
                  '5 Water Parameters',
                  'AI Disease Screening',
                  'Farmer Dashboard',
                ].map((item) => (
                  <div key={item} className="flex items-center gap-2">
                    <CheckCircle size={18} className="shrink-0 text-teal-600" />
                    <span className="text-sm font-medium text-slate-600">
                      {item}
                    </span>
                  </div>
                ))}

              </div>
            </div>

            {/* RIGHT SIDE - SHRIMP IMAGE */}
            <div className="flex items-center justify-center lg:col-span-5">

              <div className="relative w-full max-w-[540px]">

                <div className="absolute inset-10 rounded-full bg-teal-200/30 blur-3xl" />

                <img
                  src="/shrimp-pond-hero.png"
                  alt="Shrimp aquaculture pond with shrimp and water quality monitoring"
                  className="relative z-10 h-auto w-full object-contain"
                />

              </div>

            </div>

          </div>
        </div>
      </section>

      {/* CORE FEATURES */}
      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:px-12 lg:py-16">

        <div className="mb-9 max-w-3xl space-y-3">

          <p className="text-xs font-extrabold uppercase tracking-widest text-ocean-600">
            BlueNeuron Platform
          </p>

          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Two Essential Tools for Shrimp Farmers
          </h2>

          <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
            Monitor pond water conditions and screen shrimp images for
            possible disease indicators through one integrated platform.
          </p>

        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">

          {/* WATER QUALITY */}
          <button
            onClick={() => setActivePage('pond-analysis')}
            className="group flex h-full flex-col justify-between rounded-2xl border-2 border-ocean-100 bg-white p-6 text-left shadow-sm transition hover:-translate-y-1 hover:border-ocean-400 hover:shadow-xl sm:p-8"
          >
            <div>

              <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-ocean-600 text-white shadow-lg">
                <Droplets size={27} />
              </div>

              <div className="mb-3 flex flex-wrap items-center gap-2">
                <h3 className="text-xl font-bold text-slate-900">
                  Pond Water Quality Analysis
                </h3>

                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold uppercase text-emerald-700">
                  Core Feature
                </span>
              </div>

              <p className="mb-5 text-sm leading-relaxed text-slate-600">
                Assess pond water quality using five manually entered
                measurements and receive a clear condition assessment
                with recommendations.
              </p>

              <ul className="space-y-3 border-t border-slate-100 pt-4 text-sm text-slate-600">
                {[
                  'Dissolved Oxygen and pH monitoring',
                  'Temperature and salinity assessment',
                  'Ammonia (TAN) risk assessment',
                  'Good, Needs Attention and Critical status',
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <CheckCircle size={16} className="shrink-0 text-teal-600" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-7 flex items-center justify-between border-t border-slate-100 pt-5 text-sm font-bold text-ocean-700">
              <span>Start Water Analysis</span>
              <ArrowRight size={19} />
            </div>
          </button>

          {/* DISEASE DETECTION */}
          <button
            onClick={() => setActivePage('disease-detection')}
            className="group flex h-full flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:-translate-y-1 hover:border-teal-400 hover:shadow-xl sm:p-8"
          >
            <div>

              <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-600 text-white shadow-lg">
                <Bug size={27} />
              </div>

              <div className="mb-3 flex flex-wrap items-center gap-2">
                <h3 className="text-xl font-bold text-slate-900">
                  Shrimp Disease Detection
                </h3>

                <span className="rounded-full bg-teal-50 px-2.5 py-1 text-[10px] font-bold uppercase text-teal-700">
                  Deep Learning
                </span>
              </div>

              <p className="mb-5 text-sm leading-relaxed text-slate-600">
                Upload a shrimp image to screen for possible disease
                indicators using a trained image-classification model.
              </p>

              <ul className="space-y-3 border-t border-slate-100 pt-4 text-sm text-slate-600">
                {[
                  'Shrimp image upload and processing',
                  'Four trained classification categories',
                  'Model prediction and class scores',
                  'Screening guidance and recommendations',
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <CheckCircle size={16} className="shrink-0 text-teal-600" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-7 flex items-center justify-between border-t border-slate-100 pt-5 text-sm font-bold text-teal-700">
              <span>Open Disease Detection</span>
              <ArrowRight size={19} />
            </div>
          </button>

        </div>
      </section>

    </div>
  );
}
