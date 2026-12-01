
import React, { useState } from 'react';
import {
  Waves,
  Mail,
  LockKeyhole,
  ArrowRight,
  AlertCircle,
  ShieldCheck,
  UserRound,
  Eye,
  EyeOff,
} from 'lucide-react';

import { useAuth } from '../contexts/AuthContext';

export default function LoginPage({ setActivePage, setUser }) {
  const [accountType, setAccountType] = useState('farmer');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { login, adminLogin } = useAuth();

  const isFarmer = accountType === 'farmer';

  const handleAccountChange = (type) => {
    if (loading) return;

    setAccountType(type);
    setEmail('');
    setPassword('');
    setError('');
    setShowPassword(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      setError('Please enter your email and password.');
      return;
    }

    setLoading(true);

    try {
      if (isFarmer) {
        const result = await login({
          identifier: cleanEmail,
          password,
        });

        if (!result?.ok) {
          setError(
            result?.error?.response?.data?.detail ||
            result?.error?.detail ||
            result?.error?.message ||
            'Invalid farmer credentials.'
          );
          return;
        }

        const loggedInUser = result.data?.user;

        if (loggedInUser?.role === 'admin') {
          setError('Please use Admin Login for this account.');
          return;
        }

        if (loggedInUser) {
          setUser?.(loggedInUser);
        }

        setActivePage('dashboard');
      } else {
        const result = await adminLogin({
          identifier: cleanEmail,
          password,
        });

        if (result?.ok === false) {
          setError(
            result.error?.response?.data?.detail ||
            result.error?.detail ||
            result.error?.message ||
            'Administrator login failed.'
          );
          return;
        }

        const data = result?.data || result;

        if (!data?.token) {
          setError(
            'Authentication token was not returned by the server.'
          );
          return;
        }

        if (data?.user?.role !== 'admin') {
          setError(
            'This account does not have administrator access.'
          );
          return;
        }

        setActivePage('admin-dashboard');
      }
    } catch (err) {
      console.error('Login failed:', err);

      setError(
        err?.response?.data?.detail ||
        err?.detail ||
        err?.message ||
        'Unable to sign in. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-cyan-50 flex flex-col items-center justify-center px-4 py-10">

      {/* BRANDING */}

      <div className="text-center mb-8">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-tr from-cyan-600 to-teal-400 text-white shadow-lg shadow-cyan-600/20">
          <Waves size={32} />
        </div>

        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
          Welcome to BlueNeuron
        </h1>

        <p className="mt-3 text-sm sm:text-base text-slate-500">
          AI-powered shrimp aquaculture monitoring and management platform.
        </p>
      </div>

      {/* SINGLE LOGIN CARD */}

      <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/60 sm:p-9">

        {/* ACCOUNT TYPE TOGGLE */}

        <div className="mb-8">
          <p className="mb-3 text-center text-sm font-semibold text-slate-600">
            Select your account type
          </p>

          <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1.5 gap-1">

            <button
              type="button"
              disabled={loading}
              onClick={() => handleAccountChange('farmer')}
              className={`flex items-center justify-center gap-2 rounded-lg py-3 text-sm font-bold transition-all ${
                isFarmer
                  ? 'bg-white text-cyan-700 shadow-md'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <UserRound size={18} />
              Farmer
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => handleAccountChange('admin')}
              className={`flex items-center justify-center gap-2 rounded-lg py-3 text-sm font-bold transition-all ${
                !isFarmer
                  ? 'bg-white text-indigo-700 shadow-md'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <ShieldCheck size={18} />
              Admin
            </button>

          </div>
        </div>

        {/* LOGIN HEADING */}

        <div className="mb-7 text-center">

          <div
            className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl ${
              isFarmer
                ? 'bg-cyan-50 text-cyan-700'
                : 'bg-indigo-50 text-indigo-700'
            }`}
          >
            {isFarmer ? (
              <UserRound size={29} />
            ) : (
              <ShieldCheck size={29} />
            )}
          </div>

          <h2 className="text-2xl font-extrabold text-slate-900">
            {isFarmer ? 'Farmer Login' : 'Admin Login'}
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            {isFarmer
              ? 'Manage your ponds, water quality and shrimp health.'
              : 'Monitor farmers, platform activity and aquaculture analytics.'}
          </p>

          <span
            className={`mt-4 inline-flex rounded-full px-4 py-1.5 text-xs font-semibold ${
              isFarmer
                ? 'bg-cyan-50 text-cyan-700'
                : 'bg-indigo-50 text-indigo-700'
            }`}
          >
            {isFarmer ? 'Farmer Account' : 'Administrator Access'}
          </span>

        </div>

        {/* ERROR MESSAGE */}

        {error && (
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {/* LOGIN FORM */}

        <form onSubmit={handleSubmit} className="space-y-5">

          {/* EMAIL */}

          <div>
            <label
              htmlFor="login-email"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              {isFarmer ? 'Email Address' : 'Admin Email'}
            </label>

            <div className="relative">
              <Mail
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError('');
                }}
                placeholder={
                  isFarmer
                    ? 'Enter your email'
                    : 'Enter admin email'
                }
                autoComplete="username"
                required
                disabled={loading}
                className={`w-full rounded-xl border border-slate-200 bg-white py-4 pl-12 pr-4 text-sm text-slate-900 outline-none transition focus:ring-4 disabled:opacity-60 ${
                  isFarmer
                    ? 'focus:border-cyan-600 focus:ring-cyan-100'
                    : 'focus:border-indigo-600 focus:ring-indigo-100'
                }`}
              />
            </div>
          </div>

          {/* PASSWORD */}

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label
                htmlFor="login-password"
                className="text-sm font-semibold text-slate-700"
              >
                {isFarmer ? 'Password' : 'Admin Password'}
              </label>

              {isFarmer && (
                <button
                  type="button"
                  onClick={() => setActivePage('forgot-password')}
                  className="text-xs font-semibold text-cyan-700 hover:text-cyan-900 hover:underline"
                >
                  Forgot password?
                </button>
              )}
            </div>

            <div className="relative">
              <LockKeyhole
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
                placeholder={
                  isFarmer
                    ? 'Enter your password'
                    : 'Enter admin password'
                }
                autoComplete="current-password"
                required
                disabled={loading}
                className={`w-full rounded-xl border border-slate-200 bg-white py-4 pl-12 pr-12 text-sm text-slate-900 outline-none transition focus:ring-4 disabled:opacity-60 ${
                  isFarmer
                    ? 'focus:border-cyan-600 focus:ring-cyan-100'
                    : 'focus:border-indigo-600 focus:ring-indigo-100'
                }`}
              />

              <button
                type="button"
                onClick={() => setShowPassword((previous) => !previous)}
                disabled={loading}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                {showPassword ? (
                  <EyeOff size={19} />
                ) : (
                  <Eye size={19} />
                )}
              </button>
            </div>
          </div>

          {/* SIGN IN BUTTON */}

          <button
            type="submit"
            disabled={loading}
            className={`flex w-full items-center justify-center gap-2 rounded-xl py-4 text-sm font-bold text-white shadow-lg transition disabled:cursor-not-allowed disabled:opacity-60 ${
              isFarmer
                ? 'bg-cyan-700 shadow-cyan-700/20 hover:bg-cyan-800'
                : 'bg-indigo-700 shadow-indigo-700/20 hover:bg-indigo-800'
            }`}
          >
            {loading ? (
              <>
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                {isFarmer ? 'Signing in...' : 'Verifying administrator...'}
              </>
            ) : (
              <>
                {isFarmer
                  ? 'Sign In as Farmer'
                  : 'Sign In as Admin'}
                <ArrowRight size={19} />
              </>
            )}
          </button>

        </form>

        {/* BOTTOM INFORMATION */}

        <div className="mt-7 border-t border-slate-100 pt-6 text-center">

          {isFarmer ? (
            <>
              <p className="text-sm text-slate-500">
                Don't have a farmer account?
              </p>

              <button
                type="button"
                onClick={() => setActivePage('register')}
                className="mt-2 text-sm font-bold text-cyan-700 hover:underline"
              >
                Create Farmer Account
              </button>
            </>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-indigo-700">
                <ShieldCheck size={16} />
                Authorized administrators only
              </div>

              <p className="text-xs text-slate-400">
                Administrator access is protected by role-based authentication.
              </p>
            </div>
          )}

        </div>

      </div>

      {/* BACK TO WEBSITE */}

      <button
        type="button"
        onClick={() => setActivePage('home')}
        className="mt-7 text-sm font-medium text-slate-500 transition hover:text-cyan-700"
      >
        ← Back to website
      </button>

      {/* FOOTER */}

      <div className="mt-8 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} BlueNeuron. Smart Shrimp Aquaculture.
      </div>

    </div>
  );
}
