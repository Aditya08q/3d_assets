/* Parametric product models. Every shape is built from code, in millimetres, Y up,
   so a product can be rebuilt the moment a customer changes its text or size. */
import * as THREE from 'three';
import CL from 'clipper-lib';
import G from './glyphs.json';

const { sin, cos, PI, abs, min, max, pow, sqrt, hypot } = Math,
  TAU = PI * 2;
const clamp = (v, a, b) => min(b, max(a, v)),
  mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

/* ---------- 2D outlines (Clipper works in integers: 1000 per mm) ---------- */
const K = 1000;
const P = (pts) => {
  const a = pts.map((p) => ({ X: Math.round(p[0] * K), Y: Math.round(p[1] * K) }));
  return CL.Clipper.Orientation(a) ? a : a.reverse();
};
const bool = (type, a, b, fill = 1) => {
  const c = new CL.Clipper(),
    out = [];
  c.AddPaths(a, 0, true);
  if (b && b.length) c.AddPaths(b, 1, true);
  c.Execute(type, out, fill, fill);
  return CL.Clipper.CleanPolygons(out, 30).filter((p) => p.length > 2);
};
const union = (...a) => bool(1, a.flat());
const cut = (a, b) => bool(2, a, b);
const both = (a, b) => bool(0, a, b);
const grow = (a, d, join = 1) => {
  const o = new CL.ClipperOffset(2, 30),
    out = [];
  o.AddPaths(a, join, 4);
  o.Execute(out, d * K);
  return CL.Clipper.CleanPolygons(out, 30).filter((p) => p.length > 2);
};
const stroke = (pts, w, end = 1) => {
  const o = new CL.ClipperOffset(2, 30),
    out = [];
  o.AddPath(
    pts.map((p) => ({ X: Math.round(p[0] * K), Y: Math.round(p[1] * K) })),
    1,
    end,
  );
  o.Execute(out, (w / 2) * K);
  return CL.Clipper.CleanPolygons(out, 30);
};
const move = (a, x, y, s = 1, r = 0) => {
  const c = cos(r) * s,
    d = sin(r) * s;
  return a.map((p) => p.map((q) => ({ X: Math.round(q.X * c - q.Y * d + x * K), Y: Math.round(q.X * d + q.Y * c + y * K) })));
};
const circle = (r, x = 0, y = 0, n = 72) => [P(Array.from({ length: n }, (_, i) => [x + r * cos((i / n) * TAU), y + r * sin((i / n) * TAU)]))];
const rect = (w, h, r = 0, x = 0, y = 0) => {
  if (!r)
    return [
      P([
        [x - w / 2, y - h / 2],
        [x + w / 2, y - h / 2],
        [x + w / 2, y + h / 2],
        [x - w / 2, y + h / 2],
      ]),
    ];
  const p = [];
  r = min(r, w / 2, h / 2) - 0.001;
  [
    [1, 1, 0],
    [-1, 1, 1],
    [-1, -1, 2],
    [1, -1, 3],
  ].forEach(([a, b, q]) => {
    for (let i = 0; i <= 10; i++) {
      const t = ((q + i / 10) * PI) / 2;
      p.push([x + a * (w / 2 - r) + r * cos(t), y + b * (h / 2 - r) + r * sin(t)]);
    }
  });
  return [P(p)];
};
const bounds = (a) => {
  let x0 = 1e12,
    x1 = -1e12,
    y0 = 1e12,
    y1 = -1e12;
  a.forEach((p) =>
    p.forEach((q) => {
      x0 = min(x0, q.X);
      x1 = max(x1, q.X);
      y0 = min(y0, q.Y);
      y1 = max(y1, q.Y);
    }),
  );
  return { x0: x0 / K, x1: x1 / K, y0: y0 / K, y1: y1 / K, w: (x1 - x0) / K, h: (y1 - y0) / K, cx: (x0 + x1) / 2 / K, cy: (y0 + y1) / 2 / K };
};
const raw = (polys) =>
  polys.map((f) => {
    const o = [];
    for (let i = 0; i < f.length; i += 2) o.push({ X: f[i] * K, Y: f[i + 1] * K });
    return o;
  });
/* Text as merged outlines, capital height = size, centred on x, baseline at 0. */
const text = (str, font, size, gap = 0) => {
  const f = G[font],
    k = size / f.cap;
  let x = 0,
    all = [];
  for (const ch of str) {
    const g = f.g[ch] || f.g[' '];
    all.push(...move(raw(g[1]), x, 0, k));
    x += g[0] * k + gap;
  }
  if (!all.length) return [];
  all = bool(1, all);
  const b = bounds(all);
  return move(all, -b.cx, 0);
};
const word = (key, h) => {
  const a = bool(1, raw(G.words[key])),
    b = bounds(a),
    k = h / b.h;
  return move(a, -b.cx * k, -b.cy * k, k);
};
const fit = (a, w, h) => {
  if (!a.length) return a;
  const b = bounds(a),
    k = min(1, w / b.w, h ? h / b.h : 1);
  return move(a, -b.cx * k, -b.cy * k, k);
};
const petal = (r0, r1, w, n = 14, tip = 1) => {
  const L = [],
    R = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      s = (w / 2) * pow(sin(PI * pow(t, 0.8)), tip);
    L.push([-s, mix(r0, r1, t)]);
    R.unshift([s, mix(r0, r1, t)]);
  }
  return [P([...L, ...R.slice(1, -1)])];
};
const ring = (n, shape, off = 0) => {
  const o = [];
  for (let i = 0; i < n; i++) o.push(...move(shape, 0, 0, 1, ((i + off) / n) * TAU));
  return o;
};
const heart = (s) => [
  P(
    Array.from({ length: 60 }, (_, i) => {
      const t = (i / 60) * TAU;
      return [s * pow(sin(t), 3), s * (0.8125 * cos(t) - 0.3125 * cos(2 * t) - 0.125 * cos(3 * t) - 0.0625 * cos(4 * t))];
    }),
  ),
];

/* ---------- solids ---------- */
const geo = (pos, idx) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
};
/* Extrude outlines into a plate. face:'z' stands up facing the viewer, 'y' lies flat. */
const solid = (paths, d, bevel) => {
  const tree = new CL.PolyTree(),
    c = new CL.Clipper();
  c.AddPaths(paths, 0, true);
  c.Execute(1, tree, 1, 1);
  const v = (q) => new THREE.Vector2(q.X / K, q.Y / K),
    shapes = [];
  (function walk(n) {
    n.Childs().forEach((o) => {
      const s = new THREE.Shape(o.Contour().map(v));
      o.Childs().forEach((h) => {
        s.holes.push(new THREE.Path(h.Contour().map(v)));
        walk(h);
      });
      shapes.push(s);
    });
  })(tree);
  return shapes.length
    ? new THREE.ExtrudeGeometry(shapes, {
        depth: d - 2 * bevel,
        bevelEnabled: bevel > 0,
        bevelSize: bevel,
        bevelThickness: bevel,
        bevelOffset: -bevel,
        bevelSegments: bevel < 1 ? 1 : 2,
        curveSegments: 1,
        steps: 1,
      })
    : null;
};
/* area of the front face that ended up folded over itself, in mm² */
const folded = (g, z) => {
  const a = g.attributes.position.array;
  let n = 0;
  for (let i = 0; i < a.length; i += 9)
    if (abs(a[i + 2] - z) + abs(a[i + 5] - z) + abs(a[i + 8] - z) < 0.01) {
      const k = (a[i + 3] - a[i]) * (a[i + 7] - a[i + 1]) - (a[i + 6] - a[i]) * (a[i + 4] - a[i + 1]);
      if (k < 0) n -= k / 2;
    }
  return n;
};
const plate = (paths, d, { bevel = 0, face = 'z', at = [0, 0, 0] } = {}) => {
  paths = grow(grow(paths, 0.07, 2), -0.04, 2); /* fuse outlines that only touch at a point */
  let g = solid(paths, d, bevel);
  if (!g) return geo([], []);
  if (bevel && folded(g, d - bevel) > 0.02) {
    /* corners tighter than the bevel fold over: build the edge from fine steps instead, each one a clean outline */
    const n = 4,
      b = bevel,
      out = [];
    bevel = 0;
    const lay = (q, z0, z1) => {
      const x = q.length && solid(q, z1 - z0, 0);
      if (x) {
        x.translate(0, 0, z0);
        for (const v of x.attributes.position.array) out.push(v);
      }
    };
    lay(paths, 0, d - b);
    for (let i = 1; i <= n; i++) {
      const t = i / n,
        z0 = d - b * (1 - (i - 1) / n);
      lay(grow(paths, -b * (1 - sqrt(1 - t * t * 0.9))), z0 - 0.01, d - b * (1 - t));
    }
    g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
    g.computeVertexNormals();
  }
  if (bevel) g.translate(0, 0, bevel);
  if (face === 'y') g.rotateX(-PI / 2);
  if (face === 'x') g.rotateY(PI / 2);
  g.translate(...at);
  return g;
};
/* Thin-walled vessel. R(theta, t) gives the outer radius, Y(t) the height. */
const shell = ({ H, R, wall = 2, floor = 0, nu = 180, nv = 90, Y = (t) => t * H, closeTop = false }) => {
  const pos = [],
    idx = [],
    W = nu;
  const put = (r, th, y) => {
    pos.push(r * cos(th), y, -r * sin(th));
    return pos.length / 3 - 1;
  };
  const o = [],
    n = [];
  const last = closeTop ? nv - 1 : nv;
  for (let j = 0; j <= last; j++) {
    o[j] = [];
    for (let i = 0; i < W; i++) {
      const th = (i / W) * TAU,
        t = j / nv;
      o[j][i] = put(R(th, t), th, Y(t));
    }
  }
  const yo = (y) => {
    if (floor) return max(floor, y);
    return y;
  };
  for (let j = 0; j <= last; j++) {
    n[j] = [];
    for (let i = 0; i < W; i++) {
      const th = (i / W) * TAU,
        t = j / nv;
      n[j][i] = put(max(0.3, R(th, t) - wall), th, yo(Y(t)) - (closeTop ? wall * t : 0) + (floor && Y(t) < floor ? t * 0.01 : 0));
    }
  }
  const q = (a, b, c, d) => idx.push(a, b, c, a, c, d);
  for (let i = 0; i < W; i++) {
    const k = (i + 1) % W;
    for (let j = 0; j < last; j++) {
      q(o[j][i], o[j][k], o[j + 1][k], o[j + 1][i]);
      q(n[j][k], n[j][i], n[j + 1][i], n[j + 1][k]);
    }
    if (!closeTop) q(o[last][i], o[last][k], n[last][k], n[last][i]);
    if (!floor) q(o[0][k], o[0][i], n[0][i], n[0][k]);
  }
  if (closeTop) {
    const a = put(0, 0, Y(1)),
      b = put(0, 0, Y(1) - wall);
    for (let i = 0; i < W; i++) {
      const k = (i + 1) % W;
      idx.push(o[last][i], o[last][k], a, n[last][k], n[last][i], b);
    }
  }
  if (floor) {
    const a = put(0, 0, 0),
      b = put(0, 0, floor);
    for (let i = 0; i < W; i++) {
      const k = (i + 1) % W;
      idx.push(o[0][k], o[0][i], a, n[0][i], n[0][k], b);
    }
  }
  return geo(pos, idx);
};
/* Solid of revolution: profile starts and ends on the axis, listed bottom to top. */
const spin = (prof, seg = 120, mod = null) => {
  const pos = [],
    idx = [],
    rows = prof.map(([r, y]) => {
      if (r < 1e-6) {
        pos.push(0, y, 0);
        return [pos.length / 3 - 1];
      }
      const a = [];
      for (let i = 0; i < seg; i++) {
        const th = (i / seg) * TAU,
          q = mod ? mod(r, th, y) : r;
        pos.push(q * cos(th), y, -q * sin(th));
        a.push(pos.length / 3 - 1);
      }
      return a;
    });
  for (let j = 0; j < rows.length - 1; j++) {
    const a = rows[j],
      b = rows[j + 1];
    for (let i = 0; i < seg; i++) {
      const k = (i + 1) % seg;
      if (a.length < 2 && b.length < 2) continue;
      if (a.length < 2) idx.push(a[0], b[k], b[i]);
      else if (b.length < 2) idx.push(a[i], a[k], b[0]);
      else idx.push(a[i], a[k], b[k], a[i], b[k], b[i]);
    }
  }
  return geo(pos, idx);
};
const curve = (pts, n = 12) => {
  const c = new THREE.CatmullRomCurve3(
    pts.map((p) => new THREE.Vector3(p[0], p[1], 0)),
    false,
    'centripetal',
  );
  return c.getPoints(n * (pts.length - 1)).map((p) => [p.x, p.y]);
};
const tube = (pts, r, seg = 80) => {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(c, seg, r, 12, false),
    pos = [...g.attributes.position.array],
    idx = [...g.index.array],
    e = seg * 13,
    a = pos.length / 3;
  [pts[0], pts[pts.length - 1]].forEach((p) => pos.push(...p));
  for (let i = 0; i < 12; i++) idx.push(a, i + 1, i, a + 1, e + i, e + i + 1);
  return geo(pos, idx);
};
const torus = (R, r, a = 14, b = 60) => new THREE.TorusGeometry(R, r, a, b);
/* A curved leaf: f(s, t) returns the mid-surface point; thickened along its normal. */
const leaf = (f, thick, ns = 14, nt = 22) => {
  const pos = [],
    idx = [],
    V = [],
    e = 0.002,
    A = new THREE.Vector3(),
    B = new THREE.Vector3();
  for (let side = 0; side < 2; side++)
    for (let j = 0; j <= nt; j++)
      for (let i = 0; i <= ns; i++) {
        const s = (i / ns) * 2 - 1,
          t = j / nt,
          p = f(s, t),
          a = f(s + e, t),
          b = f(s, min(1, t + e)),
          c = f(s, min(1, t + e) - e);
        A.set(a[0] - p[0], a[1] - p[1], a[2] - p[2]);
        B.set(b[0] - c[0], b[1] - c[1], b[2] - c[2]);
        A.cross(B);
        const l = A.length() || 1,
          k = ((side ? -0.5 : 0.5) * thick) / l;
        pos.push(p[0] + A.x * k, p[1] + A.y * k, p[2] + A.z * k);
      }
  const w = ns + 1,
    N = w * (nt + 1),
    q = (a, b, c, d) => idx.push(a, b, c, a, c, d);
  for (let j = 0; j < nt; j++)
    for (let i = 0; i < ns; i++) {
      const a = j * w + i;
      q(a, a + 1, a + w + 1, a + w);
      q(N + a + 1, N + a, N + a + w, N + a + w + 1);
    }
  for (let i = 0; i < ns; i++) {
    q(i + 1, i, N + i, N + i + 1);
    const a = nt * w + i;
    q(a, a + 1, N + a + 1, N + a);
  }
  for (let j = 0; j < nt; j++) {
    const a = j * w,
      b = a + ns;
    q(a, a + w, N + a + w, N + a);
    q(b + w, b, N + b, N + b + w);
  }
  return geo(pos, idx);
};
const at = (g, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) => {
  if (rx) g.rotateX(rx);
  if (rz) g.rotateZ(rz);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  return g;
};
const join = (gs) => {
  const pos = [],
    idx = [];
  let b = 0;
  gs.forEach((g) => {
    const p = g.attributes.position;
    if (!p || !p.count) return;
    for (const v of p.array) pos.push(v);
    if (g.index) for (const i of g.index.array) idx.push(i + b);
    else for (let i = 0; i < p.count; i++) idx.push(i + b);
    b += p.count;
  });
  return geo(pos, idx);
};

/* Split into flat triangles and average normals only across soft edges. */
const crease = (g, deg = 38) => {
  const t = g.index ? g.toNonIndexed() : g,
    p = t.attributes.position.array,
    n = p.length / 9,
    fn = new Float32Array(n * 3),
    map = new Map(),
    key = (i) => Math.round(p[i] * 200) + ',' + Math.round(p[i + 1] * 200) + ',' + Math.round(p[i + 2] * 200);
  for (let f = 0; f < n; f++) {
    const o = f * 9,
      ax = p[o + 3] - p[o],
      ay = p[o + 4] - p[o + 1],
      az = p[o + 5] - p[o + 2],
      bx = p[o + 6] - p[o],
      by = p[o + 7] - p[o + 1],
      bz = p[o + 8] - p[o + 2];
    fn[f * 3] = ay * bz - az * by;
    fn[f * 3 + 1] = az * bx - ax * bz;
    fn[f * 3 + 2] = ax * by - ay * bx;
    for (let v = 0; v < 3; v++) {
      const k = key(o + v * 3);
      const a = map.get(k);
      a ? a.push(f) : map.set(k, [f]);
    }
  }
  const un = new Float32Array(n * 3);
  for (let f = 0; f < n; f++) {
    const l = hypot(fn[f * 3], fn[f * 3 + 1], fn[f * 3 + 2]) || 1;
    for (let a = 0; a < 3; a++) un[f * 3 + a] = fn[f * 3 + a] / l;
  }
  const out = new Float32Array(p.length),
    lim = cos((deg * PI) / 180);
  for (let f = 0; f < n; f++)
    for (let v = 0; v < 3; v++) {
      const o = f * 9 + v * 3;
      let x = 0,
        y = 0,
        z = 0;
      for (const h of map.get(key(o)))
        if (un[f * 3] * un[h * 3] + un[f * 3 + 1] * un[h * 3 + 1] + un[f * 3 + 2] * un[h * 3 + 2] > lim) {
          x += fn[h * 3];
          y += fn[h * 3 + 1];
          z += fn[h * 3 + 2];
        }
      const l = hypot(x, y, z) || 1;
      out[o] = x / l;
      out[o + 1] = y / l;
      out[o + 2] = z / l;
    }
  t.setAttribute('normal', new THREE.BufferAttribute(out, 3));
  return t;
};

/* ---------- smaller shared pieces ---------- */
const lampBase = (r, h = 16) =>
  spin(
    [
      [0, 0],
      [r - 1.5, 0],
      [r, 1.5],
      [r, h - 2],
      [r - 2, h],
      [0, h],
    ],
    120,
  );
const star8 = (r, x, y, a = 0) => {
  const q = r * 0.765;
  const sq = (t) => [
    P(
      [0, 1, 2, 3].map((i) => {
        const u = (i * PI) / 2 + t;
        return [x + r * cos(u), y + r * sin(u)];
      }),
    ),
  ];
  return union(sq(a), sq(a + PI / 4));
};
const hash = (() => {
  const r = rng(77),
    a = Array.from({ length: 4096 }, r);
  return (x, y, z) => a[((x * 73) ^ (y * 179) ^ (z * 283)) & 4095];
})();
const noise = (x, y, z) => {
  const X = Math.floor(x),
    Y = Math.floor(y),
    Z = Math.floor(z),
    f = (t) => t * t * (3 - 2 * t),
    u = f(x - X),
    v = f(y - Y),
    w = f(z - Z);
  let s = 0;
  for (let i = 0; i < 8; i++) {
    const a = i & 1,
      b = (i >> 1) & 1,
      c = i >> 2;
    s += hash(X + a, Y + b, Z + c) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w);
  }
  return s;
};
const fbm = (x, y, z, o = 4) => {
  let s = 0,
    a = 0.5;
  for (let i = 0; i < o; i++) {
    s += a * noise(x, y, z);
    x = x * 2 + 9;
    y = y * 2 + 5;
    z = z * 2 + 3;
    a /= 2;
  }
  return s;
};
/* Letter outline on the horizontal line y: sorted [in, out] pairs. */
const spans = (paths, y) => {
  const xs = [];
  y = y * K + 0.37;
  for (const p of paths)
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const a = p[j],
        b = p[i];
      if (a.Y > y !== b.Y > y) xs.push((a.X + ((y - a.Y) / (b.Y - a.Y)) * (b.X - a.X)) / K);
    }
  xs.sort((a, b) => a - b);
  const o = [];
  for (let i = 0; i + 1 < xs.length; i += 2) if (xs[i + 1] - xs[i] > 0.05) o.push([xs[i], xs[i + 1]]);
  return o;
};
/* Solid that reads as letter a from one side and letter b from the other. */
const dual = (a, b, H, n = 84) => {
  const pos = [],
    idx = [],
    c = Math.SQRT1_2,
    pt = (u, v, y) => {
      pos.push((u + v) * c, y, (v - u) * c);
      return pos.length / 3 - 1;
    };
  const lv = Array.from({ length: n }, (_, i) => {
    const e = (H / n) * 0.04;
    return [(i / n) * H + e, ((i + 1) / n) * H - e].map((y) => [spans(a, y), spans(b, y)]);
  });
  for (let i = 0; i < n; i++) {
    const y0 = (i / n) * H,
      y1 = ((i + 1) / n) * H;
    let [[A0, B0], [A1, B1]] = lv[i];
    if (A0.length !== A1.length) A0 = A1 = A0.length > A1.length ? A0 : A1;
    if (B0.length !== B1.length) B0 = B1 = B0.length > B1.length ? B0 : B1;
    A0.forEach((s, x) =>
      B0.forEach((r, z) => {
        const S = A1[x],
          Q = B1[z],
          q = [
            pt(s[0], r[0], y0),
            pt(s[1], r[0], y0),
            pt(s[1], r[1], y0),
            pt(s[0], r[1], y0),
            pt(S[0], Q[0], y1),
            pt(S[1], Q[0], y1),
            pt(S[1], Q[1], y1),
            pt(S[0], Q[1], y1),
          ];
        const f = (a, b, c, d) => idx.push(q[a], q[c], q[b], q[a], q[d], q[c]);
        f(0, 1, 5, 4);
        f(1, 2, 6, 5);
        f(2, 3, 7, 6);
        f(3, 0, 4, 7);
        f(4, 5, 6, 7);
        f(3, 2, 1, 0);
      }),
    );
  }
  return geo(pos, idx);
};
const clean = (s, n, up) => {
  s = String(s == null ? '' : s)
    .replace(/[^\x20-\x7e]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, n);
  return up ? s.toUpperCase() : s;
};

/* ---------- the products ----------
     Each returns parts: { g: geometry, c: colour slot (0, 1, 2…) or a fixed material name }. */
const M = {
  ripple(o) {
    const H = 205,
      R = (th, t) =>
        58 + 20 * sin(PI * pow(t, 0.85) * 0.94 + 0.12) + 3.6 * sin(26 * th + sin(t * PI * 2) * 2.4) * smooth(0, 0.06, t) * (1 - 0.5 * smooth(0.93, 1, t));
    return [
      { g: at(shell({ H, R, wall: 1.6, nu: 520, nv: 90 }), 0, 14), c: 'glow' },
      { g: lampBase(63, 15), c: 0 },
    ];
  },
  ruffle(o) {
    const H = 96,
      R = (th, t) => {
        const u = 1 - t,
          r = 24 + 74 * pow(u, 0.62);
        return r + 9 * pow(u, 1.5) * sin(22 * th) + 1.2 * sin(22 * th);
      };
    const Y = (t) => H * (1 - pow(1 - t, 1.5)) + 6 * sin(PI * t) * 0.3;
    const body = curve(
      [
        [42, 0],
        [43, 6],
        [39, 14],
        [22, 26],
        [15, 50],
        [14, 82],
        [18, 108],
        [24, 122],
      ],
      10,
    );
    return [
      { g: at(shell({ H, R, Y, wall: 1.6, nu: 528, nv: 60 }), 0, 104), c: 'glow' },
      { g: spin([[0, 0], ...body, [0, 122]], 220, (r, th) => r * (1 + 0.035 * cos(16 * th))), c: 0 },
    ];
  },
  moon(o) {
    const r0 = 62,
      rd = rng(4242),
      C = Array.from({ length: 130 }, (_, i) => {
        const z = rd() * 2 - 1,
          a = rd() * TAU,
          s = sqrt(1 - z * z),
          q = i < 8 ? 0.2 + rd() * 0.12 : 0.035 + pow(rd(), 3) * 0.14;
        return [s * cos(a), z, s * sin(a), q];
      });
    const disp = (x, y, z) => {
      let h = (fbm(x * 2.1 + 5, y * 2.1 + 5, z * 2.1 + 5) - 0.45) * 1.5 + (fbm(x * 9 + 20, y * 9 + 20, z * 9 + 20, 3) - 0.42) * 0.9;
      for (const c of C) {
        const d = Math.acos(clamp(x * c[0] + y * c[1] + z * c[2], -1, 1)) / c[3];
        if (d < 1.5) h += (d < 1 ? d * d - 0.8 : 0) * min(c[3], 0.09) * 5 + Math.exp(-pow((d - 1) * 6, 2)) * min(c[3], 0.09) * 2.6;
      }
      return h;
    };
    const lo = 0.4,
      ph = (t) => lo + (PI - lo) * t;
    const tn = [];
    const g = shell({ H: 1, wall: 2, nu: 300, nv: 150, closeTop: true, Y: (t) => 0, R: () => 1 });
    const p = g.attributes.position,
      nu = 300,
      nv = 150;
    const set = (k, a, th, r) => {
      p.setXYZ(k, r * sin(a) * cos(th), -r * cos(a), -r * sin(a) * sin(th));
    };
    for (let side = 0; side < 2; side++)
      for (let j = 0; j < nv; j++)
        for (let i = 0; i < nu; i++) {
          const a = ph(j / nv),
            th = (i / nu) * TAU,
            x = sin(a) * cos(th),
            y = -cos(a),
            z = -sin(a) * sin(th);
          const h = disp(x, y, z) * 0.45,
            m = smooth(0.4, 0.62, fbm(x * 1.5 + 3, y * 1.5 + 8, z * 1.5 + 1, 5));
          tn.push(clamp(0.78 - 0.5 * m + h * 0.3 + (fbm(x * 7, y * 7, z * 7, 3) - 0.43) * 0.5, 0.05, 1));
          set(side * nv * nu + j * nu + i, a, th, side ? r0 - 2.6 : r0 + h);
        }
    p.setXYZ(2 * nv * nu, 0, r0 + disp(0, 1, 0) * 0.45, 0);
    p.setXYZ(2 * nv * nu + 1, 0, r0 - 2.6, 0);
    tn.push(0.7, 0.7);
    g.setAttribute('tone', new THREE.Float32BufferAttribute(tn, 1));
    const st = [0, 1, 2]
      .map((i) => {
        const a = (i / 3) * TAU + 0.5;
        return at(
          plate(
            stroke(
              curve(
                [
                  [8, 5],
                  [26, 6],
                  [38, 16],
                  [43, 34],
                ],
                10,
              ),
              7,
            ),
            9,
            { bevel: 1 },
          ),
          0,
          0,
          -4.5,
          0,
        );
      })
      .map((g, i) => (g.rotateY((i / 3) * TAU + 0.5), g));
    return [
      { g: at(g, 0, 74), c: 'moon' },
      {
        g: join([
          ...st,
          spin(
            [
              [0, 0],
              [15, 0],
              [16, 1],
              [16, 11],
              [15, 12],
              [0, 12],
            ],
            60,
          ),
        ]),
        c: 0,
      },
    ];
  },
  jali(o) {
    const n = 6,
      W = 62,
      H = 128,
      ap = W / 2 / Math.tan(PI / n),
      parts = [],
      holes = [];
    const s = 17.4;
    for (let i = -1; i <= 1; i++)
      for (let j = 0; j < 7; j++) {
        holes.push(...star8(7.6, i * s, 12 + j * s));
        if (i < 1 && j < 6) holes.push(...star8(3.6, (i + 0.5) * s, 12 + (j + 0.5) * s, 0));
      }
    const panel = cut(rect(W + 1.4, H, 0, 0, H / 2), holes);
    for (let i = 0; i < n; i++) {
      const g = plate(panel, 3, { at: [0, 8, ap - 3] });
      g.rotateY((i / n) * TAU);
      parts.push(g);
    }
    const hex = (r) => [
        P(
          Array.from({ length: n }, (_, i) => {
            const a = ((i + 0.5) / n) * TAU + PI / 2;
            return [r * cos(a), r * sin(a)];
          }),
        ),
      ],
      cr = W / 2 / sin(PI / n);
    parts.push(plate(hex(cr + 5), 8, { face: 'y', bevel: 1.2 }), plate(hex(cr + 5), 6, { face: 'y', bevel: 1.2, at: [0, H + 8, 0] }));
    const dome = curve(
        [
          [cr - 6, 0],
          [cr - 4, 9],
          [cr - 14, 24],
          [24, 37],
          [9, 46],
          [5, 56],
        ],
        8,
      ),
      poly = (th) => cos(PI / n) / cos(((((th + PI / 2) % (TAU / n)) + TAU / n) % (TAU / n)) - PI / n);
    parts.push(
      at(
        spin([[0, 0], ...dome, [0, 57]], 144, (r, th, y) => r * mix(poly(th + 0), 1, smooth(30, 52, y))),
        0,
        H + 14,
      ),
      at(torus(11, 2.6), 0, H + 79),
    );
    return [
      { g: join(parts), c: 0 },
      {
        g: at(
          spin(
            [
              [0, 0],
              [19, 0],
              [19, 14],
              [0, 14],
            ],
            48,
          ),
          0,
          8,
        ),
        c: 'wax',
      },
      {
        g: at(
          spin(
            [
              [0, 0],
              [3.2, 4],
              [3, 8],
              [0, 17],
            ],
            20,
          ),
          0,
          24,
        ),
        c: 'flame',
      },
    ];
  },
  photo(o) {
    const W = 150,
      H = 112,
      arc = 1.35,
      R = W / arc,
      nx = 200,
      ny = 150,
      L = o.lum || sampleScene,
      pos = [],
      idx = [],
      tone = [];
    for (let s = 0; s < 2; s++)
      for (let j = 0; j <= ny; j++)
        for (let i = 0; i <= nx; i++) {
          const u = i / nx,
            v = j / ny,
            edge = u < 0.025 || u > 0.975 || v < 0.033 || v > 0.967,
            l = edge ? 0.16 : L(u, v),
            th = (u - 0.5) * arc,
            r = R + (s ? 0 : 0.8 + 2.4 * (1 - l));
          pos.push(r * sin(th), v * H, r * cos(th) - R);
          tone.push(l);
        }
    const w = nx + 1,
      N = w * (ny + 1),
      q = (a, b, c, d) => idx.push(a, b, c, a, c, d);
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const a = j * w + i;
        q(a, a + 1, a + w + 1, a + w);
        q(N + a + 1, N + a, N + a + w, N + a + w + 1);
      }
    for (let i = 0; i < nx; i++) {
      q(i + 1, i, N + i, N + i + 1);
      const a = ny * w + i;
      q(a, a + 1, N + a + 1, N + a);
    }
    for (let j = 0; j < ny; j++) {
      const a = j * w,
        b = a + nx;
      q(a, a + w, N + a + w, N + a);
      q(b + w, b, N + b, N + b + w);
    }
    const g = geo(pos, idx);
    g.setAttribute('tone', new THREE.Float32BufferAttribute(tone, 1));
    g.translate(0, 20, 0);
    const pt = [];
    for (let i = 0; i <= 40; i++) {
      const th = (i / 40 - 0.5) * (arc + 0.08);
      pt.push([(R + 9) * sin(th), -((R + 9) * cos(th) - R)]);
    }
    for (let i = 40; i >= 0; i--) {
      const th = (i / 40 - 0.5) * (arc + 0.08);
      pt.push([(R - 24) * sin(th), -((R - 24) * cos(th) - R)]);
    }
    const nm = clean(o.text, 18);
    const b = plate(grow(grow([P(pt)], -4), 4), 20, { face: 'y', bevel: 1.6 });
    const out = [
      { g, c: 'litho' },
      { g: b, c: 0 },
    ];
    if (nm) {
      const t = fit(text(nm, 'script', 7), 100, 11),
        tg = plate(t, 1.6, { at: [0, 10, 0] }),
        p = tg.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          z = p.getZ(i),
          th = x / (R + 9);
        p.setXYZ(i, (R + 8.6 + z) * sin(th), p.getY(i), (R + 8.6 + z) * cos(th) - R);
      }
      out.push({ g: tg, c: 1 });
    }
    return out;
  },
  flip(o) {
    let a = clean(o.text, 9, 1) || 'AARAV',
      b = clean(o.text2, 9, 1) || 'DIYA';
    const n = max(a.length, b.length),
      H = 36,
      gl = [];
    const pad = (s) => {
      const e = n - s.length,
        l = e >> 1;
      return '~'.repeat(l) + s + '~'.repeat(e - l);
    };
    a = pad(a);
    b = pad(b);
    const L = (ch) => {
      if (ch === '~') {
        const h = heart(16),
          q = bounds(h);
        return move(h, (-q.cx * H) / q.h, (-q.y0 * H) / q.h, H / q.h);
      }
      if (ch === ' ') return rect(20, 4, 0, 0, 2);
      const t = text(ch, 'block', H),
        q = bounds(t),
        k = H / q.h,
        w = min(1, 32 / (q.w * k));
      return t.map((p) => p.map((v) => ({ X: v.X * k * w, Y: (v.Y - q.y0 * K) * k })));
    };
    const wid = [...a].map((c, i) => [bounds(L(c)).w, bounds(L(b[i])).w]);
    const pitch = [0];
    let x = 0;
    for (let i = 1; i < n; i++) {
      x += (max(wid[i][0] + wid[i - 1][0], wid[i][1] + wid[i - 1][1]) / 2) * 1.414 + 3.5;
      pitch.push(x);
    }
    for (let i = 0; i < n; i++) gl.push(at(dual(L(a[i]), L(b[i]), H), pitch[i] - x / 2, 9.9));
    return [
      { g: join(gl), c: 0 },
      { g: plate(rect(x + 50, 45, 22.5), 10, { face: 'y', bevel: 1.4 }), c: 1 },
    ];
  },
  keychain(o) {
    const s = clean(o.text, 12) || 'Ananya',
      t = fit(text(s, o.font || 'script', 15), 78),
      b = bounds(t),
      mid = rect(b.w, min(6, b.h * 0.35), 2, 0, b.cy * 0.7);
    const back = union(grow(union(t, mid), 2.6)),
      q = bounds(back),
      tab = circle(6.4, q.x0 - 2.4, b.cy * 0.7),
      plateP = cut(union(back, tab, rect(8, 7, 2, q.x0 + 1, b.cy * 0.7)), circle(3.1, q.x0 - 2.6, b.cy * 0.7)),
      y = b.cy * 0.7;
    return [
      { g: plate(plateP, 3, { bevel: 0.5 }), c: 0 },
      { g: plate(t, 2, { bevel: 0.35, at: [0, 0, 2.9] }), c: 1 },
      { g: at(torus(10.5, 1.05, 10, 70), q.x0 - 11.4, y, 1.5, 0, 0.32), c: 'steel' },
    ];
  },
  house(o) {
    const W = 240,
      H = 128,
      nm = clean(o.text, 18) || 'Sharma',
      no = clean(o.text2, 14);
    const n = (r) => [circle(r, -W / 2, H / 2), circle(r, W / 2, H / 2), circle(r, -W / 2, -H / 2), circle(r, W / 2, -H / 2)].flat();
    const base = grow(grow(cut(rect(W, H), n(17)), -1.5), 1.5),
      rim = cut(grow(base, -5, 2), grow(base, -7.4, 2));
    const y = no ? 11 : 0,
      t = move(fit(text(nm, 'serif', 34), W - 56, 46), 0, y);
    const lines = [];
    if (no) {
      const m = move(fit(text(no, 'serif', 13, 1.4), 110, 15), 0, -33),
        k = bounds(m);
      lines.push(...m, ...rect(38, 1.5, 0, k.x0 - 30, -33), ...rect(38, 1.5, 0, k.x1 + 30, -33), ...star8(3.6, k.x0 - 8, -33), ...star8(3.6, k.x1 + 8, -33));
    }
    const lay = (p) => at(plate(p, 5, { bevel: 0.5 }), 0, H / 2, 7.9),
      back = at(plate(base, 8, { bevel: 1 }), 0, H / 2);
    return [
      { g: back, c: 0 },
      { g: join([lay(rim), lay(t), ...(lines.length ? [lay(lines)] : [])]), c: 1 },
    ];
  },
  puzzle(o) {
    const s = clean(o.text, 9, 1) || 'KABIR',
      H = 44,
      parts = [];
    let x = 0;
    const gl = [...s]
      .filter((c) => c !== ' ')
      .map((c) => {
        const t = text(c, 'round', H),
          b = bounds(t);
        const p = [t, x + b.w / 2];
        x += b.w + 9;
        return p;
      });
    x -= 9;
    const W = x + 34,
      D = 82,
      letters = gl.map(([t, cx]) => move(t, cx - x / 2, -H / 2 - 0));
    const holes = letters.map((l) => grow(l, 0.7)).flat();
    const out = [
      {
        g: join([plate(rect(W, D, 16), 4, { face: 'y', bevel: 1 }), plate(cut(rect(W, D, 16), union(holes)), 7, { face: 'y', bevel: 0.8, at: [0, 3.5, 0] })]),
        c: 0,
      },
    ];
    letters.forEach((l, i) => out.push({ g: plate(l, 15, { face: 'y', bevel: 1.2, at: [0, 4, 0] }), c: 1 + (i % 5) }));
    return out;
  },
  topper(o) {
    const s = clean(o.text, 14) || 'Myra',
      sub = clean(o.text2, 18);
    const t = fit(text(s, 'script', 34), 150),
      b = bounds(t),
      bar = rect(b.w * 0.82, 4.5, 2.2, 0, b.y0 + b.h * 0.3);
    let all = t;
    const front = [t];
    let low = b.y0;
    if (sub) {
      const u = move(fit(text(sub, 'round', 13, 1), 140), 0, b.y0 - 12);
      front.push(u);
      low = bounds(u).y0;
      all = union(t, u, rect(9, 24, 2, 0, b.y0));
    }
    const back = union(grow(union(all, bar), 3.2)),
      q = bounds(back);
    const spike = (x) => [
      P([
        [x - 2.6, low + 6],
        [x + 2.6, low + 6],
        [x + 2.2, q.y0 - 58],
        [x, q.y0 - 66],
        [x - 2.2, q.y0 - 58],
      ]),
    ];
    const dx = min(q.w * 0.3, 34),
      dy = -q.y0 + 66;
    return [
      { g: plate(union(back, spike(-dx), spike(dx)), 3, { bevel: 0.5, at: [0, dy, 0] }), c: 0 },
      { g: plate(union(front.flat()), 2.2, { bevel: 0.4, at: [0, dy, 2.9] }), c: 1 },
    ];
  },
  om(o) {
    const back = union(ring(16, petal(70, 122, 27)), circle(94, 0, 0, 160));
    const thin = (p, w) => cut(p, grow(p, -w));
    const lines = union(
      thin(back, 2.6),
      cut(circle(82, 0, 0, 160), circle(79, 0, 0, 160)),
      ring(16, thin(petal(83, 113, 15), 1.8)),
      cut(circle(52, 0, 0, 120), circle(48.5, 0, 0, 120)),
      ring(24, thin(petal(51, 79.5, 13), 1.7)),
      ring(24, circle(2.1, 0, 73.5, 20), 0.5),
      ring(16, circle(2.4, 0, 96, 20), 0.5),
    );
    const om = word('om', 58),
      z = 124;
    return [
      { g: at(plate(back, 4, { bevel: 0.7 }), 0, z), c: 0 },
      { g: at(plate(union(lines, om), 3.2, { bevel: 0.45 }), 0, z, 3.9), c: 1 },
    ];
  },
  shubh(o) {
    const one = (key, x) => {
      const lob = ring(12, petal(26, 47, 22)),
        base = union(lob, circle(37)),
        thin = (p, w) => cut(p, grow(p, -w));
      const w = fit(word(key, 30), 50, 30);
      const z = 106;
      const a = [plate(base, 3.4, { bevel: 0.5 })],
        b = [
          plate(union(thin(base, 1.9), cut(circle(33, 0, 0, 90), circle(31.2, 0, 0, 90)), ring(12, circle(1.7, 0, 38.5, 18)), w), 2.4, {
            bevel: 0.35,
            at: [0, 0, 3.3],
          }),
        ];
      const c = [];
      [
        [-20, -46],
        [0, -52],
        [20, -46],
      ].forEach(([dx, dy], i) => {
        c.push(
          tube(
            [
              [dx, dy + 6, 1.7],
              [dx, dy - 9 - (i === 1 ? 8 : 0), 1.7],
            ],
            0.7,
            4,
          ),
        );
        b.push(
          at(
            spin(
              [
                [0, 0],
                [2.4, 1],
                [2.2, 3],
                [7.6, 3.6],
                [8, 5],
                [6.4, 9],
                [5, 14],
                [2, 17],
                [0, 17.6],
              ],
              40,
            ),
            dx,
            dy - 26 - (i === 1 ? 8 : 0),
            1.7,
          ),
        );
      });
      c.push(
        tube(
          [
            [0, 45, 1.7],
            [0, 78, 1.7],
          ],
          0.8,
          4,
        ),
      );
      return [join(a), join(b), join(c)].map((g) => at(g, x, z));
    };
    const l = one('shubh', -62),
      r = one('labh', 62);
    return [
      { g: join([l[0], r[0]]), c: 0 },
      { g: join([l[1], r[1]]), c: 1 },
      { g: join([l[2], r[2]]), c: 'thread' },
    ];
  },
  lotus(o) {
    const P1 = [],
      P2 = [],
      pet = (n, r, len, w, lift, off, th) =>
        Array.from({ length: n }, (_, i) => {
          const g = leaf((s, t) => {
            const a = lift * pow(t, 0.9),
              wd = (w / 2) * pow(sin(PI * clamp(0.12 + t * 0.88, 0, 1)), 0.62) * (1 - 0.1 * t),
              y = 5 + len * sin(a) * t * 0.92 + 3.5 * s * s * sin(PI * t) + 2,
              z = r + len * cos(a * 0.82) * t;
            return [s * wd, y, z - s * s * wd * 0.1];
          }, th);
          g.rotateY(((i + off) / n) * TAU);
          return g;
        });
    P1.push(...pet(10, 17, 48, 33, 0.5, 0, 2.2));
    P2.push(...pet(10, 16, 40, 29, 0.95, 0.5, 2.1), ...pet(8, 15, 31, 23, 1.32, 0, 2));
    return [
      { g: join(P1), c: 0 },
      { g: join(P2), c: 1 },
      {
        g: spin(
          [
            [0, 0],
            [21, 0],
            [25, 3],
            [25, 8],
            [23.5, 18],
            [21, 18],
            [21, 6],
            [0, 6],
          ],
          90,
        ),
        c: 0,
      },
      {
        g: at(
          spin(
            [
              [0, 0],
              [19, 0],
              [19, 9],
              [0, 9],
            ],
            48,
          ),
          0,
          6.2,
        ),
        c: 'wax',
      },
      {
        g: at(
          spin(
            [
              [0, 0],
              [3.2, 4],
              [3, 8],
              [0, 17],
            ],
            20,
          ),
          0,
          17,
        ),
        c: 'flame',
      },
    ];
  },
  twist(o) {
    const H = 210;
    return [
      {
        g: shell({
          H,
          wall: 2.2,
          floor: 3,
          nu: 360,
          nv: 130,
          R: (th, t) => {
            const a = 6 * th + t * 3.6,
              k = 27 + 24 * pow(sin(PI * (0.16 + 0.74 * t)), 1.4) + 9 * smooth(0.86, 1, t);
            return k * (1 + 0.27 * pow(abs(cos(a / 2)), 0.8) - 0.1);
          },
        }),
        c: 0,
      },
    ];
  },
  bubble(o) {
    const H = 172,
      rows = 6,
      B = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < 8; i++) B.push([((i + (j % 2) * 0.5) / 8) * TAU, (j + 0.5) / rows]);
    return [
      {
        g: shell({
          H,
          wall: 2.4,
          floor: 3,
          nu: 360,
          nv: 150,
          R: (th, t) => {
            const base = 34 + 15 * sin(PI * (0.1 + t * 0.82));
            let m = 0;
            for (const [a, v] of B) {
              let d = abs(th - a);
              d = (min(d, TAU - d) * base) / 19.5;
              const e = ((t - v) * H) / 17.5,
                q = 1 - d * d - e * e;
              if (q > m) m = q;
            }
            return base + 11.5 * sqrt(m);
          },
        }),
        c: 0,
      },
    ];
  },
  ribbed(o) {
    const H = 118,
      prof = (t) => 46 + 17 * pow(t, 0.7);
    return [
      {
        g: at(
          shell({
            H,
            wall: 3,
            floor: 3.4,
            nu: 512,
            nv: 60,
            R: (th, t) => prof(t) + 2.6 * pow(abs(sin(16 * th)), 0.7) * smooth(0.0, 0.05, t) * (1 - smooth(0.87, 0.9, t)) + 2.8 * smooth(0.875, 0.9, t),
          }),
          0,
          7,
        ),
        c: 0,
      },
      {
        g: spin(
          [
            [0, 0],
            [54, 0],
            [57, 2],
            [63, 14],
            [61, 15],
            [55.5, 5],
            [0, 5],
          ],
          150,
        ),
        c: 1,
      },
      {
        g: at(
          spin(
            [
              [0, 0],
              [57, 0],
              [57, 1],
              [0, 3],
            ],
            60,
          ),
          0,
          108,
        ),
        c: 'soil',
      },
    ];
  },
  diamond(o) {
    const n = 9,
      H = 104,
      lv = [
        [34, 0],
        [55, 0.36],
        [58, 0.68],
        [44, 1],
      ],
      pos = [],
      idx = [];
    const add = (w) =>
      lv.map(([r, t], j) =>
        Array.from({ length: n }, (_, i) => {
          const a = ((i + (j % 2) / 2) / n) * TAU;
          pos.push((r - w) * cos(a), w && !j ? 4 : t * H, -(r - w) * sin(a));
          return pos.length / 3 - 1;
        }),
      );
    const O = add(0),
      I = add(3.4),
      side = (R, f) => {
        for (let j = 0; j < lv.length - 1; j++)
          for (let i = 0; i < n; i++) {
            const k = (i + 1) % n,
              a = R[j],
              b = R[j + 1],
              t =
                j % 2
                  ? [
                      [a[i], a[k], b[k]],
                      [a[i], b[k], b[i]],
                    ]
                  : [
                      [a[i], a[k], b[i]],
                      [a[k], b[k], b[i]],
                    ];
            t.forEach((x) => idx.push(...(f ? [x[0], x[2], x[1]] : x)));
          }
      };
    side(O);
    side(I, 1);
    const e = lv.length - 1;
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n;
      idx.push(O[e][i], O[e][k], I[e][k], O[e][i], I[e][k], I[e][i]);
    }
    pos.push(0, 0, 0, 0, 4, 0);
    const c = pos.length / 3 - 2;
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n;
      idx.push(O[0][k], O[0][i], c, I[0][i], I[0][k], c + 1);
    }
    return [
      { g: geo(pos, idx), c: 0, flat: 1 },
      {
        g: at(
          spin(
            [
              [0, 0],
              [44, 0],
              [44, 1],
              [0, 3],
            ],
            9,
          ),
          0,
          90,
        ),
        c: 'soil',
      },
    ];
  },
  phone(o) {
    const W = 72,
      side = stroke(
        curve(
          [
            [-46, 3.5],
            [10, 3.5],
            [40, 4],
            [47, 11],
            [40, 18],
            [29, 17],
            [22, 21],
            [8, 60],
            [-7, 101],
          ],
          12,
        ),
        7,
      );
    const g = plate(side, W, { bevel: 1.6 });
    g.rotateY(-PI / 2);
    g.translate(W / 2, 0, 0);
    const slot = null;
    return [{ g, c: 0 }];
  },
  headphone(o) {
    const W = 46,
      col = stroke(
        curve(
          [
            [52, 5],
            [0, 5],
            [-44, 5],
            [-62, 15],
            [-66, 40],
            [-56, 120],
            [-44, 200],
            [-30, 232],
            [0, 246],
            [30, 240],
            [44, 226],
          ],
          12,
        ),
        10,
      ),
      foot = [
        P([
          [-58, 0],
          [66, 0],
          [66, 5],
          [60, 10],
          [-40, 10],
        ]),
      ];
    const g = plate(union(col, foot), W, { bevel: 2 });
    g.translate(0, 0, -W / 2);
    return [
      { g, c: 0 },
      { g: plate(rect(132, 86, 26, 4, 0), 7, { face: 'y', bevel: 1.6 }), c: 0 },
    ];
  },
  cable(o) {
    const holes = [];
    const W = 132;
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 24;
      holes.push(
        ...circle(3.6, x, 14, 36),
        ...[
          P([
            [x - 1.7, 14],
            [x + 1.7, 14],
            [x + 4.4, 30],
            [x - 4.4, 30],
          ]),
        ],
      );
    }
    const g = plate(cut(rect(W, 23, 9, 0, 11.5), union(holes)), 34, { bevel: 1.6, at: [0, 0, -17] });
    return [{ g, c: 0 }];
  },
  coasters(o) {
    const R = 46,
      one = () => {
        const inl = union(
          cut(circle(41, 0, 0, 120), circle(39.4, 0, 0, 120)),
          ring(12, cut(petal(14, 38, 15), petal(17.5, 34, 9.6))),
          cut(circle(14.5, 0, 0, 60), circle(12.8, 0, 0, 60)),
          star8(8.4, 0, 0),
        );
        return [
          spin(
            [
              [0, 0],
              [R - 1, 0],
              [R, 1],
              [R, 4],
              [R - 1, 5],
              [0, 5],
            ],
            120,
          ),
          plate(inl, 1.2, { face: 'y', at: [0, 4.7, 0] }),
        ];
      };
    const A = [],
      B = [];
    for (let i = 0; i < 4; i++) {
      const [a, b] = one(),
        dx = (i % 2) * 0.8,
        r = i * 0.4;
      [a, b].forEach((g) => (g.rotateY(r), g.translate(dx, 8 + i * 6.1, -dx)));
      A.push(a);
      B.push(b);
    }
    const [a, b] = one(),
      T = 1.18;
    [a, b].forEach((g) => {
      g.rotateX(T);
      g.translate(74, 45, 30);
      g.rotateY(0);
    });
    A.push(a);
    B.push(b);
    const pts = [];
    const hold = plate(cut(circle(53, 0, 0, 140), cut(circle(48.6, 0, 0, 140), [])), 34, { face: 'y' });
    const wall = cut(cut(circle(53, 0, 0, 140), circle(48.6, 0, 0, 140)), rect(44, 60, 0, 0, -50));
    return [
      { g: join(A), c: 0 },
      { g: join(B), c: 1 },
      { g: join([plate(circle(53, 0, 0, 140), 7, { face: 'y', bevel: 1 }), plate(wall, 38, { face: 'y', bevel: 1, at: [0, 2, 0] })]), c: 2 },
    ];
  },
  soap(o) {
    const W = 126,
      D = 86,
      slats = [];
    for (let i = -5; i <= 5; i++) {
      const p = [];
      for (let j = 0; j <= 50; j++) p.push([mix(-W / 2 + 5, W / 2 - 5, j / 50), i * 7.4 + 1.9 * sin((j / 50) * TAU * 1.5)]);
      slats.push(...stroke(p, 3.4));
    }
    const out = rect(W, D, 30);
    return [
      {
        g: join([
          plate(union(cut(out, grow(out, -4.4)), both(slats, out)), 8, { face: 'y', bevel: 1, at: [0, 7, 0] }),
          plate(cut(out, grow(out, -4.4)), 20, { face: 'y', bevel: 1.2, at: [0, 0, 0] }),
        ]),
        c: 0,
      },
    ];
  },
  keys(o) {
    const s = clean(o.text, 14) || 'Home',
      W = 220,
      H = 74,
      z = 60;
    const roof = [
      P([
        [-W / 2, 0],
        [W / 2, 0],
        [W / 2, 34],
        [0, 88],
        [-W / 2, 34],
      ]),
    ];
    const base = grow(grow(roof, 3), -0);
    const t = move(fit(text(s, 'script', 24), 128, 36), 0, 36);
    const hook = (x) => {
      const g = plate(
        stroke(
          curve(
            [
              [0, 12],
              [0, -6],
              [5, -14],
              [14, -14],
              [18, -6],
            ],
            10,
          ),
          5.4,
        ),
        9,
        { bevel: 1.2 },
      );
      g.rotateY(-PI / 2);
      g.translate(x + 4.5, 0, 7);
      return g;
    };
    return [
      { g: at(plate(base, 7, { bevel: 1 }), 0, z), c: 0 },
      { g: at(plate(t, 3, { bevel: 0.45 }), 0, z, 6.9), c: 1 },
      { g: at(join([-84, -42, 0, 42, 84].map(hook)), 0, z), c: 1 },
    ];
  },
  xo(o) {
    const S = 132,
      c = S / 3 - 3,
      board = join([
        plate(rect(S + 8, S + 8, 14), 6, { face: 'y', bevel: 1.2 }),
        plate(
          cut(
            rect(S + 8, S + 8, 14),
            [-1, 0, 1].flatMap((i) => [-1, 0, 1].flatMap((j) => rect(c - 1, c - 1, 7, i * (c + 3), j * (c + 3)))),
          ),
          6,
          { face: 'y', bevel: 0.8, at: [0, 5.5, 0] },
        ),
      ]);
    const X = union(
        stroke(
          [
            [-10, -10],
            [10, 10],
          ],
          9.4,
        ),
        stroke(
          [
            [-10, 10],
            [10, -10],
          ],
          9.4,
        ),
      ),
      O = cut(circle(15), circle(6.2));
    const A = [],
      B = [],
      pt = (p, i, j, y = 6, k = 0) => at(plate(p, 11, { face: 'y', bevel: 1.8 }), i * (c + 3), y, j * (c + 3), k);
    A.push(pt(X, 0, 0), pt(X, 1, -1), pt(X, -1, 1), pt(X, 1, 1), at(plate(X, 11, { face: 'y', bevel: 1.8 }), 98, 0, 38, 0.5));
    B.push(
      pt(O, -1, -1),
      pt(O, 0, -1),
      pt(O, 1, 0),
      at(plate(O, 11, { face: 'y', bevel: 1.8 }), 94, 0, -8),
      at(plate(O, 11, { face: 'y', bevel: 1.8 }), 90, 0, 78),
    );
    return [
      { g: board, c: 0 },
      { g: join(A), c: 1 },
      { g: join(B), c: 2 },
    ];
  },
  tops(o) {
    const A = [
        [0, 0],
        [1.2, 0.8],
        [4, 6],
        [22, 17],
        [25, 21],
        [24, 25],
        [14, 28],
        [5, 31],
        [3.4, 36],
        [3.2, 50],
        [4.2, 53],
        [3, 56],
        [0, 57],
      ],
      B = [
        [0, 0],
        [1.2, 0.8],
        [3, 9],
        [7, 14],
        [19, 18],
        [20, 21],
        [16, 24],
        [17, 29],
        [11, 33],
        [4, 36],
        [3.2, 40],
        [3.2, 54],
        [0, 56],
      ],
      C = [
        [0, 0],
        [1.4, 1],
        [10, 12],
        [17, 24],
        [16, 33],
        [8, 39],
        [4, 42],
        [3.2, 46],
        [3.6, 58],
        [0, 60],
      ];
    const mk = (p, k, x, z, a, b) => {
      const g = spin(p, 120, k ? (r, th) => r * (1 + k * cos(12 * th) * smooth(8, 16, r)) : null);
      g.rotateZ(a);
      g.rotateY(b);
      g.translate(x, 0, z);
      g.computeBoundingBox();
      g.translate(0, -g.boundingBox.min.y, 0);
      return g;
    };
    return [
      { g: mk(A, 0, -34, 6, 0, 0), c: 0 },
      { g: mk(B, 0, 22, -20, 0.0, 0), c: 1 },
      { g: mk(C, 0, 34, 30, 1.02, 0.5), c: 2 },
    ];
  },
};
/* ---------- figures: original characters, posed as a tree of parts ---------- */
const ball = (r, x = 1, y = 1, z = 1) => {
  const n = 18,
    g = spin(
      Array.from({ length: n + 1 }, (_, i) => {
        const a = (i / n) * PI;
        return [i % n ? r * sin(a) : 0, -r * cos(a)];
      }),
      40,
    );
  g.scale(x, y, z);
  return g;
};
const block = (w, h, d, r = 4, b = 1.8, taper = 0) => {
  const g = plate(rect(w, h, r), d, { bevel: b, at: [0, 0, -d / 2] });
  if (taper) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = 1 + (taper * p.getY(i)) / h;
      p.setX(i, p.getX(i) * k);
      p.setZ(i, p.getZ(i) * (1 + (taper * 0.5 * p.getY(i)) / h));
    }
  }
  return g;
};
const limb = (a, b, h, o = 2.5) =>
  spin(
    [
      [0, -h],
      [b - o, -h],
      [b - o * 0.3, -h + o * 0.3],
      [b, -h + o],
      [a, -o],
      [a - o * 0.3, -o * 0.3],
      [a - o, 0],
      [0, 0],
    ],
    40,
  ); /* hangs down from its joint */
const pose = (tree) => {
  const bins = {};
  (function walk(n, M4) {
    const m = new THREE.Matrix4()
      .compose(
        new THREE.Vector3(...(n.p || [0, 0, 0])),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...(n.r || [0, 0, 0]))),
        new THREE.Vector3(1, 1, 1),
      )
      .premultiply(M4);
    (n.g || []).forEach(([c, g]) => {
      g.applyMatrix4(m);
      (bins[c] = bins[c] || []).push(g);
    });
    (n.k || []).forEach((c) => walk(c, m));
  })(tree, new THREE.Matrix4());
  return Object.keys(bins)
    .sort()
    .map((c) => ({ g: join(bins[c]), c: isNaN(c) ? c : +c }));
};
const disc = (r, h = 7) =>
  spin(
    [
      [0, 0],
      [r - 1, 0],
      [r, 1],
      [r - 2, h - 1],
      [r - 3, h],
      [0, h],
    ],
    100,
  );
M.robot = (o) => {
  const A = [
    [
      [-0.35, 0, 0.3],
      [-1.35, 0, -0.1],
      [0.3, 0, -0.22],
      [-0.55, 0, 0.1],
    ],
    [
      [0, 0, 2.5],
      [0, 0, 0.35],
      [0, 0, -2.5],
      [0, 0, -0.35],
    ],
    [
      [-1.5, 0, 0.12],
      [-0.08, 0, 0],
      [0.5, 0, -0.45],
      [-1.7, 0, 0.2],
    ],
  ][o.pose || 0];
  const arm = (s, sh, el) => ({
    p: [s * 33, 118, 0],
    r: sh,
    g: [
      [1, ball(8.5)],
      [0, at(block(21, 19, 25, 6, 2.6), s * 3, 3, 0, 0, 0, s * 0.12)],
      [2, at(block(3, 9, 13, 1.2, 0.8), s * 14.4, 3, 0)],
    ],
    k: [
      {
        p: [s * 2, -7, 0],
        g: [[1, limb(6, 5.4, 22)]],
        k: [
          {
            p: [0, -24, 0],
            r: el,
            g: [
              [1, ball(6.6)],
              [0, at(block(18, 27, 19, 5, 2.4, 0.16), 0, -18, 0)],
              [2, at(block(10, 3, 20.6, 1, 0.8), 0, -13, 0)],
              [1, at(block(14, 13, 15, 4, 2.4), 0, -37, 0)],
              [1, at(block(5, 9, 5, 2, 1), -s * 8, -35, 4, 0, 0, s * 0.4)],
            ],
          },
        ],
      },
    ],
  });
  const leg = (s, hip, kn, an) => ({
    p: [s * 13, 74, 0],
    r: hip,
    g: [
      [1, ball(8.2)],
      [0, at(block(18, 23, 19, 5, 2.4, 0.14), 0, -15, 0)],
    ],
    k: [
      {
        p: [0, -31, 0],
        r: kn,
        g: [
          [1, ball(7.2)],
          [2, at(block(12, 9, 5, 3, 1.4), 0, 0, 8)],
          [0, at(block(22, 28, 22, 6, 2.8, -0.22), 0, -19, 0)],
          [1, at(block(8, 14, 3, 1.5, 0.8), 0, -20, 10.6)],
        ],
        k: [
          {
            p: [0, -34, 0],
            r: an,
            g: [
              [0, at(block(23, 9, 35, 4, 2.4), 0, -5, 5)],
              [1, at(block(24.4, 4, 36.6, 1.8, 1), 0, -8.6, 5)],
            ],
          },
        ],
      },
    ],
  });
  const T = pose({
    p: [0, 7, 0],
    g: [[1, at(disc(48), 0, -7, 0)]],
    k: [
      {
        p: [0, 5.6, 0],
        k: [
          {
            g: [
              [0, at(block(56, 36, 34, 9, 3.4, 0.22), 0, 112, 0)],
              [1, at(block(34, 14, 24, 5, 2.4), 0, 90, 0)],
              [0, at(block(36, 16, 26, 6, 2.6, -0.2), 0, 78, 0)],
              [
                2,
                at(
                  spin(
                    [
                      [0, 0],
                      [8.4, 0],
                      [8.4, 3],
                      [6.6, 4.4],
                      [0, 4.4],
                    ],
                    48,
                  ),
                  0,
                  113,
                  15.5,
                  0,
                  PI / 2,
                ),
              ],
              [1, at(torusRing(10.4, 1.8), 0, 113, 16.6)],
              [1, at(block(17, 3, 3, 1, 0.8), 0, 98.5, 15.4)],
              [0, at(block(30, 30, 13, 5, 2.4), 0, 113, -20)],
              [1, at(limb(5.4, 6.4, 13), 9, 100, -21)],
              [1, at(limb(5.4, 6.4, 13), -9, 100, -21)],
            ],
          },
          {
            p: [0, 131, 0],
            r: [0.02, -0.28, 0.05],
            g: [
              [1, at(limb(7, 8, 8), 0, 3, 0)],
              [0, at(block(34, 27, 30, 8, 3.2, 0.06), 0, 16, 0)],
              [1, at(block(28, 11.5, 6, 4.5, 1.8), 0, 17, 13.8)],
              [2, at(ball(3.1, 1, 1, 0.6), -6.4, 17, 17)],
              [2, at(ball(3.1, 1, 1, 0.6), 6.4, 17, 17)],
              [
                2,
                at(
                  spin(
                    [
                      [0, 0],
                      [5, 0],
                      [5, 3],
                      [0, 3],
                    ],
                    32,
                  ),
                  17,
                  16,
                  0,
                  0,
                  0,
                  -PI / 2,
                ),
              ],
              [
                2,
                at(
                  spin(
                    [
                      [0, 0],
                      [5, 0],
                      [5, 3],
                      [0, 3],
                    ],
                    32,
                  ),
                  -17,
                  16,
                  0,
                  0,
                  0,
                  PI / 2,
                ),
              ],
              [1, at(limb(1.3, 1.5, 12, 0.6), 9, 40, -4)],
              [2, at(ball(2.8), 9, 41, -4)],
            ],
          },
          arm(1, A[0], A[1]),
          arm(-1, A[2], A[3]),
          leg(1, [-0.1, 0.12, 0.13], [0.12, 0, 0], [-0.02, 0, -0.13]),
          leg(-1, [0.06, -0.12, -0.13], [0.0, 0, 0], [-0.06, 0, 0.13]),
        ],
      },
    ],
  });
  return T;
};
const torusRing = (R, r) => torus(R, r, 12, 48);
M.astronaut = (o) => {
  const A = [
    [
      [0, 0, 2.25],
      [0, 0, 0.75],
      [0.1, 0, -0.42],
      [-0.6, 0, 0.3],
    ],
    [
      [0, 0, 2.35],
      [0, 0, 0.3],
      [0, 0, -2.35],
      [0, 0, -0.3],
    ],
    [
      [0.15, 0, 0.95],
      [-0.25, 0, -1.75],
      [0.15, 0, -0.95],
      [-0.25, 0, 1.75],
    ],
  ][o.pose || 0];
  const arm = (s, sh, el) => ({
    p: [s * 26, 100, 0],
    r: sh,
    g: [
      [0, ball(11.5)],
      [0, limb(11, 9.6, 26, 4)],
      [1, at(torus(10.3, 1.7, 12, 40), 0, -17, 0, 0, PI / 2)],
    ],
    k: [
      {
        p: [0, -25, 0],
        r: el,
        g: [
          [0, ball(9.8)],
          [0, limb(9.8, 9, 23, 3)],
          [1, at(torus(9.2, 1.9, 12, 40), 0, -21, 0, 0, PI / 2)],
          [2, at(ball(9.6, 1, 1.12, 0.92), 0, -31, 0)],
          [2, at(ball(4.2, 1, 1.5, 1), -s * 8, -28, 4, 0, 0, s * 0.5)],
        ],
      },
    ],
  });
  const leg = (s, hip, kn) => ({
    p: [s * 12.5, 58, 0],
    r: hip,
    g: [
      [0, ball(13)],
      [0, limb(12.6, 11.2, 26, 4)],
    ],
    k: [
      {
        p: [0, -24, 0],
        r: kn,
        g: [
          [0, ball(11.4)],
          [1, at(block(14, 11, 6, 4, 1.8), 0, 1, 9)],
          [0, limb(11.2, 11.6, 22, 3)],
          [2, at(torus(11.2, 2, 12, 40), 0, -18, 0, 0, PI / 2)],
          [2, at(block(23, 12, 34, 5, 3), 0, -27, 4.5)],
        ],
      },
    ],
  });
  const rock = (() => {
    const g = spin(
        [
          [0, 0],
          [50, 0],
          [54, 4],
          [52, 11],
          [44, 16],
          [30, 18],
          [0, 19],
        ],
        90,
        (r, th, y) => r * (1 + 0.06 * sin(3 * th + 1) + 0.04 * sin(7 * th)),
      ),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      if (y > 10)
        for (const [a, b, r] of [
          [34, 22, 9],
          [-33, 24, 7],
          [-36, -20, 9],
          [28, -28, 8],
        ]) {
          const d = hypot(x - a, z - b) / r;
          if (d < 1) p.setY(i, y - 4 * (1 - d * d));
        }
    }
    return g;
  })();
  return pose({
    g: [[3, rock]],
    k: [
      {
        p: [0, 16.5, 0],
        k: [
          {
            g: [
              [0, at(ball(27, 1, 1.06, 0.84), 0, 88, 0)],
              [0, at(ball(23, 1.02, 0.8, 0.88), 0, 66, 0)],
              [1, at(torus(22.6, 2.6, 12, 60), 0, 70, 0, 0, PI / 2)],
              [2, at(block(27, 18, 9, 4, 2), 0, 91, 21)],
              [1, at(ball(2.6), -7.5, 94, 26)],
              [3, at(ball(2.6), 0, 94, 26)],
              [1, at(block(17, 3, 3, 1, 0.7), 0, 86.5, 25.4)],
              [2, at(block(42, 50, 19, 8, 3.4), 0, 92, -25)],
              [1, at(block(28, 8, 21, 3, 1.6), 0, 100, -25)],
            ],
          },
          {
            p: [0, 113, 0],
            r: [-0.06, 0.2, -0.07],
            g: [
              [1, at(torus(18, 3.4, 14, 60), 0, 1, 0, 0, PI / 2)],
              [0, at(ball(29), 0, 23, 0)],
              ['visor', at(ball(24.5, 1, 0.84, 0.8), 0, 23, 11.5)],
              [
                1,
                at(
                  spin(
                    [
                      [0, 0],
                      [7, 0],
                      [7, 5],
                      [5, 6.5],
                      [0, 6.5],
                    ],
                    40,
                  ),
                  27,
                  23,
                  0,
                  0,
                  0,
                  -PI / 2,
                ),
              ],
              [
                1,
                at(
                  spin(
                    [
                      [0, 0],
                      [7, 0],
                      [7, 5],
                      [5, 6.5],
                      [0, 6.5],
                    ],
                    40,
                  ),
                  -27,
                  23,
                  0,
                  0,
                  0,
                  PI / 2,
                ),
              ],
            ],
          },
          arm(1, A[0], A[1]),
          arm(-1, A[2], A[3]),
          leg(1, [-0.18, 0.2, 0.15], [0.2, 0, -0.08]),
          leg(-1, [0.05, -0.2, -0.13], [0, 0, 0.1]),
        ],
      },
    ],
  });
};
M.warrior = (o) => {
  const A = [
    [
      [-0.5, 0, 0.55],
      [-1.25, 0, 0.1],
      [-0.35, 0, -0.35],
      [-1, 0, 0],
    ],
    [
      [-2.2, 0, 0.5],
      [0.05, 0, 0],
      [-0.7, 0, -0.4],
      [-1.1, 0, 0],
    ],
    [
      [-0.3, 0, 0.7],
      [-0.15, 0, 0],
      [-1.15, 0, -0.1],
      [-0.7, 0.5, 0.3],
    ],
  ][o.pose || 0];
  const sabre = [
    P([
      ...Array.from({ length: 21 }, (_, i) => {
        const t = i / 20;
        return [15 * t * t * 1.5, 78 * t];
      }),
      ...Array.from({ length: 20 }, (_, i) => {
        const t = 1 - i / 20;
        return [15 * t * t * 1.5 + 7.5 * (1 - pow(t, 5)) * (1 + 0.25 * t), 78 * t - 3 * t];
      }),
    ]),
  ];
  const arm = (s, sh, el, hold) => ({
    p: [s * 24.5, 107, 0],
    r: sh,
    g: [
      [0, ball(10)],
      [1, at(ball(13, 1, 0.72, 1.05), s * 2, 4, 0, 0, 0, -s * 0.35)],
      [1, at(torus(12.4, 1.5, 10, 40), s * 3, 1, 0, 0, PI / 2, -s * 0.35)],
      [0, limb(9, 8, 23, 3)],
    ],
    k: [
      {
        p: [0, -22, 0],
        r: el,
        g: [
          [0, ball(8)],
          [1, limb(8.6, 7, 20, 2)],
          [1, at(torus(7.6, 1.5, 10, 40), 0, -18, 0, 0, PI / 2)],
          [2, at(ball(7, 1, 1.1, 1), 0, -25, 0)],
        ],
        k: hold ? [hold] : [],
      },
    ],
  });
  const sword = {
    p: [0, -26, 0],
    r: [PI / 2, 0, 0],
    g: [
      ['steelish', plate(sabre, 2.6, { bevel: 0.7, at: [-3.7, 11, -1.3] })],
      [1, at(block(23, 4, 8, 1.8, 1), 0, 10, 0)],
      [3, at(limb(3, 3, 18, 1), 0, 9, 0)],
      [1, at(ball(4.2), 0, -10, 0)],
    ],
  };
  const shield = {
    p: [-10, -17, 0],
    r: [0, -PI / 2, 0],
    g: [
      [
        3,
        at(
          spin(
            [
              [0, 0],
              [27, 0],
              [28.5, 1.5],
              [28, 3],
              [20, 7],
              [8, 9.5],
              [0, 10],
            ],
            90,
          ),
          0,
          0,
          0,
          0,
          PI / 2,
        ),
      ],
      [1, at(torus(26.6, 2, 12, 80), 0, 0, 2.4)],
      [1, at(ball(5.5, 1, 1, 0.7), 0, 0, 10)],
      ...[0, 1, 2, 3].map((i) => [1, at(ball(2.7), 15 * cos((i * PI) / 2 + PI / 4), 15 * sin((i * PI) / 2 + PI / 4), 7.8)]),
    ],
  };
  const leg = (s, hip) => ({
    p: [s * 11, 52, 0],
    r: hip,
    g: [
      [4, limb(12, 9, 32, 3)],
      [1, at(limb(8.8, 8, 14, 2), 0, -28, 0)],
      [3, at(block(17, 11, 32, 4.5, 2.6), 0, -44, 5)],
      [3, at(ball(5, 0.9, 1, 1.3), 0, -40, 21)],
    ],
  });
  const T = pose({
    g: [[3, disc(46)]],
    k: [
      {
        p: [0, 5.6, 0],
        k: [
          {
            g: [
              [
                0,
                at(
                  spin(
                    [
                      [0, 0],
                      [33, 0],
                      [34, 2],
                      [27, 22],
                      [20, 38],
                      [0, 38],
                    ],
                    180,
                    (r, th, y) => r * (1 + 0.07 * sin(14 * th) * smooth(40, 5, y)),
                  ),
                  0,
                  30,
                  0,
                ),
              ],
              [0, at(ball(23, 1, 1.05, 0.74), 0, 90, 0)],
              [1, at(ball(20.5, 1, 0.95, 0.78), 0, 95, 3.6)],
              [1, at(ball(4.5, 1, 1, 0.7), 0, 99, 19.5)],
              [1, at(torus(19, 2.4, 12, 60), 0, 78, 0, 0, PI / 2)],
              [4, at(torus(19.4, 4.2, 14, 60), 0, 70, 0, 0, PI / 2)],
              [4, at(block(12, 30, 4, 2, 1.4, -0.35), 4, 52, 24, 0, 0.32)],
            ],
          },
          {
            p: [0, 113, 0],
            r: [0, 0.24, 0],
            g: [
              [2, limb(8, 9, 8, 1)],
              [2, at(ball(18.5, 0.95, 1.05, 0.95), 0, 15, 0)],
              [2, at(ball(3.2, 0.9, 1.1, 1), 0, 13, 18)],
              [3, at(ball(2, 1, 1.25, 0.6), -6.5, 17.5, 16.2)],
              [3, at(ball(2, 1, 1.25, 0.6), 6.5, 17.5, 16.2)],
              [3, at(block(8, 2.2, 3, 1, 0.5), -6.7, 22.5, 15.8, 0, 0, -0.16)],
              [3, at(block(8, 2.2, 3, 1, 0.5), 6.7, 22.5, 15.8, 0, 0, 0.16)],
              ...[-1, 1].map((s) => [
                3,
                tube(
                  [
                    [0, 8.5, 17.8],
                    [s * 5, 7.2, 18],
                    [s * 10, 8.2, 15.8],
                    [s * 13.5, 12.5, 14],
                  ],
                  1.9,
                  20,
                ),
              ]),
              ...[0, 1, 2, 3].map((i) => [0, at(torus(16.5 - i * 1.9, 5.2, 14, 60), 0, 26.5 + i * 4.3, -1, 0, PI / 2, i % 2 ? 0.16 : -0.16)]),
              [0, at(ball(13, 1, 0.6, 1), 0, 41, -1)],
              [1, at(ball(4.5, 1, 1.2, 0.6), 0, 32, 20)],
              [1, at(leaf((u, t) => [u * 4.6 * sin(PI * clamp(0.1 + t * 0.82, 0, 1)), 36 + 27 * t, 18 - 12 * t * t], 1.6))],
              [4, at(leaf((u, t) => [u * (5 + 5 * t) + 6 * t, 34 - 40 * t, -16 - 9 * sin(t * 2)], 1.8))],
            ],
          },
          arm(1, A[0], A[1], sword),
          arm(-1, A[2], A[3], shield),
          leg(1, [-0.12, 0.3, 0.12]),
          leg(-1, [0.1, -0.3, -0.12]),
        ],
      },
    ],
  });
  return T.filter((p) => p.g.attributes.position.count > 200);
};
function sampleScene(u, v) {
  /* a moonlit valley, used until the customer adds a photo */
  let l = 0.42 + 0.4 * v - 0.15 * abs(u - 0.5);
  const d = hypot((u - 0.66) * 1.34, v - 0.72);
  l = max(l, 1 - smooth(0.105, 0.115, d), 0.95 - 2.2 * d);
  const hill = (a, f, p, h) => a + h * (0.6 * sin(u * f + p) + 0.4 * sin(u * f * 2.3 + p * 2));
  if (v < hill(0.44, 7, 1, 0.1)) l = 0.47;
  if (v < hill(0.33, 9, 3.4, 0.08)) l = 0.31;
  if (v < hill(0.2, 6, 5, 0.05)) l = 0.12;
  for (const [x, h] of [
    [0.12, 0.5],
    [0.2, 0.4],
    [0.27, 0.3],
    [0.88, 0.34],
    [0.95, 0.46],
  ]) {
    const y = (v - 0.06) / h;
    if (y > 0 && y < 1 && abs(u - x) < (1 - y) * 0.055 * (1 + 0.35 * sin(y * 34))) l = 0.05;
  }
  return clamp(l, 0.04, 1);
}

/** One of the studio's own products, rebuilt for the customer's text, font, photo or pose. */
export function build(id, o = {}) {
  return Object.hasOwn(M, id) ? M[id](o).filter((p) => p.g.attributes.position && p.g.attributes.position.count) : [];
}
/** Parts of a mesh file (lib/shop/mesh.ts describes the format): 0.01 mm integers, Y up. */
export function meshParts(file) {
  return file.parts.map((p) => {
    const g = geo(
      Array.from(new Int16Array(bytes(p.v)), (v) => v / 100),
      Array.from(new Uint16Array(bytes(p.i))),
    );
    if (p.t)
      g.setAttribute(
        'tone',
        new THREE.BufferAttribute(
          Float32Array.from(new Uint8Array(bytes(p.t)), (v) => v / 255),
          1,
        ),
      );
    return { g, c: p.c };
  });
}
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;
export const STUDIO_MODELS = Object.keys(M);
export { crease };
