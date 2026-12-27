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
    awaitingHymnKey: null, awaitingSlideIndex: 0,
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
    cia2027: localStorage.getItem('path_cias2027') || "CIAS2027/",
    cia: localStorage.getItem('path_cia') || "CIA/",
    avulsos: localStorage.getItem('path_avulsos') || "AVULSOS/",
    adicionado: localStorage.getItem('path_adicionado') || "ADICIONADO/",
    coletanea2027: localStorage.getItem('path_coletanea2027') || "COLETANEA2027/"
};
// v3.4.14: CIA 2027 é biblioteca própria (projeção por imagem); 'cia' fica só p/ histórico
// antigo projetar (não aparece mais no seletor). v3.3.3: Coletânea 2027 idem biblioteca normal.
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

function switchMainTab(tab, focar = true) {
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
        // focar=false (projeção da Fila/Histórico): troca a aba sem roubar o foco — setas/Espaço seguem funcionando
        if (focar) { let searchInput = document.getElementById('search-input'); if (searchInput) searchInput.focus(); }
    } else if (tab === 'biblia') {
        tabBibliaBtn.className = "flex-1 py-1.5 text-[10px] font-black uppercase text-indigo-400 border-b-2 border-indigo-500 bg-slate-800/40";
        tabLouvorBtn.className = "flex-1 py-1.5 text-[10px] font-black uppercase text-slate-500 border-b-2 border-transparent";
        contentBiblia.classList.remove('hidden'); contentBiblia.classList.add('flex');
        contentLouvor.classList.add('hidden'); contentLouvor.classList.remove('flex');
        if (focar) {
            let bibleSearch = document.getElementById('bible-fast-search');
            if (bibleSearch) {
                bibleSearch.focus();
                bibleSearch.dispatchEvent(new Event('input', { bubbles: true }));
            }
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

// ============ NOVO (v3.2.0): selo de versão, aviso de atualização, ============
// ============ mini-log de erros com diagnóstico e backup em JSON ==============
const VERSAO_SISTEMA = '3.4.33'; /* v3.4.33: cache-busting (?v=) nos scripts locais + fallback no botão de projeção */
(function () { let e = document.getElementById('selo-versao'); if (e) e.innerText = 'v' + VERSAO_SISTEMA; })(); // v3.2.4: selo mostra a versão completa (era só major.minor)
try { fetch('VERSAO.txt?t=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.text() : Promise.reject()).then(t => { let v = t.trim(); if (!v) return; let s = document.getElementById('selo-versao'); if (s) s.innerText = 'v' + v; let b = document.getElementById('versao-sistema-badge'); if (b) b.textContent = 'versão ' + v; }).catch(() => {}); } catch (e) {} // v3.4.3: selo/badge passam a seguir o VERSAO.txt publicado (não travam mais na versão gravada no código)
function registrarErro(m) { try { let l = JSON.parse(localStorage.getItem('maranata_erros') || '[]'); l.unshift({ d: new Date().toISOString().slice(0, 19).replace('T', ' '), m: String(m).slice(0, 220) }); if (l.length > 30) l.length = 30; localStorage.setItem('maranata_erros', JSON.stringify(l)); } catch (e) {} }
window.onerror = function (msg, src, lin, col) { registrarErro(msg + ' @ ' + String(src || '').split('/').pop() + ':' + lin + ':' + col); };
window.addEventListener('unhandledrejection', (e) => registrarErro('Promise: ' + ((e.reason && (e.reason.stack || e.reason.message)) || e.reason)));
function coletarDiagnostico() { let erros = []; try { erros = JSON.parse(localStorage.getItem('maranata_erros') || '[]'); } catch (e) {} return ['Maranata Projeta — diagnóstico', 'Versão: ' + VERSAO_SISTEMA, 'Data: ' + new Date().toLocaleString('pt-BR'), 'Página: ' + location.href, 'Navegador: ' + navigator.userAgent, '', 'Erros recentes (' + erros.length + '):'].concat(erros.map(x => '[' + x.d + '] ' + x.m)).join('\n'); }
function copiarDiagnostico() { let txt = coletarDiagnostico(); let ok = () => showToast('Diagnóstico copiado — cole numa mensagem p/ mim'); if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok).catch(() => prompt('Copie o diagnóstico:', txt)); else prompt('Copie o diagnóstico:', txt); }
/* v3.4.15: aviso mostra UMA vez por versão (memorizado em localStorage) e nunca duplica na tela —
   antes voltava a cada reabrir enquanto o app.js velho ficava no cache do navegador. */
function checarVersao() { if (document.getElementById('aviso-nova-versao')) return; let visto = null; try { visto = localStorage.getItem('aviso_versao_visto'); } catch (e) {} fetch('VERSAO.txt?t=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.text() : Promise.reject()).then(t => { let v = t.trim(); if (v && v !== VERSAO_SISTEMA && visto !== v) { try { localStorage.setItem('aviso_versao_visto', v); } catch (e) {} let a = document.createElement('div'); a.id = 'aviso-nova-versao'; a.style.cssText = 'position:fixed;bottom:20px;left:50%;transform:translateX(-50%);z-index:1001;background:#1d4ed8;color:#fff;padding:10px 18px;border-radius:40px;font:600 12px Inter,sans-serif;box-shadow:0 4px 12px rgba(0,0,0,.4);cursor:pointer'; a.innerText = '🔄 Nova versão disponível (' + v + ') — clique aqui para atualizar'; a.title = 'Recarrega a página (o F5 é bloqueado de propósito)'; a.onclick = () => location.reload(); document.body.appendChild(a); setTimeout(() => { let x = document.getElementById('aviso-nova-versao'); if (x) x.remove(); }, 30000); } }).catch(() => {}); }
setTimeout(checarVersao, 8000);
const CHAVES_BACKUP = ['maranata_setlist', 'maranata_history', 'maranata_temp_hymns', 'maranata_transition_image', 'path_coletanea', 'path_cia', 'path_avulsos', 'path_adicionado', 'path_coletanea2027', 'bible_version'];
function gerarBackupJSON() { let chaves = {}; CHAVES_BACKUP.forEach(k => { let v = localStorage.getItem(k); if (v !== null) chaves[k] = v; }); return { app: 'maranata-projeta', tipo: 'backup-pc', versao: VERSAO_SISTEMA, data: new Date().toISOString(), chaves: chaves }; }
function exportarBackup() { let a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(gerarBackupJSON(), null, 1)], { type: 'application/json' })); a.download = 'maranata_backup_' + new Date().toISOString().slice(0, 10) + '.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); showToast('Backup baixado'); }
function aplicarBackupJSON(obj) { if (!obj || obj.tipo !== 'backup-pc' || !obj.chaves) { showToast('Arquivo de backup inválido'); return false; } let n = 0; Object.keys(obj.chaves).forEach(k => { try { localStorage.setItem(k, obj.chaves[k]); n++; } catch (e) {} }); return n; }
function importarBackup(input) { let f = input.files && input.files[0]; if (!f) return; let r = new FileReader(); r.onload = () => { try { let n = aplicarBackupJSON(JSON.parse(r.result)); if (n !== false) { showToast('Backup restaurado (' + n + ' itens) — recarregando'); setTimeout(() => location.reload(), 1200); } } catch (e) { showToast('Arquivo de backup inválido'); } input.value = ''; }; r.readAsText(f); }
// ========================= FIM DO BLOCO v3.2.0 ================================
// ============ v3.3.16: botão "Teste" (teste de saúde v3.2.6) foi substituído ============
// O botão agora é "Atualizar" (window.atualizarBancos, definido em js/hymns.js junto
// do bloco c27): baixa os textos mais recentes e ressincroniza a Coletânea 2027.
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
    try { await Promise.all([ waitForCondition(() => typeof bancoCias2027 !== 'undefined'), waitForCondition(() => typeof bancoLouvores !== 'undefined'), waitForCondition(() => typeof bancoAvulso2027 !== 'undefined'), waitForCondition(() => typeof bancoAdd !== 'undefined') ]); } catch (e) { return; } // v3.4.14: espera o bancoCias2027 (CIA 2027 no lugar do CIA antigo)
    let isP = window.name === "MaranataProjetor" || location.search.includes('projetor=1') || location.hash.includes('projetor');
    if (isP) {
        document.documentElement.style.background = '#000'; document.body.style.background = '#000';
        document.body.innerHTML = `<div id="projector-bg" style="width:100vw;height:100vh;background:#000;display:flex;align-items:center;justify-content:center;overflow:hidden;cursor:none !important;"><div id="projector-root" style="aspect-ratio:16/9;width:100%;max-height:100vh;max-width:177.777vh;position:relative;overflow:hidden;background:#000;"></div></div>`;
        document.getElementById('projector-bg').addEventListener('dblclick', () => { if (!document.fullscreenElement) { document.documentElement.requestFullscreen().catch(err => console.log(err)); } else { document.exitFullscreen(); } });
        // ============ NOVO (v3.2.1): tecla F e tentativa automática de ============
        // ============ tela cheia na janela de projeção (silencioso) ============
        window.addEventListener('keydown', (e) => {
            if (e.key !== 'f' && e.key !== 'F' && e.code !== 'KeyF') return; // v3.2.5: aceita também e.code p/ cobrir layouts de teclado
            if (document.fullscreenElement) document.exitFullscreen();
            else document.documentElement.requestFullscreen().catch(err => console.log(err));
        });
        // Tenta tela cheia sozinho ao abrir (ideal com 2ª tela). Sem gesto do
        // usuário o navegador costuma bloquear; se bloquear, falha em silêncio
        // e o duplo-clique/tecla F continuam funcionando normalmente.
        setTimeout(() => { if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {}); }, 400);
        // v3.2.3: a dica em texto que aparecia aqui foi REMOVIDA — nada pode
        // aparecer no telão. A orientação ficou no Guia de Atalhos (ajuda).
        // ======================= FIM DO BLOCO v3.2.1/3 ===========================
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
    // MODIFICADO: se a versão salva não for a ARC (única que vem com a página),
    // espera ela carregar antes de montar a aba Bíblia; depois pré-carrega as
    // demais versões em segundo plano para a troca ficar instantânea no culto.
    let vs = null; try { vs = localStorage.getItem('bible_version'); } catch (e) {}
    let fimInitBiblia = () => { initBible(); if (typeof preCarregarBiblias === 'function') preCarregarBiblias(); };
    if (vs && ['ARA', 'NVI'].includes(vs) && typeof garantirBiblia === 'function') garantirBiblia(vs, fimInitBiblia);
    else setTimeout(fimInitBiblia, 500);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', aguardarCiaEInicializar); else aguardarCiaEInicializar();

window.addEventListener('beforeunload', (e) => {
    /* v3.4.32: ao sair do app com o telão aberto, DESATIVA a projeção (tela limpa +
       fecha a janela no telão) em vez de deixar a janela órfã com conteúdo parado */
    if (AppState.projectorWindow && !AppState.projectorWindow.closed) { try { AppState.broadcastChannel.postMessage({ type: 'projetor-desativar' }); } catch (err) {} }
    if (AppState.persistentAlertText || (AppState.projectorWindow && !AppState.projectorWindow.closed) || (AppState.currentProjectedType === 'gallery' && AppState.activeMediaURL)) { e.preventDefault(); e.returnValue = 'Você tem uma projeção ativa. Deseja sair?'; }
});

window.setTransitionImage = function (id) {
    if (AppState.transitionImageId === id) {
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
    if (typeof updateGalleryTitle === 'function') updateGalleryTitle();
};

window.updateGalleryTitle = function () {
    let t = document.getElementById('right-panel-title');
    if (!t) return;
    if (!AppState.isGalleryMode) return;
    let base = '<i class="fa-regular fa-images mr-1 text-indigo-400"></i> Galeria';
    if (AppState.transitionImageId) {
        let img = AppState.galleryImages.find(i => i.id === AppState.transitionImageId);
        let nm = img ? (img.name || 'imagem') : 'imagem';
        nm = escapeHtml(nm).substring(0, 20);
        base += ` <span class="text-amber-400 text-[9px] font-bold ml-1">🚩 ${nm}</span>`;
    }
    t.innerHTML = base;
};
