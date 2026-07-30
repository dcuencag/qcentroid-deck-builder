# QCentroid Deck Builder

Editor visual de decks. Una persona no técnica monta un deck eligiendo bloques
de una galería y rellenando su contenido (textos, imágenes, datos de las
gráficas) en formularios — sin tocar código. El resultado conserva el deck web
interactivo (builds, gráficas animadas, dock, presentador) y la estética
QCentroid bloqueada.

## Cómo se usa (sin instalar nada)

Abre `deck-builder.html` (el HTML único ya construido) a doble clic:

1. **+ Añadir slide** → elige un bloque de la galería (23 tipos).
2. Rellena el **panel de la derecha**: textos, sube imágenes, edita filas de
   datos de las gráficas/tablas. El deck se actualiza en vivo.
3. Reordena/borra en el **panel izquierdo**. Cambia **tema claro/oscuro** y el
   **título** arriba.
4. **▶ Presentar** oculta el editor y deja el deck. **⬇ Guardar** descarga
   `mi-deck.html`: un fichero con el editor + el deck + tus imágenes dentro.

El fichero guardado se abre a doble clic: arranca presentando, y **✎ Editar**
reabre el editor con todo cargado. Se puede volver a guardar. Un solo fichero
que se re-guarda a sí mismo.

## Cómo funciona (para quien mantiene esto)

- Cada slide es un **objeto de datos** (`src/builder/types.ts`), no JSX.
- **Esquemas** (`src/builder/schemas.ts`): describen los campos de cada
  componente. El editor genera el formulario recorriéndolos. **Añadir un
  componente = añadir un esquema** + su fila en el renderer.
- **Renderer** (`src/builder/SlideRenderer.tsx`): datos → componente.
  `hydrate` convierte los campos especiales (número animado, texto con acento,
  imagen) a JSX; `adapt` pasa la forma-editor a la forma que espera cada
  componente. El deck se monta con `<Deck>{slides.map(renderSlide)}</Deck>` —
  el motor (`src/deck/`) y los 27 componentes (`src/components/`) intactos.
- **Guardado** (`src/builder/persistence.ts`): clona el propio HTML, vacía
  `#root`, inyecta `<script id="deck-data">window.__DECK__=…</script>`, descarga.
  Al reabrir, el editor lee `window.__DECK__`.

## Regenerar el HTML

```bash
npm install
npm run build:single      # → dist-single/index.html
npm run dev               # editor en caliente para desarrollar
```

## Qué cubre

**25 bloques.** Fase 1 (editables por formulario): Portada, Separador, Agenda,
Texto + visual, Pasos, Antes/Después, Bento, Cifra grande, Tarjetas de cifras,
Gráficas (barras/línea/anillo), Tabla, Comparativa, Cronología, Cita, Precios,
Equipo, Chat, Acordeón, Pestañas, Tira de logos, Ventana de código.

**Fase 2 (hecha):**
- **Globo 3D** — editor de marcadores (lat/lng/etiqueta), arcos y cifras.
- **Texto + visual (Split)** — el visual puede ser imagen, mock de dashboard o
  una gráfica de barras (selector "tipo de visual").
- **Arrastrar para reordenar** las slides en el panel izquierdo (además de ↑/↓).

**Fase 3 (hecha):**
- **Mock de dashboard editable** — título, KPIs (etiqueta/valor/variación) y
  barras semanales, todo desde formulario (`VisualDashboard` refactorizado a
  props opcionales, con los datos de ejemplo como defaults).
- **Pestañas con contenido rico** — cada pestaña es texto o una gráfica de
  barras (selector "tipo de contenido").

**Fase 4 (hecha):**
- **Ventana de navegador (BrowserFrame)** — chrome de navegador con URL
  editable alrededor de un visual (dashboard / imagen / gráfica).
- **Duplicar slide** — botón ⧉ en el sidebar; clona la slide justo debajo.
- **Feedback de arrastre** — línea de inserción que marca dónde caerá la slide.

**Fase 5 (hecha):**
- **Plantillas de arranque** — botón "✦ Nuevo": empieza vacío o desde un deck
  pre-montado (Pitch, Informe, Novedad de producto) y rellénalo.
- **Importar / Exportar `.json`** — guarda el deck como datos (backup/versión)
  aparte del HTML, y vuelve a cargarlo. (`src/builder/templates.ts`.)

**Fase 6 (hecha):**
- **Compresión de imágenes al subir** — reescala a ≤1920 px y re-encoda
  (JPEG 0.85; PNG conserva transparencia). Ficheros pequeños pasan tal cual.
- **Undo/redo** — Ctrl/Cmd+Z y +Shift, 50 pasos en memoria; el tecleo seguido
  se agrupa (500 ms).
- **Fuentes embebidas** — Inter (variable) + IBM Plex Mono en woff2 base64;
  el deck se ve idéntico offline. (+~100 KB por HTML.)
- **Export PDF** — botón "⬇ PDF": apila las slides en páginas 1280×720 y abre
  el diálogo de impresión (Guardar como PDF). Sin librerías.
- **Varios anillos por slide** — DonutChart es ahora una lista (porcentaje +
  etiqueta por anillo) pintada en fila centrada; los decks guardados con el
  formato antiguo (`{value,label}`) se migran al cargar (`migrate()` en
  `persistence.ts`).

## Qué queda (opcional, poco ROI)

- **Builds por clic afinables** — revelar items uno a uno al avanzar. Exigiría
  tocar los 27 componentes por dentro (envolver cada item en `<Build>`), que la
  arquitectura evita a propósito. Solo Chat los usa hoy.
- **Anidamiento arbitrario** — hoy los slots (Split/Tabs/BrowserFrame) aceptan
  un conjunto cerrado de visuales (imagen / dashboard / gráfica); no recursión
  total. Sería un rediseño grande para un caso raro.

## Notas

- Las fuentes van embebidas (woff2 base64, subset latin): idéntico offline.
- Cada imagen viaja como data URI, comprimida al subir; con muchas fotos el
  deck sigue pesando (aviso al guardar si supera ~10 MB).
- Es un fork del template; comparte `src/deck/` y `src/components/`
  byte-idénticos. Actualizar upstream = merge manual de esas carpetas.
