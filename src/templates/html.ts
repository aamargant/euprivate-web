import { company, demoLink, dossierLink, legalLinks, nav, site, type NavLink } from "../data/site.ts";

export interface BuildEnv {
  analyticsSrc?: string;
  analyticsSite?: string;
  bookingUrl?: string;
}

export interface HeadOptions {
  title: string;
  description?: string;
  pathname: string;
  noindex?: boolean;
  jsonLd?: readonly object[];
  env: BuildEnv;
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** Resalta etiquetas [ETIQUETA_1] dentro del texto sin usar fuentes adicionales. */
export function formatPseudonymizedText(text: string): string {
  const escaped = escapeHtml(text);
  return escaped.replace(/\[[A-Z_]+_\d+\]/g, (match) => `<mark class="pii-token">${match}</mark>`);
}

export function renderLogoSvg(size = 26): string {
  return `<svg class="brand-mark" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6l8-3z"></path>
    <path d="M9 12l2 2 4-4"></path>
  </svg>`;
}

export function renderHeader(isHome: boolean): string {
  const linksHtml = nav
    .map((item) => `<a class="nav-link" href="${escapeHtml(item.href)}">${escapeHtml(item.label)}</a>`)
    .join("");

  const mobileLinksHtml = [...nav, dossierLink, ...legalLinks]
    .map((item) => `<a class="mobile-nav-link" href="${escapeHtml(item.href)}">${escapeHtml(item.label)}</a>`)
    .join("");

  return `<a class="skip-link" href="#contenido">Saltar al contenido</a>
  <header class="site-header${isHome ? " site-header--hero" : ""}" data-site-header>
    <div class="container header-inner">
      <a class="brand-link" href="/" aria-label="EUPrivate, inicio">
        ${renderLogoSvg(26)}
        <span class="brand-wordmark">EU<span class="brand-accent">Private</span></span>
      </a>

      <nav class="desktop-nav" aria-label="Principal">
        ${linksHtml}
        <a class="btn btn-primary btn-sm" href="/#demo" data-cta="header">Solicitar demo</a>
      </nav>

      <details class="mobile-menu">
        <summary class="mobile-menu-toggle">
          <span>Menú</span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <line x1="4" y1="7" x2="20" y2="7"></line>
            <line x1="4" y1="12" x2="20" y2="12"></line>
            <line x1="4" y1="17" x2="20" y2="17"></line>
          </svg>
        </summary>
        <nav class="mobile-nav-panel" aria-label="Navegación móvil">
          ${mobileLinksHtml}
          <a class="btn btn-primary mobile-nav-cta" href="/#demo" data-cta="header-mobile">Solicitar demo</a>
        </nav>
      </details>
    </div>
  </header>`;
}

function renderFooterColumn(id: string, title: string, links: readonly NavLink[]): string {
  const linksHtml = links
    .map((item) => `<a href="${escapeHtml(item.href)}">${escapeHtml(item.label)}</a>`)
    .join("");
  return `<nav class="footer-col" aria-labelledby="${id}">
        <p class="footer-heading" id="${id}">${escapeHtml(title)}</p>
        ${linksHtml}
      </nav>`;
}

export function renderFooter(): string {
  return `<footer class="site-footer">
    <div class="container footer-inner">
      <div class="footer-brand-block">
        <a class="footer-brand" href="/" aria-label="EUPrivate, inicio">
          ${renderLogoSvg(22)}
          <span class="brand-wordmark">EU<span class="brand-accent">Private</span></span>
        </a>
        <p class="footer-meta">${escapeHtml(site.domain)} · <a href="mailto:${escapeHtml(company.contactEmail)}">${escapeHtml(company.contactEmail)}</a></p>
      </div>

      ${renderFooterColumn("pie-explora", "Explora", nav)}
      ${renderFooterColumn("pie-evaluacion", "Evalúa EUPrivate", [dossierLink, demoLink])}
      ${renderFooterColumn("pie-legal", "Legal", legalLinks)}
    </div>
    <div class="container footer-bottom">
      <p class="footer-copy">© ${site.year} ${escapeHtml(company.legalName)}</p>
    </div>
  </footer>`;
}

export function renderFormConsent(finalidad: string): string {
  return `<label class="field-full check-field">
      <input type="checkbox" name="privacidad" required />
      <span>He leído la <a href="/privacidad">política de privacidad</a>.</span>
    </label>
    <label class="field-full check-field">
      <input type="checkbox" name="comunicaciones" />
      <span>Quiero recibir novedades de EUPrivate por email (opcional, puedes darte de baja cuando quieras).</span>
    </label>
    <dl class="field-full privacy-notice">
      <dt>Responsable</dt><dd>${escapeHtml(company.legalName)}</dd>
      <dt>Finalidad</dt><dd>${escapeHtml(finalidad)}</dd>
      <dt>Legitimación</dt>
      <dd>Medidas precontractuales a petición tuya (art. 6.1.b RGPD) y, para las novedades, tu consentimiento.</dd>
      <dt>Destinatarios</dt><dd>No cedemos tus datos. Los tratan proveedores nuestros dentro de la UE.</dd>
      <dt>Derechos</dt><dd>Acceso, rectificación, supresión y demás, escribiendo a ${escapeHtml(company.privacyEmail)}.</dd>
      <dt>Más información</dt><dd><a href="/privacidad">Política de privacidad</a></dd>
    </dl>`;
}

export function renderDocumentHead(options: HeadOptions): string {
  const canonical = new URL(options.pathname, site.url).href;
  const ogImage = new URL("/og.png", site.url).href;
  const logoUrl = new URL("/logo.png", site.url).href;

  const organization = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: site.name,
    legalName: company.legalName,
    url: site.url,
    email: company.contactEmail,
    logo: logoUrl,
  };

  const jsonLdScripts = [organization, ...(options.jsonLd ?? [])]
    .map((data) => `<script type="application/ld+json">${JSON.stringify(data)}</script>`)
    .join("\n    ");

  const analyticsHtml =
    options.env.analyticsSrc && options.env.analyticsSite
      ? `<!-- Analítica sin cookies ni almacenamiento local: no requiere banner (LSSI art. 22.2). -->
    <script>window.plausible = window.plausible || function () { (window.plausible.q = window.plausible.q || []).push(arguments); };</script>
    <script defer src="${escapeHtml(options.env.analyticsSrc)}" data-domain="${escapeHtml(options.env.analyticsSite)}" data-website-id="${escapeHtml(options.env.analyticsSite)}"></script>`
      : "";

  return `<title>${escapeHtml(options.title)}</title>
    ${options.description ? `<meta name="description" content="${escapeHtml(options.description)}" />` : ""}
    ${options.noindex ? '<meta name="robots" content="noindex" />' : ""}
    <link rel="canonical" href="${escapeHtml(canonical)}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="${escapeHtml(site.name)}" />
    <meta property="og:url" content="${escapeHtml(canonical)}" />
    <meta property="og:title" content="${escapeHtml(options.title)}" />
    ${options.description ? `<meta property="og:description" content="${escapeHtml(options.description)}" />` : ""}
    <meta property="og:image" content="${escapeHtml(ogImage)}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:locale" content="es_ES" />
    <meta name="twitter:card" content="summary_large_image" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="preload" href="/fonts/inter-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin />
    <link rel="preload" href="/fonts/space-grotesk-latin-700-normal.woff2" as="font" type="font/woff2" crossorigin />
    ${jsonLdScripts}
    ${analyticsHtml}`;
}
