/**
 * Flujo de seudonimización del hero ("cipher flow").
 *
 * Implementación propia en WebGL 1, sin dependencias ni peticiones a terceros
 * (coherente con la política sin cookies de /cookies). Compone tres zonas sobre
 * un artboard virtual de 1440 × 819 que se encuadra dentro del lienzo:
 *
 *   · Izquierda, "documentos": una cinta de 36 hebras deformada por turbulencia
 *     se lee como una rejilla de glifos elegidos por luminancia (·, “, :, a, —,
 *     ?, 5, €) que acaba en tachones de redacción donde la cinta brilla más, con
 *     aberración cromática cerca de la rendija.
 *   · Centro, "capa de seudonimización": línea vertical fina, haz de luz y una
 *     columna estrecha de motas brillantes alrededor de la rendija.
 *   · Derecha, "modelo local": la misma cinta convertida en malla de alambre
 *     nítida con marcas "+".
 *
 * Pasada 1 (FBO): la cinta. R = malla con halo (base de los documentos), G = cinta suave,
 * B = malla nítida del lado derecho (mismas hebras, mucho menos halo).
 * Pasada 2 (pantalla): glifos, aberración, retícula, haz, motas, línea y viñeta.
 *
 * El lienzo se funde con el azul del hero mediante `mix-blend-mode: screen`: el
 * negro es transparente y el resto solo suma luz.
 */

interface SceneProfile {
  /** Proporción ancho/alto del artboard virtual. */
  readonly artAspect: number;
  /** Amplitud de la turbulencia que da cuerpo a la cinta. */
  readonly amplitude: number;
  /** Lado de la celda de glifos de documento, en fracción del alto del artboard. */
  readonly glyphCell: number;
  /** Lado de la celda de marcas "+" de la malla, en fracción del alto del artboard. */
  readonly markCell: number;
  /** Ganancia de luminancia al elegir glifo de documento. */
  readonly glyphGain: number;
  /** Ganancia de luminancia al decidir si una celda de la malla lleva "+". */
  readonly markGain: number;
  /** Distancia entre los botones del hero y el punto focal, en fracción del alto del artboard. */
  readonly focalGap: number;
}

const DESKTOP_PROFILE: SceneProfile = {
  artAspect: 2.12,
  amplitude: 0.46,
  glyphCell: 0.0222,
  markCell: 0.0086,
  glyphGain: 0.98,
  markGain: 1.38,
  focalGap: 0.19,
};

const MOBILE_PROFILE: SceneProfile = {
  artAspect: 0.68,
  amplitude: 0.28,
  glyphCell: 0.0134,
  markCell: 0.0086,
  glyphGain: 1.44,
  markGain: 0.9,
  focalGap: 0.12,
};

const MOBILE_MAX_WIDTH = 575;

/** Punto focal (cruce de la cinta con la rendija), en fracción del alto del artboard desde arriba. */
const FOCAL_FROM_TOP = 0.54;
/**
 * Altura del punto focal dentro del lienzo si no hay botones de referencia
 * ([data-cipher-anchor]), en fracción de su alto desde arriba.
 */
const FOCAL_IN_CANVAS = 0.55;

/**
 * Resolución interna: 1,5 px del lienzo por px CSS en cualquier pantalla, como la referencia.
 * En pantallas 1x supermuestrea (hebras finas y limpias); a 2x costaría un 78 % más de
 * píxeles por fotograma (49 fps en un M3 Pro frente a 60), así que no se sube más.
 */
const RENDER_SCALE = 1.5;
const MIN_RENDER_SCALE = 0.6;
/** Con WebGL por software solo se pinta un fotograma fijo, a menor resolución. */
const SOFTWARE_RENDER_SCALE = 0.75;

/** Fundidos de los bordes superior e inferior del lienzo, en fracción de su alto. */
const FADE_TOP = 0.1;
const FADE_BOTTOM = 0.2;

/** Intensidad de las líneas de la retícula dentro del lienzo (se alinean con la del CSS). */
const GRID_INTENSITY = 0.12;
const DEFAULT_GRID_STEP = 64;

/** Fotograma fijo para `prefers-reduced-motion`. */
const STILL_TIME = 9;

const LINE_SPAN = 900 / 819;
const LENS_SPAN = 704.2 / 819;
const BEAM_RADIUS = 0.29;

/**
 * Glifos de documento de menor a mayor luminancia. Las rayas y los tachones ocupan
 * todo el ancho de la celda para que se unan con sus vecinos.
 */
interface GlyphSpec {
  readonly text?: string;
  readonly dot?: true;
  readonly bar?: readonly [top: number, height: number];
}

const DOCUMENT_GLYPHS: readonly GlyphSpec[] = [
  {},
  { dot: true },
  { text: "“" },
  { text: ":" },
  { text: "a" },
  { bar: [0.47, 0.08] },
  { text: "?" },
  { text: "5" },
  { text: "€" },
  { text: "$", bar: [0.47, 0.08] },
  { text: "§", bar: [0.45, 0.12] },
];

const GLYPH_FONT = '"Helvetica Neue", "Inter", ui-sans-serif, system-ui, sans-serif';

const VERTEX_SOURCE = /* glsl */ `
attribute vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

const PRECISION = /* glsl */ `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
`;

/**
 * Pasada 1: la cinta de hebras. R = malla con halo (base de los documentos), G = cinta suave,
 * B = malla nítida del lado derecho (las mismas hebras con mucho menos halo).
 */
const RIBBON_SOURCE = /* glsl */ `${PRECISION}
uniform vec2 uArt;      // artboard en px de dispositivo (ancho = ancho del lienzo)
uniform float uOffsetY; // y del artboard (desde abajo) en el borde inferior del lienzo
uniform float uPhase;   // tiempo de fase de la turbulencia
uniform float uReach;   // semilongitud del segmento guía (en altos de artboard)
uniform float uAmp;     // amplitud de la turbulencia
uniform vec2 uDrift;    // desplazamiento por el puntero
uniform float uLineW;   // grosor de las hebras nítidas

#define STRANDS 36
const float TAU = 6.28318530718;
const float FREQ = 7.07;
const float FREQ_STEP = 1.4;
const mat2 TURN = mat2(0.6, -0.8, 0.8, 0.6);
// La cinta sube 10 grados hacia la derecha y cruza la rendija en el punto focal.
const vec2 AXIS = vec2(0.98481, 0.17365);
const vec2 FOCAL = vec2(0.5, 0.46);
const float LEAD = 0.99;
// Peso del halo en la malla nítida (en R es 1.59). Con el halo completo, el fondo entre
// hebras se aclaraba hasta casi el doble que en la referencia y la malla se veía borrosa.
const float MESH_GLOW = 0.6;

// Turbulencia por octavas (técnica pública "turbulence" de XorDev): cada octava es
// una onda transversal que empuja a lo largo de rot[0] mientras avanza según rot[1],
// y gira 53º respecto a la anterior. La octava 0 no depende del tiempo, así que la
// forma general de la cinta es estable y solo "respira". La fase de cada hebra da
// una vuelta completa: las 36 hebras trazan la sección de un tubo que se retuerce.
vec2 turbulence(vec2 p, float phase) {
  float f = FREQ;
  mat2 rot = TURN;
  for (int k = 0; k < 4; k++) {
    float wave = sin(f * dot(p - uDrift, rot[1]) + float(k) * uPhase + phase);
    p += uAmp * rot[0] * wave / f;
    rot *= TURN;
    f *= FREQ_STEP;
  }
  return p;
}

float guideDistance(vec2 q) {
  return length(vec2(q.x - clamp(q.x, -uReach, uReach), q.y));
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  float artY = (gl_FragCoord.y + uOffsetY) / uArt.y;
  if (abs(artY - 0.5) > 0.425) {
    gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }

  float aspect = uArt.x / uArt.y;
  vec2 rel = vec2(gl_FragCoord.x / uArt.y, artY) - (FOCAL * vec2(aspect, 1.0) - LEAD * AXIS);
  vec2 q = vec2(dot(rel, AXIS), dot(rel, vec2(-AXIS.y, AXIS.x)));

  float meshLines = 0.0;
  float softLines = 0.0;
  float meshGlow = 0.0;
  float softGlow = 0.0;
  vec2 prev = turbulence(q, 0.0);

  for (int i = 0; i < STRANDS; i++) {
    float t = float(i + 1) / float(STRANDS);
    vec2 w = turbulence(q, t * TAU);
    float d = guideDistance(w);
    // Separación entre hebras vecinas: donde se abren, el trazo se ablanda.
    float spread = exp(2.0 * distance(w, prev)) - 1.0;
    prev = w;

    float glow = min(1.0 / max(d + spread, 0.001), 250.0);
    float meshTone = 0.5 + 0.5 * cos(TAU * 0.1 * t);
    float softTone = 0.5 + 0.5 * cos(TAU * (0.496 * t + 0.5176));

    meshLines += (1.0 - smoothstep(0.0, uLineW, d)) * meshTone;
    softLines += (1.0 - smoothstep(0.0, max(spread * 0.51, uLineW), d)) * softTone;
    meshGlow += glow * meshTone;
    softGlow += glow * softTone;
  }

  vec2 glow = vec2(meshGlow, softGlow);
  glow /= glow + 2e4;
  vec2 lines = vec2(meshLines, softLines) * (2.0 / float(STRANDS));
  vec3 c = vec3((lines + glow * 1.59) * 1.2, (lines.x + glow.x * MESH_GLOW) * 1.2);
  c = 4.0 * c / (1.0 + 4.0 * c);
  // Ganancias finales: malla más viva; cinta suave contenida para que los
  // documentos se lean sobre todo como "a", "—" y "?".
  c *= vec3(1.48, 0.82, 1.48);
  // Tramado después del tono (antes se amplificaría) y solo donde hay luz, para que
  // el negro siga siendo negro sobre el azul del hero.
  c += (hash12(gl_FragCoord.xy) - 0.5) / 255.0 * step(1.0 / 255.0, c);
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}
`;

/** Pasada 2: documentos, malla, retícula, haz, motas, línea y viñeta. */
const COMPOSITE_SOURCE = /* glsl */ `${PRECISION}
uniform sampler2D uScene;
uniform sampler2D uGlyphs;
uniform sampler2D uMarks;
uniform vec2 uRes;        // lienzo en px de dispositivo
uniform vec2 uArt;        // artboard en px de dispositivo
uniform float uOffsetY;
uniform vec2 uAnchor;     // centro del artboard en px del lienzo (origen de las rejillas)
uniform float uTime;
uniform float uScale;     // px de dispositivo por px CSS
uniform vec2 uCell;       // lado de celda (documentos, malla) en px
uniform vec2 uAtlasCell;  // lado de celda de cada atlas en texels
uniform vec2 uGain;       // ganancia de luminancia (documentos, malla)
uniform float uBeam;      // alcance vertical del haz (UV del artboard)
uniform float uLens;      // alto de la columna de motas (px)
uniform float uLine;      // largo de la línea desde el borde superior del artboard (px)
uniform vec4 uGrid;       // retícula: desfase x, desfase y, paso (px), intensidad
uniform vec2 uFade;       // fundido superior e inferior (px)

const float TAU = 6.28318530718;
const float GLYPHS = 11.0;
const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
const vec2 CHROMA = vec2(0.00403, 0.00784);
const float LENS_WIDTH = 0.036667;  // ancho de la columna / ancho del artboard
const float LENS_Y = 0.4298;        // centro de la columna (UV del artboard, desde abajo)
const float SOFT_EDGE = 0.0255;     // suavizado del borde / alto del artboard
const float LINE_SPAN = ${LINE_SPAN.toFixed(4)};

vec2 artUV(vec2 px) {
  return vec2(px.x / uArt.x, (px.y + uOffsetY) / uArt.y);
}

vec3 sceneAt(vec2 px) {
  return texture2D(uScene, px / uRes).rgb;
}

float atlas(sampler2D tex, float count, float texels, float index, vec2 local) {
  local = clamp(local, 0.5 / texels, 1.0 - 0.5 / texels);
  return texture2D(tex, vec2((index + local.x) / count, local.y)).r;
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

// Malla: marcas "+" en las celdas donde la malla supera el umbral, al 72 %. El umbral se
// mide siempre en R (con halo): las marcas se agrupan en la zona brillante de la cinta.
float meshAt(vec2 px, float mesh) {
  vec2 rel = (px - uAnchor) / uCell.y;
  vec2 cell = floor(rel);
  float probe = sceneAt(uAnchor + (cell + 0.5) * uCell.y).r;
  float mark = probe * 2.0 * uGain.y >= 1.0 ? atlas(uMarks, 2.0, uAtlasCell.y, 1.0, rel - cell) : 0.0;
  return mix(mesh, max(mark, mesh), 0.72);
}

// Base de los documentos: malla con más contraste más la cinta suave.
float documentBase(vec2 px) {
  vec3 s = sceneAt(px);
  return clamp(clamp(1.25 * meshAt(px, s.r) - 0.125, 0.0, 1.0) + s.g, 0.0, 1.0);
}

// Aberración cromática fija, más intensa cuanto más cerca del centro.
vec3 aberrated(vec2 px) {
  vec2 uv = artUV(px);
  float k = max(0.0, 1.0 - length((uv - 0.5) * vec2(uArt.x / uArt.y, 1.0)) * 1.2);
  float g = documentBase(px);
  if (k <= 0.0) return vec3(g);
  vec2 offset = CHROMA * k * uArt;
  return vec3(documentBase(px - offset), g, documentBase(px + offset));
}

// Documentos: cada celda elige glifo según la luminancia de su centro.
vec3 documentsAt(vec2 px) {
  vec3 base = aberrated(px);
  vec2 rel = (px - uAnchor) / uCell.x;
  vec2 cell = floor(rel);
  vec3 probe = aberrated(uAnchor + (cell + 0.5) * uCell.x);
  float index = clamp(floor(dot(probe, LUMA) * GLYPHS * uGain.x), 0.0, GLYPHS - 1.0);
  float glyph = index > 0.5 ? atlas(uGlyphs, GLYPHS, uAtlasCell.x, index, rel - cell) : 0.0;
  return max(vec3(glyph), base);
}

// Cobertura (0-1) de las líneas de 1 px CSS de la retícula del hero en este píxel.
float gridAt(vec2 px) {
  vec2 edge = vec2(px.x, uRes.y - px.y) - 0.5 + uGrid.xy;
  vec2 m = mod(edge, uGrid.z);
  vec2 cover = clamp(uScale - m, 0.0, 1.0);
  return max(cover.x, cover.y);
}

// Haz vertical de la rendija: halo de caída cuadrática inversa, acotado en altura.
float beamAt(vec2 px) {
  if (uBeam <= 0.0001) return 0.0;
  vec2 uv = artUV(px);
  float dx = abs(uv.x - 0.5);
  float halo = min(0.00093 / ((dx + 0.02) * (dx + 0.02)), 2.4) * (1.0 - dx) * (1.0 - dx);
  float reach = 1.0 - smoothstep(0.0, uBeam, abs(uv.y - 0.46));
  float e = exp(2.0 * min(0.616 * halo * reach, 10.0));
  return (e - 1.0) / (e + 1.0);
}

// Motas: puntos de luz que flotan hacia arriba con un leve titileo.
float starLayer(vec2 st, float t) {
  vec2 id = floor(st);
  vec2 f = st - id;
  float acc = 0.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 o = vec2(float(i), float(j));
      vec2 h = hash22(id + o);
      vec2 star = 0.5 + 0.5 * sin(5.0 + t * 1.06 + TAU * h);
      vec2 dv = o + star - f;
      float d2 = max(dot(dv, dv), 1e-4);
      float c = 0.065 * inversesqrt(d2) * (1.0 - smoothstep(2.25, 5.76, d2));
      float twinkle = 1.0 - abs(fract(star.x + star.y + h.x * 0.5 + t * 1.2) * 2.0 - 1.0);
      c *= 1.0 + 0.12 * (twinkle - 0.25);
      acc += c * c * 0.96 + c * 0.08;
    }
  }
  return acc;
}

float wispsAt(vec2 px) {
  vec2 p = (artUV(px) - vec2(0.5052, 0.2486)) * vec2(uArt.x / uArt.y, 1.0) * 31.44;
  p.y -= uTime * 0.5;
  return starLayer(p, uTime) * 0.02 + starLayer(p + 10.0, uTime) * 0.04;
}

// Columna de la rendija: elipse alta y estrecha de bordes muy suaves que deja ver
// las motas solo alrededor de la línea.
float slitColumnAt(vec2 px) {
  if (uLens < 1.0) return 0.0;
  vec2 center = vec2(uAnchor.x, LENS_Y * uArt.y - uOffsetY);
  vec2 radii = vec2(0.5 * LENS_WIDTH * uArt.x, 0.5 * uLens);
  float sd = (length((px - center) / radii) - 1.0) * min(radii.x, radii.y);
  float soft = SOFT_EDGE * uArt.y;
  return 1.0 - smoothstep(-soft, soft, sd);
}

void main() {
  vec2 px = gl_FragCoord.xy;
  vec3 col;
  if (px.x < uAnchor.x) {
    col = documentsAt(px);
  } else {
    // Lado derecho: hebras de la malla nítida (B), con las marcas "+" de siempre.
    col = vec3(meshAt(px, sceneAt(px).b));
  }
  col = mix(col, max(col, vec3(uGrid.w)), gridAt(px));
  col = clamp(col + beamAt(px), 0.0, 1.0);

  float column = slitColumnAt(px);
  if (column > 0.0) {
    col = clamp(col + clamp(wispsAt(px) * mix(1.0, col.r, 0.57), 0.0, 1.0) * column, 0.0, 1.0);
  }

  // Línea fina de la rendija: se dibuja de arriba abajo con un degradado a blanco.
  float fromArtTop = uArt.y - (px.y + uOffsetY);
  float line = 1.0 - smoothstep(0.25 * uScale, uScale, abs(px.x - uAnchor.x - 0.25 * uScale));
  line *= 1.0 - smoothstep(uLine - 1.0, uLine, fromArtTop);
  col = mix(col, vec3(clamp(fromArtTop / (LINE_SPAN * uArt.y), 0.0, 1.0)), line);

  // Viñeta horizontal del artboard y fundidos de los bordes del lienzo.
  float artY = (px.y + uOffsetY) / uArt.y;
  col *= 1.0 - smoothstep(0.1395, 0.4185, abs(artY - 0.5));
  col *= smoothstep(0.0, uFade.x, uRes.y - px.y) * smoothstep(0.0, uFade.y, px.y);

  col += (hash12(px + fract(uTime * 7.31) * 97.0) - 0.5) / 255.0 * step(1.0 / 255.0, col);
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

const RIBBON_UNIFORMS = ["uArt", "uOffsetY", "uPhase", "uReach", "uAmp", "uDrift", "uLineW"] as const;
const COMPOSITE_UNIFORMS = [
  "uScene",
  "uGlyphs",
  "uMarks",
  "uRes",
  "uArt",
  "uOffsetY",
  "uAnchor",
  "uTime",
  "uScale",
  "uCell",
  "uAtlasCell",
  "uGain",
  "uBeam",
  "uLens",
  "uLine",
  "uGrid",
  "uFade",
] as const;

type UniformMap<K extends string> = Record<K, WebGLUniformLocation | null>;

interface Layout {
  readonly profile: SceneProfile;
  readonly cssWidth: number;
  readonly cssHeight: number;
  /** Px de dispositivo por px CSS. */
  readonly scale: number;
  readonly width: number;
  readonly height: number;
  readonly artHeightCss: number;
  readonly artHeight: number;
  /** Borde superior del lienzo medido desde el borde superior del artboard, en px CSS. */
  readonly windowTopCss: number;
  /** y del artboard (desde abajo) en el borde inferior del lienzo, en px de dispositivo. */
  readonly offsetY: number;
  readonly glyphCell: number;
  readonly markCell: number;
  readonly glyphTexels: number;
  readonly markTexels: number;
  readonly gridOffsetX: number;
  readonly gridOffsetY: number;
  readonly gridStep: number;
}

interface IntroState {
  readonly reach: number;
  readonly line: number;
  readonly lens: number;
  readonly beam: number;
}

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));
const easeInOutQuad = (t: number): number => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const easeOutCubic = (t: number): number => 1 - (1 - t) ** 3;
const phaseOf = (time: number, delay: number, duration: number): number => clamp01((time - delay) / duration);

/** Cronología de entrada: la cinta crece desde la izquierda, la línea baja, se abre la columna y se enciende el haz. */
function introAt(time: number): IntroState {
  return {
    reach: 60 * easeInOutQuad(phaseOf(time, 0, 14.15)),
    line: easeInOutQuad(phaseOf(time, 0.475, 1)),
    lens: easeInOutQuad(phaseOf(time, 0.975, 0.225)),
    beam: easeOutCubic(phaseOf(time, 1.1, 0.2)),
  };
}

/**
 * Punto focal (0 arriba, 1 abajo del lienzo) justo por debajo de los botones del hero:
 * la cinta cruza la rendija bajo ellos aunque el texto ocupe más o menos líneas.
 */
function focalPosition(canvas: HTMLCanvasElement, rect: DOMRect, cssHeight: number, gapCss: number): number {
  const anchor = canvas.closest("[data-hero-scene]")?.querySelector<HTMLElement>("[data-cipher-anchor]");
  if (!anchor) return FOCAL_IN_CANVAS;
  const fromTop = anchor.getBoundingClientRect().bottom - rect.top + gapCss;
  return Math.min(0.85, Math.max(0.35, fromTop / cssHeight));
}

function computeLayout(canvas: HTMLCanvasElement, renderScale: number): Layout {
  const rect = canvas.getBoundingClientRect();
  const cssWidth = Math.max(1, rect.width);
  const cssHeight = Math.max(1, rect.height);
  const profile = cssWidth <= MOBILE_MAX_WIDTH ? MOBILE_PROFILE : DESKTOP_PROFILE;
  const width = Math.max(1, Math.round(cssWidth * renderScale));
  const height = Math.max(1, Math.round(cssHeight * renderScale));
  const scale = width / cssWidth;

  const rawArtHeightCss = cssWidth / profile.artAspect;
  // En pantallas panorámicas acotamos el alto del artboard al del lienzo para que la malla no se acerque.
  const artHeightCss = cssWidth > MOBILE_MAX_WIDTH ? Math.min(rawArtHeightCss, cssHeight * 0.94) : rawArtHeightCss;
  const focalInCanvas = focalPosition(canvas, rect, cssHeight, profile.focalGap * artHeightCss);
  const windowTopCss = FOCAL_FROM_TOP * artHeightCss - focalInCanvas * cssHeight;
  const artHeight = artHeightCss * scale;
  // Celdas de un número entero de px (y origen en px entero, ver uAnchor): cada glifo y cada
  // "+" se pinta píxel a píxel desde su atlas, sin remuestrear ni perder brazos.
  const glyphCell = Math.max(8, Math.round(profile.glyphCell * artHeight));
  const markCell = Math.max(6, Math.round(profile.markCell * artHeight));

  // La retícula del lienzo coincide con la del fondo CSS del hero (--hero-grid).
  let gridStepCss = DEFAULT_GRID_STEP;
  let gridOffsetX = 0;
  let gridOffsetY = 0;
  const section = canvas.closest<HTMLElement>(".hero-stage");
  if (section) {
    const declared = Number.parseFloat(getComputedStyle(section).getPropertyValue("--hero-grid"));
    if (Number.isFinite(declared) && declared > 0) gridStepCss = declared;
    const sectionRect = section.getBoundingClientRect();
    gridOffsetX = rect.left - sectionRect.left;
    gridOffsetY = rect.top - sectionRect.top;
  }

  return {
    profile,
    cssWidth,
    cssHeight,
    scale,
    width,
    height,
    artHeightCss,
    artHeight,
    windowTopCss,
    offsetY: artHeight - windowTopCss * scale - height,
    glyphCell,
    markCell,
    glyphTexels: glyphCell,
    markTexels: markCell,
    gridOffsetX: gridOffsetX * scale,
    gridOffsetY: gridOffsetY * scale,
    gridStep: gridStepCss * scale,
  };
}

function createAtlasCanvas(cell: number, count: number): [HTMLCanvasElement, CanvasRenderingContext2D | null] {
  const atlas = document.createElement("canvas");
  atlas.width = cell * count;
  atlas.height = cell;
  const ctx = atlas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, atlas.width, atlas.height);
    ctx.fillStyle = "#ffffff";
  }
  return [atlas, ctx];
}

/** Atlas de glifos de documento (gris luminoso sobre negro, una fila de celdas cuadradas). */
function buildGlyphAtlas(cell: number): HTMLCanvasElement {
  const [atlas, ctx] = createAtlasCanvas(cell, DOCUMENT_GLYPHS.length);
  if (!ctx) return atlas;
  ctx.fillStyle = "#f0f4fa";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  // Trazo limpio regular y proporción aireada dentro de cada celda, como en prelude.so.
  ctx.font = `400 ${Math.round(cell * 0.84)}px ${GLYPH_FONT}`;

  DOCUMENT_GLYPHS.forEach((glyph, index) => {
    const x = index * cell;
    if (glyph.text) ctx.fillText(glyph.text, x + cell / 2, cell * 0.53);
    if (glyph.dot) {
      const size = Math.max(1.2, cell * 0.09);
      ctx.fillRect(x + (cell - size) / 2, cell * 0.5 - size / 2, size, size);
    }
    if (glyph.bar) {
      const [top, height] = glyph.bar;
      ctx.fillRect(x, Math.round(cell * top), cell, Math.max(1, Math.round(cell * height)));
    }
  });
  return atlas;
}

/** Atlas de la malla: celda vacía y cruz "+". */
function buildMarkAtlas(cell: number): HTMLCanvasElement {
  const [atlas, ctx] = createAtlasCanvas(cell, 2);
  if (!ctx) return atlas;
  const arm = cell * 0.5;
  const stroke = Math.max(1, Math.round(cell * 0.09));
  const cx = cell + cell / 2;
  const cy = cell / 2;
  ctx.fillRect(Math.round(cx - arm / 2), Math.round(cy - stroke / 2), Math.round(arm), stroke);
  ctx.fillRect(Math.round(cx - stroke / 2), Math.round(cy - arm / 2), stroke, Math.round(arm));
  return atlas;
}

interface PendingProgram {
  readonly program: WebGLProgram;
  readonly shaders: readonly WebGLShader[];
}

/**
 * Compila y enlaza sin preguntar por el resultado: preguntar en ese momento obliga al hilo
 * principal a esperar al driver (cientos de ms en móviles o la primera vez en cualquier equipo).
 */
function startProgram(gl: WebGLRenderingContext, fragmentSource: string): PendingProgram | null {
  const program = gl.createProgram();
  const vertex = gl.createShader(gl.VERTEX_SHADER);
  const fragment = gl.createShader(gl.FRAGMENT_SHADER);
  if (!program || !vertex || !fragment) return null;
  gl.shaderSource(vertex, VERTEX_SOURCE);
  gl.compileShader(vertex);
  gl.shaderSource(fragment, fragmentSource);
  gl.compileShader(fragment);
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.bindAttribLocation(program, 0, "aPosition");
  gl.linkProgram(program);
  return { program, shaders: [vertex, fragment] };
}

/**
 * Avisa cuando los programas están listos. Con KHR_parallel_shader_compile el driver compila
 * en segundo plano y aquí solo se pregunta una vez por fotograma; sin la extensión, la
 * comprobación final espera al driver (ya después del primer pintado).
 */
function whenProgramsReady(
  gl: WebGLRenderingContext,
  pending: readonly PendingProgram[],
  done: (ok: boolean) => void,
): void {
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  const check = (): void => {
    if (gl.isContextLost()) return;
    if (parallel && !pending.every((p) => gl.getProgramParameter(p.program, parallel.COMPLETION_STATUS_KHR))) {
      window.requestAnimationFrame(check);
      return;
    }
    let ok = true;
    for (const { program, shaders } of pending) {
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        ok = false;
        if (import.meta.env.DEV) {
          for (const shader of shaders) console.warn("[cipher-flow]", gl.getShaderInfoLog(shader));
          console.warn("[cipher-flow]", gl.getProgramInfoLog(program));
        }
      }
      for (const shader of shaders) {
        gl.detachShader(program, shader);
        gl.deleteShader(shader);
      }
    }
    done(ok);
  };
  check();
}

function locateUniforms<K extends string>(
  gl: WebGLRenderingContext,
  program: WebGLProgram,
  names: readonly K[],
): UniformMap<K> {
  const map = {} as UniformMap<K>;
  for (const name of names) map[name] = gl.getUniformLocation(program, name);
  return map;
}

function createTexture(gl: WebGLRenderingContext, filter: GLenum = gl.LINEAR): WebGLTexture | null {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  return texture;
}

function uploadCanvas(gl: WebGLRenderingContext, texture: WebGLTexture | null, source: HTMLCanvasElement): void {
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
}

interface FrameInput {
  readonly time: number;
  readonly driftX: number;
  readonly driftY: number;
}

interface Renderer {
  resize(layout: Layout): void;
  refreshGlyphs(): void;
  draw(input: FrameInput): void;
}

function createRenderer(gl: WebGLRenderingContext, ribbon: WebGLProgram, composite: WebGLProgram): Renderer {
  const ribbonUniforms = locateUniforms(gl, ribbon, RIBBON_UNIFORMS);
  const compositeUniforms = locateUniforms(gl, composite, COMPOSITE_UNIFORMS);

  const triangle = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, triangle);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const sceneTexture = createTexture(gl);
  // Los atlas se leen texel a texel: sus celdas miden un número entero de px del lienzo.
  const glyphTexture = createTexture(gl, gl.NEAREST);
  const markTexture = createTexture(gl, gl.NEAREST);
  const framebuffer = gl.createFramebuffer();

  let layout: Layout | null = null;
  let glyphTexels = 0;
  let markTexels = 0;

  const uploadGlyphs = (force: boolean): void => {
    if (!layout) return;
    if (force || layout.glyphTexels !== glyphTexels) {
      glyphTexels = layout.glyphTexels;
      uploadCanvas(gl, glyphTexture, buildGlyphAtlas(glyphTexels));
    }
    if (force || layout.markTexels !== markTexels) {
      markTexels = layout.markTexels;
      uploadCanvas(gl, markTexture, buildMarkAtlas(markTexels));
    }
  };

  return {
    resize(next) {
      const sizeChanged = !layout || layout.width !== next.width || layout.height !== next.height;
      layout = next;
      if (sizeChanged) {
        const canvas = gl.canvas as HTMLCanvasElement;
        canvas.width = next.width;
        canvas.height = next.height;
        gl.bindTexture(gl.TEXTURE_2D, sceneTexture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, next.width, next.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sceneTexture, 0);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
      uploadGlyphs(false);
    },

    refreshGlyphs() {
      uploadGlyphs(true);
    },

    draw({ time, driftX, driftY }) {
      if (!layout) return;
      const { width, height, artHeight, offsetY, profile } = layout;
      const intro = introAt(time);

      // Pasada 1: la cinta, a textura.
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      gl.viewport(0, 0, width, height);
      gl.useProgram(ribbon);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.uniform2f(ribbonUniforms.uArt, width, artHeight);
      gl.uniform1f(ribbonUniforms.uOffsetY, offsetY);
      gl.uniform1f(ribbonUniforms.uPhase, time * 0.5);
      gl.uniform1f(ribbonUniforms.uReach, intro.reach);
      gl.uniform1f(ribbonUniforms.uAmp, profile.amplitude);
      gl.uniform2f(ribbonUniforms.uDrift, driftX, driftY);
      // Hebras de 1 px del lienzo (a 1,5x, finas y limpias como en la referencia).
      gl.uniform1f(ribbonUniforms.uLineW, 1 / artHeight);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // Pasada 2: composición final en pantalla.
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, width, height);
      gl.useProgram(composite);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, sceneTexture);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, glyphTexture);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, markTexture);
      gl.uniform1i(compositeUniforms.uScene, 0);
      gl.uniform1i(compositeUniforms.uGlyphs, 1);
      gl.uniform1i(compositeUniforms.uMarks, 2);
      gl.uniform2f(compositeUniforms.uRes, width, height);
      gl.uniform2f(compositeUniforms.uArt, width, artHeight);
      gl.uniform1f(compositeUniforms.uOffsetY, offsetY);
      // Origen de las rejillas en un px entero: las celdas coinciden con los píxeles.
      gl.uniform2f(compositeUniforms.uAnchor, Math.round(width * 0.5), Math.round(artHeight * 0.5 - offsetY));
      gl.uniform1f(compositeUniforms.uTime, time);
      gl.uniform1f(compositeUniforms.uScale, layout.scale);
      gl.uniform2f(compositeUniforms.uCell, layout.glyphCell, layout.markCell);
      gl.uniform2f(compositeUniforms.uAtlasCell, layout.glyphTexels, layout.markTexels);
      gl.uniform2f(compositeUniforms.uGain, profile.glyphGain, profile.markGain);
      gl.uniform1f(compositeUniforms.uBeam, intro.beam * BEAM_RADIUS);
      gl.uniform1f(compositeUniforms.uLens, intro.lens * LENS_SPAN * artHeight);
      gl.uniform1f(compositeUniforms.uLine, intro.line * LINE_SPAN * artHeight);
      gl.uniform4f(
        compositeUniforms.uGrid,
        layout.gridOffsetX,
        layout.gridOffsetY,
        layout.gridStep,
        GRID_INTENSITY,
      );
      gl.uniform2f(compositeUniforms.uFade, FADE_TOP * height, FADE_BOTTOM * height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

/** Sin WebGL: solo la rendija (línea fina y halo), estática. */
function drawFallback(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.max(1, Math.round(rect.width * scale));
  const height = Math.max(1, Math.round(rect.height * scale));
  canvas.width = width;
  canvas.height = height;
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, width, height);

  const x = width / 2;
  const glow = ctx.createRadialGradient(x, height * 0.55, 0, x, height * 0.55, height * 0.45);
  glow.addColorStop(0, "rgba(255, 255, 255, 0.55)");
  glow.addColorStop(0.2, "rgba(255, 255, 255, 0.12)");
  glow.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  const line = ctx.createLinearGradient(0, 0, 0, height);
  line.addColorStop(0, "rgba(255, 255, 255, 0)");
  line.addColorStop(0.7, "rgba(255, 255, 255, 0.75)");
  line.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = line;
  ctx.fillRect(x - scale / 2, 0, scale, height);
}

const CONTEXT_ATTRIBUTES: WebGLContextAttributes = {
  alpha: false,
  antialias: false,
  depth: false,
  stencil: false,
  premultipliedAlpha: false,
  preserveDrawingBuffer: false,
  powerPreference: "high-performance",
};

/**
 * WebGL por software (sin GPU utilizable): solo compensa pintar un fotograma fijo, y solo si
 * el navegador compila en segundo plano; si no, se usa el dibujo 2D.
 */
function softwareCanCompileInBackground(): boolean {
  const probe = document.createElement("canvas").getContext("webgl");
  const parallel = Boolean(probe?.getExtension("KHR_parallel_shader_compile"));
  probe?.getExtension("WEBGL_lose_context")?.loseContext();
  return parallel;
}

/** Arranca después del primer pintado, y solo cuando la franja está cerca de la vista. */
export function initCipherFlow(canvas: HTMLCanvasElement): void {
  const begin = (): void => {
    window.requestAnimationFrame(() => window.setTimeout(() => setupCipherFlow(canvas), 0));
  };
  if (!("IntersectionObserver" in window)) {
    begin();
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      begin();
    },
    { rootMargin: "300px 0px" },
  );
  observer.observe(canvas);
}

function setupCipherFlow(canvas: HTMLCanvasElement): void {
  const hardware = canvas.getContext("webgl", { ...CONTEXT_ATTRIBUTES, failIfMajorPerformanceCaveat: true });
  const gl = hardware ?? (softwareCanCompileInBackground() ? canvas.getContext("webgl", CONTEXT_ATTRIBUTES) : null);
  if (!gl) {
    drawFallback(canvas);
    return;
  }

  const software = hardware === null;
  const still = software || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let renderScale = software ? SOFTWARE_RENDER_SCALE : RENDER_SCALE;
  let layout = computeLayout(canvas, renderScale);
  let renderer: Renderer | null = null;

  let time = still ? STILL_TIME : 0;
  let rafId = 0;
  let inView = true;
  let pageVisible = !document.hidden;
  let contextLost = false;
  let lastFrame = 0;
  let slowSeconds = 0;

  // Puntero: posición en UV del artboard (y hacia arriba), suavizada en cada fotograma.
  let pointerX = 0.5;
  let pointerY = 0.5;
  let targetX = 0.5;
  let targetY = 0.5;

  const running = (): boolean => !still && renderer !== null && inView && pageVisible && !contextLost;

  const render = (): void => {
    renderer?.draw({ time, driftX: (pointerX - 0.5) * 0.5, driftY: (pointerY - 0.5) * 0.5 });
  };

  const relayout = (): void => {
    layout = computeLayout(canvas, renderScale);
    renderer?.resize(layout);
    if (!running()) render();
  };

  window.addEventListener(
    "pointermove",
    (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || layout.artHeightCss <= 0) return;
      const fromArtTop = event.clientY - rect.top + layout.windowTopCss;
      targetX = Math.min(1.1, Math.max(-0.1, (event.clientX - rect.left) / rect.width));
      targetY = Math.min(1.1, Math.max(-0.1, 1 - fromArtTop / layout.artHeightCss));
    },
    { passive: true },
  );

  if (document.fonts && typeof document.fonts.ready?.then === "function") {
    void document.fonts.ready.then(() => {
      renderer?.refreshGlyphs();
      relayout();
    });
  }

  if (typeof ResizeObserver !== "undefined") {
    const observer = new ResizeObserver(() => relayout());
    observer.observe(canvas);
    const section = canvas.closest<HTMLElement>(".hero-stage");
    if (section) observer.observe(section);
  } else {
    window.addEventListener("resize", relayout);
  }

  const tick = (now: number): void => {
    rafId = 0;
    if (!running()) return;
    const dt = lastFrame ? Math.min((now - lastFrame) / 1000, 0.1) : 0;
    lastFrame = now;
    time += dt;

    const ease = 1 - Math.exp(-dt / 0.16);
    pointerX += (targetX - pointerX) * ease;
    pointerY += (targetY - pointerY) * ease;

    // Si el equipo no llega a ~40 fps de forma sostenida, se baja la resolución interna.
    if (dt > 0 && time > 2.5) {
      slowSeconds = dt > 1 / 40 ? slowSeconds + dt : Math.max(0, slowSeconds - dt * 0.5);
      if (slowSeconds > 1.5 && renderScale > MIN_RENDER_SCALE) {
        renderScale = Math.max(MIN_RENDER_SCALE, renderScale * 0.8);
        slowSeconds = 0;
        relayout();
      }
    }

    render();
    rafId = window.requestAnimationFrame(tick);
  };

  const start = (): void => {
    if (rafId || !running()) return;
    lastFrame = 0;
    rafId = window.requestAnimationFrame(tick);
  };

  // Los shaders se compilan en segundo plano; la animación (y su entrada) empieza al estar listos.
  const build = (): void => {
    const ribbon = startProgram(gl, RIBBON_SOURCE);
    const composite = startProgram(gl, COMPOSITE_SOURCE);
    if (!ribbon || !composite) return;
    whenProgramsReady(gl, [ribbon, composite], (ok) => {
      if (!ok || contextLost) return;
      renderer = createRenderer(gl, ribbon.program, composite.program);
      layout = computeLayout(canvas, renderScale);
      renderer.resize(layout);
      if (still) render();
      else start();
    });
  };

  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    contextLost = true;
    renderer = null;
    if (rafId) window.cancelAnimationFrame(rafId);
    rafId = 0;
  });

  canvas.addEventListener("webglcontextrestored", () => {
    contextLost = false;
    build();
  });

  if (!still) {
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(
        (entries) => {
          inView = entries.some((entry) => entry.isIntersecting);
          start();
        },
        { threshold: 0 },
      ).observe(canvas);
    }

    document.addEventListener("visibilitychange", () => {
      pageVisible = !document.hidden;
      start();
    });
  }

  build();
}
