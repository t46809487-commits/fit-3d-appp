import React, { useState } from 'react';
import { Search, Play, Check, Flame, Dumbbell, Clock, Trophy, Moon, Activity } from 'lucide-react';
import { W_CATEGORIES, WCategory, WLevel, WRESTLING_EXERCISES } from '../../data/wrestlingExercises';
import { PROGRAM_BY_LEVEL, WEEKDAYS, buildSession, sessionMinutes } from '../../data/wrestlingPrograms';
import { dayKeyOf, distinctCompleted, streak, totalCompleted, totalSeconds, weekDays } from '../../services/wrestlingStore';
import { LEVEL_STYLE, SessionRequest, Store, fmtMin } from './shared';

interface Props {
  store: Store;
  onStart: (r: SessionRequest) => void;
  onOpenLibrary: (f: { query?: string; category?: WCategory | 'All' }) => void;
  onOpenExercise: (id: string) => void;
}

const LEVELS: WLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

export const DashboardTab: React.FC<Props> = ({ store, onStart, onOpenLibrary, onOpenExercise }) => {
  const { state } = store;
  const [query, setQuery] = useState('');
  const program = PROGRAM_BY_LEVEL[state.level];
  const now = new Date();
  const todayIdx = (now.getDay() + 6) % 7;
  const today = program.days[todayIdx];
  const todayKey = dayKeyOf(now);
  const items = buildSession(program, today, state.week);
  const minutes = items.length ? sessionMinutes(items) : 0;
  const ticked = state.checks[todayKey] ?? [];
  const tickedCount = items.filter((i) => ticked.includes(i.exercise.id)).length;
  const week = program.weeks.find((w) => w.week === state.week) ?? program.weeks[0];

  const calendar = weekDays(now);
  const doneDays = new Set(state.history.filter((h) => h.completedIds.length > 0).map((h) => h.dayKey));

  // next training day (used on rest days)
  let nextDay = today;
  for (let k = 1; k <= 7 && nextDay.type === 'rest'; k++) nextDay = program.days[(todayIdx + k) % 7];

  const startDay = (d: typeof today) => {
    const its = buildSession(program, d, state.week);
    onStart({ title: `${state.level} • ${d.title}`, items: its, level: state.level, programId: program.id, week: state.week });
  };

  const distinct = distinctCompleted(state);
  const stats = [
    { icon: <Check className="w-4 h-4" />, label: 'Exercises completed', value: String(totalCompleted(state)) },
    { icon: <Clock className="w-4 h-4" />, label: 'Training time', value: fmtMin(Math.round(totalSeconds(state) / 60)) },
    { icon: <Flame className="w-4 h-4" />, label: 'Day streak', value: `${streak(state)}` },
    { icon: <Dumbbell className="w-4 h-4" />, label: 'Sessions', value: String(state.history.length) },
  ];

  return (
    <div className="space-y-5">
      {/* hero */}
      <section className="relative overflow-hidden rounded-3xl border border-red-900/50 bg-gradient-to-br from-red-700/30 via-black to-black p-5 sm:p-7">
        <div className="absolute -right-10 -top-10 w-48 h-48 rounded-full bg-red-600/20 blur-3xl" />
        <div className="relative space-y-3">
          <div className="text-[11px] font-black uppercase tracking-[0.25em] text-red-500">FIT3D • Solo training</div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white">Wrestling Training</h1>
          <p className="text-sm text-neutral-300 max-w-xl">
            40 solo drills with a 3D coach. No partner, no equipment. Pick your level and follow the plan.
          </p>
          <div className="grid grid-cols-3 gap-2 max-w-md">
            {LEVELS.map((l) => (
              <button
                key={l}
                onClick={() => store.setLevel(l)}
                className={`py-2.5 rounded-xl text-xs font-black uppercase tracking-wide border transition active:scale-95 ${
                  state.level === l ? 'bg-white text-black border-white' : 'bg-black/40 text-neutral-300 border-neutral-700 hover:border-neutral-500'
                }`}
              >
                {l}
                <span className={`block text-[9px] font-bold ${state.level === l ? 'text-neutral-600' : 'text-neutral-500'}`}>{LEVEL_STYLE[l].label}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* search */}
      <form
        onSubmit={(e) => { e.preventDefault(); onOpenLibrary({ query: query.trim(), category: 'All' }); }}
        className="relative"
      >
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-500" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search 40 exercises… (try “sprawl” or “roll”)"
          className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-neutral-900 border border-neutral-800 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-red-600"
        />
      </form>

      {/* stats */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl bg-neutral-900/80 border border-neutral-800 p-4">
            <div className="flex items-center gap-1.5 text-red-500">{s.icon}<span className="text-[10px] font-black uppercase tracking-wider text-neutral-400">{s.label}</span></div>
            <div className="mt-1 text-2xl font-black text-white">{s.value}</div>
          </div>
        ))}
      </section>

      {/* progress tracker */}
      <section className="rounded-3xl bg-neutral-900/80 border border-neutral-800 p-4 space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-2"><Trophy className="w-4 h-4 text-red-500" /> Training progress</h2>
          <span className="text-xs font-bold text-neutral-400">{distinct}/{WRESTLING_EXERCISES.length} exercises tried</span>
        </div>
        <div className="h-3 rounded-full bg-neutral-800 overflow-hidden">
          <div className="h-full rounded-full bg-gradient-to-r from-red-700 to-red-500 transition-all" style={{ width: `${(distinct / WRESTLING_EXERCISES.length) * 100}%` }} />
        </div>
        <p className="text-[11px] text-neutral-500">Program: {program.title} • Week {state.week} “{week.title}”: {week.note}</p>
      </section>

      {/* today's plan */}
      <section className="rounded-3xl bg-neutral-900/80 border border-neutral-800 p-4 sm:p-5 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[10px] font-black uppercase tracking-widest text-red-500">Today • {WEEKDAYS[todayIdx]}</div>
            <h2 className="text-xl font-black text-white">{today.title}</h2>
            <p className="text-xs text-neutral-400">{today.focus}</p>
          </div>
          {today.type !== 'rest' && (
            <div className="text-right shrink-0">
              <div className="text-lg font-black text-white">{fmtMin(minutes)}</div>
              <div className="text-[10px] uppercase font-bold text-neutral-500">{items.length} exercises</div>
            </div>
          )}
        </div>

        {today.type === 'rest' ? (
          <div className="rounded-2xl bg-black/40 border border-neutral-800 p-4 flex items-center gap-3">
            <Moon className="w-8 h-8 text-sky-400 shrink-0" />
            <div className="text-sm text-neutral-300">
              Rest day: your muscles grow while you rest. Next session: <b className="text-white">{nextDay.title}</b>.
            </div>
          </div>
        ) : (
          <ul className="space-y-1.5">
            {items.map((it) => {
              const checked = ticked.includes(it.exercise.id);
              return (
                <li key={it.exercise.id} className="flex items-center gap-3 rounded-2xl bg-black/30 border border-neutral-800 px-3 py-2">
                  <button
                    onClick={() => store.toggleCheck(it.exercise.id, todayKey)}
                    aria-label={checked ? 'Mark not done' : 'Mark done'}
                    className={`shrink-0 w-7 h-7 rounded-lg border-2 flex items-center justify-center active:scale-90 transition ${checked ? 'bg-emerald-500 border-emerald-500' : 'border-neutral-600'}`}
                  >
                    {checked && <Check className="w-4 h-4 text-black" />}
                  </button>
                  <button onClick={() => onOpenExercise(it.exercise.id)} className="min-w-0 flex-1 text-left">
                    <div className={`text-sm font-bold truncate ${checked ? 'text-neutral-500 line-through' : 'text-white'}`}>{it.exercise.name}</div>
                    <div className="text-[10px] text-neutral-500">{it.sets} × {it.seconds ? `${it.seconds}s` : `${it.reps} reps`} • rest {it.rest}s</div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <div className="flex items-center gap-3">
          {today.type !== 'rest' && (
            <span className="text-[11px] font-bold text-neutral-400">{tickedCount}/{items.length} done today</span>
          )}
          <button
            onClick={() => startDay(today.type === 'rest' ? nextDay : today)}
            className="ml-auto px-6 py-3.5 rounded-2xl bg-red-600 hover:bg-red-500 text-white font-black text-sm tracking-wide flex items-center gap-2 active:scale-95 transition shadow-lg shadow-red-700/30"
          >
            <Play className="w-5 h-5 fill-current" />
            {today.type === 'rest' ? 'Start next workout' : 'Start Workout'}
          </button>
        </div>
      </section>

      {/* weekly calendar */}
      <section className="rounded-3xl bg-neutral-900/80 border border-neutral-800 p-4 space-y-3">
        <h2 className="text-xs font-black uppercase tracking-wider text-white">Weekly training calendar</h2>
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {calendar.map((c) => {
            const d = program.days[c.weekday];
            const isToday = c.key === todayKey;
            const finished = doneDays.has(c.key);
            return (
              <button
                key={c.key}
                onClick={() => d.type !== 'rest' && startDay(d)}
                disabled={d.type === 'rest'}
                title={d.title}
                className={`rounded-2xl border p-2 text-center transition active:scale-95 disabled:active:scale-100 ${
                  isToday ? 'border-red-500 bg-red-950/30' : 'border-neutral-800 bg-black/30'
                }`}
              >
                <div className="text-[10px] font-black uppercase text-neutral-400">{WEEKDAYS[c.weekday]}</div>
                <div className="text-base font-black text-white">{c.date.getDate()}</div>
                <div className="mt-1 flex justify-center h-5 items-center">
                  {finished ? <Check className="w-4 h-4 text-emerald-400" />
                    : d.type === 'workout' ? <Dumbbell className="w-4 h-4 text-red-500" />
                    : d.type === 'recovery' ? <Activity className="w-4 h-4 text-sky-400" />
                    : <Moon className="w-4 h-4 text-neutral-600" />}
                </div>
                <div className="hidden sm:block mt-1 text-[9px] leading-tight text-neutral-500 truncate">{d.type === 'rest' ? 'Rest' : d.title}</div>
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-3 text-[10px] text-neutral-500">
          <span className="flex items-center gap-1"><Dumbbell className="w-3 h-3 text-red-500" /> Training</span>
          <span className="flex items-center gap-1"><Activity className="w-3 h-3 text-sky-400" /> Recovery</span>
          <span className="flex items-center gap-1"><Moon className="w-3 h-3 text-neutral-500" /> Rest</span>
          <span className="flex items-center gap-1"><Check className="w-3 h-3 text-emerald-400" /> Finished</span>
        </div>
      </section>

      {/* categories */}
      <section className="space-y-2">
        <h2 className="text-xs font-black uppercase tracking-wider text-white">Exercise categories</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {W_CATEGORIES.map((c) => {
            const list = WRESTLING_EXERCISES.filter((e) => e.category === c.id);
            return (
              <button
                key={c.id}
                onClick={() => onOpenLibrary({ category: c.id })}
                className="rounded-3xl bg-neutral-900/80 border border-neutral-800 hover:border-red-600/60 p-4 text-left active:scale-95 transition"
              >
                <div className="text-2xl">{c.emoji}</div>
                <div className="mt-1 text-sm font-black text-white">{c.label}</div>
                <div className="text-[11px] text-neutral-400">{c.blurb}</div>
                <div className="mt-2 text-[10px] font-black text-red-400">{list.length} exercises</div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
