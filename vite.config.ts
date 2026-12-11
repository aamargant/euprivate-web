import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { defineConfig, loadEnv, type Plugin } from "vite";
import { pendingPlaceholders, site } from "./src/data/site.ts";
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

/**
 * El dossier de public/ lo leerá un DPO: solo se publica la versión revisada, cuyo
 * SHA-256 se anota en site.dossierPdfSha256. Devuelve el motivo si no se puede publicar.
 */
function dossierApprovalIssue(): string | null {
  const actual = createHash("sha256")
    .update(readFileSync(new URL(`./public${site.dossierPdfPath}`, import.meta.url)))
    .digest("hex");
  const approved: string = site.dossierPdfSha256;
  if (approved === actual) return null;
  const state = approved === "" ? "no está aprobado" : "ha cambiado desde que se aprobó";
  return (
    `El dossier ${site.dossierPdfPath} ${state}. Revísalo (sin marcadores [...] ni notas internas) ` +
    `y, cuando esté aprobado, anota su SHA-256 en site.dossierPdfSha256: ${actual}`
  );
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
      // Guardia de producción: nunca publicar con marcadores legales "[...]" sin rellenar
      // ni con un dossier que no sea la versión aprobada.
      if (!isBuild) return;
      const problems: string[] = [];
      const pending = pendingPlaceholders();
      if (pending.length > 0) {
        problems.push(`Faltan datos reales en src/data/site.ts antes de publicar: ${pending.join(", ")}`);
      }
      const dossierIssue = dossierApprovalIssue();
      if (dossierIssue) problems.push(dossierIssue);
      if (problems.length > 0) {
        const message = problems.join("\n");
        // ALLOW_PLACEHOLDERS=1 publica igualmente (p. ej. previsualización), avisando en el build.
        if (allowPlaceholders) this.warn(message);
        else throw new Error(message);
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
