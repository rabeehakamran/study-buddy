import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { useProfile } from '../auth/ProfileProvider';
import { levelLabel } from '../lib/education';
import { getTextbooks } from '../lib/textbooks';
import { supabase } from '../lib/supabase';
import { useRows } from '../lib/useRows';
import type { Subject } from '../lib/types';
import { makeQuiz, type MCQQuestion, type Quiz as QuizData, type QuizRequest } from '../lib/ai';
import ErrorBanner from '../components/ErrorBanner';
import PageHeader from '../components/PageHeader';
import Mascot from '../pixel/Mascot';
import PixelArt from '../pixel/PixelArt';
import { QUESTION, QUESTION_PALETTE, type Mood } from '../pixel/sprites';

type Result = {
  id: string;
  subject_name: string | null;
  topic: string | null;
  title: string | null;
  difficulty: string;
  score: number;
  total: number;
  created_at: string;
};
type Setup = QuizRequest & { subjectId: string };

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const LANG_LABEL = { english: 'English', roman: 'Hinglish / Roman Urdu', urdu: 'اردو' } as const;

export default function Quiz() {
  const { session } = useAuth();
  const prefsKey = `sb.quizprefs.${session!.user.id}`;
  const subjects = useRows<Subject>('subjects', 'position');
  const navigate = useNavigate();
  const level = levelLabel(useProfile().profile);
  const { profile } = useProfile();
  const textbooks = getTextbooks(profile?.grade ?? null, profile?.board ?? null);

  const [setup, setSetup] = useState<Setup>(() => {
    const base: Setup = {
      subjectId: '',
      subject: '',
      topic: '',
      grade: '',
      difficulty: 'medium',
      count: 5,
      language: 'english',
      questionType: 'mcq',
    };
    try {
      return { ...base, ...JSON.parse(localStorage.getItem(prefsKey) ?? '{}'), topic: '' };
    } catch {
      return base;
    }
  });

  const [quiz, setQuiz] = useState<QuizData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [index, setIndex] = useState(0);

  // MCQ state: chosen option index per question (null = unanswered)
  const [mcqAnswers, setMcqAnswers] = useState<(number | null)[]>([]);
  // Subjective state: written answer per question
  const [subjAnswers, setSubjAnswers] = useState<string[]>([]);

  // finished = show results/review screen
  const [finished, setFinished] = useState(false);
  const [history, setHistory] = useState<Result[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    supabase
      .from('quiz_results')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(8)
      .then(({ data, error }) => (error ? setError(error.message) : setHistory((data ?? []) as Result[])));
    return () => abortRef.current?.abort();
  }, []);

  const subjectName = (id: string) => subjects.rows.find((s) => s.id === id)?.name ?? '';

  async function start(e?: FormEvent) {
    e?.preventDefault();
    const subject = setup.subjectId ? subjectName(setup.subjectId) : setup.subject;
    if (!subject.trim() && !setup.topic.trim()) return setError('Pick a subject or type a topic first.');
    try { localStorage.setItem(prefsKey, JSON.stringify({ ...setup, topic: '' })); } catch { /* ignore */ }
    setError(null);
    setLoading(true);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const q = await makeQuiz({ ...setup, subject }, ctrl.signal);
      setQuiz(q);
      setIndex(0);
      setMcqAnswers(q.questions.map(() => null));
      setSubjAnswers(q.questions.map(() => ''));
      setFinished(false);
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  // ── MCQ: pick an option ──
  function chooseMCQ(option: number) {
    if (mcqAnswers[index] !== null) return;
    setMcqAnswers((a) => a.map((v, i) => (i === index ? option : v)));
  }

  // ── Both types: advance or finish ──
  async function next() {
    if (!quiz) return;
    if (index < quiz.questions.length - 1) {
      setIndex(index + 1);
      return;
    }
    // Last question done — finish and save score
    setFinished(true);
    const mcqQs = quiz.questions.filter((q): q is MCQQuestion => q.type === 'mcq');
    const score = mcqQs.filter((q) => mcqAnswers[quiz.questions.indexOf(q)] === q.answer_index).length;

    const { data, error } = await supabase
      .from('quiz_results')
      .insert({
        subject_id: setup.subjectId || null,
        subject_name: (setup.subjectId ? subjectName(setup.subjectId) : setup.subject).slice(0, 60) || null,
        topic: setup.topic.slice(0, 120) || null,
        title: quiz.title.slice(0, 120),
        difficulty: setup.difficulty,
        score,
        total: quiz.questions.length,
      })
      .select()
      .single();
    if (error) setError(`Couldn't save your score: ${error.message}`);
    else setHistory((h) => [data as Result, ...h].slice(0, 8));
  }

  // ── Ask Buddy to improve a subjective answer ──
  function askBuddySubjective(qi: number) {
    if (!quiz) return;
    const q = quiz.questions[qi];
    if (q.type !== 'subjective') return;
    const myAnswer = subjAnswers[qi].trim();
    const prompt =
      `I answered a written quiz question. Please read my answer, compare it to the model answer, ` +
      `tell me what I got right, what key points I missed, and give me an improved version of my answer.\n\n` +
      `**Question:** ${q.question}\n\n` +
      `**My answer:** ${myAnswer || '(I left this blank)'}\n\n` +
      `**Model answer:** ${q.model_answer}`;
    navigate('/tutor', { state: { prompt } });
  }

  // ── Ask Buddy to explain a wrong MCQ answer ──
  function askBuddyMCQ(qi: number) {
    if (!quiz) return;
    const q = quiz.questions[qi];
    if (q.type !== 'mcq') return;
    const mine = mcqAnswers[qi];
    const prompt =
      `I got this quiz question wrong:\n\n"${q.question}"\n\n` +
      `I chose: ${mine !== null ? q.options[mine] : '(no answer)'}\n` +
      `Correct answer: ${q.options[q.answer_index]}\n\nCan you explain it simply?`;
    navigate('/tutor', { state: { prompt } });
  }

  function reset() {
    setQuiz(null);
    setFinished(false);
  }

  // ─────────────────────────── Loading ───────────────────────────
  if (loading) {
    return (
      <div className="card mx-auto flex max-w-lg flex-col items-center gap-4 p-10 text-center">
        <Mascot mood="focus" className="w-24" />
        <p className="font-display animate-twinkle text-2xl">Buddy is writing your quiz…</p>
        <p className="text-sm text-muted">
          {setup.questionType === 'mcq'
            ? 'Every answer gets checked twice, so this takes a little while ✏️'
            : 'Writing thoughtful questions just for you ✏️'}
        </p>
        <button className="btn btn-ghost" onClick={() => abortRef.current?.abort()}>Cancel</button>
      </div>
    );
  }

  // ─────────────────────────── Results / Review ───────────────────────────
  if (quiz && finished) {
    const isSubjective = quiz.questions.every((q) => q.type === 'subjective');
    const mcqQs = quiz.questions.filter((q): q is MCQQuestion => q.type === 'mcq');
    const mcqScore = mcqQs.filter((q) => mcqAnswers[quiz.questions.indexOf(q)] === q.answer_index).length;
    const pct = mcqQs.length > 0 ? mcqScore / mcqQs.length : 1;
    const mood: Mood = isSubjective ? 'happy' : pct >= 0.7 ? 'happy' : pct >= 0.4 ? 'focus' : 'sad';
    const message = isSubjective
      ? `All done! Check how you did below, then ask Buddy to improve any answer 💜`
      : pct === 1
        ? `PERFECT SCORE! You're a genius 🌟`
        : pct >= 0.7
          ? 'Amazing job! 🎉'
          : pct >= 0.4
            ? 'Good try! Practice makes perfect 💪'
            : `That was a tough one. Let's learn it together 💜`;

    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <ErrorBanner message={error} onClose={() => setError(null)} />

        {/* Score hero */}
        <section className="card flex flex-col items-center gap-3 p-8 text-center">
          <Mascot mood={mood} className="w-24" />
          {mcqQs.length > 0 && (
            <div className="font-display text-6xl font-bold">{mcqScore}/{mcqQs.length}</div>
          )}
          <p className="font-display text-xl text-primary">{message}</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <button className="btn btn-primary" onClick={() => start()}>Another quiz on this ✨</button>
            <button className="btn btn-ghost" onClick={reset}>New topic</button>
          </div>
        </section>

        {/* Review list */}
        <section className="card p-4">
          <h2 className="mb-1 text-xl font-bold">Review</h2>
          {isSubjective && (
            <p className="mb-4 text-sm text-muted">
              Compare your answers to the model answers below. Click <b>"Ask Buddy"</b> on any question to get a better version of your answer.
            </p>
          )}
          <ol className="space-y-5">
            {quiz.questions.map((q, i) => {
              if (q.type === 'subjective') {
                const myAnswer = subjAnswers[i].trim();
                return (
                  <li key={i} className="space-y-3 bg-surface-2 p-4">
                    <p className="font-semibold leading-snug">
                      <span className="mr-2 text-primary">Q{i + 1}.</span>{q.question}
                    </p>

                    {/* Student's answer */}
                    <div className="rounded border border-line p-3">
                      <p className="mb-1 text-xs font-bold uppercase tracking-wide text-muted">Your answer</p>
                      {myAnswer
                        ? <p className="text-sm">{myAnswer}</p>
                        : <p className="text-sm italic text-muted">You left this blank.</p>}
                    </div>

                    {/* Model answer */}
                    <div className="rounded border border-primary/30 bg-primary-soft p-3">
                      <p className="mb-1 text-xs font-bold uppercase tracking-wide text-primary">Model answer</p>
                      <p className="text-sm">{q.model_answer}</p>
                      {q.explanation && (
                        <p className="mt-2 text-xs text-muted">{q.explanation}</p>
                      )}
                    </div>

                    {/* Ask Buddy CTA */}
                    <button
                      className="btn btn-primary w-full"
                      onClick={() => askBuddySubjective(i)}
                    >
                      Ask Buddy to improve my answer 💬
                    </button>
                  </li>
                );
              }

              // MCQ review
              const right = mcqAnswers[i] === q.answer_index;
              return (
                <li key={i} className="bg-surface-2 p-3">
                  <p className="font-semibold">
                    {right ? '✅' : '❌'} {i + 1}. {q.question}
                  </p>
                  {!right && mcqAnswers[i] !== null && (
                    <p className="mt-1 text-sm text-danger">Your answer: {q.options[mcqAnswers[i]!]}</p>
                  )}
                  <p className="mt-1 text-sm">Correct: <b className="text-primary">{q.options[q.answer_index]}</b></p>
                  <p className="mt-1 text-sm text-muted">{q.explanation}</p>
                  {!right && (
                    <button className="mt-2 text-sm font-semibold text-primary" onClick={() => askBuddyMCQ(i)}>
                      Ask Buddy to explain 💬
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    );
  }

  // ─────────────────────────── Playing ───────────────────────────
  if (quiz) {
    const q = quiz.questions[index];
    const isLast = index === quiz.questions.length - 1;

    // ── Subjective question card ──
    if (q.type === 'subjective') {
      const myAnswer = subjAnswers[index];
      // Allow advancing with an empty answer (student can leave blank)
      return (
        <div className="mx-auto max-w-3xl space-y-4">
          <QuizHeader
            quiz={quiz}
            index={index}
            // Mark a subjective question as "done" once the student has typed something OR moved past it
            progressItems={quiz.questions.map((_, i) => i < index || (i === index && myAnswer.trim().length > 0))}
            onReset={reset}
          />
          <p className="text-sm text-muted">
            Question {index + 1} of {quiz.questions.length} · Written answer
            <span className="ml-2 text-muted">— Buddy will review all answers at the end</span>
          </p>

          <section className="card space-y-4 p-6">
            <div className="flex items-center gap-2">
              <span className="rounded bg-primary-soft px-2 py-0.5 text-xs font-bold text-primary">Written</span>
            </div>
            <p className="font-display text-2xl leading-snug" dir="auto">{q.question}</p>

            <label className="flex flex-col gap-1 text-sm font-semibold">
              Your answer
              <textarea
                className="input min-h-32 resize-y text-sm font-normal"
                placeholder="Write your answer here… (you can leave it blank and still move on)"
                value={myAnswer}
                onChange={(e) =>
                  setSubjAnswers((a) => a.map((v, i) => (i === index ? e.target.value : v)))
                }
                dir="auto"
                autoFocus
              />
            </label>

            <div className="flex items-center gap-3">
              <button className="btn btn-primary flex-1" onClick={next}>
                {isLast ? 'Submit all answers →' : 'Next question →'}
              </button>
              {myAnswer.trim() === '' && (
                <span className="text-xs text-muted">You can skip and leave it blank</span>
              )}
            </div>
          </section>
        </div>
      );
    }

    // ── MCQ question card ──
    const mcqQ = q as MCQQuestion;
    const picked = mcqAnswers[index];
    const answered = picked !== null;
    const mcqCorrectSoFar = quiz.questions
      .filter((qq): qq is MCQQuestion => qq.type === 'mcq')
      .filter((qq) => mcqAnswers[quiz.questions.indexOf(qq)] === qq.answer_index).length;

    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <QuizHeader
          quiz={quiz}
          index={index}
          progressItems={quiz.questions.map((qq, i) =>
            qq.type === 'mcq' ? mcqAnswers[i] !== null : i < index,
          )}
          onReset={reset}
        />
        <p className="text-sm text-muted">
          Question {index + 1} of {quiz.questions.length}
          {` · ${mcqCorrectSoFar} correct so far`}
        </p>

        <section className="card space-y-4 p-6">
          <p className="font-display text-2xl leading-snug" dir="auto">{mcqQ.question}</p>
          <div className="grid gap-2">
            {mcqQ.options.map((opt, oi) => {
              const isRight = oi === mcqQ.answer_index;
              const isPicked = oi === picked;
              const style = !answered
                ? 'bg-surface-2 hover:bg-primary-soft'
                : isRight
                  ? 'bg-emerald-400 text-black'
                  : isPicked
                    ? 'bg-danger text-black'
                    : 'bg-surface-2 opacity-60';
              return (
                <button
                  key={oi}
                  onClick={() => chooseMCQ(oi)}
                  disabled={answered}
                  dir="auto"
                  className={`flex items-center gap-3 p-3 text-left transition ${style}`}
                >
                  <span className="font-display w-6 shrink-0 text-lg">{LETTERS[oi]}</span>
                  <span className="flex-1">{opt}</span>
                  {answered && isRight && <span aria-label="correct">✓</span>}
                  {answered && isPicked && !isRight && <span aria-label="your answer, wrong">✗</span>}
                </button>
              );
            })}
          </div>

          {answered && (
            <div className="flex flex-wrap items-start gap-3 bg-primary-soft p-3" role="status">
              <Mascot mood={picked === mcqQ.answer_index ? 'happy' : 'sad'} className="w-10 shrink-0" />
              <div className="flex-1 text-sm" dir="auto">
                <p className="font-display text-lg">{picked === mcqQ.answer_index ? 'Correct! 🎉' : 'Not quite!'}</p>
                <p>{mcqQ.explanation}</p>
              </div>
              <button className="btn btn-primary self-center" onClick={next} autoFocus>
                {isLast ? 'See my score' : 'Next →'}
              </button>
            </div>
          )}
        </section>
      </div>
    );
  }

  // ─────────────────────────── Setup form ───────────────────────────
  return (
    <div className="space-y-6">
      <PageHeader
        title="Quiz time"
        subtitle="Buddy makes a quiz on anything you're studying ✨"
        art={<PixelArt rows={QUESTION} palette={QUESTION_PALETTE} className="w-full" />}
      />
      <ErrorBanner message={error} onClose={() => setError(null)} />

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <form onSubmit={start} className="card space-y-4 p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm font-semibold">
              Subject
              <select className="input" value={setup.subjectId} onChange={(e) => setSetup({ ...setup, subjectId: e.target.value })}>
                <option value="">Other (type below)</option>
                {subjects.rows.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </label>
            {!setup.subjectId && (
              <label className="flex flex-col gap-1 text-sm font-semibold">
                Subject name
                <input
                  className="input"
                  placeholder="e.g. Chemistry"
                  value={setup.subject}
                  onChange={(e) => setSetup({ ...setup, subject: e.target.value })}
                  maxLength={60}
                />
              </label>
            )}
          </div>

          <label className="flex flex-col gap-1 text-sm font-semibold">
            Topic
            <input
              className="input"
              placeholder="e.g. Chapter 3: Acids and bases (leave empty for a mix)"
              value={setup.topic}
              onChange={(e) => setSetup({ ...setup, topic: e.target.value })}
              maxLength={120}
            />
          </label>

          <p className="bg-surface-2 px-3 py-2 text-sm">
            {level ? (
              <>Level: <b className="text-primary">{level}</b>{' '}
                <Link to="/profile" className="text-muted underline">change</Link>
              </>
            ) : (
              <>🎒 Add your class and board on your{' '}
                <Link to="/profile" className="font-semibold text-primary">Profile</Link>{' '}
                so questions match your syllabus.</>
            )}
          </p>

          {/* Question type */}
          <Segmented
            label="Question type"
            value={setup.questionType}
            options={[
              ['mcq', 'Multiple choice 🔤'],
              ['subjective', 'Written / subjective 📝'],
            ]}
            onChange={(v) => setSetup({ ...setup, questionType: v as 'mcq' | 'subjective' })}
          />
          {setup.questionType === 'subjective' && (
            <p className="rounded bg-surface-2 px-3 py-2 text-sm text-muted">
              📝 You write your answers to all questions first, then Buddy shows the model answers so you can compare — and you can ask Buddy to improve any answer.
            </p>
          )}

          <Segmented
            label="Difficulty"
            value={setup.difficulty}
            options={[
              ['easy', 'Easy 🌱'],
              ['medium', 'Medium ⭐'],
              ['hard', 'Hard 🔥'],
            ]}
            onChange={(v) => setSetup({ ...setup, difficulty: v })}
          />
          <Segmented
            label="Questions"
            value={String(setup.count) as '5' | '10'}
            options={[
              ['5', '5 quick'],
              ['10', '10 full'],
            ]}
            onChange={(v) => setSetup({ ...setup, count: Number(v) as 5 | 10 })}
          />
          <Segmented
            label="Language"
            value={setup.language}
            options={Object.entries(LANG_LABEL) as [QuizRequest['language'], string][]}
            onChange={(v) => setSetup({ ...setup, language: v })}
          />

          <button className="btn btn-primary w-full text-lg">Make my quiz ✨</button>
        </form>

        <div className="flex flex-col gap-6">
          {/* Recent quizzes */}
          <section className="card p-4">
            <h2 className="mb-3 text-xl font-bold">Recent quizzes</h2>
            {history.length === 0 ? (
              <p className="text-sm text-muted">No quizzes yet. Your scores will show up here!</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {history.map((r) => (
                  <li key={r.id} className="flex items-center gap-2 bg-surface-2 p-2">
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold">{r.title || r.topic || r.subject_name || 'Quiz'}</div>
                      <div className="truncate text-xs text-muted">
                        {[r.subject_name, r.difficulty, new Date(r.created_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })]
                          .filter(Boolean).join(' · ')}
                      </div>
                    </div>
                    <span className="font-display text-lg">{r.score}/{r.total}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Textbook panel */}
          {textbooks.length > 0 && (
            <section className="card p-4">
              <h2 className="mb-1 text-xl font-bold">📚 Your textbooks</h2>
              <p className="mb-3 text-xs text-muted">Official books for your class — open alongside your quiz!</p>
              <ul className="space-y-1.5">
                {textbooks.map((b) => (
                  <li key={b.url}>
                    <a
                      href={b.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-sm text-primary hover:underline"
                    >
                      <span>📖</span>
                      <span className="flex-1 truncate">{b.subject} — {b.title}</span>
                      <span className="shrink-0 text-xs text-muted">↗</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Shared quiz header ───────────────────────────────────────────────────────

function QuizHeader({
  quiz,
  index,
  progressItems,
  onReset,
}: {
  quiz: QuizData;
  index: number;
  progressItems: boolean[];
  onReset: () => void;
}) {
  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{quiz.title}</h1>
        <button
          className="btn btn-ghost text-sm"
          onClick={() => {
            if (confirm(`Quit this quiz? Your answers won't be saved.`)) onReset();
          }}
        >
          Quit
        </button>
      </div>
      <div
        className="flex gap-1"
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={quiz.questions.length}
        aria-valuenow={index + 1}
      >
        {quiz.questions.map((q, i) => (
          <div
            key={i}
            className={`h-3 flex-1 transition-colors ${
              progressItems[i]
                ? q.type === 'mcq'
                  ? 'bg-emerald-400'
                  : 'bg-primary'
                : i === index
                  ? 'bg-primary-soft'
                  : 'bg-surface-2'
            }`}
          />
        ))}
      </div>
    </>
  );
}

// ─── Segmented control ────────────────────────────────────────────────────────

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: [T, string][];
  onChange: (v: T) => void;
}) {
  return (
    <div className="text-sm font-semibold">
      <div className="mb-1">{label}</div>
      <div className="flex flex-wrap gap-1" role="radiogroup" aria-label={label}>
        {options.map(([v, text]) => (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={value === v}
            onClick={() => onChange(v)}
            className={`btn text-sm ${value === v ? 'bg-primary-soft text-primary' : 'bg-surface-2 text-muted'}`}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}
