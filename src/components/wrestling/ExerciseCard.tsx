import React from 'react';
import { Heart, Check, Box } from 'lucide-react';
import { WrestlingExercise, prescriptionLabel } from '../../data/wrestlingExercises';
import { LevelBadge } from './shared';

interface Props {
  exercise: WrestlingExercise;
  favourite: boolean;
  doneCount: number;
  onOpen: () => void;
  onFavourite: () => void;
}

export const ExerciseCard: React.FC<Props> = ({ exercise: e, favourite, doneCount, onOpen, onFavourite }) => (
  <div className="group relative rounded-3xl bg-neutral-900/80 border border-neutral-800 hover:border-red-600/60 transition overflow-hidden">
    <button onClick={onOpen} className="w-full text-left p-4 pr-12 space-y-3 active:scale-[0.99] transition">
      <div className="flex items-start gap-3">
        <div className="shrink-0 w-10 h-10 rounded-2xl bg-red-600/15 border border-red-600/30 text-red-400 flex items-center justify-center font-black text-sm">
          {e.number}
        </div>
        <div className="min-w-0">
          <div className="text-[15px] font-black text-white leading-tight">{e.name}</div>
          <div className="text-[11px] text-neutral-400 mt-0.5">{e.category} • {e.focus}</div>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <LevelBadge level={e.level} showDifficulty />
        <span className="px-2 py-0.5 rounded-md border border-neutral-700 text-[10px] font-bold text-neutral-300">
          {prescriptionLabel(e)} • rest {e.prescription.rest}s
        </span>
      </div>
      <div className="flex items-center justify-between text-[11px]">
        <span className="inline-flex items-center gap-1 text-red-400 font-bold"><Box className="w-3.5 h-3.5" /> 3D demo</span>
        {doneCount > 0 && (
          <span className="inline-flex items-center gap-1 text-emerald-400 font-bold"><Check className="w-3.5 h-3.5" /> done {doneCount}×</span>
        )}
      </div>
    </button>
    <button
      onClick={onFavourite}
      aria-label={favourite ? 'Remove from favourites' : 'Add to favourites'}
      className="absolute top-3 right-3 p-2 rounded-full hover:bg-white/10 transition active:scale-90"
    >
      <Heart className={`w-5 h-5 ${favourite ? 'fill-red-500 text-red-500' : 'text-neutral-500'}`} />
    </button>
  </div>
);
