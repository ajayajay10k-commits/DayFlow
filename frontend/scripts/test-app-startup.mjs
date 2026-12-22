import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { createServer } from "vite";

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const server = await createServer({
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
  appType: "custom",
});
try {
  const { AppProvider } = await server.ssrLoadModule("/src/context/AppContext.jsx");
  renderToString(createElement(AppProvider, null, createElement("span", null, "Startup OK")));
  console.log("App provider startup smoke test passed");
} finally {
  await server.close();
}
