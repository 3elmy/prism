let ctx: AudioContext | undefined,
  bgm: HTMLAudioElement,
  master: GainNode,
  muted = false;
export function audio(on: boolean) {
  muted = !on;
  try {
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.connect(ctx.destination);
      bgm = new Audio((window as any).PRISM_MUSIC || "./dawn.mp3");
      bgm.loop = true;
      bgm.volume = 0.38;
      let src = ctx.createMediaElementSource(bgm);
      src.connect(master);
    }
    master.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, 0.04);
    if (on) {
      ctx.resume().catch(() => {});
      bgm.play().catch(() => {});
    } else bgm.pause();
  } catch {}
}
export function sfx(key = "tap") {
  if (!ctx || muted) return;
  let a = ctx,
    now = a.currentTime;
  function tone(f: number, t: number, d: number, g: number, end = f) {
    let o = a.createOscillator(),
      v = a.createGain();
    o.frequency.setValueAtTime(f, now + t);
    o.frequency.exponentialRampToValueAtTime(end, now + t + d);
    v.gain.setValueAtTime(0, now + t);
    v.gain.linearRampToValueAtTime(g, now + t + 0.018);
    v.gain.exponentialRampToValueAtTime(0.0001, now + t + d);
    o.connect(v);
    v.connect(master);
    o.start(now + t);
    o.stop(now + t + d + 0.03);
  }
  if (key === "turn" || key === "step") {
    let turn = key === "turn",
      d = turn ? 0.81 : 0.12,
      b = a.createBuffer(1, a.sampleRate * d, a.sampleRate),
      r = b.getChannelData(0);
    for (let i = 0; i < r.length; i++)
      r[i] = (Math.random() - 0.5) * Math.sin((i / r.length) * Math.PI);
    let s = a.createBufferSource(),
      f = a.createBiquadFilter(),
      v = a.createGain();
    f.frequency.value = turn ? 252 : 530;
    v.gain.value = turn ? 0.34 : 0.075;
    s.buffer = b;
    s.connect(f);
    f.connect(v);
    v.connect(master);
    s.start();
    tone(turn ? 86 : 165, turn ? 0.53 : 0, 0.24, turn ? 0.086 : 0.014, 65);
    return;
  }
  if (key === "wrong") {
    tone(360, 0, 0.5, 0.05, 289);
    tone(270, 0.15, 0.7, 0.03, 216);
    return;
  }
  if (key === "pass") {
    [587, 880, 1174, 1479].forEach((x, i) => tone(x, i * 0.16, 1.7, 0.065));
    return;
  }
  tone(840 + Math.random() * 92, 0, 0.29, 0.036, 1060);
  tone(1720, 0, 0.22, 0.009);
}
