import { create } from "zustand";
import { sfx } from "./sound";
export interface Question {
  id: number;
  number: number;
  level: number;
  chapter: number;
  type: "single" | "multiple" | "fill";
  text: string;
  options: string[];
  answer: string[];
  accepted?: string[][];
  decoys?: string[];
  points: number;
  mechanism: string;
  explanation: string;
  verse: string;
  hint: string;
  note?: string;
}
export let bank: Question[] = [];
export function loadBank(data: Question[]) {
  bank = data;
}
export const titles = [
  "云端的起点",
  "分岔的道路",
  "生长的城堡",
  "分离的庭院",
  "双生之塔",
  "无尽的回廊",
  "边界之门",
  "隐藏的世界",
  "千面之镜",
  "永恒的构造",
];
export const chapters = ["初生之岛", "错位之城", "永恒之塔"];
export const codes = ["A", "B", "C", "D"];
export const modes = ["自由探索", "正式挑战"];
export function qs(l: number) {
  return bank.filter((q) => q.level === l);
}
export const starts = [1, -1, 2, -1, 1, 2, -1, 2, 1, -1];
const norm = (str: string) =>
  (str || "")
    .normalize("NFKC")
    .replace(/[\s。.,;，；()]/g, "")
    .toLowerCase();
const retryLines = [
  "光落在了另一条路上，再试一次吧。",
  "换一个角度，或许就能看见答案。",
  "慢慢来，光鸟陪你再走一遍。",
  "这条路有些朦胧，听听光鸟的提示。",
  "不妨在桥边歇一歇，再看一眼。",
  "灯还亮着，我们换条路试试。",
];
export const lampHint = (points: number) =>
  points === 1
    ? "亮着的灯都对，还有星光在等你。"
    : "有盏灯迷了路，轻触它就能熄灭。";
const matchesBlank = (q: Question, value: string, i: number) =>
  [q.answer[i], ...(q.accepted?.[i] || [])].some(
    (x) => norm(x) === norm(value),
  );
export function score(q: Question, a: string[]) {
  if (q.type === "fill")
    return q.answer.reduce(
      (n, _, i) => n + (matchesBlank(q, a[i], i) ? 2 : 0),
      0,
    );
  if (!a.length || a.some((x) => !q.answer.includes(x))) return 0;
  return new Set(a).size === q.answer.length
    ? q.points
    : q.type === "multiple"
      ? 1
      : 0;
}
type RecordItem = { first: string[]; points: number; solved: boolean };
export type Phase =
  | "home"
  | "intro"
  | "walk"
  | "quiz"
  | "pass"
  | "puzzle"
  | "align"
  | "clear"
  | "ending"
  | "summary";
type Run = {
  level: number;
  index: number;
  phase: Phase;
  records: Record<number, RecordItem>;
};
type State = Run & {
  mode: number;
  sound: boolean;
  panel: string;
  selection: string[];
  message: string;
  bad: number;
  busy: boolean;
  parts: number[];
  review: number;
  session: number;
  turn: number;
  focus: number;
  tour: boolean;
  controls: number[];
  correction: number;
};
const initial = (): Run => ({ level: 1, index: 0, phase: "home", records: {} });
const key = (mode: number) => "prism.v2." + mode;
export function read(mode: number): Run | null {
  try {
    return JSON.parse(localStorage.getItem(key(mode)) || "null");
  } catch {
    return null;
  }
}
export const useGame = create<State>(() => ({
  ...initial(),
  mode: 0,
  sound: true,
  panel: "",
  selection: [],
  message: "",
  bad: 0,
  busy: false,
  parts: [],
  review: 0,
  session: 0,
  turn: 0,
  focus: 0,
  controls: [0, 0, 0],
  correction: 8,
  tour: false,
}));
export const state = useGame.getState,
  set = useGame.setState;
export function save() {
  const {
    review,
    mode,
    phase,
    level,
    index,
    records,
    parts,
    controls,
    correction,
    turn,
  } = state();
  if (review || state().tour || phase === "home" || phase === "intro") return;
  try {
    localStorage.setItem(
      key(mode),
      JSON.stringify({
        phase: phase === "ending" ? "summary" : phase,
        level,
        index,
        records,
        parts,
        controls,
        correction,
        turn,
      }),
    );
  } catch {
    set({ message: "浏览器阻止了本地存档，请允许网站数据。" });
  }
}
export const current = () => qs(state().level)[state().index];
export function fresh(r: Run, review = 0) {
  set({
    ...r,
    review,
    tour: false,
    session: state().session + 1,
    busy: false,
    turn: 0,
    panel: "",
    selection: [],
    parts: [],
    message: "",
    focus: 0,
    controls: [0, 0, 0],
    correction: 8,
  });
}
export function start(resume = false) {
  let old = resume && read(state().mode);
  if (old) {
    fresh(old);
    const r = old as Partial<State>;
    set({
      parts: r.parts || [],
      turn: r.turn || 0,
      controls: r.controls || [0, 0, 0],
      correction: r.correction ?? 8,
    });
  } else fresh({ ...initial(), phase: "intro" });
}
export function enter() {
  fresh({ ...initial(), phase: "walk" });
  save();
}
export function leave() {
  fresh(initial());
}
export function visitLevel(level: number) {
  fresh({ ...initial(), level, phase: "walk" });
  set({ tour: true, mode: 0 });
}
export function reviewQuestion(q: Question) {
  fresh(
    {
      ...state(),
      level: q.level,
      index: qs(q.level).indexOf(q),
      phase: "quiz",
    },
    q.id,
  );
}
export function results() {
  const r = read(state().mode);
  if (r) fresh({ ...r, phase: "summary" });
}
export function select(value: string, slot?: number) {
  let { selection: a, phase, busy } = state(),
    q = current();
  if (phase !== "quiz" || busy) return;
  let b = a.slice();
  if (q.type === "single") b = [value];
  else if (q.type === "multiple")
    b = a.includes(value)
      ? a.filter((x) => x !== value)
      : a.concat(value).sort();
  else {
    let i = slot ?? q.answer.findIndex((_, j) => !b[j]);
    if (i === -1) i = 0;
    b[i] = value;
  }
  set({ selection: b, message: "", focus: state().focus + 1 });
}
// A preview only changes selection. A deliberate release commits it.
export function choose(value: string, slot?: number) {
  const s = state();
  if (s.phase !== "quiz" || s.busy || s.panel || !value) return;
  const q = current();
  select(value, slot);
  const a = state().selection;
  if (
    q.type === "single" ||
    (!s.mode && q.type === "fill" && q.answer.every((_, i) => !!a[i])) ||
    (!s.mode && q.type === "multiple" && score(q, a) === q.points)
  )
    submit();
}
export function activateAltar() {
  const s = state();
  if (s.phase !== "quiz" || s.panel || s.busy) return;
  const q = current();
  if (q.type === "single" || !s.selection.some((x) => x?.trim())) return;
  submit();
}
export function submit() {
  let { records, selection: a, busy, phase, review, mode } = state(),
    q = current();
  if (phase !== "quiz" || busy) return;
  let n = score(q, a),
    ok = n === q.points,
    prev = records[q.id];
  if (!review) {
    let rec = {
      first: prev?.first || a,
      points: mode && prev ? prev.points : n,
      solved: ok,
    };
    set({ records: { ...records, [q.id]: rec } });
  }
  if (ok) {
    sfx("pass");
    set({ phase: "pass", busy: true, message: "" });
  } else {
    const missing = !a.some(Boolean);
    const partial = missing
      ? "先放下一枚答案，光鸟会等你。"
      : q.type === "multiple"
        ? lampHint(n)
        : q.type === "fill"
          ? n
            ? matchesBlank(q, a[0], 0)
              ? "第一处已亮，再看看第二处。"
              : "第二处已亮，再看看第一处。"
            : q.answer.length > 1
              ? "别急，再读一读两处铭文。"
              : "让光鸟陪你，再找一枚铭文。"
          : retryLines[(q.id - 1 + state().bad) % retryLines.length];
    sfx("wrong");
    set({
      ...(q.type === "fill" && !mode
        ? {
            selection: a.map((v, i) => (matchesBlank(q, v, i) ? v : "")),
          }
        : {}),
      bad: state().bad + 1,
      message:
        partial + (mode && !prev && !review ? "　首次 " + n + " 分" : ""),
    });
  }
  save();
}
export function proceed() {
  let { level, index, review, busy } = state();
  if (busy || state().phase !== "pass") return;
  if (review) return results();
  const over = index === qs(level).length - 1;
  set({
    index: over ? index : index + 1,
    phase: over ? (level === 1 ? "align" : "puzzle") : "quiz",
    selection: [],
    message: "",
    focus: 0,
    controls: [0, 0, 0],
    correction: 8,
    turn: 0,
  });
  save();
}
export function next() {
  const { level } = state();
  if (state().phase !== "clear") return;
  if (state().tour && level !== 10) {
    set({ panel: "map" });
    return;
  }
  if (level === 10) set({ phase: "ending" });
  else fresh({ ...state(), level: level + 1, index: 0, phase: "walk" });
  save();
}
export const trials = [
  { title: "", items: [], goal: [], hint: "" },
  {
    title: "分解任务 · 按开发顺序贯通三条支路",
    items: ["实现", "分析", "设计"],
    goal: [1, 2, 0],
    hint: "先分析需求，再设计方案，最后实现。",
  },
  {
    title: "增量交付 · 从能独立通行的基座逐层建造",
    items: ["瞭望塔", "渡桥", "基座"],
    goal: [2, 1, 0],
    hint: "基座可立足，渡桥可通行，最后建造瞭望塔。",
  },
  {
    title: "聚合计算功能 · 仅保留必要的跨塔通道",
    items: ["加法", "界面绘制", "减法", "拆除冗桥"],
    goal: [0, 2, 3],
    hint: "将加法和减法归入同一模块，再拆除冗余桥梁。",
  },
  {
    title: "把所有符号放入集合 · 重复元素会合并",
    items: ["△", "○", "◇", "○", "△", "□"],
    goal: [0, 1, 2, 3, 4, 5],
    hint: "逐一点亮六个符号，观察它们合并成四种元素。",
  },
  {
    title: "抽象回廊 · 隐去装饰，再将阶梯滑入缺口",
    items: ["隐藏装饰", "移动阶梯"],
    goal: [0, 1],
    hint: "先隐藏无关细节，再滑动或点击阶梯。",
  },
  {
    title: "验证 [0,100] 的两端及其内外相邻整数",
    items: ["99", "50", "-1", "0", "101", "10", "100", "1"],
    goal: [0, 2, 3, 4, 6, 7],
    hint: "以 0 和 100 为中心，各取自身、左邻和右邻。",
  },
  {
    title: "封装塔心 · 关闭私有入口，保留公共接口",
    items: ["− 密钥", "+ 调用", "− 缓存", "− 状态"],
    goal: [0, 2, 3],
    hint: "UML 的减号代表私有，保留带加号的入口。",
  },
  {
    title: "替换承重模块 · 保持原契约「承重 ≥ 8，无额外条件」",
    items: ["需双支点 · 12", "单支点 · 6", "单支点 · 10"],
    goal: [2, 3, 3, 3],
    hint: "选单支点且承重不减的构件，再三次调用相同接口。",
  },
  {
    title: "测试塔群 · 逐个运行断言，修正失败的期望值",
    items: ["桥长  2 + 3 = 5", "高度  3 × 3 = 8", "转角  180 ÷ 2 = 90"],
    goal: [0, 1, 2],
    hint: "第二座塔的实际高度是 9。上滑或轻触红色水晶，把期望值调到 9 即可重新测试。",
  },
];
export function operate(i: number, steps = 1) {
  const s = state();
  if (s.phase !== "puzzle" || s.panel || s.busy || i < 0) return;
  if (s.level === 9 && s.parts.length > 0 !== (i === 3)) return;
  if (s.level === 6 && i !== Number(s.parts.includes(0))) return;
  if (
    s.level === 10 &&
    i === 1 &&
    s.parts.includes(-1) &&
    !s.parts.includes(1)
  ) {
    const prev = s.correction;
    let n = (prev + (steps % 13) + 13) % 13;
    if (
      prev === 9 ||
      (prev < 9 && prev + steps > 9) ||
      (prev > 9 && prev + steps < 9)
    )
      n = 9;
    set({ correction: n });
    save();
  }
  puzzle(i);
}
export function puzzle(i: number) {
  let { level: l, parts: a, phase } = state();
  if (phase !== "puzzle" || state().busy || state().panel) return;
  let { goal, items } = trials[l - 1],
    order = [2, 3, 6, 9].includes(l);
  if (l === 10 && i === 1 && state().correction !== 3 * 3) {
    sfx("wrong");
    set({
      parts: a.includes(-1) ? a : a.concat(-1),
      message: "实际高度为 9 · 上下拖动红水晶调整期望值，轻触可加一。",
    });
    save();
    return;
  }
  if (i !== 3 || l !== 9) if (a.includes(i)) return;
  if (
    !goal.includes(i) ||
    (order && i !== goal[a.length]) ||
    (l === 4 && i === 3 && a.length < 2)
  ) {
    sfx("wrong");
    return set({ message: trials[l - 1].hint, bad: state().bad + 1 });
  }
  let b = a.concat(i),
    msg =
      l === 5
        ? "集合 { " + [...new Set(b.map((j) => items[j]))].join("，") + " }"
        : l === 9
          ? ["", "替换成功", "转桥已旋转", "平台已升起", "通道已伸展"][b.length]
          : l === 10
            ? "断言通过"
            : "法则已生效";
  sfx("turn");
  if (b.filter((j) => j >= 0).length === goal.length) {
    set({ phase: "align", parts: b, message: msg, turn: 0 });
    save();
    sfx("pass");
  } else set({ parts: b, message: msg });
  save();
}
export function title(n: number) {
  return n >= 90
    ? "世界构造者"
    : n >= 80
      ? "空间建筑师"
      : n >= 70
        ? "逻辑守护者"
        : n >= 60
          ? "知识旅行者"
          : "初醒的拾光者";
}
