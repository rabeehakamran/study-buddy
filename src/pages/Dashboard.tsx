import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useRows } from '../lib/useRows';
import { DAYS, type Slot, type Subject, type Task } from '../lib/types';
import { daysFromToday, fmtTime, sortTasks, todayIndex } from '../lib/format';
import { useProfile } from '../auth/ProfileProvider';
import { currentStageIndex, goalKey, isUsablePlan, type StudyPlan } from '../lib/plan';
import ErrorBanner from '../components/ErrorBanner';
import { TaskRow } from './Subjects';
import Mascot from '../pixel/Mascot';
import PixelScene from '../pixel/PixelScene';
import PixelArt from '../pixel/PixelArt';
import { FLAME, FLAME_OFF_PALETTE, FLAME_PALETTE } from '../pixel/sprites';
import { useDailyTotals } from '../lib/stats';
import { quoteOfTheDay } from '../lib/quotes';

export default function Dashboard() {
  const { name, profile, loading: profileLoading } = useProfile();
  const subjects = useRows<Subject>('subjects', 'position');
  const slots = useRows<Slot>('timetable_slots', 'start_time');
  const tasks = useRows<Task>('tasks', 'created_at');
  const [error, setError] = useState<string | null>(null);
  const [quoteOffset, setQuoteOffset] = useState(0);
  const { streaks } = useDailyTotals(400);
  const [plan, setPlan] = useState<StudyPlan | null>(null);

  useEffect(() => {
    supabase
      .from('study_plans')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(1)
      .then(({ data }) => setPlan(data?.[0] && isUsablePlan(data[0]) ? data[0] : null)); // no plan / not set up yet: just hide the card
  }, []);

  const today = todayIndex();
  const subjectById = new Map(subjects.rows.map((s) => [s.id, s]));
  const todaysSlots = slots.rows.filter((s) => s.day_of_week === today && subjectById.has(s.subject_id));

  const open = tasks.rows.filter((t) => !t.done && t.due_date);
  const dueNow = sortTasks(open.filter((t) => daysFromToday(t.due_date!) <= 0));
  const upcoming = sortTasks(open.filter((t) => {
    const d = daysFromToday(t.due_date!);
    return d > 0 && d <= 7;
  }));

  async function toggle(t: Task) {
    const { error } = await supabase.from('tasks').update({ done: !t.done }).eq('id', t.id);
    if (error) return setError(error.message);
    tasks.setRows((r) => r.map((x) => (x.id === t.id ? { ...x, done: !t.done } : x)));
  }

  if (subjects.loading || slots.loading || tasks.loading) return <p className="text-muted">Loading…</p>;

  return (
    <div className="space-y-6">
      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center gap-6 px-6 pt-6">
          <div className="flex-1">
            <h1 className="text-3xl font-bold sm:text-4xl">Hi {name}!</h1>
            <p className="text-muted">Happy {DAYS[today]}! Here's your day.</p>
          </div>
          <Link
            to="/progress"
            className="flex items-center gap-2 bg-surface-2 px-3 py-2 hover:bg-primary-soft"
            aria-label={`${streaks.current} day streak. See progress`}
          >
            <PixelArt rows={FLAME} palette={streaks.current > 0 ? FLAME_PALETTE : FLAME_OFF_PALETTE} className="w-6" />
            <span className="font-display text-2xl font-bold">{streaks.current}</span>
            <span className="text-xs text-muted">
              day
              <br />
              streak
            </span>
          </Link>
          <Link to="/focus" className="btn btn-primary text-lg">
            Start a pomodoro ▶
          </Link>
        </div>

        {/* Buddy's affirmation of the day */}
        <div className="flex items-end gap-3 px-6 pt-5">
          <Mascot mood="happy" className="w-16 shrink-0 sm:w-20" />
          <figure className="relative mb-6 max-w-xl bg-primary-soft px-4 py-3">
            {/* pixel speech-bubble tail */}
            <span className="absolute -left-2 bottom-3 h-2 w-2 bg-primary-soft" aria-hidden />
            <span className="absolute -left-4 bottom-1 h-2 w-2 bg-primary-soft" aria-hidden />
            <blockquote className="font-display text-lg leading-snug">{quoteOfTheDay(quoteOffset)}</blockquote>
            <figcaption className="mt-1 flex items-center justify-between gap-2 text-xs text-muted">
              <span>Buddy, {quoteOffset === 0 ? 'today’s note for you' : 'one more for you'}</span>
              <button className="font-semibold text-primary" onClick={() => setQuoteOffset((n) => n + 1)}>
                another one ✨
              </button>
            </figcaption>
          </figure>
        </div>
        <PixelScene />
      </section>

      <ErrorBanner message={error ?? subjects.error ?? slots.error ?? tasks.error} onClose={() => setError(null)} />

      {!profileLoading && profile && !profile.grade && (
        <Link to="/profile" className="card flex flex-wrap items-center gap-3 p-4 hover:bg-surface-2">
          <span className="text-2xl" aria-hidden>
            🎒
          </span>
          <span className="flex-1 text-sm">
            <b className="font-display text-base">Which class are you in?</b>
            <br />
            <span className="text-muted">Tell Buddy your class and board so quizzes and answers match your syllabus.</span>
          </span>
          <span className="btn btn-primary">Add it</span>
        </Link>
      )}

      {plan && <PlanCard plan={plan} />}

      {subjects.rows.length === 0 && (
        <div className="card p-6 text-center">
          <p className="mb-3">Let's get you set up! Start by adding your subjects.</p>
          <Link to="/subjects" className="btn btn-primary">
            Add subjects
          </Link>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <section className="card p-4">
          <h2 className="mb-3 font-bold">Today's timetable</h2>
          {todaysSlots.length === 0 ? (
            <p className="text-sm text-muted">
              Nothing planned for today.{' '}
              <Link to="/timetable" className="font-semibold text-primary">
                Plan your week
              </Link>
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {todaysSlots.map((slot) => {
                const s = subjectById.get(slot.subject_id)!;
                return (
                  <li key={slot.id} className="flex items-center gap-3 bg-surface-2 p-2">
                    <span className="h-8 w-1.5" style={{ background: s.color }} />
                    <span className="w-36 shrink-0 text-sm font-semibold">
                      {fmtTime(slot.start_time)}–{fmtTime(slot.end_time)}
                    </span>
                    <span className="text-sm">
                      <span className="font-semibold">{s.name}</span>
                      {slot.note && <span className="text-muted"> · {slot.note}</span>}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="card p-4">
          <h2 className="mb-3 font-bold">Due today &amp; overdue</h2>
          {dueNow.length === 0 ? (
            <p className="text-sm text-muted">All clear 🎉</p>
          ) : (
            <ul>
              {dueNow.map((t) => (
                <TaskRow key={t.id} task={t} subject={subjectById.get(t.subject_id)} onToggle={() => toggle(t)} />
              ))}
            </ul>
          )}

          <h2 className="mb-3 mt-5 font-bold">Coming up this week</h2>
          {upcoming.length === 0 ? (
            <p className="text-sm text-muted">Nothing due in the next 7 days.</p>
          ) : (
            <ul>
              {upcoming.map((t) => (
                <TaskRow key={t.id} task={t} subject={subjectById.get(t.subject_id)} onToggle={() => toggle(t)} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

/** Countdown + this stage's goals, from the latest study plan. */
function PlanCard({ plan }: { plan: StudyPlan }) {
  const days = daysFromToday(plan.exam_date);
  if (days < 0) return null;
  const si = currentStageIndex(plan.plan.stages);
  const stage = plan.plan.stages[si];
  const done = new Set(plan.done);
  const stageDone = stage ? stage.goals.filter((_, gi) => done.has(goalKey(si, gi))).length : 0;
  return (
    <Link to="/plan" className="card flex flex-wrap items-center gap-4 p-4 hover:bg-surface-2">
      <div className="bg-primary-soft px-4 py-2 text-center">
        <div className="font-display text-3xl font-bold leading-none text-primary">{days}</div>
        <div className="text-xs">{days === 1 ? 'day' : 'days'}</div>
      </div>
      <div className="min-w-0 flex-1">
        <div className="font-display text-lg font-bold">
          {days === 0 ? `${plan.exam_name} is today! You’ve got this 💪` : `until ${plan.exam_name}`}
        </div>
        {stage && (
          <div className="truncate text-sm text-muted" dir="auto">
            {stage.label}: {stage.focus} · {stageDone}/{stage.goals.length} goals done
          </div>
        )}
      </div>
      <span className="text-sm font-semibold text-primary">Open plan →</span>
    </Link>
  );
}
