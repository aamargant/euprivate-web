import { track } from "../lib/analytics.ts";

// /gracias?tipo=dossier muestra el texto del dossier; cualquier otro valor, el de la demo.
const tipo = new URLSearchParams(window.location.search).get("tipo") === "dossier" ? "dossier" : "demo";

document.querySelectorAll<HTMLElement>("[data-variant]").forEach((el) => {
  el.hidden = el.dataset["variant"] !== tipo;
});

document.querySelector<HTMLAnchorElement>("[data-booking]")?.addEventListener("click", (event) => {
  const link = event.currentTarget;
  if (!(link instanceof HTMLAnchorElement)) return;
  event.preventDefault();
  void track("booking_click", { tipo }).then(() => window.location.assign(link.href));
});
