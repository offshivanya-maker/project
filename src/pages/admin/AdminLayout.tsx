import { NavLink, Outlet, Link } from 'react-router-dom';
import {
  LayoutDashboard, Users, FileText, Send, Inbox, Mail, Settings, ExternalLink,
} from 'lucide-react';
import { useSeo } from '@/hooks/useSeo';
import { supabase } from '@/lib/supabase';
import type { AdminActivityLog } from '@/lib/types';

const nav = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'Users', icon: Users, end: false },
  { to: '/admin/content', label: 'Content', icon: FileText, end: false },
  { to: '/admin/telegram', label: 'Telegram', icon: Send, end: false },
  { to: '/admin/contacts', label: 'Contacts', icon: Inbox, end: false },
  { to: '/admin/email', label: 'Email', icon: Mail, end: false },
  { to: '/admin/settings', label: 'Settings', icon: Settings, end: false },
];

export function AdminLayout() {
  useSeo({ title: 'Admin Panel', description: 'XENOPIAS administration.' });

  return (
    <div className="flex min-h-[calc(100vh-4rem)]">
      <aside className="hidden w-56 shrink-0 border-r border-ink-700/60 bg-ink-950/60 p-4 lg:block">
        <p className="px-3 pb-2 font-mono text-xs uppercase tracking-widest text-ink-400">Admin</p>
        <nav className="space-y-1">
          {nav.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive ? 'bg-cyber-500/15 text-cyber-400' : 'text-ink-300 hover:bg-ink-800/70 hover:text-white'
                }`
              }
            >
              <n.icon className="h-4 w-4" /> {n.label}
            </NavLink>
          ))}
        </nav>
        <Link to="/" className="mt-6 flex items-center gap-2 px-3 text-xs text-ink-400 hover:text-cyber-400">
          <ExternalLink className="h-3.5 w-3.5" /> View public site
        </Link>
      </aside>

      <div className="min-w-0 flex-1">
        {/* Mobile nav */}
        <div className="flex gap-1 overflow-x-auto border-b border-ink-700/60 p-3 lg:hidden">
          {nav.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                  isActive ? 'bg-cyber-500/15 text-cyber-400' : 'text-ink-300'
                }`
              }
            >
              <n.icon className="h-3.5 w-3.5" /> {n.label}
            </NavLink>
          ))}
        </div>
        <div className="p-5 sm:p-8">
          <Outlet />
        </div>
      </div>
    </div>
  );
}

export async function logAdminAction(
  action: string,
  entityType?: string,
  entityId?: string,
  details?: Record<string, unknown>
) {
  await supabase.from('admin_activity_logs').insert({
    action,
    entity_type: entityType ?? null,
    entity_id: entityId ?? null,
    details: details ?? null,
  });
}

export function AdminPageHeader({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">{title}</h1>
        <p className="mt-1 text-sm text-ink-300">{description}</p>
      </div>
      {action}
    </div>
  );
}

export function LogRow({ log }: { log: AdminActivityLog }) {
  return (
    <li className="flex items-start gap-3 border-b border-ink-800 py-3 last:border-0">
      <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-cyber-400" />
      <div className="min-w-0 flex-1">
        <p className="text-sm text-ink-100">{log.action}</p>
        <p className="font-mono text-xs text-ink-400">
          {log.entity_type ? `${log.entity_type} · ` : ''}{new Date(log.created_at).toLocaleString()}
        </p>
      </div>
    </li>
  );
}
