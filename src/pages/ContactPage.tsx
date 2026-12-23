import { useState } from 'react';
import { Mail, MapPin, Send, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useSeo } from '@/hooks/useSeo';
import { PageHero } from '@/components/ui';

export function ContactPage() {
  useSeo({
    title: 'Contact Us',
    description: 'Get in touch with the XENOPIAS team: questions, feedback, partnership proposals and support requests.',
  });

  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const [newsEmail, setNewsEmail] = useState('');
  const [newsStatus, setNewsStatus] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('sending');
    setErrorMsg('');
    const { error } = await supabase.from('contact_messages').insert({
      name: form.name.trim(),
      email: form.email.trim(),
      subject: form.subject.trim(),
      message: form.message.trim(),
    });
    if (error) {
      setErrorMsg(error.message);
      setStatus('error');
      return;
    }
    // Fire-and-forget admin notification via the server function.
    fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/contact-webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ record: { name: form.name.trim(), email: form.email.trim(), subject: form.subject.trim(), message: form.message.trim() } }),
    }).catch(() => {});
    setStatus('sent');
    setForm({ name: '', email: '', subject: '', message: '' });
  };

  const subscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewsStatus('sending');
    const { error } = await supabase
      .from('newsletter_subscribers')
      .upsert({ email: newsEmail.trim().toLowerCase(), status: 'subscribed', unsubscribed_at: null }, { onConflict: 'email' });
    setNewsStatus(error ? 'error' : 'done');
  };

  return (
    <div>
      <PageHero
        kicker="Contact"
        title="Talk to the team"
        description="Questions, feedback, partnership ideas or a security concern - we read every message."
      />

      <section className="py-14 sm:py-16">
        <div className="container-x grid gap-10 lg:grid-cols-5">
          {/* Info + newsletter */}
          <div className="space-y-6 lg:col-span-2">
            <div className="card p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-cyber-500/30 bg-cyber-500/10">
                  <Mail className="h-5 w-5 text-cyber-400" />
                </span>
                <div>
                  <h3 className="font-display font-semibold text-white">Email</h3>
                  <p className="text-sm text-ink-300">Reach us directly through the contact form - replies come from our official address.</p>
                </div>
              </div>
            </div>
            <div className="card p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-cyber-500/30 bg-cyber-500/10">
                  <Send className="h-5 w-5 text-cyber-400" />
                </span>
                <div>
                  <h3 className="font-display font-semibold text-white">Telegram</h3>
                  <p className="text-sm text-ink-300">Fastest response often comes from the community group.</p>
                </div>
              </div>
              <div className="mt-4 flex gap-3">
                <a href="https://t.me/xenopias" target="_blank" rel="noopener noreferrer" className="btn-secondary flex-1">Channel</a>
                <a href="https://t.me/xenopias_group" target="_blank" rel="noopener noreferrer" className="btn-secondary flex-1">Group</a>
              </div>
            </div>

            <div className="card p-6">
              <h3 className="font-display font-semibold text-white">Newsletter</h3>
              <p className="mt-1.5 text-sm text-ink-300">
                Monthly security digest: new articles, tools and events. Unsubscribe anytime.
              </p>
              {newsStatus === 'done' ? (
                <p className="mt-4 flex items-center gap-2 text-sm text-success-400">
                  <CheckCircle2 className="h-4 w-4" /> Subscribed. Welcome aboard!
                </p>
              ) : (
                <form onSubmit={subscribe} className="mt-4 flex gap-2">
                  <input
                    type="email"
                    required
                    value={newsEmail}
                    onChange={(e) => setNewsEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="input flex-1"
                  />
                  <button type="submit" disabled={newsStatus === 'sending'} className="btn-primary shrink-0">
                    {newsStatus === 'sending' ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Join'}
                  </button>
                </form>
              )}
              {newsStatus === 'error' && (
                <p className="mt-2 flex items-center gap-1.5 text-sm text-danger-400">
                  <AlertCircle className="h-4 w-4" /> Could not subscribe - try again.
                </p>
              )}
            </div>
          </div>

          {/* Form */}
          <div className="lg:col-span-3">
            <div className="card p-6 sm:p-8">
              {status === 'sent' ? (
                <div className="flex flex-col items-center gap-3 py-12 text-center">
                  <CheckCircle2 className="h-12 w-12 text-success-400" />
                  <h3 className="font-display text-xl font-semibold text-white">Message sent</h3>
                  <p className="max-w-sm text-sm text-ink-300">
                    Thanks for reaching out. We will reply to your email as soon as possible.
                  </p>
                  <button onClick={() => setStatus('idle')} className="btn-secondary mt-2">Send another</button>
                </div>
              ) : (
                <form onSubmit={submit} className="space-y-5">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label className="label" htmlFor="c-name">Name</label>
                      <input id="c-name" required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your name" />
                    </div>
                    <div>
                      <label className="label" htmlFor="c-email">Email</label>
                      <input id="c-email" type="email" required className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" />
                    </div>
                  </div>
                  <div>
                    <label className="label" htmlFor="c-subject">Subject</label>
                    <input id="c-subject" required className="input" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="What is this about?" />
                  </div>
                  <div>
                    <label className="label" htmlFor="c-message">Message</label>
                    <textarea id="c-message" required rows={6} className="input resize-y" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Tell us more..." />
                  </div>
                  {status === 'error' && (
                    <p className="flex items-center gap-2 text-sm text-danger-400">
                      <AlertCircle className="h-4 w-4" /> {errorMsg || 'Something went wrong. Please try again.'}
                    </p>
                  )}
                  <button type="submit" disabled={status === 'sending'} className="btn-primary w-full sm:w-auto">
                    {status === 'sending' ? (
                      <><Loader2 className="h-4 w-4 animate-spin" /> Sending...</>
                    ) : (
                      <><Send className="h-4 w-4" /> Send message</>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
