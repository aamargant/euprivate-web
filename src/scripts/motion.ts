/**
 * Movimiento editorial calibrado y respuesta táctil sin dependencias externas.
 * Respeta `prefers-reduced-motion: reduce`: si está activo, todo permanece visible
 * de inmediato sin animaciones de entrada ni seguimiento de puntero.
 */

export function initMotion(): void {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion) return;

  // 1. Revelado progresivo al entrar en pantalla (scroll choreography)
  const targets = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
  if (targets.length > 0 && "IntersectionObserver" in window) {
    document.documentElement.classList.add("js-motion");

    const pending = new Set<HTMLElement>();

    const reveal = (el: HTMLElement): void => {
      if (!pending.has(el) && el.classList.contains("is-visible")) return;
      el.classList.add("is-visible");
      pending.delete(el);
      // Limpia la clase de entrada tras completarse para que los hovers no hereden retardo.
      window.setTimeout(() => {
        el.classList.add("is-settled");
      }, 620);
    };

    const sweepAboveFold = (): void => {
      const cutoff = (window.innerHeight || 900) + 60;
      for (const el of pending) {
        if (el.getBoundingClientRect().top <= cutoff) {
          reveal(el);
        }
      }
    };

    const initialCutoff = (window.innerHeight || 900) * 0.96;
    for (const el of targets) {
      if (el.getBoundingClientRect().top <= initialCutoff) {
        el.classList.add("is-visible", "is-settled");
      } else {
        pending.add(el);
      }
    }

    if (pending.size > 0) {
      const observer = new IntersectionObserver(
        (entries, obs) => {
          for (const entry of entries) {
            if (!entry.isIntersecting && entry.boundingClientRect.top > window.innerHeight) continue;
            const target = entry.target;
            if (target instanceof HTMLElement) reveal(target);
            obs.unobserve(target);
          }
        },
        { threshold: 0.01, rootMargin: "0px 0px 60px 0px" },
      );

      for (const el of pending) observer.observe(el);

      // Respaldo ligero al saltar por anclas (#seguridad, #demo) para no dejar nada oculto arriba.
      let rafPending = false;
      const onScroll = (): void => {
        if (pending.size === 0) {
          window.removeEventListener("scroll", onScroll);
          return;
        }
        if (rafPending) return;
        rafPending = true;
        window.requestAnimationFrame(() => {
          rafPending = false;
          sweepAboveFold();
        });
      };
      window.addEventListener("scroll", onScroll, { passive: true });
    }
  }

  // 2. Luz focal sutil siguiendo el puntero en tarjetas oscuras ([data-spotlight])
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (!canHover) return;

  const spotlights = document.querySelectorAll<HTMLElement>("[data-spotlight]");
  for (const card of spotlights) {
    card.addEventListener(
      "pointermove",
      (event: PointerEvent) => {
        const rect = card.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        card.style.setProperty("--spot-x", `${x.toFixed(1)}px`);
        card.style.setProperty("--spot-y", `${y.toFixed(1)}px`);
      },
      { passive: true },
    );
  }
}
