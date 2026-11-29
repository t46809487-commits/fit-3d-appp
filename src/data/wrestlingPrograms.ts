import { WRESTLING_BY_ID, WLevel, WrestlingExercise, setSeconds } from './wrestlingExercises';

// ---------------------------------------------------------------------------
// Three progressive 4-week programs. Every week has training days, a recovery day
// (stretching and mobility) and full rest days. Exercise ids refer to wrestlingExercises.ts.
// ---------------------------------------------------------------------------

export type DayType = 'workout' | 'recovery' | 'rest';

export interface ProgramDay {
  /** 0 = Monday ... 6 = Sunday */
  weekday: number;
  type: DayType;
  title: string;
  focus: string;
  exerciseIds: string[];
}

export interface ProgramWeek {
  week: number;
  title: string;
  note: string;
  /** added to the base number of sets */
  setsDelta: number;
  /** multiplies the time / reps */
  workMul: number;
}

export interface WrestlingProgram {
  id: string;
  level: WLevel;
  title: string;
  tagline: string;
  emphasis: string[];
  days: ProgramDay[];
  weeks: ProgramWeek[];
}

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const REST = (weekday: number): ProgramDay => ({
  weekday, type: 'rest', title: 'Rest day', focus: 'Sleep, eat well and let the body rebuild.', exerciseIds: [],
});

const WEEKS: ProgramWeek[] = [
  { week: 1, title: 'Learn', note: 'Focus on clean technique. Go easy on speed.', setsDelta: 0, workMul: 1 },
  { week: 2, title: 'Build', note: 'Same drills, a little more work time.', setsDelta: 0, workMul: 1.2 },
  { week: 3, title: 'Push', note: 'One extra set. This is the hardest week.', setsDelta: 1, workMul: 1.2 },
  { week: 4, title: 'Recover & test', note: 'Lighter week. Re-test how much easier it feels.', setsDelta: -1, workMul: 1 },
];

export const WRESTLING_PROGRAMS: WrestlingProgram[] = [
  {
    id: 'WP-BEG',
    level: 'Beginner',
    title: 'Beginner Foundation',
    tagline: 'Learn the stance, balance and mobility with safe solo drills.',
    emphasis: ['Basic body movement', 'Wrestling stance', 'Balance', 'Mobility', 'Basic strength', 'Safe solo drills'],
    weeks: WEEKS,
    days: [
      { weekday: 0, type: 'workout', title: 'Stance & Mobility', focus: 'Basic body movement and the wrestling stance',
        exerciseIds: ['W06', 'W07', 'W01', 'W23', 'W26', 'W38', 'W40'] },
      { weekday: 1, type: 'recovery', title: 'Active Recovery', focus: 'Gentle mobility and stretching',
        exerciseIds: ['W02', 'W40', 'W39'] },
      { weekday: 2, type: 'workout', title: 'Basic Strength', focus: 'Legs, chest and core',
        exerciseIds: ['W10', 'W09', 'W12', 'W13', 'W16', 'W18', 'W17', 'W39'] },
      REST(3),
      { weekday: 4, type: 'workout', title: 'Balance & Solo Drills', focus: 'Balance, footwork and low stances',
        exerciseIds: ['W04', 'W03', 'W11', 'W15', 'W31', 'W23', 'W39'] },
      { weekday: 5, type: 'workout', title: 'Movement Flow', focus: 'Light movement around the mat',
        exerciseIds: ['W08', 'W26', 'W31', 'W38', 'W16', 'W40'] },
      REST(6),
    ],
  },
  {
    id: 'WP-INT',
    level: 'Intermediate',
    title: 'Intermediate Conditioning',
    tagline: 'Build wrestling fitness, sharper footwork and ground movement.',
    emphasis: ['Conditioning', 'Footwork', 'Wrestling movement', 'Strength and coordination', 'Harder solo drills'],
    weeks: WEEKS,
    days: [
      { weekday: 0, type: 'workout', title: 'Conditioning', focus: 'Crawls, sprawls and stand-ups',
        exerciseIds: ['W03', 'W05', 'W07', 'W19', 'W20', 'W21', 'W22'] },
      { weekday: 1, type: 'workout', title: 'Strength & Coordination', focus: 'Bodyweight strength for the stance',
        exerciseIds: ['W09', 'W10', 'W11', 'W14', 'W15', 'W18', 'W17'] },
      { weekday: 2, type: 'recovery', title: 'Active Recovery', focus: 'Mobility and stretching',
        exerciseIds: ['W06', 'W02', 'W40', 'W39'] },
      { weekday: 3, type: 'workout', title: 'Footwork', focus: 'Level changes, steps and entries',
        exerciseIds: ['W23', 'W26', 'W24', 'W29', 'W30', 'W37', 'W38'] },
      { weekday: 4, type: 'workout', title: 'Ground Movement', focus: 'Escapes, rolls and crawling',
        exerciseIds: ['W27', 'W22', 'W35', 'W19', 'W20', 'W21'] },
      { weekday: 5, type: 'workout', title: 'Mixed Skills', focus: 'Combine footwork and hand fighting',
        exerciseIds: ['W37', 'W29', 'W30', 'W31', 'W21', 'W39'] },
      REST(6),
    ],
  },
  {
    id: 'WP-ADV',
    level: 'Advanced',
    title: 'Advanced Performance',
    tagline: 'Movement combinations, wrestling-specific fitness and technical progressions.',
    emphasis: ['Advanced conditioning', 'Movement combinations', 'Wrestling-specific fitness', 'Technical progressions'],
    weeks: WEEKS,
    days: [
      { weekday: 0, type: 'workout', title: 'Wrestling Fitness', focus: 'Shadow wrestling, sprawls and recovery',
        exerciseIds: ['W25', 'W21', 'W32', 'W19', 'W20', 'W09', 'W14'] },
      { weekday: 1, type: 'workout', title: 'Technical Progressions', focus: 'Escapes, bridge and rolls',
        exerciseIds: ['W28', 'W27', 'W33', 'W34', 'W35', 'W36'] },
      { weekday: 2, type: 'recovery', title: 'Active Recovery', focus: 'Mobility and stretching',
        exerciseIds: ['W06', 'W07', 'W40', 'W39'] },
      { weekday: 3, type: 'workout', title: 'Movement Combinations', focus: 'Chain level changes, shots and recovery',
        exerciseIds: ['W29', 'W30', 'W24', 'W25', 'W37', 'W26'] },
      { weekday: 4, type: 'workout', title: 'Strength & Conditioning', focus: 'Heavy bodyweight work',
        exerciseIds: ['W09', 'W10', 'W14', 'W15', 'W21', 'W19', 'W20'] },
      { weekday: 5, type: 'workout', title: 'Combination Day', focus: 'Everything together',
        exerciseIds: ['W25', 'W32', 'W22', 'W28', 'W36', 'W39'] },
      REST(6),
    ],
  },
];

export const PROGRAM_BY_LEVEL: Record<WLevel, WrestlingProgram> = {
  Beginner: WRESTLING_PROGRAMS[0],
  Intermediate: WRESTLING_PROGRAMS[1],
  Advanced: WRESTLING_PROGRAMS[2],
};

// ------------------------------------------------------------------ sessions

export interface SessionItem {
  exercise: WrestlingExercise;
  sets: number;
  reps?: number;
  seconds?: number;
  rest: number;
}

const roundTo = (n: number, step: number) => Math.max(step, Math.round(n / step) * step);

/** The exercises of one program day with sets / time scaled for the level and the week. */
export function buildSession(program: WrestlingProgram, day: ProgramDay, week: number): SessionItem[] {
  const w = program.weeks.find((x) => x.week === week) ?? program.weeks[0];
  return day.exerciseIds
    .map((id) => WRESTLING_BY_ID[id])
    .filter(Boolean)
    .map((exercise) => {
      const base = exercise.prescription;
      // recovery stretches stay gentle: no extra sets
      const stretch = exercise.category === 'Flexibility';
      let sets = base.sets;
      if (!stretch) {
        if (program.level === 'Beginner') sets = Math.min(sets, 2);
        if (program.level === 'Advanced') sets = Math.min(4, sets + 1);
        sets = Math.max(1, sets + w.setsDelta);
      }
      return {
        exercise,
        sets,
        reps: base.reps ? (stretch ? base.reps : Math.ceil(base.reps * w.workMul)) : undefined,
        seconds: base.seconds ? (stretch ? base.seconds : roundTo(base.seconds * w.workMul, 5)) : undefined,
        rest: base.rest,
      };
    });
}

export const itemWorkSeconds = (i: SessionItem): number =>
  i.seconds ?? Math.max(20, Math.round((i.reps ?? setSeconds(i.exercise)) * 3));

export function sessionMinutes(items: SessionItem[]): number {
  const s = items.reduce((a, i) => a + i.sets * (itemWorkSeconds(i) + i.rest), 0);
  return Math.max(1, Math.round(s / 60));
}

export const sessionKcal = (items: SessionItem[]): number =>
  items.reduce((a, i) => a + i.exercise.kcal * i.sets, 0);
