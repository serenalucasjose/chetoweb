// Landing de un single (página generada desde singles/<slug>.md)
import '../scss/single.scss';
import config from './config.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const page = $('#single');
const slug = page.dataset.slug;
const release = new Date(page.dataset.release);

/* ---------- Habilitación por fecha ---------- */

// Tres fases, resueltas en el navegador (la landing cambia sola a la hora indicada, sin volver a deployar):
// - soon: cuenta regresiva (y pre-save si hay link)
// - listen: los días antes de la salida, si el tema tiene preescucha: reproductor, letra y cuenta regresiva
// - out: desde la fecha de salida, los links a las tiendas
// Para probar: agregar ?preview=soon, ?preview=listen o ?preview=out a la URL.
const previewStart = page.dataset.previewStart ? new Date(page.dataset.previewStart) : null;

function phase() {
    const forced = new URLSearchParams(location.search).get('preview');
    if (forced === 'out' || forced === 'soon') return forced;
    if (forced === 'listen' && previewStart) return forced;
    const now = Date.now();
    if (now >= release.getTime()) return 'out';
    if (previewStart && now >= previewStart.getTime()) return 'listen';
    return 'soon';
}

let timer = null;

function render() {
    const now = phase();
    page.dataset.phase = now;
    $$('[data-when]').forEach(el => { el.hidden = !el.dataset.when.split(' ').includes(now); });
    if (now === 'listen') player.enable();
    else player.disable();
    if (now === 'out') {
        if (timer) { clearInterval(timer); timer = null; }
    } else tick();
}

const pad = n => String(n).padStart(2, '0');

function tick() {
    if (phase() !== page.dataset.phase) { render(); return; }
    const ms = release.getTime() - Date.now();
    const t = Math.max(0, Math.floor(ms / 1000));
    const d = Math.floor(t / 86400);
    const h = Math.floor(t % 86400 / 3600);
    const m = Math.floor(t % 3600 / 60);
    const s = t % 60;
    $('#countdown').textContent = `${d ? `${d}d ` : ''}${pad(h)}h ${pad(m)}m ${pad(s)}s`;
    if (!timer) timer = setInterval(tick, 1000);
}

/* ---------- Preescucha: reproductor y letra sincronizada ---------- */

const player = (() => {
    const audio = $('#audio');
    if (!audio) return { enable() {}, disable() {} };
    const btn = $('#play');
    const bar = $('#bar');
    const fill = $('#fill');
    const cur = $('#cur');
    const dur = $('#dur');
    const box = $('#lyrics');
    const list = $('#lyrics-list');
    const cues = list ? $$('[data-t]', list).map(el => ({ el, t: Number(el.dataset.t) })) : [];
    const lines = cues.filter(c => c.el.classList.contains('lyrics__line'));
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let enabled = false;
    let raf = 0;
    let active = -2;
    let played = false;

    const fmt = sec => `${Math.floor(sec / 60)}:${pad(Math.floor(sec % 60))}`;

    // Línea activa: la última cuyo tiempo ya pasó. Si es una pausa (línea vacía), ninguna queda
    // encendida y la letra se queda mirando la próxima.
    function sync() {
        const t = audio.currentTime;
        const d = audio.duration || 0;
        fill.style.transform = `scaleX(${d ? t / d : 0})`;
        bar.setAttribute('aria-valuenow', d ? Math.round(t / d * 100) : 0);
        cur.textContent = fmt(t);
        if (!cues.length) return;
        let i = -1;
        while (i + 1 < cues.length && cues[i + 1].t <= t + .05) i++;
        if (i === active) return;
        active = i;
        const on = i >= 0 && cues[i].el.classList.contains('lyrics__line') ? cues[i].el : null;
        lines.forEach(c => {
            c.el.classList.toggle('is-active', c.el === on);
            c.el.classList.toggle('is-past', c.t <= t && c.el !== on);
        });
        const focus = on || (cues.slice(i + 1).find(c => c.el.classList.contains('lyrics__line')) || lines[lines.length - 1]).el;
        center(focus);
    }

    function center(el) {
        if (!el || !box) return;
        const y = el.offsetTop - box.clientHeight * .38 + el.offsetHeight / 2;
        list.style.transition = reduced ? 'none' : '';
        list.style.transform = `translateY(${-y}px)`;
    }

    function loop() {
        sync();
        raf = audio.paused ? 0 : requestAnimationFrame(loop);
    }

    function seek(sec) {
        if (!audio.src) load();
        audio.currentTime = Math.max(0, sec);
        sync();
    }

    function load() {
        audio.src = audio.dataset.src;
        audio.load();
    }

    function toggle() {
        if (!enabled) return;
        if (!audio.src) load();
        if (audio.paused) audio.play().catch(() => {});
        else audio.pause();
    }

    // Volumen: arranca al 60% y se recuerda en este navegador. En iPhone y iPad el volumen solo se cambia
    // con los botones del teléfono (el navegador lo ignora), así que ahí el control no se muestra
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
    let saved = null;
    try { saved = localStorage.getItem(VOL_KEY); } catch {}
    setVolume(saved !== null && !isNaN(saved) ? saved : .6);
    vol.addEventListener('input', () => setVolume(vol.value, true));
    audio.volume = .5;
    if (audio.volume !== .5) $('#vol-wrap').hidden = true;
    setVolume(vol.value);

    btn.addEventListener('click', toggle);
    audio.addEventListener('play', () => {
        page.classList.add('is-playing');
        btn.setAttribute('aria-label', 'Pausar');
        if (!played) { played = true; track('preescucha'); }
        if (!raf) raf = requestAnimationFrame(loop);
    });
    audio.addEventListener('pause', () => {
        page.classList.remove('is-playing');
        btn.setAttribute('aria-label', 'Escuchar');
    });
    audio.addEventListener('ended', () => track('preescucha-completa'));
    audio.addEventListener('loadedmetadata', () => { dur.textContent = fmt(audio.duration); });
    audio.addEventListener('seeked', sync);

    // Barra: clic o arrastre para ir a otro momento; flechas con el teclado
    const ratio = e => {
        const r = bar.getBoundingClientRect();
        return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    };
    bar.addEventListener('pointerdown', e => {
        if (!audio.duration) { toggle(); return; }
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

    // Un clic en una línea de la letra salta a ese momento
    lines.forEach(c => c.el.addEventListener('click', () => {
        seek(c.t);
        if (audio.paused) toggle();
    }));

    // Barra espaciadora: play / pausa (si no hay un botón o link con foco)
    addEventListener('keydown', e => {
        if (e.code !== 'Space' || !enabled || e.target.closest('a, button, input, textarea, [role="slider"]')) return;
        e.preventDefault();
        toggle();
    });

    // Controles en la pantalla bloqueada y en los auriculares
    if ('mediaSession' in navigator) {
        const art = $('.single__art img');
        navigator.mediaSession.metadata = new MediaMetadata({
            title: $('.single__title').textContent.trim(),
            artist: 'Cheto',
            album: 'Preescucha',
            artwork: art ? [{ src: art.src, sizes: '1200x1200', type: 'image/jpeg' }] : [],
        });
        navigator.mediaSession.setActionHandler('play', toggle);
        navigator.mediaSession.setActionHandler('pause', toggle);
    }

    return {
        enable() {
            enabled = true;
            requestAnimationFrame(() => { active = -2; sync(); });
        },
        // Al salir el tema la preescucha se apaga: se corta el audio y se suelta el archivo
        disable() {
            if (!enabled && !audio.src) return;
            enabled = false;
            audio.pause();
            audio.removeAttribute('src');
            audio.load();
        },
    };
})();

/* ---------- Links de redes (mismos que la home, desde config.js) ---------- */

function applyLinks() {
    $$('[data-link]').forEach(a => {
        const url = config[a.dataset.link];
        if (url) a.href = url;
        else a.remove();
    });
}

/* ---------- Medición ---------- */

// Cada clic en una tienda o red se manda como evento a lo que haya instalado en
// singles/_tracking.html: Google Tag Manager / GA4 (dataLayer, gtag) y Meta Pixel (fbq).
function track(target) {
    const detail = { single: slug, destino: target, fase: page.dataset.phase };
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: 'cheto_click', ...detail });
    if (typeof window.gtag === 'function') window.gtag('event', 'cheto_click', detail);
    if (typeof window.fbq === 'function') window.fbq('trackCustom', 'ChetoClick', detail);
}

// Los parámetros de campaña (utm_*, fbclid, gclid...) que traiga la visita se pasan
// al link de la home, así se mantiene el origen si la persona sigue navegando el sitio.
function keepCampaign() {
    const params = new URLSearchParams(location.search);
    const keep = [...params].filter(([k]) => /^utm_|^(fbclid|gclid|ttclid)$/.test(k));
    if (!keep.length) return;
    $$('a[data-track="home"], a[data-track="home-close"], a.sign').forEach(a => {
        const url = new URL(a.href, location.href);
        keep.forEach(([k, v]) => url.searchParams.set(k, v));
        a.href = url.toString();
    });
}

/* ---------- Cerrar: volver a la home ---------- */

// La landing se comporta como un modal: un clic en el fondo (fuera del arte, de la info
// y de los links) o Escape vuelven a la home. Usa el link de la home para mantener los utm_*.
function goHome() {
    location.href = $('a[data-track="home"]').href;
}

// En mobile el clic en el fondo no hace nada (es fácil tocarlo sin querer): ahí se cierra con la ×.
const mobile = matchMedia('(max-width: 959.98px)');

function setupClose() {
    page.addEventListener('click', e => {
        if (mobile.matches) return;
        if (e.target.closest('a, button, .single__art, .single__info')) return;
        if (String(getSelection())) return; // estaba seleccionando texto
        goHome();
    });
    addEventListener('keydown', e => { if (e.key === 'Escape') goHome(); });
}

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

/* ---------- Init ---------- */

applyLinks();
keepCampaign();
setupClose();
render();
makeGrain();
$$('[data-track]').forEach(a => a.addEventListener('click', () => track(a.dataset.track)));
requestAnimationFrame(() => page.classList.add('is-ready'));
