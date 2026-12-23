import { useState } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { Menu, X, LayoutDashboard, LogOut, ChevronDown, User } from 'lucide-react';
import { Logo } from './Logo';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';

const publicLinks = [
  { to: '/about', label: 'About' },
  { to: '/cybersecurity', label: 'Cybersecurity' },
  { to: '/ethical-hacking', label: 'Ethical Hacking' },
  { to: '/osint', label: 'OSINT' },
  { to: '/tools', label: 'Tools' },
  { to: '/courses', label: 'Courses' },
  { to: '/telegram', label: 'Telegram' },
  { to: '/community', label: 'Community' },
  { to: '/blog', label: 'Blog' },
  { to: '/contact', label: 'Contact' },
];

export function Header() {
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { session, profile, isAdmin, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const linkCls = ({ isActive }: { isActive: boolean }) =>
    `px-3 py-2 rounded-md text-sm font-medium transition-colors ${
      isActive ? 'text-cyber-400' : 'text-ink-200 hover:text-white hover:bg-ink-800/70'
    }`;

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setMenuOpen(false);
    navigate('/');
  };

  if (loading && location.pathname !== '/') {
    return <header className="sticky top-0 z-50 h-16 border-b border-ink-700/60 bg-ink-900/80 backdrop-blur-md" />;
  }

  return (
    <header className="sticky top-0 z-50 border-b border-ink-700/60 bg-ink-900/80 backdrop-blur-md">
      <div className="container-x flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          <Logo />
          <nav className="hidden lg:flex items-center gap-0.5">
            {publicLinks.slice(0, 5).map((l) => (
              <NavLink key={l.to} to={l.to} className={linkCls}>
                {l.label}
              </NavLink>
            ))}
            <div className="relative group">
              <button className="px-3 py-2 rounded-md text-sm font-medium text-ink-200 hover:text-white hover:bg-ink-800/70 flex items-center gap-1">
                More <ChevronDown className="h-3.5 w-3.5" />
              </button>
              <div className="invisible absolute left-0 top-full w-44 rounded-xl border border-ink-700 bg-ink-850 p-1.5 opacity-0 shadow-card transition-all group-hover:visible group-hover:opacity-100">
                {publicLinks.slice(5).map((l) => (
                  <NavLink key={l.to} to={l.to} className={linkCls}>
                    {l.label}
                  </NavLink>
                ))}
              </div>
            </div>
          </nav>
        </div>

        <div className="hidden lg:flex items-center gap-3">
          {session && profile ? (
            <div className="relative">
              <button
                onClick={() => setMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-lg border border-ink-600 bg-ink-800/80 px-3 py-1.5 text-sm text-ink-100 hover:border-cyber-500/50 transition-colors"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-cyber-500/20 text-cyber-400 text-xs font-bold">
                  {(profile.full_name ?? profile.email)[0]?.toUpperCase()}
                </span>
                {profile.full_name ?? 'Account'}
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              {menuOpen && (
                <div className="absolute right-0 top-full mt-2 w-44 rounded-xl border border-ink-700 bg-ink-850 p-1.5 shadow-card">
                  <Link to="/dashboard" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-ink-100 hover:bg-ink-800">
                    <LayoutDashboard className="h-4 w-4" /> Dashboard
                  </Link>
                  {isAdmin && (
                    <Link to="/admin" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-cyber-400 hover:bg-ink-800">
                      <User className="h-4 w-4" /> Admin Panel
                    </Link>
                  )}
                  <button onClick={handleSignOut} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-danger-400 hover:bg-ink-800">
                    <LogOut className="h-4 w-4" /> Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link to="/login" className="btn-ghost">Sign in</Link>
              <Link to="/signup" className="btn-primary">Get Started</Link>
            </>
          )}
        </div>

        <button
          className="lg:hidden rounded-lg p-2 text-ink-200 hover:bg-ink-800"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <nav className="lg:hidden border-t border-ink-700/60 bg-ink-900/95 px-4 pb-4 pt-2">
          {publicLinks.map((l) => (
            <NavLink key={l.to} to={l.to} className={linkCls} onClick={() => setOpen(false)}>
              {l.label}
            </NavLink>
          ))}
          <div className="mt-3 flex gap-3 border-t border-ink-700/60 pt-3">
            {session ? (
              <>
                <Link to="/dashboard" className="btn-secondary flex-1" onClick={() => setOpen(false)}>Dashboard</Link>
                {isAdmin && <Link to="/admin" className="btn-primary flex-1" onClick={() => setOpen(false)}>Admin</Link>}
                <button onClick={handleSignOut} className="btn-ghost">Sign out</button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-secondary flex-1" onClick={() => setOpen(false)}>Sign in</Link>
                <Link to="/signup" className="btn-primary flex-1" onClick={() => setOpen(false)}>Get Started</Link>
              </>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
