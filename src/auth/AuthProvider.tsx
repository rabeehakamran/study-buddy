import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

type AuthState = {
  session: Session | null;
  loading: boolean;
  /** True when the user arrived via a password-reset email and still needs to pick a new password. */
  recovering: boolean;
  finishRecovery: () => void;
};

const AuthContext = createContext<AuthState>({
  session: null,
  loading: true,
  recovering: false,
  finishRecovery: () => {},
});

// The reset email links back to "/?reset=1" (see Login.tsx), so we can spot it
// even if Supabase's PASSWORD_RECOVERY event fired before we subscribed.
function urlSaysRecovery() {
  return new URLSearchParams(window.location.search).has('reset') || window.location.hash.includes('type=recovery');
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [recovering, setRecovering] = useState(urlSaysRecovery);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === 'PASSWORD_RECOVERY') setRecovering(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  function finishRecovery() {
    setRecovering(false);
    window.history.replaceState(null, '', window.location.pathname);
  }

  return (
    <AuthContext.Provider value={{ session, loading, recovering, finishRecovery }}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

export function displayName(session: Session | null): string {
  const meta = session?.user.user_metadata as { display_name?: string } | undefined;
  return meta?.display_name?.trim() || session?.user.email?.split('@')[0] || 'there';
}
