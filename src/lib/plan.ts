import { todayISO } from './format';

export type PlanLevel = 'weak' | 'okay' | 'strong';
export type PlanSubjectInput = {
  name: string;
  level: PlanLevel;
  score: number | null;
  note: string;
  /** Specific topics the student finds hardest, e.g. "organic reactions, electrolysis" */
  hardTopics: string;
  /** What the student most wants to improve, e.g. "stop making silly mistakes in numericals" */
  goal: string;
};
export type PlanInputs = {
  exam_name: string;
  exam_date: string; // YYYY-MM-DD
  hours_weekday: number;
  hours_weekend: number;
  rest_day: number; // -1 = none, 0 = Monday ... 6 = Sunday
  start_time: string; // HH:MM
  language: 'english' | 'roman' | 'urdu';
  subjects: PlanSubjectInput[];
  notes: string;
};

export type PlanBlock = { subject: string; minutes: number; activity: string };
export type PlanStage = { label: string; start: string; end: string; focus: string; goals: { subject: string; goal: string }[] };
export type PlanBody = {
  title: string;
  summary: string;
  strategy: string[];
  weekly: { day: number; blocks: PlanBlock[] }[];
  stages: PlanStage[];
  tips: string[];
};
export type StudyPlan = {
  id: string;
  created_at: string;
  exam_name: string;
  exam_date: string;
  inputs: PlanInputs;
  plan: PlanBody;
  done: string[]; // "stage-goal" keys, e.g. "2-1"
};

/** Short break between blocks when placing them in the timetable. */
export const BREAK_MINUTES = 10;

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
const toHHMM = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

/** Blocks laid out one after another from the start time, with short breaks; anything past midnight is dropped. */
export function scheduleDay(blocks: PlanBlock[], start: string): (PlanBlock & { start: string; end: string })[] {
  let t = toMin(start);
  const out: (PlanBlock & { start: string; end: string })[] = [];
  for (const b of blocks) {
    if (t + b.minutes > 23 * 60 + 59) break;
    out.push({ ...b, start: toHHMM(t), end: toHHMM(t + b.minutes) });
    t += b.minutes + BREAK_MINUTES;
  }
  return out;
}

/** Index of the stage today falls in (before the first → 0, after the last → last). */
export function currentStageIndex(stages: PlanStage[], today = todayISO()): number {
  const i = stages.findIndex((s) => today >= s.start && today <= s.end);
  if (i >= 0) return i;
  return stages.length && today > stages[stages.length - 1].end ? stages.length - 1 : 0;
}

/** Plans saved in the database are only shown if they look right (defensive: it's JSON). */
export function isUsablePlan(p: unknown): p is StudyPlan {
  const x = p as StudyPlan | null;
  return (
    !!x &&
    typeof x.id === 'string' &&
    !!x.plan &&
    Array.isArray(x.plan.weekly) &&
    Array.isArray(x.plan.stages) &&
    x.plan.stages.every((s) => s && Array.isArray(s.goals)) &&
    Array.isArray(x.done)
  );
}

export const goalKey = (stage: number, goal: number) => `${stage}-${goal}`;
