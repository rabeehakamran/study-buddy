import { useEffect, useState } from 'react';
import { supabase } from './supabase';
import { toISODate, todayISO } from './format';

/** A day counts toward the streak with at least 25 minutes of focus. */
export const STREAK_SECONDS = 25 * 60;

/** Earning a streak freeze requires 3 h of focus in a single day. */
export const FREEZE_EARN_SECONDS = 3 * 60 * 60; // 10 800 s

/** Maximum freeze tokens a student can bank. */
export const FREEZE_MAX = 3;

export const userTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export type DayTotal = { d: string; secs: number; pomodoros: number };
export type StreakResult = {
  current: number;
  best: number;
  todayDone: boolean;
  /** Number of freeze tokens currently banked (0 if the migration hasn't run yet). */
  freezeTokens: number;
  /** True if a freeze was consumed today to protect yesterday's streak. */
  freezeUsedToday: boolean;
};

export function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  return toISODate(new Date(y, m - 1, d + n));
}

/** Monday of the week containing `iso`. */
export function weekStart(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dow = (new Date(y, m - 1, d).getDay() + 6) % 7;
  return addDays(iso, -dow);
}

/**
 * Compute streak lengths from a per-day seconds map.
 * `frozenDays` is a set of ISO dates that were missed but covered by a freeze token —
 * those days count as qualifying for streak purposes.
 */
export function computeStreaks(
  byDay: Map<string, number>,
  frozenDays: Set<string> = new Set(),
  freezeTokens = 0,
): StreakResult {
  const today = todayISO();
  const qualifies = (iso: string) => (byDay.get(iso) ?? 0) >= STREAK_SECONDS || frozenDays.has(iso);

  // Current streak: walk backwards from today (or yesterday if today isn't done yet).
  let current = 0;
  let day = qualifies(today) ? today : addDays(today, -1);
  while (qualifies(day)) {
    current++;
    day = addDays(day, -1);
  }

  // Best streak over the whole history (including frozen days).
  const allQualifyingDays = new Set([
    ...[...byDay.keys()].filter((d) => (byDay.get(d) ?? 0) >= STREAK_SECONDS),
    ...frozenDays,
  ]);
  const sortedDays = [...allQualifyingDays].sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of sortedDays) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }

  return {
    current,
    best: Math.max(best, current),
    todayDone: qualifies(today),
    freezeTokens,
    freezeUsedToday: frozenDays.has(addDays(today, -1)),
  };
}

export function fmtHours(seconds: number) {
  const m = Math.round(seconds / 60);
  if (m < 60) return `${m}m`;
  return m % 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m / 60}h`;
}

/**
 * Load per-day totals, freeze token balance, and auto-consume a freeze if
 * yesterday was a miss and the student has tokens banked.
 *
 * The freeze consumption is best-effort: if the DB function isn't deployed yet
 * (migration 009 not run) the hook fails silently and returns 0 tokens.
 */
export function useDailyTotals(days = 366) {
  const [byDay, setByDay] = useState<Map<string, DayTotal>>(new Map());
  const [frozenDays, setFrozenDays] = useState<Set<string>>(new Set());
  const [freezeTokens, setFreezeTokens] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const tz = userTimeZone();
    const today = todayISO();
    const yesterday = addDays(today, -1);

    async function load() {
      // 1. Fetch daily totals (always works, existing migration).
      const { data, error: totalsErr } = await supabase.rpc('my_daily_totals', {
        tz,
        num_days: days,
      });
      if (!alive) return;
      if (totalsErr) {
        setError(totalsErr.message);
        setLoading(false);
        return;
      }
      const dayMap = new Map(
        ((data ?? []) as DayTotal[]).map((r) => [r.d.slice(0, 10), r]),
      );
      setByDay(dayMap);

      // 2. Fetch freeze token balance (graceful: 0 if 009 not run yet).
      let tokens = 0;
      try {
        const { data: tokData } = await supabase.rpc('my_streak_freeze_tokens');
        if (!alive) return;
        tokens = Number(tokData ?? 0);
      } catch {
        /* 009 not deployed yet — carry on with 0 tokens */
      }

      // 3. Auto-consume a freeze if yesterday was a miss and tokens are available.
      //    We only do this once per session (the consume function is guarded server-side too).
      const yesterdaySecs = (dayMap.get(yesterday)?.secs ?? 0);
      const frozenSet = new Set<string>();
      if (tokens > 0 && yesterdaySecs < STREAK_SECONDS) {
        try {
          const { data: newBal } = await supabase.rpc('consume_streak_freeze', {
            tz,
            missed_day: yesterday,
          });
          if (!alive) return;
          if (typeof newBal === 'number' && newBal >= 0) {
            // Freeze successfully consumed: treat yesterday as qualifying.
            frozenSet.add(yesterday);
            tokens = newBal;
          }
        } catch {
          /* ignore if function unavailable */
        }
      }

      if (!alive) return;
      setFrozenDays(frozenSet);
      setFreezeTokens(tokens);
      setLoading(false);
    }

    void load();
    return () => {
      alive = false;
    };
  }, [days]);

  const secsByDay = new Map([...byDay].map(([k, v]) => [k, v.secs]));
  return {
    byDay,
    secsByDay,
    frozenDays,
    loading,
    error,
    streaks: computeStreaks(secsByDay, frozenDays, freezeTokens),
  };
}
