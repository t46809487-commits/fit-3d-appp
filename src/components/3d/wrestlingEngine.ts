import * as THREE from 'three';
import type { LoadedCharacter } from './characterLoader';
import { applyExerciseKinematics, resetBonesToRest } from './characterLoader';
import { WRESTLING_MOTIONS } from '../../data/wrestlingMotions';

// ---------------------------------------------------------------------------
// Wrestling motion engine.
// The existing pose engine only blends a start / middle / end pose. Wrestling drills (rolls,
// hip circles, stance changes, shot sequences ...) need more key poses, so this engine blends
// any number of key poses and loops them. Joint conventions and the floor / placement idea are
// the same as poseEngine.ts, so both kinds of motion look alike on the same character.
// ---------------------------------------------------------------------------

export interface WJoint { x?: number; y?: number; z?: number; dx?: number; dy?: number; dz?: number }
export type WPose = Record<string, WJoint>;

export interface WKey {
  pose: WPose;
  /** whole-body tilt (rad). +: leaning forward / face down, -: face up */
  pitch?: number;
  roll?: number;
  /** extra turn of the whole body on top of the motion yaw */
  yaw?: number;
  /** shift of the whole body (metres): sideways (dx) and forward (dz) in the body's heading */
  dx?: number;
  dz?: number;
}

export type MotionMode = 'pingpong' | 'cycle' | 'wrap';

export interface WMotion {
  keys: WKey[];
  yaw: number;
  /**
   * pingpong: first key -> last key -> back (a repetition with a start and a turnaround)
   * cycle:    key 1 -> 2 -> ... -> last -> back to key 1 (continuous loop)
   * wrap:     like cycle but the last key already equals the first one (rolls)
   */
  mode?: MotionMode;
  /** fixed: body height set once.  frame: body is put on the floor every frame (rolls, ground work) */
  ground?: 'fixed' | 'frame';
  /** keep the hips over the same spot every frame (the body rolls "in place") */
  anchor?: 'hips';
  ignoreContact?: string[];
}

// --------------------------------------------------------------------------- pure math

const CENTER: Record<string, string> = {
  hips: 'Hips', spine: 'Spine', spine1: 'Spine1', spine2: 'Spine2', neck: 'Neck', head: 'Head',
};
const SIDED: Record<string, string> = {
  shoulder: 'Shoulder', arm: 'Arm', foreArm: 'ForeArm', hand: 'Hand',
  upLeg: 'UpLeg', leg: 'Leg', foot: 'Foot', toe: 'ToeBase',
};
const SIDED_KEYS = Object.keys(SIDED);

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoothstep = (x: number) => x * x * (3 - 2 * x);

/** "arm" (both arms) becomes armL + armR, so poses written either way can be blended. */
export function expandPose(pose: WPose): WPose {
  const out: WPose = {};
  Object.keys(pose).forEach((k) => {
    if (SIDED_KEYS.includes(k)) {
      (['L', 'R'] as const).forEach((sd) => { out[k + sd] = { ...(out[k + sd] ?? {}), ...pose[k] }; });
    } else {
      out[k] = { ...(out[k] ?? {}), ...pose[k] };
    }
  });
  return out;
}

function resolveTargets(key: string): Array<[string, number]> {
  if (CENTER[key]) return [[CENTER[key], 1]];
  if (SIDED[key]) return [['Left' + SIDED[key], 1], ['Right' + SIDED[key], -1]];
  const base = key.slice(0, -1);
  const side = key.slice(-1);
  if (SIDED[base] && (side === 'L' || side === 'R')) {
    return [[(side === 'L' ? 'Left' : 'Right') + SIDED[base], side === 'L' ? 1 : -1]];
  }
  return [];
}

type RestOf = (key: string, comp: string) => number;
const COMPS = ['x', 'y', 'z', 'dx', 'dy', 'dz'] as const;

export function blendPose(a: WPose, b: WPose, t: number, restOf: RestOf): WPose {
  const out: WPose = {};
  const keys = Array.from(new Set([...Object.keys(a), ...Object.keys(b)]));
  keys.forEach((k) => {
    const sa = a[k] ?? {};
    const eb = b[k] ?? {};
    const o: WJoint = {};
    COMPS.forEach((c) => {
      if (sa[c] === undefined && eb[c] === undefined) return;
      o[c] = lerp(sa[c] ?? restOf(k, c), eb[c] ?? restOf(k, c), t);
    });
    out[k] = o;
  });
  return out;
}

export interface WSample { pose: WPose; pitch: number; roll: number; yaw: number; dx: number; dz: number }

/** The blended pose for position u (0..1) along the motion. */
export function sampleKeys(m: WMotion, u: number, restOf: RestOf): WSample {
  const keys = m.keys;
  const n = keys.length;
  const mode = m.mode ?? 'pingpong';
  const segs = mode === 'cycle' ? n : n - 1;
  let uu = mode === 'pingpong' ? Math.max(0, Math.min(1, u)) : u - Math.floor(u);
  if (mode === 'wrap' && uu >= 1) uu = 0;
  const x = uu * segs;
  const i = Math.min(Math.floor(x), segs - 1);
  const t = smoothstep(x - i);
  const a = keys[i];
  const b = keys[(i + 1) % n];
  const L = (f: (k: WKey) => number | undefined) => lerp(f(a) ?? 0, f(b) ?? 0, t);
  return {
    pose: blendPose(expandPose(a.pose), expandPose(b.pose), t, restOf),
    pitch: L((k) => k.pitch),
    roll: L((k) => k.roll),
    yaw: L((k) => k.yaw),
    dx: L((k) => k.dx),
    dz: L((k) => k.dz),
  };
}

export function motionMode(key: string): MotionMode {
  return WRESTLING_MOTIONS[key]?.mode ?? 'pingpong';
}

/** Converts playback progress (in cycles) to the position along the motion. */
export function progressToU(key: string, progress: number): number {
  const f = progress - Math.floor(progress);
  return motionMode(key) === 'pingpong' ? (f < 0.5 ? f * 2 : 2 - f * 2) : f;
}

// --------------------------------------------------------------------------- three.js part

const FLOOR_Y = -0.905;

// How thick each body part is (metres), used to rest the body on the floor.
const CONTACT_RADIUS: Record<string, number> = {
  LeftFoot: 0.04, RightFoot: 0.04, LeftToeBase: 0.03, RightToeBase: 0.03,
  LeftHand: 0.04, RightHand: 0.04, LeftLeg: 0.06, RightLeg: 0.06,
  LeftForeArm: 0.04, RightForeArm: 0.04, Hips: 0.12, Spine2: 0.10, Head: 0.10,
  Spine: 0.11, Spine1: 0.11, LeftUpLeg: 0.09, RightUpLeg: 0.09,
  LeftArm: 0.05, RightArm: 0.05, LeftShoulder: 0.06, RightShoulder: 0.06, Neck: 0.06,
};

const getBone = (char: LoadedCharacter, n: string): THREE.Bone | undefined =>
  char.bones['mixamorig' + n] || char.bones['mixamorig:' + n];

const _v = new THREE.Vector3();
const _e = new THREE.Euler();

function poseBody(char: LoadedCharacter, m: WMotion, s: WSample) {
  const init = char.initialTransforms;
  Object.keys(s.pose).forEach((key) => {
    const j = s.pose[key];
    if (key === 'hips') {
      const hips = getBone(char, 'Hips');
      if (hips) {
        hips.position.x = init.hipsPos.x + (j.dx ?? 0);
        hips.position.y = init.hipsPos.y + (j.dy ?? 0);
        hips.position.z = init.hipsPos.z + (j.dz ?? 0);
      }
    }
    resolveTargets(key).forEach(([name, sign]) => {
      const bone = getBone(char, name);
      if (!bone) return;
      if (j.x !== undefined) bone.rotation.x = j.x;
      if (j.y !== undefined) bone.rotation.y = sign * j.y;
      if (j.z !== undefined) bone.rotation.z = sign * j.z;
    });
  });
  char.scene.quaternion.setFromEuler(_e.set(s.pitch, m.yaw + s.yaw, s.roll, 'YXZ'));
  char.scene.position.set(0, 0, 0);
  char.scene.updateMatrixWorld(true);
}

function restOfFor(char: LoadedCharacter): RestOf {
  return (key, comp) => {
    if (comp === 'dx' || comp === 'dy' || comp === 'dz') return 0;
    const target = resolveTargets(key)[0];
    if (!target) return 0;
    const bone = getBone(char, target[0]);
    if (!bone) return 0;
    const val = comp === 'x' ? bone.rotation.x : comp === 'y' ? bone.rotation.y : bone.rotation.z;
    return comp === 'x' ? val : val * target[1];
  };
}

interface WPlacement { x: number; y: number; z: number }
const placementCache = new WeakMap<LoadedCharacter, WeakMap<WMotion, WPlacement>>();

function lowestContact(char: LoadedCharacter, m: WMotion): number {
  let minY = Infinity;
  Object.keys(CONTACT_RADIUS).forEach((n) => {
    if (m.ignoreContact && m.ignoreContact.includes(n)) return;
    const b = getBone(char, n);
    if (!b) return;
    minY = Math.min(minY, b.getWorldPosition(_v).y - CONTACT_RADIUS[n]);
  });
  return isFinite(minY) ? minY : 0;
}

function placementFor(char: LoadedCharacter, m: WMotion): WPlacement {
  let perChar = placementCache.get(char);
  if (!perChar) { perChar = new WeakMap(); placementCache.set(char, perChar); }
  const cached = perChar.get(m);
  if (cached) return cached;

  // Sample the whole motion once, starting every sample from the same rest bones
  const snap = new Map<THREE.Bone, { rot: THREE.Euler; pos: THREE.Vector3 }>();
  Object.values(char.bones).forEach((b) => snap.set(b, { rot: b.rotation.clone(), pos: b.position.clone() }));
  const restore = () => snap.forEach((s, b) => { b.rotation.copy(s.rot); b.position.copy(s.pos); });
  const restOf = restOfFor(char);

  const N = 24;
  const mode = m.mode ?? 'pingpong';
  let minY = Infinity, sx = 0, sz = 0, sn = 0;
  for (let i = 0; i < N; i++) {
    restore();
    poseBody(char, m, sampleKeys(m, mode === 'pingpong' ? i / (N - 1) : i / N, restOf));
    minY = Math.min(minY, lowestContact(char, m));
    ['Head', 'LeftFoot', 'RightFoot', 'LeftHand', 'RightHand'].forEach((n) => {
      const b = getBone(char, n);
      if (b) { b.getWorldPosition(_v); sx += _v.x; sz += _v.z; sn++; }
    });
  }
  restore();
  const p: WPlacement = {
    x: sn > 0 ? -sx / sn : 0,
    y: FLOOR_Y - (isFinite(minY) ? minY : 0),
    z: sn > 0 ? -sz / sn : 0,
  };
  perChar.set(m, p);
  return p;
}

/** Applies a wrestling motion at position u (0..1) to the character. */
export function applyWMotion(char: LoadedCharacter, m: WMotion, u: number) {
  resetBonesToRest(char);
  const restOf = restOfFor(char);
  const place = placementFor(char, m);
  const s = sampleKeys(m, u, restOf);
  poseBody(char, m, s);

  let x = place.x, y = place.y, z = place.z;
  if (m.ground === 'frame') y = FLOOR_Y - lowestContact(char, m);
  if (m.anchor === 'hips') {
    const hips = getBone(char, 'Hips');
    if (hips) { hips.getWorldPosition(_v); x = -_v.x; z = -_v.z; }
  }
  const yaw = m.yaw + s.yaw;
  x += Math.cos(yaw) * s.dx + Math.sin(yaw) * s.dz;
  z += -Math.sin(yaw) * s.dx + Math.cos(yaw) * s.dz;
  char.scene.position.set(x, y, z);
  char.scene.updateMatrixWorld(true);
}

/**
 * One entry point for every exercise in the wrestling section:
 *  - wrestling motions (ws_*) use this engine
 *  - all other keys use the app's existing motions (jumping jacks, push-up, squat ...)
 */
export function applyWrestlingFrame(char: LoadedCharacter, key: string, u: number, t: number) {
  const m = WRESTLING_MOTIONS[key];
  if (m) applyWMotion(char, m, u);
  else applyExerciseKinematics(char, key, u, t);
}
