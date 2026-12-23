import { useEffect, useState, useCallback } from 'react';
import { Loader2, Save, Globe, Twitter, Github, Youtube, Linkedin, MessageCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { AdminPageHeader, logAdminAction } from './AdminLayout';
import type { SiteSettings } from '@/lib/types';

export function AdminSettings() {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabase.from('site_settings').select('*').eq('id', 1).maybeSingle();
    setSettings(data as SiteSettings | null);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setSaved(false);
    const { error } = await supabase
      .from('site_settings')
      .update({
        site_name: settings.site_name,
        logo_url: settings.logo_url,
        contact_email: settings.contact_email,
        telegram_channel_url: settings.telegram_channel_url,
        telegram_group_url: settings.telegram_group_url,
        social_links: settings.social_links ?? {},
        seo_title: settings.seo_title,
        seo_description: settings.seo_description,
      })
      .eq('id', 1);
    setSaving(false);
    if (!error) {
      await logAdminAction('Updated site settings', 'settings', '1');
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    }
  };

  if (loading) return <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-cyber-400" /></div>;
  if (!settings) return <p className="text-sm text-ink-300">Settings row missing.</p>;

  const social = settings.social_links ?? {};

  return (
    <div>
      <AdminPageHeader title="Site settings" description="Website identity, links, SEO and configuration." />
      <form onSubmit={submit} className="max-w-3xl space-y-6">
        <div className="card space-y-5 p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-white"><Globe className="h-5 w-5 text-cyber-400" /> Identity</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="label">Website name</label>
              <input required className="input" value={settings.site_name} onChange={(e) => setSettings({ ...settings, site_name: e.target.value })} />
            </div>
            <div>
              <label className="label">Logo URL (optional)</label>
              <input type="url" className="input" value={settings.logo_url ?? ''} onChange={(e) => setSettings({ ...settings, logo_url: e.target.value || null })} placeholder="https://..." />
            </div>
          </div>
          <div>
            <label className="label">Contact email (admin notifications go here)</label>
            <input type="email" className="input" value={settings.contact_email ?? ''} onChange={(e) => setSettings({ ...settings, contact_email: e.target.value || null })} placeholder="admin@xenopias.com" />
          </div>
        </div>

        <div className="card space-y-5 p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-white"><MessageCircle className="h-5 w-5 text-cyber-400" /> Telegram & social</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="label">Telegram channel</label>
              <input type="url" className="input" value={settings.telegram_channel_url ?? ''} onChange={(e) => setSettings({ ...settings, telegram_channel_url: e.target.value })} />
            </div>
            <div>
              <label className="label">Telegram group</label>
              <input type="url" className="input" value={settings.telegram_group_url ?? ''} onChange={(e) => setSettings({ ...settings, telegram_group_url: e.target.value })} />
            </div>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            {([
              ['twitter', 'X / Twitter URL', Twitter],
              ['github', 'GitHub URL', Github],
              ['youtube', 'YouTube URL', Youtube],
              ['linkedin', 'LinkedIn URL', Linkedin],
            ] as const).map(([key, label, Icon]) => (
              <div key={key}>
                <label className="label flex items-center gap-1.5"><Icon className="h-3.5 w-3.5" /> {label}</label>
                <input
                  type="url"
                  className="input"
                  value={(social as Record<string, string | undefined>)[key] ?? ''}
                  onChange={(e) => setSettings({ ...settings, social_links: { ...social, [key]: e.target.value || undefined } })}
                  placeholder="https://..."
                />
              </div>
            ))}
          </div>
        </div>

        <div className="card space-y-5 p-6">
          <h2 className="font-display text-lg font-semibold text-white">SEO</h2>
          <div>
            <label className="label">Default page title</label>
            <input className="input" value={settings.seo_title ?? ''} onChange={(e) => setSettings({ ...settings, seo_title: e.target.value })} />
          </div>
          <div>
            <label className="label">Default meta description</label>
            <textarea rows={2} className="input resize-y" value={settings.seo_description ?? ''} onChange={(e) => setSettings({ ...settings, seo_description: e.target.value })} />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save settings
          </button>
          {saved && <span className="text-sm text-success-400">Saved.</span>}
        </div>
      </form>
    </div>
  );
}
