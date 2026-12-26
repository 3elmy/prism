import * as T from "three";
export const pi = Math.PI,
  tau = pi * 2;
export const palettes = [
  [
    "#fff3d9",
    "#f8b9a7",
    "#e4766b",
    "#51b6ac",
    "#257787",
    "#ffc86e",
    "#774760",
    "#a4e3cf",
    "#c17884",
    "#f69087",
  ],
  [
    "#fff1df",
    "#e6c1df",
    "#ac83bd",
    "#778ebb",
    "#465488",
    "#f5dca5",
    "#423c77",
    "#a6c7e5",
    "#86649e",
    "#f2a0ba",
  ],
  [
    "#f2f1e9",
    "#93aec6",
    "#8275aa",
    "#388c92",
    "#24365c",
    "#edc787",
    "#171e44",
    "#79d7c9",
    "#525581",
    "#e9a881",
  ],
];
export const group = (parent: T.Object3D, x = 0, y = 0, z = 0) => {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
};
export const seed = (n: number) => () => {
  n = (Math.imul(1664525, n) + 1013904223) | 0;
  return (n >>> 0) / 4294967296;
};
const cube = new T.BoxGeometry(),
  gem = new T.OctahedronGeometry(),
  rock = new T.DodecahedronGeometry(),
  ball = new T.SphereGeometry(1, 20, 14);
const cache = new Map<string, T.BufferGeometry>();
function geometry(k: string, fn: () => T.BufferGeometry) {
  if (!cache.has(k)) cache.set(k, fn());
  return cache.get(k)!;
}
export function blend(a: string, b: string, n: number) {
  return "#" + new T.Color(a).lerp(new T.Color(b), n).getHexString();
}
export const stone = new T.MeshLambertMaterial({
  vertexColors: true,
  side: T.DoubleSide,
});
export const light = new T.MeshBasicMaterial({
  vertexColors: true,
  side: T.DoubleSide,
});
// Batch static pieces in local coordinates. Soft lower-edge tint grounds each facade.
export class Model {
  v: number[] = [];
  n: number[] = [];
  c: number[] = [];
  i: number[] = [];
  constructor(
    public parent: T.Object3D,
    public p: string[],
    public mat: T.Material = stone,
  ) {}
  raw(
    g: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    ry = 0,
    rz = 0,
    rx = 0,
    tint = 0,
  ) {
    const pos = g.getAttribute("position"),
      norm = g.getAttribute("normal"),
      q = new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, "YXZ")),
      a = new T.Vector3(),
      c = new T.Color(color),
      shade = new T.Color(this.p[8]),
      size = this.v.length / 3;
    for (let i = 0; i < pos.count; i++) {
      a.fromBufferAttribute(pos, i);
      let f = tint * (0.5 - a.y);
      a.set(a.x * w, a.y * h, a.z * d).applyQuaternion(q);
      this.v.push(x + a.x, y + a.y, z + a.z);
      a.fromBufferAttribute(norm, i);
      a.set(a.x / w, a.y / h, a.z / d)
        .normalize()
        .applyQuaternion(q);
      this.n.push(a.x, a.y, a.z);
      let k = 1 - 0.28 * Math.max(a.x, 0) - 0.16 * Math.max(-a.y, 0);
      this.c.push(
        (c.r * (1 - f) + shade.r * f) * k,
        (c.g * (1 - f) + shade.g * f) * k,
        (c.b * (1 - f) + shade.b * f) * k,
      );
    }
    if (g.index) for (const i of g.index.array) this.i.push(size + i);
    else for (let i = 0; i < pos.count; i++) this.i.push(size + i);
  }
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string,
    ry = 0,
    rz = 0,
    rx = 0,
    tint = 0,
  ) {
    this.raw(cube, x, y, z, w, h, d, c, ry, rz, rx, tint);
  }
  cyl(
    x: number,
    y: number,
    z: number,
    rt: number,
    rb: number,
    h: number,
    c: string,
    s = 24,
    rz = 0,
    rx = 0,
    ry = 0,
  ) {
    const k = rt / rb;
    this.raw(
      geometry("c" + k + "_" + s, () => new T.CylinderGeometry(k, 1, 1, s)),
      x,
      y,
      z,
      rb,
      h,
      rb,
      c,
      ry,
      rz,
      rx,
    );
  }
  jewel(x: number, y: number, z: number, r: number, h: number, c: string) {
    this.raw(gem, x, y, z, r, h, r, c);
  }
  stone(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string,
    a = 0,
  ) {
    this.raw(rock, x, y, z, w, h, d, c, a);
  }
  orb(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string,
  ) {
    this.raw(ball, x, y, z, w, h, d, c);
  }
  ring(
    x: number,
    y: number,
    z: number,
    r: number,
    t: number,
    c: string,
    ry = 0,
    rx = 0,
  ) {
    this.raw(
      geometry("o" + t / r, () => new T.TorusGeometry(1, t / r, 6, 64)),
      x,
      y,
      z,
      r,
      r,
      r,
      c,
      ry,
      0,
      rx,
    );
  }
  line(
    x: number,
    y: number,
    z: number,
    b: number,
    j: number,
    l: number,
    r: number,
    c: string,
  ) {
    let dx = b - x,
      dy = j - y,
      dz = l - z;
    this.cyl(
      (x + b) / 2,
      (y + j) / 2,
      (z + l) / 2,
      r,
      r,
      Math.hypot(dx, dy, dz),
      c,
      6,
      0,
      Math.atan2(Math.hypot(dx, dz), dy),
      Math.atan2(dx, dz),
    );
  }
  finish() {
    let g = new T.BufferGeometry();
    for (let [key, a] of [
      ["position", this.v],
      ["normal", this.n],
      ["color", this.c],
    ] as const)
      g.setAttribute(key, new T.Float32BufferAttribute(a, 3));
    g.setIndex(this.i);
    const o = new T.Mesh(g, this.mat);
    o.castShadow = o.receiveShadow = this.mat === stone;
    this.parent.add(o);
    return o;
  }
  // True masonry arch with a cut-through opening; optional recessed shadow.
  arch(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r: number,
    c: string,
    side = false,
    closed = false,
  ) {
    let [iv, , , , , gold, dark] = this.p;
    const sh = new T.Shape();
    let u = h - r - 0.29;
    sh.moveTo(-w / 2, 0);
    sh.lineTo(-r, 0);
    sh.lineTo(-r, u);
    sh.absarc(0, u, r, pi, 0, true);
    sh.lineTo(r, 0);
    sh.lineTo(w / 2, 0);
    sh.lineTo(w / 2, h);
    sh.lineTo(-w / 2, h);
    sh.closePath();
    let geo = geometry("a" + [w, h, d, r], () =>
      new T.ExtrudeGeometry(sh, {
        depth: d,
        bevelEnabled: false,
        curveSegments: 20,
      }).translate(0, 0, -d / 2),
    );
    this.raw(geo, x, y, z, 1, 1, 1, c, side ? pi / 2 : 0);
    const at = (
      a: number,
      b: number,
      k: number,
      sw: number,
      sy: number,
      sd: number,
      col: string,
    ) =>
      this.box(
        x + (side ? k : a),
        y + b,
        z + (side ? a : k),
        side ? sd : sw,
        sy,
        side ? sw : sd,
        col,
      );
    for (const a of [-1, 1]) {
      at((a * (r + w / 2)) / 2, u, 0, w / 2 - r + 0.07, 0.09, d + 0.09, iv);
      at((a * (r + w / 2)) / 2, 0.11, 0, w / 2 - r + 0.08, 0.2, d + 0.1, iv);
    }
    if (closed) at(0, h * 0.5, d * 0.28, 2 * r + 0.02, h, 0.06, dark);
    at(0, h - 0.035, 0, w + 0.1, 0.08, d + 0.1, iv);
    at(0, h - 0.135, 0, w + 0.04, 0.035, d + 0.05, gold);
  }
  window(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    side = false,
    c = this.p[6],
  ) {
    this.box(x, y + h / 2, z, side ? 0.025 : 2 * r, h, side ? 2 * r : 0.025, c);
    this.cyl(
      x,
      y + h,
      z,
      r,
      r,
      0.026,
      c,
      20,
      side ? pi / 2 : 0,
      side ? 0 : pi / 2,
    );
    this.box(
      x,
      y - 0.032,
      z,
      side ? 0.09 : 2 * r + 0.09,
      0.06,
      side ? 2 * r + 0.09 : 0.09,
      this.p[0],
    );
  }
  // y is always the walkable surface.
  base(
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    h: number,
    c = this.p[1],
    float = true,
  ) {
    const [iv, pink, red, mint, teal, gold, , , sh] = this.p;
    this.box(x, y - h / 2 - 0.09, z, w - 0.15, h, d - 0.15, c, 0, 0, 0, 0.48);
    this.box(x, y - 0.28, z, w - 0.06, 0.14, d - 0.06, blend(c, sh, 0.4));
    this.box(x, y - 0.18, z, w + 0.02, 0.12, d + 0.02, iv);
    this.box(x, y - 0.117, z, w + 0.04, 0.04, d + 0.04, gold);
    this.box(x, y - 0.05, z, w + 0.1, 0.103, d + 0.1, iv);
    if (float) {
      this.box(x, y - h, z, w + 0.02, 0.16, d + 0.02, iv);
      this.box(x, y - h - 0.14, z, w - 0.13, 0.13, d - 0.13, red);
      this.box(x, y - h - 0.3, z, w * 0.81, 0.21, d * 0.81, sh);
      let rand = seed(Math.floor((x + 6) * 567 + z * 382));
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          let ext =
            (0.28 + rand() * 0.76) * Math.min(w, d) * (i || j ? 0.53 : 1);
          this.box(
            x + i * w * 0.253,
            y - h - 0.37 - ext / 2,
            z + j * d * 0.253,
            w * 0.246,
            ext,
            d * 0.246,
            [sh, red, teal, pink][Math.floor(rand() * 4)],
            0,
            0,
            0,
            0.55,
          );
        }
    }
  }
  stairs(
    x: number,
    y: number,
    z: number,
    dx: number,
    dz: number,
    h: number,
    w = 1.4,
    n = 12,
  ) {
    let [iv, pink, red] = this.p;
    for (let i = 0; i < n; i++) {
      let t = (i + 0.5) / n;
      let a = x + dx * t,
        b = z + dz * t,
        ht = y + (h * (i + 1)) / n;
      this.box(
        a,
        ht - 0.247,
        b,
        dx ? Math.abs(dx / n) + 0.008 : w,
        0.49,
        dz ? Math.abs(dz / n) + 0.008 : w,
        pink,
      );
      this.box(
        a,
        ht - 0.039,
        b,
        dx ? Math.abs(dx / n) + 0.03 : w + 0.03,
        0.078,
        dz ? Math.abs(dz / n) + 0.03 : w + 0.03,
        iv,
      );
    }
  }
  roof(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    c = this.p[3],
    s = 4,
  ) {
    const [iv, , red, mint, teal, gold] = this.p;
    let b = w / (2 * Math.cos(pi / s));
    this.cyl(x, y - 0.09, z, b, b * 0.89, 0.17, teal, s, 0, 0, pi / s);
    this.cyl(x, y, z, b * 1.02, b * 1.02, 0.055, gold, s, 0, 0, pi / s);
    let last = 1;
    for (let i = 1; i <= 7; i++) {
      let t = i / 7,
        r = 0.05 + 0.95 * Math.pow(1 - t, 1.65);
      this.cyl(
        x,
        y + (t - 0.5 / 7) * h,
        z,
        b * r,
        b * last,
        h / 7 + 0.004,
        blend(c, iv, t * 0.19),
        s,
        0,
        0,
        pi / s,
      );
      for (let j = 0; j < s; j++) {
        let a = ((j + 0.5) * tau) / s;
        this.line(
          x + b * last * Math.sin(a),
          y + (t - 1 / 7) * h + 0.014,
          z + b * last * Math.cos(a),
          x + b * r * Math.sin(a),
          y + t * h + 0.014,
          z + b * r * Math.cos(a),
          0.019,
          gold,
        );
      }
      last = r;
    }
    this.cyl(x, y + h + 0.19, z, 0.012, 0.065, 0.57, gold, 8);
    this.orb(x, y + h + 0.08, z, 0.106, 0.106, 0.106, gold);
    this.jewel(x, y + h + 0.48, z, 0.068, 0.14, gold);
  }
  tower(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    c = this.p[1],
    roof = this.p[3],
    s = 4,
  ) {
    let [iv, , red, mint, teal, gold, dark] = this.p;
    this.box(x, y + h / 2, z, w, h, w, c, 0, 0, 0, 0.37);
    for (let side of [false, true]) {
      for (let j of [-1, 0, 1]) {
        let a = j * w * 0.255;
        this.window(
          x + (side ? w / 2 : a),
          y + h * 0.48,
          z + (side ? a : w / 2),
          w * 0.056,
          h * 0.28,
          side,
        );
      }
      for (let j of [-1, 1])
        this.box(
          x + (side ? w / 2 : w * 0.45 * j),
          y + h / 2,
          z + (side ? w * 0.45 * j : w / 2),
          side ? 0.04 : 0.08,
          h,
          side ? 0.08 : 0.04,
          iv,
        );
    }
    this.box(x, y + 0.12, z, w + 0.12, 0.24, w + 0.12, iv);
    this.box(x, y + h - 0.15, z, w + 0.11, 0.18, w + 0.11, iv);
    this.box(x, y + h, z, w + 0.21, 0.12, w + 0.21, gold);
    this.roof(x, y + h + 0.16, z, w * 1.32, w * 0.8, roof, s);
  }
  pine(x: number, y: number, z: number, h: number, c = this.p[3]) {
    this.cyl(x, y + 0.17 * h, z, 0.036, 0.05, 0.34 * h, this.p[6], 6);
    this.stone(x, y + 0.62 * h, z, h * 0.21, h * 0.55, h * 0.21, c);
    this.stone(
      x,
      y + 0.78 * h,
      z,
      h * 0.16,
      h * 0.42,
      h * 0.16,
      blend(c, this.p[7], 0.4),
      1,
    );
  }
  sakura(x: number, y: number, z: number, h: number) {
    let rand = seed(2842),
      [iv, pink, red, , , , dk, , , bud] = this.p;
    this.line(x, y, z, x - 0.09 * h, y + 0.63 * h, z, 0.053 * h, dk);
    for (let i = 0; i < 9; i++) {
      let a = i * 2.4,
        r = 0.12 + rand() * 0.31,
        dx = Math.sin(a) * r,
        dz = Math.cos(a) * r,
        dy = 0.75 + rand() * 0.35 - r * 0.52;
      this.line(
        x - 0.04 * h,
        y + 0.28 * h,
        z,
        x + dx * h,
        y + dy * h,
        z + dz * h,
        h * 0.024,
        dk,
      );
      this.stone(
        x + dx * h,
        y + dy * h,
        z + dz * h,
        0.28 * h,
        0.215 * h,
        0.25 * h,
        [red, bud, pink, bud][i % 4],
        a,
      );
      this.stone(
        x + dx * h,
        y + (dy + 0.11) * h,
        z + dz * h,
        0.24 * h,
        0.155 * h,
        0.2 * h,
        blend(bud, iv, rand() * 0.52),
        a,
      );
    }
  }
  post(x: number, y: number, z: number, h = 0.55) {
    let [iv, , red, , , gold] = this.p;
    this.box(x, y + h / 2, z, 0.18, h, 0.18, red);
    this.box(x, y + h, z, 0.23, 0.09, 0.23, iv);
    this.jewel(x, y + h + 0.14, z, 0.073, 0.113, gold);
  }
}
