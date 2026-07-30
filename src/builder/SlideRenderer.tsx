/* Convierte un SlideData (objeto) en el componente React correspondiente.
   - hydrate: campos serializables especiales (__kind) → JSX (recursivo).
   - adapt: forma-editor → forma-componente, por tipo.
   - familias: owner se pinta directo; bare va dentro de <Slide center> con
     cabecera opcional. El deck se monta con <Deck>{slides.map(renderSlide)}. */
import type { ComponentType, ReactElement, ReactNode } from 'react';
import Slide from '../deck/Slide';
import AutoBuild from '../deck/AutoBuild';
import CountUp from '../components/CountUp';
import { Shot } from '../components/Brand';

import Cover from '../components/Cover';
import Section from '../components/Section';
import Agenda from '../components/Agenda';
import StatGrid from '../components/StatGrid';
import BigNumber from '../components/BigNumber';
import Steps from '../components/Steps';
import Contrast from '../components/Contrast';
import Bento from '../components/Bento';
import Quote from '../components/Quote';
import Pricing from '../components/Pricing';
import Team from '../components/Team';
import Chat from '../components/Chat';
import Split from '../components/Split';
import Table from '../components/Table';
import Timeline from '../components/Timeline';
import Comparison from '../components/Comparison';
import Accordion from '../components/Accordion';
import Tabs from '../components/Tabs';
import Marquee from '../components/Marquee';
import CodeWindow from '../components/CodeWindow';
import Globe from '../components/Globe';
import VisualDashboard from '../components/VisualDashboard';
import BrowserFrame from '../components/BrowserFrame';
import { BarChart, LineChart, DonutChart } from '../components/Charts';

import type { SlideData, SlotValue } from './types';
import { isCountUp, isRich, isImage, isSlot } from './types';
import { schemaFor } from './schemas';

/* ── hydrate: valor serializable → lo que el componente espera ── */
function hydrate(v: unknown): unknown {
  if (isSlot(v)) return renderInline(v);
  if (isCountUp(v))
    return <CountUp to={v.to} decimals={v.decimals ?? 0} prefix={v.prefix ?? ''} suffix={v.suffix ?? ''} />;
  if (isRich(v))
    return (
      <>
        {v.pre}
        {v.accent ? <span className="accent-text">{v.accent}</span> : null}
        {v.post}
      </>
    );
  if (isImage(v)) return v.dataUri;
  if (Array.isArray(v)) return v.map(hydrate);
  if (v && typeof v === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, val] of Object.entries(v as Record<string, unknown>)) out[k] = hydrate(val);
    return out;
  }
  return v;
}
function hydrateProps(props: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(props)) out[k] = hydrate(v);
  return out;
}

/* ── helpers de adaptación ── */
const cells = (s: unknown): string[] => String(s ?? '').split('│').map((c) => c.trim());
const numOrUndef = (v: unknown): number | undefined =>
  v === '' || v == null || Number.isNaN(Number(v)) ? undefined : Number(v);
const lines = (s: unknown): string[] =>
  String(s ?? '').split('\n').map((x) => x.trim()).filter(Boolean);
const csvNums = (s: unknown): number[] =>
  String(s ?? '').split(',').map((x) => Number(x.trim())).filter((n) => !Number.isNaN(n));
const parseCmpVal = (s: unknown): (boolean | string)[] =>
  String(s ?? '').split('│').map((x) => {
    const t = x.trim().toLowerCase();
    if (['sí', 'si', 'true', '✓', 'yes'].includes(t)) return true;
    if (['no', 'false', '✗'].includes(t)) return false;
    return x.trim();
  });

/* panel teal detrás de la media de un Split; envuelve cualquier nodo */
function panelWrap(node: ReactNode): ReactNode {
  return (
    <>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(69,162,158,0.08)' }} />
      <div style={{ position: 'relative', width: '100%', padding: 'clamp(14px,2.5vw,36px)' }}>
        {node}
      </div>
    </>
  );
}
/* El visual de un Split viene de su slot (ya hidratado a JSX por hydrate). */
function splitMedia(p: Record<string, unknown>): ReactNode {
  const v = p.media as ReactNode;
  if (!v) return <div style={{ position: 'absolute', inset: 0, background: 'rgba(69,162,158,0.12)' }} />;
  return panelWrap(v);
}

/* ── adaptadores: forma-editor → forma-componente ── */
function adapt(type: string, p: Record<string, unknown>): Record<string, unknown> {
  switch (type) {
    case 'Table':
      return {
        ...p,
        columns: ((p.columns as { label: string }[]) ?? []).map((c) => c.label),
        rows: ((p.rows as { cells: string }[]) ?? []).map((r) => cells(r.cells)),
        highlightCol: numOrUndef(p.highlightCol),
        highlightRow: numOrUndef(p.highlightRow),
      };
    case 'Comparison':
      return {
        cols: ((p.cols as { label: string }[]) ?? []).map((c) => c.label),
        rows: ((p.rows as { label: string; values: string }[]) ?? []).map((r) => ({
          label: r.label,
          values: parseCmpVal(r.values),
        })),
        highlight: numOrUndef(p.highlight) ?? 0,
      };
    case 'LineChart':
      return { points: csvNums(p.points) };
    case 'DonutChart': {
      // decks antiguos guardaban { value, label } sueltos; ahora es lista
      const rows = Array.isArray(p.items)
        ? (p.items as Record<string, unknown>[])
        : [{ value: p.value, label: p.label }];
      return {
        items: rows.map((r) => ({
          value: numOrUndef(r.value) ?? 0,
          label: r.label,
        })),
      };
    }
    case 'Marquee':
      return { items: lines(p.items), duration: numOrUndef(p.duration) ?? 26 };
    case 'CodeWindow':
      return { title: p.title, code: p.code, highlight: csvNums(p.highlight) };
    case 'Contrast':
      return {
        kicker: p.kicker,
        title: p.title,
        left: {
          label: p.leftLabel,
          title: p.leftTitle,
          points: ((p.leftPoints as { text: string }[]) ?? []).map((x) => x.text),
        },
        right: {
          label: p.rightLabel,
          title: p.rightTitle,
          points: ((p.rightPoints as { text: string }[]) ?? []).map((x) => x.text),
        },
      };
    case 'Pricing':
      return {
        ...p,
        tiers: ((p.tiers as Record<string, unknown>[]) ?? []).map((t) => ({
          ...t,
          features: lines(t.features),
          badge: t.badge || undefined,
        })),
      };
    case 'Bento':
      return {
        ...p,
        tiles: ((p.tiles as Record<string, unknown>[]) ?? []).map((t) => ({
          ...t,
          variant: t.variant || undefined,
          img: t.img || undefined,
        })),
      };
    case 'Split':
      return {
        kicker: p.kicker,
        title: p.title,
        body: p.body,
        flip: p.flip,
        media: splitMedia(p),
      };
    case 'BrowserFrame':
      return {
        url: p.url,
        children: (p.media as ReactNode) ?? <VisualDashboard />,
      };
    case 'Tabs':
      return {
        tabs: ((p.tabs as Record<string, unknown>[]) ?? []).map((t) => ({
          label: t.label,
          content: (t.content as ReactNode) ?? null,
        })),
      };
    case 'VisualDashboard':
      return {
        title: p.title,
        sub: p.sub,
        kpis: ((p.kpis as Record<string, unknown>[]) ?? []).map((k) => ({
          l: k.label,
          v: k.value,
          d: k.delta,
        })),
        bars: csvNums(p.bars),
        days: String(p.days ?? '').split(',').map((x) => x.trim()),
      };
    case 'Globe':
      return {
        kicker: p.kicker,
        title: p.title,
        body: p.body,
        flip: p.flip,
        markers: ((p.markers as Record<string, unknown>[]) ?? []).map((m) => ({
          location: [Number(m.lat) || 0, Number(m.lng) || 0],
          label: m.label || undefined,
          value: m.value || undefined,
        })),
        arcs: ((p.arcs as Record<string, unknown>[]) ?? []).map((a) => ({
          from: [Number(a.fromLat) || 0, Number(a.fromLng) || 0],
          to: [Number(a.toLat) || 0, Number(a.toLng) || 0],
        })),
        stats: p.stats,
      };
    default:
      return p;
  }
}

/* cabecera centrada para los bare */
function Heading({ kicker, title }: { kicker?: string; title?: string }) {
  if (!kicker && !title) return null;
  return (
    <>
      {kicker && (
        <div className="kicker" style={{ marginBottom: 10, textAlign: 'center' }}>
          {kicker}
        </div>
      )}
      {title && (
        <h2 className="headline" style={{ textAlign: 'center', marginInline: 'auto', marginBottom: 'clamp(16px,2.5vh,26px)' }}>
          {title}
        </h2>
      )}
    </>
  );
}

type AnyComp = ComponentType<Record<string, unknown>>;
const anyComp = <P,>(C: ComponentType<P>) => C as unknown as AnyComp;

const OWNERS: Record<string, AnyComp> = {
  Cover: anyComp(Cover),
  Section: anyComp(Section),
  Agenda: anyComp(Agenda),
  StatGrid: anyComp(StatGrid),
  BigNumber: anyComp(BigNumber),
  Steps: anyComp(Steps),
  Contrast: anyComp(Contrast),
  Bento: anyComp(Bento),
  Quote: anyComp(Quote),
  Pricing: anyComp(Pricing),
  Team: anyComp(Team),
  Chat: anyComp(Chat),
  Split: anyComp(Split),
  Globe: anyComp(Globe),
};

/* fila de anillos centrada; DonutChart (el componente) pinta uno */
function DonutRow({
  items,
}: {
  items: { value: number; label?: string }[];
}) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        flexWrap: 'wrap',
        gap: 'clamp(24px, 5vw, 64px)',
      }}
    >
      {items.map((d, i) => (
        <DonutChart key={i} value={d.value} label={d.label} />
      ))}
    </div>
  );
}

/* Imagen suelta: bloque propio y, sobre todo, opción dentro de un slot. */
function Picture({ src, alt, contain }: { src?: string; alt?: string; contain?: boolean }) {
  // la clase da al editor un objetivo de clic (ver clickToField.ts)
  if (!src)
    return (
      <div className="qc-image lead" style={{ marginInline: 'auto' }}>
        Sin imagen.
      </div>
    );
  return (
    <div className="qc-image">
      <Shot src={src} alt={alt ?? ''} contain={contain} />
    </div>
  );
}

function Text({ text }: { text?: ReactNode }) {
  return (
    <p className="lead" style={{ marginInline: 'auto' }}>
      {text}
    </p>
  );
}

const BARES: Record<string, AnyComp> = {
  Image: anyComp(Picture),
  Text: anyComp(Text),
  BarChart: anyComp(BarChart),
  LineChart: anyComp(LineChart),
  DonutChart: anyComp(DonutRow),
  Table: anyComp(Table),
  Comparison: anyComp(Comparison),
  Timeline: anyComp(Timeline),
  Accordion: anyComp(Accordion),
  Tabs: anyComp(Tabs),
  Marquee: anyComp(Marquee),
  CodeWindow: anyComp(CodeWindow),
  VisualDashboard: anyComp(VisualDashboard),
  BrowserFrame: anyComp(BrowserFrame),
};

/* Un slot → el componente bare correspondiente, sin envolver en <Slide>.
   Reutiliza tal cual hydrate + adapt + BARES: anidar no necesita otra tubería. */
export function renderInline(v: SlotValue): ReactNode {
  const B = BARES[v.type];
  if (!B) return null;
  return <B {...adapt(v.type, hydrateProps(v.props ?? {}))} />;
}

export function renderSlide(s: SlideData): ReactElement {
  const schema = schemaFor(s.type);
  const props = adapt(s.type, hydrateProps(s.props));
  const opts = s.opts ?? {};
  // revelado por clic: envoltorio sin caja (display:contents), no altera layout
  const wrap = (el: ReactElement) =>
    opts.build ? (
      <AutoBuild nav={opts.nav} notes={opts.notes}>
        {el}
      </AutoBuild>
    ) : (
      el
    );

  if (schema?.family === 'owner' && OWNERS[s.type]) {
    const C = OWNERS[s.type];
    return wrap(<C {...props} {...opts} />);
  }

  const B = BARES[s.type];
  const inner = B ? <B {...props} /> : (
    <div className="lead" style={{ marginInline: 'auto' }}>
      Componente «{s.type}» aún no soportado.
    </div>
  );
  return wrap(
    <Slide center nav={opts.nav} notes={opts.notes}>
      {schema?.heading && <Heading {...(s.heading ?? {})} />}
      <div style={{ maxWidth: 940, marginInline: 'auto', width: '100%' }}>{inner}</div>
    </Slide>
  );
}
