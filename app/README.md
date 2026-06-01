# Exámenes de Tránsito — App de práctica

App web responsive (mobile-first) para practicar los 10 cuestionarios de la
licencia de conducir. 20 preguntas por examen, corrección al final con
puntuación, aprobado/desaprobado y revisión pregunta por pregunta.

## Contenido

```
app/
├── index.html   ← la aplicación completa (HTML + CSS + JS, sin dependencias)
├── data.js      ← los 10 exámenes (generado por ../build.mjs)
└── README.md
```

No usa frameworks, ni servidor, ni conexión a internet. Todo corre en el navegador.

## Cómo verla en el teléfono / PC

**Opción 1 — abrir directo (más simple):**
Doble clic en `index.html`. Funciona offline.

**Opción 2 — servidor local (recomendado para móvil en la misma red):**
```
npx serve app
```
o
```
cd app && python -m http.server 8000
```
Luego abrí `http://TU-IP:8000` desde el celular.

## Cómo desplegarla en internet (gratis y fácil)

Cualquiera de estas; solo necesitás subir la carpeta `app/`:

- **Netlify Drop** → https://app.netlify.com/drop → arrastrá la carpeta `app/`. Listo.
- **GitHub Pages** → subí `app/` a un repo, activá Pages apuntando a esa carpeta.
- **Vercel / Cloudflare Pages** → "deploy static folder" → seleccioná `app/`.

## Regenerar los datos

Si cambian los archivos `Cuest N/ExamenN.htm` o `Respuestas.txt`:
```
node build.mjs
```
Regenera `app/data.js`.

## Nota sobre las señales (imágenes)

Las preguntas son de texto. Un grupo chico de preguntas del examen original
mostraban una imagen de señal ("Esta señal indica…"):

- En **Cuestionarios 1–4** las imágenes existen pero en el HTML original están
  en una columna lateral sin vínculo directo a cada pregunta.
- En **Cuestionarios 5–10** las imágenes no se guardaron en los archivos fuente.

Por eso la app es de solo texto: las opciones describen el significado y la
respuesta correcta está bien marcada, así el puntaje es siempre correcto.
Se pueden incorporar las imágenes de los Cuestionarios 1–4 más adelante si se desea.
