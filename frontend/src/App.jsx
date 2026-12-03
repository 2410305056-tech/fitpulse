import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Award,
  Calendar,
  Dumbbell,
  Flame,
  PlusCircle,
  Trash2,
  TrendingUp,
  Trophy,
} from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const MUSCLE_GROUPS = ['Chest', 'Back', 'Legs', 'Shoulders', 'Arms'];
const FILTER_PILLS = ['All', ...MUSCLE_GROUPS];

const MUSCLE_BADGE_STYLES = {
  Chest: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  Back: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  Legs: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  Shoulders: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  Arms: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
};

function getTodayISO() {
  return new Date().toISOString().slice(0, 10);
}

function formatNumber(value) {
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 2,
  }).format(value);
}

function computePersonalRecords(workouts) {
  const byExercise = new Map();

  for (const entry of workouts) {
    const key = entry.exercise.trim().toLowerCase();
    const existing = byExercise.get(key);

    if (
      !existing ||
      entry.weightKg > existing.weightKg ||
      (entry.weightKg === existing.weightKg && entry.date > existing.date)
    ) {
      byExercise.set(key, entry);
    }
  }

  const records = Array.from(byExercise.values()).sort(
    (a, b) => b.weightKg - a.weightKg
  );

  return { byExercise, records };
}

export default function App() {
  const [workouts, setWorkouts] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState('All');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    exercise: '',
    muscleGroup: 'Chest',
    sets: '4',
    reps: '8',
    weightKg: '80',
    date: getTodayISO(),
  });

  useEffect(() => {
    fetchWorkouts();
  }, []);

  async function fetchWorkouts() {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`${API_BASE}/api/workouts`);
      if (!response.ok) {
        throw new Error(`Failed to fetch workouts (${response.status})`);
      }
      const data = await response.json();
      setWorkouts(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Unable to connect to the FitPulse API.');
    } finally {
      setLoading(false);
    }
  }

  async function handleAddWorkout(e) {
    e.preventDefault();
    setError('');

    const payload = {
      exercise: form.exercise.trim(),
      muscleGroup: form.muscleGroup,
      sets: Number(form.sets),
      reps: Number(form.reps),
      weightKg: Number(form.weightKg),
      date: form.date,
    };

    if (!payload.exercise) {
      setError('Please enter an exercise name.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(`${API_BASE}/api/workouts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const body = await response.json();
      if (!response.ok) {
        throw new Error(body.error || 'Failed to log workout.');
      }

      setWorkouts((prev) =>
        [body, ...prev].sort((a, b) => b.date.localeCompare(a.date))
      );
      setForm((prev) => ({
        ...prev,
        exercise: '',
      }));
    } catch (err) {
      setError(err.message || 'Could not save workout.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteWorkout(id) {
    setError('');
    setDeletingId(id);
    try {
      const response = await fetch(`${API_BASE}/api/workouts/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.error || 'Failed to delete workout.');
      }
      setWorkouts((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(err.message || 'Could not delete workout.');
    } finally {
      setDeletingId(null);
    }
  }

  const { byExercise: prMap, records: personalRecords } = useMemo(
    () => computePersonalRecords(workouts),
    [workouts]
  );

  const filteredWorkouts = useMemo(() => {
    if (selectedGroup === 'All') {
      return workouts;
    }
    return workouts.filter((w) => w.muscleGroup === selectedGroup);
  }, [workouts, selectedGroup]);

  const stats = useMemo(() => {
    const totalVolume = filteredWorkouts.reduce(
      (sum, w) => sum + w.sets * w.reps * w.weightKg,
      0
    );
    const totalSets = filteredWorkouts.reduce((sum, w) => sum + w.sets, 0);
    return {
      sessions: filteredWorkouts.length,
      totalVolume,
      totalSets,
    };
  }, [filteredWorkouts]);

  const groupCounts = useMemo(() => {
    const counts = { All: workouts.length };
    for (const group of MUSCLE_GROUPS) {
      counts[group] = 0;
    }
    for (const w of workouts) {
      if (counts[w.muscleGroup] !== undefined) {
        counts[w.muscleGroup] += 1;
      }
    }
    return counts;
  }, [workouts]);

  const previewVolume = useMemo(() => {
    const s = Number(form.sets) || 0;
    const r = Number(form.reps) || 0;
    const w = Number(form.weightKg) || 0;
    return Math.max(0, s * r * w);
  }, [form.sets, form.reps, form.weightKg]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Top Navigation / Header */}
      <header className="border-b border-slate-800/80 bg-slate-900/60 backdrop-blur-md sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <Activity className="h-6 w-6 text-slate-950 stroke-[2.5]" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">
                FitPulse
              </h1>
              <p className="text-xs text-slate-400">
                Workout &amp; Personal Record Logger
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs sm:text-sm">
            <div className="px-3 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700/70 flex items-center gap-2">
              <Dumbbell className="h-4 w-4 text-emerald-400" />
              <span className="text-slate-300">
                <strong className="text-white">{stats.sessions}</strong> logs
              </span>
            </div>
            <div className="px-3 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700/70 flex items-center gap-2">
              <Flame className="h-4 w-4 text-amber-400" />
              <span className="text-slate-300">
                <strong className="text-white">
                  {formatNumber(stats.totalVolume)}
                </strong>{' '}
                kg vol
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200 flex items-center justify-between gap-4">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError('')}
              className="text-xs font-medium text-rose-300 hover:text-white underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Personal Records (Max Weight) Highlight Banner */}
        <section
          aria-label="Personal Records"
          className="relative overflow-hidden rounded-2xl border border-amber-500/30 bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950/30 p-5 sm:p-6 shadow-xl"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-amber-500/15 border border-amber-500/30">
                <Trophy className="h-5 w-5 text-amber-400" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-semibold text-white">
                  Personal Records (Max Weight)
                </h2>
                <p className="text-xs text-slate-400">
                  Automatically computed top lifts across all logged exercises
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
              <Award className="h-3.5 w-3.5" />
              {personalRecords.length} Active PRs
            </span>
          </div>

          {personalRecords.length === 0 ? (
            <p className="text-sm text-slate-400">
              Log your first workout below to establish your Personal Records.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {personalRecords.slice(0, 5).map((pr) => (
                <div
                  key={pr.id}
                  className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 flex flex-col justify-between hover:border-amber-500/40 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-medium text-slate-400 truncate">
                      {pr.muscleGroup}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">
                      PR
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-white truncate">
                    {pr.exercise}
                  </p>
                  <div className="mt-2 flex items-baseline justify-between">
                    <span className="text-xl font-bold text-amber-400">
                      {formatNumber(pr.weightKg)}
                      <span className="text-xs font-medium text-amber-300/80 ml-1">
                        kg
                      </span>
                    </span>
                    <span className="text-[11px] text-slate-500">{pr.date}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Main Content Grid: Logger Form + Workout Log List */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Quick Workout Logger Form */}
          <section className="lg:col-span-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6 shadow-lg">
            <div className="flex items-center gap-2 mb-5">
              <PlusCircle className="h-5 w-5 text-emerald-400" />
              <h2 className="text-base font-semibold text-white">
                Quick Workout Logger
              </h2>
            </div>

            <form onSubmit={handleAddWorkout} className="space-y-4">
              <div>
                <label
                  htmlFor="exercise"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Exercise
                </label>
                <input
                  id="exercise"
                  type="text"
                  required
                  maxLength={80}
                  placeholder="e.g. Incline Dumbbell Press"
                  value={form.exercise}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, exercise: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="muscleGroup"
                    className="block text-xs font-medium text-slate-300 mb-1.5"
                  >
                    Muscle Group
                  </label>
                  <select
                    id="muscleGroup"
                    value={form.muscleGroup}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        muscleGroup: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  >
                    {MUSCLE_GROUPS.map((group) => (
                      <option key={group} value={group}>
                        {group}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="date"
                    className="block text-xs font-medium text-slate-300 mb-1.5"
                  >
                    Date
                  </label>
                  <input
                    id="date"
                    type="date"
                    required
                    value={form.date}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, date: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="sets"
                    className="block text-xs font-medium text-slate-300 mb-1.5"
                  >
                    Sets
                  </label>
                  <input
                    id="sets"
                    type="number"
                    min="1"
                    max="50"
                    required
                    value={form.sets}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, sets: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reps"
                    className="block text-xs font-medium text-slate-300 mb-1.5"
                  >
                    Reps
                  </label>
                  <input
                    id="reps"
                    type="number"
                    min="1"
                    max="200"
                    required
                    value={form.reps}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, reps: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="weightKg"
                    className="block text-xs font-medium text-slate-300 mb-1.5"
                  >
                    Weight (kg)
                  </label>
                  <input
                    id="weightKg"
                    type="number"
                    min="0"
                    max="1500"
                    step="0.5"
                    required
                    value={form.weightKg}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, weightKg: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="rounded-lg bg-slate-950/80 border border-slate-800 px-3.5 py-2.5 flex items-center justify-between text-xs">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
                  Estimated Volume
                </span>
                <span className="font-semibold text-emerald-300">
                  {formatNumber(previewVolume)} kg
                </span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 disabled:cursor-not-allowed text-slate-950 font-semibold text-sm py-2.5 px-4 transition-colors flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
              >
                <PlusCircle className="h-4 w-4" />
                {submitting ? 'Logging Workout...' : 'Log Workout'}
              </button>
            </form>
          </section>

          {/* Filter Pills & Workout Log List */}
          <section className="lg:col-span-8 space-y-4">
            {/* Muscle-group filter pills */}
            <div className="flex flex-wrap items-center gap-2">
              {FILTER_PILLS.map((pill) => {
                const active = selectedGroup === pill;
                return (
                  <button
                    key={pill}
                    type="button"
                    onClick={() => setSelectedGroup(pill)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all border flex items-center gap-1.5 ${
                      active
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-md shadow-emerald-500/20'
                        : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700 hover:text-white'
                    }`}
                  >
                    <span>{pill}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                        active
                          ? 'bg-slate-950/20 text-slate-950'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {groupCounts[pill] ?? 0}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Workout Log List */}
            {loading ? (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-10 text-center text-sm text-slate-400">
                Loading workout logs...
              </div>
            ) : filteredWorkouts.length === 0 ? (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-10 text-center space-y-2">
                <Dumbbell className="h-8 w-8 text-slate-600 mx-auto" />
                <p className="text-sm font-medium text-slate-300">
                  No workouts found for {selectedGroup}.
                </p>
                <p className="text-xs text-slate-500">
                  Use the Quick Workout Logger to record a session.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredWorkouts.map((workout) => {
                  const volume = workout.sets * workout.reps * workout.weightKg;
                  const recordEntry = prMap.get(
                    workout.exercise.trim().toLowerCase()
                  );
                  const isPR = recordEntry && recordEntry.id === workout.id;
                  const badgeStyle =
                    MUSCLE_BADGE_STYLES[workout.muscleGroup] ||
                    'bg-slate-800 text-slate-300 border-slate-700';

                  return (
                    <article
                      key={workout.id}
                      className={`rounded-2xl border p-4 sm:p-5 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                        isPR
                          ? 'border-amber-500/40 bg-slate-900/90'
                          : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-semibold text-white">
                            {workout.exercise}
                          </h3>
                          <span
                            className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${badgeStyle}`}
                          >
                            {workout.muscleGroup}
                          </span>
                          {isPR && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
                              <Trophy className="h-3 w-3" />
                              PR
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                          <span>
                            <strong className="text-slate-200">
                              {workout.sets}
                            </strong>{' '}
                            sets ×{' '}
                            <strong className="text-slate-200">
                              {workout.reps}
                            </strong>{' '}
                            reps
                          </span>
                          <span>
                            Weight:{' '}
                            <strong className="text-slate-200">
                              {formatNumber(workout.weightKg)} kg
                            </strong>
                          </span>
                          <span className="inline-flex items-center gap-1 text-slate-400">
                            <Calendar className="h-3.5 w-3.5 text-slate-500" />
                            {workout.date}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-4 border-t sm:border-t-0 border-slate-800 pt-3 sm:pt-0">
                        <div className="text-left sm:text-right">
                          <p className="text-[11px] uppercase tracking-wider text-slate-500 font-medium">
                            Volume
                          </p>
                          <p className="text-base font-bold text-emerald-400">
                            {formatNumber(volume)}{' '}
                            <span className="text-xs font-medium text-emerald-300/80">
                              kg
                            </span>
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteWorkout(workout.id)}
                          disabled={deletingId === workout.id}
                          aria-label={`Delete ${workout.exercise}`}
                          className="p-2 rounded-lg border border-slate-800 bg-slate-950/70 text-slate-400 hover:text-rose-400 hover:border-rose-500/40 hover:bg-rose-500/10 disabled:opacity-50 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
