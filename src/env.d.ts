/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** URL (p. ej. webhook n8n) que recibe los formularios de demo y dossier vía POST JSON. */
  readonly PUBLIC_FORM_ENDPOINT?: string;
  /** Script de analítica sin cookies en la UE (Plausible o Umami). */
  readonly PUBLIC_ANALYTICS_SRC?: string;
  /** Dominio (Plausible) o website ID (Umami). */
  readonly PUBLIC_ANALYTICS_SITE?: string;
  /** Enlace a reserva de llamadas (Cal.com autoalojado en la UE). */
  readonly PUBLIC_BOOKING_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
