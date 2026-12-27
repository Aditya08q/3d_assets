// The WebGL print preview (layer-by-layer reveal with a nozzle), the sample parts,
// and STL/OBJ parsing. Files are read in the browser and never sent anywhere.
import * as THREE from 'three';
import { MODELS, type SampleModel } from '@/lib/content/printing';
import { byId, closestFrom } from './dom';
import { DPR, RM } from './env';

export type Model = { name: string; vol: number; bb: number[] };
export type Look = { colour: string; rough: number; opacity: number };

export interface Viewer {
  load(P: ArrayLike<number>, name: string, NR?: ArrayLike<number>): void;
  look(l: Look): void;
  replay(): void;
  frame(t: number): void;
}

/** Volume (signed tetrahedra) and bounding-box size of a triangle soup. */
export function volBB(P: ArrayLike<number>): { vol: number; bb: number[] } {
  let vol = 0;
  const mn = [1e9, 1e9, 1e9];
  const mx = [-1e9, -1e9, -1e9];
  for (let i = 0; i + 8 < P.length; i += 9) {
    const a = [P[i], P[i + 1], P[i + 2]];
    const b = [P[i + 3], P[i + 4], P[i + 5]];
    const c = [P[i + 6], P[i + 7], P[i + 8]];
    vol += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
    for (const p of [a, b, c])
      p.forEach((v, k) => {
        mn[k] = Math.min(mn[k], v);
        mx[k] = Math.max(mx[k], v);
      });
  }
  return { vol: Math.abs(vol), bb: mx.map((v, i) => v - mn[i]) };
}

/** Triangle vertices from a binary/ASCII STL or an OBJ file. */
export function parse(name: string, buf: ArrayBuffer): number[] {
  const P: number[] = [];
  if (/\.stl$/i.test(name)) {
    const dv = new DataView(buf);
    const n = buf.byteLength >= 84 ? dv.getUint32(80, true) : 0;
    if (buf.byteLength === 84 + n * 50) {
      for (let i = 0; i < n; i++) {
        const o = 84 + i * 50 + 12;
        for (let k = 0; k < 9; k++) P.push(dv.getFloat32(o + k * 4, true));
      }
    } else {
      for (const m of new TextDecoder().decode(buf).matchAll(/vertex\s+(\S+)\s+(\S+)\s+(\S+)/g)) P.push(+m[1], +m[2], +m[3]);
      P.length -= P.length % 9;
    }
  } else {
    const V: number[][] = [];
    for (const l of new TextDecoder().decode(buf).split('\n')) {
      const p = l.trim().split(/\s+/);
      if (p[0] === 'v') V.push([+p[1], +p[2], +p[3]]);
      else if (p[0] === 'f') {
        const ix = p.slice(1).map((s) => {
          const i = parseInt(s);
          return i < 0 ? V.length + i : i - 1;
        });
        for (let i = 1; i + 1 < ix.length; i++) if (V[ix[0]] && V[ix[i]] && V[ix[i + 1]]) P.push(...V[ix[0]], ...V[ix[i]], ...V[ix[i + 1]]);
      }
    }
  }
  return P;
}

export function sampleGeometry(k: SampleModel): THREE.BufferGeometry | null {
  if (!MODELS.some(([m]) => m === k)) return null;
  let g: THREE.BufferGeometry;
  if (k === 'knot') g = new THREE.TorusKnotGeometry(28, 9.8, 220, 36);
  else if (k === 'vase') {
    const o: THREE.Vector2[] = [];
    for (let i = 0; i <= 40; i++) {
      const y = i * 3;
      const r = 22 + 12 * Math.sin((i / 40) * Math.PI * 1.25) + 3 * Math.sin(i / 2.2);
      o.push(new THREE.Vector2(Math.max(4, r), y));
    }
    const pts = [
      new THREE.Vector2(0, 0),
      ...o,
      ...o
        .slice(1)
        .reverse()
        .map((v) => new THREE.Vector2(Math.max(2, v.x - 2.4), v.y))
        .filter((v) => v.y >= 3),
      new THREE.Vector2(0, 3),
    ];
    g = new THREE.LatheGeometry(pts.reverse(), 96);
  } else if (k === 'gear') {
    const sh = new THREE.Shape();
    const T = 18;
    for (let i = 0; i < T * 4; i++) {
      const a = (i / (T * 4)) * Math.PI * 2;
      const r = i % 4 < 2 ? 32 : 27;
      if (i) sh.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      else sh.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    const hole = new THREE.Path();
    hole.absarc(0, 0, 7, 0, Math.PI * 2, true);
    sh.holes.push(hole);
    [0, 1, 2, 3, 4, 5].forEach((j) => {
      const a = (j / 6) * Math.PI * 2;
      const c = new THREE.Path();
      c.absarc(Math.cos(a) * 17, Math.sin(a) * 17, 4, 0, Math.PI * 2, true);
      sh.holes.push(c);
    });
    g = new THREE.ExtrudeGeometry(sh, { depth: 12, bevelEnabled: true, bevelThickness: 1, bevelSize: 0.8, bevelSegments: 2, curveSegments: 24 });
    g.rotateX(-0.95);
  } else {
    const sh = new THREE.Shape();
    (
      [
        [0, 0],
        [80, 0],
        [80, 6],
        [52, 6],
        [74, 96],
        [67, 98],
        [43, 6],
        [8, 6],
        [8, 20],
        [0, 20],
      ] as const
    ).forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
    g = new THREE.ExtrudeGeometry(sh, { depth: 64, bevelEnabled: true, bevelThickness: 1.2, bevelSize: 1, bevelSegments: 2 });
  }
  if (g.index) g = g.toNonIndexed();
  g.computeVertexNormals();
  return g;
}

export function buildViewer(onModel: (m: Model) => void): Viewer {
  const cv = byId<HTMLCanvasElement>('v3');
  const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  R.setPixelRatio(DPR);
  R.localClippingEnabled = true;
  const S = new THREE.Scene();
  const C = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  C.position.set(0, 1.5, 6.6);
  C.lookAt(0, -0.1, 0);
  S.add(new THREE.HemisphereLight(0xfff1e6, 0x201410, 0.8));
  const dl = new THREE.DirectionalLight(0xffffff, 1.1);
  dl.position.set(3, 5, 4);
  S.add(dl);
  const rl = new THREE.DirectionalLight(0xff4d2e, 1.3);
  rl.position.set(-4, 1, -3);
  S.add(rl);
  const grid = new THREE.GridHelper(8, 32, 0x3a3a42, 0x1f1f25);
  grid.position.y = -1.26;
  S.add(grid);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.06, 64), new THREE.MeshStandardMaterial({ color: 0x17171b, roughness: 0.7 }));
  plate.position.y = -1.23;
  S.add(plate);
  const clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  const clipA = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const clipB = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  const mat = new THREE.MeshStandardMaterial({ color: 0xe9e2d4, roughness: 0.5, metalness: 0.05, clippingPlanes: [clip], side: THREE.DoubleSide });
  const hot = new THREE.MeshBasicMaterial({ color: 0xff5a36, clippingPlanes: [clipA, clipB], side: THREE.DoubleSide });
  const grp = new THREE.Group();
  S.add(grp);
  let mesh: THREE.Mesh | null = null;
  let hmesh: THREE.Mesh | null = null;
  let ymin = -1.2;
  let ymax = 1.2;
  let prog = 0;
  let vis = true;
  let w = 0;
  let ry = 0.5;
  let drag: [number, number] | null = null;
  const nozzle = new THREE.Group();
  const nz = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.24, 24), new THREE.MeshStandardMaterial({ color: 0x9a9aa2, metalness: 0.8, roughness: 0.3 }));
  nz.rotation.x = Math.PI;
  nozzle.add(nz);
  const hb = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.3), new THREE.MeshStandardMaterial({ color: 0x2a2a30, roughness: 0.5 }));
  hb.position.y = 0.24;
  nozzle.add(hb);
  S.add(nozzle);

  const draw = (t: number): void => {
    grp.rotation.y = ry;
    const y = ymin + (ymax - ymin) * prog;
    clip.constant = y;
    clipA.constant = -(y - 0.04);
    clipB.constant = y;
    if (hmesh) hmesh.visible = prog < 1;
    nozzle.visible = prog < 1;
    nozzle.position.set(Math.sin(t / 120) * 0.9, y + 0.14, Math.cos(t / 170) * 0.5);
    byId('vpct').textContent = Math.round(prog * 100) + '%';
    R.render(S, C);
  };

  const v3: Viewer = {
    load(P, name, NR) {
      if (mesh && hmesh) {
        grp.remove(mesh, hmesh);
        mesh.geometry.dispose();
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      if (NR) g.setAttribute('normal', new THREE.Float32BufferAttribute(NR, 3));
      onModel({ name, ...volBB(P) });
      const box = (): THREE.Box3 => {
        g.computeBoundingBox();
        if (!g.boundingBox) throw new Error('no bounds');
        return g.boundingBox;
      };
      const sz = new THREE.Vector3();
      const c = new THREE.Vector3();
      box().getSize(sz);
      g.boundingBox?.getCenter(c);
      g.translate(-c.x, -c.y, -c.z);
      if (sz.z > sz.y * 1.4) g.rotateX(-Math.PI / 2);
      box().getSize(sz);
      const sc = 2.5 / Math.max(sz.x, sz.y, sz.z);
      g.scale(sc, sc, sc);
      g.translate(0, -1.2 - box().min.y, 0);
      const bb = box();
      if (!NR) g.computeVertexNormals();
      ymin = bb.min.y;
      ymax = bb.max.y;
      mesh = new THREE.Mesh(g, mat);
      hmesh = new THREE.Mesh(g, hot);
      grp.add(mesh, hmesh);
      prog = RM ? 1 : 0;
      if (RM) draw(0);
    },
    look({ colour, rough, opacity }) {
      mat.color.set(colour);
      mat.roughness = rough;
      mat.transparent = opacity < 1;
      mat.opacity = opacity;
      mat.needsUpdate = true;
      if (RM) draw(0);
    },
    replay() {
      prog = 0;
    },
    frame(t) {
      if (!vis || !w || !mesh || RM) return;
      if (!drag) ry += 0.004;
      if (prog < 1) prog = Math.min(1, prog + 0.0032);
      draw(t);
    },
  };

  new IntersectionObserver(([e]) => (vis = e.isIntersecting)).observe(cv);
  new ResizeObserver(() => {
    w = cv.clientWidth;
    const h = cv.clientHeight;
    R.setSize(w, h, false);
    C.aspect = w / h;
    C.position.z = w < 500 ? 8.2 : 6.6;
    C.updateProjectionMatrix();
    if (RM) draw(0);
  }).observe(cv);
  byId('viewer').addEventListener('pointerdown', (e) => {
    if (closestFrom(e, 'button')) return;
    drag = [e.clientX, ry];
  });
  addEventListener('pointermove', (e) => {
    if (drag) {
      ry = drag[1] + (e.clientX - drag[0]) * 0.01;
      if (RM) draw(0);
    }
  });
  addEventListener('pointerup', () => (drag = null));
  addEventListener('pointercancel', () => (drag = null));
  cv.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    ry += e.key === 'ArrowLeft' ? -0.2 : 0.2;
    if (RM) draw(0);
  });
  const kg = new THREE.TorusKnotGeometry(0.8, 0.28, 220, 36).toNonIndexed();
  v3.load(
    Array.from(kg.attributes.position.array, (v) => v * 35),
    'Sample part: knot bracket',
    kg.attributes.normal.array,
  );
  return v3;
}
