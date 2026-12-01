
import React, { useEffect, useState } from 'react';
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  Save,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';

import { apiClient } from '../services/apiClient';

// ==========================================
// PASSWORD INPUT COMPONENT
// Keep this OUTSIDE AdminSettingsPage
// to prevent input focus loss.
// ==========================================

function PasswordInput({
  label,
  name,
  field,
  passwords,
  onChange,
  showPasswords,
  togglePassword,
  inputClass,
}) {
  return (
    <div>
      <label className="block text-sm font-semibold text-slate-700 mb-2">
        {label}
      </label>

      <div className="relative">
        <input
          type={showPasswords[field] ? 'text' : 'password'}
          name={name}
          value={passwords[name]}
          onChange={onChange}
          className={`${inputClass} pr-12`}
          autoComplete="new-password"
          required
        />

        <button
          type="button"
          onClick={() => togglePassword(field)}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
          aria-label={`Toggle ${label} visibility`}
        >
          {showPasswords[field] ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
      </div>
    </div>
  );
}

// ==========================================
// ADMIN SETTINGS PAGE
// ==========================================

export default function AdminSettingsPage({ setActivePage }) {
  const [profile, setProfile] = useState({
    full_name: '',
    email: '',
  });

  const [passwords, setPasswords] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });

  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });

  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [message, setMessage] = useState(null);

  // ==========================================
  // LOAD ADMIN PROFILE
  // ==========================================

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    setLoading(true);

    try {
      const response = await apiClient.get('/api/admin/profile');

      setProfile({
        full_name: response.data.full_name || '',
        email: response.data.email || '',
      });
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.detail || 'Unable to load admin profile.',
      });
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // INPUT HANDLERS
  // ==========================================

  const handleProfileChange = (e) => {
    const { name, value } = e.target;

    setProfile((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;

    setPasswords((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // ==========================================
  // UPDATE ADMIN PROFILE
  // ==========================================

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setMessage(null);

    if (!profile.full_name.trim() || !profile.email.trim()) {
      setMessage({
        type: 'error',
        text: 'Name and email are required.',
      });
      return;
    }

    setSavingProfile(true);

    try {
      const response = await apiClient.put('/api/admin/profile', {
        full_name: profile.full_name.trim(),
        email: profile.email.trim(),
      });

      setProfile({
        full_name: response.data.full_name || profile.full_name,
        email: response.data.email || profile.email,
      });

      setMessage({
        type: 'success',
        text: 'Administrator profile updated successfully.',
      });
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.detail || 'Unable to update profile.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  // ==========================================
  // CHANGE ADMIN PASSWORD
  // ==========================================

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setMessage(null);

    if (!passwords.current_password || !passwords.new_password) {
      setMessage({
        type: 'error',
        text: 'Please enter your current and new passwords.',
      });
      return;
    }

    if (passwords.new_password.length < 12) {
      setMessage({
        type: 'error',
        text: 'New password must contain at least 12 characters.',
      });
      return;
    }

    if (passwords.new_password !== passwords.confirm_password) {
      setMessage({
        type: 'error',
        text: 'New password and confirmation do not match.',
      });
      return;
    }

    setChangingPassword(true);

    try {
      await apiClient.post('/api/admin/change-password', {
        current_password: passwords.current_password,
        new_password: passwords.new_password,
      });

      setPasswords({
        current_password: '',
        new_password: '',
        confirm_password: '',
      });

      setMessage({
        type: 'success',
        text: 'Password changed successfully.',
      });
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.detail || 'Unable to change password.',
      });
    } finally {
      setChangingPassword(false);
    }
  };

  // ==========================================
  // PASSWORD VISIBILITY
  // ==========================================

  const togglePassword = (field) => {
    setShowPasswords((previous) => ({
      ...previous,
      [field]: !previous[field],
    }));
  };

  // ==========================================
  // COMMON INPUT STYLE
  // ==========================================

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100';

  // ==========================================
  // LOADING SCREEN
  // ==========================================

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <RefreshCw
          className="animate-spin text-cyan-700"
          size={32}
        />
      </div>
    );
  }

  // ==========================================
  // MAIN UI
  // ==========================================

  return (
    <div className="min-h-screen bg-slate-50">

      {/* HEADER */}

      <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-5 md:px-8 py-5">
        <div className="max-w-5xl mx-auto flex items-center gap-4">

          <button
            onClick={() => setActivePage('admin-dashboard')}
            className="p-2 rounded-lg hover:bg-slate-100"
          >
            <ArrowLeft size={21} />
          </button>

          <div>
            <h1 className="text-xl md:text-2xl font-bold text-slate-900">
              Admin Settings
            </h1>

            <p className="text-sm text-slate-500">
              Manage your administrator account and security.
            </p>
          </div>

        </div>
      </header>

      <main className="max-w-5xl mx-auto p-5 md:p-8 space-y-6">

        {/* SUCCESS / ERROR MESSAGE */}

        {message && (
          <div
            className={`flex items-start gap-3 rounded-xl p-4 border ${
              message.type === 'success'
                ? 'bg-green-50 border-green-200 text-green-800'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            {message.type === 'success'
              ? <CheckCircle2 size={20} />
              : <AlertCircle size={20} />}

            <p className="text-sm font-medium">
              {message.text}
            </p>
          </div>
        )}

        {/* ======================================
            PROFILE SETTINGS
        ====================================== */}

        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">

          <div className="p-6 border-b border-slate-100 flex items-center gap-3">

            <div className="w-11 h-11 rounded-xl bg-cyan-50 text-cyan-700 flex items-center justify-center">
              <User size={22} />
            </div>

            <div>
              <h2 className="font-bold text-slate-900">
                Administrator Profile
              </h2>

              <p className="text-sm text-slate-500">
                Update your administrator information.
              </p>
            </div>

          </div>

          <form
            onSubmit={handleProfileSubmit}
            className="p-6 space-y-5"
          >

            {/* FULL NAME */}

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Full Name
              </label>

              <div className="relative">

                <User
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  size={18}
                />

                <input
                  type="text"
                  name="full_name"
                  value={profile.full_name}
                  onChange={handleProfileChange}
                  className={`${inputClass} pl-11`}
                  required
                />

              </div>
            </div>

            {/* EMAIL */}

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Email Address
              </label>

              <div className="relative">

                <Mail
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  size={18}
                />

                <input
                  type="email"
                  name="email"
                  value={profile.email}
                  onChange={handleProfileChange}
                  className={`${inputClass} pl-11`}
                  required
                />

              </div>
            </div>

            {/* SAVE PROFILE */}

            <div className="flex justify-end">

              <button
                type="submit"
                disabled={savingProfile}
                className="flex items-center gap-2 px-6 py-3 bg-cyan-700 text-white rounded-xl font-semibold hover:bg-cyan-800 disabled:opacity-60"
              >
                <Save size={18} />

                {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>

            </div>

          </form>
        </section>

        {/* ======================================
            PASSWORD SETTINGS
        ====================================== */}

        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">

          <div className="p-6 border-b border-slate-100 flex items-center gap-3">

            <div className="w-11 h-11 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center">
              <Lock size={22} />
            </div>

            <div>
              <h2 className="font-bold text-slate-900">
                Change Password
              </h2>

              <p className="text-sm text-slate-500">
                Keep your administrator account secure.
              </p>
            </div>

          </div>

          <form
            onSubmit={handlePasswordSubmit}
            className="p-6 space-y-5"
          >

            <PasswordInput
              label="Current Password"
              name="current_password"
              field="current"
              passwords={passwords}
              onChange={handlePasswordChange}
              showPasswords={showPasswords}
              togglePassword={togglePassword}
              inputClass={inputClass}
            />

            <PasswordInput
              label="New Password"
              name="new_password"
              field="new"
              passwords={passwords}
              onChange={handlePasswordChange}
              showPasswords={showPasswords}
              togglePassword={togglePassword}
              inputClass={inputClass}
            />

            <PasswordInput
              label="Confirm New Password"
              name="confirm_password"
              field="confirm"
              passwords={passwords}
              onChange={handlePasswordChange}
              showPasswords={showPasswords}
              togglePassword={togglePassword}
              inputClass={inputClass}
            />

            <p className="text-xs text-slate-500">
              Your new password must contain at least 12 characters.
            </p>

            {/* CHANGE PASSWORD BUTTON */}

            <div className="flex justify-end">

              <button
                type="submit"
                disabled={changingPassword}
                className="flex items-center gap-2 px-6 py-3 bg-purple-700 text-white rounded-xl font-semibold hover:bg-purple-800 disabled:opacity-60"
              >
                <ShieldCheck size={18} />

                {changingPassword ? 'Updating...' : 'Change Password'}
              </button>

            </div>

          </form>
        </section>

        {/* ======================================
            SECURITY INFORMATION
        ====================================== */}

        <section className="bg-cyan-50 border border-cyan-100 rounded-2xl p-5 flex gap-4">

          <ShieldCheck
            className="text-cyan-700 shrink-0"
            size={25}
          />

          <div>
            <h3 className="font-bold text-cyan-900">
              Account Security
            </h3>

            <p className="text-sm text-cyan-800 mt-1">
              Use a unique password and never share your administrator
              login credentials. Only authorized administrators should
              access this portal.
            </p>
          </div>

        </section>

      </main>
    </div>
  );
}
