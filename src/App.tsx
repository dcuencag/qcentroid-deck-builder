/* Punto de entrada del BUILDER (no es un deck escrito a mano).
   Monta el editor; el deck vive como datos (ver builder/types.ts) y se pinta
   con el renderer. Un fichero guardado trae sus datos en <script id="deck-data">
   → window.__DECK__, que el editor recoge al arrancar. */
import Editor from './builder/Editor';

export default function App() {
  return <Editor />;
}
