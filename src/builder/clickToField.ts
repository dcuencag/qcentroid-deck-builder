/* De un clic en el deck al campo del formulario que lo controla.

   Los componentes no se marcan: ya llevan clases estables del tema. Aquí hay
   dos tablas —texto suelto e ítems de lista— que traducen esas clases a claves
   de campo. La clave se valida siempre contra el esquema de la slide, así una
   misma clase (`.headline`, `.title`…) sirve para bloques distintos y nunca se
   apunta a un campo que ese bloque no tiene.

   ORDEN IMPORTA: se recorre de arriba abajo con `closest()`, así que lo más
   específico va primero. `.vmeta` vive dentro de `.vtitle`, y `.bignum-caption`
   y `.dtable-caption` comparten elemento con `.subhead` y `.foot`. */

import type { SlideSchema } from './schemas';

type Rule = {
  /** selector con el que se busca hacia arriba desde lo pulsado */
  sel: string;
  /** claves candidatas, en orden; se usa la primera que exista en el esquema */
  keys: string[];
  /** Antes/Después: elegir entre la clave left* y la right* según el panel */
  side?: boolean;
  /** corrección de índice cuando hay hermanos que no son ítems (cabeceras) */
  offset?: number;
};

/* Texto y valores sueltos. */
const TEXT: Rule[] = [
  // específicos que comparten elemento o anidan con otros de más abajo
  { sel: '.bignum-caption', keys: ['caption'] },
  { sel: '.dtable-caption', keys: ['caption'] },
  { sel: '.vmeta', keys: ['sub'] },
  { sel: '.vtitle', keys: ['title'] },
  // Cita
  { sel: '.quote-text', keys: ['text'] },
  { sel: '.quote-name', keys: ['name'] },
  { sel: '.quote-role', keys: ['role'] },
  { sel: '.quote-ava', keys: ['img'] },
  // Antes/Después: etiqueta y título de cada panel
  { sel: '.con-panel .chip', keys: ['leftLabel', 'rightLabel'], side: true },
  { sel: '.con-panel h3', keys: ['leftTitle', 'rightTitle'], side: true },
  // varios
  { sel: '.chat-head', keys: ['name'] },
  { sel: '.cw-title', keys: ['title'] },
  { sel: '.cw-body', keys: ['code'] },
  { sel: '.bf-url', keys: ['url'] },
  { sel: '.sec-ghost', keys: ['n'] },
  { sel: '.dbar-k', keys: ['days'] },
  { sel: '.dbars', keys: ['bars'] },
  { sel: '.ch-line, .ch-wrap', keys: ['points'] },
  { sel: '.globe-wrap', keys: ['markers'] },
  { sel: '.figure', keys: ['value'] },
  { sel: '.qc-image', keys: ['src'] },
  { sel: '.cover-img, .cover-scrim', keys: ['image'] },
  // el visual anidado de Split / Ventana de navegador (campo de tipo slot)
  { sel: '.split-media, .bf-body', keys: ['media'] },
  { sel: '.tabs-panel', keys: ['tabs'] },
  // genéricos del tema, al final
  { sel: '.display', keys: ['title'] },
  { sel: '.headline', keys: ['title'] },
  { sel: '.kicker', keys: ['kicker'] },
  { sel: '.subhead', keys: ['subtitle', 'body'] },
  { sel: '.lead', keys: ['body', 'text', 'subtitle'] },
  { sel: '.foot', keys: ['foot'] },
  /* Último recurso: el fondo de la slide. Solo llega aquí un clic que no ha
     dado en nada, y solo resuelve en bloques con imagen de fondo (portada,
     separador, cita) — así se puede añadir una imagen que aún no existe, que
     es justo el caso en que no hay nada que pinchar. */
  { sel: '.slide', keys: ['image'] },
];

/* Ítems de lista. Resuelven además su índice → ancla `clave.N`. */
const ITEMS: Rule[] = [
  { sel: '.dtable thead th', keys: ['columns'] },
  { sel: '.dtable tbody tr', keys: ['rows'] },
  { sel: '.cmp-head .cmp-cell', keys: ['cols'] },
  // la fila de cabecera también lleva .cmp-row: se descuenta con offset
  { sel: '.cmp-row', keys: ['rows'], offset: -1 },
  { sel: '.con-point', keys: ['leftPoints', 'rightPoints'], side: true },
  { sel: '.step', keys: ['items'] },
  { sel: '.stat-cell', keys: ['stats'] },
  { sel: '.bento-cell', keys: ['tiles'] },
  { sel: '.agenda-row', keys: ['items'] },
  { sel: '.acc-item', keys: ['items'] },
  { sel: '.tier', keys: ['tiers'] },
  { sel: '.person', keys: ['people'] },
  { sel: '.tl-item', keys: ['items'] },
  { sel: '.msg', keys: ['messages'] },
  { sel: '.ch-col', keys: ['data'] },
  { sel: '.ch-donut', keys: ['items'] },
  { sel: '.marquee-item', keys: ['items'] },
  { sel: '.globe-stat', keys: ['stats'] },
  { sel: '.globe-label', keys: ['markers'] },
  { sel: '.dkpi', keys: ['kpis'] },
  { sel: '.tab', keys: ['tabs'] },
];

/** Chrome del motor y controles: un clic ahí no es edición. */
const CHROME = '.noir-dock, .noir-rail, .noir-grid, .noir-bar, input, a';

export type FieldHit = {
  /** ancla del panel: 'title', 'heading.kicker', 'items.2'… */
  anchor: string;
  /** ancla del grupo, por si la del ítem concreto no existe */
  fallback?: string;
};

/** Antes/Después tiene dos columnas simétricas: decide izquierda o derecha. */
function pickSide(el: Element, keys: string[]): string[] {
  const panel = el.closest('.con-panel');
  if (!panel) return keys;
  const panels = Array.from(panel.parentElement?.children ?? []);
  const prefix = panels.indexOf(panel) === 0 ? 'left' : 'right';
  const sided = keys.filter((k) => k.startsWith(prefix));
  return sided.length ? sided : keys;
}

const keyIn = (schema: SlideSchema, keys: string[]) =>
  keys.find((k) => schema.fields.some((f) => f.key === k));

export function fieldFromClick(
  target: Element,
  schema: SlideSchema,
  props: Record<string, unknown>
): FieldHit | null {
  if (target.closest(CHROME)) return null;
  // los botones del chrome ya están fuera; los de dentro de una slide
  // (acordeón, pestañas) sí son contenido editable

  // 1. ¿ítem de una lista? Es lo más específico, se mira antes que el texto.
  for (const rule of ITEMS) {
    const el = target.closest(rule.sel);
    if (!el?.parentElement) continue;
    const key = keyIn(schema, rule.side ? pickSide(el, rule.keys) : rule.keys);
    if (!key) continue;
    // algunos "ítems" salen de un textarea (la tira de logos, una línea por
    // logo): ahí no hay ancla por índice, se apunta al campo entero
    if (schema.fields.find((f) => f.key === key)?.type !== 'list')
      return { anchor: key };
    // se cuentan solo los hermanos del mismo tipo: la última parte del
    // selector describe al propio elemento ('tr', '.cmp-cell', '.step'…)
    const own = rule.sel.split(' ').pop()!;
    const sibs = Array.from(el.parentElement.children).filter((c) => c.matches(own));
    let i = sibs.indexOf(el) + (rule.offset ?? 0);
    if (i < 0) continue;
    // la tira de logos repite los ítems para el bucle: se vuelve al original
    const len = Array.isArray(props[key]) ? (props[key] as unknown[]).length : 0;
    if (len > 0 && i >= len) i %= len;
    return { anchor: `${key}.${i}`, fallback: key };
  }

  // 2. texto y valores sueltos
  for (const rule of TEXT) {
    if (!target.closest(rule.sel)) continue;
    // en los bloques "desnudos" el kicker y el titular de arriba son la
    // cabecera, que se edita aparte de las props
    if (schema.heading && (rule.sel === '.kicker' || rule.sel === '.headline'))
      return { anchor: rule.sel === '.kicker' ? 'heading.kicker' : 'heading.title' };
    const key = keyIn(schema, rule.side ? pickSide(target, rule.keys) : rule.keys);
    if (key) return { anchor: key };
  }
  return null;
}
