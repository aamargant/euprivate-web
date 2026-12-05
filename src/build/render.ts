import { renderHomePage } from "../templates/home.ts";
import { renderGraciasPage } from "../templates/gracias.ts";
import { renderAvisoLegalPage, renderCookiesPage, renderPrivacidadPage } from "../templates/legal.ts";
import type { BuildEnv } from "../templates/html.ts";

export type PageKey = "home" | "gracias" | "aviso-legal" | "privacidad" | "cookies";

export function resolvePageKey(htmlPath: string): PageKey {
  const normalized = htmlPath.replaceAll("\\", "/");
  if (normalized.endsWith("/gracias/index.html")) return "gracias";
  if (normalized.endsWith("/aviso-legal/index.html")) return "aviso-legal";
  if (normalized.endsWith("/privacidad/index.html")) return "privacidad";
  if (normalized.endsWith("/cookies/index.html")) return "cookies";
  return "home";
}

export function renderPage(pageKey: PageKey, env: BuildEnv): { head: string; body: string } {
  switch (pageKey) {
    case "home":
      return renderHomePage(env);
    case "gracias":
      return renderGraciasPage(env);
    case "aviso-legal":
      return renderAvisoLegalPage(env);
    case "privacidad":
      return renderPrivacidadPage(env);
    case "cookies":
      return renderCookiesPage(env);
  }
}
