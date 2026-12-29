// Dossier y preescucha del disco para prensa: cheto.tech/<slug>/
// La página no está linkeada desde el sitio y no se indexa. Ver "Prensa" en el README.

module.exports = {
    // URL de la página (cheto.tech/<slug>/). Es pública (el repo también): lo que protege el audio es la clave del link.
    slug: 'prensa',

    disco: 'Lo que hay debajo',
    fecha: '2027-04-01',     // salida del disco completo (con el último single), AAAA-MM-DD. Vacío = "Próximamente"

    // Audio: los mp3 NO van en el repo (es público). Se suben a un hosting aparte, dentro de una carpeta con
    // nombre secreto (la "clave"), y el link que se manda a prensa la lleva después del #:
    //   cheto.tech/<slug>/#<clave>   →   el audio se pide a  <audioBase><clave>/<archivo>
    // Lo que va después del # nunca llega a ningún servidor ni queda en el repo.
    // Vacío: con `npm start` usa los mp3 de prensa-audio/ (carpeta local, ignorada por git); publicada, no suena.
    audioBase: 'https://media.cheto-management.workers.dev/', // Cloudflare (Workers, archivos estáticos)

    contacto: 'cheto.management@gmail.com',

    // Tracklist, en orden. `single`: el .md de singles/ del que salen el arte, el color y la fecha de salida,
    // y la letra sincronizada (singles/<single>.lrc, mismo formato que la preescucha de los singles,
    // con los tiempos del master). `inicio`: segundo en el que arranca la reproducción (para saltear el silencio del
    // principio sin editar el archivo; la letra y el tiempo que se muestra siguen siendo los del master).
    temas: [
        { titulo: 'Bien chill', single: 'bien-chill', audio: 'bien-chill.mp3', duracion: '2:57', inicio: 4.2 },
        { titulo: 'El sistema', single: 'el-sistema', audio: 'el-sistema.mp3', duracion: '3:54' },
        { titulo: 'Factos', single: 'factos', audio: 'factos.mp3', duracion: '1:53' },
        { titulo: 'Frecuencia', single: 'whats', audio: 'frecuencia.mp3', duracion: '3:44' },
        { titulo: 'Una pieza del rompecabezas', single: 'una-pieza-del-rompecabezas', audio: 'una-pieza-del-rompecabezas.mp3', duracion: '2:31' },
        { titulo: 'Lo que hay debajo', single: 'lo-que-hay-debajo', audio: 'lo-que-hay-debajo.mp3', duracion: '3:07', inicio: 2.9 },
        { titulo: 'Fuera de mis ideas', single: 'una-que-me-cueste', audio: 'fuera-de-mis-ideas.mp3', duracion: '2:42' },
        { titulo: 'Electronacimiento', single: 'electronacimiento', audio: 'electronacimiento.mp3', duracion: '3:06' },
    ],

    // Video de fondo (en static/): uno apaisado para computadoras y uno vertical para celulares, sin audio.
    // El poster se ve mientras carga y si la persona pidió menos animaciones. Vacío = fondo con el arte del tema.
    videoFondo: {
        desktop: 'videos/prensa-desktop.mp4',      // "17 - Lo que hay debajo", rotado 90° antihorario, 1600x900
        desktopPoster: 'img/prensa/video-desktop.jpg',
        mobile: 'videos/prensa-mobile.mp4',        // "16 - Lo que hay debajo", 720x1280
        mobilePoster: 'img/prensa/video-mobile.jpg',
    },

    // 03 — Highlights: un video vertical de unos 30 s por canción, en el orden de `temas`. `video` y `poster` dentro de
    // static/ (ej. 'videos/highlights/bien-chill.mp4'). Sin video, la miniatura muestra el arte y queda deshabilitada.
    highlights: [
        { video: 'videos/highlights/bien-chill.mp4', poster: 'img/prensa/hl-bien-chill.jpg' }, // Bien chill
        { video: 'videos/highlights/el-sistema.mp4', poster: 'img/prensa/hl-el-sistema.jpg' }, // El sistema
        { video: 'videos/highlights/factos.mp4', poster: 'img/prensa/hl-factos.jpg' }, // Factos
        { video: 'videos/highlights/frecuencia.mp4', poster: 'img/prensa/hl-frecuencia.jpg' }, // Frecuencia
        { video: 'videos/highlights/una-pieza-del-rompecabezas.mp4', poster: 'img/prensa/hl-una-pieza-del-rompecabezas.jpg' }, // Una pieza del rompecabezas
        { video: 'videos/highlights/lo-que-hay-debajo.mp4', poster: 'img/prensa/hl-lo-que-hay-debajo.jpg' }, // Lo que hay debajo
        { video: 'videos/highlights/fuera-de-mis-ideas.mp4', poster: 'img/prensa/hl-fuera-de-mis-ideas.jpg' }, // Fuera de mis ideas
        { video: 'videos/highlights/electronacimiento.mp4', poster: 'img/prensa/hl-electronacimiento.jpg' }, // Electronacimiento
    ],

    // 05 — En vivo
    fotoEnVivo: { src: 'img/prensa/en-vivo.jpg', alt: 'Cheto en vivo, con el público adelante' },
    riderUrl: '',            // link al rider técnico (vacío = no se muestra el botón)
};
