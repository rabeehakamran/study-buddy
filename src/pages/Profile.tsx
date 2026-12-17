import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { useProfile } from '../auth/ProfileProvider';
import { supabase } from '../lib/supabase';
import { BOARDS, GRADES, gradeHasStream, levelLabel, OTHER, STREAMS } from '../lib/education';
import ErrorBanner from '../components/ErrorBanner';
import PasswordInput from '../components/PasswordInput';
import Mascot from '../pixel/Mascot';

export default function Profile() {
  const { session } = useAuth();
  const { profile, name, loading, save } = useProfile();

  const [displayName, setDisplayName] = useState('');
  const [grade, setGrade] = useState('');
  const [board, setBoard] = useState('');
  const [stream, setStream] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fill the form once the profile arrives.
  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.display_name);
    setGrade(profile.grade ?? '');
    setBoard(profile.board ?? '');
    setStream(profile.stream ?? '');
  }, [profile]);

  const dirty =
    !!profile &&
    (displayName.trim() !== profile.display_name ||
      grade.trim() !== (profile.grade ?? '') ||
      board.trim() !== (profile.board ?? '') ||
      (gradeHasStream(grade) ? stream.trim() : '') !== (profile.stream ?? ''));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!displayName.trim()) return setError('Please choose a name.');
    setBusy(true);
    setError(null);
    const err = await save({
      display_name: displayName.trim(),
      grade: grade.trim() || null,
      board: board.trim() || null,
      stream: gradeHasStream(grade) ? stream.trim() || null : null,
    });
    setBusy(false);
    if (err) return setError(err);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  if (loading) return <p className="text-muted">Loading…</p>;

  const memberSince = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
    : null;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Who you are */}
      <section className="card flex flex-wrap items-center gap-5 p-6">
        <div className="relative">
          <Mascot mood="happy" className="w-20" />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-3xl font-bold">{name}</h1>
          <p className="text-sm text-primary">{levelLabel(profile) || 'Class not added yet'}</p>
          {memberSince && <p className="text-xs text-muted">Studying with Buddy since {memberSince} 🎀</p>}
        </div>
      </section>

      <ErrorBanner message={error} onClose={() => setError(null)} />

      <form onSubmit={submit} className="card space-y-5 p-6">
        <div>
          <h2 className="text-xl font-bold">About you</h2>
          <p className="text-sm text-muted">Buddy uses your class and board to make quizzes, answers and study plans that match your syllabus.</p>
        </div>

        <label className="flex flex-col gap-1 text-sm font-semibold">
          Your name
          <input className="input" value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={30} required />
          <span className="text-xs font-normal text-muted">Friends see this on leaderboards. Keep it kind 🎀</span>
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <ChoiceField label="Class / grade" options={GRADES} value={grade} onChange={setGrade} placeholder="e.g. Grade 11, IB Year 1" />
          <ChoiceField label="Board / exam system" options={BOARDS} value={board} onChange={setBoard} placeholder="e.g. Oxford AQA, IB" />
          {gradeHasStream(grade) && (
            <ChoiceField label="Group / stream" options={STREAMS} value={stream} onChange={setStream} placeholder="e.g. Computer Science" />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button className="btn btn-primary" disabled={busy || !dirty}>
            {busy ? 'Saving…' : 'Save changes'}
          </button>
          {saved && <span className="text-sm font-semibold text-primary">Saved ✓</span>}
        </div>
      </form>

      <Link to="/plan" className="card flex items-center gap-4 p-5 hover:bg-surface-2">
        <span className="text-3xl" aria-hidden>
          🗺️
        </span>
        <span className="flex-1">
          <span className="font-display block text-lg font-bold">Your study plan</span>
          <span className="text-sm text-muted">Exam coming up? Buddy will plan every week until then.</span>
        </span>
        <span className="text-primary" aria-hidden>
          →
        </span>
      </Link>

      <section className="card space-y-5 p-6">
        <h2 className="text-xl font-bold">Account</h2>
        <div className="text-sm">
          <div className="font-semibold">Email</div>
          <div className="text-muted">{session?.user.email}</div>
        </div>
        <ChangePassword />
        <div className="border-t-[3px] border-line pt-5">
          <button className="btn btn-danger" onClick={() => supabase.auth.signOut()}>
            Sign out
          </button>
        </div>
      </section>
    </div>
  );
}

/** A dropdown of common choices, plus "Other" which shows a text box. */
function ChoiceField({
  label,
  options,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  const known = value === '' || options.includes(value);
  const [other, setOther] = useState(!known);
  useEffect(() => {
    if (!known) setOther(true);
  }, [known]);

  return (
    <label className="flex flex-col gap-1 text-sm font-semibold">
      {label}
      <select
        className="input"
        value={other ? OTHER : value}
        onChange={(e) => {
          const v = e.target.value;
          setOther(v === OTHER);
          onChange(v === OTHER ? '' : v);
        }}
      >
        <option value="">Choose…</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
        <option value={OTHER}>Other…</option>
      </select>
      {other && (
        <input
          className="input"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          maxLength={label.startsWith('Class') ? 30 : 40}
          aria-label={`${label} (type your own)`}
          autoFocus
        />
      )}
    </label>
  );
}

function ChangePassword() {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (password !== confirm) return setMsg({ ok: false, text: "Those passwords don't match." });
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) return setMsg({ ok: false, text: error.message });
    setMsg({ ok: true, text: 'Password changed ✓' });
    setPassword('');
    setConfirm('');
    setOpen(false);
  }

  if (!open) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn btn-ghost bg-surface-2" onClick={() => (setOpen(true), setMsg(null))}>
          Change password
        </button>
        {msg?.ok && <span className="text-sm font-semibold text-primary">{msg.text}</span>}
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3 bg-surface-2 p-4">
      <label className="flex flex-col gap-1 text-sm font-semibold">
        New password
        <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} autoComplete="new-password" />
      </label>
      <label className="flex flex-col gap-1 text-sm font-semibold">
        Type it again
        <PasswordInput value={confirm} onChange={(e) => setConfirm(e.target.value)} required minLength={8} autoComplete="new-password" />
      </label>
      {msg && !msg.ok && <ErrorBanner message={msg.text} />}
      <div className="flex gap-2">
        <button className="btn btn-primary" disabled={busy}>
          {busy ? 'Saving…' : 'Save password'}
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => (setOpen(false), setMsg(null))}>
          Cancel
        </button>
      </div>
    </form>
  );
}
