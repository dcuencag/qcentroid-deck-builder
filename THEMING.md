# Tema

**El tema está fijado y no se edita.** Es lo que hace que todos los decks
QCentroid se reconozcan como la misma serie. Si un deck "necesita" otro color,
la respuesta es no.

Dos presets cerrados, ambos en `src/styles/tokens.css`. No hay un tercero.

| Preset | Fondo | Acento | Cuándo |
|---|---|---|---|
| **Claro** (default) | `#ffffff` | teal `#45A29E` | todo, salvo que se pida lo otro |
| **Oscuro** | near-black `#0B0C10` | mint `#66FCF1` | charlas, proyector, sala a oscuras |

## Cambiar a oscuro

Una edición, en `index.html`:

```html
<html lang="es" class="dark">
```

Ya está. Cambian solos: los tokens (`html.dark` en `tokens.css`), el dock, el
`color-scheme` y el logo — `<BrandLogo/>` pinta los dos y CSS oculta el que
sobra. **No** hay que tocar valores a mano ni acordarse de cambiar `<img>`.

## Los 5 colores de marca

| Hex | Nombre | Uso |
|---|---|---|
| `#0B0C10` | Near-black | fondo del tema oscuro |
| `#1F2833` | Dark navy | `--fg` en claro, sombras, hairlines |
| `#C5C6C7` | Cool gray | texto apagado sobre oscuro |
| `#66FCF1` | Bright mint | acento **solo** en oscuro |
| `#45A29E` | Teal | acento en claro; en oscuro, bordes y tags |

Tints, shades y rgba de estos 5: bien. Un **hue nuevo** (morado, rojo, azul
off-brand): no. Si un gráfico necesita más colores, se extiende con tints de
teal y grises neutros.

Mint `#66FCF1` nunca sobre blanco ni sobre `#C5C6C7` — falla contraste. Por eso
no aparece en el preset claro.

## Tipografía

`--font-head` / `--font-body`: Inter. `--font-mono`: IBM Plex Mono. Coincide con
el skill `qcentroid-slides`. Las carga el `@import` de `src/styles/base.css`;
si cambias uno cambia el otro o la fuente cae en silencio.

> Se cargan de Google Fonts: sin internet el deck sale con la sans del sistema.

## Por qué está bloqueado

El skill upstream (`.bolt/skills/slides/SKILL.md`) manda derivar el tema de la
marca del cliente (su Step 0) y ofrece nueve "theme families" (su Step 2).
**Ambas cosas están anuladas** por el wrapper del skill. La marca del deck es
siempre QCentroid, aunque el deck sea *para* un cliente; los logos del cliente
van como contenido.

Fuente de verdad de la marca:
`/Users/daniel/QCentroid/SkillPresentations/qcentroid-slides/QCENTROID_BRAND.md`
