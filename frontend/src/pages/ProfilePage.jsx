
import React, { useEffect, useState } from 'react';
import {
  User,
  MapPin,
  Waves,
  Mail,
  CheckCircle2,
  Save,
  Loader2,
  AlertCircle,
  LogOut,
} from 'lucide-react';

export default function ProfilePage({
  user,
  setUser,
  setActivePage,
  onLogout,
}) {
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    farm_name: '',
    farm_location: '',
    pond_count: 1,
  });

  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Load user information.
  useEffect(() => {
    setFormData({
      full_name: user?.full_name || '',
      email: user?.email || '',
      farm_name: user?.farm_name || '',
      farm_location: user?.farm_location || '',
      pond_count: user?.pond_count ?? 1,
    });
  }, [user]);

  // Handle form changes.
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setSaved(false);
    setError('');
  };

  // Save profile to backend.
  const handleSave = async (e) => {
    e.preventDefault();

    setError('');
    setSaved(false);

    const fullName = formData.full_name.trim();
    const pondCount = Number(formData.pond_count);

    if (fullName.length < 2) {
      setError('Please enter a valid full name.');
      return;
    }

    if (
      !Number.isInteger(pondCount) ||
      pondCount < 1 ||
      pondCount > 100
    ) {
      setError('Pond capacity must be between 1 and 100.');
      return;
    }

    setSaving(true);

    try {
      const result = await setUser({
        full_name: fullName,
        farm_name: formData.farm_name.trim(),
        farm_location: formData.farm_location.trim(),
        pond_count: pondCount,
      });

      if (!result?.ok) {
        throw new Error(
          result?.error ||
          result?.detail ||
          'Unable to update your profile.'
        );
      }

      if (result.data) {
        setFormData((previous) => ({
          ...previous,
          ...result.data,
          email: result.data.email || previous.email,
        }));
      }

      setSaved(true);

    } catch (err) {
      setError(
        err?.detail ||
        err?.message ||
        'Something went wrong while saving your profile.'
      );
    } finally {
      setSaving(false);
    }
  };

  // Logout through AuthContext.
  const handleLogout = async () => {
    if (typeof onLogout === 'function') {
      await onLogout();
    } else {
      setActivePage('home');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">

      {/* Header */}
      <div className="pb-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">

        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Farmer Profile
          </h1>

          <p className="text-sm text-slate-500 mt-2">
            Manage your personal information and aquaculture farm details.
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="px-4 py-2.5 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-sm font-semibold flex items-center gap-2 transition"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>


      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

        {/* Profile Summary */}
        <div className="lg:col-span-4 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm text-center space-y-5">

          <div className="w-20 h-20 rounded-full bg-ocean-100 text-ocean-700 flex items-center justify-center font-extrabold text-2xl mx-auto">
            {formData.full_name
              ? formData.full_name.charAt(0).toUpperCase()
              : 'F'}
          </div>

          <div>
            <h3 className="text-lg font-bold text-slate-900">
              {formData.full_name || 'Farmer'}
            </h3>

            <p className="text-sm text-slate-500 break-all">
              {formData.email}
            </p>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-4 text-sm text-left">

            <div className="flex items-start gap-3">
              <Waves className="w-4 h-4 text-ocean-600 mt-0.5" />

              <div className="min-w-0">
                <p className="text-xs text-slate-400">Farm Name</p>
                <p className="font-semibold text-slate-800 break-words">
                  {formData.farm_name || 'Not provided'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-ocean-600 mt-0.5" />

              <div className="min-w-0">
                <p className="text-xs text-slate-400">Farm Location</p>
                <p className="font-semibold text-slate-800 break-words">
                  {formData.farm_location || 'Not provided'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <User className="w-4 h-4 text-ocean-600 mt-0.5" />

              <div>
                <p className="text-xs text-slate-400">Pond Capacity</p>
                <p className="font-semibold text-slate-800">
                  {formData.pond_count} Ponds
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Mail className="w-4 h-4 text-ocean-600 mt-0.5" />

              <div className="min-w-0">
                <p className="text-xs text-slate-400">Account Email</p>
                <p className="font-semibold text-slate-800 break-all">
                  {formData.email}
                </p>
              </div>
            </div>

          </div>
        </div>


        {/* Edit Profile */}
        <div className="lg:col-span-8 bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">

          <div>
            <h3 className="text-base font-bold text-slate-900">
              Edit Farm Information
            </h3>

            <p className="text-sm text-slate-500 mt-1">
              Update your details and save them to your BlueNeuron account.
            </p>
          </div>


          {/* Success */}
          {saved && (
            <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 text-teal-800 text-sm flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-teal-600" />
              Your profile has been successfully updated.
            </div>
          )}


          {/* Error */}
          {error && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-start gap-2">
              <AlertCircle className="w-5 h-5 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}


          <form onSubmit={handleSave} className="space-y-5">

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">

              <div>
                <label className="block text-sm text-slate-700 font-semibold mb-2">
                  Farmer Full Name
                </label>

                <input
                  type="text"
                  name="full_name"
                  required
                  minLength={2}
                  value={formData.full_name}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-ocean-500"
                />
              </div>

              <div>
                <label className="block text-sm text-slate-700 font-semibold mb-2">
                  Email Address
                </label>

                <input
                  type="email"
                  disabled
                  value={formData.email}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed"
                />

                <p className="text-xs text-slate-400 mt-1">
                  Email cannot be changed here.
                </p>
              </div>

            </div>


            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">

              <div>
                <label className="block text-sm text-slate-700 font-semibold mb-2">
                  Farm Name
                </label>

                <input
                  type="text"
                  name="farm_name"
                  value={formData.farm_name}
                  onChange={handleChange}
                  placeholder="Enter your farm name"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-ocean-500"
                />
              </div>

              <div>
                <label className="block text-sm text-slate-700 font-semibold mb-2">
                  Pond Capacity
                </label>

                <input
                  type="number"
                  name="pond_count"
                  min="1"
                  max="100"
                  step="1"
                  required
                  value={formData.pond_count}
                  onChange={handleChange}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-ocean-500"
                />

                <p className="text-xs text-slate-400 mt-1">
                  Maximum number of ponds allowed for your account.
                </p>
              </div>

            </div>


            <div>
              <label className="block text-sm text-slate-700 font-semibold mb-2">
                Farm Location
              </label>

              <input
                type="text"
                name="farm_location"
                value={formData.farm_location}
                onChange={handleChange}
                placeholder="Village, District, State"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-ocean-500"
              />
            </div>


            <div className="pt-3">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-3 rounded-xl bg-ocean-600 hover:bg-ocean-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold text-sm shadow-md transition flex items-center justify-center gap-2"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    Save Profile Changes
                  </>
                )}
              </button>
            </div>

          </form>
        </div>

      </div>
    </div>
  );
}
