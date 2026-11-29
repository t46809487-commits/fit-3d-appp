import React from 'react';
import { Search, Heart, X } from 'lucide-react';
import { W_CATEGORIES, WCategory, WLevel, WRESTLING_EXERCISES } from '../../data/wrestlingExercises';
import { LEVEL_STYLE, Store } from './shared';
import { ExerciseCard } from './ExerciseCard';

export interface LibraryFilters {
  query: string;
  category: WCategory | 'All';
  level: WLevel | 'All';
  favouritesOnly: boolean;
}

export const defaultFilters: LibraryFilters = { query: '', category: 'All', level: 'All', favouritesOnly: false };

export function filterExercises(f: LibraryFilters, favourites: string[]) {
  const q = f.query.trim().toLowerCase();
  return WRESTLING_EXERCISES.filter((e) => {
    if (f.category !== 'All' && e.category !== f.category) return false;
    if (f.level !== 'All' && e.level !== f.level) return false;
    if (f.favouritesOnly && !favourites.includes(e.id)) return false;
    if (!q) return true;
    return [e.name, e.category, e.focus, e.level, e.description, ...e.muscles.primary, ...e.muscles.secondary]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });
}

interface Props {
  store: Store;
  filters: LibraryFilters;
  onChange: (f: LibraryFilters) => void;
  onOpen: (id: string) => void;
}

const Pill: React.FC<{ on: boolean; onClick: () => void; children: React.ReactNode }> = ({ on, onClick, children }) => (
  <button
    onClick={onClick}
    className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-black transition active:scale-95 border ${
      on ? 'bg-red-600 border-red-500 text-white' : 'bg-neutral-900 border-neutral-800 text-neutral-300 hover:border-neutral-600'
    }`}
  >
    {children}
  </button>
);

export const LibraryTab: React.FC<Props> = ({ store, filters, onChange, onOpen }) => {
  const { state } = store;
  const list = filterExercises(filters, state.favourites);
  const set = (p: Partial<LibraryFilters>) => onChange({ ...filters, ...p });
  const active = filters.query || filters.category !== 'All' || filters.level !== 'All' || filters.favouritesOnly;

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-500" />
        <input
          value={filters.query}
          onChange={(e) => set({ query: e.target.value })}
          placeholder="Search exercises, muscles or skills…"
          className="w-full pl-12 pr-11 py-3.5 rounded-2xl bg-neutral-900 border border-neutral-800 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-red-600"
        />
        {filters.query && (
          <button onClick={() => set({ query: '' })} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full hover:bg-white/10">
            <X className="w-4 h-4 text-neutral-400" />
          </button>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
          <Pill on={filters.category === 'All'} onClick={() => set({ category: 'All' })}>All categories</Pill>
          {W_CATEGORIES.map((c) => (
            <Pill key={c.id} on={filters.category === c.id} onClick={() => set({ category: c.id })}>{c.emoji} {c.label}</Pill>
          ))}
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
          <Pill on={filters.level === 'All'} onClick={() => set({ level: 'All' })}>All levels</Pill>
          {(['Beginner', 'Intermediate', 'Advanced'] as WLevel[]).map((l) => (
            <Pill key={l} on={filters.level === l} onClick={() => set({ level: l })}>{l} • {LEVEL_STYLE[l].label}</Pill>
          ))}
          <Pill on={filters.favouritesOnly} onClick={() => set({ favouritesOnly: !filters.favouritesOnly })}>
            <span className="inline-flex items-center gap-1"><Heart className={`w-3.5 h-3.5 ${filters.favouritesOnly ? 'fill-white' : ''}`} /> Favourites ({state.favourites.length})</span>
          </Pill>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-neutral-400">
        <span>{list.length} of {WRESTLING_EXERCISES.length} exercises</span>
        {active && <button onClick={() => onChange({ ...defaultFilters })} className="font-black text-red-400 hover:text-red-300">Clear filters</button>}
      </div>

      {list.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-neutral-800 p-10 text-center text-sm text-neutral-500">
          No exercise matches your search. Try another word or clear the filters.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((e) => (
            <ExerciseCard
              key={e.id}
              exercise={e}
              favourite={state.favourites.includes(e.id)}
              doneCount={state.counts[e.id] ?? 0}
              onOpen={() => onOpen(e.id)}
              onFavourite={() => store.toggleFavourite(e.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
};
