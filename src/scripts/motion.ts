/**
 * Movimiento editorial calibrado al desplazarse y microinteracciones suaves,
 * sin dependencias externas. Respeta `prefers-reduced-motion: reduce`.
 */

const EASE_OUT = "cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * Acordeón suave para `<details class="faq-item">` al abrir y al cerrar.
 * Mantiene la semántica nativa de `<details>`/`<summary>` y la accesibilidad por teclado.
 */
function initFaqAccordions(): void {
  const items = document.querySelectorAll<HTMLDetailsElement>("details.faq-item");
  for (const details of items) {
    const summary = details.querySelector<HTMLElement>(":scope > summary");
    const answer = details.querySelector<HTMLElement>(":scope > .faq-answer");
    if (!summary || !answer) continue;

    let frameAnim: Animation | null = null;
    let contentAnim: Animation | null = null;
    let state: "idle" | "opening" | "closing" = "idle";

    const clearInline = (): void => {
      details.style.height = "";
      details.style.overflow = "";
      frameAnim = null;
      contentAnim = null;
      state = "idle";
    };

    const open = (): void => {
      const startHeight = details.offsetHeight;
      if (frameAnim) frameAnim.cancel();
      if (contentAnim) contentAnim.cancel();
      delete details.dataset["closing"];

      details.style.height = "";
      details.open = true;

      const borderY = details.offsetHeight - details.clientHeight;
      const endHeight = summary.offsetHeight + answer.offsetHeight + borderY;
      details.style.overflow = "hidden";
      details.style.height = `${endHeight}px`;
      state = "opening";

      frameAnim = details.animate(
        { height: [`${startHeight}px`, `${endHeight}px`] },
        { duration: 300, easing: EASE_OUT },
      );
      contentAnim = answer.animate(
        { opacity: [0, 1], transform: ["translateY(-6px)", "translateY(0)"] },
        { duration: 260, easing: EASE_OUT },
      );

      frameAnim.onfinish = () => {
        clearInline();
      };
    };

    const close = (): void => {
      const startHeight = details.offsetHeight;
      const borderY = details.offsetHeight - details.clientHeight;
      const endHeight = summary.offsetHeight + borderY;
      if (frameAnim) frameAnim.cancel();
      if (contentAnim) contentAnim.cancel();

      details.dataset["closing"] = "true";
      details.style.overflow = "hidden";
      details.style.height = `${endHeight}px`;
      state = "closing";

      frameAnim = details.animate(
        { height: [`${startHeight}px`, `${endHeight}px`] },
        { duration: 240, easing: EASE_OUT },
      );
      contentAnim = answer.animate(
        { opacity: [1, 0], transform: ["translateY(0)", "translateY(-4px)"] },
        { duration: 180, easing: "ease-out", fill: "forwards" },
      );

      frameAnim.onfinish = () => {
        details.open = false;
        delete details.dataset["closing"];
        contentAnim?.cancel();
        clearInline();
      };
    };

    summary.addEventListener("click", (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest("a")) return;
      event.preventDefault();
      if (state === "closing" || !details.open) {
        open();
      } else {
        close();
      }
    });
  }
}

export function initMotion(): void {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion) return;

  initFaqAccordions();

  const targets = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
  if (targets.length === 0 || !("IntersectionObserver" in window)) return;

  document.documentElement.classList.add("js-motion");

  const pending = new Set<HTMLElement>();

  const reveal = (el: HTMLElement): void => {
    if (!pending.has(el) && el.classList.contains("is-visible")) return;
    el.classList.add("is-visible");
    pending.delete(el);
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
