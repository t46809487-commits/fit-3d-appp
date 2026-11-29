import React, { useState } from 'react';
import { Play, Check, Dumbbell, Activity, Moon, Layers } from 'lucide-react';
import { WLevel } from '../../data/wrestlingExercises';
import { WRESTLING_PROGRAMS, WEEKDAYS, buildSession, sessionMinutes } from '../../data/wrestlingPrograms';
import { LEVEL_STYLE, LevelBadge, SessionRequest, Store, fmtMin } from './shared';

interface Props {
  store: Store;
  onStart: (r: SessionRequest) => void;
  onOpenExercise: (id: string) => void;
}

export const ProgramsTab: React.FC<Props> = ({ store, onStart, onOpenExercise }) => {
  const { state } = store;
  const [level, setLevel] = useState<WLevel>(state.level);
  const program = WRESTLING_PROGRAMS.find((p) => p.level === level) ?? WRESTLING_PROGRAMS[0];
  const mine = state.level === level;
  const week = mine ? state.week : 1;
  const w = program.weeks.find((x) => x.week === week) ?? program.weeks[0];

  return (
    <div className="space-y-5">
      <div className="grid gap-3 md:grid-cols-3">
        {WRESTLING_PROGRAMS.map((p) => {
          const on = p.level === level;
          return (
            <button
              key={p.id}
              onClick={() => setLevel(p.level)}
              className={`text-left rounded-3xl border p-4 space-y-2 transition active:scale-[0.99] ${on ? 'border-red-500 bg-red-950/20' : 'border-neutral-800 bg-neutral-900/70 hover:border-neutral-600'}`}
            >
              <div className="flex items-center justify-between">
                <LevelBadge level={p.level} showDifficulty />
                {state.level === p.level && <span className="text-[10px] font-black uppercase text-red-400">My level</span>}
              </div>
              <div className="text-lg font-black text-white">{p.title}</div>
              <p className="text-xs text-neutral-400">{p.tagline}</p>
              <div className="flex flex-wrap gap-1">
                {p.emphasis.map((t) => <span key={t} className="px-2 py-0.5 rounded-md bg-black/40 border border-neutral-800 text-[10px] text-neutral-300">{t}</span>)}
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-black text-white">{program.title}</h2>
        {!mine && (
          <button onClick={() => store.setLevel(level)} className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-black uppercase active:scale-95 transition">
            Use this program
          </button>
        )}
        {mine && <span className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-black inline-flex items-center gap-1"><Check className="w-3.5 h-3.5" /> Your current program</span>}
      </div>

      {/* 4 week progression */}
      <section className="rounded-3xl bg-neutral-900/80 border border-neutral-800 p-4 space-y-3">
        <h3 className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-2"><Layers className="w-4 h-4 text-red-500" /> 4-week progression</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {program.weeks.map((x) => {
            const on = week === x.week;
            return (
              <button
                key={x.week}
                disabled={!mine}
                onClick={() => store.setWeek(x.week)}
                className={`rounded-2xl border p-3 text-left transition active:scale-95 disabled:active:scale-100 ${on ? 'border-red-500 bg-red-950/30' : 'border-neutral-800 bg-black/30'} ${mine ? 'hover:border-neutral-600' : 'opacity-80'}`}
              >
                <div className="text-[10px] font-black uppercase tracking-wider text-neutral-400">Week {x.week}</div>
                <div className="text-sm font-black text-white">{x.title}</div>
                <div className="text-[10px] text-neutral-500 leading-tight mt-0.5">{x.note}</div>
              </button>
            );
          })}
        </div>
        {!mine && <p className="text-[11px] text-neutral-500">Press “Use this program” to choose a week and start tracking.</p>}
      </section>

      {/* weekly schedule */}
      <section className="space-y-3">
        <h3 className="text-xs font-black uppercase tracking-wider text-white">Weekly schedule — Week {week}: {w.title}</h3>
        <div className="grid gap-3 lg:grid-cols-2">
          {program.days.map((d) => {
            const items = buildSession(program, d, week);
            const minutes = items.length ? sessionMinutes(items) : 0;
            return (
              <div key={d.weekday} className={`rounded-3xl border p-4 space-y-3 ${d.type === 'rest' ? 'bg-neutral-950 border-neutral-900' : 'bg-neutral-900/80 border-neutral-800'}`}>
                <div className="flex items-start gap-3">
                  <div className={`shrink-0 w-11 h-11 rounded-2xl flex items-center justify-center ${d.type === 'workout' ? 'bg-red-600/20 text-red-400' : d.type === 'recovery' ? 'bg-sky-500/15 text-sky-300' : 'bg-neutral-900 text-neutral-500'}`}>
                    {d.type === 'workout' ? <Dumbbell className="w-5 h-5" /> : d.type === 'recovery' ? <Activity className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] font-black uppercase tracking-widest text-neutral-500">{WEEKDAYS[d.weekday]} • {d.type === 'workout' ? 'Training' : d.type === 'recovery' ? 'Recovery' : 'Rest'}</div>
                    <div className="text-base font-black text-white">{d.title}</div>
                    <div className="text-[11px] text-neutral-400">{d.focus}</div>
                  </div>
                  {d.type !== 'rest' && (
                    <div className="text-right shrink-0">
                      <div className="text-sm font-black text-white">{fmtMin(minutes)}</div>
                      <div className="text-[10px] text-neutral-500">{items.length} ex.</div>
                    </div>
                  )}
                </div>
                {d.type !== 'rest' && (
                  <>
                    <div className="flex flex-wrap gap-1.5">
                      {items.map((i) => (
                        <button key={i.exercise.id} onClick={() => onOpenExercise(i.exercise.id)}
                          className="px-2.5 py-1 rounded-lg bg-black/40 border border-neutral-800 text-[11px] text-neutral-200 hover:border-red-600/60 transition">
                          <span className={`inline-block w-1.5 h-1.5 rounded-full mr-1.5 ${LEVEL_STYLE[i.exercise.level].dot}`} />
                          {i.exercise.name}
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={() => onStart({ title: `${program.level} • ${d.title}`, items, level: program.level, programId: program.id, week })}
                      className="w-full py-3 rounded-2xl bg-red-600 hover:bg-red-500 text-white text-sm font-black flex items-center justify-center gap-2 active:scale-95 transition"
                    >
                      <Play className="w-4 h-4 fill-current" /> Start this workout
                    </button>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
