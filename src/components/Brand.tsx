/* Piezas de marca QCentroid compartidas por todos los decks.

   Las imágenes se consumen con `import`, NUNCA por ruta absoluta
   ("/assets/x.png"). Motivo: una ruta absoluta necesita servidor y se rompe
   al abrir el HTML suelto; un `import` pasa por el bundler y se incrusta
   como data: URI en `npm run build:single`. Si añades una imagen, impórtala
   igual o desaparecerá del fichero único. */
import type { ReactNode } from 'react';
import logoLight from '../brand/logo-light.png';
import logoDark from '../brand/logo-dark.png';

/* El logo QCentroid, correcto en ambos temas.
   Pinta los dos y deja que CSS oculte el que sobra (regla en base.css), para
   que cambiar a <html class="dark"> no dependa de acordarse de cambiar el
   <img> a mano — que es justo donde se colaba la inconsistencia. */
export function BrandLogo({
  width = 'clamp(170px,20vw,240px)',
  style,
}: {
  width?: string | number;
  style?: React.CSSProperties;
}) {
  /* Ojo: NADA de `display` aquí. Un display inline ganaría a la regla de
     base.css que oculta el logo del tema que no toca, y saldrían los dos. */
  const common: React.CSSProperties = {
    width,
    height: 'auto',
    marginInline: 'auto',
    ...style,
  };
  return (
    <>
      <img className="brand-logo-light" src={logoLight} alt="QCentroid" style={common} />
      <img
        className="brand-logo-dark"
        src={logoDark}
        alt="QCentroid"
        style={common}
        aria-hidden
      />
    </>
  );
}

/* Chip / pill: para enumerar campos, métricas, tags. Usa tokens, así que
   sigue al tema solo. */
export function Tag({ children }: { children: ReactNode }) {
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '4px 10px',
        borderRadius: 999,
        background: 'var(--surface-2)',
        border: '1px solid var(--hair-2)',
        color: 'var(--fg-muted)',
        fontSize: '0.66em',
        fontWeight: 600,
        letterSpacing: '0.01em',
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </span>
  );
}

/* Una captura de pantalla / imagen, con el radius, borde y sombra del tema.
   `contain` la limita a 78vh: úsalo cuando la imagen va sola en la slide
   (una slide NO puede hacer scroll, lo que se sale se pierde). Sin `contain`
   llena el panel de un <Split>. */
export function Shot({
  src,
  alt,
  contain,
}: {
  src: string;
  alt: string;
  contain?: boolean;
}) {
  return (
    <img
      src={src}
      alt={alt}
      loading="eager"
      style={{
        display: 'block',
        width: '100%',
        height: 'auto',
        maxHeight: contain ? '78vh' : undefined,
        objectFit: 'contain',
        borderRadius: 'var(--radius-sm)',
        border: '1px solid var(--hair-2)',
        boxShadow: 'var(--shadow)',
        marginInline: 'auto',
      }}
    />
  );
}
