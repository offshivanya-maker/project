import { useEffect, useState } from 'react';
import { Loader2, Send, Trash2, Users } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { AdminPageHeader, logAdminAction } from './AdminLayout';
import type { NewsletterSubscriber } from '@/lib/types';

export function AdminEmail() {
  const { user } = useAuth();
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[] | null>(null);
  const [mode, setMode] = useState<'single' | 'broadcast'>('single');
  const [to, setTo] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  const load = async () => {
    const { data } = await supabase.from('newsletter_subscribers').select('*').order('subscribed_at', { ascending: false });
    setSubscribers((data as NewsletterSubscriber[]) ?? []);
  };

  useEffect(() => { load(); }, []);

  const activeCount = (subscribers ?? []).filter((s) => s.status === 'subscribed').length;

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setResult(null);
    try {
      const fnUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-email`;
      const res = await fetch(fnUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(
          mode === 'single'
            ? { to: to.trim(), subject, body, senderId: user?.id, kind: 'single' }
            : { subject, body, senderId: user?.id, kind: 'broadcast' }
        ),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.error) {
        setResult({ ok: false, text: json.setupRequired ? 'Email provider not configured. Add RESEND_API_KEY and ADMIN_EMAIL secrets first.' : json.error || `Request failed (${res.status})` });
        return;
      }
      if (json.queued) {
        setResult({ ok: false, text: `Not delivered: email provider is not configured. ${json.queued === 'broadcast' ? `${activeCount} subscriber(s) opted in.` : ''} Configure RESEND_API_KEY to enable delivery.` });
        return;
      }
      setResult({ ok: true, text: json.recipients != null ? `Announcement sent to ${json.recipients} subscriber(s).` : 'Email sent.' });
      await logAdminAction(mode === 'broadcast' ? 'Sent newsletter announcement' : 'Sent email', 'email', undefined, { subject });
      setSubject(''); setBody(''); setTo('');
    } catch {
      setResult({ ok: false, text: 'Network error while sending. Try again.' });
    } finally {
      setSending(false);
    }
  };

  const removeSubscriber = async (s: NewsletterSubscriber) => {
    if (!confirm(`Remove ${s.email} from the mailing list?`)) return;
    await supabase.from('newsletter_subscribers').delete().eq('id', s.id);
    setSubscribers((prev) => prev?.filter((p) => p.id !== s.id) ?? null);
  };

  return (
    <div>
      <AdminPageHeader title="Email management" description="Send emails to users, reply to enquiries and manage the newsletter." />

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <div className="card p-6">
            <div className="mb-5 flex gap-2">
              {(['single', 'broadcast'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className={`rounded-lg border px-4 py-1.5 text-sm font-medium ${
                    mode === m ? 'border-cyber-500/50 bg-cyber-500/15 text-cyber-400' : 'border-ink-600 text-ink-300'
                  }`}
                >
                  {m === 'single' ? 'Send to one user' : 'Newsletter announcement'}
                </button>
              ))}
            </div>

            <form onSubmit={send} className="space-y-5">
              {mode === 'single' && (
                <div>
                  <label className="label">To (email address)</label>
                  <input required type="email" className="input" value={to} onChange={(e) => setTo(e.target.value)} placeholder="user@example.com" />
                </div>
              )}
              {mode === 'broadcast' && (
                <p className="rounded-lg border border-cyber-500/30 bg-cyber-500/10 px-3 py-2 text-sm text-ink-200">
                  This goes to all <span className="font-bold text-cyber-400">{activeCount}</span> opted-in subscriber(s) only.
                </p>
              )}
              <div>
                <label className="label">Subject</label>
                <input required className="input" value={subject} onChange={(e) => setSubject(e.target.value)} />
              </div>
              <div>
                <label className="label">Message</label>
                <textarea required rows={8} className="input resize-y" value={body} onChange={(e) => setBody(e.target.value)} />
              </div>
              {result && (
                <p className={`rounded-lg border px-3 py-2 text-sm ${result.ok ? 'border-success-500/30 bg-success-500/10 text-success-400' : 'border-warning-500/30 bg-warning-500/10 text-warning-400'}`}>
                  {result.text}
                </p>
              )}
              <button type="submit" disabled={sending} className="btn-primary">
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Send
              </button>
            </form>
          </div>

          <div className="card mt-6 p-5">
            <h3 className="text-sm font-medium text-white">Email infrastructure status</h3>
            <ul className="mt-3 space-y-2 text-sm text-ink-300">
              <li>• Outgoing email is delivered through the send-email server function using the Resend API.</li>
              <li>• Until the RESEND_API_KEY secret is configured, sends are accepted and clearly reported as not delivered.</li>
              <li>• Inbound email replies require an inbound webhook configured at your email provider pointing at the email-webhook function. Until then, incoming messages appear only via the contact form.</li>
            </ul>
          </div>
        </div>

        <div className="card self-start p-6 lg:col-span-2">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-white">
            <Users className="h-5 w-5 text-cyber-400" /> Subscribers ({activeCount})
          </h2>
          {subscribers === null ? (
            <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-cyber-400" /></div>
          ) : subscribers.length === 0 ? (
            <p className="mt-3 text-sm text-ink-300">No subscribers yet.</p>
          ) : (
            <ul className="mt-4 max-h-96 space-y-2 overflow-y-auto">
              {subscribers.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 hover:bg-ink-800/70">
                  <div className="min-w-0">
                    <p className="truncate font-mono text-xs text-ink-100">{s.email}</p>
                    <p className="text-[10px] text-ink-400">
                      {s.status === 'subscribed' ? `since ${new Date(s.subscribed_at).toLocaleDateString()}` : 'unsubscribed'}
                    </p>
                  </div>
                  <button onClick={() => removeSubscriber(s)} className="rounded-md p-1.5 text-danger-400 hover:bg-ink-800" title="Remove"><Trash2 className="h-3.5 w-3.5" /></button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
