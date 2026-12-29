# Cheto — web oficial

Landing de [cheto.tech](https://cheto.tech), publicada con GitHub Pages desde la rama `gh-pages`.

## Desarrollo

```bash
npm install
npm start        # servidor local con recarga (http://localhost:8080)
npm run build    # compila en dist/
```

Requisitos: Node 18 o más nuevo. Para achicar el arte de los singles, `sips` (viene con macOS) o ImageMagick.

Los cambios en `src/` se recargan solos. Los cambios en `singles/*.md` o en `webpack.config.js` se leen al arrancar:
hay que cortar y volver a correr `npm start`.

## Qué se edita dónde

- **Textos** (fecha, título del disco, descripción del remix): `src/index.html`
- **Links, videos, arte de tapa, presskit, paleta, efectos y stems**: `src/js/config.js`
  - Un link vacío (`''`) deshabilita ese elemento y muestra "Próximamente".
- **Singles** (título, fecha, arte, color, links de tiendas): `singles/<slug>.md` (ver más abajo).
- **Archivos estáticos** (imágenes, videos, PDF, `CNAME`): `static/`, se copian tal cual al build.
- **Estilos**: `src/scss/style.scss`

## Home

Todo se ajusta en `src/js/config.js`:

- **Fondo**: `videoLayout: 'triptych'` muestra tres videos verticales (9:16) uno al lado del otro, con un leve
  parallax al mover el mouse; en mobile se ve solo el del medio. `'single'` usa un solo video apaisado (16:9).
  Los archivos van en `static/videos/` y se listan en `videos`.
- **Hover**: al pasar el mouse por un link o botón aparece el degradé de color de `palette`
  (`violeta`, `fuego`, `noche` o `ninguno`), con la opacidad de `overlay`.
- **Textura**: grano y scanlines tipo TV con la intensidad de `effects` (`suave`, `medio`, `fuerte`).
- **Logo**: `glitch: true` hace un glitch cada 3,5 a 8 segundos (se frena mientras hay un hover).
- **Tarjeta de abajo a la derecha**: muestra el último single que ya salió y lleva a su landing. Si todavía no salió
  ninguno, muestra el próximo con su fecha ("Próximo single · 22 dic"). Cambia sola el día de salida
  (hora Argentina), sin volver a deployar. Para ver cómo queda otro día: `?hoy=2027-01-10` al final de la URL.
  Al pasar el mouse, el fondo se llena con el arte difuminado.
  - Si no hubiera ningún single publicado, vuelve a mostrar el disco: `albumArt`, `albumArtBlur`,
    `albumBgVideo` (video del hover) y `albumUrl`.
- **Próxima fecha**: `dateUrl` (vacío = "Próximamente"). El texto está en `src/index.html`.
- **Presskit**: `presskitUrl`, se descarga como `Cheto-Dossier.pdf` (el archivo está en `static/files/`).
- **Redes**: `youtubeUrl`, `spotifyUrl`, `instagramUrl` (los usan también las landings de singles).

### Remix

El botón Remix abre un modal con los stems de cada tema del disco para descargar.

- Queda deshabilitado ("Pronto") mientras `stemsUrl` esté vacío. Con valor, el modal muestra además
  un link para bajar todo junto.
- Los temas salen de `tracks`: cada uno con `title`, `vox` (link a las voces) y `back` (backing track).
  Opcionalmente `bpm` y `key`, que se muestran debajo del título. Un link vacío deja ese botón deshabilitado.
- El texto del modal está en `src/index.html`. Se cierra con la ×, Escape o un clic fuera del panel.

## Landings de singles

Cada tema tiene su página en `cheto.tech/<slug>/` (por ejemplo `cheto.tech/bien-chill/`),
pensada para las campañas: arte, links a las tiendas y códigos de trackeo.

1. Poner el arte (jpg cuadrado, cualquier tamaño) en `artes-singles/`.
2. Copiar `singles/_plantilla.md` como `singles/<slug>.md` y completar título, fecha, arte, color y links.
   El nombre del archivo es la URL.
3. `npm run build` (o `npm run deploy`). El build achica el arte a `static/img/singles/` (eso se commitea)
   y genera `dist/<slug>/index.html`.

- **Fecha**: antes del día de salida la landing muestra cuenta regresiva (y el botón de pre-save si hay link);
  desde las 00:00 (hora Argentina) de `fecha` muestra los links de las tiendas, sin volver a deployar.
  Para ver cómo queda cada estado: `?preview=soon`, `?preview=listen` (preescucha) o `?preview=out` al final de la URL.
- **Preescucha**: con `preescucha: <archivo>.mp3` en el `.md` (el audio va en `preescuchas/`), los 3 días antes de la
  fecha (`preescucha_dias` para cambiarlo) la landing muestra un reproductor con la cuenta regresiva. El día de salida
  desaparece sola y en su lugar quedan los links de las tiendas (Spotify primero). Para probarla: `?preview=listen`.
  - **Volumen**: arranca al 60% y cada navegador recuerda el que eligió. En iPhone y iPad no hay control (el volumen
    va por los botones del teléfono).
  - **Letra en tiempo real**: `singles/<slug>.lrc`, una línea por verso con el momento en que empieza:
    `[01:33.45] Justo con vos quiero hablar,`. Una línea con solo el tiempo apaga la letra (partes instrumentales).
    Un clic en un verso salta a ese momento. Sin tiempos, la letra se muestra fija.
  - El audio se publica en `cheto.tech/<slug>/preescucha.mp3` desde el deploy: **el repo es público**, así que el
    archivo conviene commitearlo y deployarlo recién cuando arranca la preescucha. Los deploys hechos después de la
    fecha ya no lo publican. Conviene un mp3 de 160 kbps (unos 3,5 MB):
    `ffmpeg -i master.wav -map_metadata -1 -b:a 160k preescuchas/<slug>.mp3`.
  - Mide `cheto_click` con destino `preescucha` (primer play) y `preescucha-completa` (la escuchó hasta el final).
- **Links**: un link vacío no se muestra. Se pueden cargar antes de la fecha y quedan ocultos hasta el día.
- **Ocultar una landing**: `publicado: false` en su `.md` (tampoco aparece en la tarjeta de la home).
- **Opcionales del `.md`**: `hora` (si sale a otra hora que las 00:00), `subtitulo` (aparece debajo del título,
  ej. "feat. Alguien"), `descripcion` (para buscadores y al compartir el link), `slug` (si la URL tiene que ser
  distinta del nombre del archivo) y texto debajo del `---` final, con **negrita**, *cursiva* y [links](https://cheto.tech).
- **Arte**: los originales de `artes-singles/` no se suben al repo (son pesados); se commitean las versiones
  achicadas de `static/img/singles/` (`<slug>.jpg` de 1200 px y `<slug>-sm.jpg` para el fondo). Solo se
  regeneran si el original es más nuevo. Si falta el arte, la landing sale igual, sin imagen.
- **Volver a la home**: la landing funciona como un modal. En desktop, un clic en el fondo (fuera del arte, del texto y de
  los links) o Escape vuelve a la home, igual que el símbolo y el botón "cheto.tech". En mobile el fondo no hace
  nada (se toca sin querer): en lugar del botón "cheto.tech" hay una × que vuelve a la home.
- **Trackeo**: lo que se pegue en `singles/_tracking.html` (GTM, GA4, Meta Pixel) va en el `<head>` de todas
  las landings. Cada clic a una tienda o red manda el evento `cheto_click` con `{ single, destino, fase }`
  (a `dataLayer`, `gtag` y `fbq`, según lo que esté instalado).
  Los parámetros de campaña de la visita (`utm_*`, `fbclid`, `gclid`, `ttclid`) se pasan al link de la home.
- **Diseño**: `src/single.html` (estructura), `src/scss/single.scss` (estilos), `src/js/single.js`.
  Los colores y breakpoints compartidos con la home están en `src/scss/_tokens.scss`.

## Prensa (dossier + preescucha del disco)

`cheto.tech/prensa/`: página para mandar a periodistas. No está linkeada desde el sitio y tiene `noindex`. Sigue la estructura y
los textos del documento "Cheto_Dossier_Estructura_y_textos_2027_v2" (carpeta Marketing del disco), en seis
secciones (sin numerar): Cheto · Lo que hay debajo (portada, año y textos, con el reproductor continuo de los 8 temas y la letra
sincronizada) · Highlights (un video vertical por canción) · La banda · En vivo
(foto de show y rider) · Booking & contacto. Los textos están en `src/prensa.html`.

- **Config**: `prensa/config.js`: URL (`slug`), fecha de salida del disco (`fecha`, vacía = sin fecha),
  tracklist en orden, highlights, foto en vivo, rider y contacto.
- **Videos** (los highlights del dossier): `highlights` en el config, uno por tema en el mismo orden: `video` y `poster` dentro de `static/`
  (ej. `videos/highlights/bien-chill.mp4`). Van en el repo (son públicos). Carrusel horizontal de videos grandes (en celular, uno por pantalla, deslizando; en desktop, con flechas). Un clic reproduce el video en la misma
  miniatura y pausa el disco. Sin video, la miniatura muestra el arte del tema y queda deshabilitada.
  Hoy son los videos 3, 8 (sin glitch), 13, 22, 19, 16, 20 y 5 de la carpeta Videos del disco, enteros, a 720x1280:
  `ffmpeg -i "3 - Bien Chill.mp4" -vf scale=720:1280 -c:v libx264 -preset slow -crf 25 -c:a aac -b:a 128k -movflags +faststart static/videos/highlights/bien-chill.mp4`
  (poster: un cuadro del segundo 1,5 a 540x960 en `static/img/prensa/hl-<tema>.jpg`).
- **Accesos**: la primera pantalla tiene "Nuevo disco" (baja a la sección del disco, donde está el botón
  "Iniciar preescucha": arranca desde el tema 1 y baja hasta el reproductor; en celular lo abre con la letra), "Videos", "La banda", "En vivo" y
  "Contacto". Cuando la primera pantalla queda atrás aparece abajo a la derecha el botón "Inicio", que vuelve arriba.
- **Avisos del reproductor**: si el navegador frena el play o un tema falla, se muestra un aviso dentro del
  reproductor. Si un tema no se puede bajar entero, se reproduce directo del hosting.
- **Reproductor en celular**: la barra fija de abajo aparece al llegar a la lista de temas, o al dar play.
- **Fechas**: solo al lado de cada single, en la lista y en el reproductor ("Single · 7 ene 2027", sacada del `.md`
  del single). Los que ya salieron (según el reloj de quien abre la página) dicen "Ya disponible en Spotify".
- **Portada**: `static/img/prensa/portada.jpg`, la versión con logo ("1ST 1x1 logo1.jpg" del arte del disco).
- **Links directos** (para el PDF del dossier): `cheto.tech/prensa/?video=<tema>#<clave>` baja a Videos con ese video
  al frente y resaltado (`<tema>` = nombre del mp3 sin `.mp3`, ej. `factos`); `?ir=escuchar|videos|banda|en-vivo|contacto`
  baja a esa sección.
- **En vivo**: `fotoEnVivo` y `riderUrl` (vacío = sin botón de rider). La foto es ChetoFotosMod.png recortada abajo
  para sacar la marca de agua. Diseño: `src/prensa.html`, `src/scss/prensa.scss`,
  `src/js/prensa.js`; los datos los junta `scripts/prensa.js`.
- **Silencio inicial**: `inicio` en un tema del config hace que la reproducción arranque en ese segundo (Bien chill
  y Lo que hay debajo tienen 3-4 s de silencio). No edita el archivo: la letra y el tiempo que se muestra siguen
  siendo los del master, y "anterior" vuelve a ese punto.
- **Por tema**: el arte, el color y la fecha de single salen de `singles/<single>.md` (también de los que tienen
  `publicado: false`). El título del disco puede ser distinto del del single (por ejemplo, "Frecuencia" usa `whats.md`).
- **Letra**: `singles/<single>.lrc`, mismo formato que la preescucha de los singles, con los tiempos del master.
  Sin `.lrc` el tema muestra "letra próximamente".
- **Audio**: los mp3 **no van al repo** (es público, y `gh-pages` también). Se suben a un hosting aparte
  (Cloudflare R2, Bunny, un bucket, etc.) dentro de una carpeta con nombre difícil de adivinar (la *clave*), y en
  `audioBase` va la URL del hosting con `/` al final. El link que se manda a prensa lleva la clave después del `#`:
  `cheto.tech/<slug>/#<clave>` → el audio se pide a `<audioBase><clave>/<archivo>`. Lo que va después del `#` no
  llega a ningún servidor ni queda en el repo. El navegador guarda la clave, por si se abre después sin el `#`. La clave tiene que tener 16 letras o números como mínimo: un `#` que no tenga esa forma (por ejemplo `#escuchar`) se ignora y se usa la guardada. Lo que se cuele alrededor al copiar el link (asteriscos, un punto) no molesta.
  El hosting tiene que servir los archivos por HTTPS y con CORS abierto (`Access-Control-Allow-Origin`): la página baja cada tema entero con `fetch` y lo
  reproduce desde la memoria, porque Cloudflare no responde pedidos por partes (Range) y sin eso la barra no deja saltar
  a otro momento. Sin clave, la página se ve pero el reproductor queda deshabilitado con un aviso.
- **Probar en local**: los mp3 van en `prensa-audio/` (ignorada por git) con los nombres de `audio` en el config.
  Si esa carpeta existe, `npm start` siempre usa esos mp3, sin clave: `http://localhost:8080/<slug>/` (o la IP de la
  compu en el celular, en el mismo wifi). Para probar con el hosting y la clave: `PRENSA_REMOTO=1 npm start`. Un build de producción
  con `audioBase` vacío avisa en la consola y la página publicada no tiene audio.
  `ffmpeg -i master.wav -map_metadata -1 -b:a 160k prensa-audio/<tema>.mp3`
- **Subir el audio**: `prensa-subir/<clave>/` (también ignorada por git) tiene los mp3 dentro de la carpeta con la clave,
  listos para subir tal cual al hosting. La clave es el nombre de esa carpeta: no la commitees ni la pegues en el repo.
  Hosting actual: Cloudflare (Workers & Pages → "Upload your static files", proyecto `media`). Se arrastra la carpeta
  `prensa-subir` entera; el `index.html` de la raíz evita que Cloudflare tome la carpeta de la clave como raíz
  (sin él, los mp3 quedan en `media…/factos.mp3`, sin clave). El `_headers` da el permiso CORS que necesita la página.
  Cada subida reemplaza a la anterior.
- **Video de fondo**: `videoFondo` en el config: uno apaisado para computadoras (`static/videos/prensa-desktop.mp4`,
  sacado de "17 - Lo que hay debajo" rotado 90° antihorario) y uno vertical para celulares (`prensa-mobile.mp4`, de
  "16 - Lo que hay debajo"), sin audio. Con "reducir movimiento"
  o ahorro de datos se ve solo el poster (`static/img/prensa/video-*.jpg`). Para regenerarlos:
  `ffmpeg -i "17 - ….mp4" -vf "transpose=2,scale=1280:720,hqdn3d=2:2:8:8" -an -c:v libx264 -preset slower -b:v 850k -movflags +faststart static/videos/prensa-desktop.mp4`
  en dos pasadas (`-pass 1` y `-pass 2`); el vertical sin `transpose`, con `scale=720:1280` y `-b:v 560k`. Quedan en
  unos 3,4 y 2,3 MB: con el efecto encima no hace falta más calidad. El `hqdn3d` limpia el grano del original. El video se ve oscurecido y
  teñido con el color del tema que suena, con viñeta, scanlines y grano.
- **Reproductor**: al terminar un tema sigue con el próximo; barra espaciadora para pausar, flechas para adelantar en la
  barra, controles en la pantalla bloqueada y un clic en un verso salta a ese momento. En mobile es una barra fija
  abajo; al tocarla se abre a pantalla completa con la letra (se cierra con la flecha o con el "atrás" del teléfono).

## Modo 3D (easter egg)

Un clic en el símbolo de la banda (arriba a la izquierda) cambia los videos por un
gaussian splat del edificio con parallax 3D. En computadoras sigue el mouse; en celulares y tablets, el giroscopio
del teléfono.
Otro clic vuelve a los videos.

- El símbolo late para invitar al clic hasta que el visitante descubre el modo 3D; después se calma en ese
  navegador (`localStorage`: `cheto-modo-3d-visto`).
- Al entrar se abre un modal que explica cómo moverse. Mientras está abierto
  la escena se congela.
- La descarga del visor y del splat se adelanta al pasar el mouse o tocar el símbolo. Si en 45 segundos no
  cargó o falla, vuelve a los videos y el modal avisa que se puede reintentar.

- Splats (`static/splat/`), generados con [SHARP](https://github.com/apple-aiml-research/ml-sharp)
  desde `1ST FULL.jpg`. SHARP crea dos capas por píxel que casi siempre coinciden: se fusionan
  los pares duplicados y se exporta a SOG con `@playcanvas/splat-transform`.
  - `cheto-full.sog`: desktop, 798 mil gaussianas (6,8 MB).
  - `cheto-mobile.sog`: pantallas táctiles, 350 mil (3,2 MB, `--decimate-adaptive`).
  - `cheto-mobile-lite.sog`: 200 mil (1,8 MB), si en mobile no alcanza bajando la resolución: cambia sola
    cuando va lenta. Si el teléfono se queda sin memoria, ese navegador queda marcado y la próxima vez carga
    directo la liviana (`localStorage`: `cheto-modo-3d-liviano`).
- Rendimiento: cada gaussiana se dibuja hasta 2,0 desvíos en desktop y 1,8 en mobile (Spark usa 2,83),
  la resolución interna se adapta sola a la fluidez, no se redibuja con la cámara quieta y la
  escena se congela con el modal abierto.
- Movimiento: mouse en desktop. En celulares y tablets, al tocar "Entrar" en el modal se activa el giroscopio
  (en iPhone pide permiso). Sin permiso o sin sensor, la escena hace un vaivén automático.
- Seguir la cara por webcam (MediaPipe) está apagado: `faceTracking: true` en `src/js/config.js` vuelve a mostrar
  el botón "Cámara" en computadoras. En celulares nunca se ofrece.
- Pruebas: `?splat=full|mobile|lite|<archivo>`, `?dpr=`, `?fps=` (0 = sin tope) y `?std=` fuerzan versión y calidad.
- Visor: [Spark](https://sparkjs.dev) (`src/js/splat-bg.js`). Cara: MediaPipe (`src/js/face-track.js`).
  El runtime de MediaPipe y el modelo (`static/models/blaze_face_short_range.tflite`) se sirven desde el propio
  sitio; el video de la cámara no sale del navegador.
- El modo 3D se activa/desactiva con `splatEasterEgg` en `src/js/config.js`.

## Publicar

```bash
npm run deploy
```

Siempre con este comando (no subir `dist/` ni `gh-pages` a mano): compila en `dist/` y lo sube a la rama `gh-pages`.
El commit de deploy lleva el hash de `main`, así que conviene commitear antes de deployar. El dominio sale de `static/CNAME`;
no hace falta recrearlo a mano en GitHub después de cada deploy.

`dist/` no se versiona en `main`: se genera en cada build.
