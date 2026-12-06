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

export interface WorkbenchScenario {
  id: "legal" | "rrhh" | "finanzas" | "operaciones";
  label: string;
  notebook: string;
  documentName: string;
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
  { name: "[PROVEEDOR DE HOSTING]", service: "Alojamiento de esta web", location: "[PAÍS UE]" },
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
    questionTeam: "¿Cuál es el procedimiento de escalado si falla la entrega prioritaria reportada por Elena Ruiz?",
    questionModel: "¿Cuál es el procedimiento de escalado si falla la entrega prioritaria reportada por [PERSONA_1]?",
    answerTeam: "Ante una incidencia de prioridad alta se abre registro en menos de 30 minutos y se notifica al responsable de turno. El contacto técnico +34 612 345 678 solo recibe el parte sin datos personales de terceros.",
    answerModel: "Ante una incidencia de prioridad alta se abre registro en menos de 30 minutos y se notifica al responsable de turno. El contacto técnico [TELEFONO_1] solo recibe el parte sin datos personales de terceros.",
    citations: ["Protocolo_escalado_clientes.pdf, p. 5", "Matriz_SLA_2026.pdf, p. 9"],
    mappings: [
      { original: "Elena Ruiz", token: "[PERSONA_1]", category: "Nombre y apellidos" },
      { original: "+34 612 345 678", token: "[TELEFONO_1]", category: "Teléfono directo" },
      { original: "elena.ruiz@ejemplo.eu", token: "[EMAIL_1]", category: "Correo electrónico" },
    ],
  },
];

export const problems: readonly Item[] = [
  {
    title: "Herramientas públicas",
    text: "Los documentos se procesan en servidores de terceros, a menudo fuera de la UE y fuera de tu control normativo.",
  },
  {
    title: "Prohibir la IA",
    text: "Los equipos acaban usándola por su cuenta, sin políticas internas, sin registros de auditoría y sin protección de datos.",
  },
  {
    title: "EUPrivate",
    text: "La productividad de la IA dentro de tu perímetro, con los datos personales seudonimizados desde el primer documento.",
  },
];

export const features: readonly Item[] = [
  {
    title: "Chat privado con citas",
    text: "Pregunta a tus documentos en lenguaje natural. Cada respuesta indica el documento y la página exacta de donde sale.",
  },
  {
    title: "Cuaderno documental",
    text: "Agrupa contratos, políticas o expedientes por proyecto y obtén resúmenes, comparativas y respuestas sobre el conjunto.",
  },
  {
    title: "Seudonimización RGPD",
    text: "Nombres, DNI, IBAN, direcciones y otros datos personales se sustituyen por etiquetas antes de que el modelo los procese.",
  },
  {
    title: "Permisos por equipo",
    text: "Inicio de sesión con el SSO de tu empresa y MFA. Cada equipo accede únicamente a sus propias colecciones documentales.",
  },
  {
    title: "Registro de auditoría",
    text: "Quién accedió, qué consultó y cuándo, almacenado de forma trazable dentro de tu propio entorno.",
  },
  {
    title: "Modelos open source en local",
    text: "Modelos abiertos ejecutados en tu infraestructura, sin llamadas a APIs de IA externas ni cesión de datos.",
  },
];

export const deployOptions: readonly DeployOption[] = [
  {
    title: "On-premise",
    text: "En hardware dedicado en tus instalaciones. Máximo control: los documentos nunca salen de tu red corporativa.",
    bullets: [
      "Integración directa con tu red y tu directorio corporativo",
      "Sin dependencia de proveedores cloud externos",
      "Instalación, actualización y mantenimiento a nuestro cargo",
    ],
  },
  {
    title: "Nube soberana europea",
    text: "Un nodo aislado y dedicado en exclusiva a tu empresa, en un proveedor europeo. Sin hardware que comprar ni mantener.",
    bullets: [
      "Una instancia dedicada por cliente, nunca compartida",
      "Datos alojados y procesados íntegramente en la UE",
      "Puesta en marcha ágil para empezar con un piloto acotado",
    ],
    featured: true,
  },
];

export const deployComparison: readonly DeployComparisonRow[] = [
  {
    criterion: "Ubicación de los documentos",
    onPremise: "Servidores físicos dentro de tu red",
    sovereignCloud: "Nodo dedicado y aislado en la UE",
  },
  {
    criterion: "Aislamiento entre clientes",
    onPremise: "Físico en tus instalaciones",
    sovereignCloud: "Instancia y claves exclusivas por cliente",
  },
  {
    criterion: "Identidad y accesos",
    onPremise: "SSO corporativo, MFA y roles internos",
    sovereignCloud: "SSO corporativo, MFA y roles internos",
  },
  {
    criterion: "Llamadas a APIs de IA externas",
    onPremise: "Ninguna",
    sovereignCloud: "Ninguna",
  },
];

export const audiences: readonly AudienceDetail[] = [
  {
    title: "Legal",
    text: "Revisión de contratos, búsqueda de cláusulas de riesgo y consulta trazable de expedientes.",
    documents: "Contratos marco, anexos, expedientes y actas",
    protectedData: "Firmantes, DNI, domicilios y datos bancarios",
  },
  {
    title: "Recursos humanos",
    text: "Nóminas, convenios colectivos, políticas internas y respuestas coherentes a la plantilla.",
    documents: "Convenios, anexos laborales y políticas internas",
    protectedData: "Nombres, afiliación, direcciones y salarios",
  },
  {
    title: "Finanzas",
    text: "Análisis de informes, revisión de facturas y preparación de documentación de auditoría.",
    documents: "Informes financieros, facturas y auditorías",
    protectedData: "IBAN, NIF, proveedores y datos fiscales",
  },
  {
    title: "Operaciones",
    text: "Procedimientos, manuales técnicos y conocimiento interno, consultables al instante por cada equipo.",
    documents: "Manuales, protocolos SLA e incidencias",
    protectedData: "Contactos de clientes, teléfonos y correos",
  },
];

export const steps: readonly Item[] = [
  {
    title: "Diagnóstico",
    text: "Entendemos tus casos de uso, tus colecciones documentales y tus requisitos de seguridad y cumplimiento.",
  },
  {
    title: "Piloto acotado",
    text: "Un equipo, un conjunto definido de documentos y objetivos medibles acordados antes de escalar.",
  },
  {
    title: "Despliegue",
    text: "Instalamos la plataforma en tu infraestructura o en tu nodo europeo y la conectamos a tu SSO.",
  },
  {
    title: "Soporte continuo",
    text: "Actualizaciones de modelos y seguridad, mantenimiento operativo y acompañamiento a tus equipos.",
  },
];

export const securityPoints: readonly Item[] = [
  {
    title: "Datos en la UE",
    text: "Sin transferencias internacionales de datos, registros ni soporte fuera del Espacio Económico Europeo.",
  },
  {
    title: "Contrato de encargo",
    text: "Acuerdo de tratamiento conforme al artículo 28 del RGPD formalizado con cada cliente.",
  },
  {
    title: "Cifrado con claves propias",
    text: "Cifrado en tránsito y en reposo, con claves dedicadas para cada organización.",
  },
  {
    title: "Acceso controlado",
    text: "SSO, MFA y control de acceso por roles. Nuestro acceso de soporte es temporal y queda registrado.",
  },
  {
    title: "Seudonimización previa",
    text: "Los datos personales se sustituyen por etiquetas antes de que el modelo local procese la consulta.",
  },
  {
    title: "Sin entrenamiento con tus datos",
    text: "Tus documentos y consultas nunca se utilizan para entrenar ni ajustar ningún modelo externo.",
  },
];

/** Áreas técnicas cubiertas en el dossier para DPO y evaluación IT. */
export const dueDiligenceAreas: readonly Item[] = [
  {
    title: "IA privada y soberanía",
    text: "Detalle de modelos open source, ausencia de dependencias externas, alojamiento y límites de aislamiento.",
  },
  {
    title: "RAG documental y permisos",
    text: "Trazabilidad de citas por página, segregación de cuadernos por departamento y control de acceso.",
  },
  {
    title: "Seudonimización y riesgo residual",
    text: "Criterios de sustitución de datos personales, alcance RGPD y manejo de correspondencias en tu perímetro.",
  },
  {
    title: "Seguridad, continuidad y soporte",
    text: "MFA, cifrado, auditoría, copias de seguridad, dimensionamiento y protocolo de soporte registrado.",
  },
];

/** Hechos verificables que sustituyen a la prueba social mientras no haya clientes publicables. */
export const transparency: readonly Item[] = [
  {
    title: "Empresa europea",
    text: "Sociedad española, sujeta al RGPD y a la LOPDGDD. Puedes consultar nuestros datos registrales en el aviso legal.",
  },
  {
    title: "Proveedores en la UE",
    text: "Todos los proveedores que tratan datos están en la UE. La lista completa figura en la política de privacidad.",
  },
  {
    title: "Tecnología abierta",
    text: "Modelos open source ejecutados en tu entorno, sin llamadas a APIs de IA externas.",
  },
  {
    title: "Documentación por adelantado",
    text: "Arquitectura, medidas de seguridad y modelo de contrato de encargo disponibles antes de la primera reunión.",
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
