// The hero's WebGL scene: ~1,800 glowing drones that fly into formations, a
// hovering quadcopter that follows the pointer and pushes the swarm, and stars.
import * as THREE from 'three';
import { gsap } from 'gsap';
import { HERO } from '@/lib/content/hero';
import { byId, children, closestFrom } from './dom';
import { DPR, RM } from './env';
import { sample, SHAPES, sprite, type ShapeKey } from './shapes';
import { SND } from './sound';

export type HeroShape = ShapeKey | 'cube';

export interface Hero {
  set(k: HeroShape): void;
  frame(t: number): void;
  burst(): void;
  dusk(d: boolean): void;
  tilt(x: number, y: number): void;
}

const noop: Hero = { set() {}, frame() {}, burst() {}, dusk() {}, tilt() {} };

type V3 = [number, number, number];

function build(): Hero {
  const cv = byId<HTMLCanvasElement>('gl');
  const N = innerWidth < 700 || (navigator.hardwareConcurrency || 8) <= 4 ? 1100 : 1800;
  const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
  R.setPixelRatio(N < 1800 ? Math.min(DPR, 1.5) : DPR);
  const S = new THREE.Scene();
  const C = new THREE.PerspectiveCamera(42, 1, 0.1, 300);
  C.position.set(0, 0, 13);
  const tex = new THREE.CanvasTexture(sprite('rgba(255,255,255,1)', 64));
  const pos = new Float32Array(N * 3);
  const col = new Float32Array(N * 3);
  const tgt = new Float32Array(N * 3);
  const vel = new Float32Array(N * 3);
  const ph = new Float32Array(N);
  const pal: V3[] = [
    [0.95, 0.93, 0.89],
    [1, 0.3, 0.18],
    [1, 0.69, 0.6],
  ];
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 40;
    pos[i * 3 + 1] = -9 - Math.random() * 6;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 20;
    col.set(pal[i % 9 == 0 ? 1 : i % 13 == 0 ? 2 : 0], i * 3);
    ph[i] = Math.random() * 6.3;
  }
  const geo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(pos, 3);
  const colAttr = new THREE.BufferAttribute(col, 3);
  geo.setAttribute('position', posAttr);
  geo.setAttribute('color', colAttr);
  const mat = new THREE.PointsMaterial({ size: 0.26, map: tex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const grp = new THREE.Group();
  grp.add(new THREE.Points(geo, mat));
  S.add(grp);
  const sg = new THREE.BufferGeometry();
  const sp = new Float32Array(2400 * 3);
  for (let i = 0; i < 2400; i++) {
    sp[i * 3] = (Math.random() - 0.5) * 160;
    sp[i * 3 + 1] = Math.random() * 70 - 12;
    sp[i * 3 + 2] = -30 - Math.random() * 60;
  }
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const starMat = new THREE.PointsMaterial({ size: 0.35, map: tex, color: 0xf2ede3, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
  const stars = new THREE.Points(sg, starMat);
  S.add(stars);
  S.add(new THREE.HemisphereLight(0xfff1e6, 0x1a0d0a, 0.95));
  const kl = new THREE.DirectionalLight(0xffffff, 1.4);
  kl.position.set(3, 6, 8);
  S.add(kl);
  const rim = new THREE.DirectionalLight(0xff4d2e, 2.2);
  rim.position.set(-6, 2, -4);
  S.add(rim);

  // ---- the quadcopter ----
  const drone = new THREE.Group();
  const props: [THREE.Group, number][] = [];
  const leds: [THREE.Sprite, boolean][] = [];
  {
    const mB = new THREE.MeshStandardMaterial({ color: 0x4a4a54, metalness: 0.6, roughness: 0.3 });
    const mD = new THREE.MeshStandardMaterial({ color: 0x0f0f12, metalness: 0.4, roughness: 0.55 });
    const mA = new THREE.MeshStandardMaterial({ color: 0xff4d2e, metalness: 0.3, roughness: 0.35, emissive: 0x501006 });
    const mP = new THREE.MeshStandardMaterial({ color: 0xe6e0d6, metalness: 0.1, roughness: 0.5 });
    const mBl = new THREE.MeshBasicMaterial({ color: 0xf2ede3, transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false });
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.42, 40, 20), mB);
    sh.scale.set(1.25, 0.36, 1.05);
    drone.add(sh);
    const cn = new THREE.Mesh(new THREE.SphereGeometry(0.3, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mD);
    cn.scale.set(1.25, 0.55, 1);
    cn.position.y = 0.07;
    drone.add(cn);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.02, 8, 64), mA);
    ring.rotation.x = Math.PI / 2;
    ring.scale.set(1.25, 1.05, 1);
    drone.add(ring);
    const gb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 14), mD);
    gb.position.set(0, -0.15, -0.32);
    drone.add(gb);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 16), mA);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, -0.15, -0.42);
    drone.add(lens);
    [-1, 1].forEach((x) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.7), mD);
      leg.position.set(x * 0.24, -0.3, 0);
      drone.add(leg);
      [-1, 1].forEach((z) => {
        const st = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.03), mD);
        st.position.set(x * 0.22, -0.2, z * 0.18);
        drone.add(st);
      });
    });
    (
      [
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ] as const
    ).forEach(([sx, sz]) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.06, 0.09), mB);
      arm.position.set(sx * 0.36, 0, sz * 0.36);
      arm.rotation.y = Math.atan2(-sz, sx);
      drone.add(arm);
      const M: V3 = [sx * 0.72, 0, sz * 0.72];
      const mo = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.16, 20), mD);
      mo.position.set(M[0], 0.04, M[2]);
      drone.add(mo);
      const cp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 16), mA);
      cp.position.set(M[0], 0.14, M[2]);
      drone.add(cp);
      const pr = new THREE.Group();
      pr.position.set(M[0], 0.16, M[2]);
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.012, 0.075), mP);
      bl.rotation.x = 0.18;
      pr.add(bl);
      const bl2 = bl.clone();
      bl2.rotation.set(-0.18, Math.PI / 2, 0);
      bl2.visible = false;
      pr.add(bl2);
      const dsc = new THREE.Mesh(new THREE.CircleGeometry(0.35, 40), mBl);
      dsc.rotation.x = -Math.PI / 2;
      pr.add(dsc);
      drone.add(pr);
      props.push([pr, sx * sz]);
      const front = sz < 0;
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), new THREE.MeshBasicMaterial({ color: front ? 0xffffff : 0xff3b1f }));
      led.position.set(M[0], -0.06, M[2]);
      drone.add(led);
      const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: front ? 0xfff1e6 : 0xff4d2e, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      g.scale.set(0.55, 0.55, 0.55);
      g.position.copy(led.position);
      drone.add(g);
      leds.push([g, front]);
    });
    const under = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0xff4d2e, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
    under.scale.set(2.6, 2.6, 2.6);
    under.position.y = -0.35;
    drone.add(under);
    drone.scale.setScalar(innerWidth < 700 ? 0.9 : 1.05);
    drone.position.set(-4, 1, 2.5);
    drone.rotation.set(0.32, 0.5, 0);
    S.add(drone);
  }

  const dv = new THREE.Vector3();
  const dt = new THREE.Vector3();
  const pl2 = new THREE.Plane(new THREE.Vector3(0, 0, 1), -2.5);
  const dl = new THREE.Vector3();
  const cache: Partial<Record<HeroShape, V3[]>> = {};
  const shape3 = (k: HeroShape): V3[] => {
    const hit = cache[k];
    if (hit) return hit;
    const out: V3[] = [];
    if (k === 'cube') {
      const E: [V3, V3][] = [
        [[-1, -1, -1], [1, -1, -1]],
        [[-1, 1, -1], [1, 1, -1]],
        [[-1, -1, 1], [1, -1, 1]],
        [[-1, 1, 1], [1, 1, 1]],
        [[-1, -1, -1], [-1, 1, -1]],
        [[1, -1, -1], [1, 1, -1]],
        [[-1, -1, 1], [-1, 1, 1]],
        [[1, -1, 1], [1, 1, 1]],
        [[-1, -1, -1], [-1, -1, 1]],
        [[1, -1, -1], [1, -1, 1]],
        [[-1, 1, -1], [-1, 1, 1]],
        [[1, 1, -1], [1, 1, 1]],
      ];
      const Z = 2.5;
      for (let i = 0; i < N; i++) {
        if (i % 5 < 2) {
          const ax = i % 3;
          const sg2 = Math.random() < 0.5 ? -1 : 1;
          const u = Math.random() * 2 - 1;
          const v = -1 + Math.round(Math.random() * 8) / 4;
          const p: V3 = [0, 0, 0];
          p[ax] = sg2;
          p[(ax + 1) % 3] = u;
          p[(ax + 2) % 3] = v;
          out.push([p[0] * Z, p[1] * Z, p[2] * Z]);
        } else {
          const [a, b] = E[i % 12];
          const t = Math.random();
          const q = (j: number): number => (a[j] + (b[j] - a[j]) * t) * Z + (Math.random() - 0.5) * 0.06;
          const x = q(0);
          const y = q(1);
          out.push([x, y, q(2)]);
        }
      }
    } else sample(SHAPES[k], N, 2).forEach(([a, b]) => out.push([(a - 200) / 44, -(b - 130) / 44, (Math.random() - 0.5) * 0.8]));
    return (cache[k] = out);
  };

  let cur: HeroShape | '' = '';
  let mx = 0;
  let my = 0;
  let vis = true;
  let w = 0;
  let inH = false;
  let lhx = 0;
  let lhy = 0;
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const base = col.slice();
  const ACC: V3 = [1, 0.36, 0.2];
  const top = byId('top');
  const story = byId('story');
  top.addEventListener('pointermove', (e) => {
    const r = cv.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    inH = true;
  });
  top.addEventListener('pointerleave', () => (inH = false));
  addEventListener(
    'pointermove',
    (e) => {
      mx = (e.clientX / innerWidth) * 2 - 1;
      my = (e.clientY / innerHeight) * 2 - 1;
    },
    { passive: true },
  );
  {
    const vv: Record<string, boolean> = {};
    const hio = new IntersectionObserver((es) => {
      es.forEach((e) => (vv[e.target.id] = e.isIntersecting));
      vis = Object.values(vv).some(Boolean);
    });
    hio.observe(top);
    hio.observe(story);
  }
  story.addEventListener('pointermove', (e) => {
    ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    inH = true;
  });
  story.addEventListener('pointerleave', () => (inH = false));
  new ResizeObserver(() => {
    w = cv.clientWidth;
    const h = cv.clientHeight;
    R.setSize(w, h, false);
    C.aspect = w / h;
    const m = w < 700;
    C.position.z = m ? 29 : w < 1100 ? 16 : 13;
    grp.position.x = m ? 0 : w > 1100 ? 3.3 : 2.2;
    grp.position.y = m ? 4.2 : 1.7;
    C.updateProjectionMatrix();
    if (RM) R.render(S, C);
  }).observe(cv);

  return {
    set(k) {
      cur = k;
      const s = shape3(k);
      for (let i = 0; i < N; i++) {
        const j = i * 3;
        tgt[j] = s[i][0];
        tgt[j + 1] = s[i][1];
        tgt[j + 2] = s[i][2];
        if (RM) {
          pos[j] = tgt[j];
          pos[j + 1] = tgt[j + 1];
          pos[j + 2] = tgt[j + 2];
        } else {
          vel[j] += (Math.random() - 0.5) * 0.5;
          vel[j + 1] += (Math.random() - 0.5) * 0.5 + 0.08;
          vel[j + 2] += (Math.random() - 0.5) * 0.5;
        }
      }
      posAttr.needsUpdate = true;
      if (RM) R.render(S, C);
    },
    burst() {
      for (let i = 0; i < N; i++) {
        const j = i * 3;
        const dx = pos[j] - lhx;
        const dy = pos[j + 1] - lhy;
        const d = Math.sqrt(dx * dx + dy * dy) + 0.05;
        const f = Math.min(2.2, 3.2 / d);
        vel[j] += (dx / d) * f * 0.9;
        vel[j + 1] += (dy / d) * f * 0.9;
        vel[j + 2] += (Math.random() - 0.2) * f;
      }
    },
    dusk(d) {
      starMat.opacity = d ? 0.15 : 0.55;
    },
    tilt(x, y) {
      ndc.set(x * 0.9, y * 0.7 + 0.15);
      inH = true;
      mx = x * 0.8;
      my = -y * 0.6;
    },
    frame(t) {
      if (!vis || !w || RM) return;
      const m = w < 700;
      if (inH) {
        ray.setFromCamera(ndc, C);
        ray.ray.intersectPlane(pl2, dt);
      } else dt.set(m ? Math.sin(t / 2600) * 2.4 : Math.sin(t / 3100) * 5.2 + 1.2, (m ? 3.4 : 1.3) + Math.cos(t / 1900) * 1.3 + C.position.y, 2.5);
      dv.x = (dv.x + (dt.x - drone.position.x) * 0.014) * 0.9;
      dv.y = (dv.y + (dt.y - drone.position.y) * 0.014) * 0.9;
      drone.position.x += dv.x;
      drone.position.y += dv.y + Math.sin(t / 320) * 0.004;
      drone.rotation.z += (-dv.x * 3.4 - drone.rotation.z) * 0.12;
      drone.rotation.x += (0.32 - dv.y * 2.2 - drone.rotation.x) * 0.12;
      drone.rotation.y += (0.5 + dv.x * 2.5 - drone.rotation.y) * 0.05;
      const spd = 1 + Math.min(1.5, Math.hypot(dv.x, dv.y) * 12);
      props.forEach(([pr, d]) => (pr.rotation.y += d * 0.85 * spd));
      leds.forEach(([g, f], i) => {
        g.material.opacity = f ? 0.75 + 0.25 * Math.sin(t / 90 + i) : t % 1100 < 90 ? 1 : 0.18;
      });
      dl.copy(drone.position);
      grp.worldToLocal(dl);
      const hx = dl.x;
      const hy = dl.y;
      const mvx = dv.x * 1.2;
      const mvy = dv.y * 1.2;
      lhx = hx;
      lhy = hy;
      const RR = 2.2 * 2.2;
      for (let i = 0; i < N; i++) {
        const j = i * 3;
        const dx = pos[j] - hx;
        const dy = pos[j + 1] - hy;
        const d2 = dx * dx + dy * dy;
        if (d2 < RR) {
          const f = 1 - d2 / RR;
          const d = Math.sqrt(d2) + 0.02;
          vel[j] += (dx / d) * f * 0.07 + mvx * f * 0.35;
          vel[j + 1] += (dy / d) * f * 0.07 + mvy * f * 0.35;
          vel[j + 2] += f * 0.06;
        }
        const g = d2 < RR * 2.4 ? 1 - d2 / (RR * 2.4) : 0;
        col[j] = base[j] + (ACC[0] - base[j]) * g;
        col[j + 1] = base[j + 1] + (ACC[1] - base[j + 1]) * g;
        col[j + 2] = base[j + 2] + (ACC[2] - base[j + 2]) * g;
        for (let k = 0; k < 3; k++) {
          vel[j + k] = (vel[j + k] + (tgt[j + k] - pos[j + k]) * 0.03) * 0.86;
          pos[j + k] += vel[j + k];
        }
        pos[j + 1] += Math.sin(t / 800 + ph[i]) * 0.002;
      }
      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;
      const spin = cur === 'cube' ? t / 2600 : Math.sin(t / 2400) * 0.28;
      grp.rotation.y += (spin + mx * 0.35 - grp.rotation.y) * 0.06;
      grp.rotation.x += ((cur === 'cube' ? 0.45 : 0) + my * 0.15 - grp.rotation.x) * 0.06;
      stars.rotation.z = t / 400000;
      R.render(S, C);
    },
  };
}

/** The hero scene plus the formation carousel (HUD title, dots, auto-advance). */
export class HeroCarousel {
  readonly scene: Hero;
  private hi = 0;
  private timer: ReturnType<typeof setInterval> | undefined;

  constructor() {
    let scene = noop;
    try {
      scene = build();
    } catch (e) {
      console.warn(e);
    }
    this.scene = scene;
    byId('top').addEventListener('click', (e) => {
      if (closestFrom(e, 'a,button')) return;
      this.scene.burst();
      SND.whoosh(0.7, 0.25);
      setTimeout(() => {
        this.show((this.hi + 1) % HERO.length);
        this.auto();
      }, 650);
    });
  }

  show(i: number): void {
    this.hi = i;
    const [k, n, s] = HERO[i];
    this.scene.set(k);
    byId('hudt').textContent = n;
    byId('hudd').textContent = s;
    children(byId('hdots')).forEach((d, j) => d.classList.toggle('on', j === i));
    if (!RM) gsap.fromTo('#hudt,#hudd', { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.06, ease: 'power3.out' });
  }

  auto(): void {
    clearInterval(this.timer);
    if (!RM) this.timer = setInterval(() => this.show((this.hi + 1) % HERO.length), 4600);
  }

  stop(): void {
    clearInterval(this.timer);
  }
}
