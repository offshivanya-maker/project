import { useEffect, useState } from 'react';
import { Search, Trash2, ShieldCheck, ShieldOff, UserCheck, UserX, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { AdminPageHeader, logAdminAction } from './AdminLayout';
import type { Profile } from '@/lib/types';

export function AdminUsers() {
  const { profile: me } = useAuth();
  const [users, setUsers] = useState<Profile[] | null>(null);
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'user' | 'admin'>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Profile | null>(null);

  const load = async () => {
    const { data } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
    setUsers((data as Profile[]) ?? []);
  };

  useEffect(() => { load(); }, []);

  const filtered = (users ?? []).filter((u) => {
    const q = query.toLowerCase();
    const matchQ = !q || (u.full_name ?? '').toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    const matchR = roleFilter === 'all' || u.role === roleFilter;
    return matchQ && matchR;
  });

  const setStatus = async (u: Profile, status: 'active' | 'suspended') => {
    setBusyId(u.id);
    const { error } = await supabase.from('profiles').update({ status }).eq('id', u.id);
    if (!error) {
      await logAdminAction(status === 'active' ? 'Activated account' : 'Suspended account', 'profile', u.id, { email: u.email });
      setUsers((prev) => prev?.map((p) => (p.id === u.id ? { ...p, status } : p)) ?? null);
    }
    setBusyId(null);
  };

  const setRole = async (u: Profile, role: 'user' | 'admin') => {
    setBusyId(u.id);
    const { error } = await supabase.from('profiles').update({ role }).eq('id', u.id);
    if (!error) {
      await logAdminAction(role === 'admin' ? 'Granted admin role' : 'Revoked admin role', 'profile', u.id, { email: u.email });
      setUsers((prev) => prev?.map((p) => (p.id === u.id ? { ...p, role } : p)) ?? null);
    }
    setBusyId(null);
  };

  const remove = async (u: Profile) => {
    setBusyId(u.id);
    await logAdminAction('Deleted user (profile row)', 'profile', u.id, { email: u.email });
    // Auth user deletion requires the service role; the profile row is removed here
    // and the auth user should be deleted via the Supabase dashboard or a service-role call.
    await supabase.from('profiles').delete().eq('id', u.id);
    setUsers((prev) => prev?.filter((p) => p.id !== u.id) ?? null);
    setConfirmDelete(null);
    setBusyId(null);
  };

  return (
    <div>
      <AdminPageHeader title="User management" description="Search, review and manage platform accounts." />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input className="input pl-9" placeholder="Search name or email..." value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <div className="flex gap-2">
          {(['all', 'user', 'admin'] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRoleFilter(r)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium capitalize ${
                roleFilter === r ? 'border-cyber-500/50 bg-cyber-500/15 text-cyber-400' : 'border-ink-600 text-ink-300'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {users === null ? (
        <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-cyber-400" /></div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-ink-700 text-left text-xs uppercase tracking-wider text-ink-400">
                <th className="px-5 py-3 font-medium">User</th>
                <th className="px-5 py-3 font-medium">Role</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Joined</th>
                <th className="px-5 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => (
                <tr key={u.id} className="border-b border-ink-800 last:border-0">
                  <td className="px-5 py-3.5">
                    <p className="font-medium text-ink-100">{u.full_name ?? '—'}</p>
                    <p className="font-mono text-xs text-ink-400">{u.email}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={u.role === 'admin' ? 'badge-cyber' : 'badge'}>{u.role}</span>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={u.status === 'active' ? 'badge-success' : 'badge-danger'}>{u.status}</span>
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-ink-400">{new Date(u.created_at).toLocaleDateString()}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center justify-end gap-1.5">
                      {busyId === u.id ? (
                        <Loader2 className="h-4 w-4 animate-spin text-cyber-400" />
                      ) : (
                        <>
                          {u.status === 'active' ? (
                            <button title="Suspend" onClick={() => setStatus(u, 'suspended')} disabled={u.id === me?.id} className="rounded-md p-1.5 text-warning-400 hover:bg-ink-800 disabled:opacity-30">
                              <UserX className="h-4 w-4" />
                            </button>
                          ) : (
                            <button title="Activate" onClick={() => setStatus(u, 'active')} disabled={u.id === me?.id} className="rounded-md p-1.5 text-success-400 hover:bg-ink-800 disabled:opacity-30">
                              <UserCheck className="h-4 w-4" />
                            </button>
                          )}
                          {u.role === 'admin' ? (
                            <button title="Revoke admin" onClick={() => setRole(u, 'user')} disabled={u.id === me?.id} className="rounded-md p-1.5 text-ink-300 hover:bg-ink-800 disabled:opacity-30">
                              <ShieldOff className="h-4 w-4" />
                            </button>
                          ) : (
                            <button title="Make admin" onClick={() => setRole(u, 'admin')} disabled={u.id === me?.id} className="rounded-md p-1.5 text-cyber-400 hover:bg-ink-800 disabled:opacity-30">
                              <ShieldCheck className="h-4 w-4" />
                            </button>
                          )}
                          <button title="Delete" onClick={() => setConfirmDelete(u)} disabled={u.id === me?.id} className="rounded-md p-1.5 text-danger-400 hover:bg-ink-800 disabled:opacity-30">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && <p className="px-5 py-8 text-center text-sm text-ink-300">No users match your filters.</p>}
        </div>
      )}

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setConfirmDelete(null)}>
          <div className="card w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display text-lg font-semibold text-white">Delete user?</h3>
            <p className="mt-2 text-sm text-ink-300">
              This removes <span className="text-white">{confirmDelete.email}</span>'s profile from the platform.
              Their sign-in should also be removed from the authentication console.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setConfirmDelete(null)} className="btn-secondary">Cancel</button>
              <button onClick={() => remove(confirmDelete)} disabled={busyId === confirmDelete.id} className="btn-danger">
                {busyId === confirmDelete.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />} Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
