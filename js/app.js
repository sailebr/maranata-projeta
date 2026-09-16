window.AppState = {
    activeHymns: [], setlist: [],
    recentHistory: (() => { try { return JSON.parse(localStorage.getItem('maranata_history') || '[]'); } catch(e) { return []; } })(),
    currentHymn: null, currentSlideIndex: 0, currentProjectedType: 'louvor',
    activeBibleVerseHtml: '', activeGalleryImage: null, activeGalleryImageId: null, selectedGalleryImageId: null, activeMediaURL: null, currentBibleState: null, activeBibleReferences: [],
    projectorWindow: null, isBlank: false, isFrozen: false, frozenState: null, persistentAlertText: "", showClock: false, broadcastChannel: null,
    galleryDB: null, galleryImages: [], isGalleryMode: false,
    dimActive: false, dimOpacity: 0.3, lastSentHtml: "", lastConsoleHtml: "", lastSentMedia: null,
    currentHymnsRenderQueue: [], hymnsRenderIndex: 0, lastPreviewedHymnDbKey: null,
    selectedQueueItem: null, selectedSetlistIndices: [], peer: null, remoteConn: null, countdownTarget: null
};
var AppState = window.AppState;
let lastSelectedSetlistIndex = null;

window.debounce = function(fn, delay) {
    let timer;
    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), delay);
    };
};
var debounce = window.debounce;

const libraryPaths = {
    coletanea: localStorage.getItem('path_coletanea') || "COLETANEA/",
    cia: localStorage.getItem('path_cia') || "CIA/",
    avulsos: localStorage.getItem('path_avulsos') || "AVULSOS/",
    adicionado: localStorage.getItem('path_adicionado') || "ADICIONADO/"
};
const HYMNS_PER_PAGE = 30;
const normalizeCache = new Map();

function normalizeForSearch(s) {
    if (!s) return "";
    if (normalizeCache.has(s)) return normalizeCache.get(s);
    const result = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9\s]/g, "").toLowerCase().trim();
    normalizeCache.set(s, result);
    return result;
}

function escapeHtml(s) {
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return s.replace(/[&<>"']/g, c => map[c]);
}

function getActiveTab() {
    if (document.getElementById('tab-content-biblia') && !document.getElementById('tab-content-biblia').classList.contains('hidden')) return 'biblia';
    if (document.getElementById('tab-content-louvor') && !document.getElementById('tab-content-louvor').classList.contains('hidden')) return 'louvor';
    return null;
}

function switchMainTab(tab) {
    let tabLouvorBtn = document.getElementById('tab-louvor-btn');
    let tabBibliaBtn = document.getElementById('tab-biblia-btn');
    let contentLouvor = document.getElementById('tab-content-louvor');
    let contentBiblia = document.getElementById('tab-content-biblia');

    if (!tabLouvorBtn || !tabBibliaBtn || !contentLouvor || !contentBiblia) return;

    if (tab === 'louvor') {
        tabLouvorBtn.className = "flex-1 py-1.5 text-[10px] font-black uppercase text-indigo-400 border-b-2 border-indigo-500 bg-slate-800/40";
        tabBibliaBtn.className = "flex-1 py-1.5 text-[10px] font-black uppercase text-slate-500 border-b-2 border-transparent";
        contentLouvor.classList.remove('hidden'); contentLouvor.classList.add('flex');
        contentBiblia.classList.add('hidden'); contentBiblia.classList.remove('flex');
        let searchInput = document.getElementById('search-input');
        if (searchInput) searchInput.focus();
    } else if (tab === 'biblia') {
        tabBibliaBtn.className = "flex-1 py-1.5 text-[10px] font-black uppercase text-indigo-400 border-b-2 border-indigo-500 bg-slate-800/40";
        tabLouvorBtn.className = "flex-1 py-1.5 text-[10px] font-black uppercase text-slate-500 border-b-2 border-transparent";
        contentBiblia.classList.remove('hidden'); contentBiblia.classList.add('flex');
        contentLouvor.classList.add('hidden'); contentLouvor.classList.remove('flex');
        let bibleSearch = document.getElementById('bible-fast-search');
        if (bibleSearch) {
            bibleSearch.focus();
            bibleSearch.dispatchEvent(new Event('input', { bubbles: true }));
        }
    }
}

function updateRightPanelTitle(h) {
    let t = document.getElementById('right-panel-title');
    if (!t) return;
    if (AppState.isGalleryMode) t.innerHTML = '<i class="fa-regular fa-images mr-1 text-indigo-400"></i> Galeria';
    else if (h && h.title) t.innerHTML = `<i class="fa-regular fa-clone mr-1 text-indigo-400"></i> ${escapeHtml(h.title)}`;
    else t.innerHTML = '<i class="fa-regular fa-clone mr-1 text-indigo-400"></i> Miniaturas do Slide';
}

function showToast(m) { let t = document.createElement('div'); t.className = 'toast'; t.innerText = m; document.body.appendChild(t); setTimeout(() => t.remove(), 2500); }
function toAbsoluteURL(r) { if (!r) return ''; if (r.startsWith('data:') || r.startsWith('http')) return r; try { return new URL(r, location.href).href; } catch (e) { return r; } }
function toggleModoLeitura() { document.body.classList.toggle('modo-leitura'); let b = document.getElementById('btn-modo-leitura'); if (document.body.classList.contains('modo-leitura')) { b.classList.replace('bg-slate-800', 'bg-indigo-600'); b.classList.replace('text-slate-300', 'text-white'); showToast("Modo de Leitura ATIVADO"); } else { b.classList.replace('bg-indigo-600', 'bg-slate-800'); b.classList.replace('text-white', 'text-slate-300'); showToast("Modo de Leitura DESATIVADO"); } }

let lastFocusedElement = null;
function openModal(modalId) { let modal = document.getElementById(modalId); if (!modal) return; lastFocusedElement = document.activeElement; modal.classList.remove('hidden'); modal.classList.add('flex'); let firstInput = modal.querySelector('input, textarea, select, button'); if (firstInput) setTimeout(() => firstInput.focus(), 50); }
function closeModal(modalId) { let modal = document.getElementById(modalId); if (!modal) return; modal.classList.add('hidden'); modal.classList.remove('flex'); if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') { lastFocusedElement.focus(); lastFocusedElement = null; } else document.body.focus(); }
function openHelpModal() { openModal('help-modal'); }
function closeHelpModal() { closeModal('help-modal'); }

function waitForCondition(condFn, timeout = 10000) {
    return new Promise((resolve, reject) => {
        if (condFn()) return resolve();
        const interval = setInterval(() => { if (condFn()) { clearInterval(interval); clearTimeout(timer); resolve(); } }, 50);
        const timer = setTimeout(() => { clearInterval(interval); showToast("Erro ao carregar bancos de dados."); reject(new Error("Timeout na inicialização")); }, timeout);
    });
}

async function aguardarCiaEInicializar() {
    try { await Promise.all([ waitForCondition(() => typeof bancoCias !== 'undefined'), waitForCondition(() => typeof bancoLouvores !== 'undefined'), waitForCondition(() => typeof bancoAvulsos !== 'undefined'), waitForCondition(() => typeof bancoAdd !== 'undefined') ]); } catch (e) { return; }
    let isP = window.name === "MaranataProjetor" || location.search.includes('projetor=1') || location.hash.includes('projetor');
    if (isP) {
        document.documentElement.style.background = '#000'; document.body.style.background = '#000';
        document.body.innerHTML = `<div id="projector-bg" style="width:100vw;height:100vh;background:#000;display:flex;align-items:center;justify-content:center;overflow:hidden;cursor:none !important;"><div id="projector-root" style="aspect-ratio:16/9;width:100%;max-height:100vh;max-width:177.777vh;position:relative;overflow:hidden;background:#000;"></div></div>`;
        document.getElementById('projector-bg').addEventListener('dblclick', () => { if (!document.fullscreenElement) { document.documentElement.requestFullscreen().catch(err => console.log(err)); } else { document.exitFullscreen(); } });
        window.addEventListener('beforeunload', () => { if (AppState.broadcastChannel) AppState.broadcastChannel.postMessage({ type: 'projector-closed' }); });
        startProjectorMode();
        return;
    }
    loadHymnsFromLocalStorage();
    loadSavedSetlist();
    initBroadcastChannel();
    loadSavedBibleVersion();
    showDefaultMessage();
    updateLocalPreview();
    updateStatusBadge();
    renderHistory();
    setTimeout(initBible, 500);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', aguardarCiaEInicializar); else aguardarCiaEInicializar();
window.addEventListener('beforeunload', (e) => {
    if (AppState.persistentAlertText || (AppState.projectorWindow && !AppState.projectorWindow.closed) || (AppState.currentProjectedType === 'gallery' && AppState.activeMediaURL)) { e.preventDefault(); e.returnValue = 'Você tem uma projeção ativa. Deseja sair?'; }
});

if (typeof window.getBaseFontSize === 'undefined') {
    window.getBaseFontSize = function(c) {
        if (!c || c.clientHeight === 0) return 48;
        return c.clientHeight * 0.088;
    };
}

function adjustFontSize(c, t, b) {
    if (!c || !t) return;
    if (c.clientHeight === 0 || c.clientWidth === 0) return;

    const baseDim = Math.min(c.clientHeight, c.clientWidth * (9 / 16));
    const targetSize = Math.max(28, b || (baseDim * 0.09));

    t.style.whiteSpace = 'normal';
    t.style.wordBreak = 'break-word';
    t.style.fontSize = targetSize + 'px';

    let re = c.querySelector('.verse-ref-projector');
    if (re) re.style.fontSize = Math.max(14, targetSize * 0.45) + 'px';

    let style = window.getComputedStyle(c);
    let availH = c.clientHeight - (parseFloat(style.paddingTop) || 0) - (parseFloat(style.paddingBottom) || 0);
    let availW = c.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0);

    let ts = targetSize;
    let s = 0;

    while ((t.scrollHeight > availH || t.scrollWidth > availW) && ts > 22 && s < 60) {
        ts *= 0.96;
        t.style.fontSize = ts + 'px';
        if (re) re.style.fontSize = Math.max(12, ts * 0.45) + 'px';
        s++;
    }
}

function applyDim(html) {
    if (AppState.dimActive && !AppState.isBlank && AppState.currentProjectedType !== 'gallery') {
        return `<div style="opacity:${AppState.dimOpacity};width:100%;height:100%;">${html}</div>`;
    }
    return html;
}

function getCurrentDisplayHTML() {
    if (AppState.isBlank) return '<div class="w-full h-full bg-black"></div>';
    if (AppState.currentProjectedType === 'gallery' && AppState.activeMediaURL) {
        if (typeof SmartMediaSystem !== 'undefined') {
            return `<div class="w-full h-full relative overflow-hidden">${SmartMediaSystem.getHTML(AppState.activeMediaURL, 'thumb')}</div>`;
        }
        return `<div class="w-full h-full"><img src="${AppState.activeMediaURL}" class="w-full h-full object-cover"></div>`;
    }
    if (AppState.currentProjectedType === 'biblia' && AppState.activeBibleVerseHtml) return AppState.activeBibleVerseHtml;
    if (AppState.currentProjectedType === 'louvor' && AppState.currentHymn) {
        if (AppState.currentHymn.isTextual) {
            let s = AppState.currentHymn.slidesText[AppState.currentSlideIndex], t = '', c = s;
            if (s.startsWith('#')) {
                let p = s.split('\n\n');
                if (p.length) {
                    let rawTitle = p[0].replace(/^#|#$/g,'').trim();
                    let formattedTitle = escapeHtml(rawTitle);
                    if (formattedTitle.includes('(')) {
                        formattedTitle = formattedTitle.replace('(', '<br><span style="font-size: 0.82em; opacity: 0.9;">(') + '</span>';
                    }

                    t = `<div class="textual-title" style="position:absolute;top:3.5%;left:3%;width:94%;text-align:center;font-size:clamp(20px, 5.8vmin, 58px);line-height:1.22;letter-spacing:0.07em;font-weight:800;color:#fbbf24;text-shadow:0 2px 10px rgba(0,0,0,0.95);pointer-events:none;z-index:20;">${formattedTitle}</div>`;
                    c = p.slice(1).join('\n\n') || '';
                }
            }

            let isLastSlide = (AppState.currentSlideIndex === AppState.currentHymn.qtd_slides - 1);
            let finalBadge = isLastSlide
                ? '<div style="position:absolute;bottom:12px;right:18px;font-size:12px;font-weight:700;letter-spacing:0.15em;text-transform:uppercase;color:#cbd5e1;opacity:0.55;pointer-events:none;z-index:30;">FINAL</div>'
                : '';

            return `
                <div class="preview-textual w-full h-full relative flex flex-col justify-center items-center px-10 pt-20 pb-8" style="background: radial-gradient(circle at 50% 35%, #1e3a8a 0%, #0f172a 45%, #020617 100%); font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
                    ${t}
                    <div class="textual-container w-full flex justify-start" style="max-width: 84%; padding-left: 5%;">
                        <div class="textual-content font-semibold text-white uppercase" style="text-align: left; width: 100%; font-weight: 600; line-height: 1.72; letter-spacing: 0.02em; text-shadow: 0 1px 4px rgba(0,0,0,0.8);">
                            ${typeof formatHymnText === 'function' ? formatHymnText(c) : escapeHtml(c)}
                        </div>
                    </div>
                    ${finalBadge}
                </div>
            `;
        } else {
            let u = typeof getImageURL === 'function' ? getImageURL(AppState.currentHymn, AppState.currentSlideIndex) : '';
            return `<div class="w-full h-full"><img src="${u}" data-original-src="${u}" class="w-full h-full object-cover" onerror="this.onerror=null;this.src='data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%231f2937%22%2F%3E%3Ctext%20fill%3D%22%23ef4444%22%20x%3D%2250%25%22%20y%3D%2250%25%22%20text-anchor%3D%22middle%22%20dy%3D%22.3em%22%3Eimagem%20n%C3%A3o%20encontrada%3C%2Ftext%3E%3C%2Fsvg%3E';console.error('[ALERTA DE DIRETÓRIO] Arquivo não localizado: '+this.getAttribute('data-original-src'));if(!window._imageErrorNotified){window._imageErrorNotified=true;showToast('Algumas imagens falharam. Verifique o console (F12) para a lista exata.');}"></div>`;
        }
    }
    return '<div class="w-full h-full flex items-center justify-center bg-black default-msg-text" style="color:#64748b;font-weight:900;letter-spacing:0.3em;text-transform:uppercase;text-shadow:2px 2px 4px rgba(0,0,0,0.5);">IGREJA CRISTÃ MARANATA</div>';
}

async function updateLocalPreview() {
    if (AppState.isFrozen) return;
    let pc = document.getElementById('preview-slide-content'); if (!pc) return;
    let nh = applyDim(getCurrentDisplayHTML());
    if (nh !== AppState.lastConsoleHtml) { pc.innerHTML = nh; AppState.lastConsoleHtml = nh; }
    void pc.offsetHeight;

    if (AppState.currentProjectedType === 'biblia' && !AppState.isBlank && !AppState.isFrozen) {
        const c = pc.querySelector('.preview-bible'), te = c?.querySelector('.verse-text-projector');
        if (c && te) { adjustFontSize(c, te); }
    }
    if (AppState.currentProjectedType === 'louvor' && AppState.currentHymn && AppState.currentHymn.isTextual && !AppState.isBlank && !AppState.isFrozen) {
        const wrapper = pc.querySelector('.preview-textual'), content = pc.querySelector('.textual-content'), title = pc.querySelector('.textual-title');
        if (title) title.style.fontSize = (pc.clientHeight * 0.068) + 'px';
        if (wrapper && content) adjustFontSize(wrapper, content, wrapper.clientHeight * 0.044);
    }
    const dt = pc.querySelector('.default-msg-text'); if (dt) dt.style.fontSize = (pc.clientHeight * 0.08) + 'px';
    if (typeof updateMediaControlsUI === 'function') updateMediaControlsUI();
    updateStatusBadge();
}
window.addEventListener('resize', updateLocalPreview);

function updateStatusBadge() {
    let b = document.getElementById('status-badge'); if (!b) return;
    let a = [];
    if (AppState.isFrozen) a.push('❄️ CONGELADO');
    if (AppState.isBlank) a.push('⬛ TELA PRETA');
    if (AppState.dimActive) a.push(`🌙 ESCURECIDO ${Math.round(AppState.dimOpacity * 100)}%`);
    if (AppState.currentProjectedType === 'gallery') a.push('🖼️ GALERIA');
    if (AppState.showClock) a.push('⏰ RELÓGIO ATIVO');
    if (AppState.countdownTarget) a.push('⏳ CONTAGEM');
    b.style.display = a.length ? 'block' : 'none';
    b.innerHTML = a.join(' | ');
}

async function sendStateToProjector(force) {
    if (!AppState.broadcastChannel || (AppState.isFrozen && !force)) return;
    let nh = (AppState.isFrozen && AppState.frozenState) ? AppState.frozenState.html : applyDim(getCurrentDisplayHTML());
    let countdownData = { active: false, text: '' };
    if (AppState.countdownTarget) {
        let diff = AppState.countdownTarget - Date.now();
        if (diff > 0) {
            let h = Math.floor(diff / 3600000), m = Math.floor((diff % 3600000) / 60000), s = Math.floor((diff % 60000) / 1000);
            countdownData.active = true; countdownData.text = `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
        }
    }
    let mediaUrlToSend = (!AppState.isBlank && AppState.currentProjectedType === 'gallery' && AppState.activeMediaURL) ? AppState.activeMediaURL : null;
    if (nh !== AppState.lastSentHtml || mediaUrlToSend !== AppState.lastSentMedia || force || countdownData.active || AppState.showClock) {
        AppState.lastSentHtml = nh; AppState.lastSentMedia = mediaUrlToSend;
        AppState.broadcastChannel.postMessage({ type: 'update', html: nh, mediaURL: mediaUrlToSend, alert: AppState.persistentAlertText, showClock: AppState.showClock, countdown: countdownData });
    }
}

async function projectSlide() { if (!AppState.isFrozen) { await updateLocalPreview(); await sendStateToProjector(); } }
function showDefaultMessage() { if (!AppState.currentHymn && !AppState.isBlank && AppState.currentProjectedType !== 'biblia' && AppState.currentProjectedType !== 'gallery') updateLocalPreview(); }

function initBroadcastChannel() {
    AppState.broadcastChannel = new BroadcastChannel('maranata_projetor');
    let lastProjHtml = "", lastProjMedia = "";
    AppState.broadcastChannel.onmessage = (e) => {
        if (e.data.type === 'update') {
            let r = document.getElementById('projector-root');
            if (r) {
                let cw = r.querySelector('#proj-content');
                if (!cw) {
                    r.innerHTML = ''; cw = document.createElement('div'); cw.id = 'proj-content'; cw.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:#000;'; r.appendChild(cw);
                    let ap = document.createElement('div'); ap.id = 'proj-alert-ph'; ap.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:9999;'; r.appendChild(ap);
                    let cp = document.createElement('div'); cp.id = 'proj-clock-ph'; cp.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:9998;'; r.appendChild(cp);
                }
                if (e.data.mediaURL && e.data.mediaURL !== lastProjMedia) {
                    if (lastProjMedia && typeof SmartMediaSystem !== 'undefined') SmartMediaSystem.destroy(cw);
                    if (typeof SmartMediaSystem !== 'undefined') {
                        cw.innerHTML = SmartMediaSystem.getHTML(e.data.mediaURL, 'player');
                        let m = SmartMediaSystem.parseMedia(e.data.mediaURL);
                        if (m && m.type === 'youtube') { let pd = cw.querySelector(`#yt-player-${m.ytId}`); if (pd) SmartMediaSystem.initYouTubeAPI(pd.id, m.ytId, m.startTime, (data) => { AppState.broadcastChannel.postMessage({type: 'media_heartbeat', data: data}); }); }
                    } else cw.innerHTML = `<img src="${e.data.mediaURL}" class="w-full h-full object-cover">`;
                    lastProjMedia = e.data.mediaURL; lastProjHtml = "";
                } else if (!e.data.mediaURL && e.data.html !== lastProjHtml) {
                    if (lastProjMedia && typeof SmartMediaSystem !== 'undefined') { SmartMediaSystem.destroy(cw); lastProjMedia = ""; }
                    cw.innerHTML = e.data.html; lastProjHtml = e.data.html; void cw.offsetHeight;
                    if (e.data.html.includes('preview-bible')) {
                        requestAnimationFrame(() => {
                            const c = cw.querySelector('.preview-bible'), te = c?.querySelector('.verse-text-projector');
                            if (c && te) adjustFontSize(c, te);
                        });
                    }
                    if (e.data.html.includes('preview-textual')) { const wrapper = cw.querySelector('.preview-textual'), content = cw.querySelector('.textual-content'); if (wrapper && content) adjustFontSize(wrapper, content, wrapper.clientHeight * 0.044); }
                    if (e.data.html.includes('default-msg-text')) { const dt = cw.querySelector('.default-msg-text'); if (dt) dt.style.fontSize = (r.clientHeight * 0.08) + 'px'; }
                }
                let ad = r.querySelector('.projector-alert');
                if (e.data.alert && e.data.alert.trim()) { if (!ad) { ad = document.createElement('div'); ad.className = 'projector-alert fade-in'; document.getElementById('proj-alert-ph').appendChild(ad); } if (ad.innerText !== e.data.alert) ad.innerText = e.data.alert; } else if (ad) ad.remove();
                let cd = r.querySelector('#proj-clock-elem');
                if (e.data.showClock) { if (!cd) { cd = document.createElement('div'); cd.id = 'proj-clock-elem'; cd.className = 'projector-clock fade-in'; document.getElementById('proj-clock-ph').appendChild(cd); } const uc = () => { if (cd) cd.innerText = new Date().toLocaleTimeString('pt-BR'); }; uc(); if (!window.clockInterval) window.clockInterval = setInterval(uc, 1000); } else if (cd) { cd.remove(); if (window.clockInterval) { clearInterval(window.clockInterval); window.clockInterval = null; } }
                let cdo = r.querySelector('#proj-countdown-elem');
                if (e.data.countdown && e.data.countdown.active) { if (!cdo) { cdo = document.createElement('div'); cdo.id = 'proj-countdown-elem'; cdo.className = 'projector-clock fade-in'; cdo.style.color = '#fbbf24'; cdo.style.right = 'auto'; cdo.style.left = '3%'; cdo.style.borderColor = 'rgba(251, 191, 36, 0.3)'; cdo.style.textShadow = '0 0 10px rgba(251, 191, 36, 0.5)'; document.getElementById('proj-clock-ph').appendChild(cdo); } if (cdo.innerText !== e.data.countdown.text) cdo.innerText = e.data.countdown.text; } else if (cdo) cdo.remove();
            }
        } else if (e.data.type === 'media_control') { if (typeof SmartMediaSystem !== 'undefined') SmartMediaSystem.control(e.data.action); }
        else if (e.data.type === 'media_heartbeat') { if (typeof handleMediaHeartbeat === 'function') handleMediaHeartbeat(e.data.data); }
        else if (e.data.type === 'requestState') sendStateToProjector(true);
        else if (e.data.type === 'projector-ready') sendStateToProjector(true);
        else if (e.data.type === 'projector-closed') { let dot = document.getElementById('status-dot'), txt = document.getElementById('projector-status-text'); if (dot) dot.className = "h-1.5 w-1.5 rounded-full bg-slate-600"; if (txt) txt.innerText = "Desconectado"; }
    };
}

async function launchProjectorWindow() {
    if (AppState.projectorWindow && !AppState.projectorWindow.closed) { AppState.projectorWindow.focus(); return; }
    let u = location.href.split('#')[0].split('?')[0] + '#projetor', l = 0, t = 0, w = 1280, h = 720, si = "";
    try {
        if ('getScreenDetails' in window) { const s = await window.getScreenDetails(); const sc = s.screens.find(s => !s.isPrimary); if (sc) { l = sc.availLeft; t = sc.availTop; w = sc.width; h = sc.height; si = `(Tela 2: ${w}x${h})`; showToast(`Projeção enviada para a segunda tela`); } else { const p = s.screens.find(s => s.isPrimary); if (p) { l = p.availLeft + p.availWidth; t = p.availTop; w = p.availWidth; h = p.availHeight; } si = "(Apenas uma tela)"; showToast("Arraste a janela para o projetor."); } } else throw new Error("API não suportada");
    } catch (e) { let pW = window.screen.availWidth, pH = window.screen.availHeight, pL = window.screen.availLeft || 0; l = pL < 0 ? pL - pW : pL + pW; t = window.screen.availTop || 0; w = pW; h = pH; si = "(Fallback manual)"; showToast("Detecção automática falhou."); }
    let ah = Math.round(w * 9 / 16); if (ah > h) { w = Math.round(h * 16 / 9); ah = h; } else h = ah;
    AppState.projectorWindow = window.open(u, "MaranataProjetor", `left=${l},top=${t},width=${w},height=${h},menubar=no,toolbar=no,resizable=yes`);
    if (!AppState.projectorWindow) { alert("Permita pop-ups!"); return; }
    document.getElementById('status-dot').className = "h-1.5 w-1.5 rounded-full bg-green-500"; document.getElementById('projector-status-text').innerText = "Conectado " + si;
    if (window.projHeartbeat) clearInterval(window.projHeartbeat);
    window.projHeartbeat = setInterval(() => {
        if (AppState.projectorWindow && !AppState.projectorWindow.closed && AppState.broadcastChannel) { if (!AppState.isFrozen) sendStateToProjector(true); }
        else if (AppState.projectorWindow && AppState.projectorWindow.closed) { clearInterval(window.projHeartbeat); document.getElementById('status-dot').className = "h-1.5 w-1.5 rounded-full bg-slate-600"; document.getElementById('projector-status-text').innerText = "Desconectado"; if (window.clockInterval) clearInterval(window.clockInterval); }
    }, 2000);
    AppState.projectorWindow.addEventListener('beforeunload', () => { if (AppState.broadcastChannel) AppState.broadcastChannel.postMessage({type: 'projector-closed'}); });
    AppState.projectorWindow.addEventListener('load', () => sendStateToProjector(true));
    AppState.projectorWindow.addEventListener('focus', () => sendStateToProjector(true));
}

function startProjectorMode() { initBroadcastChannel(); setTimeout(() => { AppState.broadcastChannel.postMessage({type: 'requestState'}); }, 100); setTimeout(() => { if (AppState.broadcastChannel) AppState.broadcastChannel.postMessage({type: 'projector-ready'}); }, 500); }
function toggleBlank() { if (AppState.isFrozen) { showToast("Ação Bloqueada: a tela está congelada."); return; } AppState.isBlank = !AppState.isBlank; projectSlide(); updateButtonsUI(); }
async function toggleFreeze() {
    if (!AppState.isFrozen && !AppState.currentHymn && AppState.currentProjectedType !== 'biblia' && AppState.currentProjectedType !== 'gallery' && !AppState.isBlank) { showToast("Nada para congelar"); return; }
    AppState.isFrozen = !AppState.isFrozen;
    if (AppState.isFrozen) { AppState.frozenState = { html: applyDim(getCurrentDisplayHTML()) }; await updateLocalPreview(); showToast("Tela congelada"); if (AppState.currentProjectedType === 'gallery') sendMediaCommand('pause'); }
    else { AppState.frozenState = null; await updateLocalPreview(); await sendStateToProjector(true); showToast("Descongelado"); }
    updateButtonsUI(); updateStatusBadge();
}
function toggleClock() { if (AppState.isFrozen) { showToast("Ação Bloqueada"); return; } AppState.showClock = !AppState.showClock; updateButtonsUI(); updateStatusBadge(); sendStateToProjector(true); }

function updateButtonsUI() {
    let b = document.getElementById('btn-blank'); if (b) b.innerHTML = `<i class="fa-regular fa-eye-slash mr-2"></i> ${AppState.isBlank ? "Restaurar" : "Tela Preta"}`;
    let c = document.getElementById('btn-clock'); if (c) { if (AppState.showClock) { c.classList.add('bg-red-700', 'text-white'); c.classList.remove('bg-slate-800', 'text-emerald-400'); } else { c.classList.remove('bg-red-700', 'text-white'); c.classList.add('bg-slate-800', 'text-emerald-400'); } }
    let f = document.getElementById('btn-freeze'); if (f) { if (AppState.isFrozen) { f.classList.add('btn-freeze-active'); f.innerHTML = `<i class="fa-solid fa-lock mr-2"></i> DESCONGELAR`; } else { f.classList.remove('btn-freeze-active'); f.innerHTML = `<i class="fa-solid fa-snowflake mr-2"></i> Congelar`; } }
    let d = document.getElementById('btn-dim'); if (d) { if (AppState.dimActive) { d.classList.add('bg-amber-700', 'text-white'); d.classList.remove('bg-slate-700', 'text-slate-300'); d.innerText = 'Desativar'; } else { d.classList.remove('bg-amber-700', 'text-white'); d.classList.add('bg-slate-700', 'text-slate-300'); d.innerText = 'Ativar'; } }
}

function projectLema() { if (AppState.isFrozen) { showToast("Bloqueado"); return; } document.activeElement?.blur(); AppState.currentProjectedType = 'gallery'; AppState.activeMediaURL = toAbsoluteURL('LEMA.PNG'); AppState.activeGalleryImageId = 'lema_static'; AppState.isBlank = false; document.getElementById('active-hymn-title').innerText = "LEMA"; addToHistory({type: 'gallery', id: 'lema', title: 'LEMA'}); updateLocalPreview(); sendStateToProjector(); updateButtonsUI(); }
function setAlert(txt) { let inp = document.getElementById('alert-input'); if (inp) { inp.value = txt; inp.focus(); } }
function sendPersistentAlert() { let inp = document.getElementById('alert-input'); if (!inp) return; let txt = inp.value.trim(); if (!txt) { showToast("Digite o aviso"); return; } AppState.persistentAlertText = txt; let area = document.getElementById('alert-persistent-area'), disp = document.getElementById('alert-text-display'); if (area && disp) { disp.innerText = txt; area.classList.remove('hidden'); area.classList.add('flex'); } inp.value = ''; sendStateToProjector(true); updateStatusBadge(); showToast("Aviso enviado"); }
function dismissAlert() { AppState.persistentAlertText = ""; let area = document.getElementById('alert-persistent-area'); if (area) { area.classList.add('hidden'); area.classList.remove('flex'); } sendStateToProjector(true); updateStatusBadge(); showToast("Aviso removido"); }
function toggleCountdown() { if (AppState.countdownTarget) { AppState.countdownTarget = null; updateStatusBadge(); sendStateToProjector(true); showToast("Contagem cancelada"); } else openModal('countdown-modal'); }
function closeCountdownModal() { closeModal('countdown-modal'); }
function startCountdownFromModal() { let inp = document.getElementById('countdown-input'); if (!inp || !inp.value) return; let parts = inp.value.split(':'), now = new Date(), target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), parseInt(parts[0]), parseInt(parts[1]), 0); if (target.getTime() <= now.getTime()) target.setDate(target.getDate() + 1); AppState.countdownTarget = target.getTime(); closeCountdownModal(); updateStatusBadge(); sendStateToProjector(true); showToast("Contagem iniciada"); }
function updateDimOpacity() { let s = document.getElementById('dim-slider'); if (s) { AppState.dimOpacity = parseFloat(s.value); if (AppState.dimActive) { updateLocalPreview(); sendStateToProjector(); updateStatusBadge(); } } }
function toggleDim() { AppState.dimActive = !AppState.dimActive; updateLocalPreview(); sendStateToProjector(); updateButtonsUI(); updateStatusBadge(); showToast(AppState.dimActive ? "Escurecimento ativado" : "Escurecimento desativado"); }
function sendMediaCommand(action) { if (AppState.broadcastChannel) AppState.broadcastChannel.postMessage({ type: 'media_control', action: action }); }

function clearProjectionScreen() {
    document.activeElement?.blur();
    AppState.currentHymn = null;
    AppState.currentBibleState = null;
    AppState.activeBibleVerseHtml = '';
    AppState.activeMediaURL = null;
    AppState.activeGalleryImageId = null;
    AppState.selectedGalleryImageId = null;
    AppState.currentSlideIndex = 0;
    AppState.isBlank = false;
    let t = document.getElementById('active-hymn-title');
    if (t) t.innerText = "Nenhum Louvor";
    updateRightPanelTitle();
    if (typeof renderSlidesGrid === 'function' && !AppState.isGalleryMode) renderSlidesGrid(null);
    updateLocalPreview();
    sendStateToProjector(true);
    updateButtonsUI();
    if (typeof atualizarDestaqueSetlist === 'function') atualizarDestaqueSetlist(null);
    showToast("Tela limpa");
}

function avancarProjecao() {
    if (!window.AppState || AppState.isFrozen) return;
    if (AppState.isBlank) {
        toggleBlank();
        return;
    }
    if (AppState.currentProjectedType === 'louvor' && AppState.currentHymn) {
        if (AppState.currentSlideIndex < AppState.currentHymn.qtd_slides - 1) {
            AppState.currentSlideIndex++;
            if (typeof renderSlidesGrid === 'function') renderSlidesGrid(AppState.currentHymn);
            if (typeof updateLocalPreview === 'function') updateLocalPreview();
            if (typeof sendStateToProjector === 'function') sendStateToProjector();
            if (typeof scrollToActiveSlide === 'function') scrollToActiveSlide();
        } else if (!AppState.isBlank) {
            toggleBlank();
        }
    } else if (AppState.currentProjectedType === 'biblia') {
        if (typeof navBible === 'function') navBible(1);
    } else if (AppState.currentProjectedType === 'gallery' && AppState.galleryImages?.length > 0) {
        let currIdx = AppState.galleryImages.findIndex(i => i.id === AppState.activeGalleryImageId);
        if (currIdx + 1 < AppState.galleryImages.length && typeof projectGalleryImage === 'function') {
            projectGalleryImage(AppState.galleryImages[currIdx + 1].id);
        } else {
            toggleBlank();
        }
    }
}

function voltarProjecao() {
    if (!window.AppState || AppState.isFrozen) return;
    if (AppState.isBlank) {
        toggleBlank();
        return;
    }
    if (AppState.currentProjectedType === 'louvor' && AppState.currentHymn) {
        if (AppState.currentSlideIndex > 0) {
            AppState.currentSlideIndex--;
            if (typeof renderSlidesGrid === 'function') renderSlidesGrid(AppState.currentHymn);
            if (typeof updateLocalPreview === 'function') updateLocalPreview();
            if (typeof sendStateToProjector === 'function') sendStateToProjector();
            if (typeof scrollToActiveSlide === 'function') scrollToActiveSlide();
        }
    } else if (AppState.currentProjectedType === 'biblia') {
        if (typeof navBible === 'function') navBible(-1);
    } else if (AppState.currentProjectedType === 'gallery' && AppState.galleryImages?.length > 0) {
        let currIdx = AppState.galleryImages.findIndex(i => i.id === AppState.activeGalleryImageId);
        if (currIdx - 1 >= 0 && typeof projectGalleryImage === 'function') {
            projectGalleryImage(AppState.galleryImages[currIdx - 1].id);
        }
    }
}

const keyboardShortcuts = {
    'ArrowRight': (e) => { e.preventDefault(); if (typeof avancarProjecao === 'function') avancarProjecao(); else if (typeof nextSlide === 'function') nextSlide(); },
    'ArrowLeft': (e) => { e.preventDefault(); if (typeof voltarProjecao === 'function') voltarProjecao(); else if (typeof prevSlide === 'function') prevSlide(); },
    'PageDown': (e) => { e.preventDefault(); if (typeof avancarProjecao === 'function') avancarProjecao(); else if (typeof nextSlide === 'function') nextSlide(); },
    'PageUp': (e) => { e.preventDefault(); if (typeof voltarProjecao === 'function') voltarProjecao(); else if (typeof prevSlide === 'function') prevSlide(); },
    'ArrowUp': (e) => { e.preventDefault(); if (typeof navigateSetlist === 'function') navigateSetlist(-1); },
    'ArrowDown': (e) => { e.preventDefault(); if (typeof navigateSetlist === 'function') navigateSetlist(1); },
    'KeyB': (e) => { e.preventDefault(); toggleBlank(); },
    'KeyO': (e) => { e.preventDefault(); toggleDim(); },
    'F2': (e) => { e.preventDefault(); if (typeof toggleGalleryMode === 'function') toggleGalleryMode(); },
    'F9': (e) => { e.preventDefault(); launchProjectorWindow(); },
    'F3': (e) => { handleSearchClear(e, 'F3'); },
    'F8': (e) => { handleSearchClear(e, 'F8'); }
};

function handleAddShortcut(e) {
    e.preventDefault();
    let activeTab = getActiveTab();
    if (activeTab === 'biblia') {
        if (AppState.currentBibleState) addBibleVerseToSetlist(AppState.currentBibleState.book, AppState.currentBibleState.chapter, AppState.currentBibleState.verses || AppState.currentBibleState.verse);
        else showToast("Selecione um versículo");
    } else if (activeTab === 'louvor') {
        if (AppState.lastPreviewedHymnDbKey) addToSetlist(AppState.lastPreviewedHymnDbKey);
        else showToast("Selecione um louvor");
    }
}

function handleSearchClear(e, k) {
    e.preventDefault();
    let isInput = document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName);
    if (!isInput) document.activeElement?.blur();

    if (k === 'F8') { if (typeof clearProjectionScreen === 'function') clearProjectionScreen(); return; }
    let activeTab = getActiveTab();
    if (activeTab === 'biblia') {
        let fs = document.getElementById('bible-fast-search');
        let fb = document.getElementById('bible-book');
        if (fs) fs.value = '';
        if (fb) fb.value = '';
        if (typeof loadChapters === 'function') loadChapters();
        if (fs) fs.focus();
        showToast("Busca limpa");
    } else if (activeTab === 'louvor') {
        let si = document.getElementById('search-input');
        if (si) {
            si.value = '';
            si.focus();
            if (typeof filterHymnsDebounced === 'function') filterHymnsDebounced();
        }
        showToast("Busca limpa");
    }
}

document.addEventListener('contextmenu', function(e) {
    if (!['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)) e.preventDefault();
}, false);

window.addEventListener('keydown', (e) => {
    if (window.name === 'MaranataProjetor' || location.hash.includes('projetor')) return;

    if (['F1', 'F4', 'F5', 'F6', 'F7', 'F10'].includes(e.key) || e.key === 'F12' || (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'i' || e.key === 'J' || e.key === 'j' || e.key === 'C' || e.key === 'c')) || (e.ctrlKey && (e.key === 'u' || e.key === 'U'))) { e.preventDefault(); return false; }

    if (e.code === 'Escape') {
        if (AppState.persistentAlertText) dismissAlert();
        else {
            let tm = document.getElementById('temp-hymn-modal');
            let hm = document.getElementById('help-modal');
            let cm = document.getElementById('countdown-modal');
            let om = document.getElementById('online-media-modal');
            if (tm && !tm.classList.contains('hidden') && typeof closeTempHymnModal === 'function') closeTempHymnModal();
            else if (hm && !hm.classList.contains('hidden')) closeHelpModal();
            else if (cm && !cm.classList.contains('hidden')) closeCountdownModal();
            else if (om && !om.classList.contains('hidden')) closeOnlineMediaModal();
            else if (AppState.isBlank) toggleBlank();
            else return;
        }
        e.preventDefault(); return;
    }

    if (e.ctrlKey || e.metaKey || e.altKey) return;

    let aIsSI = document.activeElement && document.activeElement.classList.contains('setlist-item');
    let aIsHI = document.activeElement && document.activeElement.classList.contains('history-item');
    let isI = document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName);

    if (!aIsSI && !aIsHI && !isI) { if (document.activeElement && (document.activeElement.tagName === 'BUTTON' || document.activeElement.tagName === 'DIV')) document.activeElement.blur(); }
    if (isI && !['F3', 'F8'].includes(e.code)) return;

    if (e.code === 'Space' || e.code === 'Enter') {
        if (AppState.selectedSetlistIndices && AppState.selectedSetlistIndices.length > 0 && typeof projectSelectedSetlistItems === 'function') {
            e.preventDefault(); projectSelectedSetlistItems();
            if (document.activeElement) document.activeElement.blur();
            return;
        } else if (AppState.selectedQueueItem && typeof handleItemProjection === 'function') {
            e.preventDefault(); handleItemProjection(AppState.selectedQueueItem);
            if (document.activeElement) document.activeElement.blur();
            return;
        }
    }

    if (e.code === 'NumpadAdd' || e.code === 'Equal') { handleAddShortcut(e); return; }
    if (!isI) {
        if (e.code === 'KeyA') { e.preventDefault(); let ai = document.getElementById('alert-input'); if (ai) ai.focus(); return; }
        if (e.code === 'KeyL') { e.preventDefault(); toggleModoLeitura(); return; }
    }

    const a = keyboardShortcuts[e.code];
    if (a) a(e);
}, true);
