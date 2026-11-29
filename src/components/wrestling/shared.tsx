import React, { Component, ReactNode, Suspense, lazy } from 'react';
import { Loader2, AlertTriangle } from 'lucide-react';
import type { CharacterModelId, AvatarConfiguration } from '../../types';
import type { WLevel, WrestlingExercise } from '../../data/wrestlingExercises';

// The 3D viewer is loaded only when a demonstration is opened (keeps the first load light)
const Viewer = lazy(() => import('../3d/Wrestling3DModel'));

export const LEVEL_STYLE: Record<WLevel, { chip: string; dot: string; label: string }> = {
  Beginner: { chip: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30', dot: 'bg-emerald-400', label: 'Easy' },
  Intermediate: { chip: 'bg-amber-500/15 text-amber-300 border-amber-500/30', dot: 'bg-amber-400', label: 'Moderate' },
  Advanced: { chip: 'bg-red-500/15 text-red-300 border-red-500/30', dot: 'bg-red-500', label: 'Hard' },
};

export const LevelBadge: React.FC<{ level: WLevel; showDifficulty?: boolean }> = ({ level, showDifficulty }) => (
  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-black uppercase tracking-wide ${LEVEL_STYLE[level].chip}`}>
    <span className={`w-1.5 h-1.5 rounded-full ${LEVEL_STYLE[level].dot}`} />
    {level}
    {showDifficulty && <span className="opacity-70">• {LEVEL_STYLE[level].label}</span>}
  </span>
);

export interface SessionRequest {
  title: string;
  items: import('../../data/wrestlingPrograms').SessionItem[];
  level: WLevel;
  programId?: string;
  week?: number;
}

export type Store = ReturnType<typeof import('../../services/wrestlingStore').useWrestlingStore>;

export const fmtMin = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m} min`);
export const fmtClock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;

// ---------------------------------------------------------------- viewer wrapper with error handling

interface BoundaryState { failed: boolean }
class ViewerBoundary extends Component<{ children: ReactNode; onRetry: () => void }, BoundaryState> {
  state: BoundaryState = { failed: false };
  static getDerivedStateFromError(): BoundaryState { return { failed: true }; }
  componentDidCatch(err: unknown) { console.error('Wrestling 3D viewer crashed:', err); }
  render() {
    if (this.state.failed) {
      return (
        <div className="rounded-3xl border border-neutral-800 bg-neutral-950 p-6 text-center space-y-3">
          <AlertTriangle className="w-8 h-8 text-red-500 mx-auto" />
          <p className="text-sm text-neutral-200 font-semibold">The 3D demonstration could not start.</p>
          <button
            onClick={() => { this.setState({ failed: false }); this.props.onRetry(); }}
            className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-black uppercase"
          >
            Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

interface ExerciseViewerProps {
  exercise: WrestlingExercise;
  height?: number | string;
  showControls?: boolean;
  paused?: boolean;
  characterId?: CharacterModelId;
  avatarConfig?: AvatarConfiguration;
}

export const ExerciseViewer: React.FC<ExerciseViewerProps> = ({ exercise, height = 300, showControls = true, paused, characterId, avatarConfig }) => {
  const [attempt, setAttempt] = React.useState(0);
  return (
    <ViewerBoundary key={attempt} onRetry={() => setAttempt((a) => a + 1)}>
      <Suspense
        fallback={
          <div className="rounded-3xl border border-neutral-800 bg-black flex flex-col items-center justify-center" style={{ height: typeof height === 'number' ? height + (showControls ? 96 : 0) : height }}>
            <Loader2 className="w-8 h-8 text-red-500 animate-spin mb-2" />
            <span className="text-[11px] font-bold tracking-widest uppercase text-neutral-400">Loading 3D coach…</span>
          </div>
        }
      >
        <Viewer
          motionKey={exercise.motion}
          cycleSeconds={exercise.cycleSeconds}
          primary={exercise.primaryKeys}
          secondary={exercise.secondaryKeys}
          prop={exercise.prop}
          height={height}
          showControls={showControls}
          paused={paused}
          characterId={characterId}
          avatarConfig={avatarConfig}
        />
      </Suspense>
    </ViewerBoundary>
  );
};
