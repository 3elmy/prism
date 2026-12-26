import React, { useLayoutEffect, useEffect, useRef, useState } from "react";
import {
  Compass,
  MapTrifold,
  Camera,
  Eye,
  ArrowLeft,
  ArrowRight,
  ArrowsOut,
  ArrowsIn,
  CaretLeft,
  CaretRight,
  Check,
  Feather,
  GearSix,
  Headphones,
  SpeakerHigh,
  SpeakerSlash,
  X,
  BookOpen,
  StarFour,
} from "@phosphor-icons/react";
import { gsap } from "gsap";
import {
  visitLevel,
  useGame,
  state,
  set,
  select,
  submit,
  start,
  enter,
  leave,
  read,
  qs,
  current,
  bank,
  Question,
  reviewQuestion,
  results,
  title,
  codes,
  modes,
  chapters,
  titles,
  proceed,
  next,
  operate,
  choose,
  activateAltar,
  lampHint,
  trials,
} from "./game";
import { audio, sfx } from "./sound";
import { createScene } from "./scene";
import { buildWorld } from "./world";
import { plates, Photo, viewPhoto } from "./lens";
import { sealed } from "./world";
import { atlas, locks, need, keys } from "./atlas";
import { purpose } from "./mechanisms";
import "./refine.css";
let actions: ReturnType<typeof buildWorld> | undefined;
function mode() {
  set({ mode: 1 - state().mode });
}
function begin() {
  if (read(state().mode)) set({ panel: "replace" });
  else start();
}
function Home() {
  let { mode: m } = useGame(),
    saved = read(m);
  return (
    <section className="home">
      <svg
        className="sigil"
        viewBox="0 0 140 100"
        fill="none"
        stroke="currentColor"
      >
        <circle cx="70" cy="49" r="32" />
        <path d="M70 4 95 65 45 65Z M70 4V91 L45 65 M70 91 95 65 M58 34 82 34 70 65Z M14 49H126" />
        <path
          d="M70 36Q71 48 80 49Q71 50 70 62Q69 50 60 49Q69 48 70 36M32 49l-4-3-4 3 4 3Zm76 0 4-3 4 3-4 3Z"
          fill="currentColor"
        />
      </svg>
      <h1>折光之境</h1>
      <div className="en">PRISM</div>
      <button
        className="primary"
        onClick={() => (saved ? start(true) : begin())}
      >
        <span>{saved ? "继续旅程" : "开始旅程"}</span>
      </button>
      <div className="mode">
        <button aria-label="上一种模式" onClick={mode}>
          <CaretLeft />
        </button>
        <button onClick={mode}>{modes[m]}</button>
        <button aria-label="下一种模式" onClick={mode}>
          <CaretRight />
        </button>
      </div>
      {saved && (
        <button className="again" onClick={begin}>
          开始新旅程
        </button>
      )}
      {m === 1 && <small>仅记录首次作答的成绩</small>}
    </section>
  );
}
const close = () => set({ panel: "" });
function explanation(q: Question) {
  return (
    <>
      <strong>
        {q.type === "fill"
          ? q.answer.join(" · ")
          : q.answer
              .map((x) => x + " " + q.options[codes.indexOf(x)])
              .join("　")}
      </strong>
      <p>{q.explanation}</p>
      {q.note && <small>{q.note}</small>}
    </>
  );
}
function QuestionText({ q }: { q: Question }) {
  const { mode, selection } = useGame();
  return (
    <>
      {q.text.split(/_+/).map((text, i) => (
        <React.Fragment key={i}>
          {text}
          {q.type === "fill" &&
            i < q.answer.length &&
            (mode ? (
              <input
                aria-label={"第" + (i + 1) + "空"}
                value={selection[i] || ""}
                onKeyDown={(e) => {
                  if (
                    e.key !== "Enter" ||
                    e.nativeEvent.isComposing ||
                    e.keyCode === 229
                  )
                    return;
                  e.preventDefault();
                  const next = e.currentTarget
                    .closest(".stem")
                    ?.querySelectorAll("input")[i + 1];
                  if (next) next.focus();
                  else activateAltar();
                }}
                onChange={(e) => select(e.target.value, i)}
                enterKeyHint={i === q.answer.length - 1 ? "done" : "next"}
                autoComplete="off"
                spellCheck={false}
              />
            ) : (
              <button
                className="slot"
                data-slot={i}
                onClick={() => select("", i)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  choose(e.dataTransfer.getData("text/plain"), i);
                }}
              >
                {selection[i] || "　　　 "}
              </button>
            ))}
        </React.Fragment>
      ))}
    </>
  );
}
function fragments(q: Question) {
  let x = q.answer.concat(q.decoys || []);
  let r = q.id * 13;
  for (let i = x.length - 1; i > 0; i--) {
    r = (r * 947 + 461) % 23431;
    let j = r % (i + 1);
    [x[j], x[i]] = [x[i], x[j]];
  }
  return x;
}
function Guidance({ children }: { children: React.ReactNode }) {
  const s = useGame(),
    q = current();
  // A moment of quiet after a sweep lets the traveller finish choosing.
  // No grading or answer-specific clues before a formal submission.
  const [seen, show] = useState<string[] | null>(null);
  useEffect(() => {
    if (
      s.mode ||
      s.panel ||
      s.message ||
      q.type !== "multiple" ||
      !s.selection.length
    )
      return;
    const lightScore = score(q, s.selection);
    if (lightScore === q.points) return;
    const id = setTimeout(
      () => show(s.selection),
      lightScore === 0 ? 700 : 3400,
    );
    return () => clearTimeout(id);
  }, [q, s.mode, s.selection, s.panel, s.message]);
  const text =
    s.message ||
    (seen === s.selection && !s.mode ? lampHint(score(q, s.selection)) : "");
  return (
    <div
      className={"instruction" + (text ? " whisper" : "")}
      aria-live="polite"
      aria-atomic="true"
    >
      {text ? (
        <div key={s.bad + "-" + text} className="birdWords">
          <span>
            <Feather aria-hidden="true" weight="duotone" />
            {text}
          </span>
          {!text.startsWith("浏览器") && <strong>{q.hint}</strong>}
        </div>
      ) : (
        children
      )}
    </div>
  );
}
function Quiz() {
  let s = useGame(),
    q = current(),
    fill = q.type === "fill",
    multi = q.type === "multiple";
  const [ghost, move] = useState<{ x: number; y: number; t: string } | null>(
    null,
  );
  const drag = useRef<{ x: number; y: number } | null>(null);
  return (
    <div className={"question " + (fill ? "fill" : "")}>
      <div className="verse">
        <div className="kicker">
          {q.mechanism}　·　{fill ? "填空" : multi ? "多选" : "单选"}　
          {q.points} 分
        </div>
        <div className="stem">
          <QuestionText q={q} />
          {!fill && (
            <button title="展开阅读" onClick={() => set({ panel: "read" })}>
              <BookOpen />
            </button>
          )}
        </div>
      </div>
      {!fill && (
        <>
          <div
            className={"runes" + (s.turn % 4 !== 0 ? " turned" : "")}
            aria-hidden="true"
          >
            {codes.map((c, i) => (
              <span key={c} data-on={s.selection.includes(c)} id={"mark" + i}>
                {c}
              </span>
            ))}
          </div>
          <div className="choices">
            {q.options.map((o, i) => (
              <button
                id={"n" + i}
                key={i}
                aria-pressed={s.selection.includes(codes[i])}
                className={"option side" + i}
                onClick={() => choose(codes[i])}
              >
                <b>{codes[i]}</b>
                <span>{o}</span>
              </button>
            ))}
          </div>
        </>
      )}
      {fill && !s.mode && (
        <div className="shards">
          {fragments(q).map((f, j) => (
            <button
              key={f}
              id={"frag" + j}
              className={s.selection.includes(f) ? "used" : ""}
              onPointerDown={(e) => {
                drag.current = { x: e.clientX, y: e.clientY };
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                let d = drag.current;
                if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 9)
                  move({ x: e.clientX, y: e.clientY, t: f });
              }}
              onPointerCancel={() => {
                move(null);
                drag.current = null;
              }}
              onPointerUp={(e) => {
                if (!drag.current) return;
                drag.current = null;
                if (ghost) {
                  let el = document.elementFromPoint(
                    e.clientX,
                    e.clientY,
                  ) as HTMLElement;
                  if (el?.dataset.slot) choose(f, Number(el.dataset.slot));
                  move(null);
                } else choose(f);
              }}
              onClick={(e) => {
                if (e.detail === 0) choose(f);
              }}
            >
              {f}
            </button>
          ))}
        </div>
      )}
      {ghost && (
        <div className="ghost" style={{ left: ghost.x, top: ghost.y }}>
          {ghost.t}
        </div>
      )}
      <span
        aria-hidden="true"
        id="n4"
        className={
          "orbit " +
          ((multi && s.selection.length) || (fill && s.mode) ? "charged" : "")
        }
      />
      <button
        className="wander"
        title="暂离石碑，在已修复的道路上探索"
        onClick={() =>
          set({
            phase: "walk",
            turn: atlas[s.level - 1].secret || 0,
            message: "点击已修复的平台可以返回。触碰石碑继续答题。",
          })
        }
      >
        <Compass />
        探索
      </button>
      <Guidance>
        {fill
          ? s.mode
            ? "输入后按回车，或触碰拾光者作答"
            : "轻触或拖入铭文，填满即修复"
          : multi
            ? s.mode
              ? "点按或划过灯塔 · 点拾光者计分"
              : "点按或划过灯塔 · 选齐自动共鸣"
            : "点灯台或答案 · 从拾光者拖向灯台，松手作答"}
      </Guidance>
    </div>
  );
}
function Passage() {
  const s = useGame(),
    q = current(),
    won = s.phase === "clear";
  const [paused, pause] = useState(false);
  const [visible, show] = useState(!document.hidden);
  useEffect(() => {
    const change = () => show(!document.hidden);
    document.addEventListener("visibilitychange", change);
    return () => document.removeEventListener("visibilitychange", change);
  }, []);
  const shownMap = useRef(false);
  useEffect(() => {
    if (s.busy || s.panel || paused || !visible || shownMap.current) return;
    const timer = setTimeout(
      () => {
        if (
          state().phase !== s.phase ||
          state().panel ||
          state().busy ||
          document.hidden
        )
          return;
        if (won) {
          if (s.tour && s.level !== 10) shownMap.current = true;
          next();
        } else proceed();
      },
      won
        ? 1900
        : Math.min(
            7200,
            2400 +
              (q.explanation.length +
                (q.note?.length || 0) +
                (q.verse?.length || 0)) *
                38,
          ),
    );
    return () => clearTimeout(timer);
  }, [s.busy, s.panel, paused, visible, won, s.tour, s.level, q, s.phase]);
  if (won)
    return (
      <>
        <div className="sceneCaption">{titles[s.level - 1]} · 已修复</div>
        <div className="instruction">
          {s.level === 10
            ? "正在点亮天空之城"
            : s.tour
              ? "返回天空星图"
              : "即将抵达　" + titles[s.level]}
        </div>
      </>
    );
  return (
    <>
      <div
        className="verse feedback"
        onPointerDown={(e) => {
          if (e.button === 0 && e.isPrimary) pause((x) => !x);
        }}
        onClick={(e) => {
          if (e.detail === 0) pause((x) => !x);
        }}
        role="button"
        tabIndex={0}
        aria-pressed={paused}
        onKeyDown={(e) => {
          if (e.key === " " || e.key === "Enter") {
            e.preventDefault();
            e.stopPropagation();
            if (!e.repeat) pause((x) => !x);
          }
        }}
        title="轻触解析可暂停或恢复"
      >
        <div className="kicker">
          碎片已归位　·　
          {s.review
            ? "记忆已修复"
            : (s.mode ? "首次 " : "") +
              (s.records[q.id]?.points ?? q.points) +
              " / " +
              q.points +
              " 分"}
        </div>
        {explanation(q)}
      </div>
      <div className="instruction afterglow">
        <div className="poem" role="status">
          <span>{q.verse || "你拾起了一束光，也找回了一条路。"}</span>
        </div>
        <small className={s.busy && !paused ? "quiet" : ""}>
          {paused
            ? "已停留 · 再点解析恢复，点建筑继续"
            : s.busy
              ? "光路修复中"
              : "即将前行 · 轻触解析可停留"}
        </small>
      </div>
    </>
  );
}
function Task() {
  const { phase, level: l, parts, message, busy, index } = useGame(),
    q = current(),
    trial = trials[l - 1];
  const s = state();
  if (phase === "walk") {
    const hidden = sealed(l, s.turn) && !index;
    return (
      <>
        {!hidden && !busy && (
          <span id="n4" className="tabletLight" aria-hidden="true">
            <StarFour weight="fill" />
          </span>
        )}
        <div className="sceneCaption">
          {message ||
            (hidden ? "转动视角，寻找建筑背后的金色石碑" : atlas[l - 1].motto)}
        </div>
        {!busy && (
          <div className="instruction">
            {hidden
              ? "拖动或轻触建筑，找到石碑后自动前往"
              : "轻触金色星光前往石碑 · 左右拖动旋转视角"}
          </div>
        )}
      </>
    );
  }
  if (phase === "quiz") return <Quiz key={q.id} />;
  if (phase === "pass" || phase === "clear") return <Passage key={phase} />;
  if (phase === "puzzle") {
    const correctHeight = l === 10 && parts.includes(-1) && !parts.includes(1);
    const done = parts.filter((x) => x >= 0).length;
    return (
      <>
        <div className="verse">
          <div className="kicker">
            建筑机关　·　{done} / {trial.goal.length}
          </div>
          <div className="stem">
            {l === 9 && parts.length
              ? "多态 · 点按或长按拾光者，让三个构件依次响应"
              : trial.title}
          </div>
        </div>
        <div className={"machine layer" + l}>
          {l === 9 && parts.length ? (
            <button id="machine3" onClick={() => operate(3)}>
              <StarFour weight="fill" /> execute( )
            </button>
          ) : (
            trial.items.map((x, i) => {
              const available = l !== 6 || i === Number(parts.includes(0));
              const used = parts.includes(i);
              if (!available || (used && [4, 5, 7].includes(l))) return null;
              return (
                <button
                  key={i}
                  id={"machine" + i}
                  className={i === 1 && correctHeight ? "failed" : ""}
                  disabled={used}
                  onPointerDown={(e) => {
                    if (e.button !== 0 || !e.isPrimary) return;
                    e.currentTarget.dataset.begin = String(e.clientY);
                    e.currentTarget.setPointerCapture(e.pointerId);
                  }}
                  onPointerUp={(e) => {
                    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
                    const dist =
                      Number(e.currentTarget.dataset.begin) - e.clientY;
                    operate(
                      i,
                      i === 1 && correctHeight && Math.abs(dist) > 16
                        ? Math.sign(dist) *
                            Math.max(1, Math.round(Math.abs(dist) / 36))
                        : 1,
                    );
                  }}
                  onClick={(e) => {
                    if (e.detail === 0) operate(i);
                  }}
                >
                  {used && <Check />}
                  {l === 10 && i === 1 ? "高度  3 × 3 = " + s.correction : x}
                </button>
              );
            })
          )}
        </div>
        <div className="stageNote">
          <span aria-live="polite">
            {message && message !== "法则已生效" ? message : purpose[l - 1]}
          </span>
        </div>
      </>
    );
  }
  if (phase === "align") {
    const k = locks(l).find((i) => s.controls[i] !== need(l, i));
    return (
      <>
        <div className="sceneCaption">
          {k === undefined
            ? "视界重构"
            : keys[k] + "　·　" + ["Ⅰ", "Ⅱ", "Ⅲ", "Ⅳ"][s.controls[k]]}
        </div>
        <span
          id="n8"
          className={"seam" + (k === 0 || k === 2 ? " live" : "")}
        />
        <span id="n9" className={"seam" + (k === 1 ? " live" : "")} />
        <div className="instruction" id="alignText">
          拖动建筑，让两枚菱形重合
        </div>
      </>
    );
  }
  return null;
}
function Summary() {
  const { records, phase, mode } = useGame();
  let scores = chapters.map((_, i) =>
    bank
      .filter((q) => q.chapter === i + 1)
      .reduce((n, q) => n + (records[q.id]?.points || 0), 0),
  );
  const total = scores.reduce((a, b) => a + b),
    wrong = bank.filter(
      (q) => q.points !== scoreFirst(q, records[q.id]?.first),
    ),
    correct = 40 - wrong.length;
  if (phase === "ending")
    return (
      <div className="finalScore" onClick={() => set({ phase: "summary" })}>
        <div>{total}</div>
        {title(total)}
        <button>查看旅程</button>
      </div>
    );
  if (state().tour)
    return (
      <div className="report scroll">
        <h2>九城重聚</h2>
        <p>永恒之塔的法则已修复。漫游不计入整卷成绩。</p>
        <button className="pill" onClick={() => set({ panel: "map" })}>
          返回星图
        </button>
      </div>
    );
  return (
    <div className="report scroll">
      <div className="kicker">天空之城　·　{modes[mode]}</div>
      <h2>
        {title(total)}　{total} 分
      </h2>
      <div className="scores">
        {chapters.map((x, i) => (
          <div key={i}>
            {x}
            <strong>
              {scores[i]} / {[31, 35, 34][i]}
            </strong>
          </div>
        ))}
      </div>
      <p>
        首次正确率 {correct * 2.5}%　·　{correct} / 40
      </p>
      <div className="wrong">
        {wrong.length > 0 && <h3>遗失的记忆 · 重返建筑</h3>}
        {wrong.map((q) => (
          <button key={q.id} onClick={() => reviewQuestion(q)}>
            <span>
              {titles[q.level - 1]}　{q.text}
              <small>
                首次作答　{records[q.id]?.first.join("、") || "未选择"}
              </small>
            </span>
            <ArrowRight />
          </button>
        ))}
      </div>
      <button className="pill" onClick={() => set({ panel: "all" })}>
        知识解析
      </button>
      　
      <button className="pill" onClick={begin}>
        重新挑战
      </button>
    </div>
  );
}
import { score } from "./game";
function scoreFirst(q: Question, a?: string[]) {
  return score(q, a || []);
}
function Modal() {
  let { panel, phase, mode, level: l, sound, records, review } = useGame();
  const q = current(),
    s = state();
  const help =
    phase === "quiz" ? (
      <>
        {s.mode && !review && !records[q.id] ? (
          <p>正式挑战仅记录第一次提交。先思考并作答，再向光鸟询问解析。</p>
        ) : (
          explanation(q)
        )}
      </>
    ) : phase === "puzzle" ? (
      trials[l - 1].hint
    ) : phase === "align" ? (
      locks(l)
        .map(
          (k) =>
            keys[k] +
            "需调至第 " +
            (need(l, k) + 1) +
            " 档。" +
            (k === 1
              ? "触碰空心菱形移动远处阶梯。"
              : "触碰实心菱形调节近处断桥。"),
        )
        .join("") + "拖动场景或轻触建筑，每次轻触转动 90°，菱形重合后自动通过。"
    ) : phase === "pass" ? (
      explanation(q)
    ) : (
      (atlas[l - 1].secret
        ? "拖动建筑，找到背后的发光石碑。"
        : "轻触金色星光，拾光者会沿路走到石碑。") +
      "单选可直接点灯台或拖动圆盘。沿原路拖回拾光者脚下即可取消。"
    );
  return (
    <div className="veil" onClick={close}>
      <section
        role="dialog"
        className={"dialog scroll " + (panel === "map" ? "mapDialog" : "")}
        onClick={(e) => e.stopPropagation()}
      >
        <button aria-label="关闭" className="close" onClick={close}>
          <X />
        </button>
        {panel === "map" && (
          <>
            <h2>天空星图</h2>
            <p>任意选择一关漫游。漫游独立于两份旅程存档，退出后不保留进度。</p>
            <div className="mapList">
              {titles.map((t, i) => (
                <button
                  key={i}
                  style={
                    {
                      "--sky": atlas[i].iris[0],
                      "--glow": atlas[i].iris[2],
                    } as React.CSSProperties
                  }
                  onClick={() => visitLevel(i + 1)}
                >
                  <span
                    className="mapArt"
                    style={{
                      backgroundImage:
                        'url("' +
                        plates["./plates/thumb" + (i + 1) + ".jpg"] +
                        '")',
                    }}
                    data-idx={i + 1}
                  >
                    <span>{String(i + 1).padStart(2, "0")}</span>
                  </span>
                  <span>{t}</span>
                </button>
              ))}
            </div>
            {s.tour && (
              <button className="pill" onClick={leave}>
                返回首页
              </button>
            )}
          </>
        )}
        {panel === "settings" && (
          <>
            <h2>旅程设置</h2>
            <button className="line" onClick={viewPhoto}>
              取景 · 保存无界面风景
              <Camera />
            </button>
            <p>
              {modes[mode]}　·　
              {phase === "home" ? "本机自动存档" : titles[l - 1]}
            </p>
            <button className="line" onClick={mute}>
              音乐与音效 <span>{sound ? "已开启" : "已关闭"}</span>
            </button>
            {document.fullscreenEnabled && (
              <button
                className="line"
                onClick={() => {
                  (document.fullscreenElement
                    ? document.exitFullscreen()
                    : document.documentElement.requestFullscreen()
                  ).catch(() => set({ panel: "error" }));
                }}
              >
                切换全屏
                <ArrowsOut />
              </button>
            )}
            {phase !== "home" && (
              <button
                className="line"
                onClick={() => (review ? results() : leave())}
              >
                {review ? "返回结算" : s.tour ? "退出漫游" : "保存并返回首页"}
                <ArrowRight />
              </button>
            )}
            {(phase === "home" || s.tour) && (
              <button className="line" onClick={() => set({ panel: "map" })}>
                自由漫游 · 天空星图 <MapTrifold />
              </button>
            )}
            <h3>玩法</h3>
            <p>
              拖动建筑，或轻触场景旋转视角。单选直接点答案，或从拾光者拖向灯台后松开。拖回圆盘中心取消。多选可点按或连续划过灯塔，探索模式选齐自动通过，正式挑战点拾光者计分。拖入铭文填空，正式挑战用键盘输入后按回车。断桥对齐后自动通行。
            </p>
            <p>
              自由探索允许重试得分。正式挑战只计首次提交，多选少选无错得 1
              分，错选或空选得 0 分。两个模式分别保存。
            </p>
            <small>
              题源　《软件构造》前三章测试题
              <br />
              参考答案已与指定答题页逐题比对。
            </small>
          </>
        )}
        {panel === "error" && (
          <p>当前浏览器不允许全屏。可在浏览器菜单中切换。</p>
        )}
        {panel === "help" && (
          <>
            <h2>光鸟的指引</h2>
            {help}
          </>
        )}
        {panel === "replace" && (
          <>
            <h2>重新出发</h2>
            <p>将覆盖{modes[mode]}的旅程记录，另一个模式的存档会保留。</p>
            <button className="pill" onClick={() => start()}>
              开始新旅程
            </button>
            　<button onClick={close}>取消</button>
          </>
        )}
        {panel === "read" && (
          <>
            <h2>{q.mechanism}</h2>
            <p>{q.text}</p>
            {q.options.map((x, i) => (
              <button
                className="line"
                key={x}
                aria-pressed={s.selection.includes(codes[i])}
                onClick={() => {
                  if (q.type === "single") {
                    close();
                    choose(codes[i]);
                    return;
                  }
                  select(codes[i]);
                  if (
                    !state().mode &&
                    score(q, state().selection) === q.points
                  ) {
                    close();
                    activateAltar();
                  }
                }}
              >
                {codes[i]}　{x}
                {s.selection.includes(codes[i]) && <Check />}
              </button>
            ))}
            {q.type === "multiple" && (
              <button
                className="pill"
                onClick={() => {
                  close();
                  activateAltar();
                }}
              >
                点亮星阵
              </button>
            )}
          </>
        )}
        {panel === "all" && (
          <>
            <h2>知识碎片</h2>
            {bank.map((q) => (
              <details key={q.id}>
                <summary>
                  {q.id}　{q.text}
                </summary>
                {explanation(q)}
              </details>
            ))}
          </>
        )}
      </section>
    </div>
  );
}
function mute() {
  let on = !state().sound;
  set({ sound: on });
  audio(on);
}
export function App() {
  const s = useGame(),
    { level: l, phase, session } = s;
  const home = phase === "home" || phase === "intro",
    chap = +(l > 3) + +(l > 7);
  const scene = useRef<ReturnType<typeof createScene> | null>(null);
  const [error, fail] = useState("");
  useLayoutEffect(() => {
    try {
      const world = createScene(
        document.querySelector("#world")!,
        home,
        l,
        home
          ? undefined
          : (...args) => {
              actions = buildWorld(...args);
            },
      );
      scene.current = world;
      return () => {
        world.dispose();
        actions = undefined;
      };
    } catch (err) {
      console.error(err);
      fail(
        "无法启动三维场景，请开启浏览器硬件加速，并使用支持 WebGL 2 的浏览器。",
      );
    }
  }, [home, l, home ? 0 : session]);
  useEffect(() => {
    if (phase === "intro") {
      if (scene.current)
        gsap.to(scene.current.view, {
          zoom: 1.8,
          duration: 4.5,
          ease: "power2.in",
        });
      const timer = setTimeout(enter, 5400);
      return () => clearTimeout(timer);
    }
    if (phase === "ending") {
      let timer = setTimeout(() => set({ phase: "summary" }), 8200);
      return () => clearTimeout(timer);
    }
  }, [phase]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        state().panel ? close() : set({ panel: "settings" });
        return;
      }
      if (state().panel || e.target instanceof HTMLInputElement) return;
      if (
        state().phase === "quiz" &&
        current().type !== "fill" &&
        codes.includes(e.key.toUpperCase())
      ) {
        if (!e.repeat) choose(e.key.toUpperCase());
      }
      if (
        e.key === "Enter" &&
        !e.repeat &&
        !(e.target instanceof HTMLButtonElement)
      ) {
        const s = state();
        if (s.phase === "walk" && !sealed(s.level, s.turn)) actions?.touch(4);
        if (s.phase === "quiz")
          current().type === "single" && s.selection.length
            ? submit()
            : activateAltar();
        if (s.phase === "align") {
          const k = locks(s.level).find(
            (i) => s.controls[i] !== need(s.level, i),
          );
          if (k !== undefined) actions?.adjust(k);
        }
        if (s.phase === "pass") proceed();
        if (s.phase === "clear") next();
      }
      if (e.key === "ArrowLeft" || e.key === "ArrowRight")
        actions?.turn(e.key === "ArrowLeft" ? -1 : 1);
    };
    const vis = () => audio(state().sound && !document.hidden);
    window.addEventListener("keydown", key);
    document.addEventListener("visibilitychange", vis);
    return () => {
      window.removeEventListener("keydown", key);
      document.removeEventListener("visibilitychange", vis);
    };
  }, []);
  if (error) return <p className="error">{error}</p>;
  return (
    <main
      className={
        "chapter" +
        chap +
        " state-" +
        phase +
        (s.panel === "photo" ? " shooting" : "")
      }
      onPointerDownCapture={() => {
        if (s.sound) {
          audio(true);
          sfx();
        }
      }}
    >
      <canvas id="sky" />
      <canvas id="clouds" />
      <canvas id="mirror" />
      <canvas id="world" />
      <canvas id="air" />
      {!home && <div className="mist" key={session} />}
      {phase === "home" && (
        <>
          <Home />
          <button className="atlasButton" onClick={() => set({ panel: "map" })}>
            <MapTrifold />
            天空星图
          </button>
          <div className="audio">
            <Headphones size={17} />
            建议佩戴耳机体验
          </div>
        </>
      )}
      {phase === "intro" ? (
        <div className="introScreen" onClick={enter}>
          <p>
            当世界失去了秩序，
            <br />
            道路便不再通向远方。
          </p>
          <p>
            唯有理解构造它的法则，
            <br />
            才能让破碎的世界重新连接。
          </p>
          <button>跳过</button>
        </div>
      ) : (
        <>
          <div className="tools">
            <button aria-label="声音" onClick={mute}>
              {s.sound ? <SpeakerHigh /> : <SpeakerSlash />}
            </button>
            {!home && !["ending", "summary"].includes(phase) && (
              <button aria-label="提示" onClick={() => set({ panel: "help" })}>
                <Feather />
              </button>
            )}
            <button
              aria-label="设置"
              onClick={() => set({ panel: "settings" })}
            >
              <GearSix />
            </button>
          </div>
          {!home && (
            <>
              <div className="chapter">
                <button
                  aria-label="返回"
                  onClick={() =>
                    s.review
                      ? results()
                      : s.tour
                        ? set({ panel: "map" })
                        : leave()
                  }
                >
                  <ArrowLeft />
                </button>
                <div>
                  <small>
                    {s.tour ? "漫游" : "第" + "一二三"[chap] + "章"}　
                    {chapters[chap]}
                  </small>
                  <h3>
                    {String(l).padStart(2, "0")}　{titles[l - 1]}
                  </h3>
                </div>
              </div>
              <div className="progress">
                {qs(l).map((q, i) => (
                  <i
                    key={i}
                    className={
                      s.records[q.id]?.solved
                        ? "on"
                        : i === s.index
                          ? "active"
                          : ""
                    }
                  />
                ))}
              </div>
              {["ending", "summary"].includes(phase) ? <Summary /> : <Task />}
            </>
          )}
        </>
      )}
      {s.panel === "photo" ? <Photo /> : s.panel && <Modal />}
    </main>
  );
}
