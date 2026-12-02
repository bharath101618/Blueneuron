import React from 'react';

export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = 'ocean',
}) {
  const toneStyles = {
    ocean: 'bg-ocean-50 text-ocean-600 border-ocean-100',
    aqua: 'bg-aqua-50 text-aqua-600 border-aqua-100',
    amber: 'bg-amber-50 text-amber-600 border-amber-100',
    rose: 'bg-rose-50 text-rose-600 border-rose-100',
    slate: 'bg-slate-100 text-slate-600 border-slate-200',
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-5 flex items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-600 break-words">{title}</p>
        <p className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          {value}
        </p>
        {subtitle && (
          <p className="mt-1.5 text-xs text-slate-500 break-words">{subtitle}</p>
        )}
      </div>
      {Icon && (
        <div
          className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${
            toneStyles[tone] || toneStyles.ocean
          }`}
        >
          <Icon className="w-5 h-5" />
        </div>
      )}
    </div>
  );
}
