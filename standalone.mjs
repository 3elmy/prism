import fs from "node:fs";
const baseDir = process.argv[2] || "dist";
const read = (p) => fs.readFileSync(baseDir + "/" + p, "utf8");
let html = read("index.html");
const base = (path) => fs.readFileSync(baseDir + "/" + path).toString("base64");
const js = read(html.match(/src="\.\/(assets\/[^"]+\.js)"/)[1]);
const css = read(html.match(/href="\.\/(assets\/[^"]+\.css)"/)[1]).replace(
  /url\([^)]*song.woff2[^)]*\)/g,
  "url(data:font/woff2;base64," + base("song.woff2") + ")",
);
html = html
  .replace(/<script type="module".*?<\/script>/, "")
  .replace(/<link rel="stylesheet"[^>]*>/, () => "<style>" + css + "</style>");
html = html.replace(
  "</body>",
  () =>
    "<script>window.PRISM_BANK=" +
    read("questions.json").replaceAll("<", "\\u003c") +
    ';window.PRISM_MUSIC="data:audio/mpeg;base64,' +
    base("dawn.mp3") +
    '";</script><script type="module">' +
    js.replaceAll("</script", "<\\/script") +
    "</script></body>",
);
fs.writeFileSync("Prism.html", html);
