import { ReactNode, useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Users, PiggyBank, HandCoins, CalendarDays, Wallet,
  FileBarChart, Bell, QrCode, Settings, LogOut, Menu, X, Sun, Moon, Globe, Receipt,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Logo from './Logo';
import { t } from '../lib/i18n';
import type { translations } from '../lib/i18n';
import { useAuth } from '../contexts/AuthContext';
import { useApp } from '../contexts/AppContext';
import supabase from '../lib/supabase';
import { initials, roleLabel, roleColor } from '../lib/format';

type NavItem = { to: string; labelKey: keyof typeof translations.en; icon: LucideIcon };

const LEADERSHIP_NAV: NavItem[] = [
  { to: '/', labelKey: 'dashboard', icon: LayoutDashboard },
  { to: '/members', labelKey: 'members', icon: Users },
  { to: '/savings', labelKey: 'savings', icon: PiggyBank },
  { to: '/dues', labelKey: 'dues', icon: Receipt },
  { to: '/loans', labelKey: 'loans', icon: HandCoins },
  { to: '/meetings', labelKey: 'meetings', icon: CalendarDays },
  { to: '/finance', labelKey: 'finance', icon: Wallet },
  { to: '/reports', labelKey: 'reports', icon: FileBarChart },
  { to: '/notifications', labelKey: 'notifications', icon: Bell },
  { to: '/scan', labelKey: 'qrScanner', icon: QrCode },
  { to: '/settings', labelKey: 'settings', icon: Settings },
];

// Members get a short, simple menu: only what concerns them personally.
const MEMBER_NAV: NavItem[] = [
  { to: '/', labelKey: 'dashboard', icon: LayoutDashboard },
  { to: '/savings', labelKey: 'mySavings', icon: PiggyBank },
  { to: '/loans', labelKey: 'myLoans', icon: HandCoins },
  { to: '/meetings', labelKey: 'meetings', icon: CalendarDays },
  { to: '/notifications', labelKey: 'notifications', icon: Bell },
  { to: '/settings', labelKey: 'settings', icon: Settings },
];

// Treasurer/Secretary don't approve loans or manage group settings, but keep
// most of the leadership toolset (member mgmt, savings, meetings, reports).
const SUPPORT_ROLE_NAV: NavItem[] = LEADERSHIP_NAV.filter(item => item.to !== '/dues');

export default function Layout({ children }: { children: ReactNode }) {
  const { profile } = useAuth();
  const { theme, toggleTheme, lang, setLang } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => { setMobileOpen(false); }, [location.pathname]);

  const role = profile?.role || 'member';
  const items = role === 'member' ? MEMBER_NAV : (role === 'leader' || role === 'treasurer' ? LEADERSHIP_NAV : SUPPORT_ROLE_NAV);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  return (
    <div className="min-h-screen flex">
      {mobileOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 md:hidden" onClick={() => setMobileOpen(false)} />
      )}

      <aside className={`fixed md:sticky top-0 h-screen z-50 w-72 shrink-0 transition-transform duration-300 ${mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
        <div className="glass max-md:bg-[var(--bg-elev)] h-full m-0 md:m-3 md:rounded-3xl flex flex-col p-5">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shadow-lg shadow-blue-900/30">
                <Logo className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="font-display font-bold text-lg leading-tight text-[var(--text)]">Njaro Home</h1>
                <p className="text-[10px] uppercase tracking-widest text-[var(--gold)] font-semibold">{t(lang, 'tagline')}</p>
              </div>
            </div>
            <button className="md:hidden p-2 rounded-xl hover:bg-white/10" onClick={() => setMobileOpen(false)}>
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto space-y-1">
            {items.map(item => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-lg shadow-blue-900/30'
                      : 'text-[var(--text-dim)] hover:bg-[var(--border)] hover:text-[var(--text)]'
                  }`
                }
              >
                <item.icon className="w-4.5 h-4.5" strokeWidth={2.2} />
                {t(lang, item.labelKey)}
              </NavLink>
            ))}
          </nav>

          <div className="pt-4 border-t border-[var(--border)] space-y-3">
            <div className="flex items-center gap-2">
              <button onClick={toggleTheme} className="flex-1 flex items-center justify-center gap-2 py-2 rounded-xl glass-solid text-xs font-semibold">
                {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                {theme === 'dark' ? t(lang, 'light') : t(lang, 'dark')}
              </button>
              <button onClick={() => setLang(lang === 'en' ? 'sw' : 'en')} className="flex-1 flex items-center justify-center gap-2 py-2 rounded-xl glass-solid text-xs font-semibold">
                <Globe className="w-3.5 h-3.5" />
                {lang === 'en' ? 'EN' : 'SW'}
              </button>
            </div>

            <div className="flex items-center gap-3 p-2 rounded-2xl glass-solid">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
                {profile?.photo_url ? <img src={profile.photo_url} className="w-full h-full rounded-full object-cover" /> : initials(profile?.full_name || '?')}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold truncate">{profile?.full_name}</p>
                <span className={`inline-block text-[9px] px-1.5 py-0.5 rounded-full border font-bold uppercase tracking-wide ${roleColor(role)}`}>
                  {roleLabel(role, lang)}
                </span>
              </div>
              <button onClick={handleSignOut} className="p-2 rounded-xl hover:bg-red-500/15 text-red-400">
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex-1 min-w-0">
        <header className="sticky top-0 z-30 md:hidden">
          <div className="glass m-3 rounded-2xl flex items-center justify-between px-4 py-3">
            <button onClick={() => setMobileOpen(true)} className="p-1">
              <Menu className="w-6 h-6" />
            </button>
            <span className="font-display font-bold">Njaro Home</span>
            <Logo className="w-6 h-6 text-blue-600" />
          </div>
        </header>
        <main className="p-3 md:p-6 max-w-[1600px] mx-auto">{children}</main>
      </div>
    </div>
  );
}
