# euprivate-web

Sitio web estático de **EUPrivate** (`euprivate.eu`), construido con **Vite y TypeScript estricto** (sin frameworks pesados ni Astro). Genera HTML estático multipágina sin cookies, con fuentes autoalojadas (`Inter` y `Space Grotesk`, licencia OFL) y analítica sin cookies alojada en la UE (opcional).

## Uso

```sh
npm install
cp .env.example .env      # y rellena las variables
npm run dev               # servidor local en http://127.0.0.1:5173
npm run check             # comprobación estricta de TypeScript
npm run build             # check + build estático en dist/
npm run preview           # previsualiza dist/ en local
```

`npm run build` **falla a propósito** mientras:

- `company` o `processors` en `src/data/site.ts` contengan marcadores `[...]`, para evitar publicar textos legales de borrador;
- el dossier `public/EUPrivate-Dossier-DPO.pdf` no esté aprobado: hay que anotar su SHA-256 en `site.dossierPdfSha256` (`shasum -a 256 public/EUPrivate-Dossier-DPO.pdf`). Si el PDF cambia después, el build vuelve a fallar hasta aprobar la nueva versión.

`npm run dev` funciona normalmente durante el desarrollo. Usa `127.0.0.1` en lugar de `localhost` si otro proyecto local ocupa el puerto 5173 en IPv6.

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
vite.config.ts              Plugin estático multipágina y guardias de build (marcadores y dossier)
src/
  data/site.ts              Textos, escenarios interactivos, sociedad, proveedores y plazos
  templates/                Plantillas tipadas (home, legal, gracias; cabecera, pie y consentimiento en html.ts)
  build/render.ts           Resolución y renderizado de páginas en tiempo de build/dev
  scripts/cipher-flow.ts    Animación WebGL del hero (documentos → rendija → malla); sin dependencias
  scripts/workbench.ts      Simulador interactivo de seudonimización previa (pestañas ARIA)
  scripts/demo-form.ts      Validación con mensajes por campo y envío de formularios (demo y dossier)
  scripts/gracias.ts        Variantes de /gracias y evento booking_click
  scripts/main.ts           Inicialización global, cabecera y seguimiento CTA
  lib/analytics.ts          track(): Plausible/Umami sin cookies
  styles/global.css         Estilos y tokens de diseño
public/
  fonts/                    woff2 autoalojadas + licencias OFL
  EUPrivate-Dossier-DPO.pdf Dossier para DPO (solo se publica la versión aprobada)
  favicon.svg, logo.png, og.png, robots.txt, sitemap.xml
```

El hero es una escena partida por la rendija de la animación, al estilo de prelude.so: titular a la izquierda de la línea; texto y botones (en píldora) a la derecha; por debajo de 1024 px, una columna centrada con un botón a cada lado de la línea. El lienzo ocupa toda la escena (`.hero-scene`) por detrás del texto, con la rendija en el centro exacto, y la cinta cruza la línea justo por debajo del texto (`[data-cipher-anchor]`). Mantén las dos columnas simétricas respecto al centro.

La animación compila sus shaders en segundo plano (`KHR_parallel_shader_compile`) y arranca después del primer pintado. Sin GPU utilizable (WebGL por software) o con `prefers-reduced-motion` muestra un único fotograma fijo.

Nitidez de la malla, ajustada midiendo frente a prelude.so:
- El lienzo se pinta a 1,5× los px CSS, como la referencia. A 2× bajaba a 49 fps en un M3 Pro.
- El lado derecho usa una malla con menos halo (canal `B`, `MESH_GLOW`); el halo completo aclaraba el fondo entre hebras y la emborronaba.
- Las celdas de glifos y "+" miden píxeles enteros.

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
- Los errores se muestran junto a cada campo (`aria-invalid` + `aria-describedby`) y el foco va al primero. `area` no tiene valor por defecto: hay que elegirla.

## Medición

Eventos (con analítica configurada): `cta_click {location}`, `form_start {tipo}`, `lead_submit {tipo}`, `booking_click {tipo}`. Para medir un CTA nuevo basta con añadir `data-cta="ubicación"` al enlace.

## Despliegue

Se sirve desde el VPS de Hetzner (Falkenstein, Alemania) como contenedor Docker (`nginx` con `dist/`) detrás del Traefik compartido (`open-notebook_default`), que gestiona HTTPS con Let's Encrypt. `www.euprivate.eu` redirige a `euprivate.eu`.

```sh
docker compose up -d --build    # reconstruye y publica; las PUBLIC_* se leen de .env
```

DNS en Namecheap (Advanced DNS): registro `A` `@` → IP del VPS y `CNAME` `www` → `euprivate.eu`.

`docker-compose.yml` pasa `ALLOW_PLACEHOLDERS=1` para poder publicar en borrador con los marcadores `[...]` de `site.ts` y el dossier pendiente de aprobación; hay que quitarlo en cuanto estén los datos reales y el dossier aprobado.

## Pendiente antes de publicar

**Datos y textos legales**
- [ ] Rellenar `company`, `processors` y revisar `retention` en `src/data/site.ts`
- [ ] Revisión por un asesor jurídico de aviso legal, privacidad, cookies y la primera capa de los formularios
- [ ] Confirmar que todos los proveedores tratan datos en la UE/EEE y firmar con cada uno su contrato de encargo (art. 28 RGPD)
- [ ] Registro de actividades de tratamiento interno (demo, dossier, novedades, logs)

**Afirmaciones de la web que deben ser ciertas** (si alguna no lo es todavía, suavízala en `site.ts`)
- [ ] "Nada sale de tu perímetro" / "sin llamadas a APIs de IA externas"
- [ ] "Sin transferencias internacionales de datos, registros ni soporte"
- [ ] "Cifrado en tránsito y en reposo con claves dedicadas para cada organización"
- [ ] "Contrato de encargo conforme al art. 28 del RGPD con cada cliente" (tener la plantilla lista)
- [ ] "SSO, MFA y roles" y "acceso de soporte temporal y registrado"
- [ ] "Tus documentos y consultas no se utilizan para entrenar ni ajustar ningún modelo, propio ni de terceros"
- [ ] "Te respondemos en 1 día laborable" (`nextSteps`)
- [ ] "Una instancia dedicada por cliente, nunca compartida" e "Instalación, actualización y mantenimiento a nuestro cargo"
- [ ] Tabla de despliegue: on-premise "operación y actualizaciones a nuestro cargo, en ventanas acordadas con tu equipo de IT"; nube soberana "arranque rápido, sin comprar hardware"
- [ ] "Validar resultados en semanas" (sección de despliegue) y "la página exacta" de cada cita
- [ ] Dossier PDF: TLS 1.3, AES-256, SAML 2.0/OpenID Connect, acceso *break-glass*, RPO/RTO por contrato, notificación de brechas en la ventana de 72 h, piloto de 4 semanas y "el sistema indica que no consta en lugar de inventar"
- [ ] No usar certificaciones (ISO 27001, ENS, SOC 2…) salvo que se nombre al proveedor certificado y pueda acreditarse

**Fuera del código**
- [ ] Dossier de seguridad en PDF: completar los marcadores `[...]` (págs. 7-8), quitar la "Nota de edición" de la pág. 7, cambiar `carlos.mendez@ejemplo.eu` (pág. 4) por un dominio reservado (`example.com`), revisarlo con el asesor y anotar su SHA-256 en `site.dossierPdfSha256`
- [ ] Flujo n8n: rama por `tipo` (enviar el dossier por email), guardar `comunicaciones`, borrar leads al cumplir el plazo de conservación
- [ ] Cal.com autoalojado en la UE y `PUBLIC_BOOKING_URL`
- [ ] Plausible/Umami y variables `PUBLIC_ANALYTICS_*`
- [ ] `PUBLIC_FORM_ENDPOINT` en el entorno de build
- [x] Hosting en proveedor UE + HTTPS para `euprivate.eu` (Hetzner, Alemania; ver «Despliegue»)
