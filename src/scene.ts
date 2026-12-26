import * as T from "three";
import { gsap } from "gsap";
import { palettes, group, pi } from "./art";
import { state } from "./game";
import { lens, expose } from "./lens";
import { sky, air } from "./sky";
import { hues } from "./atlas";
import { palace, Tick } from "./island";
export function createScene(
  canvas: HTMLCanvasElement,
  home: boolean,
  level: number,
  setup?: (
    g: T.Group,
    p: string[],
    ticks: Tick[],
    camera: T.OrthographicCamera,
  ) => void,
) {
  let gl = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  gl.setPixelRatio(Math.min(devicePixelRatio, 2));
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = T.PCFSoftShadowMap;
  let scene = new T.Scene(),
    camera = new T.OrthographicCamera(-10, 10, 10, -10, 0.1, 140);
  const chap = +(level > 3) + +(level > 7),
    p = home ? palettes[0] : hues(level),
    ticks: Tick[] = [];
  const root = group(scene),
    sun = new T.DirectionalLight(0xfff2d9, 2.13);
  sun.position.set(-7, 14, 6);
  sun.castShadow = true;
  const mapSize = innerWidth < 760 ? 1024 : 1536;
  sun.shadow.mapSize.set(mapSize, mapSize);
  Object.assign(sun.shadow.camera, {
    top: 13,
    bottom: -13,
    left: -13,
    right: 13,
    near: 0.1,
    far: 55,
  });
  sun.shadow.bias = -0.00023;
  sun.shadow.normalBias = 0.022;
  scene.add(
    new T.HemisphereLight(0xfffaff, 0xffc3ca, 2.04),
    sun,
    new T.DirectionalLight(0xc2eafa, 0.48),
  );
  scene.children.forEach((o) => {
    if (o instanceof T.Light) o.layers.enable(1);
  });
  const mirror = document.querySelector<HTMLCanvasElement>("#mirror")!;
  const water = mirror.getContext("2d")!;
  const fx = document.querySelector("#air") as HTMLCanvasElement,
    bg = document.querySelector("#sky") as HTMLCanvasElement;
  let dust: (t: number) => void,
    scale = 1,
    cx = 0,
    cy = 0,
    w = 0,
    h = 0;
  let view = { zoom: home ? 1 : 0.83, angle: 0 };
  if (home) palace(root, p, ticks);
  else {
    setup?.(root, p, ticks, camera);
    gsap.to(view, { zoom: 1, duration: 1.65, ease: "power2.out" });
  }
  camera.position.set(38, 38, 38);
  camera.lookAt(0, 0, 0);
  function resize() {
    w = innerWidth;
    h = innerHeight;
    let mobile = w / h < 0.9;
    scale = home
      ? Math.min(h / (mobile ? 28 : 18.6), w / (mobile ? 16.8 : 30))
      : Math.min(
          h / (mobile ? 28 : level === 10 ? 22 : 19.15),
          w / (mobile ? 16.7 : 24.5),
        );
    cx = w * (mobile ? 0.5 : home ? 0.694 : 0.5);
    cy = h * (mobile ? (home ? 0.647 : 0.49) : home ? 0.541 : 0.576);
    gl.setSize(w, h);
    mirror.width = Math.floor(w * 0.59);
    mirror.height = Math.floor(h * 0.224);
    water.setTransform(1, 0, 0, -1, 0, mirror.height);
    sky(bg, w, h, chap, cx, cy, scale, home ? 0 : level);
    dust = air(fx, w, h);
  }
  resize();
  window.addEventListener("resize", resize);
  let time = 0,
    last = performance.now(),
    drag = 0;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const reducedFrame = document.createElement("canvas");
  const mini = reducedFrame.getContext("2d")!;
  let lastWater = -1,
    az = 0,
    zoomFactor = 1;
  function render(now: number) {
    const dt = Math.max(0, Math.min(0.25, (now - last) / 1000));
    time += dt;
    last = now;
    const photo = state().panel === "photo";
    zoomFactor = T.MathUtils.damp(zoomFactor, photo ? lens.zoom : 1, 11, dt);
    az = T.MathUtils.damp(az, photo ? lens.azimuth : 0, 13, dt);
    const size = scale * view.zoom * zoomFactor;
    Object.assign(camera, {
      left: -cx / size,
      right: (w - cx) / size,
      top: cy / size,
      bottom: (cy - h) / size,
    });
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    if (home)
      root.rotation.y =
        0.01 + (reduced ? 0 : Math.sin(time * 0.105) * 0.175) + drag;
    for (let fn of ticks) fn(time, dt);
    const original = root.rotation.y;
    root.rotation.y += az;
    gl.render(scene, camera);
    if (!home) {
      gl.autoClear = false;
      gl.clearDepth();
      camera.layers.set(1);
      gl.shadowMap.autoUpdate = false;
      gl.render(scene, camera);
      camera.layers.set(0);
      gl.autoClear = true;
      gl.shadowMap.autoUpdate = true;
    }
    if (time - lastWater > 0.095) {
      lastWater = time;
      const W = mirror.width,
        H = mirror.height;
      water.clearRect(0, 0, W, H);
      if (reducedFrame.width !== W || reducedFrame.height !== H) {
        reducedFrame.width = W;
        reducedFrame.height = H;
      }
      mini.clearRect(0, 0, W, H);
      mini.drawImage(canvas, 0, 0, W, H);
      // A compressed and rippled mirror of this frame, faded toward the viewer.
      for (let i = 0; i < H; i += 4) {
        const x =
          Math.sin(i * 1.34 + time * 1.8) * 2.3 +
          Math.sin(i * 0.35 + time) * 1.6;
        water.drawImage(
          reducedFrame,
          0,
          (0.17 + (i / H) * 0.68) * H,
          W,
          4 * 0.68,
          x,
          i,
          W,
          4.3,
        );
      }
    }
    dust(reduced ? 0 : time);
    root.rotation.y = original;
    if (lens.save && photo) {
      lens.save = false;
      expose(canvas);
    }
  }
  render(performance.now());
  gl.setAnimationLoop(render);
  if (home) {
    let tap = false;
    let hold: {
      id: number;
      x: number;
      y: number;
      rotation: number;
      moved: boolean;
    } | null = null;
    canvas.style.cursor = "grab";
    canvas.onpointerdown = (e) => {
      if (
        e.button !== 0 ||
        !e.isPrimary ||
        state().panel ||
        state().phase !== "home"
      )
        return;
      tap = false;
      hold = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        rotation: drag,
        moved: false,
      };
      canvas.style.cursor = "grabbing";
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove = (e) => {
      if (hold?.id !== e.pointerId) return;
      hold.moved ||= Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 8;
      drag =
        hold.rotation +
        ((e.clientX - hold.x) * Math.PI) / Math.min(w * 0.65, 540);
    };
    canvas.onpointerup = (e) => {
      if (hold?.id !== e.pointerId) return;
      tap =
        !hold.moved && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) < 8;
      hold = null;
      canvas.style.cursor = "grab";
    };
    canvas.onclick = (e) => {
      if (!tap || state().phase !== "home" || state().panel) return;
      tap = false;
      const ray = new T.Raycaster();
      ray.setFromCamera(
        new T.Vector2((e.clientX / w) * 2 - 1, 1 - (e.clientY / h) * 2),
        camera,
      );
      if (ray.intersectObject(root, true).length)
        document.querySelector<HTMLButtonElement>(".primary")?.click();
    };
    canvas.onpointercancel = canvas.onlostpointercapture = () => {
      hold = null;
      canvas.style.cursor = "grab";
    };
  }
  return {
    view,
    dispose() {
      window.removeEventListener("resize", resize);
      gl.setAnimationLoop(null);
      gsap.killTweensOf(view);
      gsap.killTweensOf(camera);
      scene.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          o.material.dispose();
        }
        gsap.killTweensOf(o.position);
        gsap.killTweensOf(o.rotation);
        gsap.killTweensOf(o.scale);
      });
      sun.shadow.dispose();
      gl.dispose();
      canvas.onclick = null;
      canvas.onpointerdown =
        canvas.onpointermove =
        canvas.onpointerup =
        canvas.onpointercancel =
        canvas.onlostpointercapture =
          null;
      canvas.style.cursor = "";
    },
  };
}
