import '../scss/style.scss';
import config from './config.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const stage = $('#stage');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

let hovering = false;
let splatReady = false;
let splatCtl = null;

/* ---------- Contenido desde config ---------- */

function applyContent() {
    // Links: si el valor está vacío, el elemento queda sin link y se muestra "Próximamente"
    $$('[data-link]').forEach(a => {
        const url = config[a.dataset.link];
        if (url) a.href = url;
        else {
            a.removeAttribute('href');
            a.removeAttribute('download');
            a.setAttribute('aria-disabled', 'true');
        }
    });
    $$('[data-if-link]').forEach(el => { el.hidden = !config[el.dataset.ifLink]; });
    $$('[data-if-no-link]').forEach(el => { el.hidden = !!config[el.dataset.ifNoLink]; });

    if (!config.stemsUrl) {
        const btn = $('#remix-open');
        btn.disabled = true;
        btn.removeAttribute('data-hover');
        btn.title = 'Stems disponibles próximamente';
    }

    // La tarjeta de abajo a la derecha muestra el último single; sin singles, el disco
    if (!applyFeaturedSingle()) {
        $$('[data-album-art]').forEach(img => { img.src = config.albumArt; });
        if (config.albumBgVideo) albumVideo.src = config.albumBgVideo;
        else albumVideo.remove();
        $$('[data-album-blur]').forEach(img => {
            img.src = config.albumArtBlur || config.albumArt;
            // Sin versión difuminada, se difumina en vivo (funciona, pero el hover es más pesado)
            img.classList.toggle('is-live-blur', !config.albumArtBlur);
        });
    }

    const g = { suave: [.05, .25], medio: [.09, .5], fuerte: [.15, .85] }[config.effects] || [.09, .5];
    stage.style.setProperty('--grain', g[0]);
    stage.style.setProperty('--scan', g[1]);
    stage.style.setProperty('--overlay', config.overlay ?? 1);
}

/* ---------- Último single (tarjeta de abajo a la derecha) ---------- */

// El último single que ya salió; si todavía no salió ninguno, el próximo.
// Se decide en el navegador: el día de salida cambia solo, sin volver a deployar.
// Para probar otra fecha: ?hoy=2027-01-10 al final de la URL.
function featuredSingle() {
    let list = [];
    try { list = JSON.parse($('#singles-data')?.textContent || '[]'); } catch { /* sin datos */ }
    if (!list.length) return null; // ya vienen ordenados por fecha
    const now = Date.parse(new URLSearchParams(location.search).get('hoy')) || Date.now();
    const out = list.filter(s => Date.parse(s.release) <= now);
    return out.length ? { ...out[out.length - 1], out: true } : { ...list[0], out: false };
}

function applyFeaturedSingle() {
    const s = featuredSingle();
    if (!s) return false;
    $$('[data-feature]').forEach(a => {
        a.href = `${s.slug}/`; // su landing (antes de la fecha, con cuenta regresiva)
        a.removeAttribute('target');
        a.removeAttribute('aria-disabled');
    });
    $$('[data-feature-eyebrow]').forEach(el => { el.textContent = s.out ? 'Nuevo single' : 'Próximo single'; });
    $$('[data-feature-title]').forEach(el => { el.textContent = s.title; });
    $$('[data-feature-cta]').forEach(el => {
        const label = document.createElement('span');
        label.textContent = s.out ? 'Escuchar' : s.when;
        const arrow = document.createElement('span');
        arrow.className = 'thin';
        arrow.textContent = '↗';
        el.replaceChildren(label, arrow);
    });
    $$('[data-album-art]').forEach(img => {
        if (s.art) img.src = s.art;
        if (img.alt) img.alt = `${s.title} — arte de tapa`;
    });
    // El video del hover es del disco: con un single, de fondo va su arte difuminado
    albumVideo.remove();
    $$('[data-album-blur]').forEach(img => {
        img.src = s.artSmall || s.art || '';
        img.classList.add('is-live-blur');
    });
    return true;
}

function videoEl(src, label) {
    if (!src) {
        const ph = document.createElement('div');
        ph.className = 'placeholder';
        ph.innerHTML = `<span>${label}</span>`;
        return ph;
    }
    const v = document.createElement('video');
    v.className = 'bg__video';
    v.src = src;
    Object.assign(v, { autoplay: true, muted: true, defaultMuted: true, loop: true, playsInline: true });
    v.setAttribute('muted', '');
    v.setAttribute('playsinline', '');
    return v;
}

function buildBackground() {
    const bg = $('#bg');
    const vids = config.videos || [];
    if (config.videoLayout === 'triptych') {
        const grid = document.createElement('div');
        grid.className = 'bg__tri';
        const drifts = [-14, 10, -6];
        for (let i = 0; i < 3; i++) {
            const panel = document.createElement('div');
            panel.className = 'bg__panel';
            const drift = document.createElement('div');
            drift.className = 'bg__drift';
            drift.style.setProperty('--drift', drifts[i]);
            drift.appendChild(videoEl(vids[i], `VIDEO VERTICAL ${i + 1} — 9:16`));
            panel.appendChild(drift);
            grid.appendChild(panel);
        }
        bg.appendChild(grid);
    } else {
        const single = document.createElement('div');
        single.className = 'bg__single';
        single.appendChild(videoEl(vids[0], 'VIDEO APAISADO 16:9 — loop, sin audio'));
        bg.appendChild(single);
    }
}

function buildTracks() {
    const list = $('#remix-list');
    list.innerHTML = '';
    (config.tracks || []).forEach((t, i) => {
        const row = document.createElement('div');
        row.className = 'track';
        row.innerHTML = `
            <span class="track__n">${String(i + 1).padStart(2, '0')}</span>
            <div class="track__info">
                <span class="track__title"></span>
                <span class="track__meta"></span>
            </div>
            <div class="track__dl">
                <a class="chip" download><span>Voces</span><span class="thin">↓</span></a>
                <a class="chip" download><span>Backing</span><span class="thin">↓</span></a>
            </div>`;
        $('.track__title', row).textContent = t.title;
        $('.track__meta', row).textContent = [t.bpm && `${t.bpm} BPM`, t.key].filter(Boolean).join(' · ');
        $$('.chip', row).forEach((a, j) => {
            const url = j === 0 ? t.vox : t.back;
            if (url) a.href = url;
            else a.setAttribute('aria-disabled', 'true');
        });
        list.appendChild(row);
    });
}

/* ---------- Video autoplay (iOS a veces lo pausa) ---------- */

// Solo los videos del fondo principal; el del hover del disco se maneja aparte
function kickVideos() {
    if (splatReady) return;
    $$('.bg video', stage).forEach(v => {
        v.muted = true;
        if (v.paused) v.play().catch(() => {});
    });
}

/* ---------- Paletas ---------- */

// El degradé de color solo aparece mientras el mouse está sobre un link o botón;
// el resto del tiempo se ven los videos a color con el ruido encima.
function applyPalette(on) {
    const want = on ? config.palette : null;
    $$('[data-pal]', stage).forEach(el => el.classList.toggle('is-active', el.dataset.pal === want));
}

/* ---------- Hover ---------- */

function hoverOn() {
    hovering = true;
    stage.classList.add('is-hover');
    applyPalette(true);
}

function hoverOff() {
    hovering = false;
    stage.classList.remove('is-hover');
    applyPalette(false);
}

const albumVideo = $('#album-bg-video');
let albumPauseT;

function albumOn() {
    hovering = true;
    stage.classList.add('is-album');
    clearTimeout(albumPauseT);
    if (albumVideo.src) albumVideo.play().catch(() => {});
}

function albumOff() {
    hovering = false;
    stage.classList.remove('is-album');
    // Se pausa cuando terminó el fundido de salida
    albumPauseT = setTimeout(() => albumVideo.pause(), 900);
}

/* ---------- Precarga del hover del disco ---------- */

// Decodifica las imágenes del fondo del disco cuando el navegador está libre,
// para que el primer hover no tenga que hacerlo en el momento (se trababa).
function warmAlbumHover() {
    const idle = window.requestIdleCallback || (cb => setTimeout(cb, 500));
    idle(() => {
        $$('.album-bg img').forEach(img => { if (img.decode) img.decode().catch(() => {}); });
        // El video del hover solo se descarga en pantallas con mouse (en mobile no hay hover)
        if (albumVideo.src && matchMedia('(hover: hover)').matches) {
            albumVideo.preload = 'auto';
            albumVideo.load();
        }
        // La capa casi invisible que deja listo el hover solo sirve con mouse; en táctiles
        // sería una capa de pantalla completa más que componer en cada frame
        if (matchMedia('(hover: hover)').matches) stage.classList.add('is-album-warm');
    });
}

/* ---------- Parallax ---------- */

// Se aplica como mucho una vez por frame y solo en las capas que se mueven,
// para no recalcular los estilos de toda la página en cada evento del mouse.
const parallaxEls = [$('#bg'), $('.hero')];
let pointer = null;

function onPointerMove(e) {
    if (!pointer) requestAnimationFrame(applyParallax);
    pointer = e;
}

function applyParallax() {
    const mx = (pointer.clientX / innerWidth - .5) * 2;
    const my = (pointer.clientY / innerHeight - .5) * 2;
    parallaxEls.forEach(el => {
        el.style.setProperty('--mx', mx);
        el.style.setProperty('--my', my);
    });
    pointer = null;
}

/* ---------- Grano ---------- */

// La textura de ruido se genera una sola vez. La animación (saltos de posición)
// la hace CSS sobre transform, que corre en la GPU y no depende del hilo de JS.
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
    stage.style.setProperty('--noise', `url(${c.toDataURL('image/png')})`);
}

/* ---------- Glitch del logo ---------- */

function glitch() {
    const red = $('#mark-red'), word = $('#mark-word'), fl = $('#flash');
    if (hovering) return;
    red.style.transition = 'none';
    word.style.transition = 'none';
    fl.style.transition = 'opacity .08s linear';
    const steps = 5 + (Math.random() * 4 | 0);
    let i = 0;
    const step = () => {
        if (i++ >= steps) {
            red.style.opacity = '';
            red.style.transform = '';
            word.style.transform = '';
            word.style.clipPath = '';
            fl.style.opacity = '';
            requestAnimationFrame(() => {
                red.style.transition = '';
                word.style.transition = '';
                fl.style.transition = '';
            });
            return;
        }
        const dx = (Math.random() - .5) * 26, top = Math.random() * 70, hgt = 8 + Math.random() * 30;
        red.style.opacity = 1;
        red.style.transform = `translateX(${dx}px)`;
        word.style.transform = `translateX(${-dx * .4}px)`;
        word.style.clipPath = Math.random() > .4
            ? `polygon(0 0,100% 0,100% ${top}%,0 ${top}%,0 ${top + hgt}%,100% ${top + hgt}%,100% 100%,0 100%)`
            : '';
        fl.style.opacity = Math.random() > .6 ? .35 : 0;
        setTimeout(step, 40 + Math.random() * 70);
    };
    step();
}

function scheduleGlitch(delay) {
    setTimeout(() => {
        glitch();
        scheduleGlitch(3500 + Math.random() * 4500);
    }, delay);
}

/* ---------- Modal Remix ---------- */

const remix = $('#remix');
let lastFocus = null;

function openRemix() {
    if (!config.stemsUrl) return;
    hoverOff();
    lastFocus = document.activeElement;
    remix.hidden = false;
    $('#remix-close').focus();
}

function closeRemix() {
    remix.hidden = true;
    if (lastFocus) lastFocus.focus();
}

/* ---------- Modo 3D (easter egg): gaussian splat ---------- */

// Por defecto se ven los videos. Un clic en el logo activa el modo 3D: recién ahí se
// descarga el visor y el splat, y se abre un modal que explica qué hacer.
// Otro clic en el logo vuelve a los videos.
let splatMode = false;
let splatLoading = null;
const splatModal = $('#splat-modal');
const splatStatus = $('#splat-status');
const isTouch = matchMedia('(hover: none)').matches;
// Celulares y tablets. El iPad con teclado o trackpad dice tener mouse y se presenta
// como Mac, pero sigue informando varios puntos táctiles.
const isMobileDevice = isTouch || matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 1;
// Si un dispositivo se quedó sin memoria con el 3D, los próximos intentos usan la versión mínima
const LITE_KEY = 'cheto-modo-3d-liviano';
const SPLAT_TIMEOUT_MS = 45000;

function setSplatStatus(text, state = '') {
    splatStatus.textContent = text;
    splatStatus.dataset.state = state;
}

// En pantallas táctiles (celulares, tablets) se usa un splat más liviano y un render
// más barato; si aun así va lento, se pasa a la versión mínima.
// ?splat=full | mobile | lite fuerza una versión (para probar).
function splatProfile() {
    const force = new URLSearchParams(location.search).get('splat');
    const lowPower = force ? force !== 'full' : isMobileDevice;
    let preferLite = false;
    try { preferLite = !!localStorage.getItem(LITE_KEY); } catch (e) { /* sin almacenamiento */ }
    const url = { full: config.splatUrl, mobile: config.splatUrlMobile, lite: config.splatUrlLite }[force]
        || (force && /^[\w-]+\.(spz|sog|ply)$/.test(force) ? `splat/${force}` : null)
        || (lowPower && preferLite && config.splatUrlLite)
        || (lowPower && config.splatUrlMobile) || config.splatUrl;
    const lite = lowPower && config.splatUrlLite && url !== config.splatUrlLite ? config.splatUrlLite : null;
    // Parámetros de prueba: ?dpr=0.75&fps=0&std=2 (resolución, tope de fps, tamaño de dibujo)
    const params = new URLSearchParams(location.search);
    const quality = {};
    for (const k of ['dpr', 'fps', 'std']) if (params.has(k)) quality[k] = Number(params.get(k));
    return { lowPower, url, lite, quality };
}

// Adelanta la descarga del visor y del splat (sin crear nada todavía) para que el modo 3D
// aparezca antes al hacer clic
let prefetched = false;
function prefetchSplat() {
    if (prefetched || splatCtl) return;
    prefetched = true;
    import(/* webpackChunkName: "splat" */ './splat-bg.js').catch(() => {});
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.href = splatProfile().url;
    document.head.appendChild(link);
}

// Desarma el 3D (por ejemplo si iOS le quitó la memoria) para poder reintentar de cero
function resetSplat(message) {
    const wasActive = splatMode;
    clearTimeout(splatTimer);
    if (splatCtl) splatCtl.destroy();
    splatCtl = null;
    splatLoading = null;
    if (wasActive) exitSplat();
    setSplatStatus(message, 'error');
    if (wasActive) splatModal.hidden = false;
}

let splatTimer = null;

function loadSplat() {
    if (splatLoading) return splatLoading;
    const profile = splatProfile();
    setSplatStatus('Cargando escena 3D…', 'loading');
    clearTimeout(splatTimer);
    splatTimer = setTimeout(() => {
        if (splatCtl && splatCtl.ready) return;
        resetSplat('La escena 3D tardó demasiado. Tocá el símbolo para reintentar.');
    }, SPLAT_TIMEOUT_MS);
    splatLoading = import(/* webpackChunkName: "splat" */ './splat-bg.js')
        .then(({ startSplatBackground }) => {
            splatCtl = startSplatBackground($('#bg'), {
                url: profile.url,
                lowPower: profile.lowPower,
                quality: profile.quality,
                onSlow: profile.lite ? ms => {
                    console.info(`Modo 3D: ${Math.round(ms)} ms por frame, paso a la versión liviana`);
                    splatCtl.load(profile.lite).catch(err => console.error('Splat liviano:', err));
                } : null,
                faceParallax: config.faceParallax,
                mobileParallax: config.mobileParallax,
                onProgress: pct => setSplatStatus(`Cargando escena 3D… ${pct}%`, 'loading'),
                onReady: () => {
                    clearTimeout(splatTimer);
                    setSplatStatus('Escena lista', 'ready');
                    if (splatMode) showSplat();
                },
                onError: kind => {
                    if (kind === 'context-lost') {
                        // iOS suele hacer esto cuando se queda sin memoria
                        try { localStorage.setItem(LITE_KEY, '1'); } catch (e) { /* idem */ }
                        resetSplat('El dispositivo se quedó sin memoria. Tocá el símbolo para reintentar con una versión más liviana.');
                    } else {
                        resetSplat('No se pudo cargar la escena 3D. Tocá el símbolo para reintentar.');
                    }
                },
            });
            if (!splatModal.hidden) splatCtl.freeze(true);
        })
        .catch(err => {
            console.error('No se pudo cargar el modo 3D:', err);
            resetSplat('No se pudo cargar la escena 3D. Tocá el símbolo para reintentar.');
        });
    return splatLoading;
}

function showSplat() {
    splatReady = true;
    stage.classList.add('is-splat-ready');
    // Los videos se pausan cuando el fundido terminó
    setTimeout(() => { if (splatReady) $$('.bg video', stage).forEach(v => v.pause()); }, 1500);
}

function enterSplat() {
    splatMode = true;
    stage.classList.add('is-splat');
    $('#face-toggle').hidden = !canUseCamera();
    openSplatModal();
    if (splatCtl) {
        splatCtl.resume();
        if (splatCtl.ready) showSplat();
    } else {
        loadSplat();
    }
}

function exitSplat() {
    splatMode = false;
    splatReady = false;
    stopFace();
    stopTilt();
    $('#face-toggle').hidden = true;
    stage.classList.remove('is-splat-ready');
    kickVideos();
    // Se deja de renderizar cuando terminó el fundido de salida
    setTimeout(() => {
        if (splatMode) return;
        stage.classList.remove('is-splat');
        if (splatCtl) splatCtl.pause();
    }, 1200);
}

function toggleSplat() {
    if (!config.splatEasterEgg || !config.splatUrl) return;
    hovering = false;
    glitch();
    if (splatMode) exitSplat();
    else { enterSplat(); markEggFound(); }
}

// Con el modal abierto el 3D se queda quieto: el desenfoque del fondo sobre una escena
// en movimiento es de lo más caro para la GPU de un celular
function openSplatModal() {
    lastFocus = document.activeElement;
    splatModal.hidden = false;
    if (splatCtl) splatCtl.freeze(true);
    $('#splat-close').focus();
}

function closeSplatModal() {
    splatModal.hidden = true;
    if (splatCtl) splatCtl.freeze(false);
    if (lastFocus) lastFocus.focus();
    // En celulares, al cerrar (un toque del visitante) se pide la inclinación del teléfono
    if (splatMode && isMobileDevice && !faceStop) startTilt();
}

/* ---------- Modo 3D: inclinación del teléfono ---------- */

// Inclinar el teléfono mueve la cámara (en iPhone pide permiso, y solo se puede pedir
// dentro de un toque). Sin permiso o sin sensor, queda el vaivén automático.
let tiltOn = false;
let tiltBase = null;

function onOrientation(e) {
    if (e.beta === null || e.gamma === null || !splatCtl) return;
    // Pasar a ejes de pantalla según cómo esté girado el teléfono
    const angle = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
    let x = e.gamma, y = e.beta;
    if (angle === 90) { x = e.beta; y = -e.gamma; }
    else if (angle === -90 || angle === 270) { x = -e.beta; y = e.gamma; }
    if (!tiltBase) tiltBase = { x, y };
    // La posición "neutra" se adapta despacio a cómo sostiene el teléfono
    tiltBase.x += (x - tiltBase.x) * .004;
    tiltBase.y += (y - tiltBase.y) * .004;
    const clamp = v => Math.max(-1, Math.min(1, v));
    splatCtl.setTilt({ x: clamp((x - tiltBase.x) / 18), y: clamp((y - tiltBase.y) / 18) });
}

async function startTilt() {
    if (tiltOn || !config.tiltControl || typeof DeviceOrientationEvent === 'undefined') return;
    try {
        if (typeof DeviceOrientationEvent.requestPermission === 'function') {
            if (await DeviceOrientationEvent.requestPermission() !== 'granted') return;
        }
    } catch (e) {
        return; // sin permiso: queda el vaivén automático
    }
    tiltOn = true;
    tiltBase = null;
    addEventListener('deviceorientation', onOrientation);
}

function stopTilt() {
    if (!tiltOn) return;
    tiltOn = false;
    removeEventListener('deviceorientation', onOrientation);
    if (splatCtl) splatCtl.setTilt(null);
}

/* ---------- Modo 3D: seguir la cara por webcam ---------- */

// Opt-in: la cámara solo se pide al tocar el botón, y se apaga al tocarlo de nuevo.
let faceStop = null;
const faceBtn = $('#face-toggle');

// Solo en computadoras: en celulares y tablets el movimiento sale del giroscopio (ver startTilt).
// Requiere HTTPS o localhost.
const canUseCamera = () => !!(config.faceTracking && !isMobileDevice && navigator.mediaDevices?.getUserMedia && window.isSecureContext);

function setFaceState(state) {
    faceBtn.dataset.state = state;
    faceBtn.setAttribute('aria-pressed', state === 'on');
    const text = { off: 'Cámara', loading: 'Cámara…', on: 'Cámara on', error: 'Sin cámara' }[state];
    $('.btn__cam-label', faceBtn).textContent = text;
    faceBtn.setAttribute('aria-label', text); // en celulares el texto no se ve
}

function stopFace() {
    if (!faceStop) return;
    faceStop();
    faceStop = null;
    if (splatCtl) splatCtl.setHead(null);
    setFaceState('off');
}

async function toggleFace() {
    if (faceStop) { stopFace(); return; }
    if (!splatCtl) await loadSplat();
    setFaceState('loading');
    try {
        const { startFaceTracking } = await import(/* webpackChunkName: "face" */ './face-track.js');
        faceStop = await startFaceTracking(head => splatCtl && splatCtl.setHead(head), { lowPower: isMobileDevice });
        if (!splatMode) { stopFace(); return; }
        setFaceState('on');
    } catch (err) {
        console.error('Seguimiento de cara:', err);
        setFaceState('error');
        setTimeout(() => setFaceState('off'), 2500);
    }
}

// El símbolo de la banda (arriba a la izquierda) invita a hacer clic hasta que
// el visitante descubre el modo 3D; después se calma en ese navegador.
const EGG_KEY = 'cheto-modo-3d-visto';

function markEggFound() {
    stage.classList.add('egg-found');
    try { localStorage.setItem(EGG_KEY, '1'); } catch (e) { /* sin almacenamiento: no pasa nada */ }
}

function setupSplatMode() {
    if (!config.splatEasterEgg || !config.splatUrl) return;
    const sign = $('#sign');
    stage.classList.add('is-egg');
    try { if (localStorage.getItem(EGG_KEY)) stage.classList.add('egg-found'); } catch (e) { /* idem */ }
    sign.setAttribute('role', 'button');
    sign.setAttribute('tabindex', '0');
    sign.setAttribute('aria-label', 'Activar o desactivar el modo 3D');
    sign.title = '¿Qué hay debajo?';
    sign.addEventListener('click', toggleSplat);
    // Apenas el visitante apoya el mouse o el dedo en el símbolo, se empieza a bajar el 3D
    ['pointerenter', 'touchstart', 'focus'].forEach(ev => sign.addEventListener(ev, prefetchSplat, { once: true, passive: true }));
    sign.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleSplat(); }
    });

    stage.classList.toggle('is-touch', isTouch);
    stage.classList.toggle('no-camera', !canUseCamera());
    setFaceState('off');
    faceBtn.addEventListener('click', toggleFace);

    $('#splat-close').addEventListener('click', closeSplatModal);
    $('#splat-go').addEventListener('click', closeSplatModal);
    $('#splat-cam').addEventListener('click', () => {
        closeSplatModal();
        if (!faceStop) toggleFace();
    });
    splatModal.addEventListener('click', e => { if (e.target === splatModal) closeSplatModal(); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && !splatModal.hidden) closeSplatModal(); });
}

/* ---------- Init ---------- */

function init() {
    applyContent();
    buildBackground();
    setupSplatMode();
    buildTracks();
    applyPalette(false);
    kickVideos();
    makeGrain();

    // Entrada del logo y del disco
    setTimeout(() => stage.classList.add('is-ready'), 250);
    setTimeout(() => stage.classList.add('is-album-shown'), 1800);
    addEventListener('load', warmAlbumHover);

    addEventListener('pointermove', onPointerMove);

    $$('[data-hover]').forEach(el => {
        el.addEventListener('mouseenter', hoverOn);
        el.addEventListener('mouseleave', hoverOff);
    });
    const albumDesk = $('#album-desk');
    albumDesk.addEventListener('mouseenter', albumOn);
    albumDesk.addEventListener('mouseleave', albumOff);

    $('#remix-open').addEventListener('click', openRemix);
    $('#remix-close').addEventListener('click', closeRemix);
    remix.addEventListener('click', e => { if (e.target === remix) closeRemix(); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && !remix.hidden) closeRemix(); });

    setInterval(kickVideos, 1500);

    if (config.glitch && !reduceMotion) scheduleGlitch(2600);
}

init();
