import { initLeadForm } from "./demo-form.ts";
import { initWorkbench } from "./workbench.ts";
import { initCipherFlow } from "./cipher-flow.ts";
import { initMotion } from "./motion.ts";
import { track } from "../lib/analytics.ts";

document.querySelectorAll<HTMLFormElement>("form[data-lead-form]").forEach(initLeadForm);

const workbench = document.querySelector<HTMLElement>("[data-workbench]");
if (workbench) initWorkbench(workbench);

const cipherCanvas = document.querySelector<HTMLCanvasElement>("[data-cipher-flow]");
if (cipherCanvas) initCipherFlow(cipherCanvas);

initMotion();

// Separación visual de la cabecera fija al hacer scroll sobre el hero.
const heroHeader = document.querySelector<HTMLElement>(".site-header--hero[data-site-header]");
if (heroHeader) {
  const syncHeader = (): void => {
    heroHeader.classList.toggle("is-scrolled", window.scrollY > 4);
  };
  syncHeader();
  window.addEventListener("scroll", syncHeader, { passive: true });
}

// Cierra el menú móvil al seleccionar un enlace interno.
document.querySelectorAll<HTMLDetailsElement>(".mobile-menu").forEach((menu) => {
  menu.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("a")) {
      menu.open = false;
    }
  });
});

// Cualquier enlace con data-cta="ubicación" cuenta como clic en una llamada a la acción.
document.addEventListener("click", (event) => {
  const target = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-cta]") : null;
  const location = target?.dataset["cta"];
  if (location) void track("cta_click", { location });
});
