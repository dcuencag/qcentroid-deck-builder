/* Catálogo estático: las 28 slides del builder en UN HTML plano.

   Para qué: dárselo a Claude Design (o a cualquier conversor) y sacar un
   PowerPoint / plantilla de Google Slides. Por eso NO se entrega el builder:
   aquel es una app React donde el HTML no contiene las slides — se pintan en
   tiempo de ejecución y un conversor no puede leerlas. Aquí cada slide es
   markup plano dentro de una página fija de 1280×720, sin JavaScript.

   Se renderiza con el propio código de los componentes (react-dom/server) con
   DeckCtx en modo estático, así todo sale revelado y sin animaciones a medias.

   El CSS se toma de `docs/index.html` (el build de un fichero), que ya lleva
   las tipografías en base64: así el catálogo no depende de ninguna red.

   Uso:  npm run catalog
*/
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DeckCtx } from '../src/deck/DeckContext';
import { renderSlide } from '../src/builder/SlideRenderer';
import { SCHEMAS, SCHEMA_ORDER } from '../src/builder/schemas';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** Estático: todos los builds visibles, sin animación de entrada. */
const STATIC = { clicks: 9999, isStatic: true };

/** El CSS completo del tema, con tipografías base64, sacado del build single. */
function themeCss(): string {
  const built = readFileSync(resolve(ROOT, 'docs/index.html'), 'utf8');
  const styles = [...built.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]);
  if (!styles.length)
    throw new Error('No hay <style> en docs/index.html — ejecuta antes npm run build:single');
  return styles.join('\n');
}

const pages = SCHEMA_ORDER.map((type) => {
  const schema = SCHEMAS[type];
  const html = renderToStaticMarkup(
    createElement(DeckCtx.Provider, { value: STATIC }, renderSlide(schema.make()))
  );
  return { label: schema.label, type, html };
});

/* Salvaguarda: en SSR, framer-motion emite el estado `initial` y nadie lo anima
   después — no hay JS. Un componente cuyo `initial` no mire `isStatic` sale con
   opacity:0 inline y su slide llega VACÍA al conversor. Pasó con Tabla,
   Comparativa y Cronología. Si vuelve a pasar, que se entere aquí y no el
   cliente. */
const invisibles = pages.filter((p) => /opacity:\s*0(?![.\d])/.test(p.html));
if (invisibles.length) {
  console.error(
    `\n✗ ${invisibles.length} bloque(s) con elementos invisibles (opacity:0):\n` +
      invisibles.map((p) => `   - ${p.type} (${p.label})`).join('\n') +
      `\n\n  Causa: su initial de framer-motion no mira isStatic.\n` +
      `  Arreglo: const animate = !isStatic && !reduce; initial={animate ? {…} : false}\n`
  );
  process.exit(1);
}

const doc = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>QCentroid — catálogo de slides</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
${themeCss()}
/* ── Puesta en página del catálogo ─────────────────────────────────────
   Cada slide es una página fija de 1280×720 (16:9). Sin JavaScript: lo que
   se ve en el HTML es lo que hay en el HTML. */
body { background: #e8eaed; margin: 0; padding: 32px; }
.cat-page {
  width: 1280px; height: 720px; position: relative; overflow: hidden;
  margin: 0 auto 28px; background: var(--bg);
  box-shadow: 0 2px 18px rgba(0,0,0,.14);
}
.cat-page > .slide { width: 100%; height: 100%; }
.cat-label {
  width: 1280px; margin: 0 auto 6px; font: 600 13px/1.4 Inter, system-ui, sans-serif;
  color: #5f6368; letter-spacing: .04em; text-transform: uppercase;
}
@media print {
  @page { size: 1280px 720px; margin: 0; }
  body { background: #fff; padding: 0; }
  .cat-label { display: none; }
  .cat-page { margin: 0; box-shadow: none; break-after: page; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
}
</style>
</head>
<body>
${pages
  .map(
    (p, i) =>
      `<div class="cat-label">${String(i + 1).padStart(2, '0')} · ${p.label} <span style="opacity:.6">(${p.type})</span></div>\n<section class="cat-page" data-block="${p.type}">${p.html}</section>`
  )
  .join('\n')}
</body>
</html>
`;

mkdirSync(resolve(ROOT, 'dist-catalog'), { recursive: true });
const out = resolve(ROOT, 'dist-catalog/qcentroid-slides-catalog.html');
writeFileSync(out, doc);
console.log(`${pages.length} slides → ${out} (${(doc.length / 1024).toFixed(0)} KB)`);
