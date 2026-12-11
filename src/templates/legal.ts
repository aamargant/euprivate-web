import { company, processors, retention, site } from "../data/site.ts";
import { type BuildEnv, escapeHtml, renderDocumentHead, renderFooter, renderHeader } from "./html.ts";

function renderLegalShell(title: string, pathname: string, content: string, env: BuildEnv): { head: string; body: string } {
  const head = renderDocumentHead({
    title: `${title} | ${site.name}`,
    pathname,
    noindex: true,
    env,
  });

  const body = `${renderHeader(false)}
  <main id="contenido" tabindex="-1">
    <article class="container section legal-doc">
      <header class="legal-header">
        <h1 class="legal-title">${escapeHtml(title)}</h1>
        <p class="legal-updated">Última actualización: ${escapeHtml(site.legalUpdated)}</p>
      </header>
      <div class="legal-body">
        ${content}
      </div>
    </article>
  </main>
  ${renderFooter()}`;

  return { head, body };
}

export function renderAvisoLegalPage(env: BuildEnv): { head: string; body: string } {
  const r = company.registry;
  const content = `
    <h2>1. Datos identificativos</h2>
    <p>En cumplimiento del artículo 10 de la Ley 34/2002, de servicios de la sociedad de la información y de comercio electrónico (LSSI-CE), te informamos de que este sitio web (${escapeHtml(site.domain)}) es titularidad de:</p>
    <dl class="legal-data">
      <dt>Titular</dt><dd>${escapeHtml(company.legalName)}</dd>
      <dt>CIF</dt><dd>${escapeHtml(company.cif)}</dd>
      <dt>Domicilio social</dt><dd>${escapeHtml(company.address)}</dd>
      <dt>Datos registrales</dt><dd>${escapeHtml(r.registro)}, tomo ${escapeHtml(r.tomo)}, folio ${escapeHtml(r.folio)}, hoja ${escapeHtml(r.hoja)}, inscripción ${escapeHtml(r.inscripcion)}</dd>
      <dt>Email de contacto</dt><dd><a href="mailto:${escapeHtml(company.contactEmail)}">${escapeHtml(company.contactEmail)}</a></dd>
    </dl>

    <h2>2. Objeto</h2>
    <p>Este sitio web informa sobre ${escapeHtml(site.name)}, una plataforma de inteligencia artificial privada para empresas, y permite solicitar una demostración o documentación técnica. A través de él no se contrata ningún servicio: la contratación, en su caso, se rige por el contrato que firmemos con cada cliente.</p>

    <h2>3. Condiciones de uso</h2>
    <p>El acceso a este sitio web es gratuito y atribuye la condición de usuario. Te comprometes a usarlo conforme a la ley, a este aviso legal y a la buena fe, y a no emplearlo para fines ilícitos o que puedan dañar a ${escapeHtml(company.legalName)} o a terceros. La información que nos facilites en los formularios debe ser veraz.</p>

    <h2>4. Propiedad intelectual e industrial</h2>
    <p>Los textos, el diseño, el logotipo, la marca ${escapeHtml(site.name)} y el resto de contenidos de este sitio pertenecen a ${escapeHtml(company.legalName)} o se usan con autorización. No está permitida su reproducción, distribución o transformación sin nuestra autorización previa, salvo para uso personal y privado.</p>
    <p>Las tipografías Inter y Space Grotesk se usan bajo la licencia SIL Open Font License 1.1 (<a href="/fonts/LICENSE-Inter.txt">Inter</a>, <a href="/fonts/LICENSE-SpaceGrotesk.txt">Space Grotesk</a>).</p>

    <h2>5. Responsabilidad</h2>
    <p>La información de este sitio es general y orientativa, y puede cambiar sin previo aviso. Los ejemplos que mostramos son ilustrativos. No constituye una oferta vinculante: las características, plazos y precios de cada proyecto se fijan por escrito con cada cliente.</p>
    <p>Ponemos los medios razonables para que el sitio funcione sin interrupciones ni errores, pero no podemos garantizarlo ni respondemos de los daños causados por fallos técnicos ajenos a nuestro control.</p>

    <h2>6. Enlaces a otros sitios</h2>
    <p>Algunos enlaces, como el de reserva de llamadas, llevan a páginas fuera de este dominio. No somos responsables de los contenidos ni de las políticas de sitios de terceros.</p>

    <h2>7. Protección de datos y cookies</h2>
    <p>El tratamiento de tus datos personales se explica en la <a href="/privacidad">política de privacidad</a>. Este sitio no usa cookies: lo explicamos en la <a href="/cookies">política de cookies</a>.</p>

    <h2>8. Legislación aplicable y jurisdicción</h2>
    <p>Este aviso legal se rige por la legislación española. Para cualquier controversia, las partes se someten a los juzgados y tribunales del domicilio social de ${escapeHtml(company.legalName)}, salvo que la normativa aplicable establezca otro fuero, como el del domicilio del consumidor.</p>
  `;

  return renderLegalShell("Aviso legal", "/aviso-legal", content, env);
}

export function renderPrivacidadPage(env: BuildEnv): { head: string; body: string } {
  const rowsHtml = processors
    .map(
      (p) => `<tr>
        <td>${escapeHtml(p.name)}</td>
        <td>${escapeHtml(p.service)}</td>
        <td>${escapeHtml(p.location)}</td>
      </tr>`,
    )
    .join("");

  const content = `
    <p>En esta página te explicamos qué datos personales tratamos cuando usas ${escapeHtml(site.domain)}, para qué, con qué base legal, durante cuánto tiempo y qué derechos tienes.</p>

    <h2>1. Responsable del tratamiento</h2>
    <dl class="legal-data">
      <dt>Responsable</dt><dd>${escapeHtml(company.legalName)}</dd>
      <dt>CIF</dt><dd>${escapeHtml(company.cif)}</dd>
      <dt>Domicilio</dt><dd>${escapeHtml(company.address)}</dd>
      <dt>Email de privacidad</dt><dd><a href="mailto:${escapeHtml(company.privacyEmail)}">${escapeHtml(company.privacyEmail)}</a></dd>
    </dl>
    <p>No hemos designado un delegado de protección de datos. Para cualquier cuestión sobre privacidad, escríbenos al email de privacidad.</p>

    <h2>2. Qué datos tratamos y para qué</h2>

    <h3>Solicitud de demo</h3>
    <ul>
      <li><strong>Datos:</strong> nombre, empresa, email, área y, si lo escribes, tu mensaje.</li>
      <li><strong>Finalidad:</strong> responder a tu solicitud, organizar la demo y, si te interesa, preparar una propuesta.</li>
      <li><strong>Base jurídica:</strong> aplicación de medidas precontractuales a petición tuya (art. 6.1.b RGPD).</li>
      <li><strong>Conservación:</strong> ${escapeHtml(retention.leads)}.</li>
    </ul>

    <h3>Solicitud del dossier de seguridad</h3>
    <ul>
      <li><strong>Datos:</strong> nombre, empresa y email.</li>
      <li><strong>Finalidad:</strong> enviarte el dossier y responder a las dudas que te surjan sobre él.</li>
      <li><strong>Base jurídica:</strong> aplicación de medidas precontractuales a petición tuya (art. 6.1.b RGPD).</li>
      <li><strong>Conservación:</strong> ${escapeHtml(retention.leads)}.</li>
    </ul>

    <h3>Novedades de ${escapeHtml(site.name)}</h3>
    <ul>
      <li><strong>Datos:</strong> nombre y email.</li>
      <li><strong>Finalidad:</strong> enviarte por email novedades sobre ${escapeHtml(site.name)}, solo si marcas la casilla correspondiente.</li>
      <li><strong>Base jurídica:</strong> tu consentimiento (art. 6.1.a RGPD y art. 21 LSSI-CE). Es opcional: no marcarla no afecta a tu solicitud.</li>
      <li><strong>Conservación:</strong> ${escapeHtml(retention.marketing)}. Puedes darte de baja desde cualquier email o escribiendo al email de privacidad.</li>
    </ul>

    <h3>Medición de audiencia</h3>
    <ul>
      <li><strong>Datos:</strong> ninguno que te identifique. Usamos una herramienta de analítica sin cookies que no guarda nada en tu dispositivo ni almacena tu dirección IP, y solo produce estadísticas agregadas (páginas vistas, origen de las visitas, clics en botones y envíos de formularios).</li>
      <li><strong>Finalidad:</strong> saber cómo se usa la web para mejorarla.</li>
    </ul>

    <h3>Registros del servidor</h3>
    <ul>
      <li><strong>Datos:</strong> dirección IP, fecha y hora, página solicitada y navegador.</li>
      <li><strong>Finalidad:</strong> mantener la seguridad y el funcionamiento técnico del sitio.</li>
      <li><strong>Base jurídica:</strong> nuestro interés legítimo en proteger el sitio (art. 6.1.f RGPD).</li>
      <li><strong>Conservación:</strong> ${escapeHtml(retention.serverLogs)}, salvo que los necesitemos para investigar un incidente de seguridad.</li>
    </ul>

    <p>Los campos obligatorios de los formularios son los necesarios para atender tu solicitud; si no los rellenas, no podremos hacerlo. No tomamos decisiones automatizadas ni elaboramos perfiles con tus datos.</p>

    <h2>3. Destinatarios</h2>
    <p>No cedemos tus datos a terceros, salvo obligación legal. Para prestar el servicio usamos estos proveedores, que tratan los datos por cuenta nuestra con un contrato de encargo (art. 28 RGPD):</p>
    <div class="table-wrap">
      <table>
        <thead><tr><th>Proveedor</th><th>Servicio</th><th>Ubicación de los datos</th></tr></thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
    </div>

    <h2>4. Transferencias internacionales</h2>
    <p>No realizamos transferencias internacionales de datos: todos nuestros proveedores tratan los datos dentro de la Unión Europea o del Espacio Económico Europeo.</p>

    <h2>5. Tus derechos</h2>
    <p>Puedes ejercer en cualquier momento tus derechos de acceso, rectificación, supresión, oposición, limitación del tratamiento y portabilidad, y retirar tu consentimiento sin que ello afecte a la licitud del tratamiento anterior. Escríbenos a <a href="mailto:${escapeHtml(company.privacyEmail)}">${escapeHtml(company.privacyEmail)}</a> indicando el derecho que quieres ejercer. Te responderemos en el plazo de un mes. Solo te pediremos documentación adicional si tenemos dudas razonables sobre tu identidad.</p>
    <p>Si consideras que no hemos atendido correctamente tus derechos, puedes presentar una reclamación ante la Agencia Española de Protección de Datos (<a href="https://www.aepd.es" rel="noopener">www.aepd.es</a>).</p>

    <h2>6. Seguridad</h2>
    <p>Aplicamos medidas técnicas y organizativas adecuadas para proteger tus datos frente a accesos no autorizados, pérdida o alteración, entre ellas conexiones cifradas (HTTPS) y acceso restringido a la información de los formularios.</p>

    <h2>7. Cambios en esta política</h2>
    <p>Si cambiamos esta política, publicaremos la nueva versión en esta página con su fecha de actualización.</p>
  `;

  return renderLegalShell("Política de privacidad", "/privacidad", content, env);
}

export function renderCookiesPage(env: BuildEnv): { head: string; body: string } {
  const content = `
    <h2>Este sitio no usa cookies</h2>
    <p>Las cookies son pequeños archivos que un sitio web guarda en tu navegador. ${escapeHtml(site.domain)} no instala cookies propias ni de terceros, ni usa otras técnicas de almacenamiento en tu dispositivo (como el almacenamiento local del navegador). Por eso no te mostramos ningún aviso de consentimiento.</p>

    <h2>Medición de audiencia sin cookies</h2>
    <p>Para saber cómo se usa la web usamos una herramienta de analítica alojada en la Unión Europea que funciona sin cookies y sin guardar ni leer información en tu dispositivo. Solo genera estadísticas agregadas que no permiten identificarte. Al no almacenar ni acceder a información en tu equipo, no requiere tu consentimiento según el artículo 22.2 de la LSSI-CE. Tienes más detalles en la <a href="/privacidad">política de privacidad</a>.</p>

    <h2>Fuentes tipográficas</h2>
    <p>Las fuentes se sirven desde este mismo dominio, por lo que no se envía ninguna petición a servicios de terceros al cargarlas.</p>

    <h2>Enlaces a otros sitios</h2>
    <p>Si usas el enlace para reservar una llamada, saldrás de ${escapeHtml(site.domain)}. Ese sitio puede usar sus propias cookies, que se rigen por su política.</p>

    <h2>Cambios</h2>
    <p>Si en el futuro usamos cookies que requieran tu consentimiento, te lo pediremos antes de instalarlas y actualizaremos esta política.</p>
  `;

  return renderLegalShell("Política de cookies", "/cookies", content, env);
}
