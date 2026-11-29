import React, { useEffect, useRef, useState } from 'react';
import { X, Pause, Play, SkipForward, SkipBack, Plus, Check, Trophy, Timer } from 'lucide-react';
import type { CharacterModelId, AvatarConfiguration } from '../../types';
import { SessionItem, itemWorkSeconds, sessionKcal } from '../../data/wrestlingPrograms';
import type { WLevel } from '../../data/wrestlingExercises';
import {
  SessionState, initSession, tick, advance, addTime, skipExercise, previousExercise,
  toggleCompleted, finishNow, displayIndex,
} from '../../services/wrestlingSessionLogic';
import { WSessionLog, dayKeyOf } from '../../services/wrestlingStore';
import { sounds } from '../../utils/audio';
import { ExerciseViewer, fmtClock } from './shared';

interface Props {
  title: string;
  items: SessionItem[];
  level: WLevel;
  programId?: string;
  week?: number;
  characterId?: CharacterModelId;
  avatarConfig?: AvatarConfiguration;
  onSave: (log: WSessionLog) => void;
  onClose: () => void;
}

const beep = (fn: () => void) => { try { fn(); } catch { /* sound is optional */ } };

export const WrestlingSession: React.FC<Props> = ({ title, items, level, programId, week, characterId, avatarConfig, onSave, onClose }) => {
  const [s, setS] = useState<SessionState>(() => initSession(items));
  const [paused, setPaused] = useState(false);
  const saved = useRef(false);

  const done = s.phase === 'done';

  // one tick per second while running
  useEffect(() => {
    if (paused || done) return;
    const id = window.setInterval(() => setS((prev) => tick(prev, items)), 1000);
    return () => window.clearInterval(id);
  }, [paused, done, items]);

  // little sounds: countdown ticks and a tone when a new phase starts
  const lastPhase = useRef(s.phase + s.i + s.set);
  useEffect(() => {
    const key = s.phase + s.i + s.set;
    if (key !== lastPhase.current) {
      lastPhase.current = key;
      if (s.phase === 'work') beep(() => sounds.playGoTone());
      if (s.phase === 'done') beep(() => sounds.playVictory());
    } else if (!paused && s.left > 0 && s.left <= 3 && s.phase !== 'done') {
      beep(() => sounds.playTick());
    }
  }, [s, paused]);

  const idx = displayIndex(s);
  const item = items[Math.min(idx, items.length - 1)];
  const ex = item?.exercise;
  const isRest = s.phase === 'rest';
  const isReady = s.phase === 'ready';
  const repBased = !!item && !item.seconds;

  const buildLog = (st: SessionState): WSessionLog => ({
    id: `${Date.now()}`,
    dayKey: dayKeyOf(),
    finishedAt: new Date().toISOString(),
    title,
    level,
    programId,
    week,
    seconds: st.elapsed,
    plannedIds: items.map((i) => i.exercise.id),
    completedIds: st.completed,
    kcal: Math.round(sessionKcal(items.filter((i) => st.completed.includes(i.exercise.id)))),
  });

  const save = (st: SessionState) => {
    if (saved.current) return;
    saved.current = true;
    if (st.elapsed > 0 || st.completed.length > 0) onSave(buildLog(st));
  };

  const closeAndSave = () => { save(s); onClose(); };

  const endEarly = () => {
    if (s.elapsed > 0 || s.completed.length > 0) {
      if (!window.confirm('End the workout now? Your finished exercises will be saved.')) return;
    }
    setS(finishNow(s));
  };

  const progress = Math.round((s.completed.length / items.length) * 100);

  // ------------------------------------------------------------- finished
  if (done) {
    const log = buildLog(s);
    return (
      <div className="fixed inset-0 z-[60] bg-black/95 backdrop-blur-xl flex items-center justify-center p-4 overflow-y-auto">
        <div className="w-full max-w-md rounded-3xl bg-neutral-950 border border-neutral-800 p-6 text-center space-y-5">
          <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-tr from-red-700 to-red-500 flex items-center justify-center shadow-lg shadow-red-700/40">
            <Trophy className="w-10 h-10 text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-white">{s.completed.length === items.length ? 'Workout complete!' : 'Workout saved'}</h2>
            <p className="text-sm text-neutral-400 mt-1">{title}</p>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-2xl bg-neutral-900 p-3"><div className="text-[10px] text-neutral-500 font-bold uppercase">Time</div><div className="text-lg font-black text-white">{fmtClock(s.elapsed)}</div></div>
            <div className="rounded-2xl bg-neutral-900 p-3"><div className="text-[10px] text-neutral-500 font-bold uppercase">Done</div><div className="text-lg font-black text-red-400">{s.completed.length}/{items.length}</div></div>
            <div className="rounded-2xl bg-neutral-900 p-3"><div className="text-[10px] text-neutral-500 font-bold uppercase">Kcal</div><div className="text-lg font-black text-white">{log.kcal}</div></div>
          </div>
          <button
            onClick={closeAndSave}
            className="w-full py-4 rounded-2xl bg-red-600 hover:bg-red-500 text-white font-black tracking-wide active:scale-95 transition"
          >
            SAVE TO MY TRAINING HISTORY
          </button>
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------- running
  return (
    <div className="fixed inset-0 z-[60] bg-black text-white overflow-y-auto">
      <div className="sticky top-0 z-20 bg-black/95 backdrop-blur border-b border-neutral-900">
        <div className="flex items-center gap-2 px-3 py-2.5">
          <button onClick={endEarly} aria-label="End workout" className="p-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 active:scale-95 transition">
            <X className="w-5 h-5" />
          </button>
          <div className="min-w-0 flex-1">
            <div className="text-[10px] font-black uppercase tracking-widest text-red-500">{title}</div>
            <div className="text-sm font-black truncate">
              {isReady ? 'Get ready' : `Exercise ${idx + 1}/${items.length} • Set ${isRest ? (s.next?.set ?? s.set) : s.set}/${item.sets}`}
            </div>
          </div>
          <div className="text-xs font-mono font-bold text-neutral-400">{fmtClock(s.elapsed)}</div>
        </div>
        <div className="h-1 bg-neutral-900"><div className="h-full bg-red-600 transition-all" style={{ width: `${progress}%` }} /></div>
      </div>

      <div className="max-w-5xl mx-auto p-3 sm:p-5 grid gap-4 lg:grid-cols-2 lg:items-start pb-10">
        <div className="space-y-3">
          <ExerciseViewer
            exercise={ex}
            height={260}
            showControls={false}
            paused={paused || isRest || isReady}
            characterId={characterId}
            avatarConfig={avatarConfig}
          />
        </div>

        <div className="space-y-3">
          {/* timer card */}
          <div className={`rounded-3xl border p-5 text-center space-y-1 ${isRest ? 'bg-sky-950/30 border-sky-800/50' : isReady ? 'bg-neutral-900 border-neutral-800' : 'bg-red-950/30 border-red-900/50'}`}>
            <div className={`text-[11px] font-black uppercase tracking-[0.2em] ${isRest ? 'text-sky-300' : isReady ? 'text-neutral-400' : 'text-red-400'}`}>
              {isReady ? 'Starts in' : isRest ? 'Rest — next up' : repBased ? `Do ${item.reps} reps` : 'Work'}
            </div>
            <div className="text-6xl font-mono font-black tracking-wider">{fmtClock(s.left)}</div>
            <div className="text-lg font-black">{ex.name}</div>
            <div className="text-xs text-neutral-400">
              {item.sets} sets • {item.seconds ? `${item.seconds}s each` : `${item.reps} reps each`} • rest {item.rest}s
            </div>
            {!isRest && !isReady && <p className="text-xs text-neutral-300 pt-1">💡 {ex.posture[0]}</p>}
          </div>

          {/* controls */}
          <div className="grid grid-cols-4 gap-2">
            <button onClick={() => setS(previousExercise(s, items))} disabled={s.i === 0 || isReady} aria-label="Previous exercise"
              className="py-3 rounded-2xl bg-neutral-900 border border-neutral-800 disabled:opacity-30 flex items-center justify-center active:scale-95 transition">
              <SkipBack className="w-5 h-5" />
            </button>
            <button onClick={() => setPaused((p) => !p)} aria-label={paused ? 'Resume' : 'Pause'}
              className="col-span-2 py-3 rounded-2xl bg-red-600 hover:bg-red-500 font-black text-sm flex items-center justify-center gap-2 active:scale-95 transition">
              {paused ? <Play className="w-5 h-5 fill-current" /> : <Pause className="w-5 h-5" />}{paused ? 'Resume' : 'Pause'}
            </button>
            <button onClick={() => setS(skipExercise(s, items))} disabled={isReady} aria-label="Skip exercise"
              className="py-3 rounded-2xl bg-neutral-900 border border-neutral-800 disabled:opacity-30 flex items-center justify-center active:scale-95 transition">
              <SkipForward className="w-5 h-5" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => setS(advance(s, items))}
              className="py-3 rounded-2xl bg-white text-black font-black text-sm flex items-center justify-center gap-2 active:scale-95 transition">
              <Check className="w-5 h-5" />{isReady ? 'Start now' : isRest ? 'Skip rest' : repBased ? 'Set done' : 'Finish set'}
            </button>
            <button onClick={() => setS(addTime(s, 15))}
              className="py-3 rounded-2xl bg-neutral-900 border border-neutral-800 font-black text-sm flex items-center justify-center gap-2 active:scale-95 transition">
              <Plus className="w-4 h-4" />15 sec
            </button>
          </div>

          {/* completion checklist */}
          <div className="rounded-3xl bg-neutral-900/70 border border-neutral-800 p-3 space-y-1.5">
            <div className="flex items-center gap-2 px-1 pb-1 text-xs font-black uppercase tracking-wider text-white">
              <Timer className="w-4 h-4 text-red-500" /> Exercise checklist
              <span className="ml-auto text-neutral-500">{s.completed.length}/{items.length}</span>
            </div>
            {items.map((it, i) => {
              const checked = s.completed.includes(it.exercise.id);
              const skipped = s.skipped.includes(it.exercise.id);
              const current = i === idx;
              return (
                <button
                  key={it.exercise.id}
                  onClick={() => setS(toggleCompleted(s, it.exercise.id))}
                  className={`w-full flex items-center gap-3 rounded-2xl px-3 py-2 text-left border transition ${current ? 'border-red-600/60 bg-red-950/20' : 'border-transparent hover:bg-white/5'}`}
                >
                  <span className={`shrink-0 w-6 h-6 rounded-lg border-2 flex items-center justify-center ${checked ? 'bg-emerald-500 border-emerald-500' : skipped ? 'border-amber-500' : 'border-neutral-600'}`}>
                    {checked && <Check className="w-4 h-4 text-black" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block text-sm font-bold truncate ${checked ? 'text-neutral-400 line-through' : 'text-white'}`}>{it.exercise.name}</span>
                    <span className="block text-[10px] text-neutral-500">{it.sets} × {itemWorkSeconds(it)}s{skipped ? ' • skipped' : ''}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
