import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

/* Dos salidas:
     npm run build         → dist/ normal (varios ficheros), para hosting.
     npm run build:single  → dist-single/index.html, UN fichero con el deck
                             entero: JS, CSS e imágenes como data: URI.
                             Se abre a doble clic y se manda por correo.

   El modo single sube assetsInlineLimit para que las imágenes entren como
   base64 en vez de quedarse fuera como ficheros sueltos. Esto SOLO funciona
   con imágenes importadas (`import x from './brand/x.png'`); las servidas por
   ruta absoluta desde public/ se quedarían fuera y el HTML suelto saldría con
   los huecos vacíos. Por eso esta plantilla no tiene public/. */
export default defineConfig(({ mode }) => {
  const single = mode === 'single';
  return {
    plugins: [react(), ...(single ? [viteSingleFile()] : [])],
    /* Sin esto, `vite dev` escanea también dist-single/index.html (el bundle ya
       construido) buscando dependencias y peta. Solo index.html es entrada. */
    optimizeDeps: { entries: ['index.html'] },
    build: single
      ? {
          outDir: 'dist-single',
          assetsInlineLimit: 100 * 1024 * 1024, // 100 MB: inlinea todas las imágenes
          cssCodeSplit: false,
        }
      : {},
  };
});
