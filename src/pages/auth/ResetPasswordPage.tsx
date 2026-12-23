import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, AlertCircle, KeyRound, CheckCircle2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useSeo } from '@/hooks/useSeo';
import { AuthShell } from './AuthShell';

export function ResetPasswordPage() {
  useSeo({ title: 'Set new password', description: 'Choose a new password for your XENOPIAS account.' });

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setLoading(true);
    setError('');
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) {
      setError(error.message.includes('session') ? 'This reset link has expired. Request a new one.' : error.message);
      return;
    }
    setDone(true);
    setTimeout(() => navigate('/dashboard', { replace: true }), 1500);
  };

  return (
    <AuthShell title="Set a new password" subtitle="Choose something strong and unique">
      {done ? (
        <div className="flex flex-col items-center gap-3 text-center">
          <CheckCircle2 className="h-12 w-12 text-success-400" />
          <p className="text-sm text-ink-300">Password updated. Taking you to your dashboard...</p>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          <div>
            <label className="label" htmlFor="r-password">New password</label>
            <input id="r-password" type="password" required autoComplete="new-password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" />
          </div>
          <div>
            <label className="label" htmlFor="r-confirm">Confirm password</label>
            <input id="r-confirm" type="password" required autoComplete="new-password" className="input" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Repeat it" />
          </div>
          {error && (
            <p className="flex items-center gap-2 rounded-lg border border-danger-500/30 bg-danger-500/10 px-3 py-2 text-sm text-danger-400">
              <AlertCircle className="h-4 w-4 shrink-0" /> {error}
            </p>
          )}
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
            Update password
          </button>
          <p className="text-center text-xs text-ink-400">
            Arrived here without a reset link?{' '}
            <Link to="/forgot-password" className="text-cyber-400 hover:underline">Request one</Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
