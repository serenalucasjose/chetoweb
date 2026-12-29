// Página de prensa (dossier + preescucha del disco): junta prensa/config.js con los datos de cada single
// (arte, color, fecha) y la letra sincronizada de singles/<single>.lrc. La usa webpack.config.js.

const fs = require('fs');
const path = require('path');
const { loadSingles, parseLyrics } = require('./singles.js');

const ROOT = path.resolve(__dirname, '..');
const MESES_LARGO = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const largo = iso => {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
    return m ? `${Number(m[3])} de ${MESES_LARGO[Number(m[2]) - 1]} de ${m[1]}` : '';
};

function loadPrensa(dev) {
    const file = path.join(ROOT, 'prensa', 'config.js');
    if (!fs.existsSync(file)) return null;
    delete require.cache[require.resolve(file)];
    const cfg = require(file);
    if (!/^[a-z0-9-]+$/.test(cfg.slug || '')) throw new Error('prensa/config.js: "slug" solo puede tener minúsculas, números y guiones');

    // Todos los singles, también los que tienen publicado: false (el disco los incluye igual)
    const singles = Object.fromEntries(loadSingles({ all: true }).map(s => [s.slug, s]));

    const temas = cfg.temas.map((t, i) => {
        const s = singles[t.single];
        if (!s) throw new Error(`prensa/config.js: no encuentro singles/${t.single}.md (tema "${t.titulo}")`);
        const lyrics = parseLyrics(path.join(ROOT, 'singles', `${t.single}.lrc`));
        return {
            n: String(i + 1).padStart(2, '0'),
            title: t.titulo,
            audio: t.audio,
            duration: t.duracion || '',
            start: Number(t.inicio) || 0,
            color: s.color,
            art: s.art,
            artSmall: s.artSmall,
            single: s.date.short, // "22 dic 2026"
            singleIso: s.date.iso,
            lyrics,
            synced: lyrics.some(l => l.t !== null),
        };
    });

    let fecha = '';
    if (cfg.fecha) {
        const m = String(cfg.fecha).match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (!m) throw new Error('prensa/config.js: "fecha" tiene que ser AAAA-MM-DD');
        fecha = `${Number(m[3])} de ${MESES_LARGO[Number(m[2]) - 1]} de ${m[1]}`;
    }

    // En `npm start` el audio sale de prensa-audio/ (servida solo por el servidor local), sin clave: así se prueba
    // desde el celular con la IP de la compu sin pasar el link con la clave. PRENSA_REMOTO=1 npm start usa el hosting.
    const local = dev && (!cfg.audioBase || !process.env.PRENSA_REMOTO) && fs.existsSync(path.join(ROOT, 'prensa-audio'));
    const audioBase = local ? '/prensa-audio/' : (cfg.audioBase || '');
    if (!audioBase) console.warn('[prensa] audioBase está vacío: la página publicada no va a tener audio');

    const highlights = temas.map((t, i) => {
        const h = (cfg.highlights || [])[i] || {};
        // slug para los links directos (?video=<slug>): el nombre del archivo de audio, sin .mp3
        const slug = path.basename(t.audio || '', path.extname(t.audio || ''));
        return { title: t.title, slug, color: t.color, art: t.art, video: h.video || '', poster: h.poster || '' };
    });

    return {
        ...cfg,
        temas,
        highlights,
        fechaLarga: fecha,
        primerSingle: largo(temas.map(t => t.singleIso).sort()[0]), // "22 de diciembre de 2026"
        audioBase,
        audioKeyed: !local && Boolean(cfg.audioBase), // con hosting propio, el link lleva la clave después del #
    };
}

module.exports = { loadPrensa };
