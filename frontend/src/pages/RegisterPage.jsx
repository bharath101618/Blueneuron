
import React, { useState } from 'react';
import {
  Waves,
  Mail,
  Lock,
  User,
  MapPin,
  Building2,
  ArrowRight,
  AlertCircle,
  Hash,
} from 'lucide-react';

import { useAuth } from '../contexts/AuthContext';

export default function RegisterPage({ setActivePage, setUser }) {
  const { register } = useAuth();

  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    password: '',
    farm_name: '',
    farm_location: '',
    pond_count: '1',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (
      !formData.full_name.trim() ||
      !formData.email.trim() ||
      !formData.password ||
      !formData.farm_name.trim() ||
      !formData.farm_location.trim()
    ) {
      setError('Please fill in all required fields.');
      return;
    }

    if (formData.full_name.trim().length < 2) {
      setError('Full name must contain at least 2 characters.');
      return;
    }

    if (formData.password.length < 8) {
      setError('Password must contain at least 8 characters.');
      return;
    }

    const pondCount = Number(formData.pond_count);

    if (!Number.isInteger(pondCount) || pondCount < 1 || pondCount > 100) {
      setError('Pond count must be between 1 and 100.');
      return;
    }

    setLoading(true);

    try {
      const result = await register({
        full_name: formData.full_name.trim(),
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
        farm_name: formData.farm_name.trim(),
        farm_location: formData.farm_location.trim(),
        pond_count: pondCount,
      });

      if (!result?.ok) {
        const detail = result?.error?.detail;

        setError(
          typeof detail === 'string'
            ? detail
            : 'Registration failed. Please check your details and try again.'
        );
        return;
      }

      const registeredUser = result.data?.user;

      if (registeredUser) {
        setUser?.(registeredUser);
        setActivePage('dashboard');
      } else {
        setActivePage('login');
      }
    } catch (err) {
      setError(
        err?.message ||
        'Unable to create your account. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-12">
      <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-xl space-y-6">

        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-ocean-600 to-teal-400 flex items-center justify-center text-white mx-auto shadow-md">
            <Waves className="w-6 h-6" />
          </div>

          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Register Farmer Account
          </h2>

          <p className="text-xs text-slate-500">
            Create your BlueNeuron account to monitor pond water quality
            and detect shrimp diseases.
          </p>
        </div>

        {/* Error */}
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Registration Form */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs font-medium">

          {/* Full name */}
          <div>
            <label className="block text-slate-700 font-semibold mb-1">
              Farmer Full Name *
            </label>

            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />

              <input
                type="text"
                name="full_name"
                required
                minLength={2}
                maxLength={100}
                value={formData.full_name}
                onChange={handleChange}
                placeholder="Enter your full name"
                autoComplete="name"
                className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-ocean-500 text-xs"
              />
            </div>
          </div>

          {/* Email */}
          <div>
            <label className="block text-slate-700 font-semibold mb-1">
              Email Address *
            </label>

            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />

              <input
                type="email"
                name="email"
                required
                maxLength={254}
                value={formData.email}
                onChange={handleChange}
                placeholder="farmer@example.com"
                autoComplete="email"
                className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-ocean-500 text-xs"
              />
            </div>
          </div>

          {/* Farm name */}
          <div>
            <label className="block text-slate-700 font-semibold mb-1">
              Farm Name *
            </label>

            <div className="relative">
              <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />

              <input
                type="text"
                name="farm_name"
                required
                maxLength={150}
                value={formData.farm_name}
                onChange={handleChange}
                placeholder="Enter your farm name"
                className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-ocean-500 text-xs"
              />
            </div>
          </div>

          {/* Farm location */}
          <div>
            <label className="block text-slate-700 font-semibold mb-1">
              Farm Location *
            </label>

            <div className="relative">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />

              <input
                type="text"
                name="farm_location"
                required
                maxLength={200}
                value={formData.farm_location}
                onChange={handleChange}
                placeholder="Village, District, State"
                className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-ocean-500 text-xs"
              />
            </div>
          </div>

          {/* Pond count */}
          <div>
            <label className="block text-slate-700 font-semibold mb-1">
              Number of Ponds *
            </label>

            <div className="relative">
              <Hash className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />

              <input
                type="number"
                name="pond_count"
                required
                min={1}
                max={100}
                step={1}
                value={formData.pond_count}
                onChange={handleChange}
                className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-ocean-500 text-xs"
              />
            </div>

            <p className="text-[10px] text-slate-400 mt-1">
              This sets the maximum number of ponds you can register.
            </p>
          </div>

          {/* Password */}
          <div>
            <label className="block text-slate-700 font-semibold mb-1">
              Password *
            </label>

            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />

              <input
                type="password"
                name="password"
                required
                minLength={8}
                maxLength={128}
                value={formData.password}
                onChange={handleChange}
                placeholder="Minimum 8 characters"
                autoComplete="new-password"
                className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-ocean-500 text-xs"
              />
            </div>

            <p className="text-[10px] text-slate-400 mt-1">
              Use at least 8 characters.
            </p>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-ocean-600 hover:bg-ocean-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold text-xs shadow-md transition flex items-center justify-center gap-2 mt-2"
          >
            <span>
              {loading ? 'Creating Account...' : 'Create Farmer Account'}
            </span>

            <ArrowRight className="w-4 h-4" />
          </button>

        </form>

        {/* Login link */}
        <div className="text-center text-xs text-slate-500 pt-2 border-t border-slate-100">
          Already registered?{' '}

          <button
            type="button"
            onClick={() => setActivePage('login')}
            className="font-bold text-ocean-600 hover:underline"
          >
            Sign In here
          </button>
        </div>

      </div>
    </div>
  );
}
