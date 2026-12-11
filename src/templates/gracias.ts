import { nextSteps, site } from "../data/site.ts";
import { type BuildEnv, escapeHtml, renderDocumentHead, renderFooter, renderHeader } from "./html.ts";

export function renderGraciasPage(env: BuildEnv): { head: string; body: string } {
  const head = renderDocumentHead({
    title: `Solicitud recibida | ${site.name}`,
    pathname: "/gracias",
    noindex: true,
    env,
  });

  const nextStepsHtml = nextSteps
    .map(
      (step) => `<li>
        <strong>${escapeHtml(step.title)}</strong>
        <span>${escapeHtml(step.text)}</span>
      </li>`,
    )
    .join("");

  const bookingHtml = env.bookingUrl
    ? `<div class="booking-box">
        <p><strong>¿Prefieres no esperar?</strong> Elige directamente el día y la hora de la llamada.</p>
        <a class="btn btn-primary" href="${escapeHtml(env.bookingUrl)}" rel="noopener" data-booking>Reservar llamada de 30 min</a>
      </div>`
    : "";

  const body = `${renderHeader(false)}
  <main id="contenido" tabindex="-1">
    <section class="container section thanks-doc">
      <div data-variant="demo" class="thanks-block">
        <h1 class="legal-title">Gracias. Te escribimos en 1 día laborable.</h1>
        <p class="section-copy">Hemos registrado tu solicitud de demostración. Estos son los próximos pasos:</p>
        <ol class="next-steps">
          ${nextStepsHtml}
        </ol>
      </div>

      <div data-variant="dossier" class="thanks-block" hidden>
        <h1 class="legal-title">Gracias. Tu dossier de seguridad está listo.</h1>
        <p class="section-copy">La descarga del PDF debería iniciarse automáticamente. Si no comienza en unos segundos, puedes descargarlo directamente desde aquí:</p>
        <div>
          <a
            class="btn btn-primary"
            href="${escapeHtml(site.dossierPdfPath)}"
            download="${escapeHtml(site.dossierPdfFilename)}"
            data-dossier-download
            data-cta="dossier-download"
          >Descargar dossier (PDF)</a>
        </div>
        <p class="section-copy">Cuando tu DPO y tu equipo de IT lo hayan revisado, podemos comentar cada punto en una llamada de 30 minutos.</p>
        ${env.bookingUrl ? "" : '<div><a class="btn btn-outline" href="/#demo" data-cta="thanks-dossier">Solicitar demo privada</a></div>'}
      </div>

      ${bookingHtml}

      <div class="thanks-actions">
        <a class="text-link" href="/#dossier" data-cta="thanks" data-variant="demo">Ver el dossier para tu DPO</a>
        <a class="text-link" href="/">Volver al inicio</a>
      </div>
    </section>
  </main>
  ${renderFooter()}`;

  return { head, body };
}
