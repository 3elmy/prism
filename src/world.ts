import * as T from "three";
import { gsap } from "gsap";
import { group, Model, pi, light, tau, seed, blend } from "./art";
import { hero, bird, Tick } from "./island";
import {
  state,
  set,
  select,
  save,
  current,
  codes,
  qs,
  operate,
  choose,
  score,
  proceed,
  next,
  activateAltar,
  starts,
  trials,
} from "./game";
import { sfx } from "./sound";
import { atlas, xyz, locks, need } from "./atlas";
import { landscape, terrace, shrine, v, softShadow } from "./architecture";
import { gate, span } from "./spans";
import { machines } from "./mechanisms";
type Pt = { x: number; y: number };
type Edge = { a: number; b: number; walk?: (f: number) => T.Vector3 };
function path(edges: Edge[], from: number, to: number) {
  const queue = [[from]],
    seen = new Set([from]);
  while (queue.length) {
    let a = queue.shift()!,
      n = a[a.length - 1];
    if (n === to) return a.slice(1);
    for (let { a: x, b: y } of edges)
      if (x === n || y === n) {
        let j = x === n ? y : x;
        if (!seen.has(j)) {
          seen.add(j);
          queue.push([...a, j]);
        }
      }
  }
  return [];
}
export const sealed = (l: number, turn: number) =>
  atlas[l - 1].secret !== undefined &&
  ((turn % 4) + 4) % 4 !== atlas[l - 1].secret;
export function buildWorld(
  root: T.Group,
  p: string[],
  ticks: Tick[],
  cam: T.OrthographicCamera,
) {
  const [iv, pink, red, mint, teal, gold, dk, sea, shade, bud] = p;
  const l = state().level,
    session = state().session,
    plan = atlas[l - 1],
    rand = seed(l * 541),
    canvas = document.querySelector<HTMLCanvasElement>("#world")!;
  const active = () => state().session === session && state().phase !== "home";
  const route = plan.route.map(xyz),
    last = route.length - 1,
    from = route[last],
    shrines = plan.shrines.map(xyz);
  const city = landscape(root, p, ticks, l);
  const char = hero(root, p, ticks),
    guide = bird(root, p, ticks);
  char.root.scale.setScalar(1.21);
  char.root.traverse((o) => o.layers.set(1));
  guide.traverse((o) => o.layers.set(1));
  const shadow = softShadow(root, 0, 0, 0, 0.44, 0.48);
  const endGate = gate(root, p, ticks, l, from);
  const ends = [endGate.tip, endGate.join, endGate.end];
  const nodes = [...route, ...ends],
    door = nodes.length - 1,
    branchPoint = nodes.length;
  if (plan.branch) nodes.push(xyz(plan.branch[1]));
  const landings: T.Group[] = [],
    inlays: T.Group[] = [];
  function platform(n: T.Vector3, i: number, small = false) {
    let g = group(root, n.x, n.y, n.z),
      m = new Model(g, p);
    const w = small ? 1.62 : i === 0 ? 2.04 : 1.88;
    const h = Math.max(1.19, Math.min(4.62, 1.71 + n.y * 0.55 + rand() * 1.27));
    terrace(m, w, h, i, l);
    if (i === 0) {
      m.pine(-0.75, 0, 0.54, 1.23, teal);
      m.post(0.76, 0, 0.81, 0.47);
    }
    if (!small && i === last && l !== 6) m.post(0.73, 0, 0.72, 0.47);
    if (small) m.sakura(-0.51, 0, -0.5, 1.18);
    m.finish();
    let lit = group(g),
      a = new Model(lit, p, light);
    a.ring(0, 0.069, 0, 0.511, 0.026, "#ffdc67", 0, pi / 2);
    a.finish();
    inlays.push(lit);
    landings.push(g);
  }
  route.forEach((n, i) => platform(n, i));
  const bridges = route
    .slice(1)
    .map((n, i) => span(root, p, route[i], n, false, l));
  let side: ReturnType<typeof span> | undefined;
  if (plan.branch) {
    const x = nodes[branchPoint];
    platform(x, branchPoint, true);
    side = span(root, p, route[plan.branch[0]], x, false, l);
    side.restore("whole", true);
  }
  // The last turn of the stair folds back over the entry, one full viewing ray higher.
  if (l === 6) {
    const near = route[3],
      over = route[0].clone().addScalar(4.83);
    let loop = span(root, p, near, over, false, 6);
    loop.restore("whole", true);
    const slab = new Model(root, p);
    slab.box(over.x, over.y - 0.161, over.z, 1.63, 0.31, 1.83, iv);
    const upper = slab.finish();
    ticks.push(() => {
      let visible = state().phase !== "walk";
      upper.visible = visible;
      loop.r.visible = visible;
    });
    nodes.push(over);
  }
  const isles = shrines.map((n, i) => {
    const g = group(root, n.x, n.y, n.z);
    return { g, ...shrine(g, p, i, l) };
  });
  const gears = machines(
    root,
    p,
    l,
    isles.map((o) => o.g),
    route,
    ticks,
  );
  const dial = group(root),
    hand = group(dial),
    disc = new Model(dial, p),
    needle = new Model(hand, p);
  disc.cyl(0, 0.078, 0, 0.797, 0.826, 0.102, teal, 36);
  disc.cyl(0, 0.142, 0, 0.772, 0.785, 0.036, gold, 36);
  disc.cyl(0, 0.164, 0, 0.726, 0.726, 0.016, iv, 36);
  for (let i = 0; i < 16; i++)
    disc.box(
      0.635 * Math.sin((i * pi) / 8),
      0.182,
      0.635 * Math.cos((i * pi) / 8),
      0.031,
      0.013,
      i % 4 ? 0.049 : 0.15,
      i % 4 ? gold : teal,
      (i * pi) / 8,
    );
  disc.finish();
  needle.box(0.42, 0.195, 0, 0.82, 0.039, 0.061, red);
  needle.cyl(0.924, 0.21, 0, 0.01, 0.143, 0.459, red, 4, -pi / 2);
  needle.finish();
  const monument = group(root),
    stone = new Model(monument, p);
  stone.box(0, 0.526, 0, 0.512, 0.96, 0.31, teal);
  stone.box(0, 1.055, 0, 0.59, 0.103, 0.405, gold);
  stone.jewel(0, 1.37, 0, 0.106, 0.25, gold);
  stone.box(0, 0.62, 0.173, 0.19, 0.19, 0.022, gold, 0, pi / 4);
  stone.finish();
  const wires = shrines.map(() => {
    const m = new Model(root, p, light);
    m.cyl(0, 0.5, 0, 0.021, 0.021, 1, "#fff5a9", 6);
    return m.finish();
  });
  const spokes = shrines.map(() => {
    const m = new Model(root, p, light);
    m.cyl(0, 0.5, 0, 0.013, 0.013, 1, "#ffdc82", 6);
    return m.finish();
  });
  function beam(o: T.Mesh, a: T.Vector3, b: T.Vector3) {
    let vec = b.clone().sub(a);
    o.position.copy(a);
    o.scale.y = vec.length();
    o.quaternion.setFromUnitVectors(v(0, 1, 0), vec.normalize());
  }
  const spark = new Model(root, p, light);
  for (let i = 0; i < 58; i++)
    spark.jewel(
      rand() * 2.65 - 1.325,
      rand() * 1.76,
      rand() * 2.65 - 1.325,
      0.026 + rand() * 0.045,
      0.083,
      "#fff294",
    );
  const flash = spark.finish();
  flash.visible = false;
  function glow(n: T.Vector3) {
    flash.visible = true;
    flash.position.copy(n);
    gsap.fromTo(
      flash.scale,
      { x: 0.31, y: 0.11, z: 0.31 },
      {
        x: 1.54,
        y: 1.82,
        z: 1.54,
        ease: "power2.out",
        duration: 1.67,
        overwrite: true,
      },
    );
    gsap.to(flash.position, {
      y: n.y + 1.78,
      duration: 1.48,
      ease: "power1.out",
      overwrite: true,
      onComplete: () => {
        flash.visible = false;
      },
    });
  }
  let pos =
    state().phase === "walk"
      ? 0
      : state().phase === "quiz"
        ? state().index + 1
        : state().phase === "pass"
          ? state().index + 2
          : ["clear", "ending", "summary"].includes(state().phase)
            ? door
            : last;
  let currentPos = nodes[pos].clone(),
    moving = false,
    steps: number[] = [],
    fraction = 0,
    stepTime = 0,
    rotating = false,
    latest = "",
    lastFocus = -1,
    lastBad = state().bad,
    lastTurn = 0,
    lastParts = "",
    phaseTime = 0,
    auto = false;
  const screen = (n: T.Vector3): Pt => {
    let x = n.clone().applyMatrix4(root.matrixWorld).project(cam);
    return {
      x: (1 + x.x) * innerWidth * 0.5,
      y: (1 - x.y) * innerHeight * 0.5,
    };
  };
  const place = (id: string, q: Pt, x = 0, y = 0) => {
    const el = document.getElementById(id);
    if (!el) return;
    const offsetX = Math.round(q.x + x),
      offsetY = Math.round(q.y + y);
    if (el.style.left !== offsetX + "px") el.style.left = offsetX + "px";
    if (el.style.top !== offsetY + "px") el.style.top = offsetY + "px";
  };
  function spin(angle: number, instant = false, settle = false) {
    if (instant) {
      root.rotation.y = angle;
      rotating = false;
      return;
    }
    let start = root.rotation.y;
    rotating = true;
    sfx("turn");
    gsap.to(root.rotation, {
      y: start + Math.atan2(Math.sin(angle - start), Math.cos(angle - start)),
      duration: settle ? 0.31 : 0.68,
      ease: settle ? "back.out(1.08)" : "back.inOut(1.05)",
      overwrite: true,
      onComplete: () => {
        rotating = false;
      },
    });
  }
  function progress() {
    const s = state();
    return ["walk", "quiz"].includes(s.phase)
      ? s.index + 1
      : s.phase === "pass"
        ? s.index + 2
        : last;
  }
  function edges() {
    const e: Edge[] = bridges
      .slice(0, progress())
      .map((o, i) => ({ a: i, b: i + 1, walk: o.at }));
    if (plan.branch && plan.branch[0] <= progress())
      e.push({ a: plan.branch[0], b: branchPoint, walk: side!.at });
    if (state().phase === "align" && endGate.ready()) {
      e.push(
        { a: last, b: last + 1 },
        { a: last + 1, b: last + 2 },
        { a: last + 2, b: door },
      );
    }
    if (l === 6 && progress() >= 3) e.push({ a: 3, b: branchPoint });
    return e;
  }
  function arrive() {
    moving = false;
    char.walking = false;
    let s = state();
    if (s.phase === "walk" && pos === s.index + 1) {
      sfx("pass");
      glow(nodes[pos]);
      set({ phase: "quiz", busy: false, turn: 0, message: "" });
      save();
    } else if (s.phase === "align" && pos === door) {
      sfx("pass");
      glow(nodes[pos]);
      set({ phase: "clear", busy: false, message: "" });
      save();
    } else {
      if (s.phase === "pass") glow(nodes[pos]);
      set({ busy: false });
    }
  }
  function go(to: number) {
    let s = state();
    if (moving || rotating || (s.panel && s.phase !== "pass")) return;
    if (
      s.phase === "walk" &&
      to === s.index + 1 &&
      sealed(l, s.turn) &&
      !s.index
    ) {
      set({ message: "石碑藏在背面，转动建筑寻找金色铭文。" });
      return;
    }
    if (to === pos) {
      arrive();
      return;
    }
    steps = path(edges(), pos, to);
    if (!steps.length) {
      set({ message: "这里的石阶还没有接通。" });
      return;
    }
    moving = true;
    fraction = 0;
    char.walking = true;
    set({ busy: true, message: "" });
  }
  function turn(dir: number) {
    let s = state();
    if (moving || rotating || s.panel || s.busy || press) return;
    if (s.phase === "quiz") {
      let i = codes.indexOf(s.selection[0]);
      if (current().type === "single")
        select(codes[i < 0 ? (dir > 0 ? 0 : 3) : (i + dir + 4) % 4]);
      else
        set({
          message:
            current().type === "fill"
              ? "将铭文填进空缺处。"
              : "轻触灯塔可以点亮或熄灭它。",
        });
    } else if (["walk", "align"].includes(s.phase)) {
      set({ turn: s.turn + dir, message: "" });
      save();
    }
  }
  function touch(i: number) {
    const s = state();
    if (s.busy || s.panel || rotating) return;
    if (s.phase === "walk") {
      go(i === 4 ? s.index + 1 : i === 5 ? 0 : i);
    } else if (s.phase === "quiz") {
      if (i === 4) activateAltar();
      else if (i < 4 && current().type !== "fill") choose(codes[i]);
    } else if (s.phase === "align" && i === 11) {
      if (!endGate.ready())
        return set({ message: "先调节机关，让两枚菱形重合。" });
      go(door);
    }
  }
  function adjust(k: number, d = 1) {
    if (!moving && !rotating) endGate.move(k, d);
  }
  const scalePx = () => (innerWidth * cam.zoom) / (cam.right - cam.left);
  const distance = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
  const nearest = (point: Pt, points: Pt[], radius: number) => {
    let pick = -1;
    points.forEach((p, i) => {
      const d = distance(point, p);
      if (d < radius) {
        radius = d;
        pick = i;
      }
    });
    return pick;
  };
  const segmentDistance = (pt: Pt, a: Pt, b: Pt) => {
    const x = b.x - a.x,
      y = b.y - a.y;
    const f = T.MathUtils.clamp(
      ((pt.x - a.x) * x + (pt.y - a.y) * y) / (x * x + y * y || 1),
      0,
      1,
    );
    return distance(pt, { x: a.x + x * f, y: a.y + y * f });
  };
  const openLock = () =>
    locks(l).find((k) => state().controls[k] !== need(l, k));
  const bridgeHit = (pt: Pt) => {
    const k = openLock();
    if (k === undefined) return -1;
    const { a, b, pivot, far } = endGate.project(screen, rotating);
    return (k === 1
      ? segmentDistance(pt, b, far)
      : segmentDistance(pt, a, pivot)) < Math.max(31, 0.83 * scalePx())
      ? k
      : -1;
  };
  const lampPoints = () =>
    shrines.map((n) =>
      screen(n.clone().add(v(0, current().type === "multiple" ? 1.15 : 0.81))),
    );
  const altarPt = () => screen(route[state().index + 1]);
  function shrineHit(pt: Pt) {
    const altar = altarPt(),
      px = scalePx();
    const lamps = lampPoints();
    const heights = shrines.map((n, i) =>
      segmentDistance(pt, lamps[i], screen(n)),
    );
    const center = segmentDistance(
      pt,
      altar,
      screen(route[state().index + 1].clone().add(v(0, 1.35, 0))),
    );
    const nearest = Math.min(...heights);
    if (
      center < Math.max(23, px * 0.96) &&
      (center < nearest || current().type === "fill")
    )
      return 4;
    return current().type !== "fill" && nearest < Math.max(17, px * 0.87)
      ? heights.indexOf(nearest)
      : -1;
  }
  function tabletHit(pt: Pt) {
    return (
      !(!state().index && sealed(l, state().turn)) &&
      segmentDistance(
        pt,
        altarPt(),
        screen(route[state().index + 1].clone().add(v(0, 1.9, 0))),
      ) < Math.max(27, scalePx() * 0.94)
    );
  }
  type Grip = Pt & {
    id: number;
    phase: string;
    kind: "world" | "bridge" | "dial" | "tap" | "piece" | "lights";
    trail: number;
    lastPt: Pt;
    vertical?: boolean;
    held: number;
    repeat: boolean;
    index: number;
    angle: number;
    previous: string[];
    target: number;
    steps: number;
    moved: boolean;
  };
  let press: Grip | null = null,
    alignedFor = 0,
    revealedFor = 0;
  const point = (e: PointerEvent) => ({ x: e.clientX, y: e.clientY });
  const spinWidth = () => T.MathUtils.clamp(innerWidth * 0.24, 100, 255);
  function stonePos(i: number) {
    const rect = document
      .getElementById("machine" + i)
      ?.getBoundingClientRect();
    return rect
      ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
      : screen(gears.anchors[i]);
  }
  const pieceHit = (pt: Pt) => {
    const s = state();
    if (l === 9 && s.parts.length) {
      const box = document.getElementById("machine3")?.getBoundingClientRect();
      if (
        box &&
        pt.x >= box.left &&
        pt.x <= box.right &&
        pt.y >= box.top &&
        pt.y <= box.bottom
      )
        return 3;
    }
    if (l === 5 || l === 7)
      return nearest(
        pt,
        gears.anchors.map((_, i) =>
          s.parts.includes(i) ? { x: -600, y: -600 } : stonePos(i),
        ),
        Math.max(18, scalePx() * 0.87),
      );
    return nearest(
      pt,
      gears.anchors.map((p, i) => {
        const disabled =
          (l === 9 && !!s.parts.length !== (i === 3)) ||
          (l === 6 && i !== Number(s.parts.includes(0))) ||
          (s.parts.includes(i) && !(l === 9 && i === 3));
        return disabled ? { x: -500, y: -500 } : screen(p);
      }),
      Math.max(25, scalePx() * 1.28),
    );
  };
  function pointDial(pt: Pt) {
    const center = altarPt();
    if (distance(pt, center) < Math.max(25, scalePx() * 0.78)) return -1;
    for (let i = 0; i < 4; i++) {
      const rect = document.getElementById("n" + i)?.getBoundingClientRect();
      if (
        rect &&
        pt.x >= rect.left &&
        pt.x <= rect.right &&
        pt.y >= rect.top &&
        pt.y <= rect.bottom
      )
        return i;
    }
    const lamps = lampPoints(),
      hit = nearest(pt, lamps, Math.max(26, scalePx()));
    if (hit >= 0) return hit;
    const angle = Math.atan2(pt.y - center.y, pt.x - center.x);
    const weights = lamps.map((p) =>
      Math.cos(angle - Math.atan2(p.y - center.y, p.x - center.x)),
    );
    const best = Math.max(...weights);
    return best > 0.67 ? weights.indexOf(best) : -1;
  }
  canvas.onpointerdown = (e) => {
    const s = state();
    if (
      e.button !== 0 ||
      e.isPrimary === false ||
      s.panel ||
      s.busy ||
      rotating ||
      press ||
      !active()
    )
      return;
    const pt = point(e);
    let kind: Grip["kind"] = "tap",
      index = -1;
    if (s.phase === "walk") kind = "world";
    if (s.phase === "align") {
      index = bridgeHit(pt);
      kind = index !== -1 ? "bridge" : "world";
    }
    if (s.phase === "quiz") {
      index = shrineHit(pt);
      if (
        current().type === "single" &&
        (index === 4 ||
          (index === -1 &&
            distance(pt, altarPt()) < Math.max(46, scalePx() * 1.8)))
      )
        kind = "dial";
      else if (current().type === "multiple" && index >= 0) kind = "lights";
      else if (index === -1 && current().type !== "fill") kind = "world";
    }
    if (s.phase === "puzzle") {
      index = pieceHit(pt);
      kind =
        index < 0 && !(l === 6 && s.parts.includes(0)) && l !== 7 && l !== 5
          ? "world"
          : "piece";
    }
    press = {
      ...pt,
      phase: s.phase,
      lastPt: pt,
      held: 0,
      repeat: l === 9 && index === 3 && kind === "piece",
      trail: 0,
      id: e.pointerId,
      kind,
      index,
      angle: root.rotation.y,
      previous: s.selection,
      target: -1,
      steps: 0,
      moved: false,
    };
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor =
      kind === "world" || kind === "bridge" || kind === "dial"
        ? "grabbing"
        : "pointer";
  };
  function drag(g: Grip, pt: Pt) {
    if (distance(pt, g) < 9 && !g.moved) return;
    g.moved = true;
    const dx = pt.x - g.x,
      dy = pt.y - g.y;
    if (g.kind === "world") {
      g.vertical ??= Math.abs(dy) > Math.abs(dx);
      const delta = g.vertical ? -dy : dx;
      g.steps = delta / spinWidth();
      root.rotation.y = g.angle + (g.steps * pi) / 2;
    } else if (g.kind === "piece" && (l === 5 || l === 7) && g.index >= 0) {
      const stones = gears.anchors.map((_, i) => stonePos(i));
      const collect = (i: number) => {
        if (g.trail & (1 << i) || state().parts.includes(i)) return;
        g.trail |= 1 << i;
        operate(i);
      };
      collect(g.index);
      stones.forEach((p, i) => {
        if (segmentDistance(p, g.lastPt, pt) < Math.max(12, scalePx() * 0.5))
          collect(i);
      });
      g.lastPt = pt;
    } else if (g.kind === "lights") {
      const toggle = (i: number) => {
        if (i < 0 || i > 3 || g.trail & (1 << i)) return;
        g.trail |= 1 << i;
        select(codes[i]);
      };
      toggle(g.index);
      lampPoints().forEach((p, i) => {
        if (segmentDistance(p, g.lastPt, pt) < Math.max(13, scalePx() * 0.57))
          toggle(i);
      });
      toggle(shrineHit(pt));
      g.lastPt = pt;
    } else if (g.kind === "dial") {
      const i =
        distance(pt, g) < Math.max(20, scalePx() * 0.5) ? -1 : pointDial(pt);
      if (i === g.target) return;
      g.target = i;
      if (i >= 0) select(codes[i]);
      else set({ selection: g.previous });
    } else if (g.kind === "bridge") {
      const amt = g.index === 0 ? -dy : Math.abs(dx) > Math.abs(dy) ? dx : -dy;
      const n = Math.sign(amt) * Math.floor((Math.abs(amt) + 13) / 36);
      if (n !== g.steps && openLock() === g.index) {
        const sign = Math.sign(n - g.steps);
        for (
          let count = 0;
          count < Math.min(Math.abs(n - g.steps), 3) && openLock() === g.index;
          count++
        )
          adjust(g.index, sign);
        g.steps = n;
      }
    }
  }
  canvas.onpointermove = (e) => {
    const s = state(),
      pt = point(e);
    if (!press) {
      if (e.pointerType !== "mouse") return;
      const hit =
        s.phase === "quiz"
          ? shrineHit(pt) >= 0
          : s.phase === "walk"
            ? tabletHit(pt)
            : s.phase === "puzzle"
              ? pieceHit(pt) >= 0
              : s.phase === "align"
                ? bridgeHit(pt) >= 0
                : s.phase === "pass" || s.phase === "clear";
      canvas.style.cursor =
        s.busy || rotating
          ? "default"
          : hit
            ? "pointer"
            : ["walk", "align", "quiz", "puzzle"].includes(s.phase)
              ? "grab"
              : "default";
      return;
    }
    if (press.id === e.pointerId && !s.panel && press.phase === s.phase)
      drag(press, pt);
  };
  function cancel() {
    const g = press;
    press = null;
    canvas.style.cursor = "";
    if (!g || g.phase !== state().phase) return;
    if (g.kind === "world" && g.moved) spin(turnTarget(), false, true);
    if ((g.kind === "dial" || g.kind === "lights") && g.moved)
      set({ selection: g.previous });
  }
  canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
    if (press?.id === e.pointerId) cancel();
  };
  canvas.onpointerup = (e) => {
    const g = press,
      pt = point(e),
      s = state();
    if (!g || g.id !== e.pointerId) return;
    if (s.phase !== g.phase || s.busy || s.panel || rotating) return cancel();
    drag(g, pt);
    press = null;
    canvas.style.cursor = "";
    if (g.kind === "bridge") {
      if (!g.moved || (!g.steps && openLock() === g.index)) adjust(g.index);
      return;
    }
    if (g.kind === "piece") {
      const i = g.index;
      if (g.trail || (g.repeat && g.steps > 0)) return;
      if (i >= 0)
        operate(
          i,
          g.moved && l === 10 && i === 1
            ? Math.sign(g.y - pt.y) *
                Math.max(1, Math.round(Math.abs(g.y - pt.y) / 36)) || 1
            : 1,
        );
      else if (l === 6 && s.parts.includes(0) && g.moved) operate(1);
      return;
    }
    if (g.moved) {
      if (g.kind === "dial" && g.target >= 0) choose(codes[g.target]);
      if (
        g.kind === "lights" &&
        !state().mode &&
        score(current(), state().selection) === current().points
      )
        activateAltar();
      if (g.kind === "world") {
        const n =
          Math.abs(g.steps) < 0.13
            ? 0
            : Math.sign(g.steps) * Math.max(1, Math.round(Math.abs(g.steps)));
        lastTurn = s.turn + n;
        set({ turn: lastTurn, message: "" });
        spin(turnTarget(), false, true);
        save();
      }
      return;
    }
    if (s.phase === "pass") return proceed();
    if (s.phase === "clear") return next();
    if (s.phase === "quiz") {
      if (g.index >= 0 && g.index === shrineHit(pt)) touch(g.index);
    } else if (s.phase === "walk") {
      if (tabletHit(pt)) return touch(4);
      let i = nearest(pt, nodes.map(screen), Math.max(24, scalePx() * 1.02));
      if (
        (!sealed(l, s.turn) || !!s.index) &&
        i >= 0 &&
        (i <= progress() || i === branchPoint)
      )
        go(i);
      else turn(1);
    } else if (s.phase === "align") {
      if (endGate.ready()) go(door);
      else turn(1);
    }
  };
  function updatePlan(now: boolean) {
    const s = state(),
      ph = s.phase,
      parts = s.parts,
      pass = ph === "pass",
      late = ["align", "clear", "ending", "summary"].includes(ph);
    const count = parts.filter((i) => i >= 0).length,
      open = progress(),
      frac = (open - 1) / (last - 1);
    bridges.forEach((b, i) =>
      b.restore(
        i < open ? (pass && i === open - 1 ? "new" : "whole") : "ruin",
        now,
      ),
    );
    inlays.forEach((o, i) => (o.visible = i <= open));
    landings.slice(0, last + 1).forEach((g, i) => {
      const y = route[i].y + (i <= open ? 0 : -0.47);
      if (now) g.position.y = y;
      else
        gsap.to(g.position, {
          y,
          duration: 0.94,
          ease: "power2.inOut",
          overwrite: true,
        });
    });
    const opt = s.phase === "puzzle" || late;
    const active =
      ph === "align" || ph === "clear" || ph === "ending" || ph === "summary";
    endGate.pose(active, count, frac, now);
    gears.update(ph, parts, lastParts);
    if (l === 6)
      city.builds[0].visible = !(
        (ph === "puzzle" && parts.includes(0)) ||
        late
      );
    if (l === 3)
      city.builds.forEach((g, i) => {
        const y =
          [1.17, 0.43, 0.89][i] -
          (late
            ? 0
            : ph === "puzzle"
              ? (i === 1 ? count < 1 : i === 2 ? count < 2 : count < 3)
                ? 2.18
                : 0
              : 1.11 + (1 - frac) * 0.54);
        gsap.to(g.position, {
          y,
          duration: now ? 0 : 1.1,
          overwrite: true,
          ease: "power3.inOut",
        });
      });
    if (l === 4 && late)
      isles.forEach((a, i) => {
        const n = shrines[i];
        gsap.to(a.g.position, {
          x: n.x,
          y: n.y,
          z: n.z,
          duration: 0.77,
          overwrite: true,
        });
      });
    if (l === 10) {
      city.city.forEach((g, i) => {
        const angle = (i * tau) / 9 + 0.37,
          win = ph === "ending" || ph === "summary",
          awakened = late || (ph === "puzzle" && parts.includes(i % 3));
        const y = win
          ? 0.59 - 1.43 * Math.cos(angle - pi / 4)
          : awakened
            ? -0.67
            : -1.68 + frac * 1.08;
        const r = win ? 7.73 : 8.96;
        gsap.to(g.position, {
          x: Math.cos(angle) * r,
          z: Math.sin(angle) * r,
          y,
          duration: now ? 0 : 1.74,
          delay: win ? i * 0.29 : 0,
          overwrite: true,
        });
        const h = city.lamps[i];
        gsap.to(h.scale, {
          x: win ? 1 : 0.001,
          y: win ? 1 : 0.001,
          z: win ? 1 : 0.001,
          delay: win ? i * 0.3 : 0,
          duration: win ? 0.86 : 0,
          overwrite: true,
        });
      });
    }
  }
  function turnTarget() {
    let s = state();
    return (
      ((s.phase === "align"
        ? starts[l - 1] + s.turn
        : ["walk", "quiz", "puzzle"].includes(s.phase)
          ? s.turn
          : 0) *
        pi) /
      2
    );
  }
  function mountedLabels(phase: string) {
    const s = state();
    if (phase === "walk" || phase === "quiz") {
      place(
        "n4",
        phase === "walk"
          ? screen(route[s.index + 1].clone().add(v(0, 1.93, 0)))
          : altarPt(),
      );
    }
    if (phase === "quiz") {
      const mobile =
        (innerWidth / innerHeight <= 1 || innerWidth <= 760) &&
        !(innerHeight <= 540 && innerWidth > innerHeight);
      for (let i = 0; i < 4; i++) {
        const pt = screen(
          shrines[i]
            .clone()
            .add(v(0, current().type === "multiple" ? 1.15 : 0.81)),
        );
        const isLeft = i % 2 === 0;
        if (!mobile) {
          const width = innerWidth * 0.298;
          const x = isLeft
            ? T.MathUtils.clamp(pt.x, width, innerWidth * 0.332)
            : T.MathUtils.clamp(pt.x, innerWidth * 0.668, innerWidth - width);
          const y =
            i < 2
              ? T.MathUtils.clamp(
                  pt.y,
                  innerHeight * 0.345,
                  innerHeight * 0.416,
                )
              : T.MathUtils.clamp(
                  pt.y,
                  innerHeight * 0.625,
                  innerHeight * 0.713,
                );
          place("n" + i, { x, y });
        }
        place("mark" + i, pt);
        place("frag" + i, {
          x: T.MathUtils.clamp(pt.x, 89, innerWidth - 89),
          y: pt.y,
        });
      }
    }
    if (phase === "puzzle") {
      const spots = gears.anchors.map((x) => screen(x));
      for (let i = 0; i < spots.length; i++) {
        const pad = l === 7 || l === 5 ? 19 : l === 10 ? 73 : 48;
        const x = T.MathUtils.clamp(spots[i].x, pad, innerWidth - pad);
        const y = T.MathUtils.clamp(
          spots[i].y,
          innerHeight * 0.29,
          innerHeight * 0.78,
        );
        place("machine" + i, { x, y });
      }
    }
    if (phase === "align") {
      const view = endGate.project(screen, rotating || !!press);
      place("n8", view.a);
      place("n9", view.b);
      const k = openLock();
      const nav = document.querySelector("#alignText");
      let help =
        view.ready || s.busy
          ? "光路已重合 · 正在穿越"
          : k === undefined
            ? "左右拖动或轻触建筑，让两枚菱形重合"
            : [
                "上滑或轻触实心菱形，抬升断桥",
                "横拖或轻触空心菱形，滑动阶梯",
                "横拖或轻触实心菱形，转动悬桥",
              ][k];
      if (nav && nav.textContent !== help) nav.textContent = help;
    }
  }
  ticks.push((t, dt) => {
    if (!active()) return;
    const s = state(),
      ph = s.phase,
      q = current(),
      quiz = ph === "quiz",
      pass = ph === "pass",
      align = ph === "align",
      walk = ph === "walk",
      moved = ph !== latest;
    const station = route[s.index + 1],
      selected = (pass && !s.selection.length ? q.answer : s.selection)
        .map((x) => codes.indexOf(x))
        .filter((i) => i !== -1);
    const key = [...s.parts, 99, ...s.controls].join(",");
    if (moved || lastParts !== key) {
      updatePlan(!latest);
      lastParts = key;
    }
    if (moved) {
      let first = !latest;
      latest = ph;
      phaseTime = t;
      lastTurn = s.turn;
      auto = false;
      if (align || quiz || walk || ph === "puzzle")
        spin(
          turnTarget(),
          first || Math.abs(turnTarget() - root.rotation.y) < 0.001,
        );
      if (pass) {
        sfx("turn");
        glow(station);
        if (q.type === "fill")
          isles.slice(0, 2).forEach((o, i) => {
            const n = shrines[i],
              dest = route[s.index + 2];
            gsap.to(o.g.position, {
              x: dest.x + (i ? 1 : -1),
              z: dest.z,
              y: dest.y - 0.6,
              duration: 1.34,
              ease: "power2.inOut",
              overwrite: true,
            });
          });
      } else if (quiz || ph === "puzzle" || align) {
        if (l !== 4 || ph !== "puzzle")
          isles.forEach((o, i) => {
            const n = shrines[i];
            gsap.to(o.g.position, {
              x: n.x,
              z: n.z,
              y: n.y,
              duration: 0.73,
              overwrite: true,
            });
          });
      }
    }
    if (s.turn !== lastTurn) {
      lastTurn = s.turn;
      spin(turnTarget());
    }
    if ((quiz || pass) && s.focus !== lastFocus) {
      lastFocus = s.focus;
      let i = selected.at(-1);
      if (i !== undefined) {
        const dir = shrines[i].clone().sub(station),
          a = Math.atan2(-dir.z, dir.x),
          b = hand.rotation.y;
        gsap.to(hand.rotation, {
          y: b + Math.atan2(Math.sin(a - b), Math.cos(a - b)),
          duration: press?.kind === "dial" ? 0.15 : 0.42,
          ease: "back.out(1.27)",
          overwrite: true,
        });
        sfx("turn");
      }
    }
    if (s.bad !== lastBad) {
      lastBad = s.bad;
      if (quiz)
        for (let i of selected)
          gsap.fromTo(
            isles[i].g.position,
            { y: shrines[i].y },
            {
              y: shrines[i].y - 0.51,
              yoyo: true,
              repeat: 1,
              duration: 0.28,
              overwrite: true,
            },
          );
    }
    const elapsed = t - phaseTime;
    if (pass && !auto && !rotating && elapsed > 0.99 && s.busy) {
      auto = true;
      go(s.index + 2);
    }
    if (moving) {
      const next = steps[0],
        a = nodes[pos],
        b = nodes[next];
      const edge = edges().find(
        (e) => (e.a === pos && e.b === next) || (e.b === pos && e.a === next),
      );
      let seam = pos === last + 1 && next === last + 2;
      fraction = seam
        ? 1
        : Math.min(1, fraction + (dt * 4.69) / Math.max(0.2, a.distanceTo(b)));
      if (edge?.walk)
        currentPos.copy(edge.walk(pos === edge.a ? fraction : 1 - fraction));
      else {
        currentPos.lerpVectors(a, b, fraction);
        if (next === door && pos === last + 2)
          currentPos.y = a.y + plan.rise * Math.min(1, fraction * 1.46);
      }
      if (!seam) {
        let angle = Math.atan2(b.x - a.x, b.z - a.z),
          r = char.root.rotation.y;
        char.root.rotation.y +=
          Math.atan2(Math.sin(angle - r), Math.cos(angle - r)) *
          Math.min(1, dt * 14);
        if (t - stepTime > 0.229) {
          sfx("step");
          stepTime = t;
        }
      }
      if (fraction >= 1) {
        pos = next;
        currentPos.copy(nodes[pos]);
        steps.shift();
        fraction = 0;
        if (!steps.length) arrive();
      }
    }
    if (!moving) {
      const d = 0.58 - root.rotation.y - char.root.rotation.y;
      char.root.rotation.y +=
        Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 3);
    }
    char.lit = pass ? 1 : 0;
    char.root.position.copy(currentPos);
    char.root.position.y += quiz || (pass && !auto) ? 0.19 : 0.056;
    shadow.position.copy(char.root.position);
    dial.position.copy(station);
    dial.visible = quiz || pass;
    monument.position.copy(station);
    monument.visible = walk && !moving;
    if (plan.secret) {
      monument.rotation.y = (-plan.secret * pi) / 2 + 0.79;
      monument.visible = walk && !moving && (!!s.index || !sealed(l, s.turn));
    }
    isles.forEach(({ g, lamp, lit }, i) => {
      let on = selected.includes(i),
        multi = (quiz || pass) && q.type === "multiple";
      lamp.scale.y = T.MathUtils.damp(lamp.scale.y, multi ? 1 : 0.001, 8, dt);
      lit.position.y = (multi ? 1.07 : 0.69) + Math.sin(2 * t + i) * 0.067;
      lit.scale.setScalar(on ? 1.34 : multi ? 0.001 : 0.68);
      lit.rotation.y = t * 1.22;
      const target = g.position.clone().add(lit.position);
      const link = selected[(selected.indexOf(i) + 1) % selected.length];
      spokes[i].visible = (quiz || pass) && on;
      if (spokes[i].visible)
        beam(spokes[i], station.clone().add(v(0, 0.26, 0)), target);
      wires[i].visible = multi && on && selected.length > 1;
      if (wires[i].visible)
        beam(
          wires[i],
          target,
          isles[link].g.position.clone().add(isles[link].lit.position),
        );
    });
    let mobile = innerWidth / innerHeight < 1;
    let zoom =
      ph === "ending" || ph === "summary"
        ? 0.715
        : l === 10
          ? mobile
            ? 0.76
            : 0.82
          : quiz
            ? 0.958
            : l === 3
              ? 0.91
              : 1;
    if ((align || walk || quiz || ph === "puzzle") && mobile)
      zoom *= 1 - 0.23 * Math.abs(Math.sin(root.rotation.y));
    if (mobile && [2, 4, 9].includes(l)) zoom *= 0.85;
    if (ph === "puzzle" && l === 10) zoom = mobile ? 0.81 : 0.92;
    cam.zoom = T.MathUtils.damp(cam.zoom, zoom, ph === "ending" ? 0.79 : 6, dt);
    cam.updateProjectionMatrix();
    root.updateMatrixWorld(true);
    mountedLabels(ph);
    const quiet =
      !moving && !rotating && !press && !s.busy && !s.panel && !document.hidden;
    alignedFor = align && quiet && endGate.ready() ? alignedFor + dt : 0;
    revealedFor =
      walk &&
      quiet &&
      plan.secret &&
      !s.index &&
      !sealed(l, s.turn) &&
      !s.message &&
      pos === 0
        ? revealedFor + dt
        : 0;
    if (alignedFor > 0.5) {
      alignedFor = 0;
      go(door);
    }
    if (revealedFor > 0.55) {
      revealedFor = 0;
      go(s.index + 1);
    }
    if (press && (s.panel || press.phase !== ph || document.hidden)) cancel();
    if (press?.repeat && ph === "puzzle") {
      press.held += dt;
      if (press.held > 0.38 + press.steps * 0.85) {
        press.steps++;
        operate(3);
      }
    }
    let target = walk
      ? station
      : align
        ? endGate.ready()
          ? endGate.end
          : endGate.tip
        : currentPos;
    if (ph === "puzzle" && elapsed > 6) {
      let i = trials[l - 1].goal.find((x) => !s.parts.includes(x));
      if (i !== undefined) target = gears.anchors[i] || target;
    }
    guide.position.lerp(
      target
        .clone()
        .add(v(0.45 * Math.sin(t), 1.48 + 0.11 * Math.cos(t * 2), 0.56)),
      Math.min(1, dt * 2.7),
    );
  });
  return { turn, touch, adjust, go };
}
