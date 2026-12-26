import { seed, tau, pi } from "./art";
import { atlas } from "./atlas";
export function sky(
  c: HTMLCanvasElement,
  w: number,
  h: number,
  chap: number,
  cx: number,
  cy: number,
  scale: number,
  level = 0,
) {
  let ctx = c.getContext("2d")!,
    dpr = Math.min(2, devicePixelRatio);
  c.width = w * dpr;
  c.height = h * dpr;
  ctx.scale(dpr, dpr);
  const night = chap === 2,
    colors = level
      ? atlas[level - 1].iris
      : [
          ["#88cddc", "#fce2ce", "#ffefd7", "#96dace", "#65b8c2"],
          ["#807eba", "#efc7d8", "#ffe3ca", "#a2afdb", "#687faa"],
          ["#172347", "#495384", "#8383ad", "#336582", "#1c345b"],
        ][chap];
  let g = ctx.createLinearGradient(0, 0, 0, h),
    line = h * 0.65;
  [0, 0.5, 0.648, 0.81, 1].forEach((v, i) => g.addColorStop(v, colors[i]));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  function glow(x: number, y: number, r: number, col: string, a: number) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, col + "00");
    ctx.globalAlpha = a;
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = 1;
  }
  function disk(x: number, y: number, r: number, col: string, a: number) {
    ctx.fillStyle = col;
    ctx.globalAlpha = a;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, tau);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  let rand = seed(141 + level * 18),
    u = scale;
  glow(cx, cy - 3.5 * u, 9.4 * u, "#fff6cd", night ? 0.27 : 0.92);
  glow(0.2 * w, h * 0.34, h * 0.66, "#fffbea", night ? 0.04 : 0.49);
  let sy = cy - u * 3.65,
    r =
      [4.13, 3.85, 3.15, 4.36, 3.72, 2.86, 4.32, 4, 3.78, 3.13, 4.3][level] * u;
  cx += u * [0, 0, -2.2, 1.7, -1.8, 0, 1.77, 0, -2.5, 2.25, 0][level];
  disk(cx, sy, r, "#fff9df", night ? 0.62 : 0.61);
  ctx.strokeStyle = "#fffae5b0";
  ctx.lineWidth = 1;
  for (let a of [1.055, 1.19]) {
    ctx.beginPath();
    ctx.arc(cx, sy, r * a, 0, tau);
    ctx.stroke();
  }
  for (let i = 0; i < 12; i++) {
    let a = (i * pi) / 6;
    disk(
      cx + Math.cos(a) * r * 1.19,
      sy + Math.sin(a) * r * 1.19,
      i % 3 ? 1.6 : 3,
      "#fffbed",
      1,
    );
  }
  for (let i = 0; i < (night ? 440 : 83); i++) {
    let x = rand() * w,
      y = rand() * line;
    disk(x, y, 0.4 + rand() * 1.4, "#fffdeb", rand() * 0.8);
  }
  // Distant half-submerged arcades, mirrored below the horizon
  for (let i = 0; i < 20; i++) {
    let x = rand() * w,
      y = line + rand() * h * 0.05,
      s = h * (0.014 + rand() * 0.044),
      height = s * (1.1 + rand() * 3.1);
    if (x > w * 0.1 && x < w * 0.42) height *= 0.45;
    for (let flip of [1, -1]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(s, -s * flip);
      ctx.globalAlpha = (flip === 1 ? 1 : 0.42) * (0.12 + rand() * 0.13);
      ctx.fillStyle = night ? "#10254b" : chap ? "#696da7" : "#5b9faf";
      let b = height / s;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, b);
      ctx.lineTo(0.48, b + 0.23);
      ctx.lineTo(0.95, b);
      ctx.lineTo(0.95, b * 0.44);
      ctx.lineTo(2.1, b * 0.44);
      ctx.lineTo(2.1, 0);
      ctx.lineTo(1.91, 0);
      ctx.lineTo(1.91, b * 0.17);
      ctx.bezierCurveTo(1.91, b * 0.39, 0.95, b * 0.39, 0.95, b * 0.17);
      ctx.lineTo(0.95, 0);
      ctx.fill();
      ctx.fillRect(0.14, b, 0.19, 0.34);
      ctx.restore();
    }
  }
  glow(0.24 * w, line, h * 0.28, "#fff7e1", night ? 0.08 : 0.72);
  for (let i = 0; i < 580; i++) {
    let x = rand() * w,
      y = line + rand() * (h - line),
      a = rand();
    ctx.fillStyle = rand() > 0.34 ? "#fffde7" : colors[4];
    ctx.globalAlpha = 0.07 + a * 0.44;
    ctx.fillRect(x, y, u * rand() * 1.4 + 0.5, 0.45 + rand() * 1.15);
  }
  const mist = document.getElementById("clouds") as HTMLCanvasElement;
  mist.width = c.width;
  mist.height = c.height;
  ctx = mist.getContext("2d")!;
  ctx.scale(dpr, dpr);
  // Separate cloud banks with lit upper rims
  for (let [x, y, s] of [
    [-0.03, 0.29, 0.16],
    [0.06, 0.56, 0.095],
    [0.4, 0.45, 0.054],
    [0.93, 0.3, 0.12],
    [1, 0.54, 0.16],
    [0.49, 0.69, 0.065],
    [0.015, 0.925, 0.152],
    [0.975, 0.92, 0.174],
    [0.37, 1.08, 0.145],
  ]) {
    let z = h * s;
    for (let i = 0; i < 34; i++) {
      let a = (rand() - 0.5) * 4,
        b = rand() * 0.34,
        c = (0.25 + rand() * 0.56) * (1 - Math.abs(a) * 0.26);
      ctx.save();
      ctx.translate(x * w + z * a, y * h + z * (b + Math.abs(a) * 0.17));
      ctx.scale(1, 0.68);
      let k = z * c,
        cloud = ctx.createLinearGradient(0, -k, 0, k);
      cloud.addColorStop(0, night ? "#c6b6d5" : "#fff9ec");
      cloud.addColorStop(1, night ? "#655783" : "#ffe6db00");
      ctx.globalAlpha = night ? 0.073 : 0.33;
      ctx.fillStyle = cloud;
      ctx.beginPath();
      ctx.arc(0, 0, k, 0, tau);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
}
export function air(c: HTMLCanvasElement, w: number, h: number) {
  let ctx = c.getContext("2d")!,
    dpr = Math.min(2, devicePixelRatio);
  c.width = w * dpr;
  c.height = h * dpr;
  ctx.scale(dpr, dpr);
  let rand = seed(934);
  let dots = Array.from({ length: 81 }, () => [
    rand() * w,
    rand() * h,
    rand(),
    rand(),
  ]);
  return (t: number) => {
    ctx.clearRect(0, 0, w, h);
    for (let [x, y, a, b] of dots) {
      ctx.save();
      ctx.translate(
        (x + t * (2 + a * 8)) % w,
        (y + Math.sin(t * 0.63 + x) * 12 + h) % h,
      );
      ctx.rotate(a + t * 0.4);
      ctx.globalAlpha = 0.52 + 0.37 * Math.sin(b * 35 + t);
      ctx.fillStyle = a > 0.84 ? "#ff9984" : "#fffef2";
      let r = a * 2.27 + 0.62;
      ctx.beginPath();
      ctx.ellipse(0, 0, r, a > 0.84 ? r * 0.44 : r * 0.67, 0, 0, tau);
      ctx.fill();
      if (b > 0.87 && a < 0.84) {
        ctx.fillRect(-0.46, -r * 3, 0.92, r * 6);
        ctx.fillRect(-r * 3, -0.46, r * 6, 0.92);
      }
      ctx.restore();
    }
    for (let i = 0; i < 9; i++) {
      let x = w * ((0.42 + i * 0.023 + t * 0.009) % 1),
        y =
          h * (0.2 + Math.sin(t * 0.29 + i * 13) * 0.047 + (i > 4 ? 0.024 : 0));
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(h / 880, h / 880);
      let s = Math.sin(i * 34 + t * 3.5) * 4;
      ctx.fillStyle = "#fffdf1";
      ctx.beginPath();
      ctx.moveTo(0, 3);
      ctx.quadraticCurveTo(-4, -4, -12, -5 + s);
      ctx.quadraticCurveTo(-5, -5 + s, 0, 0);
      ctx.quadraticCurveTo(5, -5 + s, 11, -4 + s);
      ctx.quadraticCurveTo(4, -3, 0, 3);
      ctx.fill();
      ctx.restore();
    }
  };
}
