/**
 * URL state management, calculator inputs kept in sessionStorage (old #links still read, never written)
 */

export interface UrlConfig {
  [key: string]: 'number' | 'string';
}

// Les saisies ne vont JAMAIS dans l'adresse (elles partiraient dans la mesure d'audience et la provenance) :
// elles sont gardées dans sessionStorage, par page. Un ancien lien partagé « #gross=… » est encore lu,
// puis l'adresse est nettoyée.
const cle = () => `cnp-saisie:${window.location.pathname}`;

export function readUrlParams(config: UrlConfig): Record<string, any> {
  if (typeof window === 'undefined') return {};

  const result: Record<string, any> = {};
  const garder = (key: string, value: unknown) => {
    if (value === null || value === undefined || !(key in config)) return;
    if (config[key] === 'number') {
      const n = parseFloat(String(value));
      if (Number.isFinite(n)) result[key] = n;
    } else result[key] = String(value);
  };

  const params = new URLSearchParams(window.location.hash.slice(1));
  for (const key of Object.keys(config)) garder(key, params.get(key));

  try {
    if (Object.keys(result).length) {
      sessionStorage.setItem(cle(), JSON.stringify(result));
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    } else {
      const garde = JSON.parse(sessionStorage.getItem(cle()) || '{}');
      for (const [key, value] of Object.entries(garde)) garder(key, value);
    }
  } catch { /* stockage bloqué ou illisible : valeurs par défaut */ }

  return result;
}

// The address bar stays exactly the page URL (sitemap, canonical, trailing slash) until the
// visitor does something: calculators call writeUrlParams from effects that also run on mount,
// and nothing is stored before the visitor acts.
// RECETTE-SITE.md §18.1, check-url-propre.mjs.
let interacted = false;
if (typeof window !== 'undefined') {
  const mark = () => { interacted = true; };
  for (const t of ['input', 'change', 'click', 'keydown']) document.addEventListener(t, mark, { once: true, capture: true });
}

/** Mesure : UN événement par session, quand un calculateur recalcule après une action du visiteur (jamais au
 *  chargement ni aux valeurs par défaut). Il ne porte que le chemin de la page : aucune saisie, aucun résultat. */
function succes(): void {
  try {
    if (sessionStorage.getItem('cnp-calc')) return;
    sessionStorage.setItem('cnp-calc', '1');
    (window as unknown as { gtag?: (...a: unknown[]) => void }).gtag?.('event', 'calculator_result', { calculator: location.pathname });
  } catch { /* stockage bloqué : pas de mesure plutôt qu'un doublon */ }
}

export function writeUrlParams(values: Record<string, any>): void {
  if (typeof window === 'undefined' || !interacted) return;
  succes();

  try { sessionStorage.setItem(cle(), JSON.stringify(values)); } catch { /* stockage bloqué */ }
}
