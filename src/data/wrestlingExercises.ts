import type { MuscleName } from '../types';

// ---------------------------------------------------------------------------
// WRESTLING TRAINING: 40 solo exercises (no partner, no equipment, safe to learn alone).
// Each exercise has its own 3D demonstration: `motion` is either one of the new wrestling
// motions (ws_*, see wrestlingMotions.ts) or an existing FIT3D motion.
// ---------------------------------------------------------------------------

export type WLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type WCategory = 'Warm-up' | 'Strength' | 'Conditioning' | 'Skills' | 'Flexibility';

export const W_CATEGORIES: Array<{ id: WCategory; label: string; blurb: string; emoji: string }> = [
  { id: 'Warm-up', label: 'Warm-up', blurb: 'Wake the body up', emoji: '🔥' },
  { id: 'Strength', label: 'Strength', blurb: 'Bodyweight power', emoji: '💪' },
  { id: 'Conditioning', label: 'Conditioning', blurb: 'Wrestling fitness', emoji: '⚡' },
  { id: 'Skills', label: 'Skills', blurb: 'Solo technique drills', emoji: '🎯' },
  { id: 'Flexibility', label: 'Recovery', blurb: 'Stretch and reset', emoji: '🧘' },
];

type G = 'chest' | 'shoulders' | 'triceps' | 'biceps' | 'lats' | 'traps' | 'core' | 'obliques' | 'lowerBack' | 'quads' | 'glutes' | 'hamstrings' | 'calves';

const GROUPS: Record<G, { label: string; keys: MuscleName[] }> = {
  chest: { label: 'Chest', keys: ['mid_chest_l', 'mid_chest_r', 'lower_chest_l', 'lower_chest_r'] },
  shoulders: { label: 'Shoulders', keys: ['front_delts_l', 'front_delts_r', 'side_delts_l', 'side_delts_r'] },
  triceps: { label: 'Triceps', keys: ['triceps_l', 'triceps_r'] },
  biceps: { label: 'Biceps', keys: ['biceps_l', 'biceps_r'] },
  lats: { label: 'Lats / Back', keys: ['lats_l', 'lats_r'] },
  traps: { label: 'Traps / Neck', keys: ['traps_l', 'traps_r'] },
  core: { label: 'Abs / Core', keys: ['rectus_abdominis', 'lower_abs', 'deep_core'] },
  obliques: { label: 'Obliques', keys: ['obliques_l', 'obliques_r'] },
  lowerBack: { label: 'Lower back', keys: ['lower_back'] },
  quads: { label: 'Quadriceps', keys: ['quads_l', 'quads_r'] },
  glutes: { label: 'Glutes', keys: ['glutes_l', 'glutes_r'] },
  hamstrings: { label: 'Hamstrings', keys: ['hamstrings_l', 'hamstrings_r'] },
  calves: { label: 'Calves', keys: ['calves_l', 'calves_r'] },
};

export interface WrestlingExercise {
  id: string;
  number: number;
  name: string;
  category: WCategory;
  level: WLevel;
  /** what skill it builds, shown as a small tag */
  focus: string;
  motion: string;
  cycleSeconds: number;
  prop?: 'wall' | 'mat';
  description: string;
  muscles: { primary: string[]; secondary: string[] };
  primaryKeys: MuscleName[];
  secondaryKeys: MuscleName[];
  steps: string[];
  posture: string[];
  mistakes: string[];
  safety: string[];
  /** suggested work for ONE set */
  prescription: { sets: number; reps?: number; seconds?: number; rest: number };
  /** rough calories for one set (about 10 kcal per minute of moderate work) */
  kcal: number;
}

const collect = (gs: G[]): MuscleName[] => gs.flatMap((g) => GROUPS[g].keys);

const SAFETY_BASE = ['Warm up first and train on a soft mat or carpet.', 'Stop if you feel sharp pain, dizziness or pinching in a joint.'];
const SAFETY_FLOOR = ['Clear the space around you and use a mat, never a hard floor.', 'Go slowly at first. Speed comes only after the movement is smooth.'];
const SAFETY_NECK = ['Never put weight on the top of your head or neck. Keep the chin tucked for rolls.', 'Learn this with a coach or an experienced wrestler watching if you can.'];

interface Spec {
  name: string; category: WCategory; level: WLevel; focus: string; motion: string; cycleSeconds: number;
  prop?: 'wall' | 'mat';
  description: string; primary: G[]; secondary?: G[];
  steps: string[]; posture: string[]; mistakes: string[]; safety?: string[];
  sets: number; reps?: number; seconds?: number; rest: number;
}

let counter = 0;
const E = (s: Spec): WrestlingExercise => {
  counter += 1;
  const work = s.seconds ?? (s.reps ?? 10) * 3;
  return {
    id: `W${String(counter).padStart(2, '0')}`,
    number: counter,
    name: s.name,
    category: s.category,
    level: s.level,
    focus: s.focus,
    motion: s.motion,
    cycleSeconds: s.cycleSeconds,
    prop: s.prop,
    description: s.description,
    muscles: {
      primary: s.primary.map((g) => GROUPS[g].label),
      secondary: (s.secondary ?? []).map((g) => GROUPS[g].label),
    },
    primaryKeys: collect(s.primary),
    secondaryKeys: collect(s.secondary ?? []),
    steps: s.steps,
    posture: s.posture,
    mistakes: s.mistakes,
    safety: s.safety ?? SAFETY_BASE,
    prescription: { sets: s.sets, reps: s.reps, seconds: s.seconds, rest: s.rest },
    kcal: Math.max(6, Math.round(work / 6)),
  };
};

export const WRESTLING_EXERCISES: WrestlingExercise[] = [
  // =============================== A. WARM-UP (8) ===============================
  E({
    name: 'Jumping Jacks', category: 'Warm-up', level: 'Beginner', focus: 'Heart rate', motion: 'jumping_jacks', cycleSeconds: 1.6,
    description: 'A full-body warm-up that raises your heart rate and loosens shoulders, hips and ankles.',
    primary: ['calves', 'shoulders'], secondary: ['quads', 'core'],
    steps: ['Stand tall with feet together and arms at your sides.', 'Jump your feet wide while swinging your arms overhead.', 'Jump back to the start position.', 'Keep a steady rhythm.'],
    posture: ['Chest up, shoulders relaxed.', 'Land softly on the balls of your feet.'],
    mistakes: ['Landing with straight, stiff knees.', 'Letting the arms flop instead of lifting them fully.'],
    sets: 2, seconds: 30, rest: 20,
  }),
  E({
    name: 'Arm Circles', category: 'Warm-up', level: 'Beginner', focus: 'Shoulder mobility', motion: 'arm_circles', cycleSeconds: 3,
    description: 'Opens up the shoulder joints before hand fighting, pushing and pulling.',
    primary: ['shoulders'], secondary: ['traps', 'chest'],
    steps: ['Stand tall and lift both arms out to the sides.', 'Make small circles, then slowly make them bigger.', 'Change direction halfway through.'],
    posture: ['Ribs down, neck long.', 'Keep the arms level with the shoulders.'],
    mistakes: ['Shrugging the shoulders to the ears.', 'Going too fast with small, sloppy circles.'],
    sets: 2, seconds: 30, rest: 15,
  }),
  E({
    name: 'High Knees', category: 'Warm-up', level: 'Beginner', focus: 'Footwork speed', motion: 'high_knees', cycleSeconds: 1.4,
    description: 'Fast running in place with the knees lifted to hip height. Builds quick feet for wrestling.',
    primary: ['quads', 'core'], secondary: ['calves', 'glutes'],
    steps: ['Stand tall and run in place.', 'Drive each knee up to hip height.', 'Swing the opposite arm with each knee.', 'Stay light on the balls of the feet.'],
    posture: ['Torso upright, slight forward lean.', 'Elbows bent at 90 degrees.'],
    mistakes: ['Leaning back while the knees come up.', 'Heavy, flat-footed landings.'],
    sets: 3, seconds: 20, rest: 20,
  }),
  E({
    name: 'Butt Kicks', category: 'Warm-up', level: 'Beginner', focus: 'Hamstring warm-up', motion: 'ws_butt_kicks', cycleSeconds: 1.3,
    description: 'Quick heel kicks toward the glutes that warm up the hamstrings and prepare the legs to move fast.',
    primary: ['hamstrings'], secondary: ['calves', 'glutes'],
    steps: ['Stand tall with a slight forward lean.', 'Kick one heel up toward your glute.', 'Switch legs quickly as if jogging in place.', 'Swing your arms with each step.'],
    posture: ['Knees point down, not forward.', 'Keep the chest tall.'],
    mistakes: ['Swinging the knees forward instead of kicking back.', 'Bending forward at the waist.'],
    sets: 2, seconds: 30, rest: 20,
  }),
  E({
    name: 'Dynamic Lunges', category: 'Warm-up', level: 'Intermediate', focus: 'Hip and leg mobility', motion: 'ws_dynamic_lunge', cycleSeconds: 6,
    description: 'A lunge with arms overhead and a gentle twist. It opens the hips and prepares you for deep wrestling stances.',
    primary: ['quads', 'glutes'], secondary: ['hamstrings', 'obliques'],
    steps: ['Stand tall with both arms overhead.', 'Step forward into a deep lunge.', 'Twist your upper body toward the front leg.', 'Push back to standing and switch legs.'],
    posture: ['Front knee over the ankle.', 'Back straight, hips square.'],
    mistakes: ['Front knee caving inward.', 'Short steps that do not open the hip.'],
    safety: [...SAFETY_BASE, 'Keep the step length comfortable if your knees feel tight.'],
    sets: 2, reps: 12, rest: 25,
  }),
  E({
    name: 'Leg Swings', category: 'Warm-up', level: 'Beginner', focus: 'Hip mobility', motion: 'ws_leg_swing', cycleSeconds: 2.6,
    description: 'Controlled front-to-back swings that loosen hip flexors and hamstrings.',
    primary: ['hamstrings', 'glutes'], secondary: ['quads', 'core'],
    steps: ['Stand on one leg with arms out for balance.', 'Swing the other leg forward and back like a pendulum.', 'Make each swing a little bigger.', 'Switch legs after the set.'],
    posture: ['Standing leg slightly soft.', 'Torso tall and still.'],
    mistakes: ['Swinging so hard that the back arches.', 'Holding the breath.'],
    sets: 2, reps: 10, rest: 15,
  }),
  E({
    name: 'Hip Circles', category: 'Warm-up', level: 'Beginner', focus: 'Hip mobility', motion: 'ws_hip_circles', cycleSeconds: 4,
    description: 'Big slow circles with the hips. They oil the hip joints and the lower back before stance work.',
    primary: ['obliques', 'core'], secondary: ['glutes', 'lowerBack'],
    steps: ['Stand with feet shoulder-width apart, hands on hips.', 'Slightly bend your knees.', 'Draw a big circle with your hips.', 'Change direction halfway.'],
    posture: ['Shoulders stay still.', 'Feet stay flat on the ground.'],
    mistakes: ['Moving the whole body instead of only the hips.', 'Making tiny circles.'],
    sets: 2, reps: 10, rest: 15,
  }),
  E({
    name: 'Light Jogging', category: 'Warm-up', level: 'Beginner', focus: 'Aerobic base', motion: 'ws_jog', cycleSeconds: 1.2,
    description: 'Easy jogging in place to bring the body temperature up before harder drills.',
    primary: ['quads', 'calves'], secondary: ['hamstrings', 'glutes', 'core'],
    steps: ['Stand tall and start an easy jog in place.', 'Swing your arms in rhythm with your legs.', 'Stay relaxed and breathe through the nose if you can.'],
    posture: ['Slight forward lean from the ankles.', 'Relaxed shoulders and hands.'],
    mistakes: ['Pounding the heels.', 'Running too fast for a warm-up.'],
    sets: 1, seconds: 60, rest: 15,
  }),

  // =============================== B. STRENGTH (10) ===============================
  E({
    name: 'Push-ups', category: 'Strength', level: 'Beginner', focus: 'Pushing strength', motion: 'pushup_standard', cycleSeconds: 3,
    description: 'The classic upper-body builder. It makes your chest, shoulders and arms strong for pushing and posting.',
    primary: ['chest', 'triceps'], secondary: ['shoulders', 'core'],
    steps: ['Start in a high plank with hands under the shoulders.', 'Lower your chest to just above the floor.', 'Press back up to straight arms.', 'Keep your body in one straight line.'],
    posture: ['Neck neutral, eyes slightly ahead.', 'Elbows about 45 degrees from the body.'],
    mistakes: ['Hips sagging or piking up.', 'Half reps that stop far above the floor.'],
    safety: [...SAFETY_BASE, 'Drop to your knees if you cannot keep the body straight.'],
    sets: 3, reps: 8, rest: 45,
  }),
  E({
    name: 'Bodyweight Squats', category: 'Strength', level: 'Beginner', focus: 'Leg strength', motion: 'squat', cycleSeconds: 3.2,
    description: 'The base of every wrestling stance. Strong legs let you stay low and explode forward.',
    primary: ['quads', 'glutes'], secondary: ['hamstrings', 'core', 'calves'],
    steps: ['Stand with feet shoulder-width apart.', 'Push your hips back and bend the knees.', 'Lower until the thighs are about parallel to the floor.', 'Drive through the heels to stand.'],
    posture: ['Chest up, back flat.', 'Knees track over the toes.'],
    mistakes: ['Knees collapsing inward.', 'Heels lifting off the floor.'],
    sets: 3, reps: 12, rest: 40,
  }),
  E({
    name: 'Lunges', category: 'Strength', level: 'Beginner', focus: 'Single-leg strength', motion: 'lunges', cycleSeconds: 3.6,
    description: 'Builds strong, balanced legs and the hip control you need for penetration steps.',
    primary: ['quads', 'glutes'], secondary: ['hamstrings', 'core'],
    steps: ['Stand tall with hands on your hips.', 'Step forward and lower until both knees are about 90 degrees.', 'Push through the front heel to return.', 'Alternate legs.'],
    posture: ['Torso upright.', 'Front knee stays above the ankle.'],
    mistakes: ['Taking too short a step.', 'Letting the back knee slam the floor.'],
    sets: 3, reps: 10, rest: 40,
  }),
  E({
    name: 'Glute Bridges', category: 'Strength', level: 'Beginner', focus: 'Hip power', motion: 'glute_bridge', cycleSeconds: 3,
    description: 'Strengthens the glutes and hamstrings, the engines of hip drive in takedowns.',
    primary: ['glutes'], secondary: ['hamstrings', 'core', 'lowerBack'],
    steps: ['Lie on your back with knees bent and feet flat.', 'Push through the heels and lift your hips.', 'Squeeze the glutes at the top for one second.', 'Lower slowly.'],
    posture: ['Ribs down, no over-arching.', 'Knees in line with the hips.'],
    mistakes: ['Pushing through the toes.', 'Arching the lower back at the top.'],
    sets: 3, reps: 12, rest: 30,
  }),
  E({
    name: 'Plank', category: 'Strength', level: 'Beginner', focus: 'Core stability', motion: 'plank_forearm', cycleSeconds: 3.2,
    description: 'A strong core keeps your body solid when someone pushes or pulls you. The plank builds that base.',
    primary: ['core'], secondary: ['shoulders', 'glutes', 'obliques'],
    steps: ['Rest on your forearms with elbows under the shoulders.', 'Lift your hips so the body forms a straight line.', 'Squeeze abs and glutes.', 'Hold and breathe steadily.'],
    posture: ['Head in line with the spine.', 'Do not let the hips drop or rise.'],
    mistakes: ['Sagging lower back.', 'Holding the breath.'],
    sets: 3, seconds: 30, rest: 30,
  }),
  E({
    name: 'Side Plank', category: 'Strength', level: 'Intermediate', focus: 'Lateral core', motion: 'side_plank', cycleSeconds: 3.5,
    description: 'Strengthens the obliques and hips. These muscles stop you from being bent sideways.',
    primary: ['obliques'], secondary: ['shoulders', 'glutes', 'core'],
    steps: ['Lie on your side with your elbow under the shoulder.', 'Lift the hips so the body is one straight line.', 'Hold, then switch sides.'],
    posture: ['Hips stacked, not rolling forward.', 'Neck neutral.'],
    mistakes: ['Letting the hips sag toward the floor.', 'Shrugging the shoulder.'],
    sets: 2, seconds: 20, rest: 30,
  }),
  E({
    name: 'Wall Sit', category: 'Strength', level: 'Beginner', focus: 'Leg endurance', motion: 'ws_wall_sit', cycleSeconds: 4, prop: 'wall',
    description: 'A static squat against a wall. It teaches your legs to stay under tension like in a low stance.',
    primary: ['quads'], secondary: ['glutes', 'calves'],
    steps: ['Stand with your back against a wall.', 'Slide down until the knees are at 90 degrees.', 'Keep the back flat against the wall.', 'Hold for the full time.'],
    posture: ['Knees directly above the ankles.', 'Arms hang or fold in front, not on the thighs.'],
    mistakes: ['Knees drifting past the toes.', 'Feet too close to the wall.'],
    sets: 3, seconds: 30, rest: 40,
  }),
  E({
    name: 'Bird Dog', category: 'Strength', level: 'Beginner', focus: 'Balance and back', motion: 'bird_dog', cycleSeconds: 4,
    description: 'Builds balance and a strong lower back by reaching the opposite arm and leg.',
    primary: ['core', 'lowerBack'], secondary: ['glutes', 'shoulders'],
    steps: ['Start on hands and knees.', 'Reach one arm forward and the opposite leg back.', 'Hold for a second without twisting.', 'Return and switch sides.'],
    posture: ['Hips level, back flat.', 'Neck in line with the spine.'],
    mistakes: ['Rotating the hips open.', 'Arching the back to lift the leg higher.'],
    sets: 2, reps: 10, rest: 25,
  }),
  E({
    name: 'Calf Raises', category: 'Strength', level: 'Beginner', focus: 'Ankle strength', motion: 'ws_calf_raise', cycleSeconds: 2.4,
    description: 'Strong calves and ankles make your footwork quicker and protect you from ankle sprains.',
    primary: ['calves'], secondary: ['quads'],
    steps: ['Stand tall with feet hip-width apart.', 'Rise up onto your toes as high as you can.', 'Pause for a second.', 'Lower slowly.'],
    posture: ['Ankles do not roll outward.', 'Stay tall.'],
    mistakes: ['Bouncing up and down.', 'Not going through the full range.'],
    sets: 3, reps: 15, rest: 25,
  }),
  E({
    name: 'Dead Bug', category: 'Strength', level: 'Beginner', focus: 'Core control', motion: 'dead_bug', cycleSeconds: 4,
    description: 'A safe core drill that teaches you to move arms and legs while the trunk stays still.',
    primary: ['core'], secondary: ['obliques', 'lowerBack'],
    steps: ['Lie on your back with arms up and knees over the hips.', 'Lower the opposite arm and leg toward the floor.', 'Keep the lower back pressed down.', 'Return and switch sides.'],
    posture: ['Lower back stays flat.', 'Move slowly with control.'],
    mistakes: ['Arching the back when the leg lowers.', 'Moving fast and losing control.'],
    sets: 2, reps: 10, rest: 25,
  }),

  // =============================== C. WRESTLING CONDITIONING (10) ===============================
  E({
    name: 'Bear Crawl', category: 'Conditioning', level: 'Intermediate', focus: 'Body control', motion: 'ws_bear_crawl', cycleSeconds: 1.6,
    description: 'Crawl on hands and feet with the knees hovering. It builds shoulder, core and hip strength for mat work.',
    primary: ['shoulders', 'core'], secondary: ['quads', 'chest', 'glutes'],
    steps: ['Start on hands and toes with knees bent and just off the floor.', 'Move the opposite hand and foot forward together.', 'Keep the hips low and level.', 'Crawl forward, then back.'],
    posture: ['Back flat, head up.', 'Knees stay about two inches off the floor.'],
    mistakes: ['Hips rising too high.', 'Dragging the knees on the floor.'],
    sets: 3, seconds: 20, rest: 30,
  }),
  E({
    name: 'Crab Walk', category: 'Conditioning', level: 'Intermediate', focus: 'Posterior chain', motion: 'ws_crab_walk', cycleSeconds: 1.8,
    description: 'Walk on hands and feet face up. It strengthens triceps, shoulders and glutes, and helps in bridging.',
    primary: ['triceps', 'glutes'], secondary: ['shoulders', 'core', 'hamstrings'],
    steps: ['Sit with hands behind you and feet flat.', 'Lift your hips until the body looks like a table.', 'Walk by moving the opposite hand and foot.', 'Keep the hips high.'],
    posture: ['Hips high, chest open.', 'Fingers point backward or sideways.'],
    mistakes: ['Hips dropping to the floor.', 'Shrugging the shoulders.'],
    sets: 3, seconds: 20, rest: 30,
  }),
  E({
    name: 'Sprawls', category: 'Conditioning', level: 'Intermediate', focus: 'Takedown defence', motion: 'ws_sprawl', cycleSeconds: 1.1,
    description: 'Throw the legs back and hips down to stop a takedown, then get back up fast. A core wrestling defence move.',
    primary: ['core', 'chest'], secondary: ['quads', 'shoulders', 'hamstrings'],
    steps: ['Stand in your wrestling stance.', 'Kick both legs back and drop your hips to the mat.', 'Chest stays over the floor, hands in front.', 'Pop back up into your stance.'],
    posture: ['Hips low, legs wide and straight.', 'Head up.'],
    mistakes: ['Landing on the knees.', 'Slow recovery to the stance.'],
    safety: [...SAFETY_FLOOR, 'Wear knee-friendly clothing and land on the hips and hands, not the knees.'],
    sets: 3, reps: 8, rest: 45,
  }),
  E({
    name: 'Technical Stand-up', category: 'Conditioning', level: 'Intermediate', focus: 'Escaping from the mat', motion: 'ws_tech_standup', cycleSeconds: 2.4,
    description: 'The wrestler\u2019s way of standing up from the mat: one hand posts, hips lift, and you rise in one flowing movement.',
    primary: ['glutes', 'quads'], secondary: ['core', 'shoulders'],
    steps: ['Sit on the mat with one foot flat and the hands behind you.', 'Post one hand and push the hips up.', 'Step the back foot through under your hips.', 'Rise to your wrestling stance.'],
    posture: ['Eyes forward, chest up as you rise.', 'Keep one hand in front for protection.'],
    mistakes: ['Pushing up with both hands and staying low.', 'Looking at the floor.'],
    safety: SAFETY_FLOOR,
    sets: 3, reps: 6, rest: 40,
  }),
  E({
    name: 'Wrestling Stance and Motion', category: 'Conditioning', level: 'Beginner', focus: 'Stance and footwork', motion: 'ws_stance_motion', cycleSeconds: 2.6,
    description: 'Your base position and how to move in it. Knees bent, hips low, hands up, and light on the feet.',
    primary: ['quads', 'glutes'], secondary: ['core', 'calves', 'hamstrings'],
    steps: ['Stand with feet wider than the shoulders and bend the knees.', 'Lean slightly forward and bring the hands up in front.', 'Shuffle sideways by pushing off the back foot.', 'Never cross the feet.'],
    posture: ['Hips low, back straight.', 'Weight on the balls of the feet.'],
    mistakes: ['Standing too tall.', 'Crossing the feet while moving.'],
    sets: 3, seconds: 30, rest: 30,
  }),
  E({
    name: 'Penetration Step', category: 'Conditioning', level: 'Intermediate', focus: 'Attack footwork', motion: 'ws_penetration_step', cycleSeconds: 1.2,
    description: 'The big step into a deep lunge, the first move of most takedowns. Practise it alone with no partner.',
    primary: ['quads', 'glutes'], secondary: ['hamstrings', 'core', 'shoulders'],
    steps: ['Start in your stance.', 'Step the lead foot forward between an imaginary opponent\u2019s feet.', 'Drop the back knee close to the mat.', 'Push back to your stance.'],
    posture: ['Head up, back flat.', 'Front shin close to vertical.'],
    mistakes: ['Bending forward at the waist.', 'Reaching with the arms before the legs.'],
    safety: [...SAFETY_BASE, 'Do not slam the back knee on the floor. Hover just above the mat.'],
    sets: 3, reps: 8, rest: 40,
  }),
  E({
    name: 'Shadow Wrestling', category: 'Conditioning', level: 'Advanced', focus: 'Movement flow', motion: 'ws_shadow_wrestling', cycleSeconds: 4.5,
    description: 'Wrestle an imaginary opponent: hand fight, change levels and shoot. It joins all your footwork into one flow.',
    primary: ['quads', 'shoulders'], secondary: ['core', 'glutes', 'calves'],
    steps: ['Start in your stance with hands up.', 'Fight for the hands with quick pushes.', 'Change level and take a penetration step.', 'Recover to the stance and repeat in a flowing combination.'],
    posture: ['Always return to a balanced stance.', 'Keep the eyes forward.'],
    mistakes: ['Moving without a plan or rhythm.', 'Rising too tall between moves.'],
    sets: 3, seconds: 45, rest: 40,
  }),
  E({
    name: 'Level Change Drill', category: 'Conditioning', level: 'Beginner', focus: 'Changing height', motion: 'ws_level_change', cycleSeconds: 1.2,
    description: 'Lower your hips and rise again without bending at the waist. A level change sets up every shot.',
    primary: ['quads', 'glutes'], secondary: ['core', 'hamstrings'],
    steps: ['Stand in a high stance.', 'Bend the knees and sink the hips straight down.', 'Keep the back straight and head up.', 'Drive up to the high stance again.'],
    posture: ['Hips go down, not the head.', 'Hands stay in front.'],
    mistakes: ['Bending forward and dropping the head.', 'Raising the heels.'],
    sets: 3, reps: 10, rest: 30,
  }),
  E({
    name: 'Hip Heist', category: 'Conditioning', level: 'Intermediate', focus: 'Escaping from the bottom', motion: 'ws_hip_heist', cycleSeconds: 1.8,
    description: 'Lift the hips, turn them and slide out. A key escape movement for the bottom position.',
    primary: ['core', 'glutes'], secondary: ['obliques', 'shoulders', 'quads'],
    steps: ['Sit with knees bent and hands posted behind.', 'Lift the hips off the mat.', 'Turn the hips toward one side as you slide the lower leg through.', 'Sit back down facing the new direction.'],
    posture: ['Chest up, looking forward.', 'Push through the posted hand.'],
    mistakes: ['Dragging the hips instead of lifting them.', 'Leaning back too far.'],
    safety: SAFETY_FLOOR,
    sets: 3, reps: 8, rest: 40,
  }),
  E({
    name: 'Sit-out Drill', category: 'Conditioning', level: 'Advanced', focus: 'Escaping from referee position', motion: 'ws_sit_out', cycleSeconds: 1.8,
    description: 'From hands and knees, sit through one hip with a leg threading under. A standard escape movement.',
    primary: ['core', 'obliques'], secondary: ['glutes', 'shoulders', 'quads'],
    steps: ['Start on hands and knees.', 'Step one foot up and thread the opposite leg underneath.', 'Turn the hips and sit out.', 'Return to hands and knees.'],
    posture: ['Keep the head up.', 'Hips stay close to the mat.'],
    mistakes: ['Looking down at the mat.', 'Using only the arms to turn.'],
    safety: SAFETY_FLOOR,
    sets: 3, reps: 6, rest: 40,
  }),

  // =============================== D. WRESTLING SKILLS (10) ===============================
  E({
    name: 'Double-Leg Takedown Footwork (Solo)', category: 'Skills', level: 'Intermediate', focus: 'Takedown mechanics', motion: 'ws_double_leg', cycleSeconds: 2.4,
    description: 'Practise the full footwork pattern of a double-leg: level change, penetration step and drive. No partner needed.',
    primary: ['quads', 'glutes'], secondary: ['shoulders', 'core', 'hamstrings'],
    steps: ['Start in your stance and change levels.', 'Take a deep penetration step.', 'Reach with both arms as if to wrap the legs.', 'Bring the back foot up and drive forward, then recover.'],
    posture: ['Back flat, head up.', 'Eyes on an imaginary target.'],
    mistakes: ['Stepping without a level change.', 'Letting the back foot stay behind.'],
    sets: 3, reps: 6, rest: 45,
  }),
  E({
    name: 'Single-Leg Entry Footwork (Solo)', category: 'Skills', level: 'Intermediate', focus: 'Takedown mechanics', motion: 'ws_single_leg', cycleSeconds: 2.0,
    description: 'The solo pattern of a single-leg entry: a deep step to the side, head up and a strong rise.',
    primary: ['quads', 'glutes'], secondary: ['core', 'shoulders'],
    steps: ['Stand in your stance with one foot slightly ahead.', 'Change levels and step deep.', 'Reach to the imaginary leg and turn the shoulders.', 'Rise tall with the hips forward.'],
    posture: ['Head close to the target.', 'Back flat, hips driving.'],
    mistakes: ['Rounding the back.', 'Reaching only with the arms.'],
    sets: 3, reps: 6, rest: 45,
  }),
  E({
    name: 'Defensive Stance Drill', category: 'Skills', level: 'Beginner', focus: 'Defence', motion: 'ws_defensive_stance', cycleSeconds: 2.2,
    description: 'A wide, low stance with open hands that is ready to sprawl or block. Sway side to side.',
    primary: ['quads', 'glutes'], secondary: ['core', 'calves', 'shoulders'],
    steps: ['Stand with feet wide and knees bent.', 'Hands low and open in front of the thighs.', 'Sway your weight from side to side.', 'Stay low and light on the feet.'],
    posture: ['Hips low, chest over the knees.', 'Head up.'],
    mistakes: ['Standing up as you sway.', 'Dropping the hands to the sides.'],
    sets: 3, seconds: 30, rest: 30,
  }),
  E({
    name: 'Shot Recovery Drill', category: 'Skills', level: 'Advanced', focus: 'Failed-shot recovery', motion: 'ws_shot_recovery', cycleSeconds: 2.0,
    description: 'After a shot that does not work, push away and get back to your feet. It builds fast recovery.',
    primary: ['core', 'quads'], secondary: ['shoulders', 'glutes', 'chest'],
    steps: ['Start in your stance and take a penetration step.', 'Push the hands into the mat and throw the legs back.', 'Hips stay low like a sprawl.', 'Stand back up fast to your stance.'],
    posture: ['Eyes forward, hips low.', 'Land softly on the hands.'],
    mistakes: ['Dropping to the knees and staying there.', 'Slow stand-up.'],
    safety: SAFETY_FLOOR,
    sets: 3, reps: 6, rest: 45,
  }),
  E({
    name: 'Bridge Position Practice', category: 'Skills', level: 'Advanced', focus: 'Neck and back mobility', motion: 'ws_bridge', cycleSeconds: 3.2, prop: 'mat',
    description: 'Arch up from the back onto the head and feet. It builds the neck and hip strength to escape from being pinned.',
    primary: ['traps', 'glutes'], secondary: ['lowerBack', 'hamstrings', 'quads'],
    steps: ['Lie on your back with knees bent and feet flat.', 'Drive the hips up and arch the back.', 'Place only the front of the head lightly on the mat.', 'Hold, then lower with control.'],
    posture: ['Push mainly with the legs, not the neck.', 'Hands cross the chest or stay near the head.'],
    mistakes: ['Putting too much weight on the head.', 'Going up quickly without control.'],
    safety: [...SAFETY_NECK, ...SAFETY_FLOOR],
    sets: 3, seconds: 10, rest: 45,
  }),
  E({
    name: 'Granby Roll Progression', category: 'Skills', level: 'Advanced', focus: 'Escaping and turning', motion: 'ws_granby_roll', cycleSeconds: 3.2, prop: 'mat',
    description: 'A step-by-step solo practice of the Granby roll: from hands and knees, roll over the shoulder and come back to base.',
    primary: ['core', 'obliques'], secondary: ['shoulders', 'glutes', 'hamstrings'],
    steps: ['Start on hands and knees.', 'Drop one shoulder and tuck the head.', 'Roll across the upper back with the knees tucked.', 'Come back to hands and knees on the other side.'],
    posture: ['Chin tucked, rounded back.', 'Roll on the shoulder, not the neck.'],
    mistakes: ['Rolling on the top of the head.', 'Keeping the legs straight.'],
    safety: [...SAFETY_NECK, ...SAFETY_FLOOR],
    sets: 2, reps: 5, rest: 50,
  }),
  E({
    name: 'Forward Roll', category: 'Skills', level: 'Intermediate', focus: 'Rolling and safe falling', motion: 'ws_forward_roll', cycleSeconds: 2.0, prop: 'mat',
    description: 'A safe somersault that teaches you to roll out of danger and stay on your feet.',
    primary: ['core', 'quads'], secondary: ['shoulders', 'glutes'],
    steps: ['Squat with hands on the mat in front of you.', 'Tuck your chin and look at your belly.', 'Roll over one shoulder along the back, not the head.', 'Tuck the knees and stand up.'],
    posture: ['Round back, chin tucked.', 'Keep your feet close to the hips.'],
    mistakes: ['Landing on the top of the head.', 'Rolling with straight legs.'],
    safety: [...SAFETY_NECK, ...SAFETY_FLOOR],
    sets: 3, reps: 5, rest: 40,
  }),
  E({
    name: 'Backward Roll', category: 'Skills', level: 'Advanced', focus: 'Rolling and safe falling', motion: 'ws_backward_roll', cycleSeconds: 2.0, prop: 'mat',
    description: 'Roll backwards over the shoulder to get out of trouble. Use your hands to push the body past your head.',
    primary: ['core', 'shoulders'], secondary: ['quads', 'triceps', 'glutes'],
    steps: ['Squat low with hands near the ears, palms up.', 'Sit back and roll along the back.', 'As the hips go over, push hard with both hands.', 'Land on your feet in a squat.'],
    posture: ['Chin tucked, elbows pointing up.', 'Roll over one shoulder, not the neck.'],
    mistakes: ['Not pushing with the hands.', 'Rolling over the center of the neck.'],
    safety: [...SAFETY_NECK, ...SAFETY_FLOOR],
    sets: 3, reps: 4, rest: 45,
  }),
  E({
    name: 'Hand Fighting Footwork (Solo)', category: 'Skills', level: 'Intermediate', focus: 'Hands and feet together', motion: 'ws_hand_fighting', cycleSeconds: 1.8,
    description: 'Quick hand snaps while staying low and moving the feet. It teaches you to control the hands.',
    primary: ['shoulders', 'triceps'], secondary: ['core', 'quads', 'biceps'],
    steps: ['Stand in your stance with elbows tight.', 'Snap one hand forward and pull it back.', 'Alternate hands as you take small steps.', 'Stay low and balanced.'],
    posture: ['Elbows close to the body.', 'Hips low, head up.'],
    mistakes: ['Reaching with straight arms and losing balance.', 'Standing up tall.'],
    sets: 3, seconds: 30, rest: 30,
  }),
  E({
    name: 'Mat Movement Drill', category: 'Skills', level: 'Beginner', focus: 'Circling and angles', motion: 'ws_mat_movement', cycleSeconds: 5,
    description: 'Move around the mat with side steps and small pivots. It builds the habit of changing angles.',
    primary: ['quads', 'calves'], secondary: ['glutes', 'core'],
    steps: ['Start in your stance.', 'Step sideways with the lead foot and follow with the back foot.', 'Pivot to change your angle.', 'Move left, then right in a circle.'],
    posture: ['Hips low, hands up.', 'Feet never cross.'],
    mistakes: ['Crossing the feet.', 'Hopping instead of stepping smoothly.'],
    sets: 3, seconds: 30, rest: 30,
  }),

  // =============================== E. FLEXIBILITY AND RECOVERY (2) ===============================
  E({
    name: 'Child\u2019s Pose', category: 'Flexibility', level: 'Beginner', focus: 'Recovery', motion: 'child_pose', cycleSeconds: 4.5,
    description: 'A gentle stretch for the back, hips and shoulders. Perfect for cooling down after a hard session.',
    primary: ['lowerBack', 'lats'], secondary: ['glutes', 'shoulders'],
    steps: ['Kneel on the mat and sit back on your heels.', 'Fold forward and reach the arms in front.', 'Rest your forehead on the mat.', 'Breathe slowly into your back.'],
    posture: ['Relax the neck and shoulders.', 'Knees can be wide for comfort.'],
    mistakes: ['Forcing the hips down.', 'Holding the breath.'],
    sets: 1, seconds: 45, rest: 0,
  }),
  E({
    name: 'Cat-Cow Stretch', category: 'Flexibility', level: 'Beginner', focus: 'Spine mobility', motion: 'cat_cow', cycleSeconds: 4,
    description: 'Moves the spine through full flexion and extension. It frees the back before and after training.',
    primary: ['core', 'lowerBack'], secondary: ['traps', 'shoulders'],
    steps: ['Start on hands and knees.', 'Round the back up toward the ceiling and tuck the chin (cat).', 'Then drop the belly and lift the head (cow).', 'Move slowly with the breath.'],
    posture: ['Hands under shoulders, knees under hips.', 'Move through the whole spine.'],
    mistakes: ['Moving only the neck.', 'Going too fast.'],
    sets: 2, reps: 10, rest: 15,
  }),
];

export const WRESTLING_BY_ID: Record<string, WrestlingExercise> = Object.fromEntries(
  WRESTLING_EXERCISES.map((e) => [e.id, e])
);

/** estimated seconds for one set */
export const setSeconds = (e: WrestlingExercise): number =>
  e.prescription.seconds ?? Math.max(20, Math.round((e.prescription.reps ?? 10) * 3));

export const prescriptionLabel = (e: WrestlingExercise, setsOverride?: number): string => {
  const sets = setsOverride ?? e.prescription.sets;
  return e.prescription.seconds
    ? `${sets} × ${e.prescription.seconds}s`
    : `${sets} × ${e.prescription.reps} reps`;
};
