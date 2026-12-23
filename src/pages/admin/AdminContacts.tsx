import { useEffect, useState } from 'react';
import { Loader2, Reply, MailCheck, X, Send } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { AdminPageHeader, logAdminAction } from './AdminLayout';
import type { ContactMessage } from '@/lib/types';

export function AdminContacts() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ContactMessage[] | null>(null);
  const [replying, setReplying] = useState<ContactMessage | null>(null);
  const [filter, setFilter] = useState<'all' | 'new' | 'read' | 'replied'>('all');

  const load = async () => {
    const { data } = await supabase
      .from('contact_messages')
      .select('*')
      .order('created_at', { ascending: false });
    setMessages((data as ContactMessage[]) ?? []);
  };

  useEffect(() => { load(); }, []);

  const markRead = async (m: ContactMessage) => {
    if (m.status !== 'new') return;
    await supabase.from('contact_messages').update({ status: 'read' }).eq('id', m.id);
    setMessages((prev) => prev?.map((p) => (p.id === m.id ? { ...p, status: 'read' } : p)) ?? null);
  };

  const filtered = (messages ?? []).filter((m) => filter === 'all' || m.status === filter);

  return (
    <div>
      <AdminPageHeader title="Contact messages" description="Incoming enquiries from the contact form." />

      <div className="mb-5 flex gap-2">
        {(['all', 'new', 'read', 'replied'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium capitalize ${
              filter === f ? 'border-cyber-500/50 bg-cyber-500/15 text-cyber-400' : 'border-ink-600 text-ink-300'
            }`}
          >
            {f} {f === 'new' && messages ? `(${messages.filter((m) => m.status === 'new').length})` : ''}
          </button>
        ))}
      </div>

      {messages === null ? (
        <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-cyber-400" /></div>
      ) : filtered.length === 0 ? (
        <p className="py-8 text-center text-sm text-ink-300">No messages in this view.</p>
      ) : (
        <div className="space-y-4">
          {filtered.map((m) => (
            <div key={m.id} className="card p-5" onClick={() => markRead(m)}>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-white">{m.subject}</p>
                    <span className={m.status === 'new' ? 'badge-warning' : m.status === 'replied' ? 'badge-success' : 'badge-cyber'}>{m.status}</span>
                  </div>
                  <p className="mt-1 font-mono text-xs text-ink-400">
                    {m.name} &lt;{m.email}&gt; · {new Date(m.created_at).toLocaleString()}
                  </p>
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-ink-200">{m.message}</p>
                </div>
                <button onClick={(e) => { e.stopPropagation(); setReplying(m); }} className="btn-secondary shrink-0">
                  <Reply className="h-4 w-4" /> Reply
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {replying && user && (
        <ReplyModal
          message={replying}
          senderId={user.id}
          onClose={() => setReplying(null)}
          onSent={async () => {
            setReplying(null);
            await supabase.from('contact_messages').update({ status: 'replied' }).eq('id', replying.id);
            await logAdminAction('Replied to contact message', 'contact_message', replying.id, { email: replying.email });
            await load();
          }}
        />
      )}
    </div>
  );
}

function ReplyModal({ message, senderId, onClose, onSent }: {
  message: ContactMessage;
  senderId: string;
  onClose: () => void;
  onSent: () => Promise<void>;
}) {
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError('');
    try {
      const fnUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-email`;
      const res = await fetch(fnUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          to: message.email,
          subject: `Re: ${message.subject}`,
          body,
          senderId,
          kind: 'contact-reply',
          inReplyToId: message.id,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.error) {
        setError(
          json.setupRequired
            ? 'The email provider is not configured yet. Add the RESEND_API_KEY and ADMIN_EMAIL secrets, then try again.'
            : json.error || `Request failed (${res.status})`
        );
        return;
      }
      if (json.queued) {
        setError('Message queued: the email provider is not configured yet, so this reply was not delivered. Configure RESEND_API_KEY and ADMIN_EMAIL to enable sending.');
        return;
      }
      await onSent();
    } catch {
      setError('Network error while sending. Try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <form onClick={(e) => e.stopPropagation()} onSubmit={send} className="card w-full max-w-lg space-y-4 p-6 sm:p-8">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-white"><MailCheck className="h-5 w-5 text-cyber-400" /> Reply</h3>
          <button type="button" onClick={onClose} className="rounded-md p-1.5 text-ink-300 hover:bg-ink-800"><X className="h-5 w-5" /></button>
        </div>
        <p className="font-mono text-xs text-ink-400">To: {message.email} · Re: {message.subject}</p>
        <textarea required rows={7} className="input resize-y" value={body} onChange={(e) => setBody(e.target.value)} placeholder="Your reply..." />
        {error && <p className="rounded-lg border border-warning-500/30 bg-warning-500/10 px-3 py-2 text-sm text-warning-400">{error}</p>}
        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={sending} className="btn-primary">{sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Send reply</button>
        </div>
      </form>
    </div>
  );
}
