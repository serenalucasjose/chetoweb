// Landings de singles: lee singles/*.md, prepara el arte y devuelve los datos
// que usa webpack.config.js para generar una página por tema (dist/<slug>/index.html).
//
// Sin dependencias extra: el front matter y el markdown se parsean acá mismo, y el arte
// se achica con `sips` (viene con macOS) o con ImageMagick (`magick` / `convert`).

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const ICONS = require('./store-icons.js');

const ROOT = path.resolve(__dirname, '..');
const SINGLES_DIR = path.join(ROOT, 'singles');
const ARTES_DIR = path.join(ROOT, 'artes-singles');
const OUT_IMG_DIR = path.join(ROOT, 'static', 'img', 'singles'); // se commitea: el build no depende de los originales
const SITE_URL = 'https://cheto.tech';
const TZ_OFFSET = '-03:00'; // hora de Argentina
const RESERVED = ['img', 'videos', 'files', 'splat', 'models', 'mediapipe', 'singles'];

// Tiendas conocidas, en el orden en que se muestran. Cualquier otra clave en `links`
// también se muestra, con el nombre tal cual.
const STORES = {
    spotify: 'Spotify',
    apple_music: 'Apple Music',
    youtube_music: 'YouTube Music',
    youtube: 'YouTube',
    deezer: 'Deezer',
    amazon_music: 'Amazon Music',
    tidal: 'Tidal',
    soundcloud: 'SoundCloud',
    bandcamp: 'Bandcamp',
};

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MESES_LARGO = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/* ---------- Front matter (subconjunto simple de YAML) ---------- */

function parseValue(raw) {
    let v = raw.trim();
    // comentario al final: `clave: valor  # nota` (no corta URLs con #)
    v = v.replace(/(^|\s+)#.*$/, '');
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) return v.slice(1, -1);
    if (v === 'true') return true;
    if (v === 'false') return false;
    return v;
}

function parseFrontMatter(text, file) {
    const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
    if (!m) throw new Error(`${file}: falta el bloque --- ... --- al principio`);
    const data = {};
    let group = null;
    m[1].split(/\r?\n/).forEach((line, i) => {
        if (!line.trim() || line.trim().startsWith('#')) return;
        const kv = line.match(/^(\s*)([\w-]+)\s*:\s*(.*)$/);
        if (!kv) throw new Error(`${file}: no entiendo la línea ${i + 2}: "${line}"`);
        const [, indent, key, rest] = kv;
        if (indent.length && group) data[group][key] = parseValue(rest);
        else if (!rest.trim()) { group = key; data[key] = {}; }
        else { group = null; data[key] = parseValue(rest); }
    });
    return { data, body: m[2] };
}

/* ---------- Markdown mínimo (párrafos, negrita, cursiva, links) ---------- */

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function markdown(md) {
    return md.trim().split(/\n\s*\n/).filter(Boolean).map(p => {
        let h = esc(p.trim()).replace(/\n/g, '<br>');
        h = h.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
        h = h.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
        h = h.replace(/\*([^*]+)\*/g, '<em>$1</em>');
        return `<p>${h}</p>`;
    }).join('\n');
}

/* ---------- Arte ---------- */

function has(cmd) {
    try { execFileSync('which', [cmd], { stdio: 'ignore' }); return true; } catch { return false; }
}

function resize(src, dst, size) {
    if (process.platform === 'darwin' && has('sips')) {
        execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '82', '-Z', String(size), src, '--out', dst], { stdio: 'ignore' });
    } else if (has('magick') || has('convert')) {
        execFileSync(has('magick') ? 'magick' : 'convert', [src, '-resize', `${size}x${size}`, '-strip', '-quality', '82', dst]);
    } else {
        console.warn(`[singles] no encontré sips ni ImageMagick: copio ${path.basename(src)} sin achicar`);
        fs.copyFileSync(src, dst);
    }
}

// Genera <slug>.jpg (1200 px, para la página y para compartir) y <slug>-sm.jpg (fondo difuminado).
// Solo se regenera si el original es más nuevo que lo ya generado.
function prepareArt(single, file) {
    if (!single.arte) return null;
    const src = path.join(ARTES_DIR, single.arte);
    const big = path.join(OUT_IMG_DIR, `${single.slug}.jpg`);
    const small = path.join(OUT_IMG_DIR, `${single.slug}-sm.jpg`);
    const fresh = f => fs.existsSync(f) && (!fs.existsSync(src) || fs.statSync(f).mtimeMs >= fs.statSync(src).mtimeMs);
    if (!fs.existsSync(src) && !fs.existsSync(big)) {
        console.warn(`[singles] ${file}: no encuentro artes-singles/${single.arte}, la landing sale sin arte`);
        return null;
    }
    fs.mkdirSync(OUT_IMG_DIR, { recursive: true });
    if (!fresh(big)) resize(src, big, 1200);
    if (!fresh(small)) resize(src, small, 64);
    return { art: `img/singles/${single.slug}.jpg`, artSmall: `img/singles/${single.slug}-sm.jpg` };
}

/* ---------- Fechas ---------- */

function parseDate(fecha, hora, file) {
    const d = String(fecha || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) throw new Error(`${file}: "fecha" tiene que ser AAAA-MM-DD (por ejemplo 2026-12-22)`);
    const h = String(hora || '00:00').trim();
    if (!/^\d{2}:\d{2}$/.test(h)) throw new Error(`${file}: "hora" tiene que ser HH:MM (por ejemplo 00:00)`);
    const iso = `${d}T${h}:00${TZ_OFFSET}`;
    const [y, mo, da] = d.split('-').map(Number);
    return {
        iso,
        short: `${da} ${MESES[mo - 1]} ${y}`,
        long: `${da} de ${MESES_LARGO[mo - 1]}`,
    };
}

/* ---------- Carga ---------- */

function loadSingles() {
    if (!fs.existsSync(SINGLES_DIR)) return [];
    const tracking = fs.existsSync(path.join(SINGLES_DIR, '_tracking.html'))
        ? fs.readFileSync(path.join(SINGLES_DIR, '_tracking.html'), 'utf8') : '';

    const singles = fs.readdirSync(SINGLES_DIR)
        .filter(f => f.endsWith('.md') && !f.startsWith('_'))
        .map(file => {
            const { data, body } = parseFrontMatter(fs.readFileSync(path.join(SINGLES_DIR, file), 'utf8'), file);
            if (data.publicado === false) return null;
            if (!data.titulo) throw new Error(`singles/${file}: falta "titulo"`);
            const slug = data.slug || file.replace(/\.md$/, '');
            if (!/^[a-z0-9-]+$/.test(slug)) throw new Error(`singles/${file}: el slug "${slug}" solo puede tener minúsculas, números y guiones`);
            if (RESERVED.includes(slug)) throw new Error(`singles/${file}: el slug "${slug}" choca con una carpeta del sitio`);
            const single = { ...data, slug };
            const date = parseDate(data.fecha, data.hora, `singles/${file}`);
            const links = Object.entries(data.links || {});
            const known = Object.keys(STORES);
            const stores = links
                .filter(([k, url]) => url && k !== 'presave')
                .sort(([a], [b]) => (known.indexOf(a) + 1 || 99) - (known.indexOf(b) + 1 || 99))
                .map(([key, url]) => ({ key, url, label: STORES[key] || key.replace(/_/g, ' '), icon: ICONS[key] || ICONS.default }));
            const art = prepareArt(single, `singles/${file}`);
            const description = data.descripcion || `${data.titulo}, el nuevo single de Cheto. Escuchalo en Spotify, YouTube Music y todas las plataformas.`;
            return {
                slug,
                title: data.titulo,
                subtitle: data.subtitulo || '',
                color: data.color || '#A02321',
                date,
                presave: (data.links && data.links.presave) || '',
                stores,
                art: art && art.art,
                artSmall: art && art.artSmall,
                description,
                bodyHtml: markdown(body),
                url: `${SITE_URL}/${slug}/`,
                ogImage: art ? `${SITE_URL}/${art.art}` : `${SITE_URL}/img/og-cheto.jpg`,
                tracking,
            };
        })
        .filter(Boolean)
        .sort((a, b) => a.date.iso.localeCompare(b.date.iso));

    const seen = new Set();
    singles.forEach(s => {
        if (seen.has(s.slug)) throw new Error(`singles: hay dos temas con el slug "${s.slug}"`);
        seen.add(s.slug);
    });
    return singles;
}

module.exports = { loadSingles, esc };
