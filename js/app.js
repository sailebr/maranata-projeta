window.AppState = {
    activeHymns: [], setlist: [],
    recentHistory: (() => { try { return JSON.parse(localStorage.getItem('maranata_history') || '[]'); } catch(e) { return []; } })(),
    currentHymn: null, currentSlideIndex: 0, currentProjectedType: 'louvor',
    activeBibleVerseHtml: '', activeGalleryImageId: null, selectedGalleryImageId: null, activeMediaURL: null, currentBibleState: null, activeBibleReferences: [],
    projectorWindow: null, isBlank: false, isFrozen: false, frozenState: null, persistentAlertText: "", showClock: false, broadcastChannel: null,
    galleryDB: null, galleryImages: [], isGalleryMode: false,
    dimActive: false, dimOpacity: 0.3, lastSentHtml: "", lastConsoleHtml: "", lastSentMedia: null,
    currentHymnsRenderQueue: [], hymnsRenderIndex: 0, lastPreviewedHymnDbKey: null,
    selectedQueueItem: null, selectedSetlistIndices: [], countdownTarget: null,
    // NOVO: imagem de transição (projetada ao terminar o louvor em vez da tela preta)
    transitionImageId: (() => { try { return localStorage.getItem('maranata_transition_image') || null; } catch(e) { return null; } })()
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

// =============================================================================
// NOVO: Sistema de Imagem de Transição
// Permite que o operador escolha uma imagem da galeria para ser projetada
// automaticamente ao terminar o último slide de um louvor (em vez da tela preta).
// =============================================================================

// Define/remove a imagem de transição (toggle). Chamado pelo botão 🚩 na galeria.
window.setTransitionImage = function (id) {
    if (AppState.transitionImageId === id) {
        // Clicou na mesma imagem: remove a transição (volta ao padrão = tela preta)
        AppState.transitionImageId = null;
        try { localStorage.removeItem('maranata_transition_image'); } catch (e) {}
        showToast("Transição removida — volta ao padrão (tela preta)");
    } else {
        AppState.transitionImageId = id;
        try { localStorage.setItem('maranata_transition_image', id); } catch (e) {}
        let img = AppState.galleryImages.find(i => i.id === id);
        let nm = img ? (img.name || 'imagem') : 'imagem';
        showToast("Imagem de transição definida: " + nm);
    }
    if (AppState.isGalleryMode && typeof renderGalleryGrid === 'function') renderGalleryGrid();
    if (typeof updateTransitionBadge === 'function') updateTransitionBadge();
};

// Cria uma BARRA de status própria ACIMA da grade da galeria (não grudada no título).
// A barra só existe/fica visível quando a galeria está aberta.
window.ensureTransitionBadge = function () {
    // Se a galeria não está aberta, remove a barra se existir e sai.
    if (!AppState.isGalleryMode) {
        let bar = document.getElementById('transition-status-bar');
        if (bar) bar.remove();
        return;
    }
    let grid = document.getElementById('slides-grid');
    if (!grid) return;
    // Procura o container pai da grade (geralmente é o painel direito)
    let container = grid.parentElement;
    if (!container) return;
    // Cria a barra uma única vez, inserida ANTES da grade (acima dela)
    let bar = document.getElementById('transition-status-bar');
    if (!bar) {
        bar = document.createElement('div');
        bar.id = 'transition-status-bar';
        bar.className = 'flex items-center justify-between gap-2 bg-slate-900/80 border border-slate-700 rounded-lg px-2 py-1 mb-1.5 text-[10px]';
        container.insertBefore(bar, grid);
    }
    // Dentro da barra: badge (esquerda) + dica (direita)
    let badge = bar.querySelector('#transition-status-badge');
    if (!badge) {
        badge = document.createElement('div');
        badge.id = 'transition-status-badge';
        badge.className = 'flex items-center gap-1 font-bold';
        bar.appendChild(badge);
    }
    let hint = bar.querySelector('#transition-status-hint');
    if (!hint) {
        hint = document.createElement('div');
        hint.id = 'transition-status-hint';
        hint.className = 'text-slate-500 text-[9px] font-semibold';
        hint.innerText = 'Botão 🚩 na imagem = definir transição';
        bar.appendChild(hint);
    }
    if (typeof updateTransitionBadge === 'function') updateTransitionBadge();
};

// Atualiza o conteúdo visual do badge de status (dentro da barra).
window.updateTransitionBadge = function () {
    let badge = document.getElementById('transition-status-badge');
    if (!badge) return;
    if (AppState.transitionImageId) {
        let img = AppState.galleryImages.find(i => i.id === AppState.transitionImageId);
        let nm = img ? (img.name || 'imagem') : 'imagem (removida)';
        let safe = escapeHtml(nm).substring(0, 22);
        badge.className = 'flex items-center gap-1 bg-amber-900/60 border border-amber-500 px-2 py-0.5 rounded-full text-amber-200 font-bold text-[10px]';
        badge.innerHTML = '<i class="fa-solid fa-flag text-amber-400"></i> Transição: ' + safe;
        badge.title = 'Clique para remover a imagem de transição';
        badge.style.cursor = 'pointer';
        badge.onclick = function () {
            if (confirm('Remover a imagem de transição? Voltará ao padrão (tela preta).')) {
                setTransitionImage(AppState.transitionImageId);
            }
        };
    } else {
        badge.className = 'flex items-center gap-1 bg-slate-800 border border-slate-700 px-2 py-0.5 rounded-full text-slate-400 font-bold text-[10px]';
        badge.innerHTML = '<i class="fa-solid fa-flag text-slate-600"></i> Transição: Tela preta (padrão)';
        badge.title = 'Nenhuma imagem de transição selecionada';
        badge.style.cursor = 'default';
        badge.onclick = null;
    }
};
