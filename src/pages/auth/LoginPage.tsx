import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Loader2, AlertCircle, LogIn } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useSeo } from '@/hooks/useSeo';
import { AuthShell } from './AuthShell';

export function LoginPage() {
  useSeo({ title: 'Sign in', description: 'Sign in to your XENOPIAS account.' });

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/dashboard';

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      setError(
        error.message === 'Invalid login credentials'
          ? 'Incorrect email or password.'
          : error.message
      );
      setLoading(false);
      return;
    }
    navigate(from, { replace: true });
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to your XENOPIAS account"
      footer={
        <>
          No account yet?{' '}
          <Link to="/signup" className="font-medium text-cyber-400 hover:underline">Create one free</Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-5">
        <div>
          <label className="label" htmlFor="l-email">Email</label>
          <input id="l-email" type="email" required autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <label className="label" htmlFor="l-password">Password</label>
            <Link to="/forgot-password" className="mb-1.5 text-xs text-cyber-400 hover:underline">Forgot password?</Link>
          </div>
          <input id="l-password" type="password" required autoComplete="current-password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
        </div>
        {error && (
          <p className="flex items-center gap-2 rounded-lg border border-danger-500/30 bg-danger-500/10 px-3 py-2 text-sm text-danger-400">
            <AlertCircle className="h-4 w-4 shrink-0" /> {error}
          </p>
        )}
        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
          Sign in
        </button>
      </form>
    </AuthShell>
  );
}
