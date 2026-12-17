import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useRows } from '../lib/useRows';
import { SUBJECT_COLORS, type Slot, type Subject } from '../lib/types';
import { makePlan } from '../lib/ai';
import { isUsablePlan, scheduleDay, type PlanInputs, type StudyPlan as Plan } from '../lib/plan';
import { levelLabel } from '../lib/education';
import { getTextbooks } from '../lib/textbooks';
import { useProfile } from '../auth/ProfileProvider';
import ErrorBanner from '../components/ErrorBanner';
import PageHeader from '../components/PageHeader';
import Mascot from '../pixel/Mascot';
import PixelArt from '../pixel/PixelArt';
import { CALENDAR, CALENDAR_PALETTE } from '../pixel/sprites';
import PlanForm from '../plan/PlanForm';
import PlanView, { type ApplyMode } from '../plan/PlanView';

const WAIT_LINES = [
  'Counting the days to your exam…',
  'Giving your weak subjects extra love…',
  'Sprinkling in revision and past papers…',
  'Making sure you still get to rest…',
  'Almost there, double-checking the hours…',
];

export default function StudyPlan() {
  const { profile } = useProfile();
  const subjects = useRows<Subject>('subjects', 'position');
  const slots = useRows<Slot>('timetable_slots', 'start_time');
  const [plan, setPlan] = useState<Plan | null>(null);
  const [loadingPlan, setLoadingPlan] = useState(true);
  const [editing, setEditing] = useState(false);
  const [making, setMaking] = useState(false);
  const [waitLine, setWaitLine] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    supabase
      .from('study_plans')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(1)
      .then(({ data, error }) => {
        if (error) setError(/study_plans/.test(error.message) ? 'The database needs an update first (run supabase/008_profile_plans.sql).' : error.message);
        else if (data?.[0] && isUsablePlan(data[0])) setPlan(data[0]);
        setLoadingPlan(false);
      });
    return () => abortRef.current?.abort();
  }, []);

  // Cycle the cute loading lines while Buddy works.
  useEffect(() => {
    if (!making) return;
    const t = setInterval(() => setWaitLine((n) => (n + 1) % WAIT_LINES.length), 4000);
    return () => clearInterval(t);
  }, [making]);

  async function generate(inputs: PlanInputs) {
    setError(null);
    setMaking(true);
    setWaitLine(0);
    window.scrollTo({ top: 0 });
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const p = await makePlan(inputs, ctrl.signal);
      if (!isUsablePlan(p)) throw new Error('Buddy got confused making your plan. Try again 🐱');
      setPlan(p);
      setEditing(false);
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setError((e as Error).message);
    } finally {
      setMaking(false);
    }
  }

  async function addSubject(name: string, color: string): Promise<boolean> {
    const position = subjects.rows.reduce((m, s) => Math.max(m, s.position), -1) + 1;
    const { data, error } = await supabase.from('subjects').insert({ name, color, position }).select().single();
    if (error) {
      setError(error.message);
      return false;
    }
    subjects.setRows((r) => [...r, data as Subject]);
    return true;
  }

  async function toggleGoal(key: string) {
    if (!plan) return;
    const done = plan.done.includes(key) ? plan.done.filter((k) => k !== key) : [...plan.done, key];
    const before = plan;
    setPlan({ ...plan, done }); // feels instant; undo if saving fails
    const { error } = await supabase.from('study_plans').update({ done }).eq('id', plan.id);
    if (error) {
      setPlan(before);
      setError(`Couldn’t save that: ${error.message}`);
    }
  }

  async function applyToTimetable(mode: ApplyMode, start: string): Promise<boolean> {
    if (!plan) return false;
    setError(null);
    // Make sure every subject in the plan exists (it may have been deleted since).
    const byName = new Map(subjects.rows.map((s) => [s.name.toLowerCase(), s]));
    const all = [...subjects.rows];
    for (const name of new Set(plan.plan.weekly.flatMap((d) => d.blocks.map((b) => b.subject)))) {
      if (byName.has(name.toLowerCase())) continue;
      const position = all.reduce((m, s) => Math.max(m, s.position), -1) + 1;
      const color = SUBJECT_COLORS[all.length % SUBJECT_COLORS.length];
      const { data, error } = await supabase.from('subjects').insert({ name, color, position }).select().single();
      if (error) {
        setError(error.message);
        return false;
      }
      all.push(data as Subject);
      byName.set(name.toLowerCase(), data as Subject);
    }

    const rows = plan.plan.weekly.flatMap(({ day, blocks }) =>
      scheduleDay(blocks, start).map((b) => ({
        subject_id: byName.get(b.subject.toLowerCase())!.id,
        day_of_week: day,
        start_time: b.start,
        end_time: b.end,
        note: b.activity.slice(0, 80) || null,
      })),
    );

    // Add the new slots first, and only then remove the old ones, so a failure never leaves an empty timetable.
    const { data, error } = await supabase.from('timetable_slots').insert(rows).select();
    if (error) {
      setError(error.message);
      return false;
    }
    let removedOld = false;
    if (mode === 'replace' && slots.rows.length) {
      const { error } = await supabase.from('timetable_slots').delete().in('id', slots.rows.map((s) => s.id));
      if (error) setError(`Your plan was added, but the old slots couldn’t be removed: ${error.message}`);
      else removedOld = true;
    }
    subjects.setRows(all);
    slots.setRows((r) => [...(removedOld ? [] : r), ...((data ?? []) as Slot[])]);
    return true;
  }

  async function deletePlan() {
    if (!plan || !confirm('Delete this study plan? Your timetable stays as it is.')) return;
    const { error } = await supabase.from('study_plans').delete().eq('id', plan.id);
    if (error) return setError(error.message);
    setPlan(null);
    setEditing(false);
  }

  if (loadingPlan || subjects.loading || slots.loading) return <p className="text-muted">Loading…</p>;

  if (making) {
    return (
      <div className="card mx-auto flex max-w-lg flex-col items-center gap-4 p-10 text-center">
        <Mascot mood="focus" className="w-24" />
        <p className="font-display animate-twinkle text-2xl">Buddy is making your plan…</p>
        <p className="min-h-5 text-sm text-muted">{WAIT_LINES[waitLine]}</p>
        <p className="text-xs text-muted">This takes about half a minute.</p>
        <button className="btn btn-ghost" onClick={() => abortRef.current?.abort()}>
          Cancel
        </button>
      </div>
    );
  }

  const showForm = editing || !plan;
  const level = levelLabel(profile);
  const textbooks = getTextbooks(profile?.grade ?? null, profile?.board ?? null);

  return (
    <div className="space-y-6">
      {showForm && (
        <PageHeader
          title={plan ? 'Make a new plan' : 'Your study plan'}
          subtitle="Tell Buddy about your exam and subjects, and get a week-by-week plan made just for you 🗺️"
          art={<PixelArt rows={CALENDAR} palette={CALENDAR_PALETTE} className="w-full" />}
        />
      )}

      <ErrorBanner message={error} onClose={() => setError(null)} />

      {showForm ? (
        <>
          <div className="flex flex-wrap items-center gap-3 bg-surface-2 p-3 text-sm">
            <Mascot mood="happy" className="w-9 shrink-0" />
            {level ? (
              <span className="flex-1">
                Planning for <b className="text-primary">{level}</b>.{' '}
                <Link to="/profile" className="text-muted underline">
                  Change
                </Link>
              </span>
            ) : (
              <span className="flex-1">
                Tip: add your class and board on your{' '}
                <Link to="/profile" className="font-semibold text-primary">
                  Profile
                </Link>{' '}
                so Buddy can follow your syllabus.
              </span>
            )}
          </div>
          <PlanForm
            subjects={subjects.rows}
            initial={plan?.inputs ?? null}
            onSubmit={generate}
            onCancel={plan ? () => setEditing(false) : undefined}
            onAddSubject={addSubject}
          />
        </>
      ) : (
        <PlanView
          plan={plan!}
          subjects={subjects.rows}
          existingSlots={slots.rows.length}
          onToggleGoal={toggleGoal}
          onApply={applyToTimetable}
          onNew={() => setEditing(true)}
          onDelete={deletePlan}
        />
      )}

      {/* Textbook reference panel */}
      {textbooks.length > 0 && (
        <section className="card p-5">
          <h2 className="mb-1 text-xl font-bold">📚 Reference textbooks</h2>
          <p className="mb-3 text-sm text-muted">
            Buddy uses these official books to plan your chapters and goals. Open them alongside your plan!
          </p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {textbooks.map((b) => (
              <li key={b.url}>
                <a
                  href={b.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 rounded bg-surface-2 px-3 py-2 text-sm text-primary hover:bg-primary-soft"
                >
                  <span>📖</span>
                  <span className="flex-1 truncate font-semibold">{b.subject}</span>
                  <span className="shrink-0 text-xs text-muted">{b.title.replace(/\(.*?\)/g, '').trim()} ↗</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
