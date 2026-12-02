
import React, { useState } from 'react';
import { Mail, ArrowRight, CheckCircle2, ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function ForgotPasswordPage({ setActivePage }) {
  const { t } = useTranslation();

  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!email) return;

    setLoading(true);

    setTimeout(() => {
      setLoading(false);
      setSubmitted(true);
    }, 600);
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-xl space-y-6">

        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-ocean-50 text-ocean-600 flex items-center justify-center mx-auto">
            <Mail className="w-6 h-6" />
          </div>

          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            {t('auth.forgotFarmerTitle')}
          </h2>

          <p className="text-xs text-slate-500">
            {t('auth.forgotFarmerSubtitle')}
          </p>
        </div>

        {submitted ? (
          <div className="p-5 rounded-2xl bg-teal-50 border border-teal-200 text-center space-y-3">
            <CheckCircle2 className="w-8 h-8 text-teal-600 mx-auto" />

            <h4 className="text-sm font-bold text-teal-950">
              {t('auth.resetInstructionsSent')}
            </h4>

            <p className="text-xs text-teal-800 leading-relaxed">
              {t('auth.resetInstructionsMessage')}{' '}
              <strong>{email}</strong>.
              {' '}{t('auth.checkInboxSpam')}
            </p>

            <button
              onClick={() => setActivePage('login')}
              className="mt-2 px-4 py-2 bg-teal-600 text-white rounded-xl text-xs font-bold hover:bg-teal-700"
            >
              {t('auth.returnToLogin')}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs font-medium">
            <div>
              <label className="block text-slate-700 font-semibold mb-1">
                {t('auth.registeredEmailLabel')}
              </label>

              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t('auth.forgotEmailPlaceholder')}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-ocean-500 text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-ocean-600 hover:bg-ocean-700 text-white font-bold text-xs shadow-md transition flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <span>
                {loading
                  ? t('auth.dispatchingReset')
                  : t('auth.sendResetInstructions')}
              </span>

              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        <div className="text-center pt-2 border-t border-slate-100">
          <button
            onClick={() => setActivePage('login')}
            className="text-xs text-slate-500 hover:text-slate-800 flex items-center justify-center gap-1.5 mx-auto font-medium"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t('auth.backToSignIn')}</span>
          </button>
        </div>

      </div>
    </div>
  );
}
