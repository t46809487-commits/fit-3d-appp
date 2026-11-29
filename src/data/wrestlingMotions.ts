import type { WMotion, WPose } from '../components/3d/wrestlingEngine';

// ---------------------------------------------------------------------------
// Original procedural wrestling motions for the FIT3D character (no outside assets).
// Same joint conventions as exercisePoses.ts:
//   upLeg.x  < 0  thigh forward      leg.x  > 0  knee bend      foot.x = -(upLeg.x + leg.x) = flat foot
//   arm.z   -1.35 arm hangs down     arm.x  < 0  arm swings forward     foreArm.y < 0  elbow bend
//   spine*.x > 0  lean forward       hips.dy / dz / dx in cm (dy < 0 lower, dz > 0 forward)
// Every motion is a list of key poses that the engine blends (see wrestlingEngine.ts).
// Values are written for the LEFT side; the right side is mirrored automatically.
// ---------------------------------------------------------------------------

const L1 = 44.4; // thigh length (cm)
const L2 = 44.4; // shin length (cm)
const FULL = L1 + L2;

const ext = (up: number, knee: number) => L1 * Math.cos(up) + L2 * Math.cos(up + knee); // height of hip over foot
const reach = (up: number, knee: number) => L1 * Math.sin(-up) + L2 * Math.sin(-(up + knee)); // foot ahead of hip

/** knee angle that gives a leg (thigh angle `up`) the requested hip height */
const kneeFor = (up: number, height: number): number => {
  let best = 0;
  let err = Infinity;
  for (let k = 0; k <= 2.9; k += 0.005) {
    const e = Math.abs(ext(up, k) - height);
    if (e < err) { err = e; best = k; }
  }
  return Math.round(best * 1000) / 1000;
};

const P = (...parts: WPose[]): WPose => Object.assign({}, ...parts);

// ---- arms -----------------------------------------------------------------
const arms = (l: { x: number; z: number; e: number }, r = l): WPose => ({
  armL: { x: l.x, z: l.z }, foreArmL: { y: l.e },
  armR: { x: r.x, z: r.z }, foreArmR: { y: r.e },
});
const HANG = arms({ x: 0, z: -1.35, e: -0.12 });
const READY = arms({ x: -0.95, z: -0.55, e: -1.5 });
const REACH = arms({ x: -1.5, z: -1.2, e: -0.15 });
const OVERHEAD = arms({ x: -2.95, z: -1.3, e: -0.05 });
const OUT = arms({ x: 0, z: -0.12, e: -0.1 });
const HIPS_HANDS = arms({ x: 0.15, z: -0.8, e: -2.0 });

// ---- legs (feet stay flat and planted: the hips drop / shift to match) -----------------
const both = (up: number, knee: number): WPose => ({
  upLeg: { x: up }, leg: { x: knee }, foot: { x: -(up + knee) },
  hips: { dy: -(FULL - ext(up, knee)), dz: -reach(up, knee) },
});

/** One leg forward (the side named by `front`), the other behind. Rear heel is lifted. */
const split = (front: 'L' | 'R', fUp: number, fKnee: number, rUp: number, rearHeel = 0.7): WPose => {
  const h = ext(fUp, fKnee);
  const rKnee = kneeFor(rUp, h);
  const rear = front === 'L' ? 'R' : 'L';
  const rf = reach(fUp, fKnee);
  const rr = reach(rUp, rKnee);
  return {
    ['upLeg' + front]: { x: fUp }, ['leg' + front]: { x: fKnee }, ['foot' + front]: { x: -(fUp + fKnee) },
    ['upLeg' + rear]: { x: rUp }, ['leg' + rear]: { x: rKnee }, ['foot' + rear]: { x: -(rUp + rKnee) + rearHeel },
    hips: { dy: -(FULL - h), dz: -(rf + rr) / 2 },
  };
};

const trunk = (lean: number, head = -lean * 0.8): WPose => ({
  spine: { x: lean * 0.45 }, spine1: { x: lean * 0.35 }, spine2: { x: lean * 0.2 }, head: { x: head },
});

const STAND = P(HANG, both(0, 0), trunk(0, 0));
const READY_STANCE = P(both(-0.62, 1.05), trunk(0.5), READY);
const LOW_STANCE = P(both(-1.0, 1.6), trunk(0.75), arms({ x: -1.1, z: -0.6, e: -1.3 }));

const SHOT = P(split('L', -1.3, 1.45, 0.42), trunk(0.45), arms({ x: -1.5, z: -0.9, e: -0.4 }));
const WIDE_STANCE = P(both(-0.75, 1.3), { upLegL: { x: -0.75, z: 0.5 }, upLegR: { x: -0.75, z: 0.5 } }, trunk(0.6), arms({ x: -0.9, z: -0.3, e: -0.7 }));


/** Wide stance: both thighs turned out by `a`, feet flat and planted. */
const wide = (up: number, knee: number, a: number): WPose => ({
  upLeg: { x: up, z: a }, leg: { x: knee }, foot: { x: -(up + knee) },
  hips: { dy: -(FULL - ext(up, knee) * Math.cos(a)), dz: -reach(up, knee) * 0.9 },
});

const SNAP_L = arms({ x: -1.45, z: -0.5, e: -0.3 }, { x: -0.9, z: -0.5, e: -1.7 });
const SNAP_R = arms({ x: -0.9, z: -0.5, e: -1.7 }, { x: -1.45, z: -0.5, e: -0.3 });
const DEEP_SHOT = P(split('L', -1.35, 1.5, 0.4), trunk(0.5), arms({ x: -1.75, z: -1.0, e: -0.25 }));
const DRIVE = P(split('L', -0.95, 1.15, -0.25, 0.4), trunk(0.4), arms({ x: -1.15, z: -0.3, e: -1.9 }));
const PUSHBACK = P(
  { upLegL: { x: 0.18, z: 0.28 }, legL: { x: 0.05 }, footL: { x: 0.9 }, upLegR: { x: 0.18, z: 0.28 }, legR: { x: 0.05 }, footR: { x: 0.9 }, head: { x: -0.5 }, spine: { x: 0.1 } },
  arms({ x: -1.5, z: -1.45, e: -0.1 })
);


// ---- helpers for lying / tilted bodies ----------------------------------------------------
// With the whole body tilted by `pitch`, joint angles add up to a world angle.
// th1 / th2 = world angle of thigh / shin (0 = pointing down, -PI/2 = pointing forward-horizontal).
const legAbs = (pitch: number, th1: number, th2: number, footAbs = 0): WPose => ({
  upLeg: { x: th1 - pitch }, leg: { x: th2 - th1 }, foot: { x: footAbs - th2 },
});
const legAbsOne = (side: 'L' | 'R', pitch: number, th1: number, th2: number, footAbs = 0): WPose => ({
  ['upLeg' + side]: { x: th1 - pitch }, ['leg' + side]: { x: th2 - th1 }, ['foot' + side]: { x: footAbs - th2 },
});
/** Straight arms that point straight down in the world (hands on the floor). */
const armsDown = (pitch: number, e = 0): WPose => arms({ x: -pitch, z: -1.5, e });
const PI = Math.PI;

const wp = (pose: WPose, extra: object = {}) => ({ pose, ...extra });

export const WRESTLING_MOTIONS: Record<string, WMotion> = {
  // ================= WARM-UP =================
  ws_butt_kicks: {
    yaw: 0, mode: 'cycle',
    keys: [
      wp(P(HANG, { upLegL: { x: 0.25 }, legL: { x: 2.35 }, footL: { x: -0.2 }, upLegR: { x: -0.1 }, legR: { x: 0.2 }, footR: { x: -0.1 },
          armL: { x: 0.5, z: -1.1 }, foreArmL: { y: -1.5 }, armR: { x: -0.7, z: -1.1 }, foreArmR: { y: -1.5 }, hips: { dy: -2 }, spine: { x: 0.08 } })),
      wp(P(HANG, { upLegR: { x: 0.25 }, legR: { x: 2.35 }, footR: { x: -0.2 }, upLegL: { x: -0.1 }, legL: { x: 0.2 }, footL: { x: -0.1 },
          armR: { x: 0.5, z: -1.1 }, foreArmR: { y: -1.5 }, armL: { x: -0.7, z: -1.1 }, foreArmL: { y: -1.5 }, hips: { dy: -2 }, spine: { x: 0.08 } })),
    ],
  },
  ws_dynamic_lunge: {
    yaw: 0, mode: 'cycle',
    keys: [
      wp(P(STAND, OVERHEAD)),
      wp(P(split('L', -1.4, 1.4, 0.5), trunk(0.1, 0), OVERHEAD, { spine1: { x: 0.05, y: 0.45 }, spine2: { x: 0.0, y: 0.45 } })),
      wp(P(STAND, OVERHEAD)),
      wp(P(split('R', -1.4, 1.4, 0.5), trunk(0.1, 0), OVERHEAD, { spine1: { x: 0.05, y: -0.45 }, spine2: { x: 0.0, y: -0.45 } })),
    ],
  },
  ws_leg_swing: {
    yaw: 0, mode: 'pingpong',
    keys: [
      wp(P(OUT, { upLegL: { x: 0.55 }, legL: { x: 0.12 }, footL: { x: -0.1 }, spine: { x: 0.08 }, head: { x: 0 } })),
      wp(P(OUT, { upLegL: { x: -1.35 }, legL: { x: 0.08 }, footL: { x: 0.0 }, spine: { x: -0.08 }, head: { x: 0 } })),
    ],
  },
  ws_hip_circles: {
    yaw: 0, mode: 'cycle',
    keys: [
      wp(P(HIPS_HANDS, both(-0.18, 0.36), { hips: { dy: -2.5, dz: 10, dx: 0 }, spine: { x: -0.2 } })),
      wp(P(HIPS_HANDS, both(-0.18, 0.36), { hips: { dy: -2.5, dz: 0, dx: -11 }, spine: { z: 0.2 } })),
      wp(P(HIPS_HANDS, both(-0.18, 0.36), { hips: { dy: -2.5, dz: -10, dx: 0 }, spine: { x: 0.2 } })),
      wp(P(HIPS_HANDS, both(-0.18, 0.36), { hips: { dy: -2.5, dz: 0, dx: 11 }, spine: { z: -0.2 } })),
    ],
  },
  ws_jog: {
    yaw: 0, mode: 'cycle',
    keys: [
      wp(P(HANG, { upLegL: { x: -0.95 }, legL: { x: 1.25 }, footL: { x: -0.3 }, upLegR: { x: 0.3 }, legR: { x: 0.35 }, footR: { x: 0.0 },
          armL: { x: 0.65, z: -1.1 }, foreArmL: { y: -1.5 }, armR: { x: -0.85, z: -1.1 }, foreArmR: { y: -1.5 }, hips: { dy: -2 }, spine: { x: 0.12 } })),
      wp(P(HANG, { upLegR: { x: -0.95 }, legR: { x: 1.25 }, footR: { x: -0.3 }, upLegL: { x: 0.3 }, legL: { x: 0.35 }, footL: { x: 0.0 },
          armR: { x: 0.65, z: -1.1 }, foreArmR: { y: -1.5 }, armL: { x: -0.85, z: -1.1 }, foreArmL: { y: -1.5 }, hips: { dy: -2 }, spine: { x: 0.12 } })),
    ],
  },

  ws_wall_sit: {
    yaw: 0, mode: 'pingpong',
    keys: [
      wp(P(STAND, arms({ x: -1.3, z: -1.3, e: -0.15 }))),
      wp(P(both(-1.5, 1.5), trunk(0, 0), arms({ x: -1.3, z: -1.3, e: -0.15 }))),
    ],
  },
  ws_calf_raise: {
    yaw: 0, mode: 'pingpong',
    keys: [
      wp(P(STAND, HIPS_HANDS)),
      wp(P(HIPS_HANDS, { upLeg: { x: 0 }, leg: { x: 0 }, foot: { x: 1.0 }, hips: { dy: 5 }, spine: { x: 0 } })),
    ],
  },

  // ================= WRESTLING CONDITIONING =================
  ws_stance_motion: {
    yaw: 0, mode: 'cycle',
    keys: [
      wp(P(wide(-0.62, 1.05, 0.32), trunk(0.5), READY, { hips: { dx: 7, dy: -22, dz: -5 } })),
      wp(P(READY_STANCE)),
      wp(P(wide(-0.62, 1.05, 0.32), trunk(0.5), READY, { hips: { dx: -7, dy: -22, dz: -5 } })),
      wp(P(READY_STANCE)),
    ],
  },
  ws_level_change: {
    yaw: 0, mode: 'pingpong',
    keys: [wp(READY_STANCE), wp(LOW_STANCE)],
  },
  ws_hand_fighting: {
    yaw: 0, mode: 'cycle',
    keys: [
      wp(P(READY_STANCE, SNAP_L, { spine1: { x: 0.2, y: 0.25 } })),
      wp(READY_STANCE),
      wp(P(READY_STANCE, SNAP_R, { spine1: { x: 0.2, y: -0.25 } })),
      wp(READY_STANCE),
    ],
  },
  ws_penetration_step: {
    yaw: 0, mode: 'pingpong',
    keys: [
      wp(READY_STANCE),
      wp(P(split('L', -0.95, 1.3, 0.05, 0.4), trunk(0.5), arms({ x: -1.3, z: -0.7, e: -0.9 }))),
      wp(SHOT),
    ],
  },
  ws_double_leg: {
    yaw: 0, mode: 'cycle',
    keys: [wp(READY_STANCE), wp(LOW_STANCE), wp(DEEP_SHOT), wp(DRIVE)],
  },
  ws_single_leg: {
    yaw: 0, mode: 'pingpong',
    keys: [
      wp(READY_STANCE),
      wp(P(split('L', -1.3, 1.55, 0.35), trunk(0.7), arms({ x: -1.8, z: -1.0, e: -0.1 }, { x: -1.2, z: -0.5, e: -1.0 }), { spine1: { x: 0.35, y: 0.3 }, spine2: { x: 0.15, y: 0.3 } })),
      wp(P(split('L', -0.8, 1.0, -0.15, 0.4), trunk(0.3), arms({ x: -1.5, z: -0.7, e: -1.3 }, { x: -1.3, z: -0.4, e: -1.4 }))),
    ],
  },
  ws_defensive_stance: {
    yaw: 0, mode: 'cycle',
    keys: [
      wp(P(wide(-0.8, 1.45, 0.45), trunk(0.5), arms({ x: -0.85, z: -0.35, e: -0.6 }), { hips: { dx: -7 } })),
      wp(P(wide(-0.8, 1.45, 0.45), trunk(0.6), arms({ x: -1.1, z: -0.5, e: -0.4 }), { hips: { dx: 0 } })),
      wp(P(wide(-0.8, 1.45, 0.45), trunk(0.5), arms({ x: -0.85, z: -0.35, e: -0.6 }), { hips: { dx: 7 } })),
      wp(P(wide(-0.8, 1.45, 0.45), trunk(0.6), arms({ x: -1.1, z: -0.5, e: -0.4 }), { hips: { dx: 0 } })),
    ],
  },
  ws_shot_recovery: {
    yaw: 0, mode: 'cycle', ground: 'frame',
    keys: [
      wp(READY_STANCE),
      wp(SHOT),
      wp(PUSHBACK, { pitch: 0.95 }),
    ],
  },
  ws_shadow_wrestling: {
    yaw: 0, mode: 'cycle',
    keys: [
      wp(READY_STANCE),
      wp(P(READY_STANCE, SNAP_L, { spine1: { x: 0.2, y: 0.25 } })),
      wp(P(READY_STANCE, SNAP_R, { spine1: { x: 0.2, y: -0.25 } })),
      wp(LOW_STANCE),
      wp(DEEP_SHOT),
      wp(DRIVE),
    ],
  },
  ws_mat_movement: {
    yaw: 0, mode: 'cycle',
    keys: [
      wp(P(wide(-0.62, 1.05, 0.34), trunk(0.5), READY, { hips: { dx: 8, dy: -22, dz: -5 } }), { yaw: 0.45 }),
      wp(READY_STANCE),
      wp(P(wide(-0.62, 1.05, 0.34), trunk(0.5), READY, { hips: { dx: -8, dy: -22, dz: -5 } }), { yaw: -0.45 }),
      wp(READY_STANCE),
    ],
  },

  // ================= GROUND WORK =================
  ws_sprawl: {
    yaw: 0, mode: 'pingpong', ground: 'frame',
    keys: [
      wp(READY_STANCE),
      wp(P(
        { upLeg: { x: 0.12, z: 0.3 }, leg: { x: 0.05 }, foot: { x: 0.95 }, head: { x: -0.55 }, spine: { x: 0.12 } },
        arms({ x: -1.0, z: -1.5, e: -1.2 })
      ), { pitch: 1.5 }),
    ],
  },
  ws_bear_crawl: {
    yaw: 0, mode: 'cycle', ground: 'fixed',
    ignoreContact: ['LeftLeg', 'RightLeg'],
    keys: [
      wp(P(legAbsOne('L', 1.8, -1.1, 0.8, 0.9), legAbsOne('R', 1.8, -1.45, 0.45, 0.9),
        { head: { x: -0.75 }, neck: { x: -0.2 } },
        { armL: { x: -1.8 - 0.5, z: -1.5 }, foreArmL: { y: 0 }, armR: { x: -1.8, z: -1.5 }, foreArmR: { y: 0 } }), { pitch: 1.8 }),
      wp(P(legAbsOne('R', 1.8, -1.1, 0.8, 0.9), legAbsOne('L', 1.8, -1.45, 0.45, 0.9),
        { head: { x: -0.75 }, neck: { x: -0.2 } },
        { armR: { x: -1.8 - 0.5, z: -1.5 }, foreArmR: { y: 0 }, armL: { x: -1.8, z: -1.5 }, foreArmL: { y: 0 } }), { pitch: 1.8 }),
    ],
  },
  ws_crab_walk: {
    yaw: 0, mode: 'cycle', ground: 'frame',
    keys: [
      wp(P(legAbsOne('L', -1.3, -1.45, 0.0), legAbsOne('R', -1.3, -0.9, 0.25),
        { head: { x: 0.2 }, spine: { x: -0.1 } },
        { armL: { x: 1.3 - 0.5, z: -1.5 }, foreArmL: { y: 0 }, armR: { x: 1.3, z: -1.5 }, foreArmR: { y: 0 } }), { pitch: -1.3 }),
      wp(P(legAbsOne('R', -1.3, -1.45, 0.0), legAbsOne('L', -1.3, -0.9, 0.25),
        { head: { x: 0.2 }, spine: { x: -0.1 } },
        { armR: { x: 1.3 - 0.5, z: -1.5 }, foreArmR: { y: 0 }, armL: { x: 1.3, z: -1.5 }, foreArmL: { y: 0 } }), { pitch: -1.3 }),
    ],
  },
  ws_tech_standup: {
    yaw: 0, mode: 'pingpong', ground: 'frame',
    keys: [
      wp(P(legAbsOne('L', -0.55, -0.9, 0.0), legAbsOne('R', -0.55, -1.5, -1.5),
        { head: { x: 0 } }, armsDown(-0.55)), { pitch: -0.55 }),
      wp(P(legAbsOne('L', 0.7, -1.2, 0.0), legAbsOne('R', 0.7, 0.1, 0.9),
        { head: { x: -0.4 } },
        { armL: { x: -0.7, z: -1.5 }, foreArmL: { y: 0 }, armR: { x: -1.3, z: -0.5 }, foreArmR: { y: -1.4 } }), { pitch: 0.7 }),
      wp(READY_STANCE),
    ],
  },
  ws_hip_heist: {
    yaw: 0, mode: 'pingpong', ground: 'frame',
    keys: [
      wp(P(legAbs(-0.45, -2.0, 0.4), { head: { x: 0 } }, arms({ x: 0.75, z: -1.5, e: 0 })), { pitch: -0.45 }),
      wp(P(legAbsOne('L', -0.3, -1.55, 0.15), legAbsOne('R', -0.3, -1.1, -0.9),
        { spine: { y: 0.4 }, spine1: { y: 0.4 }, head: { x: 0 } },
        { armL: { x: 0.6, z: -1.5 }, foreArmL: { y: 0 }, armR: { x: -1.2, z: -0.6 }, foreArmR: { y: -1.0 } }), { pitch: -0.3, yaw: 0.6, dz: 0.0 }),
    ],
  },
  ws_sit_out: {
    yaw: 0, mode: 'pingpong', ground: 'frame',
    keys: [
      wp(P({ upLeg: { x: -1.48 }, leg: { x: 1.57 }, foot: { x: 1.57 }, head: { x: -0.3 }, neck: { x: -0.1 }, spine: { x: -0.08 }, spine1: { x: -0.08 } },
        arms({ x: -1.26, z: -1.5, e: 0 })), { pitch: 1.48 }),
      wp(P({ upLegL: { x: -1.7, z: -0.1 }, legL: { x: 2.2 }, footL: { x: 0.9 }, upLegR: { x: -0.9, z: 0.35 }, legR: { x: 0.4 }, footR: { x: 0.6 },
        head: { x: -0.2 }, spine: { y: 0.4 }, spine1: { y: 0.4 } },
        { armL: { x: -1.1, z: -1.5 }, foreArmL: { y: 0 }, armR: { x: -0.6, z: -1.4 }, foreArmR: { y: 0 } }), { pitch: 1.1, yaw: 0.45 }),
      wp(P(legAbsOne('L', -0.4, -2.0, 0.3), legAbsOne('R', -0.4, -1.45, -1.25),
        { head: { x: 0 }, spine: { y: 0.4 }, spine1: { y: 0.4 } },
        { armL: { x: -1.2, z: -0.5 }, foreArmL: { y: -1.2 }, armR: { x: 0.8, z: -1.5 }, foreArmR: { y: 0 } }), { pitch: -0.4, yaw: 0.7 }),
    ],
  },
  ws_bridge: {
    yaw: 0, mode: 'pingpong', ground: 'frame',
    keys: [
      wp(P({ upLeg: { x: -0.8 + 1.571 - 1.571 }, leg: { x: 1.77 }, foot: { x: -0.01 }, head: { x: 0 }, spine: { x: 0 }, spine1: { x: 0 }, spine2: { x: 0 } },
        arms({ x: -0.8, z: -0.25, e: -1.9 })), { pitch: -1.571 }),
      wp(P({ upLeg: { x: -0.1 }, leg: { x: 1.45 }, foot: { x: 0 }, hips: { dz: 40 }, spine: { x: -0.3 }, spine1: { x: -0.3 }, spine2: { x: -0.2 }, neck: { x: -0.35 }, head: { x: -0.6 } },
        arms({ x: -0.8, z: -0.25, e: -1.9 })), { pitch: -1.95 }),
    ],
  },

  ws_granby_roll: {
    yaw: 0, mode: 'wrap', ground: 'frame', anchor: 'hips',
    keys: [
      wp(P({ upLeg: { x: -1.48 }, leg: { x: 1.57 }, foot: { x: 1.57 }, head: { x: -0.3 }, neck: { x: -0.1 }, spine: { x: -0.08 }, spine1: { x: -0.08 } },
        arms({ x: -1.26, z: -1.5, e: 0 })), { pitch: 1.48 }),
      wp(P({ upLegL: { x: -1.6 }, legL: { x: 2.0 }, footL: { x: 0.6 }, upLegR: { x: -1.2 }, legR: { x: 1.8 }, footR: { x: 0.6 },
        head: { x: 0.4 }, neck: { x: 0.3 }, spine: { x: 0.3 }, spine1: { x: 0.3 } },
        { armL: { x: -0.4, z: -1.0 }, foreArmL: { y: -1.4 }, armR: { x: -1.0, z: -0.8 }, foreArmR: { y: -1.0 } }), { pitch: 0.4, roll: -1.25 }),
      wp(P({ upLeg: { x: -1.7 }, leg: { x: 2.2 }, foot: { x: 0.3 }, head: { x: 0.4 }, neck: { x: 0.2 }, spine: { x: 0.3 }, spine1: { x: 0.3 }, spine2: { x: 0.2 } },
        arms({ x: -1.2, z: -1.0, e: -1.0 })), { pitch: -1.55 }),
      wp(P({ upLegL: { x: -1.6 }, legL: { x: 2.0 }, footL: { x: 0.6 }, upLegR: { x: -1.2 }, legR: { x: 1.8 }, footR: { x: 0.6 },
        head: { x: 0.4 }, neck: { x: 0.3 }, spine: { x: 0.3 }, spine1: { x: 0.3 } },
        { armL: { x: -0.4, z: -1.0 }, foreArmL: { y: -1.4 }, armR: { x: -1.0, z: -0.8 }, foreArmR: { y: -1.0 } }), { pitch: 0.4, roll: 1.25 }),
      wp(P({ upLeg: { x: -1.48 }, leg: { x: 1.57 }, foot: { x: 1.57 }, head: { x: -0.3 }, neck: { x: -0.1 }, spine: { x: -0.08 }, spine1: { x: -0.08 } },
        arms({ x: -1.26, z: -1.5, e: 0 })), { pitch: 1.48 }),
    ],
  },
  ws_forward_roll: {
    yaw: 0, mode: 'wrap', ground: 'frame', anchor: 'hips',
    keys: [
      wp(P(both(-1.5, 2.4), trunk(0.6), arms({ x: -1.5, z: -1.2, e: -0.1 })), { pitch: 0.2 }),
      wp(P({ upLeg: { x: -1.7 }, leg: { x: 2.3 }, foot: { x: 0.5 }, head: { x: 0.9 }, neck: { x: 0.4 }, spine: { x: 0.45 }, spine1: { x: 0.45 }, spine2: { x: 0.3 } },
        arms({ x: -1.6, z: -1.4, e: -0.7 })), { pitch: 1.25 }),
      wp(P({ upLeg: { x: -2.3 }, leg: { x: 2.5 }, foot: { x: 0.4 }, head: { x: 0.9 }, neck: { x: 0.4 }, spine: { x: 0.6 }, spine1: { x: 0.6 }, spine2: { x: 0.4 } },
        arms({ x: -1.9, z: -0.9, e: -1.2 })), { pitch: 2.9 }),
      wp(P({ upLeg: { x: -2.3 }, leg: { x: 2.5 }, foot: { x: 0.4 }, head: { x: 0.5 }, neck: { x: 0.2 }, spine: { x: 0.5 }, spine1: { x: 0.5 }, spine2: { x: 0.3 } },
        arms({ x: -1.9, z: -0.9, e: -1.2 })), { pitch: 4.2 }),
      wp(P(both(-1.5, 2.4), trunk(0.6), arms({ x: -1.5, z: -1.2, e: -0.1 })), { pitch: 2 * PI + 0.2 }),
    ],
  },
  ws_backward_roll: {
    yaw: 0, mode: 'wrap', ground: 'frame', anchor: 'hips',
    keys: [
      wp(P(both(-1.5, 2.4), trunk(0.4), arms({ x: -0.9, z: -0.6, e: -1.9 })), { pitch: 0.1 }),
      wp(P({ upLeg: { x: -2.2 }, leg: { x: 2.5 }, foot: { x: 0.4 }, head: { x: 0.8 }, neck: { x: 0.3 }, spine: { x: 0.55 }, spine1: { x: 0.55 }, spine2: { x: 0.35 } },
        arms({ x: -0.6, z: -0.4, e: -2.2 })), { pitch: -0.9 }),
      wp(P({ upLeg: { x: -2.3 }, leg: { x: 2.5 }, foot: { x: 0.4 }, head: { x: 0.9 }, neck: { x: 0.4 }, spine: { x: 0.6 }, spine1: { x: 0.6 }, spine2: { x: 0.4 } },
        arms({ x: -0.5, z: -0.5, e: -2.3 })), { pitch: -2.9 }),
      wp(P({ upLeg: { x: -1.9 }, leg: { x: 2.4 }, foot: { x: 0.3 }, head: { x: -0.2 }, spine: { x: 0.3 }, spine1: { x: 0.3 }, spine2: { x: 0.2 } },
        arms({ x: -1.5, z: -1.2, e: -0.4 })), { pitch: -4.5 }),
      wp(P(both(-1.5, 2.4), trunk(0.4), arms({ x: -0.9, z: -0.6, e: -1.9 })), { pitch: -2 * PI + 0.1 }),
    ],
  },
};
