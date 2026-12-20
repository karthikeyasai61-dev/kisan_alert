import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Calculator,
  CloudSun,
  Droplets,
  FileText,
  History,
  Landmark,
  LayoutDashboard,
  LogOut,
  Menu,
  ScanLine,
  ShieldCheck,
  Sprout,
  TrendingUp,
  User,
  Users,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BrandLogo } from './BrandLogo';
import { LanguageSelector } from './LanguageSelector';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
}

export function DashboardShell({
  children,
  title,
}: {
  children: React.ReactNode;
  title: string;
}) {
  const { t, i18n } = useTranslation();
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = () => {
    if (user?.role !== 'farmer') return;
    apiFetch('/notifications')
      .then((d) => {
        setNotifications(d.notifications || []);
        setUnreadCount(d.unread_count || 0);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadNotifications();
  }, [user?.id, location.pathname]);

  // Opening a specific notification marks ONLY that notification as read
  const openNotification = async (notif: any) => {
    if (!notif.is_read) {
      await apiFetch(`/notifications/${notif.id}/read`, { method: 'PATCH' }).catch(() => {});
      setNotifications((prev) =>
        prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    }
  };

  const farmerItems: NavItem[] = [
    { label: t('sidebar.dashboard'), to: '/farmer/dashboard', icon: LayoutDashboard },
    { label: t('sidebar.weather'), to: '/farmer/weather', icon: CloudSun },
    { label: t('sidebar.cropRec'), to: '/farmer/crop-recommendation', icon: Sprout },
    { label: t('sidebar.cropHealth'), to: '/farmer/crop-health', icon: ScanLine },
    { label: t('sidebar.irrigation'), to: '/farmer/irrigation', icon: Droplets },
    { label: t('sidebar.market'), to: '/farmer/market', icon: TrendingUp },
    { label: t('sidebar.harvestPlanner'), to: '/farmer/harvest-planner', icon: Calculator },
    { label: t('sidebar.schemes'), to: '/farmer/government-schemes', icon: Landmark },
    { label: t('sidebar.notifications'), to: '/farmer/notifications', icon: Bell },
    { label: t('sidebar.history'), to: '/farmer/history', icon: History },
    { label: t('sidebar.profile'), to: '/farmer/profile', icon: User },
  ];

  const officerItems: NavItem[] = [
    { label: 'Officer Overview', to: '/officer/dashboard', icon: LayoutDashboard },
    { label: 'Farmers Directory', to: '/officer/farmers', icon: Users },
    { label: 'Disease Reports', to: '/officer/disease-reports', icon: ScanLine },
    { label: 'Advisories', to: '/officer/advisories', icon: FileText },
  ];

  const adminItems: NavItem[] = [
    { label: 'Admin Control', to: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'User Management', to: '/admin/users', icon: Users },
    { label: 'Alert Broadcast', to: '/admin/alerts', icon: Bell },
    { label: 'Audit Logs', to: '/admin/audit-logs', icon: FileText },
    { label: 'Analytics', to: '/admin/analytics', icon: TrendingUp },
  ];

  const items =
    user?.role === 'admin'
      ? adminItems
      : user?.role === 'officer'
        ? officerItems
        : farmerItems;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const lang = i18n.language;

  const SidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200/80">
      <div className="h-16 px-4 flex items-center justify-between border-b border-slate-100">
        <Link to="/" aria-label="Kisan Alert Home">
          <BrandLogo />
        </Link>
        <button
          type="button"
          className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5" aria-label="Dashboard navigation">
        {items.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={`min-h-[46px] flex items-center gap-3 px-3.5 rounded-xl text-[15px] font-bold ka-transition ${
                active
                  ? 'bg-[#E8F5E9] text-[#176B45] shadow-xs ring-1 ring-[#2E8B57]/25'
                  : 'text-[#475569] hover:bg-slate-50 hover:text-[#1F2937]'
              }`}
            >
              <Icon className={`h-5 w-5 shrink-0 ${active ? 'text-[#176B45]' : 'text-slate-400'}`} />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-100 space-y-2.5">
        <a
          href="tel:07971545322"
          className="block rounded-xl bg-[#E8F5E9] border border-[#2E8B57]/30 px-3 py-2.5 text-xs hover:bg-emerald-100/70 ka-transition"
        >
          <p className="font-bold text-[#176B45]">{t('helpline.badge')}</p>
          <p className="text-sm font-extrabold text-[#1F2937] mt-0.5">079 71545322</p>
        </a>
        <div className="px-3 py-2 rounded-xl bg-[#F7F8F3]">
          <p className="text-xs font-semibold text-[#1F2937] truncate">{user?.name}</p>
          <p className="text-[11px] text-[#64748B] capitalize">{user?.role}</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full min-h-[42px] flex items-center gap-3 px-3 rounded-xl text-sm font-medium text-[#DC2626] hover:bg-red-50 ka-transition"
        >
          <LogOut className="h-4 w-4" />
          <span>{t('nav.logout')}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-transparent flex">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">{SidebarContent}</aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#1F2937] hover:bg-slate-100"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-lg sm:text-xl font-bold text-[#1F2937] truncate">{title}</h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 relative">
            <LanguageSelector />
            {user?.role === 'farmer' && (
              <div className="relative">
                <button
                  type="button"
                  data-tour="notifications"
                  onClick={() => setBellOpen((o) => !o)}
                  className="relative min-h-[40px] min-w-[40px] px-2.5 flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white text-[#1F2937] hover:bg-[#E8F5E9] hover:text-[#176B45] ka-transition"
                  aria-label={t('sidebar.notifications')}
                  aria-expanded={bellOpen}
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <>
                      <span className="h-2.5 w-2.5 rounded-full bg-[#DC2626]" aria-hidden="true" />
                      <span className="text-xs font-bold text-[#DC2626]">{unreadCount}</span>
                    </>
                  )}
                </button>

                {bellOpen && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white border border-slate-200 shadow-xl p-4 z-50 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="text-sm font-bold text-[#1F2937]">{t('sidebar.notifications')}</span>
                      <Link
                        to="/farmer/notifications"
                        onClick={() => setBellOpen(false)}
                        className="text-xs font-semibold text-[#176B45] hover:underline"
                      >
                        {t('dashboard.viewAll')}
                      </Link>
                    </div>
                    <p className="text-[11px] text-[#64748B]">{t('notifications.clickHint')}</p>
                    <div className="max-h-72 overflow-y-auto space-y-2">
                      {notifications.length === 0 ? (
                        <p className="text-xs text-[#64748B] py-4 text-center">{t('notifications.empty')}</p>
                      ) : (
                        notifications.slice(0, 6).map((n) => {
                          const nTitle = lang === 'te' && n.title_te ? n.title_te : lang === 'hi' && n.title_hi ? n.title_hi : n.title;
                          const nMsg = lang === 'te' && n.message_te ? n.message_te : lang === 'hi' && n.message_hi ? n.message_hi : n.message;
                          return (
                            <button
                              key={n.id}
                              type="button"
                              onClick={() => openNotification(n)}
                              className={`w-full text-left rounded-xl p-3 border ka-transition ${
                                n.is_read
                                  ? 'bg-white border-slate-100 text-[#64748B]'
                                  : 'bg-[#E8F5E9]/70 border-[#2E8B57]/30 text-[#1F2937]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold">{nTitle}</span>
                                {!n.is_read && <span className="h-2 w-2 rounded-full bg-[#DC2626] shrink-0" />}
                              </div>
                              <p className="text-xs mt-0.5 line-clamp-2">{nMsg}</p>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
