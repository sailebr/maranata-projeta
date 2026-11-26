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
    'F9': (e) => { e.preventDefault(); if (typeof launchProjectorWindow === 'function') launchProjectorWindow(); },
    'F3': (e) => { handleSearchClear(e, 'F3'); },
    'F8': (e) => { handleSearchClear(e, 'F8'); }
};

function handleAddShortcut(e) {
    if (e && e.preventDefault) e.preventDefault();
    let activeTab = (typeof getActiveTab === 'function') ? getActiveTab() : null;
    if (activeTab === 'biblia') {
        if (AppState.currentBibleState && typeof addBibleVerseToSetlist === 'function') addBibleVerseToSetlist(AppState.currentBibleState.book, AppState.currentBibleState.chapter, AppState.currentBibleState.verses || AppState.currentBibleState.verse);
        else showToast("Selecione um versículo");
    } else if (activeTab === 'louvor') {
        if (AppState.lastPreviewedHymnDbKey && typeof addToSetlist === 'function') addToSetlist(AppState.lastPreviewedHymnDbKey);
        else showToast("Selecione um louvor");
    }
}

function handleSearchClear(e, k) {
    e.preventDefault();
    let isInput = document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName);
    if (!isInput) document.activeElement?.blur();

    if (k === 'F8') { if (typeof clearProjectionScreen === 'function') clearProjectionScreen(); return; }
    let activeTab = (typeof getActiveTab === 'function') ? getActiveTab() : null;
    if (activeTab === 'biblia') {
        let fs = document.getElementById('bible-fast-search');
        let fb = document.getElementById('bible-book');
        if (fs) fs.value = '';
        if (fb) fb.value = '';
        // NOVO: F3 também limpa o campo de busca por texto (palavra/frase),
        // para "Busca limpa" realmente limpar tudo da aba Bíblia.
        let ts = document.getElementById('bible-text-search');
        if (ts) ts.value = '';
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

    if (['F1', 'F4', 'F5', 'F6', 'F7', 'F10'].includes(e.key) || e.key === 'F12' || (e.ctrlKey && e.shiftKey && ['I', 'i', 'J', 'j', 'C', 'c'].includes(e.key)) || (e.ctrlKey && ['u', 'U'].includes(e.key))) {
        e.preventDefault();
        return;
    }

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
            else return;
        }
        e.preventDefault();
        return;
    }

    if (e.ctrlKey || e.metaKey || e.altKey) return;

    let aIsSI = document.activeElement && document.activeElement.classList.contains('setlist-item');
    let aIsHI = document.activeElement && document.activeElement.classList.contains('history-item');
    let isI = document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName);

    if (!aIsSI && !aIsHI && !isI) { if (document.activeElement && (document.activeElement.tagName === 'BUTTON' || document.activeElement.tagName === 'DIV')) document.activeElement.blur(); }
    if (isI && !['F3', 'F8'].includes(e.code)) return;

    if (e.code === 'Space' || e.code === 'Enter') {
        if (AppState.selectedSetlistIndices && AppState.selectedSetlistIndices.length > 0 && typeof projectSelectedSetlistItems === 'function') {
            e.preventDefault();
            projectSelectedSetlistItems();
            if (document.activeElement) document.activeElement.blur();
            return;
        }
        if (AppState.selectedQueueItem && typeof handleItemProjection === 'function') {
            e.preventDefault();
            handleItemProjection(AppState.selectedQueueItem);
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
