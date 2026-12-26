import { locks, need, atlas } from "./src/atlas";
import * as G from "./src/game";
import * as T from "three";
import { gsap } from "gsap";
import { buildWorld } from "./src/world";
import { palettes } from "./src/art";
import bank from "./public/questions.json";
import assert from "node:assert/strict";
let mem: any = {},
  el: any = { style: {}, setPointerCapture() {}, classList: { toggle() {} } };
const labels: any = {};
const byId = (id: string) =>
  (labels[id] ??= { style: {}, getBoundingClientRect: () => null });
const touch = (name: string) => {
  const { left, top } = byId(name).style;
  const e = {
    clientX: parseFloat(left),
    clientY: parseFloat(top),
    isPrimary: true,
    pointerId: 1,
    button: 0,
  };
  assert(Number.isFinite(e.clientX + e.clientY), name);
  el.onpointerdown(e);
  el.onpointerup(e);
};
Object.assign(globalThis, {
  localStorage: {
    getItem: (k: string) => mem[k],
    setItem: (k: string, v: string) => (mem[k] = v),
  },
  document: { querySelector: () => el, getElementById: byId },
  innerWidth: 1000,
  innerHeight: 600,
});
G.loadBank(bank as G.Question[]);
for (const name of ["verse", "hint"] as const) {
  assert(G.bank.every((q) => q[name]?.trim()));
  assert.equal(
    new Set(G.bank.map((q) => q[name])).size,
    40,
    name + " must be unique for every question",
  );
}
for (let q of G.bank) {
  assert.equal(G.score(q, q.answer), q.points);
  assert.equal(G.score(q, []), 0);
  if (q.type === "multiple") {
    assert.equal(G.score(q, [q.answer[0]]), 1);
    assert.equal(G.score(q, ["A", "B", "C", "D"]), 0);
  }
  if (q.type === "fill" && q.answer.length === 2)
    assert.equal(G.score(q, [q.answer[0]]), 2);
}
let cam = new T.OrthographicCamera(-10, 10, 7, -7, 0.1, 144);
cam.position.set(38, 38, 38);
cam.lookAt(0, 0, 0);
cam.updateMatrixWorld();
let time = 0,
  tests = 0;
for (let mode = 0; mode < 2; mode++) {
  G.set({ mode });
  G.enter();
  for (let l = 1; l <= 10; l++) {
    const ticks: any[] = [],
      g = new T.Group(),
      ctl = buildWorld(g, palettes[+(l > 3) + +(l > 7)], ticks, cam);
    function advance(sec = 4) {
      for (let i = 0; i < sec * 20; i++) {
        time += 0.05;
        gsap.globalTimeline.time(time, false);
        for (let tick of ticks) tick(time, 0.05);
      }
    }
    advance(2);
    if (atlas[l - 1].secret)
      for (let i = 0; i < atlas[l - 1].secret!; i++) {
        ctl.turn(1);
        advance(1.5);
      }
    if (!atlas[l - 1].secret) touch("n4");
    advance();
    for (let q of G.qs(l)) {
      assert.equal(G.state().phase, "quiz");
      assert.equal(G.current().id, q.id);
      if (q.id === 1 || q.id === 21 || q.id === 31) {
        if (q.id === 21) G.select("A");
        if (q.id === 31) G.select(q.answer[0]);
        G.submit();
        assert.equal(G.state().phase, "quiz");
        advance();
        G.set({ selection: [] });
      }
      for (let a of q.answer) {
        if (q.type === "fill") {
          if (mode) G.select(a);
          else G.choose(a);
        } else touch("mark" + G.codes.indexOf(a));
      }
      if (mode && q.type !== "single") {
        assert.equal(G.state().phase, "quiz");
        touch("n4");
      }
      assert.equal(G.state().phase, "pass", "direct " + q.id + " mode " + mode);
      advance(5);
      assert.equal(G.state().phase, "pass");
      assert.equal(G.state().busy, false);
      G.proceed();
      advance(2);
      tests++;
    }
    if (l !== 1) {
      for (let i of G.trials[l - 1].goal) {
        G.operate(i);
        advance(1);
        if (l === 10 && i === 1) {
          assert.equal(G.state().parts.includes(-1), true);
          G.operate(i);
        }
      }
    }
    assert.equal(G.state().phase, "align");
    advance(2);
    ctl.touch(11);
    assert(!G.state().busy);
    for (let i = 0; i < Math.abs(G.starts[l - 1]); i++) {
      ctl.turn(-Math.sign(G.starts[l - 1]));
      advance(2);
    }
    if (locks(l).length) {
      ctl.touch(11);
      assert(!G.state().busy);
    }
    for (let k of locks(l))
      for (let j = 0; j < need(l, k); j++) {
        touch(k === 1 ? "n9" : "n8");
        advance(1.5);
      }
    advance(7);
    assert.equal(
      G.state().phase,
      "clear",
      "exit " + l + " " + JSON.stringify(G.state().message),
    );
    console.log(mode, l, "ok");
    G.next();
  }
  assert.equal(G.state().phase, "ending");
  const run = G.read(mode)!;
  let score = Object.values(run.records).reduce((n, r) => n + r.points, 0);
  assert.equal(score, mode ? 94 : 100);
  assert.equal(Object.keys(run.records).length, 40);
  G.leave();
  G.start(true);
  assert.equal(G.state().phase, "summary");
  G.reviewQuestion(G.bank[0]);
  G.results();
  assert.equal(G.state().phase, "summary");
}
console.log(tests, "passes");
process.exit(0);
