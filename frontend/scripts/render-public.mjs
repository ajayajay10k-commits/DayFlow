import { readFile, writeFile } from "node:fs/promises";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import { createServer } from "vite";

const server = await createServer({
  server: { middlewareMode: true, hmr: false, open: false },
  appType: "custom",
});

try {
  const { default: Home } = await server.ssrLoadModule("/src/pages/Home.jsx");
  const home = renderToString(createElement(StaticRouter, { location: "/" }, createElement(Home)));
  const file = new URL("../dist/index.html", import.meta.url);
  const html = await readFile(file, "utf8");
  const marker = /<!-- DAYFLOW_ROOT_START -->[\s\S]*?<!-- DAYFLOW_ROOT_END -->/;
  if (!marker.test(html)) throw new Error("Homepage render markers missing");
  await writeFile(file, html.replace(marker, `<div id="root">${home}</div>`));

  const assets = [...html.matchAll(/<(?:script|link)\b[^>]*(?:src|href)="\/assets\/[^"]+"[^>]*(?:><\/script>|>)/g)]
    .map(([tag]) => tag).join("\n");
  if (!assets.includes('type="module"')) throw new Error("Application entry missing");
  await writeFile(new URL("../dist/app.html", import.meta.url), `<!doctype html>
<html lang="en"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="robots" content="noindex, follow">
<title>DayFlow App</title>
<link rel="icon" type="image/png" href="/favicon-64.png">
${assets}</head><body><div id="root"></div></body></html>`);
} finally {
  await server.close();
}
