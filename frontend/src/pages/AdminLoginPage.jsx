
import React, { useState } from 'react';
import {
  ShieldCheck,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ArrowLeft,
  Loader2,
  AlertCircle,
  Waves,
} from 'lucide-react';

import { useAuth } from '../contexts/AuthContext';

export default function AdminLoginPage({ setActivePage }) {
  const { adminLogin } = useAuth();

  const [formData, setFormData] = useState({
    identifier: '',
    password: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // ==========================================
  // INPUT HANDLER
  // ==========================================

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    if (error) setError('');
  };

  // ==========================================
  // ADMIN LOGIN
  // ==========================================

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    const email = formData.identifier.trim().toLowerCase();
    const password = formData.password;

    if (!email || !password) {
      setError('Please enter your administrator email and password.');
      return;
    }

    setLoading(true);

    try {
      const result = await adminLogin({
        identifier: email,
        password,
      });

      // Handle wrapped AuthContext response.
      if (result?.ok === false) {
        setError(
          result.error?.response?.data?.detail ||
          result.error?.detail ||
          result.error?.message ||
          'Administrator login failed.'
        );
        return;
      }

      // Handle either direct or wrapped response.
      const data = result?.data || result;

      if (!data?.token) {
        setError('Authentication token was not returned by the server.');
        return;
      }

      if (data?.user?.role !== 'admin') {
        setError('This account does not have administrator access.');
        return;
      }

      // Login successful.
      setActivePage('admin-dashboard');

    } catch (err) {
      console.error('Admin login failed:', err);

      setError(
        err?.response?.data?.detail ||
        err?.detail ||
        err?.message ||
        'Unable to log in. Please try again.'
      );

    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // UI
  // ==========================================

  return (
    <div className="min-h-screen flex bg-slate-50">

      {/* LEFT BRANDING */}

      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-slate-950 text-white">

        <div className="absolute inset-0 bg-gradient-to-br from-cyan-950 via-slate-950 to-blue-950" />

        <div className="absolute -top-32 -left-32 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl" />

        <div className="absolute bottom-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl" />

        <div className="relative z-10 flex flex-col justify-between p-12 xl:p-16 w-full">

          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-cyan-500 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <Waves size={27} className="text-white" />
            </div>

            <div>
              <h1 className="text-2xl font-bold tracking-wide">
                BlueNeuron
              </h1>

              <p className="text-xs text-cyan-300 tracking-widest uppercase">
                Aquaculture Intelligence
              </p>
            </div>
          </div>

          <div className="max-w-lg space-y-7">

            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-cyan-400/20 bg-cyan-400/10 text-cyan-300 text-sm">
              <ShieldCheck size={17} />
              Secure Administration Portal
            </div>

            <h2 className="text-4xl xl:text-5xl font-bold leading-tight">
              Manage your aquaculture platform with confidence.
            </h2>

            <p className="text-slate-300 text-lg leading-relaxed">
              Monitor farmers, track pond health, analyze shrimp
              disease detections and manage BlueNeuron operations
              from one central dashboard.
            </p>

            <div className="grid grid-cols-2 gap-4 pt-4">

              <div className="rounded-xl border border-white/10 bg-white/5 p-5">
                <ShieldCheck className="text-cyan-400 mb-3" size={25} />

                <h3 className="font-semibold">
                  Secure Access
                </h3>

                <p className="text-sm text-slate-400 mt-1">
                  Role-based administration
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/5 p-5">
                <LockKeyhole className="text-cyan-400 mb-3" size={25} />

                <h3 className="font-semibold">
                  Protected Data
                </h3>

                <p className="text-sm text-slate-400 mt-1">
                  Secure platform management
                </p>
              </div>

            </div>
          </div>

          <p className="text-sm text-slate-500">
            © {new Date().getFullYear()} BlueNeuron. Administrator Portal.
          </p>

        </div>
      </div>

      {/* RIGHT LOGIN SECTION */}

      <div className="flex-1 flex items-center justify-center px-6 py-12">

        <div className="w-full max-w-md">

          {/* MOBILE BRAND */}

          <div className="lg:hidden flex items-center justify-center gap-3 mb-10">
            <div className="w-11 h-11 rounded-xl bg-cyan-600 flex items-center justify-center">
              <Waves className="text-white" size={25} />
            </div>

            <h1 className="text-2xl font-bold text-slate-900">
              BlueNeuron
            </h1>
          </div>

          {/* BACK BUTTON */}

          <button
            type="button"
            onClick={() => setActivePage('home')}
            className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-cyan-700 transition mb-10"
          >
            <ArrowLeft size={17} />
            Back to website
          </button>

          {/* HEADING */}

          <div className="mb-8">

            <div className="w-14 h-14 rounded-2xl bg-cyan-50 flex items-center justify-center mb-5">
              <ShieldCheck size={30} className="text-cyan-700" />
            </div>

            <h2 className="text-3xl font-bold text-slate-900">
              Administrator Login
            </h2>

            <p className="text-slate-500 mt-2">
              Sign in to access the BlueNeuron administration panel.
            </p>

          </div>

          {/* ERROR MESSAGE */}

          {error && (
            <div className="flex items-start gap-3 p-4 mb-6 rounded-xl border border-red-200 bg-red-50 text-red-700">
              <AlertCircle size={20} className="shrink-0 mt-0.5" />

              <p className="text-sm">
                {error}
              </p>
            </div>
          )}

          {/* LOGIN FORM */}

          <form onSubmit={handleSubmit} className="space-y-6">

            {/* EMAIL */}

            <div>
              <label
                htmlFor="admin-email"
                className="block text-sm font-semibold text-slate-700 mb-2"
              >
                Administrator Email
              </label>

              <div className="relative">
                <Mail
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  id="admin-email"
                  type="email"
                  name="identifier"
                  value={formData.identifier}
                  onChange={handleChange}
                  placeholder="Enter administrator email"
                  autoComplete="username"
                  required
                  disabled={loading}
                  className="w-full pl-12 pr-4 py-3.5 rounded-xl border border-slate-200 bg-white text-slate-900 outline-none transition focus:border-cyan-600 focus:ring-4 focus:ring-cyan-100 disabled:opacity-60"
                />
              </div>
            </div>

            {/* PASSWORD */}

            <div>
              <label
                htmlFor="admin-password"
                className="block text-sm font-semibold text-slate-700 mb-2"
              >
                Password
              </label>

              <div className="relative">
                <LockKeyhole
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                  disabled={loading}
                  className="w-full pl-12 pr-12 py-3.5 rounded-xl border border-slate-200 bg-white text-slate-900 outline-none transition focus:border-cyan-600 focus:ring-4 focus:ring-cyan-100 disabled:opacity-60"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((previous) => !previous)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword
                    ? <EyeOff size={19} />
                    : <Eye size={19} />}
                </button>
              </div>
            </div>

            {/* SUBMIT */}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-cyan-700 hover:bg-cyan-800 text-white font-semibold shadow-lg shadow-cyan-700/20 transition disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 size={20} className="animate-spin" />
                  Verifying administrator...
                </>
              ) : (
                <>
                  <ShieldCheck size={20} />
                  Sign in as Administrator
                </>
              )}
            </button>

          </form>

          {/* SECURITY NOTE */}

          <div className="mt-8 p-4 rounded-xl bg-slate-100 border border-slate-200">
            <div className="flex gap-3">
              <LockKeyhole
                size={19}
                className="text-slate-500 shrink-0 mt-0.5"
              />

              <p className="text-xs leading-relaxed text-slate-600">
                This portal is restricted to authorized administrators.
                All access is verified by the BlueNeuron backend.
              </p>
            </div>
          </div>

          {/* FARMER LOGIN */}

          <div className="text-center mt-8">
            <button
              type="button"
              onClick={() => setActivePage('login')}
              className="text-sm font-medium text-cyan-700 hover:text-cyan-900 transition"
            >
              Are you a farmer? Go to Farmer Login
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}
