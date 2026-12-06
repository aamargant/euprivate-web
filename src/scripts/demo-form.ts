import { areas, type Area } from "../data/site.ts";
import { track } from "../lib/analytics.ts";

export type LeadType = "demo" | "dossier";

interface LeadBase {
  tipo: LeadType;
  nombre: string;
  empresa: string;
  email: string;
  privacidad: true;
  /** Consentimiento opcional para comunicaciones comerciales (LSSI art. 21). */
  comunicaciones: boolean;
  enviadoEn: string;
  origen: string;
}

export interface DemoLead extends LeadBase {
  tipo: "demo";
  area: Area;
  mensaje: string;
}

export interface DossierLead extends LeadBase {
  tipo: "dossier";
}

export type Lead = DemoLead | DossierLead;

type Status = "idle" | "sending" | "invalid" | "unconfigured" | "error";

const messages: Record<Exclude<Status, "idle">, string> = {
  sending: "Enviando…",
  invalid: "Revisa los campos marcados.",
  unconfigured: "El formulario no está disponible ahora mismo. Escríbenos a",
  error: "No se ha podido enviar. Inténtalo de nuevo o escríbenos a",
};

/** Dominios de correo personal: solo mostramos una sugerencia, nunca bloqueamos el envío. */
const FREE_EMAIL_DOMAINS = new Set([
  "gmail.com", "googlemail.com", "hotmail.com", "hotmail.es", "outlook.com", "outlook.es", "live.com",
  "yahoo.com", "yahoo.es", "icloud.com", "me.com", "aol.com", "gmx.com", "gmx.es", "proton.me", "protonmail.com",
]);

export const isFreeEmail = (email: string): boolean =>
  FREE_EMAIL_DOMAINS.has(email.split("@").pop()?.trim().toLowerCase() ?? "");

const isArea = (value: string): value is Area => (areas as readonly string[]).includes(value);

const text = (data: FormData, key: string): string => {
  const value = data.get(key);
  return typeof value === "string" ? value.trim() : "";
};

/** Convierte el formulario en una petición válida, o devuelve null si falta algo. */
export function parseLeadRequest(data: FormData, tipo: LeadType): Lead | null {
  const base = {
    nombre: text(data, "nombre"),
    empresa: text(data, "empresa"),
    email: text(data, "email"),
    privacidad: true as const,
    comunicaciones: data.get("comunicaciones") === "on",
    enviadoEn: new Date().toISOString(),
    origen: window.location.href,
  };
  if (data.get("privacidad") !== "on" || !base.nombre || !base.empresa || !base.email) return null;

  if (tipo === "dossier") return { ...base, tipo };

  const area = text(data, "area");
  return isArea(area) ? { ...base, tipo, area, mensaje: text(data, "mensaje") } : null;
}

const leadType = (form: HTMLFormElement): LeadType => (form.dataset["formType"] === "dossier" ? "dossier" : "demo");

export function initLeadForm(form: HTMLFormElement): void {
  const tipo = leadType(form);
  const statusEl = form.querySelector<HTMLElement>("[data-form-status]");
  const hintEl = form.querySelector<HTMLElement>("[data-email-hint]");
  const emailInput = form.querySelector<HTMLInputElement>("input[name=email]");
  const button = form.querySelector<HTMLButtonElement>("button[type=submit]");
  const contactEmail = form.dataset["contactEmail"] ?? "";
  const endpoint = import.meta.env.PUBLIC_FORM_ENDPOINT;

  const setStatus = (status: Status): void => {
    if (button) button.disabled = status === "sending";
    if (!statusEl) return;
    statusEl.dataset["state"] = status;
    statusEl.textContent = status === "idle" ? "" : messages[status];
    // Si no se puede enviar, que siempre quede una vía de contacto.
    if ((status === "unconfigured" || status === "error") && contactEmail) {
      const link = document.createElement("a");
      link.href = `mailto:${contactEmail}`;
      link.textContent = contactEmail;
      statusEl.append(" ", link, ".");
    }
  };

  const goToThanks = async (): Promise<void> => {
    await track("lead_submit", { tipo });
    const suffix = tipo === "dossier" ? "&descarga=1" : "";
    window.location.assign(`/gracias?tipo=${tipo}${suffix}`);
  };

  form.addEventListener("focusin", () => void track("form_start", { tipo }), { once: true });

  emailInput?.addEventListener("change", () => {
    if (hintEl) hintEl.hidden = !isFreeEmail(emailInput.value);
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) {
      setStatus("invalid");
      return;
    }

    const data = new FormData(form);
    // Honeypot: un humano no rellena este campo oculto. Fingimos éxito sin enviar nada.
    if (text(data, "website") !== "") {
      window.location.assign(`/gracias?tipo=${tipo}`);
      return;
    }

    const request = parseLeadRequest(data, tipo);
    if (!request) {
      setStatus("invalid");
      return;
    }
    if (!endpoint) {
      console.warn("PUBLIC_FORM_ENDPOINT no está configurado.");
      setStatus("unconfigured");
      return;
    }

    setStatus("sending");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      form.reset();
      await goToThanks();
    } catch (error) {
      console.error("Error al enviar el formulario:", error);
      setStatus("error");
    }
  });
}
