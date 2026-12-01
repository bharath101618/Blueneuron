import React from 'react';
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
  AlertTriangle
} from 'lucide-react';

export default function AboutPage({ setActivePage }) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
      
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-ocean-50 text-ocean-700 text-xs font-semibold border border-ocean-200">
          <Waves className="w-3.5 h-3.5" />
          <span>About BlueNeuron AI</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight">
          Pioneering Deep Learning for Shrimp Aquaculture
        </h1>
        <p className="text-base text-slate-600 leading-relaxed">
          BlueNeuron was engineered to empower commercial shrimp farmers with edge-deployable computer vision 
          and time-series intelligence to prevent catastrophic water crashes and improve crop survival.
        </p>
      </div>

      {/* The Aquaculture Challenge */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-soft space-y-3">
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
            01
          </div>
          <h3 className="text-base font-bold text-slate-900">High Mortality Vulnerability</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Shrimp (Litopenaeus vannamei and Penaeus monodon) lack an adaptive immune system. Sudden environmental 
            stress triggers viral replication (WSSV, TSV) and massive mortalities within 48 to 72 hours.
          </p>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-soft space-y-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
            02
          </div>
          <h3 className="text-base font-bold text-slate-900">Algal Bloom Instability</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Phytoplankton crashes deplete dissolved oxygen and release dense organic foam and endotoxins. 
            Early optical detection of pond surface shifts is critical before toxic ammonia spikes occur.
          </p>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-soft space-y-3">
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center font-bold">
            03
          </div>
          <h3 className="text-base font-bold text-slate-900">Feed Over-Application Waste</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Feed accounts for over 50% of shrimp farm operating expenditure. Overfeeding creates black anaerobic 
            bottom sludge and elevates biological oxygen demand (BOD) rapidly.
          </p>
        </div>
      </div>

      {/* AI Architecture Overview */}
      <div className="bg-white rounded-3xl p-8 sm:p-10 border border-slate-200 shadow-soft space-y-8">
        <div className="max-w-2xl space-y-2">
          <div className="text-xs uppercase font-bold tracking-widest text-ocean-600">
            Deep Learning Framework
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            MobileNetV2 Transfer Learning Pipeline
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Our pond vision model employs MobileNetV2 with inverted residual blocks and depthwise separable convolutions. 
            This provides exceptional feature extraction while remaining computationally lean enough to run at the edge 
            on farm tablet devices and low-cost on-site gateways.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <span className="font-bold text-slate-900 block">Input Tensor</span>
            <span className="text-slate-600">224 × 224 × 3 RGB image normalized to [-1, 1].</span>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <span className="font-bold text-slate-900 block">Feature Extractor</span>
            <span className="text-slate-600">MobileNetV2 base (1.4M bottleneck parameters).</span>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <span className="font-bold text-slate-900 block">Aquaculture Top</span>
            <span className="text-slate-600">GlobalAvgPool + Dense(128) + Dropout(0.25) + Softmax(4).</span>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <span className="font-bold text-slate-900 block">Class Output</span>
            <span className="text-slate-600">Normal, Discoloration, Surface Foam, Turbidity.</span>
          </div>
        </div>

        {/* Scientific disclaimer callout */}
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 flex items-start gap-3 text-xs leading-relaxed">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold block uppercase tracking-wider text-[11px] text-amber-900 mb-0.5">
              Scientific Principles & Limitations
            </span>
            Photographs evaluate surface visual cues (phytoplankton hue, foam lather, suspended clay turbidity). 
            They do not measure dissolved chemical species (pH, Dissolved Oxygen, Ammonia, Nitrite, Salinity). 
            BlueNeuron explicitly distinguishes visual computer vision results from laboratory test kits and sensor probes.
          </div>
        </div>
      </div>

      {/* Call to action */}
      <div className="text-center py-6">
        <button
          onClick={() => setActivePage('pond-analysis')}
          className="px-8 py-3.5 rounded-xl bg-ocean-600 hover:bg-ocean-700 text-white font-bold text-sm shadow-md transition"
        >
          Try the AI Pond Image Analysis Feature
        </button>
      </div>

    </div>
  );
}
