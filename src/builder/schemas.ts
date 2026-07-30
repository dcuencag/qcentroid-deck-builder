/* Esquemas declarativos: describen los campos editables de cada componente.
   El editor (PropsPanel) genera el formulario recorriendo `fields`; el
   renderer (SlideRenderer) sabe por `family` si envolver en <Slide> o no,
   y por adaptadores propios convierte la forma-editor a la forma-componente.

   Añadir un componente = añadir una entrada aquí + su fila en OWNERS/BARES
   (y su adaptador si la forma difiere) en SlideRenderer.tsx. */

import type { SlideData } from './types';
import { newId } from './types';

export type FieldType =
  | 'text'
  | 'textarea'
  | 'richtext'
  | 'number'
  | 'bool'
  | 'enum'
  | 'image'
  | 'countup'
  | 'list'
  | 'slot';

export type FieldSpec = {
  key: string;
  label: string;
  type: FieldType;
  options?: string[];
  placeholder?: string;
  item?: FieldSpec[];
  addLabel?: string;
  itemDefaults?: Record<string, unknown>;
  /** solo type:'slot' — tipos anidables; por defecto, todos los bare */
  allow?: string[];
};

export type SlideSchema = {
  type: string;
  label: string;
  family: 'owner' | 'bare';
  heading?: boolean;
  fields: FieldSpec[];
  make: () => SlideData;
};

const rich = (pre: string, accent = '', post = '') => ({
  __kind: 'rich' as const,
  pre,
  accent,
  post,
});
const cu = (to: number, extra: Record<string, unknown> = {}) => ({
  __kind: 'countup' as const,
  to,
  ...extra,
});
const base = (type: string, nav: string): Pick<SlideData, 'id' | 'type' | 'opts'> => ({
  id: newId(),
  type,
  opts: { nav, notes: '' },
});
/** valor de un campo 'slot': un bloque bare anidado, con sus props de ejemplo.
   Se resuelve al llamarse (SCHEMAS se define al final del fichero). */
const slotOf = (type: string) => ({
  __kind: 'slot' as const,
  type,
  props: SCHEMAS[type].make().props,
});

/* ══════════ OWNERS ══════════ */

const Cover: SlideSchema = {
  type: 'Cover',
  label: 'Portada',
  family: 'owner',
  fields: [
    { key: 'kicker', label: 'Kicker', type: 'text' },
    { key: 'title', label: 'Título', type: 'richtext' },
    { key: 'subtitle', label: 'Subtítulo (1 línea)', type: 'text' },
    { key: 'image', label: 'Imagen de fondo', type: 'image' },
    { key: 'foot', label: 'Pie', type: 'text' },
  ],
  make: () => ({
    ...base('Cover', 'Portada'),
    props: {
      kicker: 'QCentroid',
      title: rich('Título del deck ', 'aquí', '.'),
      subtitle: 'Una línea, no más.',
      foot: 'Evento · Ponente · Fecha',
    },
  }),
};

const Section: SlideSchema = {
  type: 'Section',
  label: 'Separador de sección',
  family: 'owner',
  fields: [
    { key: 'n', label: 'Número', type: 'text' },
    { key: 'kicker', label: 'Kicker', type: 'text' },
    { key: 'title', label: 'Título', type: 'richtext' },
    { key: 'image', label: 'Imagen de fondo', type: 'image' },
  ],
  make: () => ({
    ...base('Section', 'Sección'),
    props: { n: '01', kicker: 'Capítulo', title: rich('El problema.') },
  }),
};

const Agenda: SlideSchema = {
  type: 'Agenda',
  label: 'Agenda',
  family: 'owner',
  fields: [
    { key: 'kicker', label: 'Kicker', type: 'text' },
    { key: 'title', label: 'Título', type: 'text' },
    {
      key: 'items',
      label: 'Puntos',
      type: 'list',
      addLabel: 'Añadir punto',
      itemDefaults: { title: 'Nuevo punto', hint: '' },
      item: [
        { key: 'title', label: 'Punto', type: 'text' },
        { key: 'hint', label: 'Pista (derecha)', type: 'text' },
      ],
    },
  ],
  make: () => ({
    ...base('Agenda', 'Agenda'),
    props: {
      kicker: 'Agenda',
      title: 'Lo que veremos.',
      items: [
        { title: 'El problema', hint: 'por qué ahora' },
        { title: 'La solución', hint: 'el mecanismo' },
        { title: 'La prueba', hint: 'evidencia' },
        { title: 'El siguiente paso', hint: 'la petición' },
      ],
    },
  }),
};

const StatGrid: SlideSchema = {
  type: 'StatGrid',
  label: 'Tarjetas de cifras',
  family: 'owner',
  fields: [
    { key: 'kicker', label: 'Kicker', type: 'text' },
    { key: 'title', label: 'Título', type: 'text' },
    {
      key: 'stats',
      label: 'Cifras',
      type: 'list',
      addLabel: 'Añadir cifra',
      itemDefaults: { value: cu(0), label: 'Métrica', caption: '' },
      item: [
        { key: 'value', label: 'Valor', type: 'countup' },
        { key: 'label', label: 'Etiqueta', type: 'text' },
        { key: 'caption', label: 'Nota', type: 'text' },
      ],
    },
  ],
  make: () => ({
    ...base('StatGrid', 'Cifras'),
    props: {
      kicker: 'En números',
      title: 'Lo que hemos medido.',
      stats: [
        { value: cu(40, { suffix: '×' }), label: 'Métrica', caption: 'vs baseline' },
        { value: cu(12, { suffix: ' sem' }), label: 'Métrica', caption: 'comparativa' },
        { value: cu(99.9, { decimals: 1, suffix: '%' }), label: 'Métrica', caption: 'ventana' },
      ],
    },
  }),
};

const BigNumber: SlideSchema = {
  type: 'BigNumber',
  label: 'Cifra grande',
  family: 'owner',
  fields: [
    { key: 'kicker', label: 'Kicker', type: 'text' },
    { key: 'value', label: 'La cifra', type: 'countup' },
    { key: 'caption', label: 'Pie de la cifra', type: 'richtext' },
    { key: 'foot', label: 'Fuente', type: 'text' },
  ],
  make: () => ({
    ...base('BigNumber', 'Cifra grande'),
    props: {
      kicker: 'La magnitud',
      value: cu(87, { suffix: '%' }),
      caption: rich('de algo ', 'importante', '.'),
      foot: 'Fuente, año.',
    },
  }),
};

const Steps: SlideSchema = {
  type: 'Steps',
  label: 'Pasos',
  family: 'owner',
  fields: [
    { key: 'kicker', label: 'Kicker', type: 'text' },
    { key: 'title', label: 'Título', type: 'text' },
    {
      key: 'items',
      label: 'Pasos',
      type: 'list',
      addLabel: 'Añadir paso',
      itemDefaults: { title: 'Paso', body: '' },
      item: [
        { key: 'title', label: 'Título', type: 'text' },
        { key: 'body', label: 'Descripción', type: 'text' },
      ],
    },
  ],
  make: () => ({
    ...base('Steps', 'Pasos'),
    props: {
      kicker: 'Cómo funciona',
      title: 'Tres pasos.',
      items: [
        { title: 'Documentar', body: 'Una frase.' },
        { title: 'Medir', body: 'Una frase.' },
        { title: 'Seguir', body: 'Una frase.' },
      ],
    },
  }),
};

const Contrast: SlideSchema = {
  type: 'Contrast',
  label: 'Antes / Después',
  family: 'owner',
  fields: [
    { key: 'kicker', label: 'Kicker', type: 'text' },
    { key: 'title', label: 'Título', type: 'text' },
    { key: 'leftLabel', label: 'Izquierda · etiqueta', type: 'text' },
    { key: 'leftTitle', label: 'Izquierda · título', type: 'text' },
    {
      key: 'leftPoints',
      label: 'Izquierda · puntos',
      type: 'list',
      addLabel: 'Añadir punto',
      itemDefaults: { text: '' },
      item: [{ key: 'text', label: 'Punto', type: 'text' }],
    },
    { key: 'rightLabel', label: 'Derecha · etiqueta', type: 'text' },
    { key: 'rightTitle', label: 'Derecha · título', type: 'text' },
    {
      key: 'rightPoints',
      label: 'Derecha · puntos',
      type: 'list',
      addLabel: 'Añadir punto',
      itemDefaults: { text: '' },
      item: [{ key: 'text', label: 'Punto', type: 'text' }],
    },
  ],
  make: () => ({
    ...base('Contrast', 'Antes/Después'),
    props: {
      kicker: 'El cambio',
      title: 'Qué cambia.',
      leftLabel: 'Hoy',
      leftTitle: 'El estado actual',
      leftPoints: [{ text: 'Punto en contra' }, { text: 'Punto en contra' }],
      rightLabel: 'Después',
      rightTitle: 'El estado deseado',
      rightPoints: [{ text: 'Punto a favor' }, { text: 'Punto a favor' }],
    },
  }),
};

const Bento: SlideSchema = {
  type: 'Bento',
  label: 'Bento (rejilla)',
  family: 'owner',
  fields: [
    { key: 'kicker', label: 'Kicker', type: 'text' },
    { key: 'title', label: 'Título', type: 'text' },
    {
      key: 'tiles',
      label: 'Tiles (c = ancho sobre 12)',
      type: 'list',
      addLabel: 'Añadir tile',
      itemDefaults: { k: '', title: 'Tile', body: '', c: 4, variant: '' },
      item: [
        { key: 'k', label: 'Nº pequeño', type: 'text' },
        { key: 'title', label: 'Título', type: 'text' },
        { key: 'body', label: 'Texto', type: 'text' },
        { key: 'c', label: 'Ancho (1–12)', type: 'number' },
        { key: 'variant', label: 'Variante', type: 'enum', options: ['', 'accent', 'glow'] },
        { key: 'img', label: 'Foto', type: 'image' },
      ],
    },
  ],
  make: () => ({
    ...base('Bento', 'Bento'),
    props: {
      kicker: 'Capacidades',
      title: 'Lo que aportamos.',
      tiles: [
        { k: '01', title: 'Tile ancha', body: 'La que importa.', c: 8, variant: 'accent' },
        { k: '02', title: 'Tile', body: 'Texto corto.', c: 4 },
        { k: '03', title: 'Tile', body: 'Texto corto.', c: 6 },
        { k: '04', title: 'Tile', body: 'Texto corto.', c: 6 },
      ],
    },
  }),
};

const Quote: SlideSchema = {
  type: 'Quote',
  label: 'Cita',
  family: 'owner',
  fields: [
    { key: 'text', label: 'Cita (sin comillas)', type: 'textarea' },
    { key: 'name', label: 'Nombre', type: 'text' },
    { key: 'role', label: 'Cargo', type: 'text' },
    { key: 'img', label: 'Avatar', type: 'image' },
    { key: 'image', label: 'Foto de fondo', type: 'image' },
  ],
  make: () => ({
    ...base('Quote', 'Cita'),
    props: {
      text: 'Una cita real de una persona real.',
      name: 'Nombre Apellido',
      role: 'Cargo, Empresa',
    },
  }),
};

const Pricing: SlideSchema = {
  type: 'Pricing',
  label: 'Precios',
  family: 'owner',
  fields: [
    { key: 'kicker', label: 'Kicker', type: 'text' },
    { key: 'title', label: 'Título', type: 'text' },
    {
      key: 'tiers',
      label: 'Planes',
      type: 'list',
      addLabel: 'Añadir plan',
      itemDefaults: { name: 'Plan', price: '0', period: '/mes', blurb: '', features: '', highlight: false, badge: '' },
      item: [
        { key: 'name', label: 'Nombre', type: 'text' },
        { key: 'price', label: 'Precio', type: 'text' },
        { key: 'period', label: 'Periodo', type: 'text' },
        { key: 'blurb', label: 'Descripción', type: 'text' },
        { key: 'features', label: 'Ventajas (una por línea)', type: 'textarea' },
        { key: 'highlight', label: 'Destacar este plan', type: 'bool' },
        { key: 'badge', label: 'Etiqueta', type: 'text' },
      ],
    },
  ],
  make: () => ({
    ...base('Pricing', 'Precios'),
    props: {
      kicker: 'Precios',
      title: 'Planes.',
      tiers: [
        { name: 'Base', price: '0', period: '/mes', blurb: 'Para empezar.', features: 'Una cosa\nOtra cosa', highlight: false, badge: '' },
        { name: 'Pro', price: '49', period: '/mes', blurb: 'La recomendada.', features: 'Todo lo anterior\nY esto\nY esto otro', highlight: true, badge: 'Popular' },
        { name: 'Enterprise', price: 'A medida', period: '', blurb: 'Grandes cuentas.', features: 'Todo lo de Pro\nSoporte dedicado', highlight: false, badge: '' },
      ],
    },
  }),
};

const Team: SlideSchema = {
  type: 'Team',
  label: 'Equipo',
  family: 'owner',
  fields: [
    { key: 'kicker', label: 'Kicker', type: 'text' },
    { key: 'title', label: 'Título', type: 'text' },
    {
      key: 'people',
      label: 'Personas',
      type: 'list',
      addLabel: 'Añadir persona',
      itemDefaults: { name: 'Nombre', role: '' },
      item: [
        { key: 'name', label: 'Nombre', type: 'text' },
        { key: 'role', label: 'Cargo', type: 'text' },
        { key: 'img', label: 'Foto', type: 'image' },
      ],
    },
  ],
  make: () => ({
    ...base('Team', 'Equipo'),
    props: {
      kicker: 'Equipo',
      title: 'Quiénes somos.',
      people: [
        { name: 'Nombre Uno', role: 'Cargo' },
        { name: 'Nombre Dos', role: 'Cargo' },
        { name: 'Nombre Tres', role: 'Cargo' },
        { name: 'Nombre Cuatro', role: 'Cargo' },
      ],
    },
  }),
};

const Chat: SlideSchema = {
  type: 'Chat',
  label: 'Chat',
  family: 'owner',
  fields: [
    { key: 'kicker', label: 'Kicker', type: 'text' },
    { key: 'title', label: 'Título', type: 'text' },
    { key: 'name', label: 'Nombre del asistente', type: 'text' },
    {
      key: 'messages',
      label: 'Mensajes (se revelan al avanzar)',
      type: 'list',
      addLabel: 'Añadir mensaje',
      itemDefaults: { from: 'ai', text: '' },
      item: [
        { key: 'from', label: 'De', type: 'enum', options: ['ai', 'user'] },
        { key: 'text', label: 'Texto', type: 'textarea' },
      ],
    },
  ],
  make: () => ({
    ...base('Chat', 'Chat'),
    props: {
      kicker: 'Asistente',
      title: 'Los mensajes se revelan al avanzar.',
      name: 'Assistant',
      messages: [
        { from: 'ai', text: 'Los mensajes del asistente van sobre surface.' },
        { from: 'user', text: 'Y los del usuario sobre el acento.' },
        { from: 'ai', text: 'Cada mensaje se revela al pulsar →.' },
      ],
    },
  }),
};

const Split: SlideSchema = {
  type: 'Split',
  label: 'Texto + visual',
  family: 'owner',
  fields: [
    { key: 'kicker', label: 'Kicker', type: 'text' },
    { key: 'title', label: 'Título', type: 'richtext' },
    { key: 'body', label: 'Texto', type: 'textarea' },
    { key: 'flip', label: 'Visual a la izquierda', type: 'bool' },
    { key: 'media', label: 'Visual', type: 'slot' },
  ],
  make: () => ({
    ...base('Split', 'Texto + visual'),
    props: {
      kicker: 'Producto',
      title: rich('Texto a un lado, ', 'visual', ' al otro.'),
      body: 'Dos frases máximo. El visual hace el argumento.',
      media: slotOf('VisualDashboard'),
    },
  }),
};

/* ══════════ BARES (van dentro de <Slide>, con cabecera) ══════════ */

const BarChart: SlideSchema = {
  type: 'BarChart',
  label: 'Gráfica de barras',
  family: 'bare',
  heading: true,
  fields: [
    { key: 'showValues', label: 'Mostrar valores encima', type: 'bool' },
    {
      key: 'data',
      label: 'Datos',
      type: 'list',
      addLabel: 'Añadir barra',
      itemDefaults: { label: 'Nuevo', value: 50 },
      item: [
        { key: 'label', label: 'Etiqueta', type: 'text' },
        { key: 'value', label: 'Valor', type: 'number' },
      ],
    },
  ],
  make: () => ({
    ...base('BarChart', 'Gráfica de barras'),
    heading: { kicker: 'Resultados', title: 'El título va aquí.' },
    props: {
      showValues: true,
      data: [
        { label: 'Ene', value: 32 },
        { label: 'Feb', value: 48 },
        { label: 'Mar', value: 61 },
        { label: 'Abr', value: 84 },
      ],
    },
  }),
};

const LineChart: SlideSchema = {
  type: 'LineChart',
  label: 'Gráfica de línea',
  family: 'bare',
  heading: true,
  fields: [{ key: 'points', label: 'Valores (separados por coma)', type: 'text' }],
  make: () => ({
    ...base('LineChart', 'Gráfica de línea'),
    heading: { kicker: 'Tendencia', title: 'El título va aquí.' },
    props: { points: '12, 19, 15, 28, 24, 39, 44, 41, 58, 62' },
  }),
};

const DonutChart: SlideSchema = {
  type: 'DonutChart',
  label: 'Gráfica de anillo',
  family: 'bare',
  heading: true,
  fields: [
    {
      key: 'items',
      label: 'Anillos',
      type: 'list',
      addLabel: 'Añadir anillo',
      itemDefaults: { value: 50, label: 'Métrica' },
      item: [
        { key: 'value', label: 'Porcentaje (0–100)', type: 'number' },
        { key: 'label', label: 'Etiqueta', type: 'text' },
      ],
    },
  ],
  make: () => ({
    ...base('DonutChart', 'Gráfica de anillo'),
    heading: { kicker: 'Indicador', title: 'El título va aquí.' },
    props: { items: [{ value: 94, label: 'Métrica' }] },
  }),
};

const Table: SlideSchema = {
  type: 'Table',
  label: 'Tabla',
  family: 'bare',
  heading: true,
  fields: [
    {
      key: 'columns',
      label: 'Columnas',
      type: 'list',
      addLabel: 'Añadir columna',
      itemDefaults: { label: 'Columna' },
      item: [{ key: 'label', label: 'Cabecera', type: 'text' }],
    },
    {
      key: 'rows',
      label: 'Filas (celdas separadas por │)',
      type: 'list',
      addLabel: 'Añadir fila',
      itemDefaults: { cells: '' },
      item: [{ key: 'cells', label: 'Celdas', type: 'text', placeholder: 'A │ 10 │ 20' }],
    },
    { key: 'highlightCol', label: 'Resaltar columna nº', type: 'number' },
    { key: 'highlightRow', label: 'Resaltar fila nº', type: 'number' },
    { key: 'caption', label: 'Nota al pie', type: 'text' },
  ],
  make: () => ({
    ...base('Table', 'Tabla'),
    heading: { kicker: 'Detalle', title: 'Los números detrás.' },
    props: {
      columns: [{ label: 'Escenario' }, { label: 'Baseline' }, { label: 'Nuestro' }],
      rows: [{ cells: 'Caso A │ 2.4 │ 10.0' }, { cells: 'Caso B │ 0.29 │ 1.00' }],
      highlightCol: 2,
      caption: 'Fuente de los datos.',
    },
  }),
};

const Comparison: SlideSchema = {
  type: 'Comparison',
  label: 'Comparativa',
  family: 'bare',
  heading: true,
  fields: [
    {
      key: 'cols',
      label: 'Columnas',
      type: 'list',
      addLabel: 'Añadir columna',
      itemDefaults: { label: '' },
      item: [{ key: 'label', label: 'Cabecera', type: 'text' }],
    },
    {
      key: 'rows',
      label: 'Filas (valores separados por │; usa sí/no o texto)',
      type: 'list',
      addLabel: 'Añadir fila',
      itemDefaults: { label: 'Capacidad', values: 'sí │ no' },
      item: [
        { key: 'label', label: 'Etiqueta', type: 'text' },
        { key: 'values', label: 'Valores', type: 'text', placeholder: 'sí │ no' },
      ],
    },
    { key: 'highlight', label: 'Columna destacada nº', type: 'number' },
  ],
  make: () => ({
    ...base('Comparison', 'Comparativa'),
    heading: { kicker: 'Por qué nosotros', title: 'La comparación honesta.' },
    props: {
      cols: [{ label: '' }, { label: 'Nosotros' }, { label: 'Alternativa' }],
      rows: [
        { label: 'Capacidad A', values: 'sí │ no' },
        { label: 'Capacidad B', values: 'sí │ no' },
        { label: 'Tiempo', values: '5 min │ 2 semanas' },
      ],
      highlight: 0,
    },
  }),
};

const Timeline: SlideSchema = {
  type: 'Timeline',
  label: 'Cronología',
  family: 'bare',
  heading: true,
  fields: [
    {
      key: 'items',
      label: 'Hitos',
      type: 'list',
      addLabel: 'Añadir hito',
      itemDefaults: { time: '', title: 'Hito', body: '' },
      item: [
        { key: 'time', label: 'Fecha', type: 'text' },
        { key: 'title', label: 'Título', type: 'text' },
        { key: 'body', label: 'Texto', type: 'text' },
      ],
    },
  ],
  make: () => ({
    ...base('Timeline', 'Cronología'),
    heading: { kicker: 'Qué sigue', title: 'La hoja de ruta.' },
    props: {
      items: [
        { time: 'Ahora', title: 'Primer hito', body: 'Lo que ya está.' },
        { time: 'Q3', title: 'Segundo hito', body: 'Lo siguiente.' },
        { time: 'Q4', title: 'Tercer hito', body: 'El horizonte.' },
      ],
    },
  }),
};

const Accordion: SlideSchema = {
  type: 'Accordion',
  label: 'Acordeón (FAQ)',
  family: 'bare',
  heading: true,
  fields: [
    { key: 'single', label: 'Solo uno abierto a la vez', type: 'bool' },
    {
      key: 'items',
      label: 'Paneles',
      type: 'list',
      addLabel: 'Añadir panel',
      itemDefaults: { title: 'Pregunta', body: '' },
      item: [
        { key: 'title', label: 'Título', type: 'text' },
        { key: 'body', label: 'Contenido', type: 'textarea' },
      ],
    },
  ],
  make: () => ({
    ...base('Accordion', 'Acordeón'),
    heading: { kicker: 'Dudas', title: 'Preguntas frecuentes.' },
    props: {
      single: true,
      items: [
        { title: 'Primera pregunta', body: 'La respuesta.' },
        { title: 'Segunda pregunta', body: 'La respuesta.' },
        { title: 'Tercera pregunta', body: 'La respuesta.' },
      ],
    },
  }),
};

const Tabs: SlideSchema = {
  type: 'Tabs',
  label: 'Pestañas',
  family: 'bare',
  heading: true,
  fields: [
    {
      key: 'tabs',
      label: 'Pestañas',
      type: 'list',
      addLabel: 'Añadir pestaña',
      itemDefaults: { label: 'Pestaña' },
      item: [
        { key: 'label', label: 'Título', type: 'text' },
        { key: 'content', label: 'Contenido', type: 'slot' },
      ],
    },
  ],
  make: () => ({
    ...base('Tabs', 'Pestañas'),
    heading: { kicker: 'Detalle', title: 'Contenido en pestañas.' },
    props: {
      tabs: [
        { label: 'Texto', content: slotOf('Text') },
        { label: 'Gráfica', content: slotOf('BarChart') },
      ],
    },
  }),
};

const Marquee: SlideSchema = {
  type: 'Marquee',
  label: 'Tira de logos',
  family: 'bare',
  heading: true,
  fields: [
    { key: 'items', label: 'Ítems (uno por línea)', type: 'textarea' },
    { key: 'duration', label: 'Velocidad (seg, menos = más rápido)', type: 'number' },
  ],
  make: () => ({
    ...base('Marquee', 'Tira'),
    heading: { kicker: 'Tecnologías', title: 'Con qué trabajamos.' },
    props: { items: 'Python\nQiskit\nD-Wave\nIBM Q\nCUDA\nReact', duration: 26 },
  }),
};

const CodeWindow: SlideSchema = {
  type: 'CodeWindow',
  label: 'Ventana de código',
  family: 'bare',
  heading: true,
  fields: [
    { key: 'title', label: 'Nombre de fichero', type: 'text' },
    { key: 'code', label: 'Código', type: 'textarea' },
    { key: 'highlight', label: 'Líneas a resaltar (ej: 2,3)', type: 'text' },
  ],
  make: () => ({
    ...base('CodeWindow', 'Código'),
    heading: { kicker: 'Integración', title: 'Tres líneas.' },
    props: {
      title: 'app.ts',
      code: "import { track } from '@qcentroid/sdk'\n\ntrack('evento', { plan: 'pro' })",
      highlight: '3',
    },
  }),
};

/* ══════════ FASE 2 ══════════ */

/* Globe: owner. markers/arcs/stats como listas de datos planos; el adaptador
   del renderer los pasa a la forma [lat,lng] que el componente espera. */
const Globe: SlideSchema = {
  type: 'Globe',
  label: 'Globo 3D',
  family: 'owner',
  fields: [
    { key: 'kicker', label: 'Kicker', type: 'text' },
    { key: 'title', label: 'Título', type: 'richtext' },
    { key: 'body', label: 'Texto', type: 'textarea' },
    { key: 'flip', label: 'Globo a la izquierda', type: 'bool' },
    {
      key: 'markers',
      label: 'Marcadores (etiqueta solo 1–2, se pisan)',
      type: 'list',
      addLabel: 'Añadir marcador',
      itemDefaults: { lat: 40.4168, lng: -3.7038, label: '', value: '' },
      item: [
        { key: 'lat', label: 'Latitud', type: 'number' },
        { key: 'lng', label: 'Longitud', type: 'number' },
        { key: 'label', label: 'Etiqueta (opcional)', type: 'text' },
        { key: 'value', label: 'Valor de la chip (opcional)', type: 'text' },
      ],
    },
    {
      key: 'arcs',
      label: 'Arcos (líneas entre puntos)',
      type: 'list',
      addLabel: 'Añadir arco',
      itemDefaults: { fromLat: 40.4168, fromLng: -3.7038, toLat: 52.52, toLng: 13.405 },
      item: [
        { key: 'fromLat', label: 'Desde · lat', type: 'number' },
        { key: 'fromLng', label: 'Desde · lng', type: 'number' },
        { key: 'toLat', label: 'Hasta · lat', type: 'number' },
        { key: 'toLng', label: 'Hasta · lng', type: 'number' },
      ],
    },
    {
      key: 'stats',
      label: 'Cifras al lado',
      type: 'list',
      addLabel: 'Añadir cifra',
      itemDefaults: { value: cu(0), label: '' },
      item: [
        { key: 'value', label: 'Valor', type: 'countup' },
        { key: 'label', label: 'Etiqueta', type: 'text' },
      ],
    },
  ],
  make: () => ({
    ...base('Globe', 'Globo'),
    props: {
      kicker: 'Presencia',
      title: rich('Dónde ', 'operamos', '.'),
      body: 'Etiqueta uno o dos marcadores, no todos: las chips se pisan.',
      markers: [
        { lat: 40.4168, lng: -3.7038, label: 'Madrid', value: 'HQ' },
        { lat: 52.52, lng: 13.405, label: '', value: '' },
        { lat: 51.5074, lng: -0.1278, label: '', value: '' },
        { lat: 42.3601, lng: -71.0589, label: '', value: '' },
      ],
      arcs: [
        { fromLat: 40.4168, fromLng: -3.7038, toLat: 52.52, toLng: 13.405 },
        { fromLat: 40.4168, fromLng: -3.7038, toLat: 42.3601, toLng: -71.0589 },
      ],
      stats: [
        { value: cu(12), label: 'Países' },
        { value: cu(4), label: 'Oficinas' },
      ],
    },
  }),
};

/* VisualDashboard: bare, mock de datos editable (KPIs, barras semanales). */
const VisualDashboard: SlideSchema = {
  type: 'VisualDashboard',
  label: 'Mock de dashboard',
  family: 'bare',
  heading: true,
  fields: [
    { key: 'title', label: 'Título del panel', type: 'text' },
    { key: 'sub', label: 'Subtítulo', type: 'text' },
    {
      key: 'kpis',
      label: 'KPIs (tarjetas)',
      type: 'list',
      addLabel: 'Añadir KPI',
      itemDefaults: { label: 'Métrica', value: '0', delta: '' },
      item: [
        { key: 'label', label: 'Etiqueta', type: 'text' },
        { key: 'value', label: 'Valor', type: 'text' },
        { key: 'delta', label: 'Variación (ej: ▲ 9%)', type: 'text' },
      ],
    },
    { key: 'bars', label: 'Barras (valores por coma)', type: 'text' },
    { key: 'days', label: 'Etiquetas de barras (por coma)', type: 'text' },
  ],
  make: () => ({
    ...base('VisualDashboard', 'Dashboard'),
    heading: { kicker: 'Producto', title: 'El panel de datos.' },
    props: {
      title: 'Overview',
      sub: '· Últimos 30 días',
      kpis: [
        { label: 'Ingresos', value: '$1,24M', delta: '▲ 18,2%' },
        { label: 'Usuarios activos', value: '48.210', delta: '▲ 9,4%' },
        { label: 'Churn', value: '1,9%', delta: '▼ 0,6%' },
      ],
      bars: '44, 62, 55, 78, 96, 70, 58',
      days: 'Lun, Mar, Mié, Jue, Vie, Sáb, Dom',
    },
  }),
};

/* BrowserFrame: bare. Chrome de navegador con URL editable alrededor de un
   visual (imagen/dashboard/gráfica). Mismo selector que Split. */
const BrowserFrame: SlideSchema = {
  type: 'BrowserFrame',
  label: 'Ventana de navegador',
  family: 'bare',
  heading: true,
  fields: [
    { key: 'url', label: 'URL en la barra', type: 'text' },
    { key: 'media', label: 'Contenido', type: 'slot' },
  ],
  make: () => ({
    ...base('BrowserFrame', 'Navegador'),
    heading: { kicker: 'Producto', title: 'La app en acción.' },
    props: { url: 'app.qcentroid.xyz', media: slotOf('VisualDashboard') },
  }),
};

/* Dos bloques mínimos. Valen como slide suelta, pero existen sobre todo para
   poder elegirlos dentro de un slot (una imagen o un párrafo anidados). */
const Image: SlideSchema = {
  type: 'Image',
  label: 'Imagen',
  family: 'bare',
  heading: true,
  fields: [
    { key: 'src', label: 'Imagen', type: 'image' },
    { key: 'contain', label: 'Limitar altura (imagen sola)', type: 'bool' },
  ],
  make: () => ({
    ...base('Image', 'Imagen'),
    heading: { kicker: '', title: '' },
    props: { contain: true },
  }),
};

const Text: SlideSchema = {
  type: 'Text',
  label: 'Texto',
  family: 'bare',
  heading: true,
  fields: [{ key: 'text', label: 'Texto', type: 'textarea' }],
  make: () => ({
    ...base('Text', 'Texto'),
    heading: { kicker: '', title: '' },
    props: { text: 'Un párrafo corto. Una idea por slide.' },
  }),
};

export const SCHEMAS: Record<string, SlideSchema> = {
  Cover,
  Section,
  Agenda,
  StatGrid,
  BigNumber,
  Steps,
  Contrast,
  Bento,
  Quote,
  Pricing,
  Team,
  Chat,
  Split,
  BarChart,
  LineChart,
  DonutChart,
  Table,
  Comparison,
  Timeline,
  Accordion,
  Tabs,
  Marquee,
  CodeWindow,
  Globe,
  VisualDashboard,
  BrowserFrame,
  Image,
  Text,
};

/* orden de la galería: portadas/estructura, luego datos, luego formatos */
export const SCHEMA_ORDER = [
  'Cover',
  'Section',
  'Agenda',
  'Split',
  'Steps',
  'Contrast',
  'Bento',
  'BigNumber',
  'StatGrid',
  'BarChart',
  'LineChart',
  'DonutChart',
  'Table',
  'Comparison',
  'Timeline',
  'Quote',
  'Pricing',
  'Team',
  'Chat',
  'Globe',
  'Accordion',
  'Tabs',
  'Marquee',
  'CodeWindow',
  'VisualDashboard',
  'BrowserFrame',
  'Image',
  'Text',
];

export const schemaFor = (type: string): SlideSchema | undefined => SCHEMAS[type];

/** Lo que puede anidarse en un slot: todo bloque "desnudo" (bare). */
export const SLOT_TYPES = SCHEMA_ORDER.filter(
  (t) => SCHEMAS[t]?.family === 'bare'
);
