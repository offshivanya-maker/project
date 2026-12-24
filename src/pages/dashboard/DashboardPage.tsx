import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard, Bookmark, Bell, Settings, ExternalLink, Loader2,
  CheckCircle2, AlertCircle, Eye, Mail,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { useSeo } from '@/hooks/useSeo';
import { Spinner, EmptyState } from '@/components/ui';
import { InboxTab } from '@/components/InboxTab';
import type { Notification, Resource, Article, ContactMessage } from '@/lib/types';

type Tab = 'overview' | 'inbox' | 'saved' | 'notifications' | 'settings';

export function DashboardPage() {
  const { profile, user, refreshProfile } = useAuth();
  useSeo({ title: 'Dashboard', description: 'Your personal XENOPIAS dashboard.' });

  const [tab, setTab] = useState<Tab>('overview');

  const tabs: { key: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'inbox', label: 'Inbox', icon: Mail },
    { key: 'saved', label: 'Saved resources', icon: Bookmark },
    { key: 'notifications', label: 'Notifications', icon: Bell },
    { key: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="py-10">
      <div className="container-x">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold text-white">
              Welcome back, {profile?.full_name?.split(' ')[0] ?? 'operator'}
            </h1>
            <p className="mt-1 text-sm text-ink-300">Your saved tools, reading history and account settings.</p>
          </div>
          {profile?.role === 'admin' && (
            <Link to="/admin" className="btn-primary">Open admin panel</Link>
          )}
        </div>

        <div className="mt-8 flex gap-1 overflow-x-auto border-b border-ink-700/60 pb-px">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex shrink-0 items-center gap-2 rounded-t-lg px-4 py-2.5 text-sm font-medium transition-colors ${
                tab === t.key ? 'border-b-2 border-cyber-400 text-cyber-400' : 'text-ink-300 hover:text-white'
              }`}
            >
              <t.icon className="h-4 w-4" /> {t.label}
            </button>
          ))}
        </div>

        <div className="mt-8">
          {tab === 'overview' && <OverviewTab onGoTo={(t) => setTab(t)} />}
          {tab === 'inbox' && <InboxTab />}
          {tab === 'saved' && <SavedTab />}
          {tab === 'notifications' && <NotificationsTab />}
          {tab === 'settings' && <SettingsTab profile={profile} email={user?.email ?? ''} onSaved={refreshProfile} />}
        </div>
      </div>
    </div>
  );
}

function OverviewTab({ onGoTo }: { onGoTo: (t: Tab) => void }) {
  const { profile } = useAuth();
  const [savedCount, setSavedCount] = useState<number | null>(null);
  const [unread, setUnread] = useState<number | null>(null);
  const [recentViews, setRecentViews] = useState<Article[]>([]);
  const [myMessages, setMyMessages] = useState<ContactMessage[]>([]);

  useEffect(() => {
    if (!profile) return;
    (async () => {
      const [s, n, m] = await Promise.all([
        supabase.from('saved_resources').select('id', { count: 'exact', head: true }).eq('user_id', profile.id),
        supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('user_id', profile.id).eq('read', false),
        supabase.from('contact_messages').select('id,subject,status,created_at').eq('user_id', profile.id).order('created_at', { ascending: false }).limit(3),
      ]);
      setSavedCount(s.count ?? 0);
      setUnread(n.count ?? 0);
      if (m.data) setMyMessages(m.data as ContactMessage[]);

      const { data: viewRows } = await supabase
        .from('article_views')
        .select('article_id')
        .eq('user_id', profile.id)
        .order('viewed_at', { ascending: false })
        .limit(4);
      if (viewRows && viewRows.length > 0) {
        const ids = viewRows.map((r) => r.article_id as string);
        const { data: articleRows } = await supabase
          .from('articles')
          .select('id,title,slug,excerpt,type')
          .in('id', ids);
        if (articleRows) setRecentViews(articleRows as Article[]);
      }
    })();
  }, [profile]);

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-3">
        <button onClick={() => onGoTo('saved')} className="card card-hover p-5 text-left">
          <Bookmark className="h-5 w-5 text-cyber-400" />
          <p className="mt-3 font-display text-2xl font-bold text-white">{savedCount ?? '–'}</p>
          <p className="text-sm text-ink-300">Saved resources</p>
        </button>
        <button onClick={() => onGoTo('notifications')} className="card card-hover p-5 text-left">
          <Bell className="h-5 w-5 text-cyber-400" />
          <p className="mt-3 font-display text-2xl font-bold text-white">{unread ?? '–'}</p>
          <p className="text-sm text-ink-300">Unread notifications</p>
        </button>
        <Link to="/tools" className="card card-hover p-5">
          <ExternalLink className="h-5 w-5 text-cyber-400" />
          <p className="mt-3 font-display text-2xl font-bold text-white">Browse</p>
          <p className="text-sm text-ink-300">Tools directory</p>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <h2 className="font-display text-lg font-semibold text-white">Recently read</h2>
          {recentViews.length === 0 ? (
            <p className="mt-3 text-sm text-ink-300">Nothing yet. Articles you open will appear here.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {recentViews.map((a) => (
                <li key={a.id}>
                  <Link to={`/blog/${a.slug}`} className="group flex items-center gap-3 rounded-lg p-2 hover:bg-ink-800/70">
                    <Eye className="h-4 w-4 shrink-0 text-ink-400" />
                    <span className="flex-1 truncate text-sm text-ink-100 group-hover:text-cyber-400">{a.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-white">My support requests</h2>
            <Link to="/contact" className="text-xs font-medium text-cyber-400 hover:underline">New request</Link>
          </div>
          {myMessages.length === 0 ? (
            <p className="mt-3 text-sm text-ink-300">No messages sent yet.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {myMessages.map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-3 rounded-lg p-2 hover:bg-ink-800/70">
                  <span className="flex min-w-0 items-center gap-2 text-sm text-ink-100">
                    <Mail className="h-4 w-4 shrink-0 text-ink-400" />
                    <span className="truncate">{m.subject}</span>
                  </span>
                  <span className={`badge ${m.status === 'replied' ? 'badge-success' : m.status === 'read' ? 'badge-cyber' : 'badge-warning'}`}>
                    {m.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function SavedTab() {
  const [items, setItems] = useState<(Resource & { saved_id: string })[] | null>(null);

  useEffect(() => {
    (async () => {
      const { data: savedRows } = await supabase
        .from('saved_resources')
        .select('id, resource_id')
        .order('created_at', { ascending: false });
      if (!savedRows || savedRows.length === 0) {
        setItems([]);
        return;
      }
      const ids = savedRows.map((r) => r.resource_id as string);
      const { data: resourceRows } = await supabase.from('resources').select('*').in('id', ids);
      const byId = new Map((resourceRows ?? []).map((r) => [r.id, r]));
      setItems(
        savedRows
          .map((row) => {
            const r = byId.get(row.resource_id) as Resource | undefined;
            return r ? { ...r, saved_id: row.id } : null;
          })
          .filter((r): r is Resource & { saved_id: string } => r !== null)
      );
    })();
  }, []);

  const remove = async (savedId: string) => {
    setItems((prev) => prev?.filter((i) => i.saved_id !== savedId) ?? null);
    await supabase.from('saved_resources').delete().eq('id', savedId);
  };

  if (items === null) return <Spinner label="Loading saved resources..." />;
  if (items.length === 0)
    return (
      <EmptyState
        title="No saved resources yet"
        description="Browse the tools directory and use the bookmark icon to keep resources here."
      />
    );

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((r) => (
        <div key={r.id} className="card flex flex-col p-6">
          <div className="flex items-start justify-between gap-3">
            <span className="badge-cyber">{r.category ?? 'Tool'}</span>
            <button onClick={() => remove(r.saved_id)} className="text-xs text-danger-400 hover:underline">Remove</button>
          </div>
          <h3 className="mt-4 font-display font-semibold text-white">{r.title}</h3>
          <p className="mt-2 flex-1 text-sm text-ink-300">{r.description}</p>
          <a href={r.url} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-cyber-400 hover:underline">
            Visit <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      ))}
    </div>
  );
}

function NotificationsTab() {
  const [items, setItems] = useState<Notification[] | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      setItems((data as Notification[]) ?? []);
    })();
  }, []);

  const markAllRead = async () => {
    setItems((prev) => prev?.map((n) => ({ ...n, read: true })) ?? null);
    await supabase.from('notifications').update({ read: true }).eq('read', false);
  };

  if (items === null) return <Spinner label="Loading notifications..." />;
  if (items.length === 0) return <EmptyState title="No notifications" description="Platform updates and replies will appear here." />;

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <button onClick={markAllRead} className="text-xs font-medium text-cyber-400 hover:underline">Mark all as read</button>
      </div>
      {items.map((n) => (
        <div key={n.id} className={`card flex items-start gap-4 p-5 ${!n.read ? 'border-cyber-500/40' : 'opacity-70'}`}>
          {n.read ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-ink-400" /> : <Bell className="mt-0.5 h-5 w-5 shrink-0 text-cyber-400" />}
          <div className="flex-1">
            <p className="text-sm font-medium text-white">{n.title}</p>
            {n.message && <p className="mt-1 text-sm text-ink-300">{n.message}</p>}
            <p className="mt-1.5 font-mono text-xs text-ink-400">{new Date(n.created_at).toLocaleString()}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

function SettingsTab({ profile, email, onSaved }: { profile: ReturnType<typeof useAuth>['profile']; email: string; onSaved: () => Promise<void> }) {
  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url ?? '');
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [newsletter, setNewsletter] = useState(profile?.newsletter_opt_in ?? false);
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('saving');
    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: fullName.trim(),
        avatar_url: avatarUrl.trim() || null,
        bio: bio.trim() || null,
        newsletter_opt_in: newsletter,
      })
      .eq('id', profile?.id ?? '');
    setStatus(error ? 'error' : 'saved');
    if (!error) await onSaved();
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    if (newPw.length < 8) {
      setPwMsg({ ok: false, text: 'New password must be at least 8 characters.' });
      return;
    }
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password: currentPw,
    });
    if (error) {
      setPwMsg({ ok: false, text: 'Current password is incorrect.' });
      return;
    }
    const { error: updateError } = await supabase.auth.updateUser({ password: newPw });
    setPwMsg(updateError ? { ok: false, text: updateError.message } : { ok: true, text: 'Password changed.' });
    if (!updateError) {
      setCurrentPw('');
      setNewPw('');
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <form onSubmit={saveProfile} className="card space-y-5 p-6">
        <h2 className="font-display text-lg font-semibold text-white">Profile</h2>
        <div>
          <label className="label">Email</label>
          <input className="input opacity-60" value={email} disabled />
        </div>
        <div>
          <label className="label" htmlFor="p-name">Full name</label>
          <input id="p-name" className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="p-avatar">Profile picture URL</label>
          <input id="p-avatar" className="input" value={avatarUrl ?? ''} onChange={(e) => setAvatarUrl(e.target.value)} placeholder="https://..." />
          {avatarUrl && <img src={avatarUrl} alt="Preview" className="mt-3 h-14 w-14 rounded-full border border-ink-600 object-cover" />}
        </div>
        <div>
          <label className="label" htmlFor="p-bio">Bio</label>
          <textarea id="p-bio" rows={3} className="input resize-y" value={bio ?? ''} onChange={(e) => setBio(e.target.value)} placeholder="A few words about you" />
        </div>
        <label className="flex cursor-pointer items-center gap-3">
          <input type="checkbox" checked={newsletter} onChange={(e) => setNewsletter(e.target.checked)} className="h-4 w-4 accent-cyan-500" />
          <span className="text-sm text-ink-200">Subscribe to the newsletter (monthly digest)</span>
        </label>
        <div className="flex items-center gap-3">
          <button type="submit" disabled={status === 'saving'} className="btn-primary">
            {status === 'saving' && <Loader2 className="h-4 w-4 animate-spin" />} Save profile
          </button>
          {status === 'saved' && <span className="flex items-center gap-1 text-sm text-success-400"><CheckCircle2 className="h-4 w-4" /> Saved</span>}
          {status === 'error' && <span className="flex items-center gap-1 text-sm text-danger-400"><AlertCircle className="h-4 w-4" /> Failed to save</span>}
        </div>
      </form>

      <form onSubmit={changePassword} className="card space-y-5 self-start p-6">
        <h2 className="font-display text-lg font-semibold text-white">Change password</h2>
        <div>
          <label className="label" htmlFor="cp-current">Current password</label>
          <input id="cp-current" type="password" autoComplete="current-password" className="input" value={currentPw} onChange={(e) => setCurrentPw(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="cp-new">New password</label>
          <input id="cp-new" type="password" autoComplete="new-password" className="input" value={newPw} onChange={(e) => setNewPw(e.target.value)} />
        </div>
        {pwMsg && (
          <p className={`flex items-center gap-2 text-sm ${pwMsg.ok ? 'text-success-400' : 'text-danger-400'}`}>
            {pwMsg.ok ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />} {pwMsg.text}
          </p>
        )}
        <button type="submit" className="btn-secondary">Update password</button>
      </form>
    </div>
  );
}
