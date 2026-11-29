import React, { useCallback, useEffect, useState } from 'react';
import { LayoutDashboard, Library, CalendarDays, LineChart } from 'lucide-react';
import type { CharacterModelId, AvatarConfiguration } from '../../types';
import { WRESTLING_BY_ID, WRESTLING_EXERCISES, WCategory } from '../../data/wrestlingExercises';
import { PROGRAM_BY_LEVEL, SessionItem } from '../../data/wrestlingPrograms';
import { dayKeyOf, useWrestlingStore } from '../../services/wrestlingStore';
import { SessionRequest } from './shared';
import { DashboardTab } from './DashboardTab';
import { LibraryTab, LibraryFilters, defaultFilters, filterExercises } from './LibraryTab';
import { ProgramsTab } from './ProgramsTab';
import { ProgressTab } from './ProgressTab';
import { ExerciseDetail } from './ExerciseDetail';
import { WrestlingSession } from './WrestlingSession';

interface Props {
  /** the logged-in user id (progress is saved per user); 'guest' when nobody is logged in */
  userKey: string;
  characterId?: CharacterModelId;
  avatarConfig?: AvatarConfiguration;
}

type Tab = 'dashboard' | 'library' | 'programs' | 'progress';
const TABS: Array<{ id: Tab; label: string; icon: React.ReactNode }> = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
  { id: 'library', label: 'Exercises', icon: <Library className="w-4 h-4" /> },
  { id: 'programs', label: 'Programs', icon: <CalendarDays className="w-4 h-4" /> },
  { id: 'progress', label: 'Progress', icon: <LineChart className="w-4 h-4" /> },
];

const WrestlingScreen: React.FC<Props> = ({ userKey, characterId, avatarConfig }) => {
  const store = useWrestlingStore(userKey);
  const { state } = store;
  const [tab, setTab] = useState<Tab>('dashboard');
  const [filters, setFilters] = useState<LibraryFilters>(defaultFilters);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [session, setSession] = useState<SessionRequest | null>(null);

  const goLibrary = useCallback((f: { query?: string; category?: WCategory | 'All' }) => {
    setFilters({ ...defaultFilters, query: f.query ?? '', category: f.category ?? 'All' });
    setTab('library');
  }, []);

  // lock the page behind full-screen panels, and close the detail page with the Escape key
  useEffect(() => {
    const open = detailId !== null || session !== null;
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [detailId, session]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && detailId && !session) setDetailId(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [detailId, session]);

  const detail = detailId ? WRESTLING_BY_ID[detailId] : null;
  // prev / next follow the list the person was browsing
  const order = tab === 'library' ? filterExercises(filters, state.favourites) : WRESTLING_EXERCISES;
  const pos = detail ? order.findIndex((e) => e.id === detail.id) : -1;
  const neighbour = (d: number) => {
    const list = pos >= 0 ? order : WRESTLING_EXERCISES;
    const from = pos >= 0 ? pos : WRESTLING_EXERCISES.findIndex((e) => e.id === detailId);
    const next = list[from + d];
    if (next) setDetailId(next.id);
  };

  const practice = (id: string) => {
    const ex = WRESTLING_BY_ID[id];
    if (!ex) return;
    const item: SessionItem = {
      exercise: ex,
      sets: ex.prescription.sets,
      reps: ex.prescription.reps,
      seconds: ex.prescription.seconds,
      rest: ex.prescription.rest,
    };
    setDetailId(null);
    setSession({ title: ex.name, items: [item], level: ex.level });
  };

  const todayKey = dayKeyOf();

  return (
    <div className="space-y-4 text-white">
      {/* tab bar */}
      <nav className="sticky top-0 z-30 -mx-4 px-4 py-2 bg-black/90 backdrop-blur border-b border-neutral-900">
        <div className="flex gap-1.5 overflow-x-auto max-w-5xl mx-auto">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`shrink-0 flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wide flex items-center justify-center gap-2 transition active:scale-95 ${
                tab === t.id ? 'bg-red-600 text-white shadow-lg shadow-red-700/30' : 'bg-neutral-900 text-neutral-400 hover:text-white'
              }`}
            >
              {t.icon}{t.label}
            </button>
          ))}
        </div>
      </nav>

      <div className="max-w-5xl mx-auto">
        {tab === 'dashboard' && (
          <DashboardTab store={store} onStart={setSession} onOpenLibrary={goLibrary} onOpenExercise={setDetailId} />
        )}
        {tab === 'library' && <LibraryTab store={store} filters={filters} onChange={setFilters} onOpen={setDetailId} />}
        {tab === 'programs' && <ProgramsTab store={store} onStart={setSession} onOpenExercise={setDetailId} />}
        {tab === 'progress' && <ProgressTab store={store} onOpenExercise={setDetailId} />}
      </div>

      {detail && !session && (
        <ExerciseDetail
          exercise={detail}
          favourite={state.favourites.includes(detail.id)}
          doneToday={(state.checks[todayKey] ?? []).includes(detail.id)}
          doneCount={state.counts[detail.id] ?? 0}
          hasPrev={(pos >= 0 ? pos : WRESTLING_EXERCISES.findIndex((e) => e.id === detail.id)) > 0}
          hasNext={(pos >= 0 ? pos : WRESTLING_EXERCISES.findIndex((e) => e.id === detail.id)) < (pos >= 0 ? order.length : WRESTLING_EXERCISES.length) - 1}
          characterId={characterId}
          avatarConfig={avatarConfig}
          onClose={() => setDetailId(null)}
          onPrev={() => neighbour(-1)}
          onNext={() => neighbour(1)}
          onFavourite={() => store.toggleFavourite(detail.id)}
          onToggleDone={() => store.toggleCheck(detail.id, todayKey)}
          onPractice={() => practice(detail.id)}
        />
      )}

      {session && (
        <WrestlingSession
          key={session.title + session.items.length}
          title={session.title}
          items={session.items}
          level={session.level}
          programId={session.programId ?? PROGRAM_BY_LEVEL[session.level].id}
          week={session.week}
          characterId={characterId}
          avatarConfig={avatarConfig}
          onSave={store.logSession}
          onClose={() => setSession(null)}
        />
      )}
    </div>
  );
};

export default WrestlingScreen;
