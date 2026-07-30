/* Carga, autoguardado y GUARDADO AUTOCONTENIDO.

   El HTML del builder (tras build:single) lleva todo inline: editor, motor,
   componentes, CSS. "Guardar" clona ese propio documento, le inyecta el deck
   del usuario como <script id="deck-data">, y descarga la copia. El fichero
   resultante se abre a doble clic y contiene editor + presentación + datos +
   imágenes. Un solo fichero que se re-guarda a sí mismo. */

import type { DeckDoc } from './types';

const LS_KEY = 'qc-deck-builder:doc';
const HIST_KEY = 'qc-deck-builder:hist';
const DATA_SCRIPT_ID = 'deck-data';

declare global {
  interface Window {
    __DECK__?: DeckDoc;
  }
}

export const emptyDeck = (): DeckDoc => ({
  title: 'Mi deck',
  theme: 'light',
  slides: [],
});

/* Migraciones de formato de decks guardados con versiones anteriores.
   - DonutChart: antes { value, label } suelto; ahora { items: [...] }.
   - Split / BrowserFrame / Tabs: antes un enum cerrado (mediaType, kind) con
     campos sueltos; ahora un slot { __kind:'slot', type, props } que admite
     cualquier bloque bare. Sin esto, un deck guardado pierde su visual. */
const slot = (type: string, props: Record<string, unknown> = {}) => ({
  __kind: 'slot' as const,
  type,
  props,
});

/** mediaType + image/barData de antes → slot */
function mediaSlot(p: Record<string, unknown>) {
  if (p.mediaType === 'gráfica de barras')
    return slot('BarChart', { data: p.barData ?? [], showValues: true });
  if (p.mediaType === 'imagen') return slot('Image', { src: p.image });
  return slot('VisualDashboard', {});
}

export function migrate(doc: DeckDoc): DeckDoc {
  for (const s of doc.slides ?? []) {
    const p = s.props as Record<string, unknown>;
    if (!p) continue;
    if (s.type === 'DonutChart' && !Array.isArray(p.items)) {
      s.props = { items: [{ value: p.value ?? 0, label: p.label ?? '' }] };
    }
    if ((s.type === 'Split' || s.type === 'BrowserFrame') && !p.media) {
      p.media = mediaSlot(p);
      delete p.mediaType;
      delete p.image;
      delete p.barData;
    }
    if (s.type === 'Tabs' && Array.isArray(p.tabs)) {
      p.tabs = (p.tabs as Record<string, unknown>[]).map((t) =>
        t.content && typeof t.content === 'object'
          ? t // ya migrada
          : {
              label: t.label,
              content:
                t.kind === 'gráfica de barras'
                  ? slot('BarChart', { data: t.barData ?? [], showValues: true })
                  : slot('Text', { text: t.content ?? '' }),
            }
      );
    }
  }
  return doc;
}

/** Prioridad: datos inyectados en el fichero > localStorage > vacío. */
export function loadDeck(): DeckDoc {
  if (typeof window !== 'undefined' && window.__DECK__?.slides) {
    return migrate(window.__DECK__);
  }
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return migrate(JSON.parse(raw) as DeckDoc);
  } catch {
    /* ignore */
  }
  return emptyDeck();
}

/* Abierto por doble clic, `location.origin` es "file://" para TODOS los
   ficheros locales: comparten un mismo localStorage. Sin esta guarda, abrir un
   deck ya guardado sobrescribiría el borrador del builder con su contenido y se
   perdería trabajo sin avisar. Un fichero guardado se lleva sus datos dentro
   (window.__DECK__), así que no necesita autoguardado: su copia se hace con
   ⬇ Guardar. */
const isSavedFile = () => typeof window !== 'undefined' && !!window.__DECK__;

export function saveLocal(doc: DeckDoc): void {
  if (isSavedFile()) return;
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(doc));
  } catch {
    /* cuota llena: el guardado a fichero sigue funcionando */
  }
}

/* ── Historial de deshacer, para que sobreviva a cerrar la pestaña ──
   Un deck con imágenes pesa MB; localStorage da ~5 MB en total. Por eso se
   guardan los estados más recientes que quepan en un presupuesto, no los 50.
   ponytail: presupuesto 2 MB; si hiciera falta undo ilimitado, IndexedDB. */
const HIST_BUDGET = 2 * 1024 * 1024;

export function saveHistory(past: DeckDoc[]): void {
  if (isSavedFile()) return; // ver saveLocal: origen file:// compartido
  try {
    // recorta desde el más antiguo hasta caber; si ni el último cabe, no guarda
    let keep = past.slice();
    let json = JSON.stringify(keep);
    while (keep.length > 0 && json.length > HIST_BUDGET) {
      keep = keep.slice(1);
      json = JSON.stringify(keep);
    }
    localStorage.setItem(HIST_KEY, json);
  } catch {
    /* cuota llena: se pierde el historial, no el deck */
    try {
      localStorage.removeItem(HIST_KEY);
    } catch {
      /* ignore */
    }
  }
}

export function loadHistory(): DeckDoc[] {
  try {
    const raw = localStorage.getItem(HIST_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return Array.isArray(parsed) ? (parsed as DeckDoc[]).map(migrate) : [];
  } catch {
    return [];
  }
}

/** Genera y descarga la copia autocontenida. */
export function downloadDeck(doc: DeckDoc): { ok: boolean; bytes: number } {
  // 1. clonar el documento actual (bundle inline)
  const html = document.documentElement.cloneNode(true) as HTMLElement;

  // 2. vaciar #root: createRoot re-monta limpio desde __DECK__ (no hidrata)
  const root = html.querySelector('#root');
  if (root) root.innerHTML = '';

  // 3. quitar cualquier estado transitorio del editor que hubiera en el DOM
  html.querySelectorAll('[data-editor-transient]').forEach((n) => n.remove());

  // 4. inyectar/reemplazar el script de datos
  const head = html.querySelector('head') ?? html;
  head.querySelector(`#${DATA_SCRIPT_ID}`)?.remove();
  const script = document.createElement('script');
  script.id = DATA_SCRIPT_ID;
  // JSON seguro dentro de <script>: escapar "</"
  const json = JSON.stringify(doc).replace(/<\//g, '<\\/');
  script.textContent = `window.__DECK__ = ${json};`;
  head.appendChild(script);

  const out = '<!doctype html>\n' + html.outerHTML;
  const blob = new Blob([out], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const safe = (doc.title || 'deck').replace(/[^\w.-]+/g, '-').slice(0, 60);
  a.download = `${safe}.html`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { ok: true, bytes: blob.size };
}
