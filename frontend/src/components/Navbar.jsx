
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Waves,
  LayoutDashboard,
  Droplets,
  Bug,
  History,
  Info,
  User,
  Menu,
  X,
  LogOut,
  MapPin,
  ShieldCheck,
  PanelLeftClose,
  PanelLeftOpen,
  Languages,
} from 'lucide-react';

import { SUPPORTED_LANGUAGES } from '../locales/languages';

// LANGUAGE SELECTOR
function LanguageSwitcher() {
  const { i18n, t } = useTranslation();

  const handleLanguageChange = (event) => {
    const language = event.target.value;

    localStorage.setItem('blueneuron_language', language);
    i18n.changeLanguage(language);
  };

  return (
    <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
      <Languages size={18} className="text-ocean-600" />

      <select
        value={i18n.resolvedLanguage || i18n.language}
        onChange={handleLanguageChange}
        aria-label={t('language.selectLanguage')}
        className="max-w-[125px] cursor-pointer bg-transparent text-sm font-semibold text-slate-700 outline-none"
      >
        {SUPPORTED_LANGUAGES.map((language) => (
          <option key={language.code} value={language.code}>
            {language.nativeName}
          </option>
        ))}
      </select>
    </div>
  );
}

export default function Navbar({
  activePage,
  setActivePage,
  isBackendOnline,
  user,
  onLogout,
  onSidebarCollapseChange,
}) {
  const { t } = useTranslation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const isFarmer = user && user.role !== 'admin';

  // TRANSLATED NAVIGATION ITEMS
  const navItems = [
    { id: 'home', label: t('nav.home'), icon: Waves, public: true },
    { id: 'dashboard', label: t('nav.dashboard'), icon: LayoutDashboard },
    { id: 'pond-analysis', label: t('nav.pondMonitoring'), icon: Droplets },
    { id: 'disease-detection', label: t('nav.diseaseDetection'), icon: Bug },
    { id: 'history', label: t('nav.predictionHistory'), icon: History },
    { id: 'about', label: t('nav.aboutUs'), icon: Info, public: true },
  ];

  const handleNavClick = (id) => {
    setActivePage(id);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = async () => {
    setMobileMenuOpen(false);

    if (typeof onLogout === 'function') {
      await onLogout();
    } else {
      setActivePage('login');
    }
  };

  const toggleSidebar = () => {
    const nextState = !sidebarCollapsed;

    setSidebarCollapsed(nextState);

    if (typeof onSidebarCollapseChange === 'function') {
      onSidebarCollapseChange(nextState);
    }
  };

  const getInitial = () =>
    user?.full_name?.charAt(0)?.toUpperCase() || 'F';

  // BACKEND STATUS
  const BackendStatus = ({ compact = false }) => (
    <div
      className={`flex items-center gap-2 rounded-full border font-semibold ${
        compact ? 'px-2.5 py-1 text-[10px]' : 'px-3 py-2 text-xs'
      } ${
        isBackendOnline
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
          : 'bg-rose-50 text-rose-700 border-rose-200'
      }`}
    >
      <span
        className={`h-2 w-2 rounded-full ${
          isBackendOnline ? 'bg-emerald-500' : 'bg-rose-500'
        }`}
      />

      {compact
        ? isBackendOnline
          ? t('navbar.online')
          : t('navbar.offline')
        : isBackendOnline
          ? t('common.backendConnectedBadge')
          : t('common.backendOfflineBadge')}
    </div>
  );

  // ==========================================
  // FARMER SIDEBAR
  // ==========================================
  if (isFarmer) {
    return (
      <>
        {/* MOBILE TOP BAR */}
        <div className="fixed top-0 left-0 right-0 z-[60] flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 shadow-sm lg:hidden">
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-ocean-600 to-teal-400 text-white">
              <Waves size={23} />
            </div>

            <span className="text-xl font-extrabold text-ocean-900">
              BlueNeuron
            </span>
          </div>

          <div className="flex items-center gap-2">
            <LanguageSwitcher />

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="rounded-xl p-2 text-slate-600 transition hover:bg-slate-100"
              aria-label={t('navbar.toggleNavigation')}
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* MOBILE BACKDROP */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-[65] bg-slate-950/40 lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          />
        )}

        {/* SIDEBAR */}
        <aside
          className={`
            fixed left-0 top-0 z-[70] flex h-screen flex-col
            border-r border-slate-200 bg-white shadow-xl
            transition-all duration-300 ease-in-out
            ${
              mobileMenuOpen
                ? 'w-[270px] translate-x-0'
                : sidebarCollapsed
                  ? 'w-20 -translate-x-full lg:translate-x-0'
                  : 'w-[270px] -translate-x-full lg:translate-x-0'
            }
          `}
        >
          {/* BRAND */}
          <div
            className={`
              flex h-24 shrink-0 items-center border-b border-slate-100
              ${
                sidebarCollapsed && !mobileMenuOpen
                  ? 'justify-center px-2'
                  : 'gap-3 px-6'
              }
            `}
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-ocean-600 to-teal-400 text-white shadow-md">
              <Waves size={27} />
            </div>

            {(!sidebarCollapsed || mobileMenuOpen) && (
              <div>
                <h1 className="text-xl font-extrabold tracking-tight text-ocean-900">
                  BlueNeuron
                </h1>

                <p className="text-[10px] font-semibold uppercase tracking-wider text-teal-700">
                  {t('navbar.precisionAI')}
                </p>

                <p className="text-[10px] text-slate-400">
                  {t('navbar.smartShrimpAquaculture')}
                </p>
              </div>
            )}

            <button
              className="ml-auto rounded-lg p-1 text-slate-400 hover:bg-slate-100 lg:hidden"
              onClick={() => setMobileMenuOpen(false)}
              aria-label={t('navbar.closeSidebar')}
            >
              <X size={20} />
            </button>
          </div>

          {/* COLLAPSE / EXPAND */}
          <div
            className={`
              flex h-14 shrink-0 items-center border-b border-slate-100
              ${
                sidebarCollapsed && !mobileMenuOpen
                  ? 'justify-center'
                  : 'justify-end px-5'
              }
            `}
          >
            <button
              onClick={toggleSidebar}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-ocean-200 hover:bg-ocean-50 hover:text-ocean-700"
              title={
                sidebarCollapsed
                  ? t('navbar.expandSidebar')
                  : t('navbar.collapseSidebar')
              }
              aria-label={
                sidebarCollapsed
                  ? t('navbar.expandSidebar')
                  : t('navbar.collapseSidebar')
              }
            >
              {sidebarCollapsed
                ? <PanelLeftOpen size={21} />
                : <PanelLeftClose size={21} />}
            </button>
          </div>

          {/* NAVIGATION */}
          <nav className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 py-5">
            {(!sidebarCollapsed || mobileMenuOpen) && (
              <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                {t('navbar.mainMenu')}
              </p>
            )}

            {navItems
              .filter((item) => item.public || user)
              .map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.id;

                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavClick(item.id)}
                    title={
                      sidebarCollapsed && !mobileMenuOpen
                        ? item.label
                        : undefined
                    }
                    className={`
                      flex w-full items-center rounded-xl py-3
                      text-sm font-semibold transition-all
                      ${
                        sidebarCollapsed && !mobileMenuOpen
                          ? 'justify-center px-2'
                          : 'gap-3 px-4'
                      }
                      ${
                        isActive
                          ? 'bg-ocean-50 text-ocean-700 shadow-sm'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-ocean-700'
                      }
                    `}
                  >
                    <Icon
                      size={20}
                      className={
                        isActive
                          ? 'text-ocean-600'
                          : 'text-slate-400'
                      }
                    />

                    {(!sidebarCollapsed || mobileMenuOpen) && (
                      <>
                        <span>{item.label}</span>

                        {isActive && (
                          <span className="ml-auto h-2 w-2 rounded-full bg-ocean-600" />
                        )}
                      </>
                    )}
                  </button>
                );
              })}
          </nav>

          {/* FARMER PROFILE AND LOGOUT */}
          <div className="shrink-0 border-t border-slate-100 p-3">

            {/* LANGUAGE SELECTOR */}
            {(!sidebarCollapsed || mobileMenuOpen) && (
              <div className="mb-3 px-2">
                <LanguageSwitcher />
              </div>
            )}

            <button
              onClick={() => handleNavClick('profile')}
              title={
                sidebarCollapsed && !mobileMenuOpen
                  ? user.full_name || t('navbar.profile')
                  : undefined
              }
              className={`
                mb-3 flex w-full items-center rounded-xl p-2
                text-left transition hover:bg-slate-50
                ${
                  sidebarCollapsed && !mobileMenuOpen
                    ? 'justify-center'
                    : 'gap-3'
                }
              `}
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ocean-600 text-sm font-bold text-white">
                {getInitial()}
              </div>

              {(!sidebarCollapsed || mobileMenuOpen) && (
                <>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-slate-800">
                      {user.full_name || t('navbar.farmer')}
                    </p>

                    <p className="text-xs text-slate-400">
                      {t('navbar.farmerAccount')}
                    </p>
                  </div>

                  <User size={17} className="text-slate-400" />
                </>
              )}
            </button>

            {user.state && (!sidebarCollapsed || mobileMenuOpen) && (
              <div className="mb-3 flex items-center gap-2 px-3 text-[11px] text-slate-400">
                <MapPin size={14} />

                <span>
                  {user.district ? `${user.district}, ` : ''}
                  {user.state}
                </span>
              </div>
            )}

            {/* LOGOUT */}
            <button
              onClick={handleLogout}
              title={
                sidebarCollapsed && !mobileMenuOpen
                  ? t('nav.logout')
                  : undefined
              }
              className={`
                flex w-full items-center rounded-xl py-3
                text-sm font-bold text-rose-600
                transition hover:bg-rose-50
                ${
                  sidebarCollapsed && !mobileMenuOpen
                    ? 'justify-center px-2'
                    : 'gap-3 px-4'
                }
              `}
            >
              <LogOut size={19} />

              {(!sidebarCollapsed || mobileMenuOpen) && t('nav.logout')}
            </button>

            {(!sidebarCollapsed || mobileMenuOpen) && (
              <p className="mt-4 text-center text-[10px] text-slate-400">
                © {new Date().getFullYear()} BlueNeuron
              </p>
            )}
          </div>
        </aside>
      </>
    );
  }

  // ==========================================
  // PUBLIC NAVIGATION
  // ==========================================
  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">

          {/* BRAND */}
          <button
            onClick={() => handleNavClick('home')}
            className="flex items-center gap-3"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-ocean-600 to-teal-400 text-white shadow-md">
              <Waves size={24} />
            </div>

            <div className="text-left">
              <span className="text-xl font-extrabold text-ocean-900">
                BlueNeuron
              </span>

              <p className="text-[10px] text-slate-400">
                {t('navbar.smartShrimpAquaculture')}
              </p>
            </div>
          </button>

          {/* DESKTOP NAVIGATION */}
          <div className="hidden items-center gap-3 lg:flex">

            <LanguageSwitcher />

            <BackendStatus />

            {user?.role === 'admin' ? (
              <div className="flex items-center gap-2 rounded-full bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700">
                <ShieldCheck size={18} />
                {t('auth.admin')}
              </div>
            ) : user ? (
              <>
                <button
                  onClick={() => handleNavClick('profile')}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
                >
                  {user.full_name || t('navbar.account')}
                </button>

                <button
                  onClick={handleLogout}
                  className="rounded-xl p-2 text-rose-600 hover:bg-rose-50"
                  title={t('nav.logout')}
                  aria-label={t('nav.logout')}
                >
                  <LogOut size={19} />
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => handleNavClick('login')}
                  className="px-4 py-2 text-sm font-semibold text-slate-600 hover:text-ocean-700"
                >
                  {t('nav.login')}
                </button>

                <button
                  onClick={() => handleNavClick('register')}
                  className="rounded-xl bg-ocean-600 px-4 py-2 text-sm font-semibold text-white hover:bg-ocean-700"
                >
                  {t('nav.getStarted')}
                </button>
              </>
            )}
          </div>

          {/* MOBILE NAVIGATION */}
          <div className="flex items-center gap-2 lg:hidden">
            <LanguageSwitcher />

            <BackendStatus compact />

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="rounded-xl p-2 text-slate-600 hover:bg-slate-100"
              aria-label={t('navbar.toggleMenu')}
            >
              {mobileMenuOpen
                ? <X size={22} />
                : <Menu size={22} />}
            </button>
          </div>
        </div>
      </div>

      {/* MOBILE MENU */}
      {mobileMenuOpen && (
        <div className="border-t border-slate-200 bg-white p-4 shadow-lg lg:hidden">
          {user ? (
            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-2 rounded-xl p-3 text-sm font-semibold text-rose-600 hover:bg-rose-50"
            >
              <LogOut size={18} />
              {t('nav.logout')}
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => handleNavClick('login')}
                className="rounded-xl border border-slate-200 py-3 text-sm font-semibold"
              >
                {t('nav.login')}
              </button>

              <button
                onClick={() => handleNavClick('register')}
                className="rounded-xl bg-ocean-600 py-3 text-sm font-semibold text-white"
              >
                {t('nav.getStarted')}
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
