const keyboardShortcuts = {
    'ArrowRight': (e) => { e.preventDefault(); nextSlide(); },
    'ArrowLeft': (e) => { e.preventDefault(); prevSlide(); },
    'ArrowUp': (e) => { e.preventDefault(); navigateSetlist(-1); },
    'ArrowDown': (e) => { e.preventDefault(); navigateSetlist(1); },
    'KeyB': (e) => { e.preventDefault(); toggleBlank(); },
    'KeyO': (e) => { e.preventDefault(); toggleDim(); },
    'F2': (e) => { e.preventDefault(); toggleGalleryMode(); },
    'F9': (e) => { e.preventDefault(); launchProjectorWindow(); },
    'F3': (e) => { handleSearchClear(e, 'F3'); },
    'F8': (e) => { handleSearchClear(e, 'F8'); }
};

function handleAddShortcut(e) {
    e.preventDefault();
    let activeTab = getActiveTab();
    if (activeTab === 'biblia') {
        if (AppState.currentBibleState) addBibleVerseToSetlist(AppState.currentBibleState.book, AppState.currentBibleState.chapter, AppState.currentBibleState.verse);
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
    
    if (k === 'F8') { clearProjectionScreen(); return; }
    let activeTab = getActiveTab();
    if (activeTab === 'biblia') {
        document.getElementById('bible-fast-search').value = '';
        document.getElementById('bible-book').value = '';
        loadChapters(); document.getElementById('bible-fast-search').focus(); showToast("Busca limpa");
    } else if (activeTab === 'louvor') {
        document.getElementById('search-input').value = ''; document.getElementById('search-input').focus();
        if (k === 'F3' && typeof filterHymnsDebounced === 'function') filterHymnsDebounced();
        showToast("Busca limpa");
    }
}

document.addEventListener('contextmenu', function(e) {
    if (!['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)) e.preventDefault();
}, false);

window.addEventListener('keydown', (e) => {
    if (['F1', 'F4', 'F5', 'F6', 'F7', 'F10'].includes(e.key) || e.key === 'F12' || (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'i' || e.key === 'J' || e.key === 'j' || e.key === 'C' || e.key === 'c')) || (e.ctrlKey && (e.key === 'u' || e.key === 'U'))) { e.preventDefault(); return false; }

    if (e.code === 'Escape') {
        if (AppState.persistentAlertText) dismissAlert();
        else if (!document.getElementById('temp-hymn-modal').classList.contains('hidden')) closeTempHymnModal();
        else if (!document.getElementById('help-modal').classList.contains('hidden')) closeHelpModal();
        else if (!document.getElementById('countdown-modal').classList.contains('hidden')) closeCountdownModal();
        else if (!document.getElementById('online-media-modal').classList.contains('hidden')) closeOnlineMediaModal();
        else return;
        e.preventDefault(); return;
    }

    if (e.ctrlKey || e.metaKey || e.altKey) return;

    let aIsSI = document.activeElement && document.activeElement.classList.contains('setlist-item');
    let aIsHI = document.activeElement && document.activeElement.classList.contains('history-item');
    let isI = document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName);

    if (!aIsSI && !aIsHI && !isI) { if (document.activeElement && (document.activeElement.tagName === 'BUTTON' || document.activeElement.tagName === 'DIV')) document.activeElement.blur(); }
    if (isI && !['F3', 'F8'].includes(e.code)) return;

    if (e.code === 'Space' || e.code === 'Enter') {
        if (AppState.selectedSetlistIndices && AppState.selectedSetlistIndices.length > 0) {
            e.preventDefault(); projectSelectedSetlistItems();
            if (document.activeElement) document.activeElement.blur();
            return;
        } else if (AppState.selectedQueueItem) {
            e.preventDefault(); handleItemProjection(AppState.selectedQueueItem);
            if (document.activeElement) document.activeElement.blur();
            return;
        }
    }

    if (e.code === 'NumpadAdd' || e.code === 'Equal') { handleAddShortcut(e); return; }
    if (!isI) {
        if (e.code === 'KeyA') { e.preventDefault(); document.getElementById('alert-input').focus(); return; }
        if (e.code === 'KeyL') { e.preventDefault(); toggleModoLeitura(); return; }
    }

    const a = keyboardShortcuts[e.code];
    if (a) a(e);
}, true);
