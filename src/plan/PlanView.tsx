import { useState } from 'react';
import { Link } from 'react-router-dom';
import { DAYS, type Subject } from '../lib/types';
import { daysFromToday, fmtTime, todayIndex, todayISO } from '../lib/format';
import { currentStageIndex, goalKey, scheduleDay, type StudyPlan } from '../lib/plan';
import Modal from '../components/Modal';
import Mascot from '../pixel/Mascot';

const DEFAULT_COLOR = '#c4b5fd';
const fmtDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
const fmtMins = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}`);

export type ApplyMode = 'replace' | 'add';

export default function PlanView({
  plan,
  subjects,
  existingSlots,
  onToggleGoal,
  onApply,
  onNew,
  onDelete,
}: {
  plan: StudyPlan;
  subjects: Subject[];
  existingSlots: number;
  onToggleGoal: (key: string) => void;
  onApply: (mode: ApplyMode, start: string) => Promise<boolean>;
  onNew: () => void;
  onDelete: () => void;
}) {
  const p = plan.plan;
  const colorOf = (name: string) => subjects.find((s) => s.name.toLowerCase() === name.toLowerCase())?.color ?? DEFAULT_COLOR;
  const done = new Set(plan.done);
  const daysLeft = daysFromToday(plan.exam_date);
  const examPassed = daysLeft < 0;
  const current = currentStageIndex(p.stages);
  const totalGoals = p.stages.reduce((t, s) => t + s.goals.length, 0);
  const doneGoals = p.stages.reduce((t, s, si) => t + s.goals.filter((_, gi) => done.has(goalKey(si, gi))).length, 0);
  const pct = totalGoals ? Math.round((doneGoals / totalGoals) * 100) : 0;
  const [applying, setApplying] = useState(false);
  const [applied, setApplied] = useState(false);

  return (
    <div className="space-y-6">
      {/* Countdown + summary */}
      <section className="card p-6">
        <div className="flex flex-wrap items-center gap-6">
          <div className="bg-primary-soft px-5 py-4 text-center">
            {examPassed ? (
              <div className="font-display text-2xl font-bold text-primary">Done! 🎉</div>
            ) : (
              <>
                <div className="font-display text-5xl font-bold leading-none text-primary">{daysLeft}</div>
                <div className="font-display text-sm">{daysLeft === 1 ? 'day left' : 'days left'}</div>
              </>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-3xl font-bold" dir="auto">
              {p.title}
            </h1>
            <p className="text-sm text-muted">
              {plan.exam_name} · {new Date(`${plan.exam_date}T00:00:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'long' })}
            </p>
          </div>
        </div>
        {p.summary && (
          <p className="mt-4 leading-relaxed" dir="auto">
            {p.summary}
          </p>
        )}
        <div className="mt-4">
          <div className="mb-1 flex justify-between text-xs text-muted">
            <span>Goals done</span>
            <span>
              {doneGoals}/{totalGoals} · {pct}%
            </span>
          </div>
          <div className="h-3 bg-surface-2" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Plan progress">
            <div className="h-full bg-primary-strong transition-all" style={{ width: `${pct}%` }} />
          </div>
        </div>
        {examPassed && (
          <div className="mt-4 flex flex-wrap items-center gap-3 bg-surface-2 p-3 text-sm">
            <Mascot mood="happy" className="w-10" />
            <span className="flex-1">Your exam date has passed. Hope it went great! Got another one coming?</span>
            <button className="btn btn-primary" onClick={onNew}>
              Plan the next one
            </button>
          </div>
        )}
      </section>

      {/* Week by week */}
      <section className="space-y-3">
        <h2 className="text-2xl font-bold">Week by week</h2>
        {p.stages.map((s, si) => {
          const isNow = si === current && !examPassed;
          const past = s.end < todayISO();
          const stageDone = s.goals.filter((_, gi) => done.has(goalKey(si, gi))).length;
          const complete = s.goals.length > 0 && stageDone === s.goals.length;
          return (
            <details key={si} open={isNow} className={`card group ${isNow ? 'pixel-border [--pb:var(--color-accent)]' : ''}`}>
              <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 p-4 [&::-webkit-details-marker]:hidden">
                <span className="text-primary transition-transform group-open:rotate-90" aria-hidden>
                  ▸
                </span>
                <span className="font-display text-lg font-bold">{s.label}</span>
                <span className="text-sm text-muted">
                  {fmtDate(s.start)} – {fmtDate(s.end)}
                </span>
                {isNow && <span className="bg-primary-strong px-2 py-0.5 text-xs font-bold text-white">NOW</span>}
                <span className="min-w-0 flex-1 truncate text-sm" dir="auto">
                  {s.focus}
                </span>
                <span className={`text-sm font-semibold ${complete ? 'text-emerald-300' : past && stageDone < s.goals.length ? 'text-danger' : 'text-muted'}`}>
                  {complete ? '✓ ' : ''}
                  {stageDone}/{s.goals.length}
                </span>
              </summary>
              <ul className="space-y-1 px-4 pb-4">
                {s.goals.map((g, gi) => {
                  const key = goalKey(si, gi);
                  const checked = done.has(key);
                  return (
                    <li key={gi}>
                      <label className="flex cursor-pointer items-start gap-3 bg-surface-2 p-2.5 hover:bg-primary-soft">
                        <input type="checkbox" className="mt-1" checked={checked} onChange={() => onToggleGoal(key)} />
                        <span className="h-4 w-1.5 shrink-0 translate-y-0.5" style={{ background: g.subject === 'General' ? DEFAULT_COLOR : colorOf(g.subject) }} />
                        <span className={`text-sm ${checked ? 'text-muted line-through' : ''}`} dir="auto">
                          <b>{g.subject}:</b> {g.goal}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </details>
          );
        })}
      </section>

      {/* Typical week */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold">Your week</h2>
            <p className="text-sm text-muted">Repeat this every week. Each block is a few pomodoros, with a short break in between.</p>
          </div>
          {applied ? (
            <Link to="/timetable" className="btn btn-ghost bg-surface-2">
              ✓ Added. See timetable →
            </Link>
          ) : (
            <button className="btn btn-primary" onClick={() => setApplying(true)}>
              📅 Add to my timetable
            </button>
          )}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {p.weekly.map(({ day, blocks }) => {
            const timed = scheduleDay(blocks, plan.inputs.start_time);
            const total = blocks.reduce((t, b) => t + b.minutes, 0);
            const today = day === todayIndex();
            return (
              <div key={day} className={`card p-3 ${today ? 'pixel-border [--pb:var(--color-accent)]' : ''}`}>
                <div className="mb-2 flex items-baseline justify-between">
                  <span className={`font-display font-bold ${today ? 'text-primary' : ''}`}>
                    {DAYS[day]}
                    {today && ' · today'}
                  </span>
                  <span className="text-xs text-muted">{total ? fmtMins(total) : ''}</span>
                </div>
                {timed.length === 0 ? (
                  <p className="text-sm text-muted">Rest day 😴</p>
                ) : (
                  <ul className="space-y-1.5">
                    {timed.map((b, i) => (
                      <li key={i} className="flex gap-2 bg-surface-2 p-2 text-sm">
                        <span className="w-1.5 shrink-0" style={{ background: colorOf(b.subject) }} />
                        <span className="min-w-0">
                          <span className="block text-xs text-muted">
                            {fmtTime(b.start)} · {fmtMins(b.minutes)}
                          </span>
                          <span className="block font-semibold">{b.subject}</span>
                          <span className="block text-xs" dir="auto">
                            {b.activity}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Why + tips */}
      <div className="grid gap-4 md:grid-cols-2">
        {p.strategy.length > 0 && (
          <section className="card p-5">
            <h2 className="mb-2 text-xl font-bold">Why this plan</h2>
            <ul className="list-disc space-y-1.5 pl-5 text-sm" dir="auto">
              {p.strategy.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </section>
        )}
        {p.tips.length > 0 && (
          <section className="card p-5">
            <h2 className="mb-2 text-xl font-bold">Buddy’s tips</h2>
            <ul className="space-y-1.5 text-sm" dir="auto">
              {p.tips.map((s, i) => (
                <li key={i}>💜 {s}</li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <div className="flex flex-wrap gap-2 border-t-[3px] border-line pt-4">
        <button className="btn btn-ghost bg-surface-2" onClick={onNew}>
          ✨ Make a new plan
        </button>
        <button className="btn btn-danger" onClick={onDelete}>
          Delete plan
        </button>
        <span className="ml-auto self-center text-xs text-muted">Made {new Date(plan.created_at).toLocaleDateString()}</span>
      </div>

      {applying && (
        <ApplyModal
          existing={existingSlots}
          start={plan.inputs.start_time}
          blocks={p.weekly.reduce((t, d) => t + d.blocks.length, 0)}
          onClose={() => setApplying(false)}
          onApply={async (mode, start) => {
            if (await onApply(mode, start)) {
              setApplied(true);
              setApplying(false);
            }
          }}
        />
      )}
    </div>
  );
}

function ApplyModal({
  existing,
  start: initialStart,
  blocks,
  onClose,
  onApply,
}: {
  existing: number;
  start: string;
  blocks: number;
  onClose: () => void;
  onApply: (mode: ApplyMode, start: string) => Promise<void>;
}) {
  const [mode, setMode] = useState<ApplyMode>(existing ? 'replace' : 'add');
  const [start, setStart] = useState(initialStart);
  const [busy, setBusy] = useState(false);

  return (
    <Modal title="Add to timetable" onClose={onClose}>
      <div className="space-y-4 text-sm">
        <p>
          This puts your plan’s <b>{blocks} study blocks</b> into your weekly timetable, so they show up on Today too.
        </p>
        <label className="flex flex-col gap-1 font-semibold">
          Start each day at
          <input className="input" type="time" value={start} onChange={(e) => setStart(e.target.value)} />
        </label>
        {existing > 0 && (
          <fieldset className="space-y-2">
            <legend className="mb-1 font-semibold">You already have {existing} timetable slots</legend>
            <label className="flex items-start gap-2">
              <input type="radio" name="mode" checked={mode === 'replace'} onChange={() => setMode('replace')} className="mt-1" />
              <span>
                <b>Replace them</b> with this plan <span className="text-muted">(recommended)</span>
              </span>
            </label>
            <label className="flex items-start gap-2">
              <input type="radio" name="mode" checked={mode === 'add'} onChange={() => setMode('add')} className="mt-1" />
              <span>
                <b>Keep them</b> and add the plan too
              </span>
            </label>
          </fieldset>
        )}
        <div className="flex gap-2">
          <button
            className="btn btn-primary"
            disabled={busy || !start}
            onClick={async () => {
              setBusy(true);
              await onApply(mode, start);
              setBusy(false);
            }}
          >
            {busy ? 'Adding…' : 'Add to timetable'}
          </button>
          <button className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </Modal>
  );
}
