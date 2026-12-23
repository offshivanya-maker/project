import { useEffect, useState } from 'react';
import { Users, FileText, Wrench, Send, Inbox, Mail, Activity } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { AdminPageHeader, LogRow } from './AdminLayout';
import type { Profile, AdminActivityLog } from '@/lib/types';

export function AdminOverview() {
  const [stats, setStats] = useState<Record<string, number> | null>(null);
  const [recentUsers, setRecentUsers] = useState<Profile[]>([]);
  const [logs, setLogs] = useState<AdminActivityLog[]>([]);

  useEffect(() => {
    (async () => {
      const [u, a, r, b, c, n, ru, lg] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('articles').select('id', { count: 'exact', head: true }),
        supabase.from('resources').select('id', { count: 'exact', head: true }),
        supabase.from('telegram_bots').select('id', { count: 'exact', head: true }),
        supabase.from('contact_messages').select('id', { count: 'exact', head: true }),
        supabase.from('newsletter_subscribers').select('id', { count: 'exact', head: true }).eq('status', 'subscribed'),
        supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(5),
        supabase.from('admin_activity_logs').select('*').order('created_at', { ascending: false }).limit(8),
      ]);
      setStats({
        users: u.count ?? 0,
        articles: a.count ?? 0,
        resources: r.count ?? 0,
        bots: b.count ?? 0,
        contacts: c.count ?? 0,
        subscribers: n.count ?? 0,
      });
      setRecentUsers((ru.data as Profile[]) ?? []);
      setLogs((lg.data as AdminActivityLog[]) ?? []);
    })();
  }, []);

  const cards = [
    { label: 'Registered users', value: stats?.users, icon: Users },
    { label: 'Articles / tutorials', value: stats?.articles, icon: FileText },
    { label: 'Resources', value: stats?.resources, icon: Wrench },
    { label: 'Telegram bots', value: stats?.bots, icon: Send },
    { label: 'Contact messages', value: stats?.contacts, icon: Inbox },
    { label: 'Newsletter subscribers', value: stats?.subscribers, icon: Mail },
  ];

  return (
    <div>
      <AdminPageHeader title="Overview" description="Platform health at a glance." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
          <div key={c.label} className="card p-5">
            <div className="flex items-center justify-between">
              <c.icon className="h-5 w-5 text-cyber-400" />
            </div>
            <p className="mt-3 font-display text-3xl font-bold text-white">{c.value ?? '–'}</p>
            <p className="mt-1 text-sm text-ink-300">{c.label}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <h2 className="font-display text-lg font-semibold text-white">Recent registrations</h2>
          {recentUsers.length === 0 ? (
            <p className="mt-3 text-sm text-ink-300">No users registered yet.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {recentUsers.map((u) => (
                <li key={u.id} className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-cyber-500/15 text-xs font-bold text-cyber-400">
                    {(u.full_name ?? u.email)[0]?.toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-ink-100">{u.full_name ?? u.email}</p>
                    <p className="truncate font-mono text-xs text-ink-400">{u.email}</p>
                  </div>
                  {u.role === 'admin' && <span className="badge-cyber">admin</span>}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-white">
            <Activity className="h-5 w-5 text-cyber-400" /> Recent admin activity
          </h2>
          {logs.length === 0 ? (
            <p className="mt-3 text-sm text-ink-300">No admin actions logged yet.</p>
          ) : (
            <ul className="mt-2">{logs.map((l) => <LogRow key={l.id} log={l} />)}</ul>
          )}
        </div>
      </div>
    </div>
  );
}
