/* Decks de arranque: estructuras pre-montadas que el usuario carga y rellena,
   en vez de partir de vacío. Cada plantilla es una secuencia de tipos; se
   construye con el make() de cada esquema (hereda sus defaults temáticos y
   genera ids nuevos). El usuario cambia el contenido después. */
import type { DeckDoc } from './types';
import { schemaFor } from './schemas';

function build(title: string, types: string[]): DeckDoc {
  return {
    title,
    theme: 'light',
    slides: types.flatMap((t) => {
      const s = schemaFor(t)?.make();
      return s ? [s] : [];
    }),
  };
}

export type Template = { id: string; label: string; hint: string; make: () => DeckDoc };

export const TEMPLATES: Template[] = [
  {
    id: 'pitch',
    label: 'Pitch',
    hint: 'Portada → problema → solución → prueba → equipo → cierre',
    make: () =>
      build('Pitch', [
        'Cover',
        'Agenda',
        'Section',
        'Contrast',
        'Split',
        'BarChart',
        'StatGrid',
        'Comparison',
        'Team',
        'Pricing',
        'Cover',
      ]),
  },
  {
    id: 'informe',
    label: 'Informe',
    hint: 'Portada → resumen → datos → detalle → hoja de ruta',
    make: () =>
      build('Informe', [
        'Cover',
        'BigNumber',
        'StatGrid',
        'BarChart',
        'LineChart',
        'Table',
        'VisualDashboard',
        'Timeline',
        'Cover',
      ]),
  },
  {
    id: 'producto',
    label: 'Novedad de producto',
    hint: 'Portada → qué cambia → la app → pasos → precios',
    make: () =>
      build('Novedad de producto', [
        'Cover',
        'Contrast',
        'BrowserFrame',
        'Bento',
        'Steps',
        'Tabs',
        'Pricing',
        'Cover',
      ]),
  },
];

export const templateById = (id: string) => TEMPLATES.find((t) => t.id === id);
