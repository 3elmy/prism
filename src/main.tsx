import React from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
import "./play.css";
import { App } from "./Interface";
import { loadBank } from "./game";
const root = createRoot(document.getElementById("root")!);
async function launch() {
  const data =
    (window as any).PRISM_BANK ||
    (await fetch("./questions.json", { cache: "no-cache" }).then((r) =>
      r.json(),
    ));
  if (data.length !== 40) throw Error("bank");
  loadBank(data);
  root.render(<App />);
}
launch().catch(() =>
  root.render(<p>题库读取失败，请检查 questions.json 或打开离线版。</p>),
);
