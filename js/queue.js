const ehTelaoAgora = () => (typeof window !== 'undefined' && (window.name === "MaranataProjetor" || (window.location && ((window.location.search || '').includes('projetor=1') || (window.location.hash || '').includes('projetor')))));
const HORAS_EXPIRA_FILA = 12; /* v3.4.29: a fila apaga sozinha depois deste tempo sem alteração (ex.: montou às 19h; no outro dia, 12h depois, já nasce vazia). Mude este número para ajustar. */
function saveSetlist() { try { localStorage.setItem('maranata_setlist', JSON.stringify({ itens: AppState.setlist, salvo_em: Date.now() })); } catch(e) {} }
function lerFilaSalva() { /* v3.4.29: lê o formato novo {itens, salvo_em} e o antigo (array puro) */ try { let s = localStorage.getItem('maranata_setlist'); if (!s) return null; let d = JSON.parse(s); if (Array.isArray(d)) return { itens: d, salvo_em: null }; if (d && Array.isArray(d.itens)) return { itens: d.itens, salvo_em: d.salvo_em || null }; return null; } catch (e) { return null; } }
function verificarExpiracaoFila(avisar) { /* v3.4.29: fila com mais de HORAS_EXPIRA_FILA sem alteração é apagada sozinha (só a lista do console — telão e Histórico não são mexidos) */ if (typeof ehTelaoAgora === 'function' && ehTelaoAgora()) return; try { let f = lerFilaSalva(); if (!f || !f.itens.length) return; if (f.salvo_em === null) { AppState.setlist = f.itens; saveSetlist(); return; } if (Date.now() - f.salvo_em <= HORAS_EXPIRA_FILA * 60 * 60 * 1000) return; AppState.setlist = []; AppState.selectedQueueItem = null; AppState.selectedSetlistIndices = []; AppState.activeBibleReferences = []; saveSetlist(); renderSetlist(); if (avisar && typeof showToast === 'function') showToast('Fila anterior apagada automaticamente (mais de ' + HORAS_EXPIRA_FILA + 'h sem uso)'); } catch (e) {} }
if (typeof window !== 'undefined' && !ehTelaoAgora()) setInterval(() => verificarExpiracaoFila(true), 60000); /* v3.4.29: conferência a cada 1 min no console (apaga ao vivo se passar das 12h) */

function loadSavedSetlist() {
    /* v3.4.29: carrega o formato novo {itens, salvo_em} (ou o antigo, array) e já aplica a expiração de 12h */
    let f = lerFilaSalva();
    if (f) AppState.setlist = f.itens;
    verificarExpiracaoFila(true);
    renderSetlist();
}

function clearSetlistOnly() { 
    if(!AppState.setlist.length) return; 
    AppState.setlist = []; AppState.selectedQueueItem = null; AppState.selectedSetlistIndices = []; AppState.activeBibleReferences = [];
    saveSetlist(); renderSetlist(); showToast("Fila limpa"); 
}

function moveSetlistItem(fromIndex, toIndex) {
    if (fromIndex < 0 || fromIndex >= AppState.setlist.length || toIndex < 0 || toIndex >= AppState.setlist.length) return;
    let item = AppState.setlist.splice(fromIndex, 1)[0];
    AppState.setlist.splice(toIndex, 0, item);
    AppState.selectedQueueItem = item; AppState.selectedSetlistIndices = [toIndex]; lastSelectedSetlistIndex = toIndex;
    saveSetlist(); renderSetlist();
}

let draggedSetlistIndex = null;

function renderSetlist() {
    let c = document.getElementById('setlist-container');
    if (!c) return;
    if (!AppState.setlist.length) { c.innerHTML = '<div class="text-center text-slate-600 text-[10px] py-4">Fila vazia. Adicione louvores ou versículos.</div>'; return; }
    c.innerHTML = '';
    AppState.setlist.forEach((item, index) => {
        let isProj = false;
        if (item.type === 'hymn' && AppState.currentProjectedType === 'louvor' && AppState.currentHymn && AppState.currentHymn.db_key === item.db_key) {
            isProj = true;
        } else if (item.type === 'bible' && AppState.currentProjectedType === 'biblia') {
            if (AppState.activeBibleReferences && AppState.activeBibleReferences.includes(item.reference)) {
                isProj = true;
            } else if (AppState.currentBibleState && item.bookIndex === AppState.currentBibleState.book && item.chapterIndex === AppState.currentBibleState.chapter) {
                if (AppState.currentBibleState.verses && AppState.currentBibleState.verses.includes(item.verseIndex)) isProj = true;
                else if (AppState.currentBibleState.verse === item.verseIndex) isProj = true;
            }
        } else if (item.type === 'gallery' && AppState.currentProjectedType === 'gallery' && AppState.activeGalleryImageId === item.id) {
            isProj = true;
        }

        let isSelected = AppState.selectedSetlistIndices.includes(index);
        let cls = isProj ? 'projetando border-indigo-500 bg-indigo-950/60' : (isSelected ? 'border-indigo-400/80 bg-slate-800' : 'border-slate-800/60 bg-slate-900/60 hover:bg-slate-800/80');

        let d = document.createElement('div');
        d.className = `setlist-item flex items-center justify-between p-1.5 rounded-lg border transition-colors cursor-grab active:cursor-grabbing ${cls}`;
        d.dataset.dbkey = item.db_key || ''; d.dataset.reference = item.reference || ''; d.draggable = true;

        d.ondragstart = (e) => { draggedSetlistIndex = index; e.dataTransfer.effectAllowed = 'move'; d.classList.add('opacity-50'); };
        d.ondragend = () => { draggedSetlistIndex = null; d.classList.remove('opacity-50'); document.querySelectorAll('.setlist-item').forEach(el => el.classList.remove('border-t-2', 'border-t-indigo-400', 'border-b-2', 'border-b-indigo-400')); };
        d.ondragover = (e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; d.classList.add('border-t-2', 'border-t-indigo-400'); };
        d.ondragleave = () => { d.classList.remove('border-t-2', 'border-t-indigo-400'); };
        d.ondrop = (e) => { e.preventDefault(); d.classList.remove('border-t-2', 'border-t-indigo-400'); if (draggedSetlistIndex !== null && draggedSetlistIndex !== index) moveSetlistItem(draggedSetlistIndex, index); };

        d.onclick = (e) => {
            let tempSelection = [...(AppState.selectedSetlistIndices || [])];
            if (e.shiftKey && lastSelectedSetlistIndex !== null) {
                let start = Math.min(lastSelectedSetlistIndex, index), end = Math.max(lastSelectedSetlistIndex, index);
                tempSelection = [];
                for (let j = start; j <= end; j++) {
                    if (tempSelection.length < 4) tempSelection.push(j);
                    else { showToast("Limite de 4 itens atingido."); break; }
                }
            } else if (e.ctrlKey || e.metaKey) {
                let idx = tempSelection.indexOf(index);
                if (idx > -1) tempSelection.splice(idx, 1);
                else {
                    if (tempSelection.length >= 4) showToast("Limite de 4 itens atingido.");
                    else { tempSelection.push(index); lastSelectedSetlistIndex = index; }
                }
            } else { tempSelection = [index]; lastSelectedSetlistIndex = index; }

            tempSelection.sort((a, b) => a - b);
            AppState.selectedSetlistIndices = tempSelection;
            AppState.selectedQueueItem = item; 
            renderSetlist();
            if (item.type === 'hymn' && tempSelection.length === 1) previewHymn(item.db_key);
            if (item.type === 'bible' && tempSelection.length === 1) { if (typeof syncBiblePanel === 'function') syncBiblePanel(item.bookIndex, item.chapterIndex, item.verses || [item.verseIndex], item.version); }
        };

        d.ondblclick = () => projectSelectedSetlistItems();

        let tagHtml = '';
        if (item.type === 'hymn') {
            let lib = item.library || 'coletanea';
            let cor = lib === 'coletanea' ? 'text-blue-400 border-blue-800/50' : (lib === 'cia2027' ? 'text-violet-400 border-violet-800/50' : (lib === 'coletanea2027' ? 'text-cyan-400 border-cyan-800/50' : (lib === 'cia' ? 'text-pink-400 border-pink-800/50' : ((lib === 'avulsos' || lib === 'avulso2027') ? 'text-emerald-400 border-emerald-800/50' : 'text-amber-400 border-amber-800/50')))); /* v3.4.9: avulso2027 usa o mesmo selo verde do avulsos; v3.4.18: cia2027/coletanea2027 na fila e no histórico (mostravam ADD) */
            let sg = lib === 'coletanea' ? 'COL' : (lib === 'cia2027' ? 'CIA27' : (lib === 'coletanea2027' ? 'C27' : (lib === 'cia' ? 'CIA' : ((lib === 'avulsos' || lib === 'avulso2027') ? 'AVU' : 'ADD'))));
            tagHtml = `<span class="ml-1.5 text-[8px] font-black px-1 py-0.5 rounded border ${cor} bg-slate-950 shrink-0 whitespace-nowrap">${lib === 'coletanea' ? sg : `${sg} #${item.id || ''}`}</span>`;
        } else if (item.type === 'bible') { tagHtml = `<span class="ml-1.5 text-[8px] font-black px-1 py-0.5 rounded border text-purple-400 border-purple-800/50 bg-slate-950 shrink-0 whitespace-nowrap">BÍBLIA</span>`; } 
        else if (item.type === 'gallery') { tagHtml = `<span class="ml-1.5 text-[8px] font-black px-1 py-0.5 rounded border text-cyan-400 border-cyan-800/50 bg-slate-950 shrink-0 whitespace-nowrap">MÍDIA</span>`; }

        d.innerHTML = `<div class="flex items-center min-w-0 flex-1 overflow-hidden pointer-events-none"><i class="fa-solid fa-grip-vertical text-slate-600 text-[10px] mr-1.5 shrink-0"></i><span class="text-[9px] font-black text-slate-500 w-4 shrink-0">${index + 1}.</span><span class="text-[10px] font-bold text-slate-200 uppercase truncate leading-tight">${escapeHtml(item.title)}</span>${tagHtml}</div><div class="flex items-center gap-0.5 shrink-0 ml-1"><button onclick="event.stopPropagation(); moveSetlistItem(${index}, ${index - 1})" class="text-slate-500 hover:text-indigo-300 p-1 text-[9px] transition ${index === 0 ? 'opacity-20 pointer-events-none' : ''}" title="Subir posição"><i class="fa-solid fa-chevron-up"></i></button><button onclick="event.stopPropagation(); moveSetlistItem(${index}, ${index + 1})" class="text-slate-500 hover:text-indigo-300 p-1 text-[9px] transition ${index === AppState.setlist.length - 1 ? 'opacity-20 pointer-events-none' : ''}" title="Descer posição"><i class="fa-solid fa-chevron-down"></i></button><button onclick="event.stopPropagation(); removeSetlistItem(${index})" class="text-slate-500 hover:text-red-400 p-1 text-[11px] transition ml-1" title="Remover da fila"><i class="fa-solid fa-times"></i></button></div>`;
        c.appendChild(d);
    });
    if (window._queueScrollTarget !== null && window._queueScrollTarget !== undefined) {
        let idx = window._queueScrollTarget, el = c.querySelectorAll('.setlist-item')[idx];
        if (!el) window._queueScrollTarget = null;
        else if (c.offsetParent !== null) {
            window._queueScrollTarget = null;
            el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            el.style.boxShadow = '0 0 0 2px #6366f1';
            setTimeout(() => { el.style.boxShadow = ''; }, 1500);
        }
    }
}

function projectSelectedSetlistItems() {
    if (!AppState.selectedSetlistIndices || AppState.selectedSetlistIndices.length === 0) return;
    let itemsToProject = AppState.selectedSetlistIndices.map(i => AppState.setlist[i]);
    let firstItem = itemsToProject[0];
    let isAllBible = itemsToProject.every(it => it.type === 'bible');
    
    if (isAllBible && itemsToProject.length > 1) {
        if (typeof switchMainTab === 'function') switchMainTab('biblia', false);
        if (typeof projectMixedBibleItems === 'function') {
            projectMixedBibleItems(itemsToProject);
        } else {
            AppState.isBlank = false;
            let versesIndices = itemsToProject.map(it => parseInt(it.verseIndex));
            projectBibleVerse(firstItem.bookIndex, firstItem.chapterIndex, versesIndices, firstItem.version);
        }
    } else {
        handleItemProjection(firstItem);
    }
}

function handleItemProjection(item) {
    if (!item) return;
    /* NOVO: ao projetar da Fila/Histórico (clique duplo ou Espaço), abre a aba correspondente no painel */
    if (item.type === 'hymn') { if (typeof switchMainTab === 'function') switchMainTab('louvor', false); selectHymnFromSetlist(item.db_key); }
    else if (item.type === 'bible') { if (typeof switchMainTab === 'function') switchMainTab('biblia', false); AppState.isBlank = false; projectBibleVerse(item.bookIndex, item.chapterIndex, [item.verseIndex], item.version); } 
    else if (item.type === 'gallery') {
        AppState.isBlank = false;
        let img = AppState.galleryImages.find(g => g.id === item.id);
        if (img) projectGalleryImage(item.id);
        else if (item.data) { AppState.currentProjectedType = 'gallery'; AppState.activeMediaURL = item.data; AppState.activeGalleryImageId = item.id; AppState.selectedGalleryImageId = item.id; document.getElementById('active-hymn-title').innerText = (item.title || 'MÍDIA').toUpperCase(); updateLocalPreview(); sendStateToProjector(true); updateButtonsUI(); showToast('Projetando'); }
        else if (String(item.id).includes('lema')) projectLema();
        else showToast("Mídia não encontrada na galeria");
    }
}

function addGalleryToSetlist(item) {
    if (!item || !item.id) return;
    let data = (item.data && !String(item.data).startsWith('data:')) ? item.data : '';
    if (AppState.setlist.some(i => i.type === 'gallery' && (i.id === item.id || (data && i.data === data)))) { showToast("Já está na fila"); return; }
    AppState.setlist.push({ type: 'gallery', id: item.id, title: item.title || 'MÍDIA', data: data });
    saveSetlist(); window._queueScrollTarget = AppState.setlist.length - 1; renderSetlist(); showToast(`"${item.title || 'Mídia'}" na fila`);
}

function removeSetlistItem(index) {
    if (index >= 0 && index < AppState.setlist.length) {
        AppState.setlist.splice(index, 1);
        AppState.selectedSetlistIndices = [];
        lastSelectedSetlistIndex = null;
        saveSetlist(); renderSetlist();
    }
}

function navigateSetlist(direction) {
    if (!AppState.setlist.length) return;
    let currIdx = AppState.selectedSetlistIndices.length ? AppState.selectedSetlistIndices[0] : -1;
    let nextIdx = currIdx + direction;
    if (currIdx === -1) nextIdx = direction > 0 ? 0 : AppState.setlist.length - 1;

    if (nextIdx >= 0 && nextIdx < AppState.setlist.length) {
        let item = AppState.setlist[nextIdx];
        AppState.selectedQueueItem = item; AppState.selectedSetlistIndices = [nextIdx]; lastSelectedSetlistIndex = nextIdx;
        renderSetlist();
        if (item.type === 'hymn') previewHymn(item.db_key);
        if (item.type === 'bible') { if (typeof syncBiblePanel === 'function') syncBiblePanel(item.bookIndex, item.chapterIndex, item.verses || [item.verseIndex], item.version); }
        let items = document.querySelectorAll('#setlist-container .setlist-item');
        if (items[nextIdx]) items[nextIdx].scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
}

function switchSideTab(tab) {
    ['setlist', 'history', 'added'].forEach(t => {
        let btn = document.getElementById(`tab-${t}-btn`);
        let container = document.getElementById(`${t}-container`);
        if (btn) btn.className = t === tab ? 'text-[10px] font-black uppercase text-indigo-400 px-2 py-0.5 rounded bg-slate-900' : 'text-[10px] font-black uppercase text-slate-500 px-2 py-0.5 rounded hover:bg-slate-800 transition';
        if (container) container.classList.toggle('hidden', t !== tab);
    });
    if (tab === 'setlist') renderSetlist();
    else if (tab === 'history') renderHistory();
    else if (tab === 'added') renderAddedList();
}

function addToHistory(item) {
    if (!item) return;
    AppState.recentHistory = AppState.recentHistory.filter(h => {
        if (item.type === 'hymn' && h.type === 'hymn') return h.db_key !== item.db_key;
        if (item.type === 'bible' && h.type === 'bible') return h.id !== item.id;
        if (item.type === 'gallery' && h.type === 'gallery') return h.id !== item.id;
        return true;
    });
    AppState.recentHistory.unshift(item);
    if (AppState.recentHistory.length > 30) AppState.recentHistory.pop();
    try { localStorage.setItem('maranata_history', JSON.stringify(AppState.recentHistory)); } catch(e) {}
    renderHistory();
}

function renderHistory() {
    let c = document.getElementById('history-container');
    if (!c) return;
    if (!AppState.recentHistory.length) { c.innerHTML = '<div class="text-center text-slate-600 text-[10px] py-4">Nenhum item projetado recentemente.</div>'; return; }
    c.innerHTML = '';
    AppState.recentHistory.forEach((item) => {
        let d = document.createElement('div');
        d.className = "history-item flex items-center justify-between p-1.5 rounded-lg border border-slate-800/60 bg-slate-900/60 hover:bg-slate-800/80 transition-colors cursor-pointer";
        let tagHtml = '';
        if (item.type === 'hymn') {
            let lib = item.library || 'coletanea';
            let cor = lib === 'coletanea' ? 'text-blue-400 border-blue-800/50' : (lib === 'cia2027' ? 'text-violet-400 border-violet-800/50' : (lib === 'coletanea2027' ? 'text-cyan-400 border-cyan-800/50' : (lib === 'cia' ? 'text-pink-400 border-pink-800/50' : ((lib === 'avulsos' || lib === 'avulso2027') ? 'text-emerald-400 border-emerald-800/50' : 'text-amber-400 border-amber-800/50')))); /* v3.4.9: avulso2027 usa o mesmo selo verde do avulsos; v3.4.18: cia2027/coletanea2027 na fila e no histórico (mostravam ADD) */
            let sg = lib === 'coletanea' ? 'COL' : (lib === 'cia2027' ? 'CIA27' : (lib === 'coletanea2027' ? 'C27' : (lib === 'cia' ? 'CIA' : ((lib === 'avulsos' || lib === 'avulso2027') ? 'AVU' : 'ADD'))));
            tagHtml = `<span class="ml-1.5 text-[8px] font-black px-1 py-0.5 rounded border ${cor} bg-slate-950 shrink-0 whitespace-nowrap">${lib === 'coletanea' ? sg : `${sg} #${item.id || ''}`}</span>`;
        } else if (item.type === 'bible') { tagHtml = `<span class="ml-1.5 text-[8px] font-black px-1 py-0.5 rounded border text-purple-400 border-purple-800/50 bg-slate-950 shrink-0 whitespace-nowrap">BÍBLIA</span>`; } 
        else if (item.type === 'gallery') { tagHtml = `<span class="ml-1.5 text-[8px] font-black px-1 py-0.5 rounded border text-cyan-400 border-cyan-800/50 bg-slate-950 shrink-0 whitespace-nowrap">MÍDIA</span>`; }

        d.innerHTML = `<div class="flex items-center min-w-0 flex-1 overflow-hidden pointer-events-none"><span class="text-[10px] font-bold text-slate-200 uppercase truncate leading-tight">${escapeHtml(item.title)}</span>${tagHtml}</div><button onclick="event.stopPropagation(); reAddFromHistory('${encodeURIComponent(JSON.stringify(item)).replace(/'/g, '%27')}')" class="text-slate-500 hover:text-indigo-400 p-1 text-[11px] transition" title="Adicionar à fila"><i class="fa-solid fa-plus"></i></button>`;
        d.onclick = () => { if (item.type === 'hymn') previewHymn(item.db_key); };
        d.ondblclick = () => handleItemProjection(item);
        c.appendChild(d);
    });
}

function reAddFromHistory(jsonStr) {
    try {
        let item = JSON.parse(decodeURIComponent(jsonStr));
        if (item.type === 'hymn') addToSetlist(item.db_key);
        else if (item.type === 'bible') addBibleVerseToSetlist(item.bookIndex, item.chapterIndex, item.verseIndex);
        else if (item.type === 'gallery') addGalleryToSetlist(item);
    } catch(e) {}
}

function renderAddedList() {
    let c = document.getElementById('added-container');
    if (!c) return;
    let added = AppState.activeHymns.filter(h => h.library === 'adicionado');
    if (!added.length) { c.innerHTML = '<div class="text-center text-slate-600 text-[10px] py-4">Nenhum louvor na biblioteca Adicionado.</div>'; return; }
    c.innerHTML = '';
    added.forEach(h => {
        let d = document.createElement('div');
        d.className = "flex items-center justify-between p-1.5 rounded-lg border border-slate-800/60 bg-slate-900/60 hover:bg-slate-800/80 transition-colors cursor-pointer";
        d.innerHTML = `<div class="flex items-center min-w-0 flex-1 overflow-hidden pointer-events-none"><span class="text-[10px] font-bold text-slate-200 uppercase truncate leading-tight">${escapeHtml(h.title)}</span><span class="ml-1.5 text-[8px] font-black px-1 py-0.5 rounded border text-amber-400 border-amber-800/50 bg-slate-950 shrink-0 whitespace-nowrap">ADD #${h.id || ''}</span></div><button onclick="event.stopPropagation(); addToSetlist('${h.db_key}')" class="text-slate-500 hover:text-white p-1 text-[11px] transition" title="Adicionar à fila"><i class="fa-solid fa-plus"></i></button>`;
        d.onclick = () => previewHymn(h.db_key);
        d.ondblclick = () => addToSetlist(h.db_key);
        c.appendChild(d);
    });
}
