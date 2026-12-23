import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Loader2, X, Power } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { AdminPageHeader, logAdminAction } from './AdminLayout';
import type { TelegramBot, SiteSettings } from '@/lib/types';

export function AdminTelegram() {
  const [bots, setBots] = useState<TelegramBot[] | null>(null);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [editing, setEditing] = useState<Partial<TelegramBot> | null>(null);

  const load = async () => {
    const [b, s] = await Promise.all([
      supabase.from('telegram_bots').select('*').order('created_at', { ascending: false }),
      supabase.from('site_settings').select('*').eq('id', 1).maybeSingle(),
    ]);
    setBots((b.data as TelegramBot[]) ?? []);
    setSettings(s.data as SiteSettings | null);
  };

  useEffect(() => { load(); }, []);

  const toggleEnabled = async (b: TelegramBot) => {
    const { error } = await supabase.from('telegram_bots').update({ enabled: !b.enabled }).eq('id', b.id);
    if (!error) {
      await logAdminAction(b.enabled ? 'Disabled bot' : 'Enabled bot', 'telegram_bot', b.id, { name: b.name });
      setBots((prev) => prev?.map((p) => (p.id === b.id ? { ...p, enabled: !b.enabled } : p)) ?? null);
    }
  };

  const remove = async (b: TelegramBot) => {
    if (!confirm(`Delete bot "${b.name}"? This cannot be undone.`)) return;
    await supabase.from('telegram_bots').delete().eq('id', b.id);
    await logAdminAction('Deleted bot', 'telegram_bot', b.id, { name: b.name });
    setBots((prev) => prev?.filter((p) => p.id !== b.id) ?? null);
  };

  const saveLinks = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    await supabase
      .from('site_settings')
      .update({
        telegram_channel_url: settings.telegram_channel_url,
        telegram_group_url: settings.telegram_group_url,
      })
      .eq('id', 1);
    await logAdminAction('Updated Telegram links', 'settings', '1');
    alert('Telegram links updated.');
  };

  return (
    <div>
      <AdminPageHeader
        title="Telegram management"
        description="Manage bots, deep links and the official channel/group URLs."
        action={<button onClick={() => setEditing({ enabled: true, features: [] })} className="btn-primary"><Plus className="h-4 w-4" /> Add bot</button>}
      />

      {/* Channel/group links */}
      <form onSubmit={saveLinks} className="card mb-8 grid gap-5 p-6 sm:grid-cols-2">
        <div>
          <label className="label">Channel URL</label>
          <input required type="url" className="input" value={settings?.telegram_channel_url ?? ''} onChange={(e) => setSettings((s) => s ? { ...s, telegram_channel_url: e.target.value } : s)} />
        </div>
        <div>
          <label className="label">Group URL</label>
          <input required type="url" className="input" value={settings?.telegram_group_url ?? ''} onChange={(e) => setSettings((s) => s ? { ...s, telegram_group_url: e.target.value } : s)} />
        </div>
        <div className="sm:col-span-2">
          <button type="submit" className="btn-primary">Save links</button>
        </div>
      </form>

      {bots === null ? (
        <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-cyber-400" /></div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {bots.map((b) => (
            <div key={b.id} className={`card flex flex-col p-6 ${!b.enabled ? 'opacity-60' : ''}`}>
              <div className="flex items-start justify-between gap-3">
                {b.avatar_url ? (
                  <img src={b.avatar_url} alt={b.name} className="h-11 w-11 rounded-full border border-ink-600 object-cover" />
                ) : (
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-cyber-500/15 font-display font-bold text-cyber-400">
                    {b.name[0]?.toUpperCase()}
                  </span>
                )}
                <span className={b.enabled ? 'badge-success' : 'badge-danger'}>{b.enabled ? 'active' : 'disabled'}</span>
              </div>
              <h3 className="mt-3 font-display font-semibold text-white">{b.name}</h3>
              <p className="font-mono text-xs text-cyber-400">@{b.username}</p>
              <p className="mt-2 flex-1 text-sm text-ink-300">{b.description}</p>
              <div className="mt-4 flex justify-end gap-1.5 border-t border-ink-800 pt-4">
                <button onClick={() => toggleEnabled(b)} title={b.enabled ? 'Disable' : 'Enable'} className="rounded-md p-2 text-warning-400 hover:bg-ink-800"><Power className="h-4 w-4" /></button>
                <button onClick={() => setEditing(b)} title="Edit" className="rounded-md p-2 text-ink-300 hover:bg-ink-800"><Pencil className="h-4 w-4" /></button>
                <button onClick={() => remove(b)} title="Delete" className="rounded-md p-2 text-danger-400 hover:bg-ink-800"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
          ))}
          {bots.length === 0 && <p className="text-sm text-ink-300">No bots yet - add the first one.</p>}
        </div>
      )}

      {editing && (
        <BotEditor
          bot={editing}
          onClose={() => setEditing(null)}
          onSaved={async () => { setEditing(null); await load(); }}
        />
      )}
    </div>
  );
}

function BotEditor({ bot, onClose, onSaved }: { bot: Partial<TelegramBot>; onClose: () => void; onSaved: () => Promise<void> }) {
  const isNew = !bot.id;
  const [form, setForm] = useState({
    name: bot.name ?? '',
    username: bot.username?.replace(/^@/, '') ?? '',
    description: bot.description ?? '',
    avatar_url: bot.avatar_url ?? '',
    category: bot.category ?? '',
    featuresInput: (bot.features ?? []).join(', '),
    enabled: bot.enabled ?? true,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    const payload = {
      name: form.name.trim(),
      username: form.username.trim().replace(/^https?:\/\/t\.me\//, '').replace(/^@/, ''),
      description: form.description.trim() || null,
      avatar_url: form.avatar_url.trim() || null,
      category: form.category.trim() || null,
      features: form.featuresInput.split(',').map((f) => f.trim()).filter(Boolean),
      enabled: form.enabled,
    };
    const { error } = isNew
      ? await supabase.from('telegram_bots').insert(payload)
      : await supabase.from('telegram_bots').update(payload).eq('id', bot.id);
    setSaving(false);
    if (error) { setError(error.message); return; }
    await logAdminAction(isNew ? 'Added bot' : 'Updated bot', 'telegram_bot', bot.id, { name: payload.name });
    await onSaved();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4" onClick={onClose}>
      <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="card my-8 w-full max-w-lg space-y-5 p-6 sm:p-8">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-white">{isNew ? 'Add bot' : 'Edit bot'}</h2>
          <button type="button" onClick={onClose} className="rounded-md p-1.5 text-ink-300 hover:bg-ink-800"><X className="h-5 w-5" /></button>
        </div>
        <div>
          <label className="label">Bot name</label>
          <input required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </div>
        <div>
          <label className="label">Username (deep link is built as https://t.me/username)</label>
          <input required className="input font-mono" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} placeholder="my_bot or t.me/my_bot" />
        </div>
        <div>
          <label className="label">Description</label>
          <textarea rows={3} className="input resize-y" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </div>
        <div>
          <label className="label">Profile image URL</label>
          <input type="url" className="input" value={form.avatar_url} onChange={(e) => setForm({ ...form, avatar_url: e.target.value })} placeholder="https://..." />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="label">Category</label>
            <input className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Utility, OSINT..." />
          </div>
          <label className="flex items-end gap-3 pb-2.5">
            <input type="checkbox" checked={form.enabled} onChange={(e) => setForm({ ...form, enabled: e.target.checked })} className="h-4 w-4 accent-cyan-500" />
            <span className="text-sm text-ink-200">Active (visible publicly)</span>
          </label>
        </div>
        <div>
          <label className="label">Features (comma separated)</label>
          <input className="input" value={form.featuresInput} onChange={(e) => setForm({ ...form, featuresInput: e.target.value })} placeholder="News feeds, Alerts, Search" />
        </div>
        {error && <p className="text-sm text-danger-400">{error}</p>}
        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={saving} className="btn-primary">{saving && <Loader2 className="h-4 w-4 animate-spin" />} Save bot</button>
        </div>
      </form>
    </div>
  );
}
