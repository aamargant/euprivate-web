// Contenido centralizado de EUPrivate (euprivate.eu).
// Los textos, datos societarios y subencargados se editan aquí; las plantillas solo los renderizan.

export interface Item {
  title: string;
  text: string;
}

export interface DeployOption extends Item {
  bullets: readonly string[];
  featured?: boolean;
}

export interface DeployComparisonRow {
  criterion: string;
  onPremise: string;
  sovereignCloud: string;
}

export interface NavLink {
  label: string;
  href: string;
}

/** Proveedor que trata datos por cuenta de la empresa (encargado del tratamiento, art. 28 RGPD). */
export interface Processor {
  name: string;
  service: string;
  /** País donde se alojan los datos. Todos deben estar en la UE/EEE (ver /privacidad). */
  location: string;
}

export interface RedactionMapping {
  original: string;
  token: string;
  category: string;
}

export interface IndexedDocument {
  name: string;
  pages: string;
  access: string;
}

export interface WorkbenchScenario {
  id: "legal" | "rrhh" | "finanzas" | "operaciones";
  label: string;
  notebook: string;
  documentName: string;
  documents: readonly IndexedDocument[];
  questionTeam: string;
  questionModel: string;
  answerTeam: string;
  answerModel: string;
  citations: readonly string[];
  mappings: readonly RedactionMapping[];
}

export interface AudienceDetail extends Item {
  documents: string;
  protectedData: string;
}

export const site = {
  name: "EUPrivate",
  domain: "euprivate.eu",
  url: "https://euprivate.eu",
  year: 2026,
  /** Fecha de la última revisión de los textos legales. */
  legalUpdated: "5 de diciembre de 2026",
  /** Ruta pública del dossier técnico de seguridad para DPO (descargado tras el formulario). */
  dossierPdfPath: "/EUPrivate-Dossier-DPO.pdf",
  dossierPdfFilename: "EUPrivate-Dossier-Seguridad-DPO.pdf",
  /**
   * SHA-256 de la versión del dossier revisada y aprobada para publicar. `npm run build`
   * falla mientras esté vacío o si el PDF de public/ cambia después de aprobarlo.
   * Calcúlalo con: shasum -a 256 public/EUPrivate-Dossier-DPO.pdf
   */
  dossierPdfSha256: "",
} as const;

// TODO: datos reales de la sociedad antes de publicar. `npm run build` falla mientras quede algún "[...]".
export const company = {
  legalName: "[RAZÓN SOCIAL, S.L.]",
  cif: "[CIF]",
  address: "[DOMICILIO SOCIAL]",
  registry: {
    registro: "[Registro Mercantil de …]",
    tomo: "[TOMO]",
    folio: "[FOLIO]",
    hoja: "[HOJA]",
    inscripcion: "[INSCRIPCIÓN]",
  },
  contactEmail: "[EMAIL DE CONTACTO]",
  privacyEmail: "[EMAIL DE PRIVACIDAD]",
} as const;

// TODO: proveedores reales. Si alguno trata datos fuera de la UE/EEE hay que reescribir
// la sección de transferencias internacionales de /privacidad.
export const processors: readonly Processor[] = [
  { name: "Hetzner Online GmbH", service: "Alojamiento de esta web", location: "Alemania" },
  { name: "[PROVEEDOR DE n8n]", service: "Recepción y gestión de los formularios", location: "[PAÍS UE]" },
  { name: "[PROVEEDOR DE EMAIL]", service: "Correo electrónico", location: "[PAÍS UE]" },
  { name: "[Plausible Insights OÜ / Umami autoalojado]", service: "Medición de audiencia sin cookies", location: "[PAÍS UE]" },
  { name: "[PROVEEDOR DE Cal.com]", service: "Reserva de llamadas", location: "[PAÍS UE]" },
];

/** Plazos de conservación mostrados en /privacidad. TODO: confirmar con el asesor jurídico. */
export const retention = {
  leads: "mientras gestionamos tu solicitud y, si no llegamos a un acuerdo, hasta 12 meses después del último contacto",
  marketing: "hasta que retires tu consentimiento",
  serverLogs: "un máximo de 30 días",
} as const;

/** Devuelve los textos de `company` y `processors` que siguen siendo marcadores "[...]". */
export function pendingPlaceholders(): string[] {
  const values: string[] = [
    ...Object.values(company).flatMap((v) => (typeof v === "string" ? [v] : Object.values(v))),
    ...processors.flatMap((p) => [p.name, p.service, p.location]),
  ];
  return [...new Set(values.filter((v) => v.includes("[")))];
}

export const nav: readonly NavLink[] = [
  { label: "Producto", href: "/#producto" },
  { label: "Despliegue", href: "/#despliegue" },
  { label: "Seguridad", href: "/#seguridad" },
  { label: "Preguntas", href: "/#preguntas" },
];

/** Las dos vías de evaluación: dossier para el DPO y demo. Se repiten en el menú móvil y el pie. */
export const dossierLink: NavLink = { label: "Dossier para tu DPO", href: "/#dossier" };
export const demoLink: NavLink = { label: "Solicitar demo", href: "/#demo" };

export const legalLinks: readonly NavLink[] = [
  { label: "Aviso legal", href: "/aviso-legal" },
  { label: "Política de privacidad", href: "/privacidad" },
  { label: "Cookies", href: "/cookies" },
];

/** Escenarios ficticios interactivos para el banco de trabajo del hero. */
export const workbenchScenarios: readonly WorkbenchScenario[] = [
  {
    id: "legal",
    label: "Legal",
    notebook: "Cuaderno: Contratos de proveedores 2026",
    documentName: "Contrato_servicios_marco.pdf",
    documents: [
      { name: "Contrato_servicios_marco.pdf", pages: "42 págs.", access: "Solo Legal" },
      { name: "Anexo_II_garantias.pdf", pages: "14 págs.", access: "Solo Legal" },
      { name: "Politica_riesgos_2026.pdf", pages: "28 págs.", access: "Legal y Dirección" },
    ],
    questionTeam: "¿Qué plazo de preaviso exige el contrato firmado por Carlos Méndez para resolverlo sin penalización?",
    questionModel: "¿Qué plazo de preaviso exige el contrato firmado por [PERSONA_1] para resolverlo sin penalización?",
    answerTeam: "Según la cláusula 9.2, cualquiera de las partes puede resolver el acuerdo con 60 días naturales de preaviso por escrito. La devolución de garantías vinculadas a la cuenta ES91 2100 0418 4502 0005 1332 se liquida en el anexo II.",
    answerModel: "Según la cláusula 9.2, cualquiera de las partes puede resolver el acuerdo con 60 días naturales de preaviso por escrito. La devolución de garantías vinculadas a la cuenta [IBAN_1] se liquida en el anexo II.",
    citations: ["Contrato_servicios_marco.pdf, p. 7", "Anexo_II_garantias.pdf, p. 2"],
    mappings: [
      { original: "Carlos Méndez", token: "[PERSONA_1]", category: "Nombre y apellidos" },
      { original: "48291042K", token: "[DNI_1]", category: "Documento de identidad" },
      { original: "ES91 2100 0418 4502 0005 1332", token: "[IBAN_1]", category: "Cuenta bancaria" },
    ],
  },
  {
    id: "rrhh",
    label: "Recursos humanos",
    notebook: "Cuaderno: Convenio y políticas internas",
    documentName: "Expediente_teletrabajo_2026.pdf",
    documents: [
      { name: "Convenio_colectivo_2026.pdf", pages: "64 págs.", access: "Solo RRHH" },
      { name: "Politica_trabajo_hibrido.pdf", pages: "18 págs.", access: "Toda la empresa" },
      { name: "Expediente_teletrabajo_2026.pdf", pages: "9 págs.", access: "Solo RRHH" },
    ],
    questionTeam: "¿Qué compensación por gastos de teletrabajo aplica al anexo laboral de Laura Serrano según el convenio vigente?",
    questionModel: "¿Qué compensación por gastos de teletrabajo aplica al anexo laboral de [PERSONA_1] según el convenio vigente?",
    answerTeam: "El artículo 14 del acuerdo colectivo establece una compensación mensual de 45 euros para jornadas remotas superiores al 30 %. La revisión de domicilio en C/ Alcalá 142, Madrid se tramita mediante solicitud interna.",
    answerModel: "El artículo 14 del acuerdo colectivo establece una compensación mensual de 45 euros para jornadas remotas superiores al 30 %. La revisión de domicilio en [DIRECCION_1] se tramita mediante solicitud interna.",
    citations: ["Convenio_colectivo_2026.pdf, p. 18", "Politica_trabajo_hibrido.pdf, p. 4"],
    mappings: [
      { original: "Laura Serrano", token: "[PERSONA_1]", category: "Nombre y apellidos" },
      { original: "28/10492817/43", token: "[NAF_1]", category: "Seguridad Social" },
      { original: "C/ Alcalá 142, Madrid", token: "[DIRECCION_1]", category: "Domicilio postal" },
    ],
  },
  {
    id: "finanzas",
    label: "Finanzas",
    notebook: "Cuaderno: Auditoría y cierre fiscal",
    documentName: "Informe_control_facturacion_Q3.pdf",
    documents: [
      { name: "Informe_control_facturacion_Q3.pdf", pages: "31 págs.", access: "Solo Finanzas" },
      { name: "Politica_tesoreria.pdf", pages: "22 págs.", access: "Finanzas y Dirección" },
      { name: "Anexo_retenciones_2026.pdf", pages: "12 págs.", access: "Solo Finanzas" },
    ],
    questionTeam: "¿Existen discrepancias en las retenciones de la factura de Javier Ortega respecto a la política de compras?",
    questionModel: "¿Existen discrepancias en las retenciones de la factura de [PERSONA_1] respecto a la política de compras?",
    answerTeam: "La factura F-2026-0891 aplica una retención del 15 % acorde al epígrafe profesional. Sin embargo, el certificado bancario asociado a ES76 0049 1500 0512 3456 7892 requiere validación de tesorería antes del pago.",
    answerModel: "La factura F-2026-0891 aplica una retención del 15 % acorde al epígrafe profesional. Sin embargo, el certificado bancario asociado a [IBAN_1] requiere validación de tesorería antes del pago.",
    citations: ["Informe_control_facturacion_Q3.pdf, p. 11", "Politica_tesoreria.pdf, p. 6"],
    mappings: [
      { original: "Javier Ortega", token: "[PERSONA_1]", category: "Nombre y apellidos" },
      { original: "B87654321", token: "[NIF_1]", category: "Identificación fiscal" },
      { original: "ES76 0049 1500 0512 3456 7892", token: "[IBAN_1]", category: "Cuenta bancaria" },
    ],
  },
  {
    id: "operaciones",
    label: "Operaciones",
    notebook: "Cuaderno: Manuales e incidencias SLA",
    documentName: "Protocolo_escalado_clientes.pdf",
    documents: [
      { name: "Protocolo_escalado_clientes.pdf", pages: "26 págs.", access: "Operaciones" },
      { name: "Matriz_SLA_2026.pdf", pages: "15 págs.", access: "Operaciones y Soporte" },
      { name: "Manual_continuidad_turno.pdf", pages: "38 págs.", access: "Operaciones" },
    ],
    questionTeam: "¿Cuál es el procedimiento de escalado si falla la entrega prioritaria reportada por Elena Ruiz?",
    questionModel: "¿Cuál es el procedimiento de escalado si falla la entrega prioritaria reportada por [PERSONA_1]?",
    answerTeam: "Ante una incidencia de prioridad alta se abre registro en menos de 30 minutos y se notifica al responsable de turno. El contacto técnico +34 612 345 678 solo recibe el parte sin datos personales de terceros.",
    answerModel: "Ante una incidencia de prioridad alta se abre registro en menos de 30 minutos y se notifica al responsable de turno. El contacto técnico [TELEFONO_1] solo recibe el parte sin datos personales de terceros.",
    citations: ["Protocolo_escalado_clientes.pdf, p. 5", "Matriz_SLA_2026.pdf, p. 9"],
    mappings: [
      { original: "Elena Ruiz", token: "[PERSONA_1]", category: "Nombre y apellidos" },
      { original: "+34 612 345 678", token: "[TELEFONO_1]", category: "Teléfono directo" },
      { original: "elena.ruiz@example.com", token: "[EMAIL_1]", category: "Correo electrónico" },
    ],
  },
];

export const problems: readonly Item[] = [
  {
    title: "Herramientas públicas",
    text: "Tus documentos viajan a servidores de terceros, fuera de tu control normativo.",
  },
  {
    title: "Prohibir la IA",
    text: "Los equipos la usan igualmente por su cuenta, sin auditoría ni protección de datos.",
  },
  {
    title: "Con EUPrivate",
    text: "Modelos de IA desplegados en tu propia infraestructura o nodo europeo dedicado. Control total y cero fugas.",
  },
];

export const features: readonly Item[] = [
  {
    title: "Despliegue en tu infraestructura",
    text: "Instalamos modelos open source en tus propios servidores o en un nodo dedicado en la UE, sin llamadas a APIs externas.",
  },
  {
    title: "Chat privado con citas",
    text: "Consulta tus documentos en lenguaje natural. Cada respuesta señala el archivo y la página exacta.",
  },
  {
    title: "Cuaderno documental",
    text: "Agrupa contratos, políticas o expedientes por proyecto para resumir y comparar al instante.",
  },
  {
    title: "Permisos por equipo",
    text: "SSO corporativo y MFA para que cada departamento acceda solo a sus colecciones.",
  },
  {
    title: "Registro de auditoría",
    text: "Trazabilidad completa de accesos y consultas dentro de tu propio entorno.",
  },
  {
    title: "Seudonimización previa (opcional)",
    text: "Módulo adicional que sustituye nombres, DNI o IBAN por etiquetas antes de que el modelo procese la consulta.",
  },
];

export const deployOptions: readonly DeployOption[] = [
  {
    title: "On-premise",
    text: "Hardware dedicado en tus instalaciones. Tus documentos nunca salen de tu red corporativa.",
    bullets: [
      "Integración directa con tu red y directorio",
      "Sin dependencia de proveedores cloud externos",
      "Instalación y mantenimiento a nuestro cargo",
    ],
  },
  {
    title: "Nube soberana europea",
    text: "Nodo aislado y exclusivo para tu empresa en la UE. Empieza en semanas sin comprar hardware.",
    bullets: [
      "Instancia y claves dedicadas, nunca compartidas",
      "Alojamiento y procesamiento íntegro en la UE",
      "Arranque rápido para validar con un piloto acotado",
    ],
    featured: true,
  },
];

export const deployComparison: readonly DeployComparisonRow[] = [
  {
    criterion: "Ubicación de los documentos",
    onPremise: "Servidores físicos en tu red",
    sovereignCloud: "Nodo dedicado y aislado en la UE",
  },
  {
    criterion: "Aislamiento entre clientes",
    onPremise: "Físico en tus instalaciones",
    sovereignCloud: "Instancia y claves exclusivas",
  },
  {
    criterion: "Arranque y coste inicial",
    onPremise: "Requiere preparar hardware propio",
    sovereignCloud: "Rápido, sin comprar hardware",
  },
  {
    criterion: "Operación y actualizaciones",
    onPremise: "A nuestro cargo, en ventanas acordadas",
    sovereignCloud: "Gestionadas por EUPrivate",
  },
];

export const audiences: readonly AudienceDetail[] = [
  {
    title: "Legal",
    text: "Revisión de contratos, detección de cláusulas de riesgo y consulta trazable de expedientes.",
    documents: "Contratos marco, anexos, expedientes, actas",
    protectedData: "Firmantes, DNI, domicilios, IBAN",
  },
  {
    title: "Recursos humanos",
    text: "Convenios, políticas internas y consultas de plantilla con datos sensibles protegidos.",
    documents: "Convenios, anexos laborales, políticas internas",
    protectedData: "Nombres, NAF, direcciones, salarios",
  },
  {
    title: "Finanzas",
    text: "Análisis de informes, control de facturas y preparación de documentación de auditoría.",
    documents: "Informes financieros, facturas, auditorías",
    protectedData: "IBAN, NIF, proveedores, datos fiscales",
  },
  {
    title: "Operaciones",
    text: "Manuales técnicos, protocolos SLA e incidencias consultables al instante por cada turno.",
    documents: "Manuales, protocolos SLA, incidencias",
    protectedData: "Contactos, teléfonos, correos",
  },
];

export const steps: readonly Item[] = [
  {
    title: "Diagnóstico",
    text: "Definimos casos de uso, colecciones documentales y requisitos de seguridad.",
  },
  {
    title: "Piloto acotado",
    text: "Un equipo, documentos concretos y métricas acordadas antes de escalar.",
  },
  {
    title: "Despliegue",
    text: "Instalamos en tu red o nodo europeo y conectamos con tu SSO.",
  },
  {
    title: "Soporte continuo",
    text: "Actualizaciones de modelos y seguridad con acompañamiento al equipo.",
  },
];

export const securityPoints: readonly Item[] = [
  {
    title: "Datos y proveedores en la UE",
    text: "Sin transferencias fuera del EEE. Sociedad española sujeta al RGPD y LOPDGDD; subencargados públicos en privacidad.",
  },
  {
    title: "Contrato de encargo (Art. 28 DPA)",
    text: "Acuerdo formal de tratamiento conforme al RGPD con cada organización.",
  },
  {
    title: "Cifrado y acceso controlado",
    text: "Cifrado en tránsito y reposo con claves propias, SSO, MFA y soporte temporal registrado.",
  },
  {
    title: "Cero entrenamiento con tus datos",
    text: "Tus documentos y consultas jamás entrenan ni ajustan modelos propios ni de terceros.",
  },
];

/** Áreas técnicas cubiertas en el dossier para DPO y evaluación IT. */
export const dueDiligenceAreas: readonly Item[] = [
  {
    title: "IA privada y soberanía",
    text: "Modelos open source, cero APIs externas, ubicación y aislamiento.",
  },
  {
    title: "RAG documental y permisos",
    text: "Citas exactas por página, cuadernos por equipo y control de acceso.",
  },
  {
    title: "Seudonimización RGPD",
    text: "Criterios de sustitución, riesgo residual y correspondencias en local.",
  },
  {
    title: "Seguridad y continuidad",
    text: "MFA, cifrado, auditoría, copias de seguridad y soporte registrado.",
  },
];

export const nextSteps: readonly Item[] = [
  { title: "Te respondemos en 1 día laborable", text: "Para acordar día y hora con tu equipo." },
  { title: "Llamada de 30 minutos", text: "Revisamos tus casos de uso y tus requisitos de seguridad." },
  { title: "Demo con datos de tu sector", text: "Ficticios, para evaluar la plataforma sin compartir información real." },
];

export const faqs: readonly Item[] = [
  {
    title: "¿Mis documentos salen de mi empresa?",
    text: "No. Todo el procesamiento ocurre en tu infraestructura o en tu nodo dedicado en la UE, sin llamadas a servicios de IA externos.",
  },
  {
    title: "¿Necesito comprar hardware?",
    text: "No es obligatorio. Puedes empezar en la nube soberana europea y pasar a on-premise más adelante.",
  },
  {
    title: "¿Cumple el RGPD?",
    text: "La plataforma está diseñada para facilitarlo: datos en la UE, contrato de encargo y medidas documentadas. El cumplimiento depende también del uso que hagas de ella, y te acompañamos en ello.",
  },
  {
    title: "¿Los datos personales se anonimizan?",
    text: "Se seudonimizan: nombres, DNI, IBAN y otros datos se sustituyen por etiquetas antes de llegar al modelo. Siguen siendo datos personales a efectos del RGPD, pero el modelo nunca ve los originales.",
  },
  {
    title: "¿Cuánto cuesta?",
    text: "Depende del tipo de despliegue y del número de usuarios. Te damos un precio cerrado después del diagnóstico.",
  },
  {
    title: "¿Qué modelos de IA usáis?",
    text: "Modelos open source elegidos según tu caso de uso y tu hardware, que se pueden actualizar sin cambiar de plataforma.",
  },
  {
    title: "¿Podemos probarlo antes?",
    text: "Sí. Empezamos con una demo con datos ficticios de tu sector y, si encaja, con un piloto acotado.",
  },
  {
    title: "¿Qué necesita ver mi DPO?",
    text: "Te enviamos un dossier con la arquitectura, las medidas de seguridad, los subencargados y un modelo de contrato de encargo, y te ayudamos con la evaluación de impacto.",
  },
];

export const areas = ["Legal", "Recursos humanos", "Finanzas", "Operaciones", "Otra"] as const;
export type Area = (typeof areas)[number];
