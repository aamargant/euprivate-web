import { track } from "../lib/analytics.ts";

// /gracias?tipo=dossier muestra el dossier y lanza la descarga automática si viene con &descarga=1.
const params = new URLSearchParams(window.location.search);
const tipo = params.get("tipo") === "dossier" ? "dossier" : "demo";

document.querySelectorAll<HTMLElement>("[data-variant]").forEach((el) => {
  el.hidden = el.dataset["variant"] !== tipo;
});

const downloadLink = document.querySelector<HTMLAnchorElement>("[data-dossier-download]");
if (tipo === "dossier" && downloadLink) {
  downloadLink.addEventListener("click", () => {
    void track("dossier_download", { source: "manual" });
  });

  if (params.get("descarga") === "1") {
    // Limpia el parámetro para evitar descargas repetidas al recargar la página.
    const cleanUrl = `${window.location.pathname}?tipo=dossier`;
    window.history.replaceState(null, "", cleanUrl);

    void track("dossier_download", { source: "auto" });
    const trigger = document.createElement("a");
    trigger.href = downloadLink.href;
    trigger.download = downloadLink.download;
    trigger.style.display = "none";
    document.body.append(trigger);
    trigger.click();
    trigger.remove();
  }
}

document.querySelector<HTMLAnchorElement>("[data-booking]")?.addEventListener("click", (event) => {
  const link = event.currentTarget;
  if (!(link instanceof HTMLAnchorElement)) return;
  event.preventDefault();
  void track("booking_click", { tipo }).then(() => window.location.assign(link.href));
});
