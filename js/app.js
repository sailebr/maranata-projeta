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

function nextSlide() {
    if (AppState.currentProjectedType === 'louvor' && AppState.currentHymn) {
        if (AppState.currentSlideIndex < AppState.currentHymn.qtd_slides - 1) {
            AppState.currentSlideIndex++;
            if(typeof renderSlidesGrid === 'function') renderSlidesGrid(AppState.currentHymn);
            if(typeof updateLocalPreview === 'function') updateLocalPreview();
            if(typeof sendStateToProjector === 'function') sendStateToProjector();
            if(typeof scrollToActiveSlide === 'function') scrollToActiveSlide();
        } else {
            if (!AppState.isBlank) {
                AppState.isBlank = true;
                if(typeof projectSlide === 'function') projectSlide();
                if(typeof updateButtonsUI === 'function') updateButtonsUI();
                showToast("Fim do louvor (Tela Preta ativada)");
            }
        }
    } else if (AppState.currentProjectedType === 'biblia') {
        if (typeof navBible === 'function') navBible(1);
    } else if (AppState.currentProjectedType === 'gallery' && AppState.galleryImages.length > 0) {
        let currIdx = AppState.galleryImages.findIndex(i => i.id === AppState.activeGalleryImageId);
        let nextIdx = currIdx + 1;
        if (nextIdx < AppState.galleryImages.length) {
            if(typeof projectGalleryImage === 'function') projectGalleryImage(AppState.galleryImages[nextIdx].id);
        } else {
            if (!AppState.isBlank) {
                AppState.isBlank = true;
                if(typeof projectSlide === 'function') projectSlide();
                if(typeof updateButtonsUI === 'function') updateButtonsUI();
                showToast("Fim da galeria (Tela Preta ativada)");
            }
        }
    }
}

function prevSlide() {
    if (AppState.currentProjectedType === 'louvor' && AppState.currentHymn) {
        if (AppState.currentSlideIndex > 0) {
            AppState.currentSlideIndex--;
            if(typeof renderSlidesGrid === 'function') renderSlidesGrid(AppState.currentHymn);
            if(typeof updateLocalPreview === 'function') updateLocalPreview();
            if(typeof sendStateToProjector === 'function') sendStateToProjector();
            if(typeof scrollToActiveSlide === 'function') scrollToActiveSlide();
        }
    } else if (AppState.currentProjectedType === 'biblia') {
        if (typeof navBible === 'function') navBible(-1);
    } else if (AppState.currentProjectedType === 'gallery' && AppState.galleryImages.length > 0) {
        let currIdx = AppState.galleryImages.findIndex(i => i.id === AppState.activeGalleryImageId);
        let prevIdx = currIdx - 1;
        if (prevIdx >= 0) {
            if(typeof projectGalleryImage === 'function') projectGalleryImage(AppState.galleryImages[prevIdx].id);
        }
    }
}

function clearProjectionScreen() {
    AppState.currentHymn = null;
    AppState.activeBibleVerseHtml = '';
    AppState.activeGalleryImageId = null;
    AppState.activeMediaURL = null;
    AppState.currentBibleState = null;
    AppState.currentSlideIndex = 0;
    AppState.isBlank = false;
    AppState.activeBibleReferences = [];
    let activeTitle = document.getElementById('active-hymn-title');
    if (activeTitle) activeTitle.innerText = "Nenhum Louvor";
    updateRightPanelTitle();
    if(typeof renderSlidesGrid === 'function') renderSlidesGrid(null);
    if(typeof updateLocalPreview === 'function') updateLocalPreview();
    if(typeof sendStateToProjector === 'function') sendStateToProjector(true);
    if(typeof updateButtonsUI === 'function') updateButtonsUI();
    if(typeof atualizarDestaqueSetlist === 'function') atualizarDestaqueSetlist(null);
    showToast("Tela limpa");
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
        if(typeof startProjectorMode === 'function') startProjectorMode();
        return;
    }
    if(typeof loadHymnsFromLocalStorage === 'function') loadHymnsFromLocalStorage();
    if(typeof loadSavedSetlist === 'function') loadSavedSetlist();
    if(typeof initBroadcastChannel === 'function') initBroadcastChannel();
    if(typeof loadSavedBibleVersion === 'function') loadSavedBibleVersion();
    if(typeof showDefaultMessage === 'function') showDefaultMessage();
    if(typeof updateLocalPreview === 'function') updateLocalPreview();
    if(typeof updateStatusBadge === 'function') updateStatusBadge();
    if(typeof renderHistory === 'function') renderHistory();
    if(typeof initBible === 'function') setTimeout(initBible, 500);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', aguardarCiaEInicializar); else aguardarCiaEInicializar();
window.addEventListener('beforeunload', (e) => {
    if (AppState.persistentAlertText || (AppState.projectorWindow && !AppState.projectorWindow.closed) || (AppState.currentProjectedType === 'gallery' && AppState.activeMediaURL)) { e.preventDefault(); e.returnValue = 'Você tem uma projeção ativa. Deseja sair?'; }
});
