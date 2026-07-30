/* El editor. El deck REAL (motor intacto) ocupa la pantalla; los paneles del
   editor flotan encima. En modo "presentar" el chrome se oculta y queda el
   deck. La slide mostrada se sincroniza con la seleccionada vía el hash de
   URL (que el motor ya escucha). */
import { cloneElement, useEffect, useMemo, useRef, useState } from 'react';
import Deck, { Thumb } from '../deck/Deck';
import { DeckCtx } from '../deck/DeckContext';
import { renderSlide } from './SlideRenderer';
import PropsPanel from './PropsPanel';
import { SCHEMA_ORDER, schemaFor } from './schemas';
import type { DeckDoc, SlideData } from './types';
import { newId } from './types';
import {
  downloadDeck,
  emptyDeck,
  loadDeck,
  loadHistory,
  migrate,
  saveHistory,
  saveLocal,
} from './persistence';
import { TEMPLATES } from './templates';
import { fieldFromClick } from './clickToField';

const panel: React.CSSProperties = {
  position: 'fixed',
  background: 'color-mix(in srgb, var(--bg) 88%, transparent)',
  backdropFilter: 'blur(10px)',
  border: '1px solid var(--hair)',
  zIndex: 10,
  boxShadow: 'var(--shadow)',
};
const iconBtn: React.CSSProperties = {
  border: '1px solid var(--hair)',
  background: 'var(--surface)',
  color: 'var(--fg)',
  borderRadius: 8,
  padding: '5px 10px',
  fontSize: 13,
  cursor: 'pointer',
  fontFamily: 'inherit',
};

/* Muestras de la galería: una slide de ejemplo por tipo, montada una sola vez
   al cargar. Se pintan como miniaturas estáticas, así que se ve el bloque en
   vez de leer su nombre. */
const GALLERY = SCHEMA_ORDER.map((type) => ({
  type,
  label: schemaFor(type)?.label ?? type,
  preview: renderSlide(schemaFor(type)!.make()),
}));

export default function Editor() {
  const [doc, setDocRaw] = useState<DeckDoc>(() => loadDeck());

  /* Undo/redo: pila de docs (tope 50). Cambios a <500ms del anterior no
     apilan — así teclear se deshace de golpe, no letra a letra. El pasado se
     persiste (lo que quepa) para que deshacer sobreviva a cerrar la pestaña;
     `future` no, rehacer tras recargar no aporta. Si el deck viene inyectado en
     un fichero guardado, el historial de localStorage es de otro deck: se ignora. */
  const hist = useRef<{ past: DeckDoc[]; future: DeckDoc[]; lastPush: number }>({
    past: typeof window !== 'undefined' && window.__DECK__ ? [] : loadHistory(),
    future: [],
    lastPush: 0,
  });
  const setDoc = (up: DeckDoc | ((d: DeckDoc) => DeckDoc)) =>
    setDocRaw((d) => {
      const next = typeof up === 'function' ? up(d) : up;
      if (next === d) return d;
      const h = hist.current;
      const now = Date.now();
      // el guard h.past[último] !== d evita push doble en StrictMode
      if (
        (now - h.lastPush > 500 || h.past.length === 0) &&
        h.past[h.past.length - 1] !== d
      ) {
        h.past.push(d);
        if (h.past.length > 50) h.past.shift();
      }
      h.lastPush = now;
      h.future = [];
      return next;
    });
  // pop fuera del updater (StrictMode lo invoca doble); push con guard dentro
  const undo = () => {
    const h = hist.current;
    const prev = h.past.pop();
    if (!prev) return;
    h.lastPush = 0;
    setDocRaw((d) => {
      if (h.future[h.future.length - 1] !== d) h.future.push(d);
      return prev;
    });
  };
  const redo = () => {
    const h = hist.current;
    const next = h.future.pop();
    if (!next) return;
    h.lastPush = 0;
    setDocRaw((d) => {
      if (h.past[h.past.length - 1] !== d) h.past.push(d);
      return next;
    });
  };
  const [mode, setMode] = useState<'edit' | 'present'>(
    typeof window !== 'undefined' && window.__DECK__ ? 'present' : 'edit'
  );
  const [selectedId, setSelectedId] = useState<string | null>(
    () => loadDeck().slides[0]?.id ?? null
  );
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [startOpen, setStartOpen] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);
  const [dragIx, setDragIx] = useState<number | null>(null);
  const [dragOverIx, setDragOverIx] = useState<number | null>(null);

  /* Ctrl/Cmd+Z deshace, +Shift rehace — solo en modo edición */
  useEffect(() => {
    if (mode !== 'edit') return;
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'z') return;
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  /* tras undo/redo la slide seleccionada puede haber desaparecido */
  useEffect(() => {
    if (selectedId && !doc.slides.some((s) => s.id === selectedId))
      setSelectedId(doc.slides[0]?.id ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc.slides]);

  /* Export PDF: montar todas las slides apiladas y abrir el diálogo de
     impresión (el usuario elige "Guardar como PDF"). Al cerrarlo, volver. */
  useEffect(() => {
    if (!printing) return;
    const done = () => setPrinting(false);
    window.addEventListener('afterprint', done);
    const t = setTimeout(() => window.print(), 150); // deja pintar el DOM
    return () => {
      clearTimeout(t);
      window.removeEventListener('afterprint', done);
    };
  }, [printing]);

  const panelRef = useRef<HTMLDivElement>(null);

  /* marca <html> mientras se edita: el CSS usa eso para insinuar con un
     subrayado punteado qué elementos del deck llevan a un campo */
  useEffect(() => {
    document.documentElement.classList.toggle('qc-editing', mode === 'edit');
  }, [mode]);

  /* autoguardado (deck + historial) + tema */
  useEffect(() => {
    saveLocal(doc);
    saveHistory(hist.current.past);
  }, [doc]);
  useEffect(() => {
    document.documentElement.classList.toggle('dark', doc.theme === 'dark');
  }, [doc.theme]);

  /* hash ↔ slide seleccionada (bidireccional) */
  const idxOf = (id: string | null) => doc.slides.findIndex((s) => s.id === id);
  useEffect(() => {
    const i = idxOf(selectedId);
    if (i >= 0 && String(i + 1) !== location.hash.slice(1)) location.hash = String(i + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);
  useEffect(() => {
    const onHash = () => {
      const i = Number(location.hash.slice(1)) - 1;
      const s = doc.slides[i];
      if (s && s.id !== selectedId) setSelectedId(s.id);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  });

  /* helpers de mutación */
  const patchSlide = (id: string, up: (s: SlideData) => SlideData) =>
    setDoc((d) => ({ ...d, slides: d.slides.map((s) => (s.id === id ? up(s) : s)) }));
  const addSlide = (type: string) => {
    const s = schemaFor(type)!.make();
    setDoc((d) => ({ ...d, slides: [...d.slides, s] }));
    setSelectedId(s.id);
    setGalleryOpen(false);
    setTimeout(() => (location.hash = String(doc.slides.length + 1)), 0);
  };
  const deleteSlide = (id: string) =>
    setDoc((d) => {
      const slides = d.slides.filter((s) => s.id !== id);
      if (selectedId === id) setSelectedId(slides[0]?.id ?? null);
      return { ...d, slides };
    });
  const moveSlide = (id: string, dir: number) =>
    setDoc((d) => {
      const i = d.slides.findIndex((s) => s.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= d.slides.length) return d;
      const slides = d.slides.slice();
      [slides[i], slides[j]] = [slides[j], slides[i]];
      return { ...d, slides };
    });
  /* duplica una slide justo debajo, con nuevo id (deep copy) */
  const duplicateSlide = (id: string) =>
    setDoc((d) => {
      const i = d.slides.findIndex((s) => s.id === id);
      if (i < 0) return d;
      const copy: SlideData = { ...structuredClone(d.slides[i]), id: newId() };
      const slides = d.slides.slice();
      slides.splice(i + 1, 0, copy);
      setSelectedId(copy.id);
      return { ...d, slides };
    });
  /* arrastrar: mueve la slide `from` a la posición `to` */
  const dropSlide = (from: number, to: number) =>
    setDoc((d) => {
      if (from === to || from < 0 || to < 0) return d;
      const slides = d.slides.slice();
      const [moved] = slides.splice(from, 1);
      slides.splice(to, 0, moved);
      return { ...d, slides };
    });

  /* reemplaza el deck entero (plantilla / import / vacío) */
  const loadDoc = (next: DeckDoc) => {
    if (doc.slides.length > 0 && !confirm('Esto reemplaza el deck actual. ¿Seguir?')) return;
    setDoc(next);
    setSelectedId(next.slides[0]?.id ?? null);
    setStartOpen(false);
  };
  const exportJson = () => {
    const blob = new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = (doc.title || 'deck').replace(/[^\w.-]+/g, '-').slice(0, 60) + '.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const importJson = (file: File) => {
    const r = new FileReader();
    r.onload = () => {
      try {
        const parsed = JSON.parse(String(r.result)) as DeckDoc;
        if (!Array.isArray(parsed.slides)) throw new Error('formato');
        loadDoc(migrate(parsed));
      } catch {
        alert('No se pudo leer el archivo: no es un deck válido.');
      }
    };
    r.readAsText(file);
  };

  const deckKey = useMemo(() => doc.slides.map((s) => s.id).join('|'), [doc.slides]);
  const selected = doc.slides.find((s) => s.id === selectedId) ?? null;
  const schema = selected ? schemaFor(selected.type) : null;

  /* Clic en la slide → el panel enfoca el campo que la controla.
     `fieldFromClick` traduce el elemento pulsado a una clave y aquí se busca su
     ancla `data-field-key` en el panel. Si el ítem concreto no tiene ancla, se
     cae al grupo (la lista entera). */
  const focusField = (target: Element) => {
    const panel = panelRef.current;
    if (!selected || !schema || !panel) return;
    const hit = fieldFromClick(target, schema, selected.props);
    if (!hit) return;
    const box =
      panel.querySelector<HTMLElement>(`[data-field-key="${hit.anchor}"]`) ??
      (hit.fallback
        ? panel.querySelector<HTMLElement>(`[data-field-key="${hit.fallback}"]`)
        : null);
    if (!box) return;
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    box.querySelector<HTMLElement>('input, textarea, select')?.focus();
    box.classList.add('qc-field-hit');
    setTimeout(() => box.classList.remove('qc-field-hit'), 1200);
  };

  /* el deck de fondo */
  const deck =
    doc.slides.length > 0 ? (
      <Deck key={deckKey}>
        {doc.slides.map((s) => cloneElement(renderSlide(s), { key: s.id }))}
      </Deck>
    ) : (
      <div style={{ position: 'fixed', inset: 0, display: 'grid', placeItems: 'center' }}>
        <div style={{ textAlign: 'center', color: 'var(--fg-muted)' }}>
          <p className="lead">Deck vacío.</p>
          <button style={{ ...iconBtn, marginTop: 8 }} onClick={() => setGalleryOpen(true)}>
            + Añadir una slide
          </button>
        </div>
      </div>
    );

  if (printing) {
    return (
      <DeckCtx.Provider value={{ clicks: 9999, isStatic: true }}>
        <div className="qc-print">
          {doc.slides.map((s) => (
            <div className="qc-print-page" key={s.id}>
              {renderSlide(s)}
            </div>
          ))}
        </div>
        <button
          data-editor-transient
          className="qc-print-cancel"
          style={{ ...iconBtn, position: 'fixed', top: 12, left: 12, zIndex: 30 }}
          onClick={() => setPrinting(false)}
        >
          ← Volver
        </button>
      </DeckCtx.Provider>
    );
  }

  if (mode === 'present') {
    return (
      <>
        {deck}
        <button
          data-editor-transient
          style={{ ...iconBtn, position: 'fixed', top: 12, left: 12, zIndex: 30, opacity: 0.5 }}
          onClick={() => setMode('edit')}
        >
          ✎ Editar
        </button>
      </>
    );
  }

  return (
    <>
      {/* display:contents para no meter caja: el deck sigue siendo el de siempre */}
      <div style={{ display: 'contents' }} onClick={(e) => focusField(e.target as Element)}>
        {deck}
      </div>

      {/* Topbar */}
      <div
        data-editor-transient
        style={{ ...panel, top: 0, left: 0, right: 0, height: 46, display: 'flex', alignItems: 'center', gap: 8, padding: '0 12px', borderWidth: '0 0 1px' }}
      >
        <input
          value={doc.title}
          onChange={(e) => setDoc((d) => ({ ...d, title: e.target.value }))}
          style={{ ...iconBtn, fontWeight: 700, minWidth: 160 }}
        />
        <div style={{ flex: 1 }} />
        <button style={iconBtn} onClick={() => setStartOpen(true)}>✦ Nuevo</button>
        <select
          value={doc.theme}
          onChange={(e) => setDoc((d) => ({ ...d, theme: e.target.value as 'light' | 'dark' }))}
          style={iconBtn}
        >
          <option value="light">Tema claro</option>
          <option value="dark">Tema oscuro</option>
        </select>
        <button style={iconBtn} onClick={() => setMode('present')}>▶ Presentar</button>
        <button
          style={iconBtn}
          title="Abre el diálogo de impresión: elige 'Guardar como PDF'"
          onClick={() => doc.slides.length > 0 && setPrinting(true)}
        >
          ⬇ PDF
        </button>
        <button
          style={{ ...iconBtn, background: 'var(--primary)', color: 'var(--accent-ink)', borderColor: 'transparent' }}
          onClick={() => {
            const { bytes } = downloadDeck(doc);
            if (bytes > 10 * 1024 * 1024)
              alert(`Guardado (${(bytes / 1048576).toFixed(1)} MB). Es grande por las imágenes.`);
          }}
        >
          ⬇ Guardar
        </button>
      </div>

      {/* Sidebar de slides */}
      <div
        data-editor-transient
        style={{ ...panel, top: 46, bottom: 0, left: 0, width: 210, overflowY: 'auto', padding: 10, borderWidth: '0 1px 0 0' }}
      >
        <button style={{ ...iconBtn, width: '100%', borderStyle: 'dashed', marginBottom: 8 }} onClick={() => setGalleryOpen(true)}>
          + Añadir slide
        </button>
        {doc.slides.map((s, i) => (
          <div
            key={s.id}
            draggable
            onClick={() => setSelectedId(s.id)}
            onDragStart={() => setDragIx(i)}
            onDragOver={(e) => {
              e.preventDefault();
              if (dragIx !== null && dragOverIx !== i) setDragOverIx(i);
            }}
            onDrop={(e) => {
              e.preventDefault();
              if (dragIx !== null) dropSlide(dragIx, i);
              setDragIx(null);
              setDragOverIx(null);
            }}
            onDragEnd={() => {
              setDragIx(null);
              setDragOverIx(null);
            }}
            title="Arrastra para reordenar"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              padding: '6px 8px',
              marginBottom: 4,
              borderRadius: 8,
              cursor: dragIx !== null ? 'grabbing' : 'grab',
              fontSize: 12,
              opacity: dragIx === i ? 0.4 : 1,
              // línea de inserción: dónde caerá la slide arrastrada
              boxShadow:
                dragIx !== null && dragOverIx === i && dragIx !== i
                  ? dragIx < i
                    ? 'inset 0 -3px 0 var(--primary)'
                    : 'inset 0 3px 0 var(--primary)'
                  : 'none',
              background: s.id === selectedId ? 'var(--surface-2)' : 'transparent',
              border: s.id === selectedId ? '1px solid var(--primary)' : '1px solid transparent',
            }}
          >
            <span style={{ color: 'var(--fg-faint)', width: 16 }}>{i + 1}</span>
            <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {s.opts?.nav || schemaFor(s.type)?.label || s.type}
            </span>
            <button style={{ ...iconBtn, padding: '0 4px' }} title="Subir" onClick={(e) => { e.stopPropagation(); moveSlide(s.id, -1); }}>↑</button>
            <button style={{ ...iconBtn, padding: '0 4px' }} title="Bajar" onClick={(e) => { e.stopPropagation(); moveSlide(s.id, 1); }}>↓</button>
            <button style={{ ...iconBtn, padding: '0 4px' }} title="Duplicar" onClick={(e) => { e.stopPropagation(); duplicateSlide(s.id); }}>⧉</button>
            <button style={{ ...iconBtn, padding: '0 4px' }} title="Borrar" onClick={(e) => { e.stopPropagation(); deleteSlide(s.id); }}>✕</button>
          </div>
        ))}
      </div>

      {/* Panel de propiedades */}
      <div
        data-editor-transient
        ref={panelRef}
        style={{ ...panel, top: 46, bottom: 0, right: 0, width: 300, overflowY: 'auto', padding: 12, borderWidth: '0 0 0 1px' }}
      >
        {selected && schema ? (
          <PropsPanel schema={schema} slide={selected} patch={(up) => patchSlide(selected.id, up)} />
        ) : (
          <p style={{ color: 'var(--fg-muted)', fontSize: 13 }}>Selecciona una slide para editarla.</p>
        )}
      </div>

      {/* Galería */}
      {galleryOpen && (
        <div
          data-editor-transient
          onClick={() => setGalleryOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 20, display: 'grid', placeItems: 'center' }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ background: 'var(--bg)', border: '1px solid var(--hair)', borderRadius: 14, padding: 18, maxWidth: 1000, width: '92%', maxHeight: '86vh', display: 'flex', flexDirection: 'column', boxShadow: 'var(--shadow)' }}
          >
            <div style={{ fontWeight: 700, marginBottom: 12 }}>Añadir slide</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(190px,1fr))', gap: 12, overflowY: 'auto' }}>
              {/* tarjeta = div, no button: la vista previa de Acordeón y
                  Pestañas trae botones dentro y anidarlos es HTML inválido */}
              {GALLERY.map((g) => (
                <div
                  key={g.type}
                  role="button"
                  tabIndex={0}
                  style={{ ...iconBtn, padding: 8, textAlign: 'center', display: 'grid', gap: 6 }}
                  onClick={() => addSlide(g.type)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      addSlide(g.type);
                    }
                  }}
                >
                  {/* la miniatura es decorativa: no debe recibir clics propios */}
                  <div aria-hidden style={{ pointerEvents: 'none' }}>
                    <Thumb>{g.preview}</Thumb>
                  </div>
                  <span>{g.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal de inicio: plantillas + importar/exportar/vacío */}
      {startOpen && (
        <div
          data-editor-transient
          onClick={() => setStartOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 20, display: 'grid', placeItems: 'center' }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ background: 'var(--bg)', border: '1px solid var(--hair)', borderRadius: 14, padding: 18, maxWidth: 460, width: '90%', boxShadow: 'var(--shadow)' }}
          >
            <div style={{ fontWeight: 700, marginBottom: 12 }}>Empezar un deck</div>
            <div style={{ display: 'grid', gap: 8 }}>
              <button style={{ ...iconBtn, padding: '12px 12px', textAlign: 'left' }} onClick={() => loadDoc(emptyDeck())}>
                <b>Vacío</b>
                <span style={{ display: 'block', color: 'var(--fg-faint)', fontSize: 11 }}>
                  Empieza de cero.
                </span>
              </button>
              {TEMPLATES.map((t) => (
                <button key={t.id} style={{ ...iconBtn, padding: '12px 12px', textAlign: 'left' }} onClick={() => loadDoc(t.make())}>
                  <b>{t.label}</b>
                  <span style={{ display: 'block', color: 'var(--fg-faint)', fontSize: 11 }}>{t.hint}</span>
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 14, borderTop: '1px solid var(--hair-2)', paddingTop: 12 }}>
              <button style={iconBtn} onClick={() => importRef.current?.click()}>⬆ Importar .json</button>
              <button style={iconBtn} onClick={exportJson}>⬇ Exportar .json</button>
            </div>
            <input
              ref={importRef}
              type="file"
              accept="application/json,.json"
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) importJson(f);
                e.target.value = '';
              }}
            />
          </div>
        </div>
      )}
    </>
  );
}
