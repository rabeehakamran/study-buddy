import { useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../auth/AuthProvider';
import ErrorBanner from '../components/ErrorBanner';
import Mascot from '../pixel/Mascot';

export default function ResetPassword() {
  const { session, finishRecovery } = useAuth();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (password !== confirm) {
      setError("Those passwords don't match.");
      return;
    }
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) setError(error.message);
    else finishRecovery();
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="card w-full max-w-sm p-6">
        <Mascot mood="happy" className="mx-auto mb-3 w-20" />
        <h2 className="text-center text-2xl font-bold text-primary">Pick a new password</h2>

        {!session ? (
          <>
            <p className="mb-5 mt-2 text-center text-sm text-muted">
              This reset link has expired or was already used. Request a new one from the sign-in page.
            </p>
            <button className="btn btn-primary w-full" onClick={finishRecovery}>
              Back to sign in
            </button>
          </>
        ) : (
          <form onSubmit={submit} className="mt-5 flex flex-col gap-3">
            <label className="flex flex-col gap-1 text-sm font-semibold">
              New password
              <input
                className="input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                autoComplete="new-password"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm font-semibold">
              Type it again
              <input
                className="input"
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
                minLength={8}
                autoComplete="new-password"
              />
            </label>
            <ErrorBanner message={error} />
            <button className="btn btn-primary mt-1" disabled={busy}>
              {busy ? 'Saving…' : 'Save password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
