# Boda de Alexa y Agustín — invitación web animada

Sitio de **una página con 4 pantallas** que el invitado va pasando con un botón:

| Paso | Qué muestra |
|---|---|
| **01 · Presentación** | Pareja abrazada dentro de un corazón al atardecer, los nombres y **“Te invitamos a nuestro día especial”**. Si el link trae el nombre del invitado, aparece *“Para …”*. Pétalos cayendo, luz que sigue al cursor y textos que aparecen uno por uno. |
| **02 · Fotos** | **Carrusel automático** con 23 fotos (se pasan solas cada 5 segundos; también con clic, deslizando el dedo o con las teclas `,` y `.`) y la **música de fondo** sonando. |
| **03 · Lugar, fecha y hora** | 19 · febrero · 2027 · 10:45 am · Registro Civil de Quilmes — Av. Hipólito Yrigoyen 497. Botón **Cómo llegar** a Google Maps y cuenta regresiva. |
| **04 · Agradecimiento** | “Gracias por acompañarnos”, firma de los novios, estrellas y corazón latiendo. Botones para **compartir** y **copiar link**. |

Las transiciones entre pantallas tienen un **barrido con corazón** (wipe), y la barra
inferior muestra el paso actual (`01 / 04` + puntitos).

Los datos (fecha, hora, dirección, mapa y música) salen todos de **`config.js`**.

---

## 1. Dónde subirla para que quede online (GRATIS)

La opción recomendada es **GitHub Pages**. Otras alternativas igual de gratis:
Netlify Drop (arrastrás la carpeta en [app.netlify.com/drop](https://app.netlify.com/drop)),
Vercel o Cloudflare Pages.

### Con GitHub Pages (paso a paso)

1. Creá una cuenta en [github.com](https://github.com).
2. **New repository** → nombre `boda-alexa-agustin` → visibilidad **Public** → Create.
3. En el repo: **Add file → Upload files** → arrastrá **todo el contenido de esta carpeta**
   (incluida la carpeta `assets/`) → **Commit changes**.
4. **Settings → Pages** → *Source*: `Deploy from a branch` → *Branch*: `main` / `/ (root)` → **Save**.
5. En 1–2 minutos queda online en:
   `https://TU-USUARIO.github.io/boda-alexa-agustin/`

### Con Git desde la terminal

```powershell
git init
git add .
git commit -m "Invitación boda Alexa y Agustín"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/boda-alexa-agustin.git
git push -u origin main
```
Después activá Pages como en el paso 4.

### ⚠️ Un cambio obligatorio al publicar (vista previa en WhatsApp)

En `index.html` está:
```html
<meta property="og:image" content="assets/portada.jpg" />
```
Cambialo por la URL completa:
```html
<meta property="og:image" content="https://TU-USUARIO.github.io/boda-alexa-agustin/assets/portada.jpg" />
```
Así, al pegar el link en WhatsApp, aparece la imagen de portada en la vista previa.

---

## 2. Mandar el link por WhatsApp

Link simple:
```
https://TU-USUARIO.github.io/boda-alexa-agustin/
```

Link **personalizado** (aparece *“Para Familia Gómez”* en la portada):
```
https://TU-USUARIO.github.io/boda-alexa-agustin/?para=Familia%20G%C3%B3mez
```

**Truco para mandar a todos con su nombre** (Excel / Google Sheets):
```
="https://TU-USUARIO.github.io/boda-alexa-agustin/?para="&ENCODEURL(A2)
```
Copiá esa columna y pegá cada link en el chat de su invitado.

En la última pantalla hay dos botones: **Compartir invitación** (abre el menú de
compartir del celular o copia el texto) y **Copiar link**.

---

## 3. Música de fondo

- **“Déjame quererte” de Kany García** tiene derechos de autor, así que no se puede
  incluir el audio (ni instrumental) en un sitio público sin una licencia.
- Mientras tanto suena un **instrumental romántico generado en el navegador**
  (`musica.js`, Web Audio API): guitarra acústica en arpegios, bajo, cuerdas, cajón
  y bombo, compuesto para esta invitación. No usa archivos ni tiene derechos.
- Para usar la canción real:
  1. Conseguí un mp3 **con permiso de uso** (o el instrumental autorizado).
  2. Guardalo como `assets/musica.mp3`.
  3. En `config.js` poné: `musica: "assets/musica.mp3"`.
- Los navegadores bloquean el sonido automático: la música arranca con el **primer
  toque/tecla** en la pantalla (en la portada dice *“Tocá la pantalla para escuchar
  la música”*). El botón **Música** (arriba a la derecha) pausa o reanuda.

---

## 4. Cambiar las fotos

Reemplazá los archivos de `assets/` manteniendo el nombre y una orientación vertical
(3:4):

- `portada.jpg` → portada escritorio (también puede ser cuadrada).
- `portada-movil.jpg` → portada vertical para celulares.
- `foto-1.jpg` … `foto-7.jpg` y `recuerdo-01.jpg` … `recuerdo-16.jpg` → las 23 fotos del carrusel.

Las que están ahora son ilustraciones generadas; cuando tengas las fotos reales de
Alexa y Agustín, reemplazalas y listo.

---

## 5. Archivos del proyecto

```
index.html     Las 4 pantallas (presentación, fotos, evento y gracias)
styles.css     Diseño responsive + animaciones (wipe, reveals, carrusel 3D, pétalos)
script.js      Navegación, cuenta regresiva, carrusel, música, invitado y compartir
musica.js      Instrumental generado (Web Audio API)
config.js      Fecha, hora, lugar, dirección, mapa y música
assets/        Portada, portada móvil, fondos y 23 fotos del carrusel
README.md      Esta guía
```

Navegación: botones **Siguiente** / **Volver**, o las flechas ← → del teclado.
También se puede abrir directo una pantalla con `#p2`, `#p3` o `#p4`.

---

## 6. Probarlo en tu PC

```powershell
python -m http.server 8123
# o
npx serve -l 8123
```
Después abrí `http://localhost:8123`.
