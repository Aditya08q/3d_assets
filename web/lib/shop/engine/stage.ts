// Live 3D view of a product. One Stage per canvas; it draws only while the
// canvas is on screen and something moves.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { Product, Way } from '../types';
import { crease, type Part } from './forge.mjs';

const RAD = Math.PI / 180;
export type Shown = Pick<Product, 'view' | 'model' | 'silk' | 'lamp' | 'glow' | 'wall' | 'flatlay' | 'askPhoto'>;
type Lit = 'flame' | 'shade' | undefined;

/** three r128 lights in linear colour but does not convert hex colours by itself. */
const col = (c: string): THREE.Color => new THREE.Color(c).convertSRGBToLinear();
const WARM = ['#3a1c0b', '#b4642a', '#f3b36a', '#ffe9c4'].map(col);
const ramp = (t: number): THREE.Color => {
  const x = Math.min(1, Math.max(0, t)) * (WARM.length - 1);
  const i = Math.min(WARM.length - 2, Math.floor(x));
  return WARM[i].clone().lerp(WARM[i + 1], x - i);
};

/** Studio light: a warm window, a cool one and a strip behind, in a grey room. */
function room(): THREE.Scene {
  const s = new THREE.Scene();
  const box = (w: number, h: number, d: number, at: [number, number, number], c: string, k: number): THREE.Mesh => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: col(c).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...at);
    s.add(m);
    return m;
  };
  box(40, 40, 40, [0, 0, 0], '#cfc9c2', 0.42);
  box(12, 10, 0.2, [-12, 11, 6], '#fff3e2', 7).lookAt(0, 0, 0);
  box(5, 14, 0.2, [15, 4, 4], '#e4ecff', 2.6).lookAt(0, 0, 0);
  box(14, 3, 0.2, [2, 9, -14], '#ffffff', 4).lookAt(0, 0, 0);
  box(40, 0.2, 40, [0, -10, 0], '#8a7f76', 0.5);
  return s;
}
const faceted = (g: THREE.BufferGeometry): THREE.BufferGeometry => {
  const t = g.toNonIndexed();
  t.computeVertexNormals();
  return t;
};
const solid = (c: string, rough: number, metal = 0): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color: col(c), roughness: rough, metalness: metal, envMapIntensity: 0.95 });

/** Parts whose look never changes with the customer's colours. */
const FIXED: Record<string, () => THREE.MeshStandardMaterial> = {
  steel: () => solid('#d4d7da', 0.2, 1),
  steelish: () => solid('#c9ccd0', 0.3, 0.85),
  visor: () => solid('#d99a3c', 0.12, 1),
  thread: () => solid('#8a2b1e', 0.8),
  wax: () => solid('#fff1d6', 0.5),
  soil: () => solid('#3a281d', 1),
};

export class Stage {
  zoom = 1;
  /** Size of the product in mm, without rings and threads. */
  size = new THREE.Vector3();
  #canvas: HTMLCanvasElement;
  #pad: number;
  #r: THREE.WebGLRenderer;
  #scene = new THREE.Scene();
  #cam = new THREE.PerspectiveCamera(24, 1, 10, 6000);
  #key = new THREE.DirectionalLight(col('#fff0dc'), 1.9);
  #bulb = new THREE.PointLight(col('#ffb066'), 0, 0, 0);
  #floor: THREE.Mesh<THREE.PlaneGeometry, THREE.ShadowMaterial>;
  #group = new THREE.Group();
  #orbit: OrbitControls;
  #env: THREE.WebGLRenderTarget;
  #ro: ResizeObserver;
  #io: IntersectionObserver;
  #item: Shown | null = null;
  #box = new THREE.Vector3();
  #centre = new THREE.Vector3();
  #wall = false;
  #az = 0;
  #el = 0;
  #dist = 1000;
  #on = 1;
  #lit = 1;
  #spin = false;
  #t = 0;
  #seen = false;
  #dirty = false;
  #idle = 0;
  #raf = 0;

  constructor(canvas: HTMLCanvasElement, { pad = 1.3, onTouch, keep = false }: { pad?: number; onTouch?: () => void; keep?: boolean } = {}) {
    this.#canvas = canvas;
    this.#pad = pad;
    const r = (this.#r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: keep }));
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    r.outputEncoding = THREE.sRGBEncoding;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 0.72;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    const pm = new THREE.PMREMGenerator(r);
    this.#env = pm.fromScene(room(), 0.03);
    pm.dispose();
    this.#scene.environment = this.#env.texture;
    const k = this.#key;
    k.castShadow = true;
    k.shadow.mapSize.set(2048, 2048);
    k.shadow.radius = 4;
    k.shadow.normalBias = 0.6;
    k.shadow.bias = -0.0006;
    this.#floor = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.ShadowMaterial({ opacity: 0.3 }));
    this.#floor.material.color = col('#1a0f08');
    this.#floor.receiveShadow = true;
    this.#scene.add(k, k.target, this.#bulb, this.#floor, this.#group);
    const o = (this.#orbit = new OrbitControls(this.#cam, canvas));
    o.enablePan = false;
    o.enableZoom = false;
    o.enableDamping = true;
    o.dampingFactor = 0.07;
    o.rotateSpeed = 0.8;
    canvas.style.touchAction = 'pan-y';
    o.addEventListener('start', () => {
      this.#spin = false;
      onTouch?.();
      this.#wake();
    });
    o.addEventListener('change', () => (this.#dirty = true));
    this.#ro = new ResizeObserver(() => this.#fit());
    this.#ro.observe(canvas.parentElement ?? canvas);
    this.#io = new IntersectionObserver(([e]) => {
      this.#seen = e.isIntersecting;
      this.#wake();
    });
    this.#io.observe(canvas);
  }

  /** Show a product. keep leaves the camera where the customer put it. */
  show(item: Shown, way: Way, parts: Part[], keep = false): void {
    this.#item = item;
    this.#clear();
    const all = new THREE.Box3();
    const core = new THREE.Box3();
    for (const p of parts) {
      p.g.computeBoundingBox();
      const b = p.g.boundingBox;
      if (!b) continue;
      if (p.c !== 'steel' && p.c !== 'thread') core.union(b);
      all.union(b);
    }
    core.getSize(this.size);
    all.getSize(this.#box);
    const s = this.#box;
    const c = all.getCenter(new THREE.Vector3());
    const wall = (this.#wall = Boolean(item.wall || item.flatlay));
    for (const p of parts) {
      const g = p.flat ? faceted(p.g) : crease(p.g);
      const m = new THREE.Mesh(g, this.#material(p, item, way, g, all));
      m.userData = { c: p.c };
      m.castShadow = p.c !== 'glow' && p.c !== 'flame' && p.c !== 'moon';
      m.receiveShadow = p.c !== 'glow' && p.c !== 'moon';
      m.position.set(-c.x, wall ? -c.y : -all.min.y, -c.z);
      this.#group.add(m);
    }
    this.#centre.set(0, wall ? 0 : s.y / 2, 0);
    this.#floor.rotation.x = wall ? 0 : -Math.PI / 2;
    this.#floor.position.set(0, wall ? 0 : -0.05, wall ? -s.z / 2 - (item.flatlay ? 3 : 6) : 0);
    const R = s.length() / 2;
    this.#key.position.set(-R * 1.5, this.#centre.y + R * 2.4, R * 2.2);
    this.#key.target.position.copy(this.#centre);
    const q = this.#key.shadow.camera as THREE.OrthographicCamera;
    q.left = q.bottom = -R * 1.7;
    q.right = q.top = R * 1.7;
    q.near = 1;
    q.far = R * 8;
    q.updateProjectionMatrix();
    this.#bulb.position.set(0, this.#is('ruffle') ? 60 : item.glow ? 34 : 20, item.askPhoto ? 30 : 0);
    this.#bulb.distance = R * 6;
    if (!keep) {
      [this.#az, this.#el] = item.view;
      this.zoom = 1;
      this.#spin = !matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.#t = 0;
    }
    const o = this.#orbit;
    o.minPolarAngle = 0.15;
    o.maxPolarAngle = wall ? Math.PI - 0.5 : 1.62;
    o.minAzimuthAngle = wall ? -1.15 : -Infinity;
    o.maxAzimuthAngle = wall ? 1.15 : Infinity;
    this.#lit = this.#on;
    this.#apply();
    if (!keep) this.#aim();
    this.#fit();
  }

  paint(way: Way): void {
    this.#meshes().forEach((m) => {
      const c: unknown = m.userData.c;
      if (typeof c === 'number') (m.material as THREE.MeshStandardMaterial).color.copy(col(way.c[c % way.c.length]));
    });
    this.#touch();
  }
  light(on: boolean): void {
    this.#on = on ? 1 : 0;
    this.#touch();
  }
  setZoom(k: number): void {
    this.zoom = Math.min(2.4, Math.max(0.8, k));
    this.#frame();
  }
  /** Where the camera is now, as [degrees around, degrees up]. */
  angles(): [number, number] {
    const d = this.#cam.position.clone().sub(this.#orbit.target);
    return [Math.round(Math.atan2(d.x, d.z) / RAD), Math.round(Math.asin(d.y / d.length()) / RAD)];
  }
  /** A still of the current view on a backdrop, for a product photo. */
  photo(backdrop: string, w: number, h: number): Promise<Blob | null> {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const x = cv.getContext('2d');
    if (!x || !this.#item) return Promise.resolve(null);
    const mixed = (to: string, k: number): string => `#${new THREE.Color(backdrop).lerp(new THREE.Color(to), k).getHexString()}`;
    const g = x.createRadialGradient(w * 0.45, h * 0.4, 0, w * 0.5, h * 0.5, h * 0.75);
    g.addColorStop(0, mixed('#ffffff', 0.22));
    g.addColorStop(1, mixed('#0b0b0d', 0.28));
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    const ratio = this.#r.getPixelRatio();
    this.#r.setPixelRatio(1);
    this.#resize(w, h);
    this.#r.render(this.#scene, this.#cam);
    x.drawImage(this.#canvas, 0, 0);
    this.#r.setPixelRatio(ratio);
    this.#fit();
    return new Promise((ok) => cv.toBlob(ok, 'image/webp', 0.86));
  }
  dispose(): void {
    cancelAnimationFrame(this.#raf);
    this.#seen = false;
    this.#ro.disconnect();
    this.#io.disconnect();
    this.#orbit.dispose();
    this.#clear();
    this.#floor.geometry.dispose();
    this.#floor.material.dispose();
    this.#env.dispose();
    this.#r.dispose();
  }

  #is = (id: string): boolean => this.#item?.model?.kind === 'studio' && this.#item.model.id === id;
  #meshes = (): THREE.Mesh[] => this.#group.children as THREE.Mesh[];
  #clear(): void {
    for (const m of [...this.#meshes()]) {
      this.#group.remove(m);
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    }
  }

  #material(p: Part, item: Shown, way: Way, g: THREE.BufferGeometry, bb: THREE.Box3): THREE.Material {
    if (typeof p.c === 'number') {
      const silk = item.silk?.includes(p.c);
      const m = solid(way.c[p.c % way.c.length], silk ? 0.34 : 0.6, silk ? 0.45 : 0);
      m.flatShading = Boolean(p.flat);
      return m;
    }
    if (Object.hasOwn(FIXED, p.c)) return FIXED[p.c]();
    if (p.c === 'flame') {
      const m = new THREE.MeshBasicMaterial({ color: col('#ffd08a') });
      m.userData = { lit: 'flame' satisfies Lit };
      return m;
    }
    // Glowing shades: light strength is stored per vertex and multiplied into the emission.
    const P = g.attributes.position;
    const N = g.attributes.normal;
    const tone = g.attributes.tone as THREE.BufferAttribute | undefined;
    const glow = new Float32Array(P.count * 3);
    const H = bb.max.y - bb.min.y;
    const hottest = this.#is('ruffle') ? 0.75 : 0.42;
    for (let i = 0; i < P.count; i++) {
      let t: number;
      if (tone) t = tone.getX(i);
      else {
        const r = Math.hypot(P.getX(i), P.getZ(i)) || 1;
        const face = Math.abs((N.getX(i) * P.getX(i) + N.getZ(i) * P.getZ(i)) / r);
        const hot = (P.getY(i) - bb.min.y) / H - hottest;
        t = 0.4 + 0.56 * Math.exp(-hot * hot * 5) * (0.3 + 0.7 * face ** 3);
      }
      ramp(t).toArray(glow, i * 3);
    }
    g.setAttribute('glow', new THREE.BufferAttribute(glow, 3));
    const m = solid(p.c === 'moon' ? '#efe9df' : '#f4eee3', 0.62);
    m.side = THREE.DoubleSide;
    m.emissive.set('#ffffff');
    m.userData = { lit: 'shade' satisfies Lit };
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec3 glow; varying vec3 vGlow;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vGlow;')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vGlow;');
    };
    return m;
  }

  /** Room light down and lamp light up, by how lit the lamp is right now. */
  #apply(): void {
    const it = this.#item;
    if (!it) return;
    const k = it.lamp || it.glow ? this.#lit : 0;
    this.#key.intensity = 1.75 * (1 - 0.86 * k);
    for (const mesh of this.#meshes()) {
      const m = mesh.material as THREE.MeshStandardMaterial;
      const lit = m.userData.lit as Lit;
      if (lit === 'flame') mesh.visible = k > 0.3;
      else m.envMapIntensity = 0.8 * (1 - 0.8 * k);
      if (lit === 'shade') m.emissiveIntensity = 1.25 * k;
    }
    this.#bulb.intensity = k * (it.glow ? 1.5 : 0.9);
    this.#floor.material.opacity = 0.3 - 0.12 * k;
  }
  #look(a: number, e: number): void {
    const d = this.#dist;
    this.#cam.position.set(Math.sin(a) * Math.cos(e) * d, Math.sin(e) * d, Math.cos(a) * Math.cos(e) * d).add(this.#centre);
  }
  #aim(): void {
    this.#orbit.target.copy(this.#centre);
    this.#look(this.#az * RAD, this.#el * RAD);
    this.#orbit.update();
  }
  #resize(w: number, h: number): void {
    this.#r.setSize(w, h, false);
    this.#cam.aspect = w / h;
    this.#frame();
  }
  #fit(): void {
    const p = this.#canvas.parentElement;
    if (p?.clientWidth && p.clientHeight) this.#resize(p.clientWidth, p.clientHeight);
  }
  /** Step back far enough for the whole product to fit. */
  #frame(): void {
    if (!this.#item) return;
    const s = this.#box;
    const v = Math.tan((this.#cam.fov * RAD) / 2);
    const across = Math.hypot(s.x, s.z);
    const w = this.#wall ? s.x : across * 0.94;
    const h = s.y + (this.#wall ? 0 : across * Math.sin(Math.abs(this.#el) * RAD));
    this.#dist = (Math.max(h / 2 / v, w / 2 / v / this.#cam.aspect) * this.#pad) / this.zoom + (this.#wall ? s.z : Math.min(s.x, s.z) / 2);
    this.#cam.position.sub(this.#orbit.target).setLength(this.#dist).add(this.#orbit.target);
    this.#cam.near = this.#dist / 50;
    this.#cam.far = this.#dist * 12;
    this.#cam.updateProjectionMatrix();
    this.#cam.lookAt(this.#orbit.target);
    this.#touch();
  }
  #touch(): void {
    this.#dirty = true;
    this.#wake();
  }
  #wake(): void {
    if (this.#raf || !this.#seen) return;
    let last = performance.now();
    const step = (now: number): void => {
      this.#raf = 0;
      if (!this.#seen || !this.#item) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let busy = false;
      if (this.#spin) {
        this.#t += dt;
        const flip = this.#is('flip');
        const az = this.#az * RAD;
        const a = flip
          ? -Math.cos(this.#t * 0.55) * 45 * RAD
          : this.#wall || this.#item.askPhoto
            ? az + Math.sin(this.#t * 0.6) * 24 * RAD
            : az + this.#t * 0.28;
        this.#look(a, this.#el * RAD);
        busy = true;
      }
      if (this.#lit !== this.#on) {
        this.#lit += (this.#on - this.#lit) * Math.min(1, dt * 6);
        if (Math.abs(this.#on - this.#lit) < 0.004) this.#lit = this.#on;
        this.#apply();
        busy = true;
      }
      // r128's update() says whether damping still moves the camera; its typings call it void.
      const moved = Boolean(this.#orbit.update() as unknown);
      if (busy || moved || this.#dirty) {
        this.#dirty = false;
        this.#idle = 0;
        this.#r.render(this.#scene, this.#cam);
      } else this.#idle++;
      if (this.#idle < 30) this.#raf = requestAnimationFrame(step);
    };
    this.#idle = 0;
    this.#raf = requestAnimationFrame(step);
  }
}
