const AppState = {
    activeHymns: [], 
    setlist: [], 
    recentHistory: (() => { try { return JSON.parse(localStorage.getItem('maranata_history') || '[]'); } catch(e) { return []; } })(),
    currentHymn: null, currentSlideIndex: 0, currentProjectedType: 'louvor',
    activeBibleVerseHtml: '', activeGalleryImage: null, activeGalleryImageId: null, selectedGalleryImageId: null, activeMediaURL: null, currentBibleState: null,
    projectorWindow: null, isBlank: false, isFrozen: false, frozenState: null, persistentAlertText: "", showClock: false, broadcastChannel: null,
    galleryDB: null, galleryImages: [], isGalleryMode: false,
    dimActive: false, dimOpacity: 0.3, lastSentHtml: "", lastConsoleHtml: "", lastSentMedia: null,
    currentHymnsRenderQueue: [], hymnsRenderIndex: 0, lastPreviewedHymnDbKey: null,
    selectedQueueItem: null, peer: null, remoteConn: null, countdownTarget: null
};
const libraryPaths = { coletanea: localStorage.getItem('path_coletanea') || "COLETANEA/", cia: localStorage.getItem('path_cia') || "CIA/", avulsos: localStorage.getItem('path_avulsos') || "AVULSOS/", adicionado: localStorage.getItem('path_adicionado') || "ADICIONADO/" };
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

function showToast(m) { let t = document.createElement('div'); t.className = 'toast'; t.innerText = m; document.body.appendChild(t); setTimeout(() => t.remove(), 2500); }
function toAbsoluteURL(r) { if (!r) return ''; if (r.startsWith('data:') || r.startsWith('http')) return r; try { return new URL(r, location.href).href; } catch (e) { return r; } }
function toggleModoLeitura() { document.body.classList.toggle('modo-leitura'); let b = document.getElementById('btn-modo-leitura'); if (document.body.classList.contains('modo-leitura')) { b.classList.replace('bg-slate-800', 'bg-indigo-600'); b.classList.replace('text-slate-300', 'text-white'); showToast("Modo de Leitura ATIVADO"); } else { b.classList.replace('bg-indigo-600', 'bg-slate-800'); b.classList.replace('text-white', 'text-slate-300'); showToast("Modo de Leitura DESATIVADO"); } }

// --- FUNÇÕES DE ACESSIBILIDADE (WAI-ARIA) ---
let lastFocusedElement = null;

function openModal(modalId) {
    let modal = document.getElementById(modalId);
    if (!modal) return;
    lastFocusedElement = document.activeElement;
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    let firstInput = modal.querySelector('input, textarea, select, button');
    if (firstInput) setTimeout(() => firstInput.focus(), 50);
}

function closeModal(modalId) {
    let modal = document.getElementById(modalId);
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
        lastFocusedElement.focus();
        lastFocusedElement = null;
    } else {
        document.body.focus();
    }
}
// ---------------------------------------------

function openHelpModal() { openModal('help-modal'); }
function closeHelpModal() { closeModal('help-modal'); }

function debounce(fn, delay) {
    let timer;
    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), delay);
    };
}
