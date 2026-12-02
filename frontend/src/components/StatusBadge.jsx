import React from 'react';

const STATUS_MAP = {
  healthy: 'bg-aqua-50 text-aqua-700 border-aqua-200',
  warning: 'bg-amber-50 text-amber-700 border-amber-200',
  critical: 'bg-rose-50 text-rose-700 border-rose-200',
  pending: 'bg-slate-100 text-slate-700 border-slate-200',
  info: 'bg-ocean-50 text-ocean-700 border-ocean-200',
};

export default function StatusBadge({ status = 'pending', label }) {
  const normalized = String(status).toLowerCase();
  const style = STATUS_MAP[normalized] || STATUS_MAP.pending;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${style}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          normalized === 'healthy'
            ? 'bg-aqua-500'
            : normalized === 'warning'
            ? 'bg-amber-500'
            : normalized === 'critical'
            ? 'bg-rose-500'
            : normalized === 'info'
            ? 'bg-ocean-500'
            : 'bg-slate-400'
        }`}
      />
      {label}
    </span>
  );
}
