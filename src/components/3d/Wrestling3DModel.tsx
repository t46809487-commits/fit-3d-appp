import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Play, Pause, RotateCcw, Loader2, AlertTriangle, Eye, EyeOff } from 'lucide-react';
import { CharacterModelId, AvatarConfiguration, MuscleName } from '../../types';
import { createCharacterInstance, updateMuscleHighlights, LoadedCharacter } from './characterLoader';
import { applyWrestlingFrame, progressToU, motionMode } from './wrestlingEngine';

// ---------------------------------------------------------------------------
// 3D demonstration viewer for the Wrestling section.
//  - loops the exercise on the FIT3D character (play / pause / restart)
//  - slow motion (1x, 0.5x, 0.25x)
//  - front / side / back / 3-4 camera views, automatically fitted to the movement
//  - red arrows show where the hands, feet and head travel; muscles are highlighted
//  - light on low-end phones: lower pixel ratio, no antialiasing, stops drawing when off screen
// ---------------------------------------------------------------------------

export type ViewName = 'front' | 'side' | 'back' | 'angle';

interface Wrestling3DModelProps {
  /** motion key: ws_* (wrestling engine) or an existing motion key */
  motionKey: string;
  /** seconds for one full repetition cycle */
  cycleSeconds?: number;
  primary?: MuscleName[];
  secondary?: MuscleName[];
  /** extra scenery: a wall to lean on */
  prop?: 'wall' | 'mat';
  characterId?: CharacterModelId;
  avatarConfig?: AvatarConfiguration;
  /** height of the 3D area (CSS), the control bar is added below */
  height?: number | string;
  showControls?: boolean;
  autoPlay?: boolean;
  /** pause from the outside (for example during a rest timer) */
  paused?: boolean;
  defaultView?: ViewName;
  className?: string;
  onReady?: () => void;
}

const FLOOR_Y = -0.905;
const VIEWS: Array<{ id: ViewName; label: string }> = [
  { id: 'front', label: 'Front' },
  { id: 'side', label: 'Side' },
  { id: 'back', label: 'Back' },
  { id: 'angle', label: '3/4' },
];
const SPEEDS = [2, 1, 0.5, 0.25];
const speedLabel = (v: number) => (v === 0.5 ? '½×' : v === 0.25 ? '¼×' : `${v}×`);
const ARROW_BONES = ['LeftHand', 'RightHand', 'LeftFoot', 'RightFoot', 'Head', 'Hips'];

const isLowEnd = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & { deviceMemory?: number };
  return (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4;
};

interface Engine {
  setMotion: (key: string, primary: MuscleName[], secondary: MuscleName[], prop?: 'wall' | 'mat') => void;
  setView: (v: ViewName) => void;
  setGuides: (on: boolean) => void;
  restart: () => void;
}

export const Wrestling3DModel: React.FC<Wrestling3DModelProps> = ({
  motionKey,
  cycleSeconds = 3,
  primary = [],
  secondary = [],
  prop,
  characterId = 'CHAR-M-01',
  avatarConfig,
  height = 320,
  showControls = true,
  autoPlay = true,
  paused = false,
  defaultView = 'angle',
  className = '',
  onReady,
}) => {
  const holderRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const live = useRef({
    playing: autoPlay,
    speed: 1,
    cycleSeconds,
    progress: 0,
    key: motionKey,
    dirty: true,
    ext: paused,
  });

  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [playing, setPlaying] = useState(autoPlay);
  const [speed, setSpeed] = useState(1);
  const [view, setView] = useState<ViewName>(defaultView);
  const [guides, setGuides] = useState(true);

  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  // keep the loop's mutable state in sync with props / UI state
  live.current.cycleSeconds = cycleSeconds;
  live.current.ext = paused;
  live.current.playing = playing;
  live.current.speed = speed;

  // ------------------------------------------------------------------ scene (once per character)
  useEffect(() => {
    const holder = holderRef.current;
    if (!holder) return;
    let disposed = false;
    const low = isLowEnd();
    setReady(false);
    setError('');

    const width = holder.clientWidth || 360;
    const heightPx = holder.clientHeight || 320;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x09090b);
    const camera = new THREE.PerspectiveCamera(36, width / heightPx, 0.1, 60);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !low,
        alpha: false,
        powerPreference: low ? 'default' : 'high-performance',
      });
    } catch (e) {
      console.warn('WebGL unavailable for the wrestling viewer:', e);
      setError('3D view is not supported on this device or browser.');
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, low ? 1 : 1.75));
    renderer.setSize(width, heightPx);
    while (holder.firstChild) holder.removeChild(holder.firstChild);
    holder.appendChild(renderer.domElement);
    renderer.domElement.style.touchAction = 'pan-y';

    // lights: soft white + light-blue rim from the side
    scene.add(new THREE.AmbientLight(0xffffff, 0.95));
    const key = new THREE.DirectionalLight(0xffffff, 1.5);
    key.position.set(2.5, 4, 3);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x93c5fd, 1.0);
    rim.position.set(-3, 2.5, -2.5);
    scene.add(rim);

    // blue wrestling mat (replaces the old dark round platform)
    const matGroup = new THREE.Group();
    const matBase = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 0.06, 4.6),
      new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.92 })
    );
    matBase.position.y = FLOOR_Y - 0.032;
    const matTop = new THREE.Mesh(
      new THREE.PlaneGeometry(4.3, 4.3),
      new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.85 })
    );
    matTop.rotation.x = -Math.PI / 2;
    matTop.position.y = FLOOR_Y + 0.001;
    const circle = new THREE.Mesh(
      new THREE.RingGeometry(1.55, 1.62, low ? 48 : 96),
      new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    circle.rotation.x = -Math.PI / 2;
    circle.position.y = FLOOR_Y + 0.003;
    matGroup.add(matBase, matTop, circle);
    scene.add(matGroup);

    // optional wall prop (wall sit)
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 2.2, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x23232b, roughness: 0.9 })
    );
    wall.visible = false;
    scene.add(wall);

    const arrowGroup = new THREE.Group();
    scene.add(arrowGroup);

    let char: LoadedCharacter | null = null;
    let heading = 0;
    let curKey = live.current.key;
    let box = new THREE.Box3(new THREE.Vector3(-0.6, FLOOR_Y, -0.6), new THREE.Vector3(0.6, 0.9, 0.6));
    let viewName: ViewName = defaultView;
    let guidesOn = true;
    // camera tween
    const camGoal = new THREE.Vector3();
    const lookGoal = new THREE.Vector3();
    const lookNow = new THREE.Vector3();
    let tween = 1;
    let visible = true;

    const dirFor = (v: ViewName): THREE.Vector3 => {
      const f = new THREE.Vector3(Math.sin(heading), 0, Math.cos(heading));
      const l = new THREE.Vector3(Math.cos(heading), 0, -Math.sin(heading));
      const d = new THREE.Vector3();
      if (v === 'front') d.copy(f).addScaledVector(l, 0.0);
      else if (v === 'back') d.copy(f).multiplyScalar(-1);
      else if (v === 'side') d.copy(l);
      else d.copy(f).multiplyScalar(0.62).addScaledVector(l, 0.78);
      d.y = v === 'angle' ? 0.22 : 0.1;
      return d.normalize();
    };

    // distance at which the whole movement box is inside the frame
    const fitCamera = (snap: boolean) => {
      const centre = box.getCenter(new THREE.Vector3());
      const d3 = dirFor(viewName);
      const corners: THREE.Vector3[] = [];
      for (const x of [box.min.x, box.max.x])
        for (const y of [box.min.y, box.max.y])
          for (const z of [box.min.z, box.max.z]) corners.push(new THREE.Vector3(x, y, z));
      const saved = camera.position.clone();
      let dist = 1.4;
      for (let i = 0; i < 220; i++) {
        camera.position.copy(centre).addScaledVector(d3, dist);
        camera.lookAt(centre);
        camera.updateMatrixWorld(true);
        const fits = corners.every((c) => {
          const n = c.clone().project(camera);
          return Math.abs(n.x) <= 0.9 && Math.abs(n.y) <= 0.88;
        });
        if (fits) break;
        dist *= 1.03;
      }
      camGoal.copy(centre).addScaledVector(d3, dist);
      lookGoal.copy(centre);
      camera.position.copy(saved);
      if (snap) {
        camera.position.copy(camGoal);
        lookNow.copy(lookGoal);
        tween = 1;
      } else {
        tween = 0;
      }
      live.current.dirty = true;
    };

    const clearArrows = () => {
      while (arrowGroup.children.length) {
        const a = arrowGroup.children.pop() as THREE.ArrowHelper;
        a.dispose?.();
      }
    };

    // sample the whole movement: bounding box for the camera + arrows for the travelling body parts
    const measure = (primaryM: MuscleName[], secondaryM: MuscleName[], propName?: 'wall' | 'mat') => {
      if (!char) return;
      const c = char;
      const k = curKey;
      const mode = motionMode(k);
      applyWrestlingFrame(c, k, 0, 0);
      // Which way the body "faces" on the floor. Standing: the chest direction. Lying / leaning flat:
      // the chest points up or down, so the head direction is used instead.
      // (Euler angles are not used here: they flip when the body is tilted past 90 degrees.)
      const q = c.scene.getWorldQuaternion(new THREE.Quaternion());
      const chest = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
      const head = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
      const flat = new THREE.Vector3(chest.x, 0, chest.z);
      if (flat.length() < 0.5) flat.set(head.x, 0, head.z);
      heading = Math.atan2(flat.x, flat.z);

      const N = 28;
      const nb = new THREE.Box3();
      const tracks: Record<string, THREE.Vector3[]> = {};
      ARROW_BONES.forEach((n) => (tracks[n] = []));
      const v = new THREE.Vector3();
      const bones = Object.values(c.bones);
      let backMost = Infinity;
      const fx = Math.sin(heading), fz = Math.cos(heading);
      for (let i = 0; i < N; i++) {
        applyWrestlingFrame(c, k, mode === 'pingpong' ? i / (N - 1) : i / N, 0);
        bones.forEach((b) => {
          b.getWorldPosition(v);
          nb.expandByPoint(v);
          backMost = Math.min(backMost, v.x * fx + v.z * fz);
        });
        ARROW_BONES.forEach((n) => {
          const b = c.bones['mixamorig' + n] || c.bones['mixamorig:' + n];
          if (b) tracks[n].push(b.getWorldPosition(new THREE.Vector3()));
        });
      }
      nb.expandByScalar(0.18);
      nb.expandByPoint(new THREE.Vector3(0, FLOOR_Y, 0));
      box = nb;

      // arrows: from the start position to the farthest point of the movement
      clearArrows();
      const ranked = ARROW_BONES.map((n) => {
        const pts = tracks[n];
        let far = 0, farI = 0;
        pts.forEach((p, i) => { const d = p.distanceTo(pts[0]); if (d > far) { far = d; farI = i; } });
        return { n, far, farI, pts };
      }).filter((r) => r.far > 0.22).sort((a, b) => b.far - a.far).slice(0, 2);
      ranked.forEach((r) => {
        const from = r.pts[0];
        const to = r.pts[r.farI];
        const dir = to.clone().sub(from);
        const len = dir.length();
        const arrow = new THREE.ArrowHelper(dir.normalize(), from, len, 0xef4444, Math.min(0.16, len * 0.4), 0.09);
        arrowGroup.add(arrow);
      });
      arrowGroup.visible = guidesOn;

      // wall prop sits behind the body
      wall.visible = propName === 'wall';
      if (wall.visible) {
        wall.rotation.y = heading;
        wall.position.set(fx * (backMost - 0.2) , FLOOR_Y + 1.1, fz * (backMost - 0.2));
      }

      updateMuscleHighlights(c, primaryM, secondaryM);
      fitCamera(true);
      // go back to the frame the user is looking at
      const prog = live.current.progress;
      applyWrestlingFrame(c, k, progressToU(k, prog), 0);
    };

    const engine: Engine = {
      setMotion: (k, p, s, pr) => {
        curKey = k;
        live.current.progress = 0;
        measure(p, s, pr);
      },
      setView: (v) => { viewName = v; fitCamera(false); },
      setGuides: (on) => { guidesOn = on; arrowGroup.visible = on; live.current.dirty = true; },
      restart: () => { live.current.progress = 0; live.current.dirty = true; },
    };
    engineRef.current = engine;

    createCharacterInstance(characterId, avatarConfig)
      .then((c) => {
        if (disposed) return;
        char = c;
        scene.add(c.scene);
        engine.setMotion(live.current.key, primary, secondary, prop);
        setReady(true);
        onReadyRef.current?.();
      })
      .catch((err) => {
        console.error('Wrestling viewer: character failed to load', err);
        if (!disposed) setError('Could not load the 3D model. Check your connection and try again.');
      });

    // draw only while visible
    const io = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver((e) => { visible = e[0]?.isIntersecting ?? true; if (visible) live.current.dirty = true; }, { threshold: 0.05 })
      : null;
    io?.observe(holder);

    const onResize = () => {
      const w = holder.clientWidth;
      const h = holder.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      fitCamera(true);
    };
    window.addEventListener('resize', onResize);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(holder);

    let last = performance.now();
    let raf = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      if (!visible || document.hidden) return;
      const L = live.current;
      const run = L.playing && !L.ext;
      if (char && (run || L.dirty)) {
        if (run) L.progress += (dt * L.speed) / Math.max(0.4, L.cycleSeconds);
        applyWrestlingFrame(char, curKey, progressToU(curKey, L.progress), now / 1000);
        if (barRef.current) barRef.current.style.width = `${(((L.progress % 1) + 1) % 1) * 100}%`;
      }
      let moving = false;
      if (tween < 1) {
        tween = Math.min(1, tween + dt / 0.35);
        const e = tween * tween * (3 - 2 * tween);
        camera.position.lerp(camGoal, Math.min(1, e * 0.35 + dt * 6));
        lookNow.lerp(lookGoal, Math.min(1, e * 0.35 + dt * 6));
        moving = true;
      }
      if (run || L.dirty || moving) {
        camera.lookAt(lookNow);
        renderer.render(scene, camera);
        L.dirty = false;
      }
    };
    raf = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      engineRef.current = null;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
      io?.disconnect();
      clearArrows();
      [matBase, matTop, circle, wall].forEach((m) => { m.geometry.dispose(); (m.material as THREE.Material).dispose(); });
      renderer.dispose();
      if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [characterId, avatarConfig]);

  // ------------------------------------------------------------------ exercise changes
  useEffect(() => {
    live.current.key = motionKey;
    if (ready && engineRef.current) engineRef.current.setMotion(motionKey, primary, secondary, prop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [motionKey, ready]);

  useEffect(() => { engineRef.current?.setView(view); }, [view, ready]);
  useEffect(() => { engineRef.current?.setGuides(guides); }, [guides, ready]);

  const height_ = typeof height === 'number' ? `${height}px` : height;

  return (
    <div className={`w-full rounded-3xl overflow-hidden bg-black border border-neutral-800 ${className}`}>
      <div className="relative w-full" style={{ height: height_ }}>
        <div ref={holderRef} className="absolute inset-0" />
        {!ready && !error && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/85">
            <Loader2 className="w-8 h-8 text-red-500 animate-spin mb-2" />
            <span className="text-[11px] font-bold tracking-widest uppercase text-neutral-300">Loading 3D coach…</span>
          </div>
        )}
        {error && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-neutral-950 p-6 text-center">
            <AlertTriangle className="w-8 h-8 text-red-500 mb-2" />
            <p className="text-sm text-neutral-200 font-semibold">{error}</p>
          </div>
        )}
        <div className="absolute left-0 right-0 bottom-0 h-1 bg-white/10 z-10">
          <div ref={barRef} className="h-full bg-red-600" style={{ width: '0%' }} />
        </div>
      </div>

      {showControls && (
        <div className="p-2.5 bg-neutral-950 border-t border-neutral-800 space-y-2">
          <div className="flex items-center gap-2">
            <button
              onClick={() => engineRef.current?.restart()}
              disabled={!ready}
              aria-label="Restart"
              className="p-2.5 rounded-xl bg-neutral-800 text-white hover:bg-neutral-700 disabled:opacity-40 active:scale-95 transition"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={() => { setPlaying((p) => !p); live.current.dirty = true; }}
              disabled={!ready}
              aria-label={playing ? 'Pause' : 'Play'}
              className="px-4 py-2.5 rounded-xl bg-red-600 text-white hover:bg-red-500 disabled:opacity-40 active:scale-95 transition flex items-center gap-1.5 text-xs font-black uppercase tracking-wide"
            >
              {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
              {playing ? 'Pause' : 'Play'}
            </button>
            <div className="flex items-center rounded-xl bg-neutral-900 border border-neutral-800 p-0.5 ml-auto">
              {SPEEDS.map((s) => (
                <button
                  key={s}
                  onClick={() => setSpeed(s)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-black transition ${speed === s ? 'bg-white text-black' : 'text-neutral-400 hover:text-white'}`}
                >
                  {speedLabel(s)}
                </button>
              ))}
            </div>
            <button
              onClick={() => setGuides((g) => !g)}
              aria-label="Toggle arrows"
              title="Movement arrows"
              className={`p-2.5 rounded-xl border transition ${guides ? 'bg-red-600/15 border-red-600/40 text-red-400' : 'bg-neutral-900 border-neutral-800 text-neutral-500'}`}
            >
              {guides ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            </button>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {VIEWS.map((v) => (
              <button
                key={v.id}
                onClick={() => setView(v.id)}
                className={`py-2 rounded-xl text-[11px] font-black uppercase tracking-wide transition active:scale-95 ${
                  view === v.id ? 'bg-white text-black' : 'bg-neutral-900 border border-neutral-800 text-neutral-400 hover:text-white'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Wrestling3DModel;
