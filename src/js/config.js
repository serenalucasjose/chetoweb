// Contenido editable de la landing.
// Un link vacío ('') deshabilita ese elemento y muestra "Próximamente" / "Pronto".

export default {
    // Look
    palette: 'violeta',      // degradé al pasar el mouse por links: 'violeta' | 'fuego' | 'noche' | 'ninguno'
    overlay: .65,            // opacidad de ese degradé (0 a 1)
    effects: 'suave',        // intensidad del ruido de TV (grano/scanlines): 'suave' | 'medio' | 'fuerte'
    glitch: true,            // glitch periódico sobre el logo

    // Modo 3D (easter egg): un clic en el logo cambia los videos por el gaussian splat.
    splatEasterEgg: true,
    // Generados con SHARP desde 1ST FULL.jpg, con las capas duplicadas fusionadas y en formato SOG
    splatUrl: 'splat/cheto-full.sog',            // desktop: 798 mil gaussianas, 6,8 MB
    splatUrlMobile: 'splat/cheto-mobile.sog',    // pantallas táctiles: 350 mil, 3,2 MB
    splatUrlLite: 'splat/cheto-mobile-lite.sog', // si en mobile no alcanza bajando la resolución: 200 mil
    faceTracking: false,     // apagado: true vuelve a mostrar en computadoras el botón "Cámara" (sigue la cara por webcam)
    faceParallax: 6,         // amplitud de ese movimiento (más = más exagerado)
    mobileParallax: 3.2,     // celulares: amplitud del vaivén y de la inclinación (desktop con mouse: 1,2)
    tiltControl: true,       // celulares y tablets: el giroscopio mueve la cámara (en iPhone pide permiso). Sin él, vaivén automático

    // Video de fondo
    videoLayout: 'triptych', // 'single' (1 video 16:9) | 'triptych' (3 videos 9:16)
    videos: [                // en mobile se muestra solo el del medio
        'videos/cheto-green.mp4',
        'videos/cheto-purple.mp4',
        'videos/cheto-yellow.mp4',
    ],

    // Disco
    albumArt: 'img/lo-que-hay-debajo.webp',
    albumBgVideo: 'videos/album-bg-blur.mp4',        // video de fondo del hover (chico, ya difuminado y estirado a 16:9)
    albumArtBlur: 'img/lo-que-hay-debajo-blur.webp', // versión chica ya difuminada para el fondo del hover ('' = difuminar en vivo, más pesado)
    albumUrl: '',            // link de Spotify del disco (todavía no está)

    // Links
    dateUrl: '',             // entradas de la próxima fecha (todavía no está)
    presskitUrl: 'files/Cheto-Dossier.pdf',
    youtubeUrl: 'https://www.youtube.com/watch?v=ZG6v9lF_ZWk',
    spotifyUrl: 'https://spotify.link/yBlo0vKQHJb',
    instagramUrl: 'https://www.instagram.com/chetomusica',

    // Remix: mientras stemsUrl esté vacío, el botón Remix queda deshabilitado.
    stemsUrl: '',
    tracks: [                // completar bpm, key, vox y back cuando estén los stems
        { title: 'Lo que hay debajo', vox: '', back: '' },
        { title: 'Electronacimiento', vox: '', back: '' },
        { title: 'El sistema', vox: '', back: '' },
        { title: 'Whats', vox: '', back: '' },
        { title: 'Una que me cueste', vox: '', back: '' },
        { title: 'Una pieza del rompecabezas', vox: '', back: '' },
        { title: 'Factos', vox: '', back: '' },
        { title: 'Bien chill', vox: '', back: '' },
    ],
};
