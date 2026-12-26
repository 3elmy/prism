import React from "react";
import { X, Camera, Plus, Minus } from "@phosphor-icons/react";
import { state, set, titles } from "./game";
export const plates = import.meta.glob("./plates/*.jpg", {
  eager: true,
  import: "default",
  query: "?inline",
}) as Record<string, string>;
export const lens = { azimuth: 0, zoom: 1, save: false };
export function viewPhoto() {
  lens.azimuth = 0;
  lens.zoom = 1;
  lens.save = false;
  set({ panel: "photo" });
}
export function Photo() {
  const zoom = (k: number) =>
    (lens.zoom = Math.min(1.5, Math.max(0.59, lens.zoom * k)));
  const touch = React.useRef(new Map<number, { x: number; y: number }>());
  return (
    <div
      className="cameraView"
      onWheel={(e) => zoom(Math.exp(-e.deltaY * 0.001))}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest("button")) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        touch.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }}
      onPointerUp={(e) => touch.current.delete(e.pointerId)}
      onPointerCancel={(e) => touch.current.delete(e.pointerId)}
      onPointerMove={(e) => {
        const prev = touch.current.get(e.pointerId);
        if (!prev) return;
        let b = Array.from(touch.current.entries()).find(
          (a) => a[0] !== e.pointerId,
        )?.[1];
        if (b)
          zoom(
            Math.hypot(e.clientX - b.x, e.clientY - b.y) /
              Math.max(2, Math.hypot(prev.x - b.x, prev.y - b.y)),
          );
        else lens.azimuth += (e.clientX - prev.x) * 0.009;
        touch.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }}
    >
      <button
        className="close"
        title="退出取景"
        onClick={() => set({ panel: "" })}
      >
        <X />
      </button>
      <div className="shutter">
        <button title="拉远镜头" onClick={() => zoom(0.89)}>
          <Minus />
        </button>
        <button
          title="保存无界面截图"
          onClick={() => {
            lens.save = true;
          }}
        >
          <Camera />
          保存风景
        </button>
        <button title="拉近镜头" onClick={() => zoom(1.12)}>
          <Plus />
        </button>
      </div>
    </div>
  );
}
export function expose(canvas: HTMLCanvasElement) {
  const out = document.createElement("canvas");
  const ratio = Math.min(2, 2880 / innerWidth);
  out.width = innerWidth * ratio;
  out.height = innerHeight * ratio;
  const c = out.getContext("2d")!;
  const w = out.width,
    h = out.height;
  for (let id of ["sky", "clouds"])
    c.drawImage(document.getElementById(id) as HTMLCanvasElement, 0, 0, w, h);
  c.globalAlpha = 0.19;
  c.drawImage(
    document.getElementById("mirror") as HTMLCanvasElement,
    0,
    0.776 * h,
    w,
    0.224 * h,
  );
  c.globalAlpha = 1;
  c.drawImage(canvas, 0, 0, w, h);
  c.drawImage(document.getElementById("air") as HTMLCanvasElement, 0, 0, w, h);
  const name =
    state().phase === "home" ? "折光之境" : titles[state().level - 1];
  out.toBlob((b) => {
    if (!b) return;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(b);
    link.download = "PRISM · " + name + ".png";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  });
}
