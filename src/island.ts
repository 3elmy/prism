import * as T from "three";
import { Model, pi, tau, light, group, seed, blend } from "./art";
export type Tick = (time: number, dt: number) => void;
export function flag(
  parent: T.Group,
  p: string[],
  ticks: Tick[],
  x: number,
  y: number,
  z: number,
  h: number,
  len = 1.65,
) {
  let m = new Model(parent, p);
  m.cyl(x, y + h / 2, z, 0.017, 0.026, h, p[5], 7);
  m.jewel(x, y + h, z, 0.055, 0.13, p[5]);
  m.finish();
  let g = new T.PlaneGeometry(len, 0.33, 18, 2),
    a = g.attributes.position;
  const o = new T.Mesh(
    g,
    new T.MeshBasicMaterial({ side: T.DoubleSide, color: p[2] }),
  );
  o.position.set(x, y + h - 0.22, z);
  parent.add(o);
  ticks.push((t) => {
    for (let i = 0; i < a.count; i++) {
      let u = (i % 19) / 18;
      a.setXYZ(
        i,
        len * u,
        (1 - Math.floor(i / 19)) * 0.17 * (1 - u * 0.48) +
          0.16 * u * Math.sin(u * 7 - t * 2 + x) -
          0.16 * u,
        0.32 * u * Math.sin(5 * u - t * 1.8),
      );
    }
    a.needsUpdate = true;
  });
}
export function fall(
  parent: T.Group,
  p: string[],
  ticks: Tick[],
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  side = false,
) {
  let g = group(parent, x, y, z);
  if (side) g.rotation.y = pi / 2;
  const rand = seed(574);
  for (let i = 0; i < 9; i++) {
    let geo = new T.PlaneGeometry(w / 9 + 0.007, h),
      c = new T.Color([p[7], "#c5f8ef", "#78d5d3"][i % 3]);
    geo.setAttribute(
      "color",
      new T.Float32BufferAttribute(
        [0, 1, 2, 3].flatMap((j) => [c.r, c.g, c.b, j < 2 ? 0.92 : 0]),
        4,
      ),
    );
    let o = new T.Mesh(
      geo,
      new T.MeshBasicMaterial({
        side: T.DoubleSide,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
      }),
    );
    o.position.set(((i - 4) * w) / 9, -h / 2 + rand() * 0.08, rand() * 0.025);
    g.add(o);
  }
  for (let i = 0; i < 12; i++) {
    let o = new T.Mesh(
      new T.PlaneGeometry(0.018, 0.14 + rand() * 0.8),
      new T.MeshBasicMaterial({
        color: "#fffdee",
        transparent: true,
        side: T.DoubleSide,
      }),
    );
    let j = rand();
    o.position.set((rand() - 0.5) * w, 0, 0.04);
    g.add(o);
    ticks.push((t) => {
      let n = (t * 0.55 + j) % 1;
      o.position.y = -n * h - 0.5;
      o.material.opacity = (1 - n) * 0.86;
    });
  }
}
export function hero(parent: T.Group, p: string[], ticks: Tick[]) {
  let root = group(parent),
    body = group(root),
    hd = group(body, 0, 0.69, 0),
    iv = "#fff9df",
    dk = "#26223e",
    gold = "#ffb640";
  let m = new Model(body, p);
  m.cyl(0, 0.35, 0, 0.127, 0.26, 0.42, iv, 12);
  m.cyl(0, 0.164, 0, 0.254, 0.265, 0.035, gold, 12);
  m.cyl(0, 0.49, 0, 0.145, 0.247, 0.14, "#ef7660", 14);
  m.jewel(0, 0.425, 0.25, 0.04, 0.07, gold);
  m.orb(-0.245, 0.36, -0.088, 0.091, 0.137, 0.09, gold);
  m.ring(-0.245, 0.47, -0.088, 0.062, 0.014, dk);
  m.cyl(-0.245, 0.235, -0.088, 0.106, 0.036, 0.063, dk, 6);
  m.finish();
  let face = new Model(hd, p);
  face.orb(0, 0, 0, 0.255, 0.26, 0.24, iv);
  face.orb(0, -0.026, 0.093, 0.218, 0.207, 0.187, dk);
  face.ring(0, 0.28, 0, 0.212, 0.025, gold, 0, pi / 2 + 0.13);
  face.jewel(0, 0.26, 0.2, 0.048, 0.08, gold);
  face.finish();
  let eyes = new Model(hd, p, light);
  for (let i of [-1, 1])
    eyes.orb(0.075 * i, -0.035, 0.273, 0.019, 0.035, 0.014, "#fff8bd");
  eyes.finish();
  let feet = [-1, 1].map((i) => {
    let m = new Model(root, p);
    m.orb(i * 0.08, 0.097, 0, 0.057, 0.1, 0.07, dk);
    return m.finish();
  });
  let state = { root, walking: false, lit: 0 };
  let lantern = new Model(body, p, light);
  lantern.jewel(-0.245, 0.36, -0.05, 0.11, 0.13, "#fff692");
  let lamp = lantern.finish();
  ticks.push((t) => {
    let w = state.walking ? 1 : 0;
    body.position.y =
      0.014 * Math.sin(t * 2) + w * 0.05 * Math.abs(Math.sin(t * 10));
    hd.rotation.y = Math.sin(t * 0.97) * 0.26;
    hd.rotation.x = 0.07 * Math.sin(1.7 * t) - state.lit * 0.25;
    feet.forEach(
      (o, i) => (o.position.z = Math.sin(t * 10 + i * pi) * 0.145 * w),
    );
    lamp.scale.setScalar(1 + state.lit * 0.23);
    lamp.rotation.y = state.lit * -0.33;
  });
  root.rotation.y = 0.6;
  return state;
}
export function bird(parent: T.Group, p: string[], ticks: Tick[]) {
  const g = group(parent),
    m = new Model(g, p, light);
  m.jewel(0, 0, 0, 0.105, 0.137, "#fffabf");
  m.ring(0, 0, 0, 0.2, 0.01, "#ffe385", pi / 4);
  m.finish();
  for (let i of [-1, 1]) {
    const a = new Model(g, p, light);
    a.cyl(i * 0.164, 0, 0, 0.005, 0.072, 0.34, "#fffbed", 4, (-i * pi) / 2);
    const b = a.finish();
    ticks.push((t) => (b.rotation.z = i * (0.35 + 0.78 * Math.sin(t * 10))));
  }
  return g;
}
export function palace(root: T.Group, p: string[], ticks: Tick[]) {
  let m = new Model(root, p),
    [iv, pink, red, mint, teal, gold, dk, sea, shade, bud] = p;
  // The bell court, stacked eaves and sun needle
  m.base(-1.1, 2.9, -1.7, 3.04, 2.95, 6.4);
  m.arch(-1.1, 2.9, -1.57, 2.13, 2.12, 1.86, 0.65, iv);
  m.arch(-1.1, 2.9, -1.93, 1.93, 2.08, 0.22, 0.53, red, false, true);
  m.box(-1.1, 5.07, -1.57, 2.42, 0.16, 2.33, red);
  m.roof(-1.1, 5.32, -1.57, 2.97, 1.32, mint);
  m.tower(-1.1, 5.71, -1.57, 1.32, 1.22, iv, teal);
  m.ring(-1.1, 8.82, -1.57, 0.33, 0.026, gold, pi / 4);
  m.jewel(-1.1, 8.83, -1.57, 0.112, 0.22, gold);
  m.jewel(-1.1, 4, -1.03, 0.18, 0.35, gold);
  for (let i of [-1, 1]) m.post(-1.1 + 1.32 * i, 2.9, -0.4);
  flag(root, p, ticks, 0.18, 2.9, -2.72, 2.55, 2.36);
  // Stairway along the hanging gardens
  m.base(-1.1, 0.13, 3.47, 3, 2.24, 2.29, iv);
  m.stairs(-1.1, 0.13, 2.38, 0, -2.69, 2.77, 1.61, 16);
  m.box(-1.1, -0.46, 1.08, 1.57, 1.22, 2.7, pink);
  m.arch(-1.1, -2.16, 4.56, 2.76, 2.06, 0.19, 0.64, pink, false, true);
  for (let i of [-1, 1]) {
    m.post(-1.1 + i * 1.25, 0.13, 4.33);
    m.post(-1.1 + i * 1.25, 0.13, 2.64);
  }
  m.cyl(-1.1, 0.141, 3.51, 0.58, 0.58, 0.026, gold, 4);
  m.cyl(-1.1, 0.161, 3.51, 0.51, 0.51, 0.025, iv, 4);
  m.base(-2.79, 1.08, 1.32, 1.54, 2.18, 3.3, red);
  m.sakura(-2.86, 1.08, 1.43, 1.87);
  m.pine(-2.49, 1.08, 0.62, 1.44, teal);
  // Western moon gate
  m.base(-4.91, 0.87, -0.1, 2.14, 2.2, 1.65);
  m.arch(-4.93, 0.87, -0.1, 1.82, 1.88, 1.34, 0.6, iv);
  m.roof(-4.93, 2.91, -0.1, 2.29, 1.5, red);
  m.arch(-3.22, -1.69, -0.26, 1.96, 2.52, 1.52, 0.69, pink);
  m.pine(-5.78, 0.87, 0.65, 1.42);
  m.pine(-5.39, 0.87, 0.78, 0.86, teal);
  flag(root, p, ticks, -5.73, 0.87, -0.98, 3.01, -1.67);
  // Eastern aqueduct with colonnade and observatory
  m.base(3.74, 1.72, -2.22, 2.32, 2.38, 4.18, pink);
  m.tower(3.74, 1.72, -2.48, 1.43, 1.68, iv, red, 8);
  m.pine(4.45, 1.72, -1.57, 1.52, teal);
  m.pine(4.07, 1.72, -1.37, 1.02);
  m.arch(1.6, -1.33, -2.17, 2.14, 3.01, 1.43, 0.8, iv);
  m.stairs(2.67, 1.72, -2.17, -2.13, 0, 1.18, 1.43, 9);
  for (let j of [-1, 0, 1])
    m.window(4.87, -1.09, -2.22 + j * 0.55, 0.13, 1.63, true);
  m.base(1.19, 0.91, -0.31, 1.57, 1.98, 3.9, iv);
  m.sakura(1.18, 0.91, -0.34, 1.52);
  m.base(3.73, -0.55, 0.43, 1.92, 3.13, 1.58, iv);
  m.stairs(3.73, -0.53, 1.07, 0, -2.15, 2.25, 1.53, 13);
  m.base(1.85, -0.56, 2.36, 4.12, 2.08, 2.08, pink);
  m.box(1.92, -0.53, 2.38, 3.6, 0.09, 1.69, sea);
  m.box(2.29, -0.53, 3.34, 1.35, 0.09, 0.38, sea);
  fall(root, p, ticks, 2.29, -0.49, 3.51, 1.35, 5.35);
  m.pine(0.45, -0.51, 1.87, 1.66, teal);
  m.pine(0.83, -0.51, 1.79, 1.11);
  for (let i of [0, 1]) {
    m.post(3.63, -0.51, 3.11 - i * 1.16);
    m.post(0.26, -0.51, 3.11 - i * 0.83);
  }
  for (let j = 0; j < 4; j++)
    m.window(0.39, -1.68, 3.28 + j * 0.31, 0.061, 0.61, true);
  for (let j = 0; j < 3; j++)
    m.window(3.87, -1.99, 2.04 + j * 0.41, 0.078, 0.71, true);
  m.ring(3.77, 0.3, -1.04, 0.52, 0.032, gold);
  // Outlying shrines
  m.base(6.79, -0.5, -2.79, 1.37, 1.36, 0.73, iv);
  m.sakura(6.81, -0.5, -2.79, 1.17);
  m.base(-5.59, -1.44, 4.82, 1.22, 1.22, 0.63, iv);
  m.pine(-5.61, -1.44, 4.82, 1.11);
  const rand = seed(256);
  for (let i = 0; i < 23; i++) {
    let s = 0.042 + rand() * 0.14;
    m.box(
      (rand() > 0.5 ? 1 : -1) * (4 + rand() * 3),
      rand() * 4 - 4,
      rand() * 6 - 2,
      s,
      s * 1.4,
      s,
      i % 3 ? pink : gold,
      0.3,
    );
  }
  m.finish();
  let traveler = hero(root, p, ticks);
  traveler.root.position.set(-1.1, 0.18, 3.53);
  traveler.root.scale.setScalar(1.19);
  let b = bird(root, p, ticks);
  ticks.push((t) =>
    b.position.set(
      -0.22 + 0.19 * Math.sin(t),
      1.48 + 0.17 * Math.cos(2 * t),
      3.43,
    ),
  );
}
