import React from 'react';
import { Heart, Trash2, Clock, Flame, Check } from 'lucide-react';
import { WRESTLING_BY_ID } from '../../data/wrestlingExercises';
import { WEEKDAYS } from '../../data/wrestlingPrograms';
import { dayKeyOf, streak, totalCompleted, totalSeconds, weekDays, weekSeconds } from '../../services/wrestlingStore';
import { LevelBadge, Store, fmtMin } from './shared';

interface Props {
  store: Store;
  onOpenExercise: (id: string) => void;
}

export const ProgressTab: React.FC<Props> = ({ store, onOpenExercise }) => {
  const { state } = store;
  const now = new Date();
  const secs = weekSeconds(state, now);
  const mins = secs.map((s) => Math.round(s / 60));
  const maxMin = Math.max(10, ...mins);
  const days = weekDays(now);
  const todayKey = dayKeyOf(now);
  const weekTotal = mins.reduce((a, b) => a + b, 0);
  const topDone = Object.entries(state.counts)
    .filter(([id, n]) => n > 0 && WRESTLING_BY_ID[id])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const reset = () => {
    if (window.confirm('Delete all your wrestling progress on this device? This cannot be undone.')) store.reset();
  };

  return (
    <div className="space-y-5">
      <section className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl bg-neutral-900/80 border border-neutral-800 p-4 text-center">
          <Check className="w-4 h-4 text-red-500 mx-auto" />
          <div className="text-2xl font-black text-white">{totalCompleted(state)}</div>
          <div className="text-[10px] uppercase font-bold text-neutral-500">Exercises done</div>
        </div>
        <div className="rounded-2xl bg-neutral-900/80 border border-neutral-800 p-4 text-center">
          <Clock className="w-4 h-4 text-red-500 mx-auto" />
          <div className="text-2xl font-black text-white">{fmtMin(Math.round(totalSeconds(state) / 60))}</div>
          <div className="text-[10px] uppercase font-bold text-neutral-500">Total time</div>
        </div>
        <div className="rounded-2xl bg-neutral-900/80 border border-neutral-800 p-4 text-center">
          <Flame className="w-4 h-4 text-red-500 mx-auto" />
          <div className="text-2xl font-black text-white">{streak(state)}</div>
          <div className="text-[10px] uppercase font-bold text-neutral-500">Day streak</div>
        </div>
      </section>

      {/* weekly chart */}
      <section className="rounded-3xl bg-neutral-900/80 border border-neutral-800 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-black uppercase tracking-wider text-white">This week (minutes trained)</h2>
          <span className="text-xs font-bold text-neutral-400">{weekTotal} min</span>
        </div>
        <div className="flex items-end gap-2 h-40" role="img" aria-label="Minutes trained on each day of this week">
          {days.map((d, i) => {
            const h = mins[i] > 0 ? Math.max(8, (mins[i] / maxMin) * 100) : 0;
            const isToday = d.key === todayKey;
            return (
              <div key={d.key} className="flex-1 flex flex-col items-center justify-end h-full gap-1">
                <span className="text-[10px] font-bold text-neutral-400">{mins[i] > 0 ? mins[i] : ''}</span>
                <div className="w-full flex-1 flex items-end">
                  <div
                    className={`w-full rounded-t-lg transition-all ${isToday ? 'bg-red-500' : 'bg-red-800'}`}
                    style={{ height: `${h}%`, minHeight: mins[i] > 0 ? 6 : 2, opacity: mins[i] > 0 ? 1 : 0.25 }}
                  />
                </div>
                <span className={`text-[10px] font-black uppercase ${isToday ? 'text-white' : 'text-neutral-500'}`}>{WEEKDAYS[i]}</span>
              </div>
            );
          })}
        </div>
      </section>

      {topDone.length > 0 && (
        <section className="rounded-3xl bg-neutral-900/80 border border-neutral-800 p-4 space-y-2">
          <h2 className="text-xs font-black uppercase tracking-wider text-white">Most practised</h2>
          {topDone.map(([id, n]) => (
            <button key={id} onClick={() => onOpenExercise(id)} className="w-full flex items-center gap-3 rounded-2xl bg-black/30 border border-neutral-800 px-3 py-2 text-left hover:border-red-600/60 transition">
              <span className="w-7 h-7 rounded-lg bg-red-600/20 text-red-400 text-xs font-black flex items-center justify-center">{WRESTLING_BY_ID[id].number}</span>
              <span className="flex-1 text-sm font-bold text-white truncate">{WRESTLING_BY_ID[id].name}</span>
              <span className="text-xs font-black text-emerald-400">{n}×</span>
            </button>
          ))}
        </section>
      )}

      {/* favourites */}
      <section className="rounded-3xl bg-neutral-900/80 border border-neutral-800 p-4 space-y-2">
        <h2 className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-2"><Heart className="w-4 h-4 text-red-500" /> Favourite exercises</h2>
        {state.favourites.length === 0 ? (
          <p className="text-xs text-neutral-500">Tap the heart on any exercise to keep it here.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {state.favourites.filter((id) => WRESTLING_BY_ID[id]).map((id) => (
              <button key={id} onClick={() => onOpenExercise(id)} className="px-3 py-1.5 rounded-xl bg-red-600/15 border border-red-600/30 text-xs font-bold text-red-200 hover:bg-red-600/25 transition">
                {WRESTLING_BY_ID[id].name}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* history */}
      <section className="space-y-2">
        <h2 className="text-xs font-black uppercase tracking-wider text-white">Personal training history</h2>
        {state.history.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-neutral-800 p-8 text-center text-sm text-neutral-500">
            No workouts yet. Finish your first session and it will show up here.
          </div>
        ) : (
          <div className="space-y-2">
            {state.history.slice(0, 30).map((h) => (
              <div key={h.id} className="rounded-2xl bg-neutral-900/80 border border-neutral-800 p-3 flex items-center gap-3">
                <div className="shrink-0 text-center w-12">
                  <div className="text-[10px] font-black uppercase text-neutral-500">{new Date(h.finishedAt).toLocaleDateString(undefined, { month: 'short' })}</div>
                  <div className="text-xl font-black text-white leading-none">{new Date(h.finishedAt).getDate()}</div>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-black text-white truncate">{h.title}</div>
                  <div className="text-[11px] text-neutral-400">
                    {h.completedIds.length}/{h.plannedIds.length} exercises • {fmtMin(Math.max(1, Math.round(h.seconds / 60)))} • {h.kcal} kcal
                  </div>
                </div>
                <LevelBadge level={h.level} />
              </div>
            ))}
          </div>
        )}
      </section>

      <button onClick={reset} className="w-full py-3 rounded-2xl border border-neutral-800 text-xs font-bold text-neutral-500 hover:text-red-400 hover:border-red-900 flex items-center justify-center gap-2 transition">
        <Trash2 className="w-4 h-4" /> Reset my wrestling progress
      </button>
    </div>
  );
};
