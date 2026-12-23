import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, AlertCircle, Mail, CheckCircle2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useSeo } from '@/hooks/useSeo';
import { AuthShell } from './AuthShell';

export function ForgotPasswordPage() {
  useSeo({ title: 'Forgot password', description: 'Reset your XENOPIAS account password.' });

  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (error) {
      setError(error.message);
      return;
    }
    setSent(true);
  };

  return (
    <AuthShell
      title="Reset your password"
      subtitle="We will email you a secure reset link"
      footer={<Link to="/login" className="font-medium text-cyber-400 hover:underline">Back to sign in</Link>}
    >
      {sent ? (
        <div className="flex flex-col items-center gap-3 text-center">
          <CheckCircle2 className="h-12 w-12 text-success-400" />
          <p className="text-sm leading-relaxed text-ink-300">
            If an account exists for <span className="text-white">{email}</span>, a password reset
            link is on its way. Check your inbox (and spam folder).
          </p>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          <div>
            <label className="label" htmlFor="f-email">Email</label>
            <input id="f-email" type="email" required autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </div>
          {error && (
            <p className="flex items-center gap-2 rounded-lg border border-danger-500/30 bg-danger-500/10 px-3 py-2 text-sm text-danger-400">
              <AlertCircle className="h-4 w-4 shrink-0" /> {error}
            </p>
          )}
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
            Send reset link
          </button>
        </form>
      )}
    </AuthShell>
  );
}
