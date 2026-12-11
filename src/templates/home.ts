import {
  areas,
  audiences,
  company,
  deployComparison,
  deployOptions,
  dueDiligenceAreas,
  faqs,
  features,
  nextSteps,
  problems,
  securityPoints,
  site,
  steps,
  workbenchScenarios,
} from "../data/site.ts";
import {
  type BuildEnv,
  escapeHtml,
  formatPseudonymizedText,
  renderDocumentHead,
  renderFooter,
  renderFormConsent,
  renderHeader,
} from "./html.ts";

const FEATURE_ICONS: readonly string[] = [
  // Chat privado con citas
  `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path><line x1="9" y1="9" x2="15" y2="9"></line><line x1="9" y1="13" x2="13" y2="13"></line></svg>`,
  // Cuaderno documental
  `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>`,
  // Seudonimización RGPD
  `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>`,
  // Permisos por equipo
  `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>`,
  // Registro de auditoría
  `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="9" y1="15" x2="15" y2="15"></line><line x1="9" y1="11" x2="12" y2="11"></line></svg>`,
  // Modelos open source en local
  `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="3" width="20" height="7" rx="2"></rect><rect x="2" y="14" width="20" height="7" rx="2"></rect><line x1="6" y1="6.5" x2="6.01" y2="6.5"></line><line x1="6" y1="17.5" x2="6.01" y2="17.5"></line></svg>`,
];

function renderWorkbench(): string {
  const initial = workbenchScenarios[0];
  if (!initial) return "";

  // Pestañas ARIA: solo la seleccionada entra en el orden de tabulación; las flechas cambian de escenario.
  const tabsHtml = workbenchScenarios
    .map((scenario, index) => {
      const selected = index === 0;
      return `<button type="button" role="tab" class="wb-tab" id="wb-tab-${escapeHtml(scenario.id)}" data-wb-tab="${escapeHtml(scenario.id)}" aria-controls="wb-panel" aria-selected="${selected ? "true" : "false"}" tabindex="${selected ? "0" : "-1"}">${escapeHtml(scenario.label)}</button>`;
    })
    .join("");

  const mappingsHtml = initial.mappings
    .map(
      (item) => `<tr>
        <td class="wb-original">${escapeHtml(item.original)}</td>
        <td><span class="wb-arrow" aria-hidden="true">→</span><mark class="pii-token">${escapeHtml(item.token)}</mark></td>
        <td class="wb-cat">${escapeHtml(item.category)}</td>
      </tr>`,
    )
    .join("");

  const citationsHtml = initial.citations
    .map((cite) => `<li class="wb-citation">${escapeHtml(cite)}</li>`)
    .join("");

  return `<div class="workbench" data-workbench aria-label="Simulación interactiva de seudonimización previa y respuesta con citas">
    <div class="wb-toolbar">
      <div class="wb-tabs" role="tablist" aria-label="Escenario por departamento">
        ${tabsHtml}
      </div>

      <label class="wb-switch">
        <input type="checkbox" data-wb-mode checked />
        <span class="wb-switch-track" aria-hidden="true"></span>
        <span class="wb-switch-label" data-wb-mode-label>Vista del modelo: seudonimizada</span>
      </label>
    </div>

    <div class="wb-grid" id="wb-panel" role="tabpanel" aria-labelledby="wb-tab-${escapeHtml(initial.id)}" data-wb-panel>
      <div class="wb-pane wb-pane--filter">
        <div class="wb-pane-head">
          <span class="wb-pane-title">Capa de seudonimización previa</span>
          <span class="wb-pane-meta" data-wb-notebook>${escapeHtml(initial.notebook)}</span>
        </div>
        <div class="wb-table-wrap">
          <table class="wb-table">
            <thead>
              <tr>
                <th scope="col">Dato detectado</th>
                <th scope="col">Etiqueta enviada al modelo</th>
                <th scope="col">Categoría</th>
              </tr>
            </thead>
            <tbody data-wb-mappings>
              ${mappingsHtml}
            </tbody>
          </table>
        </div>
        <p class="wb-footnote">Sustitución ejecutada dentro de tu perímetro antes de la inferencia. Datos ficticios de demostración.</p>
      </div>

      <div class="wb-pane wb-pane--chat">
        <div class="wb-pane-head">
          <span class="wb-pane-title">Consulta y respuesta con citas</span>
          <span class="wb-pane-meta">Perímetro local · Sin APIs externas</span>
        </div>

        <div class="wb-exchange">
          <div class="wb-msg wb-msg--question">
            <span class="wb-msg-role" data-wb-q-role>Entrada recibida por el modelo local</span>
            <p data-wb-question>${formatPseudonymizedText(initial.questionModel)}</p>
          </div>

          <div class="wb-msg wb-msg--answer">
            <span class="wb-msg-role">Respuesta fundamentada en tus documentos</span>
            <p data-wb-answer>${formatPseudonymizedText(initial.answerModel)}</p>
            <ul class="wb-citations" data-wb-citations aria-label="Fuentes citadas">
              ${citationsHtml}
            </ul>
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

function renderArchitectureBlueprint(): string {
  return `<figure class="arch-figure" aria-labelledby="arch-caption">
    <svg class="arch-svg arch-svg--desktop" viewBox="0 0 1120 310" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Diagrama de flujo de datos dentro del perímetro del cliente: documentos corporativos pasan por seudonimización previa, RAG documental y modelo open source local, devolviendo respuestas con citas y registro de auditoría sin llamadas a APIs externas">
      <rect x="0" y="0" width="1120" height="310" rx="14" fill="#091526" />
      <rect x="14" y="14" width="1092" height="282" rx="10" fill="#0d1b2f" stroke="#284266" stroke-width="1.5" stroke-dasharray="6 6" />
      <text x="36" y="44" fill="#93c5fd" font-family="Space Grotesk, Inter, sans-serif" font-size="14" font-weight="600">Perímetro exclusivo del cliente (On-premise o nodo dedicado en la UE)</text>
      <text x="1084" y="44" text-anchor="end" fill="#9eb0c9" font-family="Inter, sans-serif" font-size="13" font-weight="500">0 llamadas a APIs de IA externas</text>

      <!-- Paso 1: Documentos -->
      <rect x="36" y="76" width="220" height="156" rx="10" fill="#132640" stroke="#2b456b" stroke-width="1.2" />
      <text x="56" y="108" fill="#ffffff" font-family="Space Grotesk, Inter, sans-serif" font-size="16" font-weight="600">Documentos internos</text>
      <text x="56" y="134" fill="#cbd5e1" font-family="Inter, sans-serif" font-size="13.5">Contratos, nóminas,</text>
      <text x="56" y="154" fill="#cbd5e1" font-family="Inter, sans-serif" font-size="13.5">expedientes e informes</text>
      <line x1="56" y1="176" x2="236" y2="176" stroke="#284266" stroke-width="1" />
      <text x="56" y="200" fill="#93c5fd" font-family="Inter, sans-serif" font-size="13" font-weight="500">Acceso por SSO, MFA y roles</text>

      <!-- Flecha 1 -->
      <line x1="256" y1="154" x2="300" y2="154" stroke="#60a5fa" stroke-width="2" />
      <polyline points="292,147 302,154 292,161" fill="none" stroke="#60a5fa" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />

      <!-- Paso 2: Seudonimización -->
      <rect x="308" y="76" width="232" height="156" rx="10" fill="#152d4f" stroke="#3b82f6" stroke-width="1.6" />
      <text x="328" y="108" fill="#ffffff" font-family="Space Grotesk, Inter, sans-serif" font-size="16" font-weight="600">Seudonimización previa</text>
      <text x="328" y="134" fill="#cbd5e1" font-family="Inter, sans-serif" font-size="13.5">Sustitución de nombres,</text>
      <text x="328" y="154" fill="#cbd5e1" font-family="Inter, sans-serif" font-size="13.5">DNI, IBAN y direcciones</text>
      <rect x="328" y="176" width="192" height="34" rx="6" fill="#091526" stroke="#3b82f6" stroke-width="1" />
      <text x="424" y="198" text-anchor="middle" fill="#93c5fd" font-family="Inter, sans-serif" font-size="13" font-weight="600">[PERSONA_1] · [IBAN_1]</text>

      <!-- Flecha 2 -->
      <line x1="540" y1="154" x2="584" y2="154" stroke="#60a5fa" stroke-width="2" />
      <polyline points="576,147 586,154 576,161" fill="none" stroke="#60a5fa" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />

      <!-- Paso 3: RAG + Modelo local -->
      <rect x="592" y="76" width="232" height="156" rx="10" fill="#132640" stroke="#2b456b" stroke-width="1.2" />
      <text x="612" y="108" fill="#ffffff" font-family="Space Grotesk, Inter, sans-serif" font-size="16" font-weight="600">RAG y modelo local</text>
      <text x="612" y="134" fill="#cbd5e1" font-family="Inter, sans-serif" font-size="13.5">Cuadernos segregados</text>
      <text x="612" y="154" fill="#cbd5e1" font-family="Inter, sans-serif" font-size="13.5">y modelo open source</text>
      <line x1="612" y1="176" x2="804" y2="176" stroke="#284266" stroke-width="1" />
      <text x="612" y="200" fill="#93c5fd" font-family="Inter, sans-serif" font-size="13" font-weight="500">Sin entrenamiento con tus datos</text>

      <!-- Flecha 3 -->
      <line x1="824" y1="154" x2="868" y2="154" stroke="#60a5fa" stroke-width="2" />
      <polyline points="860,147 870,154 860,161" fill="none" stroke="#60a5fa" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />

      <!-- Paso 4: Respuesta trazable -->
      <rect x="876" y="76" width="208" height="156" rx="10" fill="#132640" stroke="#2b456b" stroke-width="1.2" />
      <text x="896" y="108" fill="#ffffff" font-family="Space Grotesk, Inter, sans-serif" font-size="16" font-weight="600">Respuesta con citas</text>
      <text x="896" y="134" fill="#cbd5e1" font-family="Inter, sans-serif" font-size="13.5">Referencia exacta a</text>
      <text x="896" y="154" fill="#cbd5e1" font-family="Inter, sans-serif" font-size="13.5">documento y página</text>
      <line x1="896" y1="176" x2="1064" y2="176" stroke="#284266" stroke-width="1" />
      <text x="896" y="200" fill="#93c5fd" font-family="Inter, sans-serif" font-size="13" font-weight="500">Registro de auditoría</text>

      <!-- Base de cifrado -->
      <line x1="36" y1="256" x2="1084" y2="256" stroke="#213858" stroke-width="1" />
      <text x="36" y="280" fill="#9eb0c9" font-family="Inter, sans-serif" font-size="13">Cifrado en tránsito y en reposo con claves propias · Contrato de encargo art. 28 RGPD</text>
    </svg>

    <div class="arch-mobile" aria-label="Flujo de datos en el perímetro del cliente">
      <div class="arch-mobile-head">
        <strong>Perímetro exclusivo del cliente</strong>
        <span>On-premise o nodo dedicado UE · 0 llamadas a APIs externas</span>
      </div>
      <ol class="arch-mobile-steps">
        <li class="arch-mobile-step">
          <h3>Documentos internos</h3>
          <p>Contratos, nóminas, expedientes e informes protegidos con SSO, MFA y roles.</p>
        </li>
        <li class="arch-mobile-step arch-mobile-step--focus">
          <h3>Seudonimización previa</h3>
          <p>Nombres, DNI, IBAN y direcciones se sustituyen por <mark class="pii-token">[PERSONA_1]</mark> y <mark class="pii-token">[IBAN_1]</mark> antes del modelo.</p>
        </li>
        <li class="arch-mobile-step">
          <h3>RAG y modelo local</h3>
          <p>Cuadernos segregados y modelo open source en tu entorno, sin entrenamiento con tus datos.</p>
        </li>
        <li class="arch-mobile-step">
          <h3>Respuesta con citas</h3>
          <p>Referencia exacta a documento y página, con registro de auditoría interno.</p>
        </li>
      </ol>
      <p class="arch-mobile-foot">Cifrado en tránsito y en reposo con claves propias · Contrato de encargo art. 28 RGPD</p>
    </div>

    <figcaption id="arch-caption" class="arch-caption">
      Flujo de tratamiento íntegro dentro del entorno del cliente: el modelo open source procesa únicamente texto seudonimizado y cada respuesta enlaza con el documento y la página originales.
    </figcaption>
  </figure>`;
}

export function renderHomePage(env: BuildEnv): { head: string; body: string } {
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((q) => ({
      "@type": "Question",
      name: q.title,
      acceptedAnswer: { "@type": "Answer", text: q.text },
    })),
  };

  const head = renderDocumentHead({
    title: `${site.name} | IA privada para empresas europeas`,
    description:
      "IA privada para empresas europeas: asistente con citas y cuaderno documental en tu infraestructura o en un nodo dedicado en la UE, con seudonimización previa.",
    pathname: "/",
    jsonLd: [faqJsonLd],
    env,
  });

  const problemsHtml = problems
    .map(
      (item, index) => `<article class="ledger-col${index === problems.length - 1 ? " ledger-col--highlight" : ""}">
        <h3>${escapeHtml(item.title)}</h3>
        <p>${escapeHtml(item.text)}</p>
      </article>`,
    )
    .join("");

  const featuresHtml = features
    .map(
      (item, index) => `<article class="feature-row">
        <div class="feature-icon">${FEATURE_ICONS[index] ?? ""}</div>
        <div class="feature-content">
          <h3>${escapeHtml(item.title)}</h3>
          <p>${escapeHtml(item.text)}</p>
        </div>
      </article>`,
    )
    .join("");

  const deployCardsHtml = deployOptions
    .map(
      (opt) => `<article class="deploy-panel${opt.featured ? " deploy-panel--featured" : ""}">
        <div class="deploy-head">
          <h3>${escapeHtml(opt.title)}</h3>
          ${opt.featured ? '<span class="deploy-note">Opción más ágil para iniciar piloto</span>' : '<span class="deploy-note">Máximo aislamiento físico</span>'}
        </div>
        <p>${escapeHtml(opt.text)}</p>
        <ul class="clean-list">
          ${opt.bullets.map((bullet) => `<li>${escapeHtml(bullet)}</li>`).join("")}
        </ul>
      </article>`,
    )
    .join("");

  const deployRowsHtml = deployComparison
    .map(
      (row) => `<tr>
        <th scope="row">${escapeHtml(row.criterion)}</th>
        <td data-label="On-premise">${escapeHtml(row.onPremise)}</td>
        <td class="col-featured" data-label="Nube soberana europea">${escapeHtml(row.sovereignCloud)}</td>
      </tr>`,
    )
    .join("");

  const audiencesHtml = audiences
    .map(
      (aud) => `<article class="audience-col">
        <h3>${escapeHtml(aud.title)}</h3>
        <p>${escapeHtml(aud.text)}</p>
        <dl class="audience-meta">
          <dt>Documentos habituales</dt>
          <dd>${escapeHtml(aud.documents)}</dd>
          <dt>Datos seudonimizados</dt>
          <dd>${escapeHtml(aud.protectedData)}</dd>
        </dl>
      </article>`,
    )
    .join("");

  const stepsHtml = steps
    .map(
      (step, index) => `<li class="timeline-step">
        <span class="step-index" aria-hidden="true">${String(index + 1).padStart(2, "0")}</span>
        <h3>${escapeHtml(step.title)}</h3>
        <p>${escapeHtml(step.text)}</p>
      </li>`,
    )
    .join("");

  const securityHtml = securityPoints
    .map(
      (point) => `<article class="vault-item">
        <h3>${escapeHtml(point.title)}</h3>
        <p>${escapeHtml(point.text)}</p>
      </article>`,
    )
    .join("");

  // Qué contiene el dossier, junto a su formulario.
  const dossierContentsHtml = dueDiligenceAreas
    .map(
      (area) => `<article class="fact-item">
        <h4>${escapeHtml(area.title)}</h4>
        <p>${escapeHtml(area.text)}</p>
      </article>`,
    )
    .join("");

  const faqsHtml = faqs
    .map(
      (faq) => `<details class="faq-item">
        <summary>${escapeHtml(faq.title)}</summary>
        <div class="faq-answer">
          <p>${escapeHtml(faq.text)}</p>
        </div>
      </details>`,
    )
    .join("");

  const nextStepsHtml = nextSteps
    .map(
      (step) => `<li>
        <strong>${escapeHtml(step.title)}</strong>
        <span>${escapeHtml(step.text)}</span>
      </li>`,
    )
    .join("");

  const areaOptionsHtml = areas
    .map((area) => `<option value="${escapeHtml(area)}">${escapeHtml(area)}</option>`)
    .join("");

  const body = `${renderHeader(true)}
  <main id="contenido" tabindex="-1">
    <section id="inicio" class="hero-stage">
      <!-- Escena partida por la rendija: titular a la izquierda; texto y botones a la derecha. -->
      <div class="hero-scene" data-hero-scene>
        <div class="hero-cipher-band" aria-hidden="true">
          <canvas class="hero-cipher-canvas" data-cipher-flow></canvas>
        </div>

        <div class="container hero-split" data-cipher-anchor>
          <div class="hero-split-left">
            <p class="hero-eyebrow">Para Legal, RRHH, Finanzas y Operaciones</p>
            <h1 class="hero-title">La IA privada que tus documentos confidenciales sí pueden usar.</h1>
          </div>
          <div class="hero-split-right">
            <span class="hero-slashes" aria-hidden="true">//////////////////</span>
            <p class="hero-sub">Asistente de IA y cuaderno documental en tu infraestructura o en tu nodo europeo. <strong>Seudonimización previa al modelo</strong>, sin salir de tu perímetro.</p>
            <div class="hero-ctas">
              <a class="btn btn-light" href="#demo" data-cta="hero">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="13" rx="2"></rect><path d="M8 21h8"></path><path d="M12 17v4"></path></svg>
                <span>Solicitar demo<span class="hero-cta-extra"> privada</span></span>
              </a>
              <a class="btn btn-outline-light" href="#dossier" data-cta="hero-dossier">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="9" y1="15" x2="15" y2="15"></line></svg>
                <span>Dossier<span class="hero-cta-extra"> para tu</span> DPO</span>
              </a>
            </div>
          </div>
        </div>

        <div class="hero-ribbon-space" aria-hidden="true"></div>

        <div class="container hero-cipher-legend" aria-hidden="true">
          <span>Documentos confidenciales</span>
          <span class="hero-cipher-legend-mid">Capa de seudonimización previa</span>
          <span class="hero-cipher-legend-right">Modelo local en tu perímetro</span>
        </div>
      </div>

      <div class="container">
        <ul class="hero-trust-strip" aria-label="Garantías verificables de EUPrivate">
          <li>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
            <span>Modelo en tu perímetro</span>
          </li>
          <li>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="20" cy="12" r="1.3"></circle><circle cx="18.93" cy="16" r="1.3"></circle><circle cx="16" cy="18.93" r="1.3"></circle><circle cx="12" cy="20" r="1.3"></circle><circle cx="8" cy="18.93" r="1.3"></circle><circle cx="5.07" cy="16" r="1.3"></circle><circle cx="4" cy="12" r="1.3"></circle><circle cx="5.07" cy="8" r="1.3"></circle><circle cx="8" cy="5.07" r="1.3"></circle><circle cx="12" cy="4" r="1.3"></circle><circle cx="16" cy="5.07" r="1.3"></circle><circle cx="18.93" cy="8" r="1.3"></circle></svg>
            <span>Datos en la UE</span>
          </li>
          <li>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4H5v16h3"></path><path d="M16 4h3v16h-3"></path><line x1="9.5" y1="12" x2="14.5" y2="12"></line></svg>
            <span>Seudonimización previa</span>
          </li>
          <li>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="9" y1="15" x2="15" y2="15"></line></svg>
            <span>Contrato art. 28 RGPD</span>
          </li>
        </ul>
      </div>

      <div class="container hero-workbench-wrap">
        ${renderWorkbench()}
      </div>
    </section>

    <section class="surface-band">
      <div class="container section">
        <h2 class="section-heading section-heading--wide">Tus equipos ya quieren usar IA. Tus contratos, nóminas y expedientes no pueden salir de la empresa.</h2>
        <div class="ledger-grid">
          ${problemsHtml}
        </div>
      </div>
    </section>

    <section id="producto" class="light-band">
      <div class="container section">
        <div class="section-lead">
          <h2 class="section-heading">Todo lo que esperas de una IA moderna, sin exponer tus datos.</h2>
          <p class="section-copy">Combina búsqueda conversacional con citas verificables y cuadernos documentales por proyecto, ejecutando modelos open source dentro de tu propio perímetro.</p>
        </div>

        ${renderArchitectureBlueprint()}

        <div class="feature-matrix">
          ${featuresHtml}
        </div>
      </div>
    </section>

    <section id="despliegue" class="surface-band">
      <div class="container section">
        <div class="section-lead">
          <h2 class="section-heading">Tú eliges dónde vive tu IA.</h2>
          <p class="section-copy">Empieza con un nodo aislado en la Unión Europea para validar resultados en semanas, o despliega directamente sobre hardware dedicado en tus instalaciones.</p>
        </div>

        <div class="deploy-grid">
          ${deployCardsHtml}
        </div>

        <div class="comparison-wrap">
          <table class="comparison-table">
            <thead>
              <tr>
                <th>Criterio de evaluación</th>
                <th>On-premise</th>
                <th class="col-featured">Nube soberana europea</th>
              </tr>
            </thead>
            <tbody>
              ${deployRowsHtml}
            </tbody>
          </table>
        </div>

        <div class="inline-cta">
          <div class="inline-cta-copy">
            <h3>¿No sabes qué arquitectura encaja con tu organización?</h3>
            <p>Lo revisamos en una sesión de 30 minutos con datos ficticios de tu sector.</p>
          </div>
          <a class="btn btn-primary" href="#demo" data-cta="deploy">Solicitar demo</a>
        </div>
      </div>
    </section>

    <section class="light-band">
      <div class="container section">
        <div class="section-lead">
          <h2 class="section-heading">Para los equipos que más información sensible manejan.</h2>
          <p class="section-copy">Cada departamento trabaja en colecciones documentales segregadas con permisos propios y seudonimización automática de datos personales.</p>
        </div>
        <div class="audience-grid">
          ${audiencesHtml}
        </div>
      </div>
    </section>

    <section id="como-funciona" class="surface-band">
      <div class="container section">
        <div class="section-lead">
          <h2 class="section-heading">De la primera llamada a tu IA privada en producción.</h2>
          <p class="section-copy">Avanzamos con un piloto acotado y objetivos medibles antes de escalar al resto de la compañía.</p>
        </div>
        <ol class="timeline-grid">
          ${stepsHtml}
        </ol>
      </div>
    </section>

    <section id="seguridad" class="vault-section">
      <div class="container section">
        <div class="vault-layout">
          <div class="vault-intro">
            <h2 class="section-heading section-heading--light">Diseñado desde el primer día para el RGPD.</h2>
            <p class="vault-copy">Entregamos por adelantado la documentación técnica y jurídica que tu DPO y tu equipo de seguridad necesitan para evaluar la plataforma y preparar la evaluación de impacto.</p>
            <div class="vault-cta">
              <a class="btn btn-light" href="#dossier" data-cta="security">Descargar dossier para tu DPO</a>
            </div>
          </div>

          <div class="vault-grid">
            ${securityHtml}
          </div>
        </div>
      </div>
    </section>

    <section id="dossier" class="surface-band">
      <div class="container section split-form-section">
        <div class="split-copy">
          <h2 class="section-heading">Evalúanos antes de hablar con nosotros.</h2>
          <p class="section-copy">Antes de cualquier reunión, tu equipo puede comprobar quiénes somos, dónde se tratan los datos y cómo protegemos cada documento.</p>
          <div class="next-block">
            <h3>Qué incluye el dossier</h3>
            <div class="facts-grid">
              ${dossierContentsHtml}
            </div>
          </div>
        </div>

        <form class="lead-form" data-lead-form data-form-type="dossier" data-contact-email="${escapeHtml(company.contactEmail)}">
          <div class="field-full form-head">
            <h3>Dossier de seguridad para tu DPO</h3>
            <p>Arquitectura, medidas de seguridad, lista de subencargados y modelo de contrato de encargo (art. 28 RGPD). Descarga inmediata en PDF al enviar el formulario.</p>
          </div>
          <label class="field">
            <span>Nombre</span>
            <input type="text" name="nombre" autocomplete="name" required />
          </label>
          <label class="field">
            <span>Empresa</span>
            <input type="text" name="empresa" autocomplete="organization" required />
          </label>
          <label class="field field-full">
            <span>Email corporativo</span>
            <input type="email" name="email" autocomplete="email" required />
            <span class="email-hint" data-email-hint hidden>Si puedes, usa tu email de empresa.</span>
          </label>
          <label class="hp" aria-hidden="true">No rellenar<input type="text" name="website" tabindex="-1" autocomplete="off" /></label>
          ${renderFormConsent("Enviarte el dossier y responder a tus dudas sobre él.")}
          <button class="btn btn-primary field-full" type="submit">Descargar dossier (PDF)</button>
          <p class="field-full form-status" data-form-status role="status" aria-live="polite"></p>
        </form>
      </div>
    </section>

    <section id="preguntas" class="light-band">
      <div class="container section">
        <div class="faq-layout">
          <div class="faq-intro">
            <h2 class="section-heading">Preguntas frecuentes</h2>
            <p class="section-copy">Respuestas directas sobre soberanía del dato, seudonimización RGPD, infraestructura y puesta en marcha.</p>
          </div>
          <div class="faq-list">
            ${faqsHtml}
          </div>
        </div>
      </div>
    </section>

    <section id="demo" class="surface-band">
      <div class="container section split-form-section">
        <div class="split-copy">
          <h2 class="section-heading">Míralo funcionando con documentos de tu sector.</h2>
          <p class="section-copy">Te enseñamos la plataforma en una sesión breve de 30 minutos, con datos ficticios, y resolvemos tus dudas de arquitectura, seguridad y cumplimiento. Sin compromiso.</p>
          <div class="next-block">
            <h3>Qué pasa después</h3>
            <ol class="next-steps">
              ${nextStepsHtml}
            </ol>
          </div>
        </div>

        <form class="lead-form" data-lead-form data-form-type="demo" data-contact-email="${escapeHtml(company.contactEmail)}">
          <label class="field">
            <span>Nombre</span>
            <input type="text" name="nombre" autocomplete="name" required />
          </label>
          <label class="field">
            <span>Empresa</span>
            <input type="text" name="empresa" autocomplete="organization" required />
          </label>
          <label class="field field-full">
            <span>Email corporativo</span>
            <input type="email" name="email" autocomplete="email" required />
            <span class="email-hint" data-email-hint hidden>Si puedes, usa tu email de empresa: nos ayuda a preparar la demo para tu sector.</span>
          </label>
          <label class="field field-full">
            <span>Área principal</span>
            <select name="area" required>
              <option value="" disabled selected>Elige un área</option>
              ${areaOptionsHtml}
            </select>
          </label>
          <label class="field field-full">
            <span>¿Qué te gustaría resolver? <span class="optional">(opcional)</span></span>
            <textarea name="mensaje" rows="3"></textarea>
          </label>
          <label class="hp" aria-hidden="true">No rellenar<input type="text" name="website" tabindex="-1" autocomplete="off" /></label>
          ${renderFormConsent("Responder a tu solicitud y organizar la demo.")}
          <button class="btn btn-primary field-full" type="submit">Solicitar demo</button>
          <p class="field-full form-status" data-form-status role="status" aria-live="polite"></p>
        </form>
      </div>
    </section>
  </main>
  ${renderFooter()}`;

  return { head, body };
}
