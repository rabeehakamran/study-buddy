import { useMemo, useState, type FormEvent } from 'react';
import { DAYS, SUBJECT_COLORS, type Subject } from '../lib/types';
import { daysFromToday, toISODate } from '../lib/format';
import type { PlanInputs, PlanLevel, PlanSubjectInput } from '../lib/plan';

type Row = PlanSubjectInput & { include: boolean; scoreText: string; color: string };

const LEVELS: [PlanLevel, string][] = [
  ['weak', 'Weak ðŸ˜Ÿ'],
  ['okay', 'Okay ðŸ™‚'],
  ['strong', 'Strong ðŸ’ª'],
];
const LANGS: [PlanInputs['language'], string][] = [
  ['english', 'English'],
  ['roman', 'Hinglish / Roman Urdu'],
  ['urdu', 'Ø§Ø±Ø¯Ùˆ'],
];
const HOURS = Array.from({ length: 20 }, (_, i) => (i + 1) / 2); // 0.5 â€¦ 10
const fmtHours = (h: number) => (h === 0 ? 'None' : h < 1 ? '30 min' : `${h} hr${h === 1 ? '' : 's'}`);

const plusDays = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return toISODate(d);
};

export default function PlanForm({
  subjects,
  initial,
  onSubmit,
  onCancel,
  onAddSubject,
}: {
  subjects: Subject[];
  initial: PlanInputs | null;
  onSubmit: (inputs: PlanInputs) => void;
  onCancel?: () => void;
  onAddSubject: (name: string, color: string) => Promise<boolean>;
}) {
  const prev = useMemo(() => new Map((initial?.subjects ?? []).map((s) => [s.name.toLowerCase(), s])), [initial]);
  const [examName, setExamName] = useState(initial?.exam_name ?? '');
  const [examDate, setExamDate] = useState(initial && daysFromToday(initial.exam_date) >= 2 ? initial.exam_date : '');
  const [weekday, setWeekday] = useState(initial?.hours_weekday ?? 2);
  const [weekend, setWeekend] = useState(initial?.hours_weekend ?? 4);
  const [restDay, setRestDay] = useState(initial?.rest_day ?? -1);
  const [start, setStart] = useState(initial?.start_time ?? '16:00');
  const [language, setLanguage] = useState<PlanInputs['language']>(initial?.language ?? 'english');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [edits, setEdits] = useState<Record<string, Partial<Row>>>({});
  const [newSubject, setNewSubject] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [added, setAdded] = useState<string[]>([]);

  // One row per subject on the Subjects page, remembering last time's answers.
  const rows: Row[] = subjects.map((s) => {
    const p = prev.get(s.name.toLowerCase());
    const base: Row = {
      name: s.name,
      color: s.color,
      include: initial ? !!p || added.includes(s.name.toLowerCase()) : true,
      level: p?.level ?? 'okay',
      score: p?.score ?? null,
      scoreText: p?.score != null ? String(p.score) : '',
      note: p?.note ?? '',
      hardTopics: p?.hardTopics ?? '',
      goal: p?.goal ?? '',
    };
    return { ...base, ...edits[s.id] };
  });
  const edit = (id: string, patch: Partial<Row>) => setEdits((e) => ({ ...e, [id]: { ...e[id], ...patch } }));

  const days = examDate ? daysFromToday(examDate) : null;
  const weeklyHours = [0, 1, 2, 3, 4, 5, 6].reduce((t, d) => t + (d === restDay ? 0 : d >= 5 ? weekend : weekday), 0);
  const chosen = rows.filter((r) => r.include);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!examName.trim()) return setProblem('Give your exam a name.');
    if (days === null || days < 2) return setProblem('Pick an exam date at least 2 days from today.');
    if (days > 366) return setProblem('Pick an exam date within the next year.');
    if (!chosen.length) return setProblem('Pick at least one subject.');
    if (weeklyHours === 0) return setProblem('Add some study hours so Buddy can plan them.');
    setProblem(null);
    onSubmit({
      exam_name: examName.trim(),
      exam_date: examDate,
      hours_weekday: weekday,
      hours_weekend: weekend,
      rest_day: restDay,
      start_time: start,
      language,
      notes: notes.trim(),
      subjects: chosen.map((r) => ({
        name: r.name,
        level: r.level,
        score: r.scoreText.trim() === '' ? null : Math.min(100, Math.max(0, Math.round(Number(r.scoreText)))),
        note: r.note.trim(),
        hardTopics: r.hardTopics.trim(),
        goal: r.goal.trim(),
      })),
    });
  }

  async function addSubject() {
    const name = newSubject.trim();
    if (!name) return;
    if (subjects.some((s) => s.name.toLowerCase() === name.toLowerCase())) return setProblem('You already have that subject.');
    setProblem(null);
    if (await onAddSubject(name, SUBJECT_COLORS[subjects.length % SUBJECT_COLORS.length])) {
      setAdded((a) => [...a, name.toLowerCase()]);
      setNewSubject('');
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      {/* 1. Exam */}
      <section className="card space-y-4 p-5">
        <StepTitle n={1} title="Your exam" />
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm font-semibold">
            What exam?
            <input
              className="input"
              placeholder="e.g. Board exams, Mid-terms, MDCAT"
              value={examName}
              onChange={(e) => setExamName(e.target.value)}
              maxLength={60}
              required
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-semibold">
            When does it start?
            <input className="input" type="date" value={examDate} min={plusDays(2)} max={plusDays(366)} onChange={(e) => setExamDate(e.target.value)} required />
          </label>
        </div>
        {days !== null && days >= 2 && (
          <p className="font-display text-lg text-primary">
            {days} days to go Â· about {Math.ceil(days / 7)} week{days > 7 ? 's' : ''} â³
          </p>
        )}
      </section>

      {/* 2. Subjects */}
      <section className="card space-y-4 p-5">
        <StepTitle n={2} title="How are your subjects going?" hint="Be honest! Weak subjects get more time. Tell Buddy your hard topics and goals so the plan is built around exactly what you need." />
        {rows.length === 0 && <p className="text-sm text-muted">You have no subjects yet. Add them below ðŸ‘‡</p>}
        <ul className="space-y-3">
          {subjects.map((s, i) => {
            const r = rows[i];
            return (
              <li key={s.id} className={`bg-surface-2 p-3 ${r.include ? '' : 'opacity-55'}`}>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex min-w-0 flex-1 items-center gap-2 font-semibold">
                    <input type="checkbox" checked={r.include} onChange={(e) => edit(s.id, { include: e.target.checked })} />
                    <span className="h-3 w-3 shrink-0" style={{ background: s.color }} />
                    <span className="truncate">{s.name}</span>
                  </label>
                  {r.include && (
                    <div className="flex flex-wrap gap-1" role="radiogroup" aria-label={`How is ${s.name} going?`}>
                      {LEVELS.map(([v, label]) => (
                        <button
                          key={v}
                          type="button"
                          role="radio"
                          aria-checked={r.level === v}
                          onClick={() => edit(s.id, { level: v })}
                          className={`px-2.5 py-1 text-sm ${r.level === v ? levelClass(v) : 'text-muted hover:text-ink'}`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                {r.include && (
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    <input
                      className="input text-sm"
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={100}
                      placeholder="Last marks %"
                      aria-label={`${s.name}: last test marks in percent`}
                      value={r.scoreText}
                      onChange={(e) => edit(s.id, { scoreText: e.target.value })}
                    />
                    <input
                      className="input text-sm"
                      placeholder="Chapters still to cover, e.g. Ch 7-9"
                      aria-label={`${s.name}: chapters left`}
                      value={r.note}
                      onChange={(e) => edit(s.id, { note: e.target.value })}
                      maxLength={150}
                    />
                    <input
                      className="input text-sm sm:col-span-2"
                      placeholder={`Hard topics in ${s.name}, e.g. "organic reactions, electrolysis"`}
                      aria-label={`${s.name}: hard topics`}
                      value={r.hardTopics}
                      onChange={(e) => edit(s.id, { hardTopics: e.target.value })}
                      maxLength={150}
                    />
                    <input
                      className="input text-sm sm:col-span-2"
                      placeholder={`Improvement goal for ${s.name}, e.g. "stop silly mistakes"`}
                      aria-label={`${s.name}: improvement goal`}
                      value={r.goal}
                      onChange={(e) => edit(s.id, { goal: e.target.value })}
                      maxLength={150}
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <div className="flex gap-2">
          <input
            className="input flex-1"
            placeholder="Add a subject, e.g. Chemistry"
            value={newSubject}
            onChange={(e) => setNewSubject(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), void addSubject())}
            maxLength={60}
          />
          <button type="button" className="btn btn-ghost bg-surface-2" onClick={addSubject} disabled={!newSubject.trim()}>
            + Add
          </button>
        </div>
      </section>

      {/* 3. Time */}
      <section className="card space-y-4 p-5">
        <StepTitle n={3} title="How much time do you have?" hint="Count only real study time at home, not school or academy hours." />
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm font-semibold">
            On school days (Monâ€“Fri)
            <select className="input" value={weekday} onChange={(e) => setWeekday(Number(e.target.value))}>
              {HOURS.map((h) => (
                <option key={h} value={h}>
                  {fmtHours(h)} a day
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm font-semibold">
            On weekends (Satâ€“Sun)
            <select className="input" value={weekend} onChange={(e) => setWeekend(Number(e.target.value))}>
              {[0, ...HOURS].map((h) => (
                <option key={h} value={h}>
                  {fmtHours(h)}
                  {h ? ' a day' : ''}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Usually start studying at
            <input className="input" type="time" value={start} onChange={(e) => setStart(e.target.value)} required />
          </label>
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Rest day
            <select className="input" value={restDay} onChange={(e) => setRestDay(Number(e.target.value))}>
              <option value={-1}>No rest day</option>
              {DAYS.map((d, i) => (
                <option key={d} value={i}>
                  {d}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="text-sm text-muted">
          Thatâ€™s about <b className="text-ink">{weeklyHours} hours a week</b>.{' '}
          {weeklyHours > 45 ? 'Thatâ€™s a lot! Leave time for sleep and breaks ðŸ’œ' : weeklyHours < 5 ? 'A little more would really help.' : ''}
        </p>
      </section>

      {/* 4. Extras */}
      <section className="card space-y-4 p-5">
        <StepTitle n={4} title="Anything else?" />
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Notes for Buddy (optional)
          <textarea
            className="input min-h-20 resize-y"
            placeholder="e.g. Practicals are in March, I want to do 2 past papers a week, academy on Tue/Thu evenings"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={300}
          />
        </label>
        <div className="text-sm font-semibold">
          <div className="mb-1">Plan language</div>
          <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="Plan language">
            {LANGS.map(([v, label]) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={language === v}
                onClick={() => setLanguage(v)}
                className={`btn text-sm ${language === v ? 'bg-primary-soft text-primary' : 'bg-surface-2 text-muted'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {problem && (
        <p role="alert" className="bg-danger-soft px-4 py-3 text-sm text-danger">
          {problem}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-primary text-lg">Make my plan âœ¨</button>
        {onCancel && (
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

function StepTitle({ n, title, hint }: { n: number; title: string; hint?: string }) {
  return (
    <div>
      <h2 className="flex items-center gap-2 text-xl font-bold">
        <span className="font-display flex h-7 w-7 items-center justify-center bg-primary-strong text-sm text-white">{n}</span>
        {title}
      </h2>
      {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
    </div>
  );
}

const levelClass = (l: PlanLevel) =>
  l === 'weak' ? 'bg-danger-soft text-danger' : l === 'strong' ? 'bg-emerald-950 text-emerald-300' : 'bg-primary-soft text-primary';
