import React from 'react';
import { Link } from 'react-router-dom';

/**
 * Original BlueNeuron brand emblem combining:
 * - Water droplet / wave contour (Aquaculture)
 * - Stylized shrimp curve inside the droplet
 * - AI neural network nodes & synaptic connections
 */
export function BlueNeuronMark({ className = 'w-9 h-9' }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="bnBg" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0284c7" />
          <stop offset="100%" stopColor="#0d9488" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="12" fill="url(#bnBg)" />

      {/* Water waves at base */}
      <path
        d="M9 32.5C12.5 29.5 16 29.5 19.5 32.5C23 35.5 26.5 35.5 30 32.5C33.5 29.5 36.5 29.5 39 32"
        stroke="#e0f2fe"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M12 37.5C15 35.2 18 35.2 21 37.5C24 39.8 27 39.8 30 37.5C32.5 35.6 34.5 35.6 36.5 37"
        stroke="#99f6e4"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.9"
      />

      {/* Stylized shrimp body arc */}
      <path
        d="M16 26C16.5 19.5 21.5 15 28 15.5C30.5 15.7 32.5 16.8 33.5 18.2C31.5 18 29.5 18.8 28.5 20.5C27.2 22.8 28 25.5 26 27.2C23.8 29 19.5 29 16 26Z"
        fill="#ffffff"
        fillOpacity="0.95"
      />
      {/* Shrimp antennae */}
      <path
        d="M32.5 16.8C35.2 14.5 37.5 14 39.5 14.5"
        stroke="#ffffff"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* AI Neural network nodes & links */}
      <path
        d="M13 15L19.5 11.5L26.5 13"
        stroke="#5eead4"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="13" cy="15" r="2.2" fill="#5eead4" />
      <circle cx="19.5" cy="11.5" r="2.5" fill="#ffffff" />
      <circle cx="26.5" cy="13" r="2.1" fill="#5eead4" />
    </svg>
  );
}

export default function BlueNeuronLogo({
  to = '/',
  showTagline = false,
  dark = false,
  size = 'md',
}) {
  const sizes = {
    sm: { mark: 'w-8 h-8', title: 'text-lg' },
    md: { mark: 'w-9 h-9', title: 'text-xl' },
    lg: { mark: 'w-11 h-11', title: 'text-2xl' },
  };
  const cfg = sizes[size] || sizes.md;

  const content = (
    <div className="inline-flex items-center gap-2.5 select-none">
      <BlueNeuronMark className={`${cfg.mark} shrink-0`} />
      <div className="min-w-0">
        <div className={`font-bold tracking-tight leading-tight ${cfg.title}`}>
          <span className={dark ? 'text-white' : 'text-slate-900'}>Blue</span>
          <span className={dark ? 'text-teal-300' : 'text-ocean-600'}>Neuron</span>
        </div>
        {showTagline && (
          <p
            className={`text-xs truncate ${
              dark ? 'text-ocean-100/90' : 'text-slate-500'
            }`}
          >
            Smart Aquaculture. Healthier Shrimp.
          </p>
        )}
      </div>
    </div>
  );

  if (!to) return content;

  return (
    <Link to={to} className="inline-flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-ocean-500 rounded-lg">
      {content}
    </Link>
  );
}
