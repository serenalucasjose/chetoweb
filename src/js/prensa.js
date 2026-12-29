// Página de prensa: dossier + preescucha del disco con letra sincronizada (generada desde prensa/config.js)
import '../scss/prensa.scss';
import config from './config.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const pad = n => String(n).padStart(2, '0');
const fmt = sec => `${Math.floor(sec / 60)}:${pad(Math.floor(sec % 60))}`;

const page = $('#press');
const temas = JSON.parse($('#temas').textContent);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = matchMedia('(max-width: 959.98px)');

/* ---------- Audio: de dónde sale ---------- */

// Con hosting propio (audioBase en prensa/config.js), la clave va en el link después del #:
// cheto.tech/<slug>/#<clave> → <audioBase><clave>/<archivo>. Se guarda en el navegador por si el # se pierde.
const KEY_STORE = 'cheto-prensa-clave';
function audioUrl(file) {
    const base = page.dataset.audioBase;
    if (!base) return '';
    if (!('audioKeyed' in page.dataset)) return base + file;
    // Solo cuenta como clave algo con forma de clave (16+ letras/números, sin espacios): un # de sección
    // ("#escuchar") o cualquier otra cosa no la pisa, y se usa la guardada.
    // (Tolera basura alrededor, como asteriscos o puntos que se cuelan al copiar el link de un mensaje.)
    let key = '';
    try { key = decodeURIComponent(location.hash.slice(1)); } catch { key = location.hash.slice(1); }
    key = (key.match(/[A-Za-z0-9_-]{16,}/) || [''])[0];
    try {
        if (key) localStorage.setItem(KEY_STORE, key);
        else {
            key = localStorage.getItem(KEY_STORE) || '';
            if (!/^[A-Za-z0-9_-]{16,}$/.test(key)) key = ''; // una clave mala guardada antes
        }
    } catch {}
    return key ? `${base}${encodeURIComponent(key)}/${file}` : '';
}

const noAudio = !audioUrl(temas[0].audio);
if (noAudio) {
    page.classList.add('is-locked');
    $('#audio-note').textContent = 'Este link no incluye el acceso al audio. Escribinos y te mandamos el link completo.';
}

/* ---------- Reproductor ---------- */

const audio = $('#audio');
const bar = $('#bar');
const fill = $('#fill');
const miniFill = $('#mini-fill');
const box = $('#lyrics');
const list = $('#lyrics-list');
const stage = $('#stage');
const trackBtns = $$('.track');
let current = -1;
let cues = [];
let lines = [];
let active = -2;
let raf = 0;

function renderLyrics(t) {
    list.innerHTML = '';
    box.classList.toggle('lyrics--static', !t.synced);
    box.classList.toggle('lyrics--empty', !t.lyrics.length);
    t.lyrics.forEach(l => {
        if (l.text) {
            const p = document.createElement('p');
            p.className = 'lyrics__line';
            p.textContent = l.text;
            if (l.t !== null) p.dataset.t = l.t;
            list.append(p);
        } else if (l.t !== null) {
            const gap = document.createElement('span');
            gap.className = 'lyrics__gap';
            gap.dataset.t = l.t;
            gap.hidden = true;
            list.append(gap);
        }
    });
    if (!t.lyrics.length) {
        const p = document.createElement('p');
        p.className = 'lyrics__line lyrics__line--note';
        p.textContent = 'Tema instrumental / letra próximamente.';
        list.append(p);
    }
    cues = $$('[data-t]', list).map(el => ({ el, t: Number(el.dataset.t) }));
    lines = cues.filter(c => c.el.classList.contains('lyrics__line'));
    lines.forEach(c => c.el.addEventListener('click', () => { seek(c.t); if (!intent()) play(); }));
    list.style.transition = 'none';
    list.style.transform = 'translateY(0)';
    box.scrollTop = 0;
    active = -2;
    requestAnimationFrame(() => { list.style.transition = ''; sync(); });
}

// Fondo: cruce suave entre el arte del tema anterior y el nuevo
let bgFront = $('#bg-a');
let bgBack = $('#bg-b');
function setBackground(src) {
    if (bgFront.getAttribute('src') === src) return;
    bgBack.src = src;
    bgBack.classList.add('is-on');
    bgFront.classList.remove('is-on');
    [bgFront, bgBack] = [bgBack, bgFront];
}

// El hosting del audio (Cloudflare) no responde pedidos por partes (Range), y sin eso el navegador no puede saltar a
// otro momento del tema (y Safari puede no reproducirlo). Por eso cada tema se baja entero (unos 3-4 MB) y se
// reproduce desde la memoria; el siguiente se adelanta mientras suena el actual.
const blobs = new Map(); // url → Promise<object URL>
function fetchTrack(url) {
    if (!blobs.has(url)) {
        const p = fetch(url).then(r => {
            if (!r.ok) throw new Error(r.status);
            return r.blob();
        }).then(b => URL.createObjectURL(b));
        p.catch(() => blobs.delete(url));
        blobs.set(url, p);
    }
    return blobs.get(url);
}

// iPhone solo deja reproducir si el play() sale de un toque. Como el tema llega después de bajarse, en el toque
// se reproduce un instante de silencio: el elemento queda habilitado y el play() posterior funciona.
const SILENT = (() => {
    const rate = 44100, n = 2205 * 2, b = new Uint8Array(44 + n), v = new DataView(b.buffer); // 0,05 s, 16 bit, mono
    [[0, 'RIFF'], [8, 'WAVE'], [12, 'fmt '], [36, 'data']].forEach(([o, t]) => [...t].forEach((c, k) => { b[o + k] = c.charCodeAt(0); }));
    v.setUint32(4, 36 + n, true); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    v.setUint32(40, n, true);
    let bin = '';
    for (let k = 0; k < b.length; k += 4096) bin += String.fromCharCode(...b.subarray(k, k + 4096));
    return `data:audio/wav;base64,${btoa(bin)}`;
})();
let unlocked = false;
const isSilent = () => audio.src.startsWith('data:');
function unlock() {
    if (unlocked) return;
    unlocked = true;
    audio.src = SILENT;
    audio.play().catch(() => {});
}

let ready = false;   // el tema actual ya está cargado en el reproductor
let want = false;    // se pidió play mientras se bajaba
let loadId = 0;

// Aviso dentro del reproductor (se ve también en la pantalla de la letra en mobile)
function say(text) {
    const m = $('#stage-msg');
    m.textContent = text || '';
    m.hidden = !text;
}

// Si el navegador frena el play (o falla), se avisa en vez de quedarse callado. Si no puede reproducir el tema
// bajado en memoria (algunos Android), prueba una vez directo del hosting.
function tryPlay() {
    return audio.play().then(() => say(''), err => {
        if (isSilent()) return;
        const name = (err && err.name) || 'error';
        if (name === 'AbortError') return;
        if (name === 'NotSupportedError' && audio.src.startsWith('blob:') && current >= 0) {
            const t = audio.currentTime;
            direct.add(current);
            audio.src = audioUrl(temas[current].audio);
            if (t) audio.currentTime = t;
            return tryPlay();
        }
        if (name === 'NotAllowedError') say('Tocá play para escuchar.');
        else say(`No se pudo reproducir el tema (${name}${audio.error ? ' ' + audio.error.code : ''}${audio.src.startsWith('blob:') ? ', memoria' : ', directo'}). Probá de nuevo.`);
        want = false;
        setLoading(false);
    });
}
const direct = new Set(); // temas que se reproducen directo del hosting

function setLoading(on) {
    page.classList.toggle('is-loading', on);
}

function load(i) {
    const id = ++loadId;
    ready = false;
    const url = audioUrl(temas[i].audio);
    if (!url) return;
    setLoading(want);
    (direct.has(i) ? Promise.resolve(url) : fetchTrack(url)).then(obj => {
        if (id !== loadId) return;
        audio.src = obj;
        // `inicio` del config: arranca después del silencio del principio
        const start = temas[i].start;
        const go = () => {
            if (id !== loadId) return;
            if (start) audio.currentTime = start;
            ready = true;
            setLoading(false);
            sync();
            if (want) tryPlay();
        };
        if (start && audio.readyState < 1) audio.addEventListener('loadedmetadata', go, { once: true });
        else go();
        // Adelanta el próximo tema
        const next = temas[i + 1];
        if (next) { const u = audioUrl(next.audio); if (u) fetchTrack(u).catch(() => {}); }
    }).catch(err => {
        if (id !== loadId) return;
        // Plan B: si no se puede bajar entero, se reproduce directo del hosting (la barra puede no dejar saltar)
        console.warn('[prensa] no se pudo bajar el tema entero, va directo', err);
        audio.src = url;
        ready = true;
        setLoading(false);
        if (want) tryPlay();
    });
}

function select(i, { autoplay = false } = {}) {
    i = (i + temas.length) % temas.length;
    const t = temas[i];
    const changed = i !== current;
    current = i;
    if (autoplay) want = true;
    else if (changed) want = false;
    if (changed) {
        audio.pause();
        if (!isSilent()) { audio.removeAttribute('src'); audio.load(); }
        page.style.setProperty('--accent', t.color);
        $('#st-art').src = t.art;
        $('#st-n').textContent = `${t.n} · Single · ${released(t.singleIso) ? SPOTIFY : t.single}`;
        $('#st-title').textContent = t.title;
        $('#dur').textContent = t.duration;
        $('#cur').textContent = '0:00';
        fill.style.transform = miniFill.style.transform = 'scaleX(0)';
        setBackground(t.artSmall);
        trackBtns.forEach((b, j) => {
            b.classList.toggle('is-current', j === i);
            b.setAttribute('aria-current', j === i ? 'true' : 'false');
        });
        renderLyrics(t);
        mediaMeta(t);
        load(i);
    }
    if (!autoplay) return;
    page.classList.add('has-player'); // en mobile, la barra del reproductor aparece recién al dar play
    if (ready) { unlocked = true; tryPlay(); } // ya cargado: play directo dentro del toque
    else { unlock(); setLoading(true); }
}

function play() {
    if (current < 0) { select(0, { autoplay: true }); return; }
    want = true;
    page.classList.add('has-player');
    if (ready) { unlocked = true; tryPlay(); }
    else { unlock(); setLoading(true); }
}

function pause() {
    want = false;
    setLoading(false);
    audio.pause();
}

const intent = () => want || (!audio.paused && !isSilent());

function toggle() {
    if (noAudio) return;
    if (intent()) pause();
    else play();
}

function seek(sec) {
    if (!ready) return;
    audio.currentTime = Math.max(0, Math.min(sec, (audio.duration || sec + 1) - .1));
    sync();
}

// Línea activa: la última cuyo tiempo ya pasó. En una pausa (línea vacía del .lrc) ninguna queda encendida
// y la letra mira la próxima.
function sync() {
    if (!ready) return;
    const t = audio.currentTime;
    const d = audio.duration || 0;
    const r = d ? t / d : 0;
    fill.style.transform = `scaleX(${r})`;
    miniFill.style.transform = `scaleX(${r})`;
    bar.setAttribute('aria-valuenow', Math.round(r * 100));
    $('#cur').textContent = fmt(t);
    if (!cues.length || box.classList.contains('lyrics--static')) return;
    let i = -1;
    while (i + 1 < cues.length && cues[i + 1].t <= t + .05) i++;
    if (i === active) return;
    active = i;
    const on = i >= 0 && cues[i].el.classList.contains('lyrics__line') ? cues[i].el : null;
    lines.forEach(c => {
        c.el.classList.toggle('is-active', c.el === on);
        c.el.classList.toggle('is-past', c.t <= t && c.el !== on);
    });
    const next = cues.slice(i + 1).find(c => c.el.classList.contains('lyrics__line'));
    center(on || (next || lines[lines.length - 1] || {}).el);
}

function center(el) {
    if (!el) return;
    const y = el.offsetTop - box.clientHeight * .4 + el.offsetHeight / 2;
    list.style.transition = reduced ? 'none' : '';
    list.style.transform = `translateY(${-Math.max(0, y)}px)`;
}

function loop() {
    sync();
    raf = audio.paused ? 0 : requestAnimationFrame(loop);
}

audio.addEventListener('play', () => {
    if (isSilent()) return;
    page.classList.add('is-playing');
    $$('#play, #mini-play').forEach(b => b.setAttribute('aria-label', 'Pausar'));
    if (!raf) raf = requestAnimationFrame(loop);
});
audio.addEventListener('pause', () => {
    if (isSilent()) return;
    page.classList.remove('is-playing');
    $$('#play, #mini-play').forEach(b => b.setAttribute('aria-label', 'Escuchar'));
});
audio.addEventListener('error', () => {
    if (isSilent() || !audio.getAttribute('src')) return;
    say(`No se pudo reproducir el tema (error ${audio.error ? audio.error.code : '?'}). Probá de nuevo.`);
    want = false;
    setLoading(false);
});

audio.addEventListener('ended', () => {
    if (isSilent()) return;
    if (current < temas.length - 1) select(current + 1, { autoplay: true });
    else want = false;
});
audio.addEventListener('loadedmetadata', () => { if (!isSilent()) $('#dur').textContent = fmt(audio.duration); });
audio.addEventListener('seeked', sync);

// Botones
$('#play').addEventListener('click', toggle);
$('#mini-play').addEventListener('click', e => { e.stopPropagation(); toggle(); });
$('#prev').addEventListener('click', () => {
    const start = temas[current].start;
    if (ready && audio.currentTime > start + 3) seek(start);
    else select(current - 1, { autoplay: intent() });
});
$('#next').addEventListener('click', () => select(current + 1, { autoplay: intent() }));
trackBtns.forEach(b => b.addEventListener('click', () => {
    const i = Number(b.dataset.i);
    if (noAudio) { select(i); return; }
    if (i === current) toggle();
    else select(i, { autoplay: true });
    if (mobile.matches && !noAudio) openStage();
}));
// "Iniciar preescucha" (sección del disco): suena desde el tema 1 (o sigue, si ya estaba sonando).
// En desktop baja hasta el reproductor entero; en mobile abre el reproductor con la letra.
$('#play-all').addEventListener('click', () => {
    if (noAudio) { $('#audio-note').classList.add('is-alert'); return; }
    if (!intent()) {
        if (current < 0) select(0, { autoplay: true });
        else play();
    }
    if (mobile.matches) { openStage(); return; }
    const grid = $('.listen__grid');
    scrollTo({ top: grid.getBoundingClientRect().top + scrollY - 24, behavior: reduced ? 'auto' : 'smooth' });
});

// Barra: clic o arrastre; flechas con el teclado
const ratio = e => {
    const r = bar.getBoundingClientRect();
    return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
};
bar.addEventListener('pointerdown', e => {
    if (!ready || !audio.duration) { if (!intent()) play(); return; }
    bar.setPointerCapture(e.pointerId);
    seek(ratio(e) * audio.duration);
    const move = ev => seek(ratio(ev) * audio.duration);
    bar.addEventListener('pointermove', move);
    bar.addEventListener('pointerup', () => bar.removeEventListener('pointermove', move), { once: true });
});
bar.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        seek(audio.currentTime + (e.key === 'ArrowRight' ? 5 : -5));
    }
});

// Barra espaciadora: play / pausa (si no hay un botón, link o control con foco)
addEventListener('keydown', e => {
    if (e.code !== 'Space' || e.target.closest('a, button, input, textarea, [role="slider"]')) return;
    e.preventDefault();
    toggle();
});

// Volumen: arranca al 60% y se recuerda. En iPhone y iPad el navegador lo ignora: ahí no se muestra
const vol = $('#vol');
const VOL_KEY = 'cheto-volumen';
function setVolume(v, save) {
    v = Math.min(1, Math.max(0, Number(v)));
    audio.volume = v;
    vol.value = v;
    vol.style.setProperty('--v', v);
    $('#vol-wrap').classList.toggle('is-muted', v === 0);
    if (save) try { localStorage.setItem(VOL_KEY, v); } catch {}
}
let savedVol = null;
try { savedVol = localStorage.getItem(VOL_KEY); } catch {}
audio.volume = .5;
if (audio.volume !== .5) $('#vol-wrap').hidden = true;
setVolume(savedVol !== null && !isNaN(savedVol) ? savedVol : .6);
vol.addEventListener('input', () => setVolume(vol.value, true));

// Pantalla bloqueada y auriculares
function mediaMeta(t) {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
        title: t.title,
        artist: 'Cheto',
        album: $('.album__title').textContent.trim(),
        artwork: [{ src: new URL(t.art, location.href).href, sizes: '1200x1200', type: 'image/jpeg' }],
    });
}
if ('mediaSession' in navigator) {
    navigator.mediaSession.setActionHandler('play', play);
    navigator.mediaSession.setActionHandler('pause', pause);
    navigator.mediaSession.setActionHandler('previoustrack', () => select(current - 1, { autoplay: true }));
    navigator.mediaSession.setActionHandler('nexttrack', () => select(current + 1, { autoplay: true }));
}

/* ---------- Mobile: la barra de abajo se abre a pantalla completa con la letra ---------- */

function openStage() {
    if (!mobile.matches || stage.classList.contains('is-open')) return;
    stage.classList.add('is-open');
    document.documentElement.classList.add('is-sheet');
    history.pushState({ sheet: true }, '', location.href);
    requestAnimationFrame(() => { active = -2; sync(); });
}
function closeStage(fromHistory) {
    if (!stage.classList.contains('is-open')) return;
    stage.classList.remove('is-open');
    document.documentElement.classList.remove('is-sheet');
    if (!fromHistory && history.state && history.state.sheet) history.back();
}
$('#stage-head').addEventListener('click', () => { if (mobile.matches && !stage.classList.contains('is-open')) openStage(); });
$('#stage-close').addEventListener('click', () => closeStage());
addEventListener('popstate', () => closeStage(true)); // el "atrás" del teléfono cierra la letra
addEventListener('keydown', e => { if (e.key === 'Escape') closeStage(); });
mobile.addEventListener('change', () => { closeStage(); requestAnimationFrame(() => { active = -2; sync(); }); });
addEventListener('resize', () => { active = -2; sync(); });

/* ---------- 03 — Highlights: un clic reproduce el video ahí mismo ---------- */

let hlPlaying = null;
$$('.hl[data-video]').forEach(b => b.addEventListener('click', () => {
    if (b.querySelector('video')) return;
    if (hlPlaying) hlPlaying.pause();
    pause(); // corta el álbum
    const v = document.createElement('video');
    v.className = 'hl__video';
    v.src = b.dataset.video;
    v.controls = true;
    v.playsInline = true;
    v.preload = 'auto';
    v.addEventListener('play', () => {
        if (hlPlaying && hlPlaying !== v) hlPlaying.pause();
        hlPlaying = v;
        pause();
    });
    b.classList.add('is-playing');
    b.append(v);
    v.play().catch(() => {});
}));
// Si arranca el álbum, se pausa el highlight
audio.addEventListener('play', () => { if (hlPlaying && !isSilent()) hlPlaying.pause(); });

// Flechas del carrusel (desktop): avanzan de a una pantalla de videos
(() => {
    const list = $('.hl-grid');
    const prev = $('#hl-prev'), next = $('#hl-next');
    const update = () => {
        prev.disabled = list.scrollLeft < 8;
        next.disabled = list.scrollLeft + list.clientWidth > list.scrollWidth - 8;
    };
    const go = dir => list.scrollBy({ left: dir * list.clientWidth * .8, behavior: reduced ? 'auto' : 'smooth' });
    prev.addEventListener('click', () => go(-1));
    next.addEventListener('click', () => go(1));
    list.addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    update();
})();

/* ---------- Links internos (accesos de la portada, "Inicio") ---------- */

// Se manejan con JS para no cambiar el # de la URL: ahí va la clave del audio, y un cambio de # dispara el "atrás"
// que cierra la letra en mobile. "Inicio" va directo al tope de la página.
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href').slice(1);
    const target = id === 'inicio' ? null : document.getElementById(id);
    if (id !== 'inicio' && !target) return;
    e.preventDefault();
    const behavior = reduced ? 'auto' : 'smooth';
    if (!target) { scrollTo({ top: 0, behavior }); return; }
    const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    scrollTo({ top: target.getBoundingClientRect().top + scrollY - margin, behavior });
}));

/* ---------- Links directos (desde el PDF): ?video=<tema> y ?ir=<sección> ---------- */

// ?video=factos baja a Videos y deja ese video al frente del carrusel, resaltado (el play lo da la persona:
// el navegador no deja arrancar un video con sonido solo). ?ir=escuchar|videos|banda|en-vivo|contacto baja a esa sección.
(() => {
    const q = new URLSearchParams(location.search);
    const slug = q.get('video');
    const sec = q.get('ir');
    const card = slug && $(`.hl[data-slug="${CSS.escape(slug)}"]`);
    const target = card ? $('#videos') : (sec && document.getElementById(sec));
    if (!target) return;
    const go = () => {
        const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
        scrollTo({ top: target.getBoundingClientRect().top + scrollY - margin, behavior: 'auto' });
        if (!card) return;
        const list = $('.hl-grid');
        const li = card.parentElement;
        list.scrollTo({ left: li.offsetLeft - list.offsetLeft - (list.clientWidth - li.offsetWidth) / 2, behavior: 'auto' });
        card.classList.add('is-focus');
        card.focus({ preventScroll: true });
        card.addEventListener('blur', () => card.classList.remove('is-focus'), { once: true });
    };
    // Después de que carguen fotos y fuentes, para que la posición no se corra
    if (document.readyState === 'complete') requestAnimationFrame(go);
    else addEventListener('load', () => requestAnimationFrame(go), { once: true });
})();

/* ---------- Barra del reproductor en mobile: aparece al llegar al disco (o al dar play) ---------- */

if ('IntersectionObserver' in window && !noAudio) {
    const io = new IntersectionObserver(([e]) => {
        if (e.isIntersecting) { page.classList.add('has-player'); io.disconnect(); }
    }, { threshold: .25 });
    io.observe($('.listen__grid'));
}

/* ---------- Volver al inicio ---------- */

if ('IntersectionObserver' in window) {
    const btn = $('#to-top');
    new IntersectionObserver(([e]) => btn.classList.toggle('is-on', !e.isIntersecting))
        .observe($('.intro__nav'));
}

/* ---------- Video de fondo ---------- */

// Apaisado en computadoras y vertical en celulares (cambia si cambia el ancho). Con "menos animaciones"
// o ahorro de datos se queda en el poster.
function setupVideo() {
    const v = $('#bg-video');
    if (!v) return;
    const still = reduced || (navigator.connection && navigator.connection.saveData);
    const apply = () => {
        const kind = mobile.matches ? 'mobile' : 'desktop';
        if (v.dataset.kind === kind) return;
        v.dataset.kind = kind;
        v.poster = v.dataset[`${kind}Poster`];
        if (still) return;
        v.src = v.dataset[kind];
        v.play().catch(() => {});
    };
    apply();
    mobile.addEventListener('change', apply);
    // Pausado con la pestaña oculta
    document.addEventListener('visibilitychange', () => {
        if (still) return;
        if (document.hidden) v.pause(); else v.play().catch(() => {});
    });
}

/* ---------- Links (los mismos que la home, desde config.js) ---------- */

$$('[data-link]').forEach(a => {
    const url = config[a.dataset.link];
    if (url) a.href = url;
    else a.remove();
});

/* ---------- Textura (igual que la home) ---------- */

function makeGrain() {
    const c = document.createElement('canvas');
    const w = 220, h = 140;
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(w, h);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
        const v = Math.random() * 255 | 0;
        d[i] = d[i + 1] = d[i + 2] = v;
        d[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    page.style.setProperty('--noise', `url(${c.toDataURL('image/png')})`);
}

/* ---------- Fechas de los singles: marca los que ya salieron ---------- */

function released(iso) { return Boolean(iso) && Date.now() >= Date.parse(iso); }

const SPOTIFY = 'Ya disponible en Spotify';
// Los singles que ya salieron (según el reloj de quien abre la página) muestran eso en vez de la fecha
$$('.track__date').forEach(d => {
    if (!released(d.dataset.iso)) return;
    d.textContent = SPOTIFY;
    d.classList.add('is-out');
});
if (released(temas[0].singleIso)) $('#st-n').textContent = `${temas[0].n} · Single · ${SPOTIFY}`;

/* ---------- Init ---------- */


$('#bg-a').classList.add('is-on');
setupVideo();
select(0);
makeGrain();
requestAnimationFrame(() => page.classList.add('is-ready'));
