import { defineConfig, loadEnv, type Plugin } from "vite";
import { pendingPlaceholders } from "./src/data/site.ts";
import { renderPage, resolvePageKey } from "./src/build/render.ts";
import type { BuildEnv } from "./src/templates/html.ts";

const CLEAN_ROUTES = new Set(["/gracias", "/aviso-legal", "/privacidad", "/cookies"]);

function rewriteCleanUrl(url: string | undefined): string | undefined {
  if (!url) return url;
  const queryIndex = url.indexOf("?");
  const pathname = queryIndex === -1 ? url : url.slice(0, queryIndex);
  const query = queryIndex === -1 ? "" : url.slice(queryIndex);
  const trimmed = pathname.endsWith("/") && pathname.length > 1 ? pathname.slice(0, -1) : pathname;
  if (CLEAN_ROUTES.has(trimmed)) {
    return `${trimmed}/index.html${query}`;
  }
  return url;
}

function staticPagesPlugin(env: BuildEnv, isBuild: boolean, allowPlaceholders: boolean): Plugin {
  return {
    name: "euprivate-static-pages",
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const httpReq = req as { url?: string };
        const rewritten = rewriteCleanUrl(httpReq.url);
        if (rewritten !== undefined) httpReq.url = rewritten;
        next();
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, _res, next) => {
        const httpReq = req as { url?: string };
        const rewritten = rewriteCleanUrl(httpReq.url);
        if (rewritten !== undefined) httpReq.url = rewritten;
        next();
      });
    },
    buildStart() {
      // Guardia de producción: nunca publicar con marcadores legales "[...]" sin rellenar.
      if (isBuild) {
        const pending = pendingPlaceholders();
        if (pending.length > 0) {
          const message = `Faltan datos reales en src/data/site.ts antes de publicar: ${pending.join(", ")}`;
          // ALLOW_PLACEHOLDERS=1 publica igualmente, con los textos legales incompletos.
          if (allowPlaceholders) this.warn(message);
          else throw new Error(message);
        }
      }
    },
    handleHotUpdate({ file, server }) {
      const normalized = file.replaceAll("\\", "/");
      if (normalized.includes("/src/templates/") || normalized.includes("/src/data/") || normalized.includes("/src/build/")) {
        server.ws.send({ type: "full-reload" });
      }
    },
    transformIndexHtml: {
      order: "pre",
      handler(html, ctx) {
        const pageKey = resolvePageKey(ctx.filename);
        const { head, body } = renderPage(pageKey, env);
        return html
          .replace("<!--PAGE_HEAD-->", head)
          .replace("<!--PAGE_BODY-->", body);
      },
    },
  };
}

export default defineConfig(({ command, mode }) => {
  const loaded = loadEnv(mode, ".", ["PUBLIC_", "VITE_"]);
  const buildEnv: BuildEnv = {};
  if (loaded["PUBLIC_ANALYTICS_SRC"]) buildEnv.analyticsSrc = loaded["PUBLIC_ANALYTICS_SRC"];
  if (loaded["PUBLIC_ANALYTICS_SITE"]) buildEnv.analyticsSite = loaded["PUBLIC_ANALYTICS_SITE"];
  if (loaded["PUBLIC_BOOKING_URL"]) buildEnv.bookingUrl = loaded["PUBLIC_BOOKING_URL"];
  const allowPlaceholders = loadEnv(mode, ".", "ALLOW_PLACEHOLDERS")["ALLOW_PLACEHOLDERS"] === "1";

  return {
    appType: "mpa",
    envPrefix: ["PUBLIC_", "VITE_"],
    plugins: [staticPagesPlugin(buildEnv, command === "build", allowPlaceholders)],
    build: {
      rollupOptions: {
        input: {
          main: new URL("./index.html", import.meta.url).pathname,
          gracias: new URL("./gracias/index.html", import.meta.url).pathname,
          avisoLegal: new URL("./aviso-legal/index.html", import.meta.url).pathname,
          privacidad: new URL("./privacidad/index.html", import.meta.url).pathname,
          cookies: new URL("./cookies/index.html", import.meta.url).pathname,
        },
      },
    },
  };
});
