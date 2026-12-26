import * as T from "three";
import { gsap } from "gsap";
import { group, Model, pi, light, tau } from "./art";
import { atlas, xyz } from "./atlas";
import { state, trials, puzzle, save, set } from "./game";
import { v } from "./architecture";
import { Tick } from "./island";
export const purpose = [
  "",
  "依次触碰三座风门，让分析、设计和实现各自就位。",
  "依次交付基座、渡桥与瞭望塔，观察城堡如何向上生长。",
  "把两个计算模块移入庭院，再切断多余的连接。",
  "划过或轻触六枚浮石，双塔只为不同的符号留一个位置。",
  "隐去不影响通行的细节，再拖动裸露的石阶。",
  "轻触或划过两个边界及其相邻整数，拼成六段栈桥。",
  "触碰塔门，封住私有入口。保留可供外界调用的门。",
  "只允许使用原有支点。换好构件后，连续调用同一接口。",
  "运行三座塔的测试。如有失败，核对期望值再运行。",
];
export function machines(
  root: T.Group,
  p: string[],
  l: number,
  shrines: T.Group[],
  route: T.Vector3[],
  ticks: Tick[],
) {
  const group3 = group(root),
    trial = trials[l - 1],
    items = trial.items;
  const [iv, pink, red, mint, teal, gold, dk, sea] = p;
  const n = items.length,
    strip = l === 5 || l === 7;
  let anchors: T.Vector3[] = [],
    slabs: T.Group[] = [],
    windows: T.Group[] = [],
    tokens: T.Group[] = [],
    connectors: T.Group[] = [];
  const fixed = atlas[l - 1].shrines.map(xyz);
  if (n === 3) fixed[2] = v(2.69, -0.68, 2.69);
  if (l === 3) {
    fixed[0] = v(-2.49, 2.81, -3.18);
    fixed[1] = v(3.37, 0.07, 0.99);
    fixed[2] = v(-2.91, -0.76, 2.8);
  }
  if (l === 6) {
    fixed[0] = v(-1, 0.97, -0.3);
    fixed[1] = v(4.7, 2.12, -1.13);
  }
  if (l === 4) fixed[3] = v(2.02, -0.22, 2.02);
  for (let i = 0; i < n; i++) {
    let x = (i - (n - 1) * 0.5) * (l === 5 ? 1.87 : 1.53);
    let a = strip
      ? v(
          2.51 + x * 0.707,
          -1.97 - 0.94 * Math.cos((i * pi) / (n - 1)),
          2.51 - x * 0.707,
        )
      : fixed[i].clone();
    let g = group(group3, a.x, a.y, a.z);
    slabs.push(g);
    let m = new Model(g, p);
    if (strip) {
      g.rotation.y = pi / 4;
      m.box(0, -0.19, 0, 1.23, 0.36, 0.89, teal);
      m.box(0, 0.024, 0, 1.31, 0.091, 0.99, gold);
      m.box(0, 0.081, 0, 1.21, 0.073, 0.89, iv);
      m.cyl(0, -0.52, 0, 0.48, 0.026, 0.38, mint, 4);
    } else if (l === 8) {
      g.rotation.y = pi / 4;
      m.arch(0, 0.15, 0, 1.67, 1.74, 0.61, 0.55, iv, false, true);
      m.roof(0, 2.01, 0, 2.02, 0.88, mint);
      let w = group(g, 0, 0.81, 0.35),
        door = new Model(w, p);
      door.box(0, 0, 0, 1.08, 1.35, 0.062, teal);
      door.box(0, 0, 0.05, 0.51, 0.061, 0.053, gold);
      door.ring(0, 0.01, 0.055, 0.421, 0.023, gold);
      door.finish();
      windows.push(w);
    } else if (l === 9) {
      const h = [1.8, 1.11, 1.67][i];
      for (let j of i === 0 ? [-0.25, 0.25] : [0])
        m.cyl(j, h / 2, 0, 0.134, 0.167, h, mint, 8);
      m.box(0, h, 0, 1.32, 0.136, 0.84, iv);
      m.box(0, h - 0.091, 0, 1.18, 0.065, 0.76, gold);
    } else if (l === 2) {
      m.arch(0, 0.12, 0, 1.62, 1.64, 0.74, 0.53, iv);
      m.roof(0, 1.95, 0, 1.99, 0.81, i === 1 ? teal : red);
    } else if (l === 10) {
      m.cyl(0, 0.53, 0, 0.28, 0.55, 0.95, mint, 8);
      m.ring(0, 1.43, 0, 0.61, 0.046, gold, pi / 4);
    } else {
      m.cyl(0, 0.23, 0, 0.523, 0.63, 0.43, teal, 8);
      m.cyl(0, 0.45, 0, 0.582, 0.611, 0.09, gold, 8);
    }
    m.finish();
    let b = group(g),
      o = new Model(b, p, light);
    let height = strip ? 0.37 : l === 9 ? 2.19 : l === 10 ? 1.47 : 0.9;
    b.position.y = height;
    o.jewel(0, 0, 0, strip ? 0.12 : 0.219, strip ? 0.234 : 0.45, "#fff1a1");
    o.finish();
    tokens.push(b);
    anchors.push(a.clone().add(v(0, height, 0)));
    if (l === 4) {
      let start = route[3],
        end = a.clone().add(v(0, 0.12, 0)),
        c = group(group3),
        wire = new Model(c, p);
      wire.line(start.x, start.y, start.z, end.x, end.y, end.z, 0.057, red);
      wire.finish();
      connectors.push(c);
    }
  }
  if (l === 9) anchors.push(route.at(-1)!.clone());
  function update(ph: string, part: number[], was: string) {
    let playing = ph === "puzzle";
    group3.visible = playing || (l === 8 && (ph === "align" || ph === "clear"));
    let count = part.filter((k) => k >= 0).length;
    if (!group3.visible) return;
    slabs.forEach((g, i) => {
      let active = part.includes(i) || (ph !== "puzzle" && l === 8 && i !== 1);
      if (l === 8)
        gsap.to(windows[i].scale, {
          y: active ? 1 : 0.001,
          duration: 0.68,
          overwrite: true,
        });
      if (l === 10) {
        const color =
          i === 1 && part.includes(-1) && !active
            ? "#ff6f60"
            : active
              ? "#8fffce"
              : "#fff1a1";
        const mesh = tokens[i].children[0] as T.Mesh;
        let attr = mesh.geometry.getAttribute("color"),
          c = new T.Color(color);
        for (let j = 0; j < attr.count; j++) attr.setXYZ(j, c.r, c.g, c.b);
        attr.needsUpdate = true;
      }
      if (l === 2 && active)
        gsap.to(g.rotation, { y: pi / 2, duration: 0.96, overwrite: true });
      if (strip && active) {
        let dest =
          l === 5
            ? shrines[["△", "○", "◇", "□"].indexOf(items[i])].position
            : route
                .at(-1)!
                .clone()
                .add(v(0.58 + trial.goal.indexOf(i) * 0.31, 0, 0));
        let from = anchors[i];
        gsap.to(g.position, {
          x: dest.x,
          y: dest.y + 0.22,
          z: dest.z,
          duration: 0.97,
          overwrite: true,
          ease: "power2.inOut",
        });
        gsap.to(g.scale, {
          x: 0.24,
          y: 0.24,
          z: 0.24,
          duration: 1.01,
          overwrite: true,
        });
      }
      if (l === 4 && active && i !== 3) {
        let dest = route[2].clone().add(v(i === 0 ? -0.83 : 0.84, 0, 0));
        for (let o of [shrines[i], g])
          gsap.to(o.position, {
            x: dest.x,
            y: dest.y,
            z: dest.z,
            duration: 0.87,
            overwrite: true,
            ease: "power2.inOut",
          });
        connectors[i].visible = false;
      }
      if (l === 9 && count > 0) {
        if (i === 2) {
          let dest = route.at(-1)!;
          gsap.to(g.position, {
            x: dest.x - 1.37,
            y: dest.y - 1.96,
            z: dest.z,
            duration: 0.86,
            overwrite: true,
          });
        } else gsap.to(g.scale, { y: 0.001, duration: 0.7 });
      }
    });
  }
  ticks.push((t) => {
    if (!group3.visible) return;
    tokens.forEach((b, i) => {
      b.rotation.y = t * 1.77 + i;
      let k = 1 + 0.15 * Math.sin(2 * t + i);
      b.scale.setScalar(k);
    });
  });
  return { update, anchors };
}
