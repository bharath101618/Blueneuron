import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import BlueNeuronLogo from './BlueNeuronLogo';

export default function Footer() {
  const { t } = useTranslation();

  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-3">
            <BlueNeuronLogo to="/" dark showTagline />
            <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
              {t('brand.subtitle')}
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">
              {t('nav.features')}
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <a href="/#features" className="hover:text-teal-300 transition-colors">
                  {t('landing.feature1Title')}
                </a>
              </li>
              <li>
                <a href="/#features" className="hover:text-teal-300 transition-colors">
                  {t('landing.feature2Title')}
                </a>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-teal-300 transition-colors">
                  {t('nav.dashboard')}
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-teal-300 transition-colors">
                  {t('nav.login')}
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-teal-300 transition-colors">
                  {t('nav.getStarted')}
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2 text-sm">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">
              {t('landing.footerContactTitle')}
            </h3>
            <p className="text-slate-300">{t('landing.footerContactLocation')}</p>
            <p className="text-slate-400 break-all">{t('landing.footerContactEmail')}</p>
            <p className="text-xs text-amber-300/90 pt-2 leading-relaxed">
              {t('landing.footerDisclaimer')}
            </p>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-400">
          <p>{t('landing.footerRights')}</p>
          <p>{t('brand.tagline')}</p>
        </div>
      </div>
    </footer>
  );
}
