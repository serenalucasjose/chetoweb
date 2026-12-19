// Landing de un single (página generada desde singles/<slug>.md)
import '../scss/single.scss';
import config from './config.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const page = $('#single');
const slug = page.dataset.slug;
const release = new Date(page.dataset.release);

/* ---------- Habilitación por fecha ---------- */

// Antes de la fecha se ve la cuenta regresiva (y el pre-save si hay);
// desde la fecha, los links a las tiendas. Se resuelve en el navegador, así que
// la landing se habilita sola a la hora indicada sin volver a deployar.
// Para probar: agregar ?preview=out o ?preview=soon a la URL.
function phase() {
    const preview = new URLSearchParams(location.search).get('preview');
    if (preview === 'out' || preview === 'soon') return preview;
    return Date.now() >= release.getTime() ? 'out' : 'soon';
}

let timer = null;

function render() {
    const now = phase();
    page.dataset.phase = now;
    $$('[data-when]').forEach(el => { el.hidden = el.dataset.when !== now; });
    if (now === 'soon') tick();
    else if (timer) { clearInterval(timer); timer = null; }
}

const pad = n => String(n).padStart(2, '0');

function tick() {
    const ms = release.getTime() - Date.now();
    if (ms <= 0 && phase() === 'out') { render(); return; }
    const t = Math.max(0, Math.floor(ms / 1000));
    const d = Math.floor(t / 86400);
    const h = Math.floor(t % 86400 / 3600);
    const m = Math.floor(t % 3600 / 60);
    const s = t % 60;
    $('#countdown').textContent = `${d ? `${d}d ` : ''}${pad(h)}h ${pad(m)}m ${pad(s)}s`;
    if (!timer) timer = setInterval(tick, 1000);
}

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
    $$('a[data-track="home"], a.sign').forEach(a => {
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

function setupClose() {
    page.addEventListener('click', e => {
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
