import * as T from "three";
import { gsap } from "gsap";
import { group, Model, pi, light, tau, blend } from "./art";
import { Tick, flag } from "./island";
import { atlas, xyz, locks, need } from "./atlas";
import { v, terrace, moon, softShadow } from "./architecture";
import { state, save, set } from "./game";
import { sfx } from "./sound";

export function span(
  parent: T.Group,
  p: string[],
  a: T.Vector3,
  b: T.Vector3,
  total: boolean,
  design: number,
) {
  const [iv, pink, red, mint, teal, gold, dk, sea] = p;
  const delta = b.clone().sub(a),
    length = Math.hypot(delta.x, delta.z),
    slope = delta.y;
  const r = group(parent, a.x, a.y, a.z);
  r.rotation.y = Math.atan2(-delta.z, delta.x);
  const begin = total ? 0 : 0.79,
    end = total ? 0 : 0.79,
    run = length - begin - end;
  const steps = Math.max(6, Math.ceil(Math.abs(slope) / 0.14)),
    gap = run / steps;
  const w = design === 2 ? 1.17 : 1.08;
  let slabs: T.Group[] = [],
    strips: T.Mesh[] = [];
  const stair = Math.abs(slope) > 0.12;
  for (let i = 0; i < steps; i++) {
    let g = group(r, begin + (i + 0.5) * gap, 0, 0),
      m = new Model(g, p);
    let y = ((i + 1) * slope) / steps;
    m.box(0, y - 0.208, 0, gap + 0.004, 0.38, w, design % 2 ? pink : mint);
    m.box(0, y - 0.045, 0, gap + 0.006, 0.09, w + 0.049, iv);
    m.box(0, y - 0.269, 0, gap + 0.003, 0.044, w + 0.016, gold);
    for (let j of [-1, 1]) {
      m.box(0, y + 0.006, j * w * 0.398, gap, 0.011, 0.024, gold);
      if (!stair && (i === 0 || i === steps - 1)) {
        m.box(0, y + 0.151, j * w * 0.51, 0.091, 0.34, 0.095, teal);
        m.jewel(0, y + 0.393, j * w * 0.51, 0.069, 0.088, gold);
      }
    }
    m.finish();
    let c = new Model(g, p, light);
    c.box(0, y + 0.01, 0, gap - 0.003, 0.022, 0.091, "#ffdd75");
    strips.push(c.finish());
    slabs.push(g);
  }
  let last = "";
  function restore(mode: "whole" | "ruin" | "new" | "glow", now = false) {
    if (mode === last) return;
    last = mode;
    let locked = mode === "ruin";
    for (let i = 0; i < steps; i++) {
      let g = slabs[i];
      let offs = locked ? -0.69 - (i % 3) * 0.19 : 0;
      strips[i].visible = mode === "new" || mode === "glow";
      if (now) {
        g.position.y = offs;
        g.scale.y = locked ? 0.36 : 1;
        g.rotation.x = locked ? 0.05 * (i - 2) : 0;
      } else {
        let delay = (i / steps) * 0.53;
        gsap.to(g.position, {
          y: offs,
          ease: "power3.inOut",
          duration: 0.68,
          delay,
          overwrite: true,
        });
        gsap.to(g.scale, {
          y: locked ? 0.36 : 1,
          duration: 0.53,
          delay,
          overwrite: true,
        });
        gsap.to(g.rotation, {
          x: locked ? 0.05 * (i - 2) : 0,
          duration: 0.53,
          delay,
          overwrite: true,
        });
      }
    }
  }
  function at(f: number) {
    const u = T.MathUtils.clamp((length * f - begin) / run, 0, 1);
    const height =
      slope * T.MathUtils.lerp(u, Math.ceil(u * steps) / steps, 0.49);
    const go = a.clone().lerp(b, f);
    go.y = a.y + height + 0.058;
    return go;
  }
  return { r, restore, at, length, slabs };
}

export function gate(
  root: T.Group,
  p: string[],
  ticks: Tick[],
  l: number,
  from: T.Vector3,
) {
  const plan = atlas[l - 1],
    dir = xyz(plan.direction),
    [iv, pink, red, mint, teal, gold, dk, sea] = p;
  const rot = Math.atan2(-dir.z, dir.x);
  const hinge = group(root, from.x, from.y, from.z);
  const tip = group(hinge, 2.35, 0, 0);
  const join = from.clone().addScaledVector(dir, 2.35).addScalar(-plan.offset);
  const landing = group(root, join.x, join.y, join.z);
  landing.rotation.y = rot;
  const far = v(2.96, plan.rise, 0),
    exit = group(landing, far.x, far.y, 0);
  let m = new Model(exit, p);
  terrace(m, 2.05, 1.52, l, l);
  m.arch(0.13, 0, 0, 1.69, 1.78, 0.66, 0.555, l > 7 ? teal : pink, true);
  if ([2, 4, 6, 7].includes(l)) {
    m.box(0.13, 1.86, 0, 0.91, 0.16, 2.05, teal);
    m.box(0.13, 1.97, 0, 0.92, 0.06, 2.07, gold);
    for (let j of [-1, 1]) m.jewel(0.13, 2.13, 0.79 * j, 0.085, 0.19, gold);
  } else m.roof(0.13, 1.94, 0, 1.96, 0.86, l % 2 ? mint : red, l % 2 ? 4 : 8);
  m.jewel(0.1, 0.89, 0, 0.137, 0.281, gold);
  m.finish();
  flag(exit, p, ticks, 0.65, 0, -0.75, 1.75, 1.34);
  const near = span(hinge, p, v(0.66, 0, 0), v(2.35, 0, 0), true, l);
  const distant = span(landing, p, v(), v(2.03, plan.rise, 0), true, l);
  const half = group(landing, 0, 0, 0);
  const marker = new Model(half, p);
  marker.box(0.07, -0.13, 0, 0.13, 0.24, 1.27, gold);
  marker.finish();
  const enabled = locks(l),
    end = join
      .clone()
      .addScaledVector(dir, far.x)
      .add(v(0, far.y, 0));
  let ready = false;
  const controls = () => state().controls;
  function move(i: number, d = 1) {
    if (
      !enabled.includes(i) ||
      state().phase !== "align" ||
      state().busy ||
      state().panel
    )
      return;
    ready = false;
    const b = controls().slice();
    b[i] = (b[i] + d + 4) % 4;
    set({ controls: b, message: "" });
    sfx("turn");
    save();
  }
  function delta(i: number) {
    return enabled.includes(i) ? controls()[i] - need(l, i) : 0;
  }
  function pose(
    active: boolean,
    count: number,
    progress: number,
    initial = false,
  ) {
    ready = false;
    let y = delta(0) * 0.89,
      shift = delta(1) * 0.88;
    const angle =
      rot +
      (active
        ? (delta(2) * pi) / 2
        : (l === 9 && count < 2) || (l === 2 && count < 3)
          ? pi / 2
          : 0);
    const lift = active
      ? y
      : l === 9 && count >= 3
        ? 0
        : l === 7
          ? -2 + Math.min(6, count) * 0.31
          : -1.23 + progress * 0.53;
    let x = active ? shift : l === 6 && count < 2 ? 1.62 : 0;
    let duration = initial ? 0 : 0.81;
    gsap.to(hinge.rotation, {
      y: angle,
      duration,
      ease: "back.out(1.07)",
      overwrite: true,
    });
    gsap.to(hinge.position, { y: from.y + lift, duration, overwrite: true });
    gsap.to(landing.position, {
      x: join.x + dir.z * x,
      z: join.z - dir.x * x,
      y:
        join.y +
        (active
          ? 0
          : l === 3
            ? -3.43 + Math.min(3, count) * 1.14
            : -1.86 + progress),
      duration,
      overwrite: true,
    });
    near.restore(
      active || (l === 3 && count >= 2) || (l === 2 && count >= 3)
        ? "glow"
        : "ruin",
      initial,
    );
    distant.restore(
      active || (l === 3 && count >= 3) || (l === 6 && count >= 2)
        ? "glow"
        : "ruin",
      initial,
    );
    if (l === 7 && !active)
      near.slabs.forEach((g, i) =>
        gsap.to(g.position, {
          y: i < count ? 0 : -1.31,
          overwrite: true,
          duration: 0.5,
        }),
      );
  }
  function project(
    screen: (q: T.Vector3) => { x: number; y: number },
    rotating: boolean,
  ) {
    const a = screen(tip.position.clone().applyMatrix4(hinge.matrix)),
      b = screen(landing.position);
    const connected = enabled.every((k) => delta(k) === 0);
    ready =
      connected &&
      !rotating &&
      Math.hypot(a.x - b.x, a.y - b.y) < 0.86 &&
      Math.abs(landing.position.y - join.y) < 0.02 &&
      Math.abs(hinge.position.y - from.y) < 0.02;
    return {
      a,
      b,
      ready,
      connected,
      pivot: screen(hinge.position),
      far: screen(far.clone().applyMatrix4(landing.matrix)),
    };
  }
  return {
    pose,
    project,
    move,
    end,
    join,
    tip: from.clone().addScaledVector(dir, 2.35),
    ready: () => ready,
  };
}
