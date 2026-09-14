function saveSetlist() { 
    try { 
        localStorage.setItem('maranata_setlist', JSON.stringify(AppState.setlist)); 
    } catch(e) {} 
}

function loadSavedSetlist() { 
    try { 
        let s = localStorage.getItem('maranata_setlist'); 
        if(s) { 
            AppState.setlist = JSON.parse(s); 
            renderSetlist(); 
        } 
    } catch(e) {} 
}

function clearSetlistOnly() { 
    if(!AppState.setlist.length) return; 
    AppState.setlist = []; 
    AppState.selectedQueueItem = null; 
    saveSetlist(); 
    renderSetlist(); 
    showToast("Fila limpa"); 
}

function moveSetlistItem(fromIndex, toIndex) {
    if (fromIndex < 0 || fromIndex >= AppState.setlist.length || toIndex < 0 || toIndex >= AppState.setlist.length) return;
    let item = AppState.setlist.splice(fromIndex, 1)[0];
    AppState.setlist.splice(toIndex, 0, item);
    AppState.selectedQueueItem = item;
    saveSetlist();
    renderSetlist();
}

let draggedSetlistIndex = null;

function renderSetlist() {
    let c = document.getElementById('setlist-container');
    if (!c) return;
    if (!AppState.setlist.length) {
        c.innerHTML = '<div class="text-center text-slate-600 text-[10px] py-4">Fila vazia. Adicione louvores ou versículos.</div>';
        return;
    }
    c.innerHTML = '';
    AppState.setlist.forEach((item, index) => {
        let isProj = false;
        if (item.type === 'hymn' && AppState.currentProjectedType === 'louvor' && AppState.currentHymn && AppState.currentHymn.db_key === item.db_key) {
            isProj = true;
        } else if (item.type === 'bible' && AppState.currentProjectedType === 'biblia' && AppState.currentBibleState) {
            let b = getSelectedBible();
            if (b && b[item.bookIndex]) {
                let ref = `${b[item.bookIndex].name} ${item.chapterIndex + 1}:${item.verseIndex + 1}`;
                if (item.reference && item.reference.startsWith(ref)) isProj = true;
            }
        }

        let isSelected = AppState.selectedQueueItem && (
            (item.type === 'hymn' && AppState.selectedQueueItem.db_key === item.db_key) ||
            (item.type === 'bible' && AppState.selectedQueueItem.id === item.id) ||
            (item.type === 'gallery' && AppState.selectedQueueItem.id === item.id)
        );

        let cls = isProj ? 'projetando border-indigo-500 bg-indigo-950/60' : (isSelected ? 'border-indigo-400/80 bg-slate-800' : 'border-slate-800/60 bg-slate-900/60 hover:bg-slate-800/80');

        let d = document.createElement('div');
        d.className = `setlist-item flex items-center justify-between p-1.5 rounded-lg border transition-colors cursor-grab active:cursor-grabbing ${cls}`;
        d.dataset.dbkey = item.db_key || '';
        d.dataset.reference = item.reference || '';
        d.draggable = true;

        d.ondragstart = (e) => {
            draggedSetlistIndex = index;
            e.dataTransfer.effectAllowed = 'move';
            d.classList.add('opacity-50');
        };

        d.ondragend = () => {
            draggedSetlistIndex = null;
            d.classList.remove('opacity-50');
            document.querySelectorAll('.setlist-item').forEach(el => el.classList.remove('border-t-2', 'border-t-indigo-400', 'border-b-2', 'border-b-indigo-400'));
        };

        d.ondragover = (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            d.classList.add('border-t-2', 'border-t-indigo-400');
        };

        d.ondragleave = () => {
            d.classList.remove('border-t-2', 'border-t-indigo-400');
        };

        d.ondrop = (e) => {
            e.preventDefault();
            d.classList.remove('border-t-2', 'border-t-indigo-400');
            if (draggedSetlistIndex !== null && draggedSetlistIndex !== index) {
                moveSetlistItem(draggedSetlistIndex, index);
            }
        };

        let tagHtml = '';
        if (item.type === 'hymn') {
            let lib = item.library || 'coletanea';
            let cor = lib === 'coletanea' ? 'text-blue-400 border-blue-800/50' : (lib === 'cia' ? 'text-pink-400 border-pink-800/50' : (lib === 'avulsos' ? 'text-emerald-400 border-emerald-800/50' : 'text-amber-400 border-amber-800/50'));
            let sg = lib === 'coletanea' ? 'COL' : (lib === 'cia' ? 'CIA' : (lib === 'avulsos' ? 'AVU' : 'ADD'));
            let labelTag = lib === 'coletanea' ? sg : `${sg} #${item.id || ''}`;
            tagHtml = `<span class="ml-1.5 text-[8px] font-black px-1 py-0.5 rounded border ${cor} bg-slate-950 shrink-0 whitespace-nowrap">${labelTag}</span>`;
        } else if (item.type === 'bible') {
            tagHtml = `<span class="ml-1.5 text-[8px] font-black px-1 py-0.5 rounded border text-purple-400 border-purple-800/50 bg-slate-950 shrink-0 whitespace-nowrap">BÍBLIA</span>`;
        } else if (item.type === 'gallery') {
            tagHtml = `<span class="ml-1.5 text-[8px] font-black px-1 py-0.5 rounded border text-cyan-400 border-cyan-800/50 bg-slate-950 shrink-0 whitespace-nowrap">MÍDIA</span>`;
        }

        let isFirst = index === 0;
        let isLast = index === AppState.setlist.length - 1;

        d.innerHTML = `
            <div class="flex items-center min-w-0 flex-1 overflow-hidden pointer-events-none">
                <i class="fa-solid fa-grip-vertical text-slate-600 text-[10px] mr-1.5 shrink-0"></i>
                <span class="text-[9px] font-black text-slate-500 w-4 shrink-0">${index + 1}.</span>
                <span class="text-[10px] font-bold text-slate-200 uppercase truncate leading-tight">${escapeHtml(item.title)}</span>
                ${tagHtml}
            </div>
            <div class="flex items-center gap-0.5 shrink-0 ml-1">
                <button onclick="event.stopPropagation(); moveSetlistItem(${index}, ${index - 1})" class="text-slate-500 hover:text-indigo-300 p-1 text-[9px] transition ${isFirst ? 'opacity-20 pointer-events-none' : ''}" title="Subir posição">
                    <i class="fa-solid fa-chevron-up"></i>
                </button>
                <button onclick="event.stopPropagation(); moveSetlistItem(${index}, ${index + 1})" class="text-slate-500 hover:text-indigo-300 p-1 text-[9px] transition ${isLast ? 'opacity-20 pointer-events-none' : ''}" title="Descer posição">
                    <i class="fa-solid fa-chevron-down"></i>
                </button>
                <button onclick="event.stopPropagation(); removeSetlistItem(${index})" class="text-slate-500 hover:text-red-400 p-1 text-[11px] transition ml-1" title="Remover da fila">
                    <i class="fa-solid fa-times"></i>
                </button>
            </div>
        `;

        d.onclick = () => {
            AppState.selectedQueueItem = item;
            renderSetlist();
            // Com 1 clique simples, carrega a tela de slides imediatamente para visualização
            if (item.type === 'hymn') {
                previewHymn(item.db_key);
            }
        };

        d.ondblclick = () => {
            handleItemProjection(item);
        };

        c.appendChild(d);
    });
}

function handleItemProjection(item) {
    if (!item) return;
    if (item.type === 'hymn') {
        selectHymnFromSetlist(item.db_key);
    } else if (item.type === 'bible') {
        AppState.isBlank = false;
        projectBibleVerse(item.bookIndex, item.chapterIndex, item.verseIndex, item.version);
    } else if (item.type === 'gallery') {
        AppState.isBlank = false;
        let img = AppState.galleryImages.find(g => g.id === item.id);
        if (img) {
            projectGalleryImage(item.id);
        } else if (String(item.id).includes('lema')) {
            projectLema();
        } else {
            showToast("Mídia não encontrada na galeria");
        }
    }
}

function removeSetlistItem(index) {
    if (index >= 0 && index < AppState.setlist.length) {
        AppState.setlist.splice(index, 1);
        saveSetlist();
        renderSetlist();
    }
}

function navigateSetlist(direction) {
    if (!AppState.setlist.length) return;
    let currIdx = AppState.setlist.findIndex(item => AppState.selectedQueueItem && (
        (item.type === 'hymn' && item.db_key === AppState.selectedQueueItem.db_key) ||
        (item.type === 'bible' && item.id === AppState.selectedQueueItem.id) ||
        (item.type === 'gallery' && item.id === AppState.selectedQueueItem.id)
    ));

    let nextIdx = currIdx + direction;
    if (currIdx === -1) {
        nextIdx = direction > 0 ? 0 : AppState.setlist.length - 1;
    }

    if (nextIdx >= 0 && nextIdx < AppState.setlist.length) {
        let item = AppState.setlist[nextIdx];
        AppState.selectedQueueItem = item;
        renderSetlist();
        
        // Ao navegar pelas setas do teclado na fila, também já atualiza a tela de slides
        if (item.type === 'hymn') {
            previewHymn(item.db_key);
        }

        let items = document.querySelectorAll('#setlist-container .setlist-item');
        if (items[nextIdx]) {
            items[nextIdx].scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
    }
}

function switchSideTab(tab) {
    ['setlist', 'history', 'added'].forEach(t => {
        let btn = document.getElementById(`tab-${t}-btn`);
        let container = document.getElementById(`${t}-container`);
        if (btn) {
            if (t === tab) {
                btn.className = 'text-[10px] font-black uppercase text-indigo-400 px-2 py-0.5 rounded bg-slate-900';
            } else {
                btn.className = 'text-[10px] font-black uppercase text-slate-500 px-2 py-0.5 rounded hover:bg-slate-800 transition';
            }
        }
        if (container) {
            container.classList.toggle('hidden', t !== tab);
        }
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
    try {
        localStorage.setItem('maranata_history', JSON.stringify(AppState.recentHistory));
    } catch(e) {}
    renderHistory();
}

function renderHistory() {
    let c = document.getElementById('history-container');
    if (!c) return;
    if (!AppState.recentHistory.length) {
        c.innerHTML = '<div class="text-center text-slate-600 text-[10px] py-4">Nenhum item projetado recentemente.</div>';
        return;
    }
    c.innerHTML = '';
    AppState.recentHistory.forEach((item) => {
        let d = document.createElement('div');
        d.className = "history-item flex items-center justify-between p-1.5 rounded-lg border border-slate-800/60 bg-slate-900/60 hover:bg-slate-800/80 transition-colors cursor-pointer";
        
        let tagHtml = '';
        if (item.type === 'hymn') {
            let lib = item.library || 'coletanea';
            let cor = lib === 'coletanea' ? 'text-blue-400 border-blue-800/50' : (lib === 'cia' ? 'text-pink-400 border-pink-800/50' : (lib === 'avulsos' ? 'text-emerald-400 border-emerald-800/50' : 'text-amber-400 border-amber-800/50'));
            let sg = lib === 'coletanea' ? 'COL' : (lib === 'cia' ? 'CIA' : (lib === 'avulsos' ? 'AVU' : 'ADD'));
            let labelTag = lib === 'coletanea' ? sg : `${sg} #${item.id || ''}`;
            tagHtml = `<span class="ml-1.5 text-[8px] font-black px-1 py-0.5 rounded border ${cor} bg-slate-950 shrink-0 whitespace-nowrap">${labelTag}</span>`;
        } else if (item.type === 'bible') {
            tagHtml = `<span class="ml-1.5 text-[8px] font-black px-1 py-0.5 rounded border text-purple-400 border-purple-800/50 bg-slate-950 shrink-0 whitespace-nowrap">BÍBLIA</span>`;
        } else if (item.type === 'gallery') {
            tagHtml = `<span class="ml-1.5 text-[8px] font-black px-1 py-0.5 rounded border text-cyan-400 border-cyan-800/50 bg-slate-950 shrink-0 whitespace-nowrap">MÍDIA</span>`;
        }

        d.innerHTML = `
            <div class="flex items-center min-w-0 flex-1 overflow-hidden pointer-events-none">
                <span class="text-[10px] font-bold text-slate-200 uppercase truncate leading-tight">${escapeHtml(item.title)}</span>
                ${tagHtml}
            </div>
            <button onclick="event.stopPropagation(); reAddFromHistory('${escapeHtml(JSON.stringify(item).replace(/"/g, '&quot;'))}')" class="text-slate-500 hover:text-indigo-400 p-1 text-[11px] transition" title="Adicionar à fila">
                <i class="fa-solid fa-plus"></i>
            </button>
        `;

        d.onclick = () => {
            if (item.type === 'hymn') previewHymn(item.db_key);
        };

        d.ondblclick = () => handleItemProjection(item);
        c.appendChild(d);
    });
}

function reAddFromHistory(jsonStr) {
    try {
        let item = JSON.parse(jsonStr.replace(/&quot;/g, '"'));
        if (item.type === 'hymn') addToSetlist(item.db_key);
        else if (item.type === 'bible') addBibleVerseToSetlist(item.bookIndex, item.chapterIndex, item.verseIndex);
    } catch(e) {}
}

function renderAddedList() {
    let c = document.getElementById('added-container');
    if (!c) return;
    let added = AppState.activeHymns.filter(h => h.library === 'adicionado');
    if (!added.length) {
        c.innerHTML = '<div class="text-center text-slate-600 text-[10px] py-4">Nenhum louvor na biblioteca Adicionado.</div>';
        return;
    }
    c.innerHTML = '';
    added.forEach(h => {
        let d = document.createElement('div');
        d.className = "flex items-center justify-between p-1.5 rounded-lg border border-slate-800/60 bg-slate-900/60 hover:bg-slate-800/80 transition-colors cursor-pointer";
        d.innerHTML = `
            <div class="flex items-center min-w-0 flex-1 overflow-hidden pointer-events-none">
                <span class="text-[10px] font-bold text-slate-200 uppercase truncate leading-tight">${escapeHtml(h.title)}</span>
                <span class="ml-1.5 text-[8px] font-black px-1 py-0.5 rounded border text-amber-400 border-amber-800/50 bg-slate-950 shrink-0 whitespace-nowrap">ADD #${h.id || ''}</span>
            </div>
            <button onclick="event.stopPropagation(); addToSetlist('${h.db_key}')" class="text-slate-500 hover:text-white p-1 text-[11px] transition" title="Adicionar à fila">
                <i class="fa-solid fa-plus"></i>
            </button>
        `;
        d.onclick = () => previewHymn(h.db_key);
        d.ondblclick = () => addToSetlist(h.db_key);
        c.appendChild(d);
    });
}
