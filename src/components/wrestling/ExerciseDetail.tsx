import React from 'react';
import { X, Heart, ChevronLeft, ChevronRight, Check, Play, ShieldAlert, AlertTriangle, ListOrdered, Target, Clock } from 'lucide-react';
import type { CharacterModelId, AvatarConfiguration } from '../../types';
import { WrestlingExercise, prescriptionLabel } from '../../data/wrestlingExercises';
import { LevelBadge, ExerciseViewer } from './shared';

interface Props {
  exercise: WrestlingExercise;
  favourite: boolean;
  doneToday: boolean;
  doneCount: number;
  hasPrev: boolean;
  hasNext: boolean;
  characterId?: CharacterModelId;
  avatarConfig?: AvatarConfiguration;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onFavourite: () => void;
  onToggleDone: () => void;
  onPractice: () => void;
}

const Section: React.FC<{ icon: React.ReactNode; title: string; children: React.ReactNode; tone?: 'red' | 'amber' }> = ({ icon, title, children, tone }) => (
  <section className={`rounded-3xl border p-4 space-y-2 ${tone === 'red' ? 'bg-red-950/20 border-red-900/40' : tone === 'amber' ? 'bg-amber-950/20 border-amber-900/40' : 'bg-neutral-900/70 border-neutral-800'}`}>
    <h3 className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-white">{icon}{title}</h3>
    {children}
  </section>
);

const Bullets: React.FC<{ items: string[] }> = ({ items }) => (
  <ul className="space-y-1.5">
    {items.map((t) => (
      <li key={t} className="flex gap-2 text-sm text-neutral-200 leading-snug">
        <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-red-500 shrink-0" />
        <span>{t}</span>
      </li>
    ))}
  </ul>
);

export const ExerciseDetail: React.FC<Props> = ({
  exercise: e, favourite, doneToday, doneCount, hasPrev, hasNext, characterId, avatarConfig,
  onClose, onPrev, onNext, onFavourite, onToggleDone, onPractice,
}) => (
  <div className="fixed inset-0 z-50 bg-black text-white overflow-y-auto">
    <div className="sticky top-0 z-20 flex items-center gap-2 px-3 py-2.5 bg-black/90 backdrop-blur border-b border-neutral-900">
      <button onClick={onClose} aria-label="Close" className="p-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 active:scale-95 transition">
        <X className="w-5 h-5" />
      </button>
      <div className="min-w-0 flex-1">
        <div className="text-[10px] font-black uppercase tracking-widest text-red-500">Exercise {e.number} of 40</div>
        <div className="text-sm font-black truncate">{e.name}</div>
      </div>
      <button onClick={onPrev} disabled={!hasPrev} aria-label="Previous exercise" className="p-2 rounded-xl bg-neutral-900 disabled:opacity-30 hover:bg-neutral-800 active:scale-95 transition">
        <ChevronLeft className="w-5 h-5" />
      </button>
      <button onClick={onNext} disabled={!hasNext} aria-label="Next exercise" className="p-2 rounded-xl bg-neutral-900 disabled:opacity-30 hover:bg-neutral-800 active:scale-95 transition">
        <ChevronRight className="w-5 h-5" />
      </button>
      <button onClick={onFavourite} aria-label="Favourite" className="p-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 active:scale-95 transition">
        <Heart className={`w-5 h-5 ${favourite ? 'fill-red-500 text-red-500' : 'text-neutral-400'}`} />
      </button>
    </div>

    <div className="max-w-5xl mx-auto p-3 sm:p-5 grid gap-4 lg:grid-cols-2 lg:items-start pb-28">
      {/* left: 3D demonstration (sticks while the instructions scroll on big screens) */}
      <div className="lg:sticky lg:top-16 space-y-3">
        <ExerciseViewer exercise={e} height={320} characterId={characterId} avatarConfig={avatarConfig} />
        <p className="text-[11px] text-neutral-500 text-center">
          Red arrows show where hands, feet and head travel. Highlighted muscles are the ones working.
        </p>
      </div>

      {/* right: details */}
      <div className="space-y-3">
        <div className="space-y-2">
          <h1 className="text-2xl font-black leading-tight">{e.name}</h1>
          <div className="flex flex-wrap items-center gap-1.5">
            <LevelBadge level={e.level} showDifficulty />
            <span className="px-2 py-0.5 rounded-md border border-neutral-700 text-[10px] font-bold text-neutral-300">{e.category}</span>
            <span className="px-2 py-0.5 rounded-md border border-neutral-700 text-[10px] font-bold text-neutral-300">{e.focus}</span>
          </div>
          <p className="text-sm text-neutral-300 leading-relaxed">{e.description}</p>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-neutral-900 border border-neutral-800 p-3 text-center">
            <Target className="w-4 h-4 text-red-500 mx-auto mb-1" />
            <div className="text-[10px] text-neutral-500 uppercase font-bold">Suggested</div>
            <div className="text-xs font-black">{prescriptionLabel(e)}</div>
          </div>
          <div className="rounded-2xl bg-neutral-900 border border-neutral-800 p-3 text-center">
            <Clock className="w-4 h-4 text-red-500 mx-auto mb-1" />
            <div className="text-[10px] text-neutral-500 uppercase font-bold">Rest</div>
            <div className="text-xs font-black">{e.prescription.rest ? `${e.prescription.rest} sec` : 'None'}</div>
          </div>
          <div className="rounded-2xl bg-neutral-900 border border-neutral-800 p-3 text-center">
            <Check className="w-4 h-4 text-red-500 mx-auto mb-1" />
            <div className="text-[10px] text-neutral-500 uppercase font-bold">Done</div>
            <div className="text-xs font-black">{doneCount}×</div>
          </div>
        </div>

        <Section icon={<span className="text-red-500">●</span>} title="Muscles involved">
          <div className="flex flex-wrap gap-1.5">
            {e.muscles.primary.map((m) => (
              <span key={m} className="px-2.5 py-1 rounded-lg bg-red-600/20 border border-red-600/40 text-[11px] font-bold text-red-200">{m}</span>
            ))}
            {e.muscles.secondary.map((m) => (
              <span key={m} className="px-2.5 py-1 rounded-lg bg-neutral-800 border border-neutral-700 text-[11px] font-bold text-neutral-300">{m}</span>
            ))}
          </div>
          <p className="text-[10px] text-neutral-500">Red = main muscles, grey = helping muscles.</p>
        </Section>

        <Section icon={<ListOrdered className="w-4 h-4 text-red-500" />} title="Step-by-step instructions">
          <ol className="space-y-2">
            {e.steps.map((s, i) => (
              <li key={s} className="flex gap-3 text-sm text-neutral-200 leading-snug">
                <span className="shrink-0 w-6 h-6 rounded-full bg-red-600 text-white text-xs font-black flex items-center justify-center">{i + 1}</span>
                <span className="pt-0.5">{s}</span>
              </li>
            ))}
          </ol>
        </Section>

        <Section icon={<span className="text-emerald-400">✔</span>} title="Correct body posture"><Bullets items={e.posture} /></Section>
        <Section icon={<AlertTriangle className="w-4 h-4 text-amber-400" />} title="Common mistakes to avoid" tone="amber"><Bullets items={e.mistakes} /></Section>
        <Section icon={<ShieldAlert className="w-4 h-4 text-red-400" />} title="Safety precautions" tone="red"><Bullets items={e.safety} /></Section>
      </div>
    </div>

    <div className="fixed bottom-0 inset-x-0 z-30 p-3 bg-gradient-to-t from-black via-black/95 to-transparent">
      <div className="max-w-5xl mx-auto flex gap-2">
        <button
          onClick={onToggleDone}
          className={`flex-1 py-3.5 rounded-2xl font-black text-sm flex items-center justify-center gap-2 border transition active:scale-95 ${
            doneToday ? 'bg-emerald-600 border-emerald-500 text-white' : 'bg-neutral-900 border-neutral-700 text-white hover:border-neutral-500'
          }`}
        >
          <Check className="w-5 h-5" /> {doneToday ? 'Done today' : 'Mark as done'}
        </button>
        <button
          onClick={onPractice}
          className="flex-1 py-3.5 rounded-2xl bg-red-600 hover:bg-red-500 text-white font-black text-sm flex items-center justify-center gap-2 transition active:scale-95"
        >
          <Play className="w-5 h-5 fill-current" /> Practice now
        </button>
      </div>
    </div>
  </div>
);
