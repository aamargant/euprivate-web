# euprivate-web

Sitio web estático de **EUPrivate** (`euprivate.eu`), construido con **Vite y TypeScript estricto** (sin frameworks pesados ni Astro). Genera HTML estático multipágina sin cookies, con fuentes autoalojadas (`Inter` y `Space Grotesk`, licencia OFL) y analítica sin cookies alojada en la UE (opcional).

## Uso

```sh
npm install
cp .env.example .env      # y rellena las variables
npm run dev               # servidor local en http://localhost:5173
npm run check             # comprobación estricta de TypeScript
npm run build             # check + build estático en dist/
npm run preview           # previsualiza dist/ en local
```

`npm run build` **falla a propósito** mientras `company` o `processors` en `src/data/site.ts` contengan marcadores `[...]`, para evitar publicar textos legales de borrador. `npm run dev` funciona normalmente durante el desarrollo.

## Variables de entorno

| Variable | Para qué | Sin valor |
|---|---|---|
| `PUBLIC_FORM_ENDPOINT` | Webhook (n8n) que recibe los formularios | Los formularios muestran el email de contacto |
| `PUBLIC_ANALYTICS_SRC` | Script de Plausible o Umami (UE, sin cookies) | No se carga analítica |
| `PUBLIC_ANALYTICS_SITE` | Plausible: dominio. Umami: website ID | Sin efecto |
| `PUBLIC_BOOKING_URL` | Página de reserva (Cal.com autoalojado en la UE) | `/gracias` no muestra el botón |

## Estructura

```text
index.html                  Entrada estática de la landing principal
gracias/index.html          Confirmación post-envío (?tipo=demo|dossier)
aviso-legal/index.html      Aviso legal (LSSI-CE art. 10)
privacidad/index.html       Política de privacidad (RGPD arts. 13-14)
cookies/index.html          Declaración sin cookies (LSSI-CE art. 22.2)
vite.config.ts              Plugin estático multipágina y guardia de build
src/
  data/site.ts              Textos, escenarios interactivos, sociedad, proveedores y plazos
  templates/                Plantillas tipadas (home, legal, gracias, cabecera/pie)
  build/render.ts           Resolución y renderizado de páginas en tiempo de build/dev
  scripts/workbench.ts      Simulador interactivo de seudonimización previa
  scripts/demo-form.ts      Validación y envío de formularios (demo y dossier)
  scripts/gracias.ts        Variantes de /gracias y evento booking_click
  scripts/main.ts           Inicialización global, cabecera y seguimiento CTA
  lib/analytics.ts          track(): Plausible/Umami sin cookies
  styles/global.css         Estilos y tokens de diseño
public/
  fonts/                    woff2 autoalojadas + licencias OFL
  favicon.svg, logo.png, og.png, robots.txt
```

## Formularios

Los dos formularios envían un `POST` con JSON a `PUBLIC_FORM_ENDPOINT`. El webhook distingue el caso por `tipo`:

```json
{ "tipo": "demo", "nombre": "", "empresa": "", "email": "", "area": "Legal", "mensaje": "",
  "privacidad": true, "comunicaciones": false, "enviadoEn": "2026-12-05T17:00:00.000Z", "origen": "https://euprivate.eu/" }

{ "tipo": "dossier", "nombre": "", "empresa": "", "email": "",
  "privacidad": true, "comunicaciones": false, "enviadoEn": "...", "origen": "..." }
```

- `comunicaciones` es el consentimiento opcional para enviar novedades (LSSI art. 21). Solo se puede enviar marketing a quien tenga `true`.
- Tras un envío correcto se redirige a `/gracias?tipo=demo|dossier`.
- El campo oculto `website` es un honeypot: si viene relleno, se redirige sin enviar nada.
- Si el endpoint está en otro dominio, debe permitir CORS desde `https://euprivate.eu`.

## Medición

Eventos (con analítica configurada): `cta_click {location}`, `form_start {tipo}`, `lead_submit {tipo}`, `booking_click {tipo}`. Para medir un CTA nuevo basta con añadir `data-cta="ubicación"` al enlace.

## Despliegue

Se sirve desde el VPS de Hetzner (Falkenstein, Alemania) como contenedor Docker (`nginx` con `dist/`) detrás del Traefik compartido (`open-notebook_default`), que gestiona HTTPS con Let's Encrypt. `www.euprivate.eu` redirige a `euprivate.eu`.

```sh
docker compose up -d --build    # reconstruye y publica; las PUBLIC_* se leen de .env
```

DNS en Namecheap (Advanced DNS): registro `A` `@` → IP del VPS y `CNAME` `www` → `euprivate.eu`.

`docker-compose.yml` pasa `ALLOW_PLACEHOLDERS=1` para poder publicar con los marcadores `[...]` de `site.ts`; hay que quitarlo en cuanto estén los datos reales.

## Pendiente antes de publicar

**Datos y textos legales**
- [ ] Rellenar `company`, `processors` y revisar `retention` en `src/data/site.ts`
- [ ] Revisión por un asesor jurídico de aviso legal, privacidad, cookies y la primera capa de los formularios
- [ ] Confirmar que todos los proveedores tratan datos en la UE/EEE y firmar con cada uno su contrato de encargo (art. 28 RGPD)
- [ ] Registro de actividades de tratamiento interno (demo, dossier, novedades, logs)

**Afirmaciones de la web que deben ser ciertas** (si alguna no lo es todavía, suavízala en `site.ts`)
- [ ] "Nada sale de tu perímetro" / "sin llamadas a APIs de IA externas"
- [ ] "Sin transferencias internacionales de datos, registros ni soporte"
- [ ] "Cifrado en tránsito y en reposo, con claves propias para cada cliente"
- [ ] "Contrato de encargo conforme al art. 28 del RGPD con cada cliente" (tener la plantilla lista)
- [ ] "SSO, MFA y roles" y "acceso de soporte temporal y registrado"
- [ ] "Tus documentos no se usan para entrenar ningún modelo"
- [ ] "Te respondemos en 1 día laborable" (`nextSteps`)

**Fuera del código**
- [ ] Dossier de seguridad en PDF: arquitectura, medidas, subencargados, plantilla de contrato de encargo y apoyo a la EIPD
- [ ] Flujo n8n: rama por `tipo` (enviar el dossier por email), guardar `comunicaciones`, borrar leads al cumplir el plazo de conservación
- [ ] Cal.com autoalojado en la UE y `PUBLIC_BOOKING_URL`
- [ ] Plausible/Umami y variables `PUBLIC_ANALYTICS_*`
- [ ] `PUBLIC_FORM_ENDPOINT` en el entorno de build
- [x] Hosting en proveedor UE + HTTPS para `euprivate.eu` (Hetzner, Alemania; ver «Despliegue»)
