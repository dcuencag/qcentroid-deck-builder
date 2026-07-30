import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { useDeck } from './DeckContext';

/* Click-builds genéricos, sin tocar los componentes.

   <Build> exige envolver cada ítem por dentro del componente; eso obligaría a
   modificar los 28. Aquí el envoltorio localiza los ítems YA renderizados por
   selector y los oculta con una clase hasta que el presentador avanza.

   Los ítems son motion.div con animate={{opacity:1}} y framer-motion escribe
   opacity/transform inline: por eso la clase lleva !important y aquí NO se
   tocan estilos inline — perderían la pelea contra motion en cuanto re-anime.

   El wrapper usa display:contents para no generar caja: la slide sigue siendo
   hija directa de .slide-stage y conserva su height:100%. */

/** Ítems "de lista" de los bloques que admiten revelado por clic. */
export const ITEM_SEL =
  '.step, .stat-cell, .bento-cell, .agenda-row, .acc-item, .tier, .person, .tl-item, .con-point, .dtable tbody tr';

/** Tipos de slide con ítems revelables. Chat queda fuera: ya usa <Build>. */
export const BUILDABLE = new Set([
  'Steps',
  'StatGrid',
  'Bento',
  'Agenda',
  'Accordion',
  'Pricing',
  'Team',
  'Timeline',
  'Contrast',
  'Table',
]);

export default function AutoBuild({
  children,
}: {
  children: ReactNode;
  /* nav/notes no se usan aquí: se transportan porque el motor lee las notas de
     presentador en las props del elemento raíz de la slide (Deck.tsx:350), y
     este envoltorio pasa a ser esa raíz. */
  nav?: string;
  notes?: string;
}) {
  const { clicks, isStatic, registerMax } = useDeck();
  const ref = useRef<HTMLDivElement>(null);

  // sin array de dependencias: los ítems pueden montarse más tarde (acordeón,
  // pestañas), así que se recalcula en cada render. registerMax es idempotente
  // (Math.max), de modo que no realimenta un bucle de renders.
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const items = Array.from(root.querySelectorAll<HTMLElement>(ITEM_SEL));
    if (isStatic) {
      // miniaturas, rejilla e impresión: todo visible, sin animación
      items.forEach((el) => el.classList.remove('qc-build-item', 'qc-build-off'));
      return;
    }
    registerMax?.(items.length);
    items.forEach((el, i) => {
      el.classList.add('qc-build-item');
      el.classList.toggle('qc-build-off', i >= clicks);
    });
  });

  return (
    <div ref={ref} style={{ display: 'contents' }}>
      {children}
    </div>
  );
}
