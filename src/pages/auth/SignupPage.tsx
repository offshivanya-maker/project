import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, AlertCircle, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useSeo } from '@/hooks/useSeo';
import { AuthShell } from './AuthShell';

export function SignupPage() {
  useSeo({ title: 'Create account', description: 'Create your free XENOPIAS account and join the cybersecurity community.' });

  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const passwordScore = (() => {
    let score = 0;
    if (form.password.length >= 8) score++;
    if (/[A-Z]/.test(form.password)) score++;
    if (/[0-9]/.test(form.password)) score++;
    if (/[^A-Za-z0-9]/.test(form.password)) score++;
    return score;
  })();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordScore < 2) {
      setError('Password is too weak - use at least 8 characters with letters and numbers.');
      return;
    }
    setLoading(true);
    setError('');
    const { data, error } = await supabase.auth.signUp({
      email: form.email.trim(),
      password: form.password,
      options: { data: { full_name: form.name.trim() } },
    });
    if (error) {
      setError(
        error.message.includes('already registered')
          ? 'An account with this email already exists. Try signing in.'
          : error.message
      );
      setLoading(false);
      return;
    }
    if (data.session) {
      navigate('/dashboard', { replace: true });
      return;
    }
    setDone(true);
    setLoading(false);
  };

  if (done) {
    return (
      <AuthShell title="Check your inbox" subtitle="One more step to activate your account">
        <div className="flex flex-col items-center gap-3 text-center">
          <CheckCircle2 className="h-12 w-12 text-success-400" />
          <p className="text-sm leading-relaxed text-ink-300">
            We sent a confirmation link to <span className="text-white">{form.email}</span>.
            Click it to verify your email, then sign in.
          </p>
          <Link to="/login" className="btn-primary mt-2">Go to sign in</Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Free forever. Join the XENOPIAS ecosystem."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-cyber-400 hover:underline">Sign in</Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-5">
        <div>
          <label className="label" htmlFor="s-name">Name</label>
          <input id="s-name" required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your name" />
        </div>
        <div>
          <label className="label" htmlFor="s-email">Email</label>
          <input id="s-email" type="email" required autoComplete="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" />
        </div>
        <div>
          <label className="label" htmlFor="s-password">Password</label>
          <input id="s-password" type="password" required autoComplete="new-password" className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="At least 8 characters" />
          {form.password && (
            <div className="mt-2 flex gap-1">
              {[1, 2, 3, 4].map((i) => (
                <span key={i} className={`h-1 flex-1 rounded-full ${passwordScore >= i ? (passwordScore <= 2 ? 'bg-warning-500' : 'bg-success-500') : 'bg-ink-600'}`} />
              ))}
            </div>
          )}
        </div>
        <p className="flex items-start gap-2 text-xs leading-relaxed text-ink-400">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyber-400" />
          By creating an account you agree to our{' '}
          <Link to="/terms" className="text-cyber-400 hover:underline">Terms</Link> and{' '}
          <Link to="/privacy" className="text-cyber-400 hover:underline">Privacy Policy</Link>.
        </p>
        {error && (
          <p className="flex items-center gap-2 rounded-lg border border-danger-500/30 bg-danger-500/10 px-3 py-2 text-sm text-danger-400">
            <AlertCircle className="h-4 w-4 shrink-0" /> {error}
          </p>
        )}
        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
          Create account
        </button>
      </form>
    </AuthShell>
  );
}
