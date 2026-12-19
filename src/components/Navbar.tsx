import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import { BrandLogo } from './BrandLogo';
import { LanguageSelector } from './LanguageSelector';
import { useAuth } from '../context/AuthContext';

export function Navbar({ overHero = false }: { overHero?: boolean }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  const isTransparent = overHero && !scrolled;

  const dashboardPath =
    user?.role === 'admin'
      ? '/admin/dashboard'
      : user?.role === 'officer'
        ? '/officer/dashboard'
        : '/farmer/dashboard';

  const navLinks = [
    { label: t('nav.home'), to: '/' },
    { label: t('nav.features'), to: '/features' },
    { label: t('nav.howItWorks'), to: '/how-it-works' },
    { label: t('nav.technology'), to: '/#technology' },
    { label: t('nav.about'), to: '/about' },
  ];

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 ka-transition ${
        isTransparent
          ? 'bg-transparent text-white'
          : 'bg-white/90 backdrop-blur-md border-b border-slate-200/80 text-[#1F2937] shadow-xs'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" aria-label="Kisan Alert Home">
          <BrandLogo light={isTransparent} />
        </Link>

        <nav className="hidden lg:flex items-center gap-7" aria-label="Primary">
          {navLinks.map((link) => (
            <Link
              key={link.label}
              to={link.to}
              className={`text-sm font-medium ka-transition ${
                isTransparent
                  ? 'text-white/90 hover:text-white'
                  : 'text-[#1F2937] hover:text-[#176B45]'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <LanguageSelector light={isTransparent} />
          {user ? (
            <Link
              to={dashboardPath}
              className="min-h-[40px] inline-flex items-center px-4 rounded-xl bg-[#176B45] text-white text-sm font-semibold hover:bg-[#135838] ka-transition"
            >
              {t('nav.dashboard')}
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className={`min-h-[40px] inline-flex items-center px-4 rounded-xl text-sm font-semibold ka-transition ${
                  isTransparent
                    ? 'text-white hover:bg-white/15'
                    : 'text-[#176B45] hover:bg-[#E8F5E9]'
                }`}
              >
                {t('nav.login')}
              </Link>
              <Link
                to="/register"
                className="min-h-[40px] inline-flex items-center px-4 rounded-xl bg-[#2E8B57] text-white text-sm font-semibold hover:bg-[#176B45] shadow-xs ka-transition"
              >
                {t('nav.getStarted')}
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className={`lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl ${
            isTransparent ? 'text-white hover:bg-white/15' : 'text-[#1F2937] hover:bg-slate-100'
          }`}
          onClick={() => setMobileOpen((v) => !v)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            className="lg:hidden bg-white border-b border-slate-200 px-4 py-4 space-y-3 text-[#1F2937] shadow-lg"
          >
            <div className="flex flex-col space-y-1">
              {navLinks.map((link) => (
                <Link
                  key={link.label}
                  to={link.to}
                  className="min-h-[44px] flex items-center px-3 rounded-xl text-sm font-medium hover:bg-[#E8F5E9] hover:text-[#176B45]"
                >
                  {link.label}
                </Link>
              ))}
            </div>
            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <LanguageSelector />
              <div className="flex items-center gap-2">
                {user ? (
                  <Link
                    to={dashboardPath}
                    className="min-h-[44px] inline-flex items-center px-4 rounded-xl bg-[#176B45] text-white text-sm font-semibold"
                  >
                    {t('nav.dashboard')}
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/login"
                      className="min-h-[44px] inline-flex items-center px-4 rounded-xl border border-slate-200 text-sm font-semibold"
                    >
                      {t('nav.login')}
                    </Link>
                    <Link
                      to="/register"
                      className="min-h-[44px] inline-flex items-center px-4 rounded-xl bg-[#176B45] text-white text-sm font-semibold"
                    >
                      {t('nav.getStarted')}
                    </Link>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
