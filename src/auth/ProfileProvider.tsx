import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import { displayName, useAuth } from './AuthProvider';

export type Profile = {
  display_name: string;
  grade: string | null;
  board: string | null;
  stream: string | null;
  created_at: string | null;
};
export type ProfilePatch = Partial<Pick<Profile, 'display_name' | 'grade' | 'board' | 'stream'>>;

type ProfileState = {
  profile: Profile | null;
  /** Name to greet her with (profile first, then sign-up info). */
  name: string;
  loading: boolean;
  /** Saves to the database; resolves to an error message or null. */
  save: (patch: ProfilePatch) => Promise<string | null>;
};

const ProfileContext = createContext<ProfileState>({ profile: null, name: 'there', loading: true, save: async () => null });

export function ProfileProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const userId = session!.user.id;
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      // Newer columns first; if supabase/008 hasn't been run yet, fall back to just the name.
      let res = await supabase.from('profiles').select('display_name, grade, board, stream, created_at').eq('id', userId).maybeSingle();
      if (res.error) res = await supabase.from('profiles').select('display_name, created_at').eq('id', userId).maybeSingle();
      if (!alive) return;
      if (res.data) setProfile({ grade: null, board: null, stream: null, ...(res.data as Partial<Profile>) } as Profile);
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [userId]);

  const save = useCallback(
    async (patch: ProfilePatch) => {
      const { data, error } = await supabase
        .from('profiles')
        .update(patch)
        .eq('id', userId)
        .select('display_name, grade, board, stream, created_at')
        .single();
      if (error) return friendly(error.message);
      setProfile(data as Profile);
      // Keep the sign-up info in step too (used as a fallback greeting).
      if (patch.display_name) void supabase.auth.updateUser({ data: { display_name: (data as Profile).display_name } });
      return null;
    },
    [userId],
  );

  const name = profile?.display_name || displayName(session);
  return <ProfileContext.Provider value={{ profile, name, loading, save }}>{children}</ProfileContext.Provider>;
}

function friendly(message: string): string {
  if (/kind|choose a name/i.test(message)) return message;
  if (/grade|board|stream/i.test(message) && /column/i.test(message)) {
    return 'The database needs an update first (run supabase/008_profile_plans.sql).';
  }
  if (/display_name_length|char_length/i.test(message)) return 'That’s too long. Keep your name under 30 characters.';
  return message;
}

export function useProfile() {
  return useContext(ProfileContext);
}
