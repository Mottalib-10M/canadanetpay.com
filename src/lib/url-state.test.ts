import { describe, it, expect, beforeEach, vi } from 'vitest';

// Faux navigateur minimal : la règle testée est « aucune saisie dans l'adresse ».
const store = new Map<string, string>();
const loc = { pathname: '/ei-calculator/', search: '', hash: '' };
const replaceState = vi.fn((_s: unknown, _t: string, url: string) => { loc.hash = url.includes('#') ? url.slice(url.indexOf('#')) : ''; });
const ecoutes: Record<string, () => void> = {};
vi.stubGlobal('sessionStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) });
vi.stubGlobal('document', { addEventListener: (t: string, f: () => void) => { ecoutes[t] = f; } });
vi.stubGlobal('location', loc);
vi.stubGlobal('window', { location: loc, history: { replaceState } });

const { readUrlParams, writeUrlParams } = await import('./url-state');
const config = { gross: 'number', prov: 'string' } as const;

describe('saisies hors de l\'adresse', () => {
  beforeEach(() => { store.clear(); loc.hash = ''; replaceState.mockClear(); });

  it('lit un ancien lien partagé puis nettoie l\'adresse', () => {
    loc.hash = '#gross=82000&prov=QC&intrus=1';
    expect(readUrlParams(config)).toEqual({ gross: 82000, prov: 'QC' });
    expect(replaceState).toHaveBeenCalledWith(null, '', '/ei-calculator/');
    expect(loc.hash).toBe('');
    expect(readUrlParams(config)).toEqual({ gross: 82000, prov: 'QC' }); // rechargement : sessionStorage
  });

  it('laisse une ancre ordinaire en place', () => {
    loc.hash = '#faq';
    expect(readUrlParams(config)).toEqual({});
    expect(replaceState).not.toHaveBeenCalled();
  });

  it('n\'écrit rien avant une action, puis seulement dans sessionStorage', () => {
    writeUrlParams({ gross: 60000, prov: 'ON' });
    expect(store.has('cnp-saisie:/ei-calculator/')).toBe(false);
    ecoutes.input();
    writeUrlParams({ gross: 60000, prov: 'ON' });
    expect(replaceState).not.toHaveBeenCalled();
    expect(readUrlParams(config)).toEqual({ gross: 60000, prov: 'ON' });
  });

  it('ignore une valeur gardée illisible', () => {
    store.set('cnp-saisie:/ei-calculator/', '{"gross":"abc","prov":"BC"}');
    expect(readUrlParams(config)).toEqual({ prov: 'BC' });
  });
});
