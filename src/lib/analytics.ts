// Analítica sin cookies (Plausible o Umami, alojados en la UE). Si el script no está cargado,
// `track` no hace nada: la web funciona igual sin analítica.

export type EventProps = Record<string, string>;

interface PlausibleOptions {
  props?: EventProps;
  callback?: () => void;
}

declare global {
  interface Window {
    plausible?: (event: string, options?: PlausibleOptions) => void;
    umami?: { track: (event: string, data?: EventProps) => Promise<unknown> | void };
  }
}

/** Máximo que esperamos a que se envíe un evento antes de seguir (p. ej. antes de redirigir). */
const MAX_WAIT_MS = 400;

/** Envía un evento. La promesa se resuelve al enviarse o tras MAX_WAIT_MS, nunca falla. */
export function track(event: string, props?: EventProps): Promise<void> {
  return new Promise((resolve) => {
    const done = (): void => resolve();
    const timer = window.setTimeout(done, MAX_WAIT_MS);
    const finish = (): void => {
      window.clearTimeout(timer);
      done();
    };

    try {
      // Umami primero: Base.astro define siempre la cola de Plausible cuando hay analítica.
      if (window.umami) {
        Promise.resolve(window.umami.track(event, props)).then(finish, finish);
      } else if (window.plausible) {
        window.plausible(event, props ? { props, callback: finish } : { callback: finish });
      } else {
        finish();
      }
    } catch {
      finish();
    }
  });
}
