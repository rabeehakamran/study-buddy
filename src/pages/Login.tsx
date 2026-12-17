import { useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabase';
import { BOARDS, GRADES, gradeHasStream, STREAMS, OTHER } from '../lib/education';
import ErrorBanner from '../components/ErrorBanner';
import PasswordInput from '../components/PasswordInput';
import Mascot from '../pixel/Mascot';
import PixelScene from '../pixel/PixelScene';

export default function Login() {
  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  // Signup grade / board / stream fields
  const [grade, setGrade] = useState('');
  const [gradeOther, setGradeOther] = useState('');
  const [board, setBoard] = useState('');
  const [boardOther, setBoardOther] = useState('');
  const [stream, setStream] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  function switchMode(next: typeof mode) {
    setMode(next);
    setError(null);
    setInfo(null);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setInfo(null);
    if (mode === 'forgot') {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/?reset=1`,
      });
      if (error) setError(error.message);
      else setInfo("If that email has an account, a reset link is on its way. Check your inbox (and spam!).");
    } else if (mode === 'signup') {
      const finalGrade = grade === OTHER ? gradeOther.trim() : grade;
      const finalBoard = board === OTHER ? boardOther.trim() : board;
      const finalStream = gradeHasStream(finalGrade) ? stream : '';
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            display_name: name.trim(),
            // Store alongside user metadata so ProfileProvider can seed the row
            grade: finalGrade || null,
            board: finalBoard || null,
            stream: finalStream || null,
          },
        },
      });
      if (error) {
        setError(error.message);
      } else {
        // If email confirmation is not required Supabase returns a session immediately.
        // In either case, also try to upsert the profile columns straight away.
        if (data.session && (finalGrade || finalBoard || finalStream)) {
          await supabase
            .from('profiles')
            .update({ grade: finalGrade || null, board: finalBoard || null, stream: finalStream || null })
            .eq('id', data.session.user.id);
        }
        if (!data.session) setInfo('Almost there! Check your email and click the confirmation link, then sign in.');
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setError(error.message);
    }
    setBusy(false);
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 p-4">
      <div className="flex flex-col items-center text-center">
        <Mascot mood="happy" className="mb-3 w-24" />
        <h1 className="text-4xl font-bold leading-tight sm:text-5xl">
          Small steps.
          <br />
          <span className="text-primary">Big brain.</span>
        </h1>
      </div>
      <div className="card w-full max-w-sm p-6">
        <h2 className="font-logo text-center text-2xl font-bold text-primary">Study Buddy</h2>
        <p className="mb-5 mt-1 text-center text-sm text-muted">
          {mode === 'signin'
            ? 'Welcome back! Ready to study?'
            : mode === 'signup'
              ? 'Make your account'
              : "Forgot your password? No worries — we'll email you a reset link."}
        </p>

        <form onSubmit={submit} className="flex flex-col gap-3">
          {mode === 'signup' && (
            <>
              <label className="flex flex-col gap-1 text-sm font-semibold">
                Your name
                <input className="input" value={name} onChange={(e) => setName(e.target.value)} required maxLength={30} />
                <span className="text-xs font-normal text-muted">Your friends will see this on leaderboards. Keep it kind 🎀</span>
              </label>

              {/* Class / Grade */}
              <label className="flex flex-col gap-1 text-sm font-semibold">
                Which class are you in?
                <select
                  className="input"
                  value={grade}
                  onChange={(e) => { setGrade(e.target.value); setStream(''); }}
                >
                  <option value="">Choose your class…</option>
                  {GRADES.map((g) => <option key={g} value={g}>{g}</option>)}
                  <option value={OTHER}>Other…</option>
                </select>
                {grade === OTHER && (
                  <input
                    className="input mt-1"
                    placeholder="e.g. Grade 10, IB Year 1"
                    value={gradeOther}
                    onChange={(e) => setGradeOther(e.target.value)}
                    maxLength={30}
                  />
                )}
              </label>

              {/* Board */}
              <label className="flex flex-col gap-1 text-sm font-semibold">
                Board / exam system
                <select className="input" value={board} onChange={(e) => setBoard(e.target.value)}>
                  <option value="">Choose your board…</option>
                  {BOARDS.map((b) => <option key={b} value={b}>{b}</option>)}
                  <option value={OTHER}>Other…</option>
                </select>
                {board === OTHER && (
                  <input
                    className="input mt-1"
                    placeholder="e.g. Oxford AQA, IB"
                    value={boardOther}
                    onChange={(e) => setBoardOther(e.target.value)}
                    maxLength={40}
                  />
                )}
              </label>

              {/* Stream — only for Class 9-12 */}
              {gradeHasStream(grade === OTHER ? gradeOther : grade) && (
                <label className="flex flex-col gap-1 text-sm font-semibold">
                  Group / stream
                  <select className="input" value={stream} onChange={(e) => setStream(e.target.value)}>
                    <option value="">Choose your stream…</option>
                    {STREAMS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </label>
              )}

              <p className="text-xs text-muted">
                Buddy uses your class and board to make quizzes and study plans that match your syllabus. You can change these later in Profile.
              </p>
            </>
          )}

          <label className="flex flex-col gap-1 text-sm font-semibold">
            Email
            <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
          </label>
          {mode !== 'forgot' && (
            <label className="flex flex-col gap-1 text-sm font-semibold">
              <span className="flex items-center justify-between">
                Password
                {mode === 'signin' && (
                  <button type="button" className="text-xs font-semibold text-primary" onClick={() => switchMode('forgot')}>
                    Forgot password?
                  </button>
                )}
              </span>
              <PasswordInput
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={mode === 'signup' ? 8 : 6}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              />
            </label>
          )}

          <ErrorBanner message={error} />
          {info && <p className="rounded-xl bg-accent-soft px-4 py-3 text-sm">{info}</p>}

          <button className="btn btn-primary mt-1" disabled={busy}>
            {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : mode === 'signup' ? 'Create account' : 'Send reset link'}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-muted">
          {mode === 'signin' ? 'New here?' : mode === 'signup' ? 'Already have an account?' : 'Remembered it?'}{' '}
          <button className="font-semibold text-primary" onClick={() => switchMode(mode === 'signin' ? 'signup' : 'signin')}>
            {mode === 'signin' ? 'Create an account' : 'Sign in'}
          </button>
        </p>
      </div>
      <PixelScene className="max-w-3xl" />
    </div>
  );
}
