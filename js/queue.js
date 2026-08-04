let countdownInterval = null;
let addedRenderQueue = [];
let addedRenderIndex = 0;
const ADDED_PER_PAGE = 30;

function switchSideTab(t) {
    let sb = document.getElementById('tab-setlist-btn'), hb = document.getElementById('tab-history-btn'), ab = document.getElementById('tab-added-btn');
    let sc = document.getElementById('setlist-container'), hc = document.getElementById('history-container'), ac = document.getElementById('added-container');
    
    sb.className = "text-[10px] font-black uppercase text-slate-500 px-2 py-0.5 rounded hover:bg-slate-800 transition";
    hb.className = "text-[10px] font-black uppercase text-slate-500 px-2 py-0.5 rounded hover:bg-slate-800 transition";
    ab.className = "text-[10px] font-black uppercase text-slate-500 px-2 py-0.5 rounded hover:bg-slate-800 transition";
    sc.classList.add('hidden');
    hc.classList.add('hidden');
    ac.classList.add('hidden');

    if (t === 'setlist') {
        sb.className = "text-[10px] font-black uppercase text-indigo-400 px-2 py-0.5 rounded bg-slate-900";
        sc.classList.remove('hidden');
    } else if (t === 'history') {
        hb.className = "text-[10px] font-black uppercase text-indigo-400 px-2 py-0.5 rounded bg-slate-900";
        hc.classList.remove('hidden');
        renderHistory();
    } else if (t === 'added') {
        ab.className = "text-[10px] font-black uppercase text-indigo-400 px-2 py-0.5 rounded bg-slate-900";
        ac.classList.remove('hidden');
        renderAddedHymns();
    }
}

const saveHistory = () => localStorage.setItem('maranata_history', JSON.stringify(AppState.recentHistory));

const addToHistory = i => {
    AppState.recentHistory = AppState.recentHistory.filter(x => x.id !== i.id);
    AppState.recentHistory.unshift(i);
    if (AppState.recentHistory.length > 25) AppState.recentHistory.pop();
    saveHistory();
    if (!document.getElementById('history-container').classList.contains('hidden')) renderHistory();
};

function renderHistory() {
    let c = document.getElementById('history-container');
    if (!AppState.recentHistory.length) { c.innerHTML = '<div class="text-center text-slate-600 text-[9px] py-2">Histórico vazio</div>'; return; }
    c.innerHTML = '';
    AppState.recentHistory.forEach((i, idx) => {
        let d = document.createElement('div');
        d.className = "history-item bg-slate-800/30 hover:bg-slate-700/60 rounded flex justify-between items-center px-1.5 py-1 cursor-pointer border border-transparent mb-0.5";
        if (AppState.selectedQueueItem && ((i.type === 'bible' && i.reference === AppState.selectedQueueItem.reference) || (i.type !== 'bible' && i.db_key === AppState.selectedQueueItem.db_key))) d.classList.add('queue-selected');
        if (AppState.currentProjectedType === 'biblia' && i.type === 'bible' && AppState.activeBibleVerseHtml.includes(i.title)) d.classList.add('bg-indigo-900/40', 'border-indigo-500/50');
        else if (AppState.currentProjectedType === 'louvor' && i.type === 'hymn' && AppState.currentHymn && AppState.currentHymn.db_key === i.db_key) d.classList.add('bg-indigo-900/40', 'border-indigo-500/50');
        else if (AppState.currentProjectedType === 'gallery' && i.type === 'gallery' && AppState.activeGalleryImageId === i.id) d.classList.add('bg-indigo-900/40', 'border-indigo-500/50');
        
        let t = null;
        d.onclick = (e) => {
            if (e.target.closest('button')) return;
            clearTimeout(t);
            document.activeElement?.blur();
            document.querySelectorAll('.queue-selected').forEach(el => el.classList.remove('queue-selected'));
            d.classList.add('queue-selected'); AppState.selectedQueueItem = i;
            t = setTimeout(() => { if (i.type !== 'bible' && i.type !== 'gallery') previewHymn(i.db_key); }, 200);
        };
        d.ondblclick = (e) => { if (e.target.closest('button')) return; clearTimeout(t); handleItemProjection(i); };
        
        let ic = i.type === 'bible' ? '<i class="fa-solid fa-book-bible text-slate-500 mr-2 text-[10px]"></i>' : (i.type === 'gallery' ? '<i class="fa-regular fa-image text-slate-500 mr-2 text-[10px]"></i>' : '<i class="fa-solid fa-music text-slate-500 mr-2 text-[10px]"></i>');
        d.innerHTML = `<div class="flex-1 flex items-center overflow-hidden text-slate-400 pointer-events-none">${ic}<span class="text-[9px] font-bold uppercase truncate">${escapeHtml(i.title)}</span></div><span class="text-[9px] text-slate-500 ml-2">${idx + 1}</span>`;
        c.appendChild(d);
    });
}

function renderAddedHymns() {
    let c = document.getElementById('added-container');
    addedRenderQueue = AppState.activeHymns.filter(h => h.library === 'adicionado');
    
    addedRenderQueue.sort((a, b) => {
        let valA = parseInt(String(a.id).replace(/\D/g, '')) || 0;
        let valB = parseInt(String(b.id).replace(/\D/g, '')) || 0;
        return valB - valA; 
    });

    if (!addedRenderQueue.length) { 
        c.innerHTML = '<div class="text-center text-slate-600 text-[9px] py-2">Nenhum louvor adicionado.</div>'; 
        return; 
    }
    
    c.innerHTML = '';
    c.removeEventListener('scroll', handleAddedScroll);
    c.addEventListener('scroll', handleAddedScroll);
    addedRenderIndex = 0;
    renderNextAddedBatch();
}

function handleAddedScroll(e) {
    let c = e.target;
    if (c.scrollTop + c.clientHeight >= c.scrollHeight - 50) renderNextAddedBatch();
}

function renderNextAddedBatch() {
    if (addedRenderIndex >= addedRenderQueue.length) return; 
    let c = document.getElementById('added-container');
    let f = document.createDocumentFragment();
    let e = Math.min(addedRenderIndex + ADDED_PER_PAGE, addedRenderQueue.length);
    
    for (let i = addedRenderIndex; i < e; i++) {
        let h = addedRenderQueue[i];
        let d = document.createElement('div');
        d.className = "history-item bg-slate-800/30 hover:bg-slate-700/60 rounded flex justify-between items-center px-1.5 py-1 cursor-pointer border border-transparent mb-0.5";
        
        if (AppState.currentProjectedType === 'louvor' && AppState.currentHymn && AppState.currentHymn.db_key === h.db_key) {
            d.classList.add('bg-indigo-900/40', 'border-indigo-500/50');
        }
        
        d.onclick = () => {
            previewHymn(h.db_key);
        };
        
        d.ondblclick = () => {
            addToSetlist(h.db_key);
        };
        
        let ic = '<i class="fa-solid fa-music text-slate-500 mr-2 text-[10px]"></i>';
        d.innerHTML = `<div class="flex-1 flex items-center overflow-hidden text-slate-400 pointer-events-none">${ic}<span class="text-[9px] font-bold uppercase truncate">${escapeHtml(h.title)}</span></div><span class="text-[9px] text-slate-500 ml-2">${i + 1}</span>`;
        f.appendChild(d);
    }
    c.appendChild(f);
    addedRenderIndex = e;
}

function clearSetlistOnly() { AppState.setlist = []; saveSetlist(); renderSetlist(); AppState.selectedQueueItem = null; showToast("Fila limpa"); }

function clearProjectionScreen() {
    document.activeElement?.blur(); AppState.currentHymn = null; if (!AppState.isGalleryMode) renderSlidesGrid(null);
    AppState.activeBibleVerseHtml = ''; AppState.currentBibleState = null; AppState.activeGalleryImage = null; AppState.activeMediaURL = null; AppState.activeGalleryImageId = null; AppState.selectedGalleryImageId = null; AppState.currentProjectedType = 'louvor';
    document.getElementById('active-hymn-title').innerText = "NADA SELECIONADO";
    document.querySelectorAll('#verses-list > div').forEach(el => { el.classList.remove('bg-indigo-900/60', 'border-indigo-500'); el.classList.add('border-transparent'); });
    document.querySelectorAll('#setlist-container .setlist-item').forEach(el => el.classList.remove('projetando'));
    let b = document.getElementById('tab-content-biblia');
    if (b && !b.classList.contains('hidden')) {
        document.getElementById('bible-fast-search').value = ''; document.getElementById('bible-book').value = ''; document.getElementById('bible-chapter').innerHTML = '<option value="">Capítulo</option>'; document.getElementById('bible-chapter').value = ''; document.getElementById('bible-verse-select').innerHTML = '<option value="">Ir Para</option>'; document.getElementById('label-chapter').innerText = 'Capítulo'; document.getElementById('label-verse').innerText = 'Versículo'; renderBibleBookList(); document.getElementById('bible-fast-search').focus();
    }
    AppState.isBlank = false; updateButtonsUI(); showDefaultMessage(); projectSlide(); renderHistory(); renderAddedHymns(); showToast("Tela limpa");
}

const saveSetlist = () => localStorage.setItem('maranata_img_setlist', JSON.stringify(AppState.setlist));
const loadSavedSetlist = () => { 
    let s = localStorage.getItem('maranata_img_setlist'); 
    if (s) { 
        try { 
            AppState.setlist = JSON.parse(s); 
            renderSetlist(); 
        } catch(e) { 
            AppState.setlist = []; 
        } 
    } 
};

function renderSetlist() {
    let c = document.getElementById('setlist-container');
    if (!AppState.setlist.length) { c.innerHTML = '<div class="text-center text-slate-600 text-[10px] py-4">Fila vazia</div>'; return; }
    c.innerHTML = '';
    AppState.setlist.forEach((i, idx) => {
        let d = document.createElement('div');
        d.className = "setlist-item bg-slate-800/40 hover:bg-slate-700/80 rounded mb-0.5 flex justify-between items-center group px-1.5 py-0.5 border border-transparent transition-colors cursor-pointer";
        if (AppState.selectedQueueItem && ((i.type === 'bible' && i.reference === AppState.selectedQueueItem.reference) || (i.type !== 'bible' && i.db_key === AppState.selectedQueueItem.db_key))) d.classList.add('queue-selected');
        if (i.type === 'bible') d.setAttribute('data-reference', i.title); else d.setAttribute('data-dbkey', i.db_key);
        
        let t = null;
        d.onclick = (e) => {
            if (e.target.closest('button')) return;
            clearTimeout(t);
            document.activeElement?.blur();
            document.querySelectorAll('.queue-selected').forEach(el => el.classList.remove('queue-selected'));
            d.classList.add('queue-selected'); AppState.selectedQueueItem = i;
            t = setTimeout(() => {
                if (i.type === 'bible') {
                    let b = getSelectedBible();
                    if (b && b[i.bookIndex]) {
                        switchMainTab('biblia', false);
                        setTimeout(() => {
                            document.getElementById('bible-version').value = i.version; initBible();
                            document.getElementById('bible-book').value = i.bookIndex; loadChapters();
                            document.getElementById('bible-chapter').value = i.chapterIndex; loadVerses();
                            setTimeout(() => selectBibleVerse(i.bookIndex, i.chapterIndex, i.verseIndex), 200);
                        }, 100);
                    }
                } else previewHymn(i.db_key);
            }, 200);
        };
        d.ondblclick = (e) => { if (e.target.closest('button')) return; clearTimeout(t); handleItemProjection(i); };
        
        let ic = i.type === 'bible' ? '<i class="fa-solid fa-book-bible text-indigo-400 mr-1.5 text-[10px]"></i>' : (i.isTextual ? '<i class="fa-regular fa-file-lines text-indigo-400 mr-1.5 text-[10px]"></i>' : '<i class="fa-solid fa-music text-indigo-400 mr-1.5 text-[10px]"></i>');
        d.innerHTML = `<div class="flex-1 flex items-center min-w-0 pr-1 pointer-events-none">${ic}<span class="text-[9px] font-bold text-slate-200 uppercase truncate">${escapeHtml(i.title)}</span></div><div class="flex gap-1 opacity-10 group-hover:opacity-100 transition-opacity"><button onclick="moveSetlistItem(${idx},-1);event.stopPropagation();" tabindex="-1" class="text-slate-400 hover:text-white px-1.5"><i class="fa-solid fa-chevron-up text-[9px]"></i></button><button onclick="moveSetlistItem(${idx},1);event.stopPropagation();" tabindex="-1" class="text-slate-400 hover:text-white px-1.5"><i class="fa-solid fa-chevron-down text-[9px]"></i></button><button onclick="removeFromSetlist(${idx});event.stopPropagation();" tabindex="-1" class="text-red-400 hover:text-red-300 pl-1.5 border-l border-slate-600"><i class="fa-regular fa-trash-can text-[10px]"></i></button></div>`;
        c.appendChild(d);
    });
}

function handleItemProjection(i) {
    if (AppState.isFrozen) { showToast("Ação Bloqueada: a tela está congelada."); return; }
    if (!i) return;
    if (i.type === 'bible') projectBibleVerse(i.bookIndex, i.chapterIndex, i.verseIndex, i.version);
    else if (i.type === 'gallery') { AppState.isBlank = false; projectGalleryImage(i.id); }
    else selectHymnFromSetlist(i.db_key);
}

function moveSetlistItem(i, d) {
    let n = i + d; if (n < 0 || n >= AppState.setlist.length) return;
    [AppState.setlist[i], AppState.setlist[n]] = [AppState.setlist[n], AppState.setlist[i]];
    saveSetlist(); renderSetlist();
    if (AppState.currentHymn) atualizarDestaqueSetlist(AppState.currentHymn.db_key);
    else if (AppState.currentBibleState) { let b = getSelectedBible(), bk = b[AppState.currentBibleState.book]; atualizarDestaqueSetlist(`${bk.name} ${AppState.currentBibleState.chapter + 1}:${AppState.currentBibleState.verse + 1}`); }
}

function removeFromSetlist(i) {
    let r = AppState.setlist[i];
    AppState.setlist.splice(i, 1); saveSetlist(); renderSetlist();
    if (AppState.selectedQueueItem && ((r.type === 'bible' && AppState.selectedQueueItem.reference === r.reference) || (r.type !== 'bible' && AppState.selectedQueueItem.db_key === r.db_key))) AppState.selectedQueueItem = null;
    showToast("Removido");
}

function updateRightPanelTitle(h = null) {
    let t = document.getElementById('right-panel-title');
    if (AppState.isGalleryMode) { t.innerHTML = `<i class="fa-regular fa-images mr-1 text-indigo-400"></i> Galeria Externa`; }
    else if (h) { let si = (h === AppState.currentHymn) ? `(${AppState.currentSlideIndex + 1}/${h.qtd_slides})` : ''; t.innerHTML = `<i class="fa-solid fa-music mr-1 text-indigo-400"></i> ${h.title} <span class="text-slate-500 ml-1 text-[8px]">${si}</span>`; }
    else if (AppState.currentHymn) { t.innerHTML = `<i class="fa-solid fa-music mr-1 text-indigo-400"></i> ${AppState.currentHymn.title} <span class="text-slate-500 ml-1 text-[8px]">(${AppState.currentSlideIndex + 1}/${AppState.currentHymn.qtd_slides})</span>`; }
    else { t.innerHTML = `<i class="fa-regular fa-clone mr-1 text-indigo-400"></i> Miniaturas do Slide`; }
}

function updateDimOpacity() { AppState.dimOpacity = parseFloat(document.getElementById('dim-slider').value); if (AppState.dimActive) projectSlide(); }

function toggleDim() {
    if (AppState.isFrozen) { showToast("Ação Bloqueada: a tela está congelada."); return; }
    if (AppState.isBlank) { showToast("Tela preta ativa."); return; }
    AppState.dimActive = !AppState.dimActive; updateButtonsUI(); updateStatusBadge(); projectSlide();
    showToast(AppState.dimActive ? `Escurecido ${Math.round(AppState.dimOpacity * 100)}%` : "Escurecer desativado");
}

function switchMainTab(t, af = true) {
    let lb = document.getElementById('tab-louvor-btn'), bb = document.getElementById('tab-biblia-btn');
    let ld = document.getElementById('tab-content-louvor'), bd = document.getElementById('tab-content-biblia');
    if (t === 'louvor') {
        lb.className = "flex-1 py-1.5 text-[10px] font-black uppercase text-indigo-400 border-b-2 border-indigo-500 bg-slate-800/40";
        bb.className = "flex-1 py-1.5 text-[10px] font-black uppercase text-slate-500 border-b-2 border-transparent";
        ld.classList.remove('hidden'); ld.classList.add('flex'); bd.classList.add('hidden'); bd.classList.remove('flex');
    } else {
        bb.className = "flex-1 py-1.5 text-[10px] font-black uppercase text-indigo-400 border-b-2 border-indigo-500 bg-slate-800/40";
        lb.className = "flex-1 py-1.5 text-[10px] font-black uppercase text-slate-500 border-b-2 border-transparent";
        bd.classList.remove('hidden'); bd.classList.add('flex'); ld.classList.add('hidden'); ld.classList.remove('flex');
        if (document.getElementById('bible-book').options.length <= 1) initBible();
        if (af) document.getElementById('bible-fast-search').focus();
    }
}

function setAlert(t) {
    let i = document.getElementById('alert-input'); i.value = t; i.focus();
    let s = t.indexOf('['), e = t.indexOf(']') + 1; if (s !== -1 && e !== -1) i.setSelectionRange(s, e);
}

function sendPersistentAlert() {
    let m = document.getElementById('alert-input').value.trim();
    if (!m) return;
    AppState.persistentAlertText = m;
    document.getElementById('alert-text-display').innerText = m;
    document.getElementById('alert-persistent-area').classList.remove('hidden');
    projectSlide();
}

function dismissAlert() {
    AppState.persistentAlertText = "";
    document.getElementById('alert-persistent-area').classList.add('hidden');
    projectSlide();
}

function toggleCountdown() {
    if (AppState.isFrozen) { showToast("Ação Bloqueada: a tela está congelada."); return; }
    if (AppState.countdownTarget) {
        stopCountdown();
    } else {
        document.getElementById('countdown-modal').classList.remove('hidden');
        document.getElementById('countdown-modal').classList.add('flex');
        document.getElementById('countdown-input').focus();
    }
}

function closeCountdownModal() {
    document.getElementById('countdown-modal').classList.add('hidden');
    document.getElementById('countdown-modal').classList.remove('flex');
}

function startCountdownFromModal() {
    let val = document.getElementById('countdown-input').value;
    if (!val) { showToast("Digite um horário válido"); return; }
    let parts = val.split(':');
    if (parts.length < 2) { showToast("Formato inválido."); return; }
    
    let h = parseInt(parts[0]);
    let m = parseInt(parts[1]);
    
    if (isNaN(h) || isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) {
        showToast("Horário inválido. Use HH:MM (ex: 19:30).");
        return;
    }
    
    let now = new Date();
    let target = new Date();
    target.setHours(h, m, 0, 0);
    if (target < now) target.setDate(target.getDate() + 1); 
    
    AppState.countdownTarget = target.getTime();
    
    if (countdownInterval) clearInterval(countdownInterval);
    countdownInterval = setInterval(() => {
        if (AppState.countdownTarget - Date.now() <= 0) {
            stopCountdown();
            showToast("Hora do culto!");
        } else {
            sendStateToProjector(true);
        }
    }, 1000);
    
    let btn = document.getElementById('btn-countdown');
    if(btn) btn.classList.add('bg-amber-700', 'text-white');
    closeCountdownModal();
    if (typeof updateStatusBadge === 'function') updateStatusBadge();
    sendStateToProjector(true);
}

function stopCountdown() {
    AppState.countdownTarget = null;
    if (countdownInterval) clearInterval(countdownInterval);
    let btn = document.getElementById('btn-countdown');
    if(btn) btn.classList.remove('bg-amber-700', 'text-white');
    if (typeof updateStatusBadge === 'function') updateStatusBadge();
    sendStateToProjector(true);
}

function navigateSetlist(dir) {
    let setlistContainer = document.getElementById('setlist-container');
    if (setlistContainer.classList.contains('hidden')) return; 
    if (!AppState.setlist || AppState.setlist.length === 0) return;
    
    let currentIdx = AppState.setlist.findIndex(i => 
        (AppState.selectedQueueItem && i.type === 'bible' && i.reference === AppState.selectedQueueItem.reference) ||
        (AppState.selectedQueueItem && i.type !== 'bible' && i.db_key === AppState.selectedQueueItem.db_key)
    );
    
    if (currentIdx === -1 && dir > 0) currentIdx = 0; 
    else if (currentIdx === -1 && dir < 0) currentIdx = AppState.setlist.length - 1; 
    else currentIdx += dir;
    
    if (currentIdx < 0 || currentIdx >= AppState.setlist.length) return;
    
    AppState.selectedQueueItem = AppState.setlist[currentIdx];
    
    document.querySelectorAll('#setlist-container .setlist-item').forEach(el => el.classList.remove('queue-selected'));
    let items = document.querySelectorAll('#setlist-container .setlist-item');
    if (items[currentIdx]) {
        items[currentIdx].classList.add('queue-selected');
        
        let scrollPos = items[currentIdx].offsetTop - setlistContainer.offsetTop - (setlistContainer.clientHeight / 2) + (items[currentIdx].clientHeight / 2);
        setlistContainer.scrollTo({ top: scrollPos, behavior: 'smooth' });
        
        let item = AppState.setlist[currentIdx];
        if (item.type !== 'bible' && item.type !== 'gallery') {
            clearTimeout(window.setlistPreviewTimer);
            window.setlistPreviewTimer = setTimeout(() => {
                previewHymn(item.db_key); 
            }, 300);
        }
    }
}

function sendMediaCommand(action) {
    if (AppState.broadcastChannel) {
        AppState.broadcastChannel.postMessage({type: 'media_control', action: action});
    }
    if (AppState.currentProjectedType === 'gallery') {
        let vids = document.querySelectorAll('#preview-slide-content video');
        vids.forEach(vid => {
            if (action === 'play') vid.play().catch(()=>{});
            else if (action === 'pause') vid.pause();
            else if (action === 'restart') { vid.currentTime = 0; vid.play().catch(()=>{}); }
        });
    }
}

function updateMediaControlsUI() {
    let slideControls = document.getElementById('slide-controls');
    let mediaControls = document.getElementById('media-controls');
    let mediaProgress = document.getElementById('media-progress-container');
    if (!slideControls || !mediaControls) return;

    let isVideo = false;
    if (AppState.currentProjectedType === 'gallery' && AppState.activeMediaURL) {
        if (typeof SmartMediaSystem !== 'undefined') {
            let m = SmartMediaSystem.parseMedia(AppState.activeMediaURL);
            if (m && (m.type === 'youtube' || m.type === 'video' || m.type === 'raw_html')) {
                isVideo = true;
            }
        } else if (typeof AppState.activeMediaURL === 'string' && AppState.activeMediaURL.startsWith('<video')) {
            isVideo = true;
        }
    }

    if (isVideo) {
        slideControls.classList.add('hidden');
        mediaControls.classList.remove('hidden');
        mediaControls.classList.add('flex');
        if(mediaProgress) mediaProgress.classList.remove('hidden');
    } else {
        slideControls.classList.remove('hidden');
        slideControls.classList.add('flex');
        mediaControls.classList.add('hidden');
        mediaControls.classList.remove('flex');
        if(mediaProgress) mediaProgress.classList.add('hidden');
    }
}

function handleMediaHeartbeat(data) {
    let progressbar = document.getElementById('media-progress-bar');
    let timeDisplay = document.getElementById('media-time-display');
    if (!progressbar || !timeDisplay || !data.duration) return;

    let percent = (data.time / data.duration) * 100;
    progressbar.style.width = `${percent}%`;

    let formatTime = (s) => {
        s = Math.floor(s);
        let m = Math.floor(s / 60);
        let sec = s % 60;
        return `${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`;
    };

    timeDisplay.innerText = `${formatTime(data.time)} / ${formatTime(data.duration)}`;
}

function nextSlide(){
    if(AppState.isFrozen){ showToast("Ação Bloqueada: a tela está congelada."); return; }

    if(AppState.currentProjectedType==='biblia' && AppState.currentBibleState){ navBible(1); return; }

    if(AppState.currentProjectedType==='louvor' && AppState.currentHymn){
        if(AppState.currentSlideIndex < AppState.currentHymn.qtd_slides-1){
            AppState.currentSlideIndex++; renderSlidesGrid(AppState.currentHymn); projectSlide(); scrollToActiveSlide();
        } else if(AppState.currentSlideIndex === AppState.currentHymn.qtd_slides-1 && !AppState.isBlank){
            AppState.isBlank=true; projectSlide(); updateButtonsUI(); showToast("Tela preta");
        }
        return;
    }

    if(AppState.isGalleryMode){
        let imgs = AppState.galleryImages;
        if(imgs.length === 0) return;
        let currentIdx = imgs.findIndex(i => i.id === AppState.selectedGalleryImageId);
        if(currentIdx === -1) currentIdx = imgs.findIndex(i => i.id === AppState.activeGalleryImageId);
        if(currentIdx === -1) currentIdx = -1; 
        
        let nextIdx = currentIdx + 1;
        if(nextIdx >= imgs.length) nextIdx = 0;
        
        AppState.selectedGalleryImageId = imgs[nextIdx].id;
        AppState.selectedQueueItem = imgs[nextIdx];
        renderGalleryGrid();
        
        let container = document.getElementById('slides-grid');
        let items = document.querySelectorAll('#slides-grid .slide-thumb');
        if(container && items[nextIdx]) {
            let scrollPos = items[nextIdx].offsetTop - container.offsetTop - (container.clientHeight / 2) + (items[nextIdx].clientHeight / 2);
            container.scrollTo({ top: scrollPos, behavior: 'smooth' });
        }
        return;
    }
}

function prevSlide(){
    if(AppState.isFrozen){ showToast("Ação Bloqueada: a tela está congelada."); return; }

    if(AppState.currentProjectedType==='biblia' && AppState.currentBibleState){ navBible(-1); return; }

    if(AppState.currentProjectedType==='louvor' && AppState.currentSlideIndex > 0){
        AppState.currentSlideIndex--; renderSlidesGrid(AppState.currentHymn); projectSlide(); scrollToActiveSlide();
        return;
    }

    if(AppState.isGalleryMode){
        let imgs = AppState.galleryImages;
        if(imgs.length === 0) return;
        let currentIdx = imgs.findIndex(i => i.id === AppState.selectedGalleryImageId);
        if(currentIdx === -1) currentIdx = imgs.findIndex(i => i.id === AppState.activeGalleryImageId);
        if(currentIdx === -1) currentIdx = 0; 
        
        let prevIdx = currentIdx - 1;
        if(prevIdx < 0) prevIdx = imgs.length - 1;
        
        AppState.selectedGalleryImageId = imgs[prevIdx].id;
        AppState.selectedQueueItem = imgs[prevIdx];
        renderGalleryGrid();
        
        let container = document.getElementById('slides-grid');
        let items = document.querySelectorAll('#slides-grid .slide-thumb');
        if(container && items[prevIdx]) {
            let scrollPos = items[prevIdx].offsetTop - container.offsetTop - (container.clientHeight / 2) + (items[prevIdx].clientHeight / 2);
            container.scrollTo({ top: scrollPos, behavior: 'smooth' });
        }
        return;
    }
}
