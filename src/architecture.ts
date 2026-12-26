import * as T from "three";
import { Model, blend, light, pi, tau, group, seed } from "./art";
import { flag, fall, Tick } from "./island";
import { atlas, hues, xyz, Point } from "./atlas";

export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export function softShadow(
  parent: T.Group,
  x: number,
  y: number,
  z: number,
  size: number,
  opacity = 0.28,
) {
  const vertices: number[] = [],
    colors: number[] = [],
    index: number[] = [];
  for (let k = 0; k <= 4; k++)
    for (let i = 0; i < 24; i++) {
      let a = (i * tau) / 24;
      vertices.push(
        (Math.cos(a) * size * k) / 4,
        0.009,
        (Math.sin(a) * size * k) / 4,
      );
      colors.push(0.095, 0.037, 0.116, opacity * (1 - k / 4) ** 1.6);
      if (k) {
        let b = (k - 1) * 24 + i,
          j = (k - 1) * 24 + ((i + 1) % 24);
        index.push(b, j, b + 24, b + 24, j, j + 24);
      }
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 4));
  geo.setIndex(index);
  let o = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({
      side: T.DoubleSide,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
    }),
  );
  o.position.set(x, y, z);
  parent.add(o);
  return o;
}
export function moon(
  m: Model,
  x: number,
  y: number,
  z: number,
  r: number,
  turn = pi / 4,
) {
  const [iv, , , , teal, gold] = m.p;
  m.ring(x, y, z, r, 0.046, gold, turn);
  m.ring(x, y, z, r * 0.922, 0.019, iv, turn);
  for (let i = 0; i < 24; i++) {
    let a = (i * tau) / 24,
      dx = Math.cos(turn) * Math.sin(a),
      dz = -Math.sin(turn) * Math.sin(a);
    if (i % 3 === 0)
      m.jewel(x + dx * r, y + Math.cos(a) * r, z + dz * r, 0.066, 0.125, gold);
    else
      m.line(
        x + dx * r * 0.92,
        y + Math.cos(a) * r * 0.92,
        z + dz * r * 0.92,
        x + dx * r,
        y + Math.cos(a) * r,
        z + dz * r,
        0.014,
        gold,
      );
  }
}
function dome(m: Model, x: number, y: number, z: number, r: number, c: string) {
  let [iv, , , , teal, gold] = m.p;
  m.cyl(x, y, z, 1.04 * r, r, 0.16, gold, 24);
  m.cyl(x, y + 0.11, z, r, r, 0.12, teal, 24);
  m.orb(x, y + 0.17, z, r, r * 0.99, r, c);
  for (let j = 0; j < 12; j++) {
    let u = Math.cos((j * pi) / 6),
      v = Math.sin((j * pi) / 6);
    for (let k = 0; k < 8; k++) {
      let a = (k * pi) / 16,
        b = a + pi / 16;
      m.line(
        x + r * u * Math.cos(a),
        y + 0.17 + r * Math.sin(a),
        z + r * v * Math.cos(a),
        x + r * u * Math.cos(b),
        y + 0.17 + r * Math.sin(b),
        z + r * v * Math.cos(b),
        0.013,
        gold,
      );
    }
  }
  m.cyl(x, y + r + 0.36, z, 0.01, 0.094, 0.56, gold, 8);
  m.jewel(x, y + r + 0.58, z, 0.094, 0.153, gold);
}
function chain(m: Model, x: number, y: number, z: number, h: number) {
  m.line(x, y, z, x, y - h, z, 0.013, m.p[5]);
  m.jewel(x, y - h, z, 0.08, 0.185, m.p[5]);
  m.jewel(x, y - h - 0.29, z, 0.036, 0.058, m.p[0]);
}
export function terrace(m: Model, w: number, h: number, i: number, l: number) {
  const [iv, pink, red, mint, teal, gold, dk, sea, shade] = m.p;
  const round = l === 9 || l === 5 || (l === 10 && i === 4);
  let color = (l + i) % 3 === 0 ? iv : i % 2 ? pink : blend(pink, red, 0.31);
  if (round) {
    const r = w * 0.62;
    m.cyl(0, -h / 2, 0, r * 0.89, r * 0.82, h, color, 12);
    for (let [y, rad, t, c] of [
      [-0.21, 1, 0.21, teal],
      [-0.11, 1.04, 0.076, gold],
      [-0.045, 1.02, 0.09, iv],
      [-h, 0.916, 0.16, gold],
      [-h - 0.15, 0.83, 0.15, teal],
    ] as const)
      m.cyl(0, y, 0, r * rad, r * rad, t, c, 12);
    m.cyl(0, -h - 0.61, 0, r * 0.81, 0.08, 0.88, shade, 12);
    chain(m, 0, -h - 1, 0, 0.63);
    for (let n = 0; n < 12; n++) {
      let a = ((n + 0.5) * pi) / 6;
      m.box(
        0.828 * r * Math.sin(a),
        -h * 0.55,
        0.828 * r * Math.cos(a),
        0.062,
        h * 0.78,
        0.053,
        gold,
        a,
      );
    }
  } else {
    m.base(0, 0, 0, w, w, h, color, false);
    m.box(0, -h, 0, w, 0.125, w, iv);
    m.box(0, -h - 0.1, 0, w - 0.07, 0.09, w - 0.07, gold);
    m.box(0, -h - 0.23, 0, w * 0.85, 0.21, w * 0.85, shade);
    m.cyl(0, -h - 0.53, 0, w * 0.59, w * 0.36, 0.43, shade, 4, 0, 0, pi / 4);
    m.cyl(0, -h - 0.95, 0, w * 0.35, 0.045, 0.43, teal, 4, 0, 0, pi / 4);
    chain(m, 0, -h - 1.05, 0, 0.48 + (i % 3) * 0.32);
    for (let side of [false, true]) {
      let off = w / 2 - 0.07;
      for (let j of [-1, 0, 1]) {
        let a = j * w * 0.245;
        m.window(
          side ? off : a,
          -h + 0.22,
          side ? a : off,
          0.082,
          Math.max(0.12, h - 0.83),
          side,
          dk,
        );
        if (l >= 8 && j === 0)
          m.box(
            side ? off + 0.02 : a,
            -h * 0.61,
            side ? a : off + 0.02,
            side ? 0.034 : 0.084,
            0.3,
            side ? 0.084 : 0.034,
            gold,
          );
      }
      for (let j of [-1, 1])
        m.box(
          side ? off : off * 0.86 * j,
          -h * 0.55,
          side ? off * 0.86 * j : off,
          side ? 0.046 : 0.056,
          h - 0.37,
          side ? 0.056 : 0.046,
          iv,
        );
    }
  }
  // Petal inlays are embedded in the landing.
  m.cyl(0, 0.011, 0, 0.62, 0.62, 0.025, gold, l === 6 ? 4 : 32);
  m.cyl(0, 0.028, 0, 0.57, 0.57, 0.017, iv, l === 6 ? 4 : 32);
  for (let j = 0; j < 4; j++) {
    const a = (j * pi) / 2;
    m.box(
      0.424 * Math.sin(a),
      0.042,
      0.424 * Math.cos(a),
      0.092,
      0.012,
      0.092,
      mint,
      pi / 4,
    );
  }
}
export function shrine(g: T.Group, p: string[], i: number, l: number) {
  const [iv, pink, red, mint, teal, gold, dk, sea] = p;
  let m = new Model(g, p);
  m.cyl(0, -0.15, 0, 0.795, 0.678, 0.29, i % 2 ? pink : iv, 8);
  m.cyl(0, -0.26, 0, 0.77, 0.77, 0.07, gold, 8);
  m.cyl(0, -0.64, 0, 0.665, 0.42, 0.72, teal, 8);
  m.cyl(0, -1.02, 0, 0.5, 0.5, 0.084, gold, 8);
  m.cyl(0, -1.29, 0, 0.45, 0.02, 0.49, mint, 8);
  m.cyl(0, 0.024, 0, 0.544, 0.574, 0.09, gold, 8);
  m.cyl(0, 0.109, 0, 0.49, 0.49, 0.1, iv, 8);
  chain(m, 0, -1.5, 0, 0.72 + 0.22 * (i % 3));
  for (let j = 0; j < 8; j++) {
    let a = (tau * j) / 8;
    m.line(
      0.66 * Math.cos(a),
      -0.3,
      0.66 * Math.sin(a),
      0.42 * Math.cos(a),
      -0.98,
      0.42 * Math.sin(a),
      0.019,
      iv,
    );
  }
  m.finish();
  let lamp = group(g, 0, 0.15, 0),
    b = new Model(lamp, p);
  b.cyl(0, 0.24, 0, 0.16, 0.36, 0.48, teal, 8);
  b.cyl(0, 0.51, 0, 0.38, 0.29, 0.14, gold, 8);
  for (let a of [-1, 1])
    for (let k of [-1, 1])
      b.cyl(a * 0.206, 0.89, k * 0.206, 0.024, 0.024, 0.67, iv, 6);
  b.roof(0, 1.36, 0, 0.84, 0.41, i % 2 ? mint : red, l % 2 ? 4 : 8);
  b.finish();
  let lit = group(g),
    o = new Model(lit, p, light);
  o.jewel(0, 0, 0, 0.18, 0.31, "#fff6b2");
  o.ring(0, 0, 0, 0.36, 0.018, "#fff5bb", pi / 4);
  o.finish();
  return { lamp, lit };
}
// Each relic is also built at small scale in the final city.
export function relic(
  g: T.Group,
  p: string[],
  l: number,
  ticks: Tick[],
  mini = false,
) {
  let m = new Model(g, p),
    [iv, pink, red, mint, teal, gold, dk, sea] = p;
  if (l === 1) {
    m.arch(0, 0, 0, 2.08, 1.9, 1.71, 0.66, iv);
    m.roof(0, 2.06, 0, 2.74, 1.34, mint);
    m.tower(0, 2.41, 0, 1.15, 1.06, pink, teal);
    m.jewel(0, 1.01, 0.1, 0.19, 0.41, gold);
  } else if (l === 2) {
    for (let j of [-1, 1]) {
      m.cyl(j * 1.01, 1.44, 0, 0.13, 0.21, 2.88, red, 8);
      for (let y of [0.17, 1.81, 2.27])
        m.cyl(j * 1.01, y, 0, 0.235, 0.235, 0.077, gold, 8);
    }
    m.box(0, 1.98, 0, 2.76, 0.13, 0.37, teal);
    m.box(0, 2.57, 0, 3.11, 0.24, 0.64, red);
    for (let i of [-1, 1])
      m.box(i * 1.57, 2.63, 0, 0.64, 0.21, 0.69, teal, 0, i * 0.21);
    m.box(0, 2.76, 0, 3.14, 0.15, 0.7, teal);
    m.box(0, 2.25, 0, 0.43, 0.7, 0.39, gold);
    chain(m, 0.4, 2.1, 0, 0.84);
    chain(m, -0.4, 2.1, 0, 0.84);
  } else if (l === 3) {
    m.tower(0, 0, 0, 2.17, 1.61, iv, red, 8);
    m.tower(0, 2.04, 0, 1.44, 1.16, pink, teal, 4);
    m.tower(0, 3.55, 0, 0.935, 0.78, iv, mint, 8);
  } else if (l === 4) {
    m.arch(0, 0, 0, 3.82, 2.97, 1.02, 1.46, iv);
    m.arch(0, 0, -1.18, 3.46, 2.54, 0.64, 1.33, mint);
    m.sakura(-0.32, 0, -0.08, 1.79);
    m.pine(0.85, 0, 0.12, 1.13, teal);
    m.box(0, 3.13, 0, 4.18, 0.24, 1.27, red);
    for (let j of [-1, 1]) m.post(j * 1.82, 3.26, 0, 0.32);
  } else if (l === 5) {
    m.cyl(0, 1.38, 0, 0.94, 0.94, 2.76, iv, 16);
    for (let i = 0; i < 16; i++) {
      let a = (i * pi) / 8;
      m.box(
        0.934 * Math.sin(a),
        1.49,
        0.934 * Math.cos(a),
        0.126,
        1.94,
        0.066,
        teal,
        a,
      );
    }
    for (let h of [0.28, 2.45]) m.cyl(0, h, 0, 1.057, 1.057, 0.105, gold, 16);
    dome(m, 0, 2.74, 0, 1.1, mint);
    moon(m, 0, 2.17, 0, 1.61);
  } else if (l === 6) {
    for (let j = 0; j < 4; j++) {
      let x = j === 0 || j === 3 ? -1.32 : 1.32,
        z = j < 2 ? -1.32 : 1.32;
      let dx = j === 0 ? 2.64 : j === 2 ? -2.64 : 0,
        dz = j === 1 ? 2.64 : j === 3 ? -2.64 : 0;
      m.arch(
        x + dx / 2,
        -0.92,
        z + dz / 2,
        2.65,
        0.92 + 0.37 * j + 1,
        0.85,
        0.916,
        iv,
        !!dz,
      );
      m.stairs(x, 1 + 0.37 * j, z, dx, dz, 0.37, 0.91, 6);
    }
  } else if (l === 7) {
    m.arch(0, 0, 0, 4.05, 3.91, 1.54, 1.46, pink);
    for (let j of [-1, 1]) {
      m.tower(j * 1.82, 0, 0, 0.93, 4.06, iv, teal, 4);
      m.post(j * 1.2, 3.91, 0, 0.31);
    }
    moon(m, 0, 2.3, 0.84, 1.43, 0);
    m.jewel(0, 2.32, 0.94, 0.285, 0.7, gold);
  } else if (l === 8) {
    for (let i = 0; i < 3; i++) {
      const r = 1.73 - i * 0.23;
      m.cyl(0, 0.14 + i * 1.34, 0, r, r, 0.265, teal, 8);
      m.cyl(0, 0.28 + i * 1.34, 0, r, r, 0.05, gold, 8);
      for (let j = 0; j < 8; j++)
        m.cyl(
          0.82 * r * Math.sin((j * pi) / 4),
          0.85 + i * 1.34,
          0.82 * r * Math.cos((j * pi) / 4),
          0.076,
          0.116,
          1.13,
          iv,
          8,
        );
    }
    m.roof(0, 4.2, 0, 2.97, 1.29, mint, 8);
    m.jewel(0, 2.15, 0, 0.43, 1.65, gold);
  } else if (l === 9) {
    moon(m, 0, 1.83, 0, 1.85);
    m.ring(0, 1.83, 0, 1.57, 0.046, mint, pi / 4, 0.76);
    m.jewel(0, 1.83, 0, 0.39, 0.88, sea);
    let gears = group(g, 0, 1.83, 0),
      a = new Model(gears, p);
    moon(a, 0, 0, 0, 1.27, 0);
    a.ring(0, 0, 0, 1.5, 0.026, gold, 0.34, 0.06);
    a.finish();
    ticks.push((t) => (gears.rotation.y = t * 0.36));
  } else {
    m.tower(0, 0, 0, 1.84, 1.97, iv, teal, 8);
    m.tower(0, 2.49, 0, 1.06, 0.95, pink, mint, 8);
    moon(m, 0, 2.77, 0, 2.14);
    m.ring(0, 2.72, 0, 1.89, 0.037, gold, -pi / 4, 0.68);
  }
  m.finish();
  if (!mini) softShadow(g, 0, 0, 0, 1.59, 0.43);
}
export function landscape(
  root: T.Group,
  p: string[],
  ticks: Tick[],
  l: number,
) {
  const m = new Model(root, p),
    [iv, pink, red, mint, teal, gold, dk, sea, shade, bud] = p,
    rand = seed(l * 491);
  let builds: T.Group[] = [],
    city: T.Group[] = [],
    lamps: T.Group[] = [];
  function landmark(
    x: number,
    z: number,
    y: number,
    s: number,
    kind = l,
    angle = 0,
  ) {
    const g = group(root, x, y, z);
    g.scale.setScalar(s);
    g.rotation.y = angle;
    let a = new Model(g, p);
    let w = kind === 4 || kind === 7 ? 4.27 : kind === 6 ? 3.5 : 2.68;
    a.base(0, 0, 0, w, 2.52, Math.max(1.42, (y + 3.32) / s), pink);
    for (let i of [-1, 0, 1])
      a.window(w / 2 - 0.068, -1.13, i * 0.47, 0.098, 0.54, true);
    a.finish();
    relic(g, p, kind, ticks);
    builds.push(g);
    return g;
  }
  function grove(
    x: number,
    z: number,
    y: number,
    w: number = 1.95,
    h: number = 1.7,
    ever = false,
  ) {
    m.base(x, y, z, w, w * 0.91, h);
    if (ever) {
      m.pine(x - 0.19, y, z, 1.61, teal);
      m.pine(x + 0.34, y, z + 0.14, 1.03, mint);
    } else m.sakura(x, y, z, w * 0.86);
    softShadow(root, x, y, z, w * 0.41);
  }
  function pool(
    x: number,
    z: number,
    y: number,
    w: number,
    d: number,
    side = false,
  ) {
    m.base(x, y, z, w, d, 1.02, iv);
    m.box(x, y + 0.014, z, w - 0.32, 0.04, d - 0.32, sea);
    for (let i = 0; i < 7; i++)
      m.box(
        x + (rand() - 0.5) * (w - 0.86),
        y + 0.043,
        z + (rand() - 0.5) * (d - 0.44),
        0.23 + rand() * 0.29,
        0.012,
        0.022,
        iv,
      );
    const u = side ? x + w / 2 : x,
      b = side ? z : z + d / 2;
    m.box(u, y + 0.026, b, side ? 0.41 : 1.17, 0.054, side ? 1.17 : 0.41, sea);
    fall(
      root,
      p,
      ticks,
      u + (side ? 0.11 : 0),
      y + 0.031,
      b + (side ? 0 : 0.11),
      1.16,
      5.97,
      side,
    );
  }
  switch (l) {
    case 1:
      landmark(-3.29, -2.02, 0.89, 0.98);
      m.arch(-1.38, -2.76, 0.2, 3.13, 2.01, 1.13, 1.07, pink);
      grove(-1.72, 1.82, -0.31, 1.77);
      pool(2.53, 2.57, -0.7, 2.59, 2.52);
      grove(4.97, 0.11, -0.17, 1.53, 1.98, true);
      grove(1.03, -1.47, 0.45, 1.56, 1.99);
      flag(root, p, ticks, -3.72, 0.74, -2.95, 2.92, -2.03);
      break;
    case 2:
      landmark(-4.07, -2.7, 1.04, 0.93, 2, pi / 4 - 0.16);
      landmark(0.33, -4.86, 0.43, 0.68, 2, pi / 4 - 0.16);
      m.arch(-0.53, -2.17, 1.8, 3.51, 1.52, 1.07, 1.09, iv);
      grove(-2.98, 4.08, -0.72);
      pool(2.73, -0.06, -1.77, 2.2, 1.63, true);
      m.arch(-2.97, -2.4, -2.61, 2.31, 2.41, 1.4, 0.82, pink, true);
      flag(root, p, ticks, 4.92, 1.4, -1.1, 2.13);
      break;
    case 3:
      landmark(-0.24, -3.25, 1.17, 0.83);
      landmark(2.39, -3.11, 0.43, 0.58);
      landmark(-2.49, -3.18, 0.89, 0.57);
      m.arch(0.99, -2, -0.63, 3.54, 2.57, 1.72, 1.16, pink);
      grove(-2.48, 0.89, -0.44, 2.23);
      pool(4.59, -0.21, -0.67, 1.91, 2.09, true);
      flag(root, p, ticks, 1.01, 1.2, -3.5, 3.41);
      break;
    case 4:
      landmark(0.01, -3.86, 0.5, 0.94, 4, pi / 4 + 0.12);
      pool(-3.58, 1.92, -0.81, 2.34, 2.04);
      grove(3.48, 2.81, -0.79, 2.14);
      grove(-0.32, 1.17, -1.14, 1.69, 1.71, true);
      m.arch(2.5, -2.71, -1.58, 2.99, 2.56, 1, 0.94, iv, true);
      flag(root, p, ticks, -4.92, -0.21, 1.01, 2.01, -2);
      break;
    case 5:
      landmark(-3.36, -2.18, 1.05, 0.92);
      landmark(1.41, -3.88, 0.88, 0.94);
      pool(-0.78, -2.92, -0.38, 2.42, 1.98);
      for (let i = 0; i < 3; i++)
        m.arch(-1.83 + 1.36 * i, -2.28, -2.66, 1.36, 2.46, 0.86, 0.52, pink);
      flag(root, p, ticks, 2.21, 0.88, -4.71, 2.46);
      break;
    case 6:
      landmark(-1.25, -0.03, 0.47, 0.68);
      for (let j = 0; j < 3; j++)
        m.arch(
          3.77,
          -2.36,
          -2.11 + j * 1.49,
          1.49,
          2.72 + 0.61 * j,
          1.27,
          0.55,
          pink,
          true,
        );
      m.stairs(3.77, 0.36, -2.86, 0, 4.47, 1.82, 1.24, 12);
      m.stairs(-3.55, -1.51, 2.16, 4.82, 0, 1.42, 1.23, 14);
      m.stairs(1.27, -0.09, 2.16, 0, 4.18, 1.28, 1.23, 12);
      grove(-5.03, 2.17, -0.91, 1.46, 1.36, true);
      break;
    case 7:
      landmark(-2.5, -4.94, -0.74, 0.967, 7, pi / 4);
      for (let j of [-1, 1]) {
        pool(j * 3.82, 2.15, -1.32, 1.94, 2.11);
        m.arch(j * 3.47, -2.66, -2.56, 2.09, 2.89, 1.14, 0.7, iv, true);
      }
      break;
    case 8:
      landmark(0.63, -0.16, 0.49, 0.94);
      landmark(-3.79, -3.54, -0.15, 0.48);
      grove(3.1, 3.88, -1.36, 1.59, 1.66, true);
      pool(-4.41, 0.47, -0.78, 1.76, 2.03);
      m.arch(-0.86, -2, -2.38, 3.52, 1.91, 1.6, 1.19, teal);
      break;
    case 9:
      landmark(-3.82, -1.85, 0.97, 0.99);
      landmark(3.75, -0.72, 0.87, 0.98);
      moon(m, 0, 2.1, -0.52, 2.42);
      pool(0.01, 0.87, -0.89, 1.59, 2.07);
      break;
    case 10:
      for (let i = 0; i < 9; i++) {
        const u = (i * tau) / 9 + 0.37,
          sub = hues(i + 1),
          g = group(root, Math.cos(u) * 8.34, -4, Math.sin(u) * 8.34);
        const a = new Model(g, sub);
        a.base(0, 0, 0, 2.24, 2.24, 1.48, sub[1]);
        a.finish();
        const monument = group(g);
        monument.scale.setScalar(
          [0.63, 0.8, 0.63, 0.54, 0.71, 0.65, 0.54, 0.62, 0.76][i],
        );
        relic(monument, sub, i + 1, ticks, true);
        const halo = group(g, 0, 1.65, 0),
          c = new Model(halo, p, light);
        c.ring(0, 0, 0, 1.4, 0.026, "#fff6b5", pi / 4);
        c.jewel(0, 1.43, 0, 0.09, 0.21, "#ffeda7");
        c.finish();
        city.push(g);
        lamps.push(halo);
      }
      landmark(-2.49, -2.28, 0.41, 0.77, 10);
      break;
  }
  for (let i = 0; i < 26; i++) {
    const x = (rand() > 0.5 ? 1 : -1) * (4 + rand() * 3),
      z = rand() * 7 - 3,
      w = 0.025 + rand() * 0.122;
    m.box(
      x,
      rand() * 3.1 - 3.54,
      z,
      w,
      w * 1.44,
      w,
      i % 3 ? pink : gold,
      rand(),
    );
  }
  if (l === 1 || l === 2 || l === 4) {
    const x = l === 1 ? 2.51 : l === 2 ? -3 : 3.4,
      z = l === 1 ? 2.66 : l === 2 ? 4.08 : 2.95;
    for (let i = 0; i < 9; i++) {
      const a = (i * tau) / 9;
      chain(
        m,
        x + 0.89 * Math.sin(a),
        -1.87,
        z + 0.87 * Math.cos(a),
        0.65 + rand() * 1.38,
      );
    }
  }
  m.finish();
  return { builds, city, lamps };
}
