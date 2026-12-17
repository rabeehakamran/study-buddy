import { useState, type FormEvent } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth/AuthProvider';
import { supabaseConfigured } from './lib/supabase';
import { ProfileProvider, useProfile, type ProfilePatch } from './auth/ProfileProvider';
import { BOARDS, GRADES, gradeHasStream, OTHER, STREAMS } from './lib/education';
import Layout from './components/Layout';
import Login from './pages/Login';
import ResetPassword from './pages/ResetPassword';
import Dashboard from './pages/Dashboard';
import Subjects from './pages/Subjects';
import Timetable from './pages/Timetable';
import Focus from './pages/Focus';
import FaceSetup from './pages/FaceSetup';
import Progress from './pages/Progress';
import Friends from './pages/Friends';
import Tutor from './pages/Tutor';
import Quiz from './pages/Quiz';
import Profile from './pages/Profile';
import StudyPlan from './pages/StudyPlan';
import Mascot from './pixel/Mascot';
import ErrorBanner from './components/ErrorBanner';

export default function App() {
  if (!supabaseConfigured) return <SetupNeeded />;
  return (
    <AuthProvider>
      <Gate />
    </AuthProvider>
  );
}

function Gate() {
  const { session, loading, recovering } = useAuth();
  if (loading) return <p className="p-8 text-center text-muted">Loading…</p>;
  if (recovering) return <ResetPassword />;
  if (!session) return <Login />;
  return (
    <ProfileProvider>
      <AppShell />
    </ProfileProvider>
  );
}

/** Sits inside ProfileProvider so it can read the profile to decide whether to gate. */
function AppShell() {
  const { profile, loading } = useProfile();

  // Still loading — show nothing to avoid a flash of the onboarding screen for existing users.
  if (loading) return <p className="p-8 text-center text-muted">Loading…</p>;

  // If the profile has no grade yet, show a one-time onboarding screen.
  if (profile && !profile.grade) return <GradeSetup />;

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="subjects" element={<Subjects />} />
          <Route path="timetable" element={<Timetable />} />
          <Route path="focus" element={<Focus />} />
          <Route path="face-setup" element={<FaceSetup />} />
          <Route path="progress" element={<Progress />} />
          <Route path="friends" element={<Friends />} />
          <Route path="tutor" element={<Tutor />} />
          <Route path="quiz" element={<Quiz />} />
          <Route path="plan" element={<StudyPlan />} />
          <Route path="profile" element={<Profile />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

/**
 * Shown once after sign-up (or for existing accounts that never set a grade).
 * "Skip for now" sets a sentinel so we don't keep showing this every session.
 */
function GradeSetup() {
  const { name, save } = useProfile();
  const [grade, setGrade] = useState('');
  const [gradeOther, setGradeOther] = useState('');
  const [board, setBoard] = useState('');
  const [boardOther, setBoardOther] = useState('');
  const [stream, setStream] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const finalGrade = grade === OTHER ? gradeOther.trim() : grade;
  const finalBoard = board === OTHER ? boardOther.trim() : board;
  const finalStream = gradeHasStream(finalGrade) ? stream : '';

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!finalGrade) return setError('Please choose your class so Buddy can match your syllabus.');
    setBusy(true);
    setError(null);
    const patch: ProfilePatch = {
      grade: finalGrade || null,
      board: finalBoard || null,
      stream: finalStream || null,
    };
    const err = await save(patch);
    if (err) { setError(err); setBusy(false); }
    // On success ProfileProvider updates the profile and AppShell re-renders past this gate.
  }

  async function skip() {
    // Save a placeholder so the gate doesn't reappear. The user can fill it in on Profile.
    await save({ grade: 'skipped' } as ProfilePatch);
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 p-4">
      <div className="card w-full max-w-sm space-y-5 p-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <Mascot mood="happy" className="w-20" />
          <h1 className="text-2xl font-bold">Hi, {name}! 🎒</h1>
          <p className="text-sm text-muted">
            Tell Buddy your class and board so quizzes, study plans, and explanations match your exact syllabus.
          </p>
        </div>

        <ErrorBanner message={error} onClose={() => setError(null)} />

        <form onSubmit={submit} className="flex flex-col gap-3">
          {/* Grade */}
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Which class are you in?
            <select
              className="input"
              value={grade}
              onChange={(e) => { setGrade(e.target.value); setStream(''); }}
              required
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
          {gradeHasStream(finalGrade) && (
            <label className="flex flex-col gap-1 text-sm font-semibold">
              Group / stream
              <select className="input" value={stream} onChange={(e) => setStream(e.target.value)}>
                <option value="">Choose your stream…</option>
                {STREAMS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
          )}

          <button className="btn btn-primary mt-1" disabled={busy}>
            {busy ? 'Saving…' : "Let's go! 🚀"}
          </button>
        </form>

        <button
          className="w-full text-center text-sm text-muted underline"
          onClick={skip}
          disabled={busy}
        >
          Skip for now (you can add it on Profile)
        </button>
      </div>
    </div>
  );
}

function SetupNeeded() {
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="card max-w-md p-6 text-center">
        <Mascot mood="sad" className="mb-4 w-20" />
        <h1 className="mb-2 text-2xl font-bold">Almost ready</h1>
        <p className="text-sm text-muted">
          Supabase isn't connected yet. Copy <code>.env.example</code> to <code>.env</code>, fill in your project URL and key,
          then restart <code>npm run dev</code>. See README.md for the steps.
        </p>
      </div>
    </div>
  );
}
