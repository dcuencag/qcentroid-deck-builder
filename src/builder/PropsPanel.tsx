/* Panel de propiedades: genera el formulario de una slide desde su esquema.
   Un control por tipo de campo. No sabe nada de componentes concretos —
   recorre schema.fields. Añadir un componente nuevo (schema) no toca esto. */
import { useRef } from 'react';
import { BUILDABLE } from '../deck/AutoBuild';
import { SLOT_TYPES, schemaFor } from './schemas';
import type { FieldSpec, SlideSchema } from './schemas';
import type { SlideData } from './types';
import { isSlot } from './types';

type Patch = (updater: (s: SlideData) => SlideData) => void;

const lbl: React.CSSProperties = {
  display: 'block',
  fontSize: 11,
  fontWeight: 600,
  color: 'var(--fg-muted)',
  margin: '10px 0 3px',
  letterSpacing: '0.01em',
};
const inp: React.CSSProperties = {
  width: '100%',
  padding: '6px 8px',
  borderRadius: 8,
  border: '1px solid var(--hair)',
  background: 'var(--bg)',
  color: 'var(--fg)',
  fontSize: 13,
  fontFamily: 'inherit',
};
const btn: React.CSSProperties = {
  border: '1px solid var(--hair)',
  background: 'var(--surface)',
  color: 'var(--fg)',
  borderRadius: 8,
  padding: '4px 8px',
  fontSize: 12,
  cursor: 'pointer',
};

/* Comprime al subir: reduce a ≤1920px de lado mayor y re-encoda (JPEG 0.85;
   PNG se queda PNG para no perder transparencia). Ficheros ya pequeños pasan
   tal cual. Sin esto, una foto de móvil de 5 MB entra entera en el deck. */
const MAX_SIDE = 1920;
const SMALL_BYTES = 300 * 1024;
function compressImage(f: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
      if (f.size < SMALL_BYTES && scale === 1) {
        // pequeño y sin resize: dejar el original (logos, iconos)
        const r = new FileReader();
        r.onload = () => resolve(String(r.result));
        r.onerror = () => reject(r.error);
        r.readAsDataURL(f);
        return;
      }
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(
        f.type === 'image/png'
          ? canvas.toDataURL('image/png')
          : canvas.toDataURL('image/jpeg', 0.85)
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      // no decodificable como imagen (p.ej. svg raro): guardar tal cual
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.onerror = () => reject(r.error);
      r.readAsDataURL(f);
    };
    img.src = url;
  });
}

/* lee/escribe una imagen como data URI */
function ImageField({
  value,
  onChange,
}: {
  value: unknown;
  onChange: (v: unknown) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const dataUri =
    value && typeof value === 'object'
      ? (value as { dataUri?: string }).dataUri
      : undefined;
  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      {dataUri && (
        <img
          src={dataUri}
          alt=""
          style={{ width: 48, height: 32, objectFit: 'cover', borderRadius: 4 }}
        />
      )}
      <input
        ref={ref}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          compressImage(f).then((dataUri) =>
            onChange({ __kind: 'image', dataUri, name: f.name })
          );
        }}
      />
      <button style={btn} onClick={() => ref.current?.click()}>
        {dataUri ? 'Cambiar' : 'Subir imagen'}
      </button>
      {dataUri && (
        <button style={btn} onClick={() => onChange(undefined)}>
          Quitar
        </button>
      )}
    </div>
  );
}

/* Un bloque anidado: selector de tipo + su propio formulario, generado con el
   mismo `Field` recursivamente. ponytail: tope de profundidad 2 — más niveles
   caben en el modelo pero convierten el panel de 300px en un árbol ilegible. */
const MAX_SLOT_DEPTH = 2;

function SlotField({
  spec,
  value,
  onChange,
  depth,
}: {
  spec: FieldSpec;
  value: unknown;
  onChange: (v: unknown) => void;
  depth: number;
}) {
  const v = isSlot(value) ? value : null;
  const types = spec.allow ?? SLOT_TYPES;
  const sub = v ? schemaFor(v.type) : undefined;
  return (
    <div
      style={{
        border: '1px solid var(--hair-2)',
        borderRadius: 8,
        padding: 8,
        background: 'var(--surface)',
      }}
    >
      <select
        style={inp}
        value={v?.type ?? ''}
        onChange={(e) => {
          const t = e.target.value;
          onChange(
            t ? { __kind: 'slot', type: t, props: schemaFor(t)!.make().props } : undefined
          );
        }}
      >
        <option value="">— ninguno —</option>
        {types.map((t) => (
          <option key={t} value={t}>
            {schemaFor(t)?.label ?? t}
          </option>
        ))}
      </select>
      {v && sub && depth < MAX_SLOT_DEPTH &&
        sub.fields.map((f) => (
          <div key={f.key}>
            {f.type !== 'bool' && <label style={lbl}>{f.label}</label>}
            <Field
              spec={f}
              depth={depth + 1}
              value={v.props?.[f.key]}
              onChange={(nv) =>
                onChange({ ...v, props: { ...(v.props ?? {}), [f.key]: nv } })
              }
            />
          </div>
        ))}
      {v && sub && depth >= MAX_SLOT_DEPTH && (
        <p style={{ fontSize: 11, color: 'var(--fg-faint)', margin: '6px 0 0' }}>
          Anidamiento máximo alcanzado: este bloque sale con su contenido de ejemplo.
        </p>
      )}
    </div>
  );
}

function Field({
  spec,
  value,
  onChange,
  depth = 0,
}: {
  spec: FieldSpec;
  value: unknown;
  onChange: (v: unknown) => void;
  depth?: number;
}) {
  switch (spec.type) {
    case 'text':
      return (
        <input
          style={inp}
          value={(value as string) ?? ''}
          placeholder={spec.placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    case 'textarea':
      return (
        <textarea
          style={{ ...inp, minHeight: 70, resize: 'vertical' }}
          value={(value as string) ?? ''}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    case 'number':
      return (
        <input
          style={inp}
          type="number"
          value={value === undefined || value === null ? '' : (value as number)}
          onChange={(e) =>
            onChange(e.target.value === '' ? undefined : Number(e.target.value))
          }
        />
      );
    case 'bool':
      return (
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
          <input
            type="checkbox"
            checked={!!value}
            onChange={(e) => onChange(e.target.checked)}
          />
          {spec.label}
        </label>
      );
    case 'enum':
      return (
        <select
          style={inp}
          value={(value as string) ?? spec.options?.[0]}
          onChange={(e) => onChange(e.target.value)}
        >
          {spec.options?.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      );
    case 'image':
      return <ImageField value={value} onChange={onChange} />;
    case 'richtext': {
      const v = (value as { pre?: string; accent?: string; post?: string }) ?? {};
      const set = (k: string, val: string) =>
        onChange({ __kind: 'rich', ...v, [k]: val });
      return (
        <div style={{ display: 'grid', gap: 4 }}>
          <input style={inp} placeholder="texto" value={v.pre ?? ''} onChange={(e) => set('pre', e.target.value)} />
          <input
            style={{ ...inp, borderColor: 'var(--primary)' }}
            placeholder="fragmento en color (opcional)"
            value={v.accent ?? ''}
            onChange={(e) => set('accent', e.target.value)}
          />
          <input style={inp} placeholder="texto final (opcional)" value={v.post ?? ''} onChange={(e) => set('post', e.target.value)} />
        </div>
      );
    }
    case 'countup': {
      const v = (value as { to?: number; decimals?: number; prefix?: string; suffix?: string }) ?? {};
      const set = (k: string, val: unknown) =>
        onChange({ __kind: 'countup', to: 0, ...v, [k]: val });
      return (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <input style={{ ...inp, width: 90 }} type="number" placeholder="valor" value={v.to ?? ''} onChange={(e) => set('to', Number(e.target.value))} />
          <input style={{ ...inp, width: 70 }} type="number" placeholder="decim." value={v.decimals ?? ''} onChange={(e) => set('decimals', Number(e.target.value))} />
          <input style={{ ...inp, width: 70 }} placeholder="prefijo" value={v.prefix ?? ''} onChange={(e) => set('prefix', e.target.value)} />
          <input style={{ ...inp, width: 70 }} placeholder="sufijo" value={v.suffix ?? ''} onChange={(e) => set('suffix', e.target.value)} />
        </div>
      );
    }
    case 'list':
      return <ListField spec={spec} value={value} onChange={onChange} depth={depth} />;
    case 'slot':
      return <SlotField spec={spec} value={value} onChange={onChange} depth={depth} />;
    default:
      return null;
  }
}

function ListField({
  spec,
  value,
  onChange,
  depth = 0,
}: {
  spec: FieldSpec;
  value: unknown;
  onChange: (v: unknown) => void;
  depth?: number;
}) {
  const items = (Array.isArray(value) ? value : []) as Record<string, unknown>[];
  const set = (next: Record<string, unknown>[]) => onChange(next);
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = items.slice();
    [next[i], next[j]] = [next[j], next[i]];
    set(next);
  };
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      {items.map((it, i) => (
        <div
          key={i}
          data-field-key={`${spec.key}.${i}`}
          style={{
            border: '1px solid var(--hair-2)',
            borderRadius: 8,
            padding: 8,
            background: 'var(--surface)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 4, marginBottom: 4 }}>
            <button style={btn} onClick={() => move(i, -1)} title="Subir">↑</button>
            <button style={btn} onClick={() => move(i, 1)} title="Bajar">↓</button>
            <button style={btn} onClick={() => set(items.filter((_, k) => k !== i))} title="Borrar">✕</button>
          </div>
          {spec.item?.map((f) => (
            <div key={f.key}>
              {f.type !== 'bool' && <label style={lbl}>{f.label}</label>}
              <Field
                spec={f}
                depth={depth}
                value={it[f.key]}
                onChange={(v) => {
                  const next = items.slice();
                  next[i] = { ...it, [f.key]: v };
                  set(next);
                }}
              />
            </div>
          ))}
        </div>
      ))}
      <button
        style={{ ...btn, borderStyle: 'dashed' }}
        onClick={() => set([...items, { ...(spec.itemDefaults ?? {}) }])}
      >
        + {spec.addLabel ?? 'Añadir'}
      </button>
    </div>
  );
}

export default function PropsPanel({
  schema,
  slide,
  patch,
}: {
  schema: SlideSchema;
  slide: SlideData;
  patch: Patch;
}) {
  const setProp = (key: string, v: unknown) =>
    patch((s) => ({ ...s, props: { ...s.props, [key]: v } }));
  const setHeading = (key: string, v: string) =>
    patch((s) => ({ ...s, heading: { ...s.heading, [key]: v } }));
  const setOpt = (key: string, v: string | boolean) =>
    patch((s) => ({ ...s, opts: { ...s.opts, [key]: v } }));

  return (
    <div>
      <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>{schema.label}</div>

      {schema.heading && (
        <>
          <div data-field-key="heading.kicker">
            <label style={lbl}>Kicker (cabecera)</label>
            <input style={inp} value={slide.heading?.kicker ?? ''} onChange={(e) => setHeading('kicker', e.target.value)} />
          </div>
          <div data-field-key="heading.title">
            <label style={lbl}>Título (cabecera)</label>
            <input style={inp} value={slide.heading?.title ?? ''} onChange={(e) => setHeading('title', e.target.value)} />
          </div>
        </>
      )}

      {schema.fields.map((f) => (
        <div key={f.key} data-field-key={f.key}>
          {f.type !== 'bool' && <label style={lbl}>{f.label}</label>}
          <Field spec={f} value={slide.props[f.key]} onChange={(v) => setProp(f.key, v)} />
        </div>
      ))}

      {BUILDABLE.has(schema.type) && (
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, marginTop: 12 }}>
          <input
            type="checkbox"
            checked={!!slide.opts?.build}
            onChange={(e) => setOpt('build', e.target.checked)}
          />
          Revelar los ítems al avanzar
        </label>
      )}

      <label style={lbl}>Etiqueta de navegación</label>
      <input style={inp} value={slide.opts?.nav ?? ''} onChange={(e) => setOpt('nav', e.target.value)} />
      <label style={lbl}>Notas de presentador</label>
      <textarea style={{ ...inp, minHeight: 50, resize: 'vertical' }} value={slide.opts?.notes ?? ''} onChange={(e) => setOpt('notes', e.target.value)} />
    </div>
  );
}
