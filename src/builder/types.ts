/* Modelo de datos del builder. Una slide es un OBJETO, no JSX.
   El renderer (SlideRenderer.tsx) convierte cada objeto en el componente
   correspondiente; el editor genera su formulario desde el esquema
   (schemas.ts). El deck entero se serializa a JSON y viaja dentro del HTML. */

export type SlideOpts = {
  center?: boolean;
  full?: boolean;
  nav?: string;
  notes?: string;
  /** revelar los ítems uno a uno al avanzar (ver deck/AutoBuild.tsx) */
  build?: boolean;
};

export type SlideData = {
  id: string;
  /** nombre del componente: 'Cover' | 'BarChart' | 'Table' | … */
  type: string;
  opts?: SlideOpts;
  /** cabecera centrada, solo para los componentes "desnudos" (bare) */
  heading?: { kicker?: string; title?: string };
  /** las props del componente, en forma serializable (ver campos especiales) */
  props: Record<string, unknown>;
};

export type DeckDoc = {
  title: string;
  theme: 'light' | 'dark';
  slides: SlideData[];
};

/* ── Campos "especiales" — valores serializables que el hydrate convierte a
   JSX en el render. Se guardan así en props para poder editarlos y guardarlos. */

/** Número animado → <CountUp>. Ej: BigNumber.value, StatGrid.stat.value, Bento.tile.fig */
export type CountUpValue = {
  __kind: 'countup';
  to: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
};

/** Texto con un fragmento en color de acento → texto + <span className="accent-text">.
   pre/accent/post se concatenan; accent va resaltado. Ej: title, subtitle, body. */
export type RichText = {
  __kind: 'rich';
  pre: string;
  accent?: string;
  post?: string;
};

/** Imagen como data URI (para que el guardado sea autocontenido). */
export type ImageValue = {
  __kind: 'image';
  dataUri: string;
  /** nombre original, solo informativo en el editor */
  name?: string;
};

/** Un bloque anidado dentro de otro (el visual de un Split, de una pestaña, de
   un BrowserFrame). Guarda el mismo par {type, props} que una slide, sin id ni
   opts: el renderer lo pinta con el componente "desnudo" (bare) que toque. */
export type SlotValue = {
  __kind: 'slot';
  type: string;
  props: Record<string, unknown>;
};

export const isCountUp = (v: unknown): v is CountUpValue =>
  !!v && typeof v === 'object' && (v as { __kind?: string }).__kind === 'countup';
export const isRich = (v: unknown): v is RichText =>
  !!v && typeof v === 'object' && (v as { __kind?: string }).__kind === 'rich';
export const isImage = (v: unknown): v is ImageValue =>
  !!v && typeof v === 'object' && (v as { __kind?: string }).__kind === 'image';
export const isSlot = (v: unknown): v is SlotValue =>
  !!v && typeof v === 'object' && (v as { __kind?: string }).__kind === 'slot';

let counter = 0;
export const newId = () =>
  `s${Date.now().toString(36)}${(counter++).toString(36)}`;
