function waitForCondition(condFn, timeout = 10000) {
    return new Promise((resolve, reject) => {
        if (condFn()) return resolve();
        const interval = setInterval(() => {
            if (condFn()) {
                clearInterval(interval);
                clearTimeout(timer);
                resolve();
            }
        }, 50);
        const timer = setTimeout(() => {
            clearInterval(interval);
            showToast("Erro ao carregar bancos de dados. Recarregue a página.");
            reject(new Error("Timeout na inicialização"));
        }, timeout);
    });
}

async function aguardarCiaEInicializar() {
    try {
        await Promise.all([
            waitForCondition(() => typeof bancoCias !== 'undefined'),
            waitForCondition(() => typeof bancoLouvores !== 'undefined'),
            waitForCondition(() => typeof bancoAvulsos !== 'undefined'),
            waitForCondition(() => typeof bancoAdd !== 'undefined')
        ]);
    } catch (e) {
        return;
    }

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

    if (AppState.currentHymn) atualizarDestaqueSetlist(AppState.currentHymn.db_key);
    else if (AppState.currentBibleState) {
        let b = getSelectedBible();
        if (b && b.length > 0) {
            let bk = b[AppState.currentBibleState.book];
            atualizarDestaqueSetlist(`${bk.name} ${AppState.currentBibleState.chapter + 1}:${AppState.currentBibleState.verse + 1}`);
        }
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', aguardarCiaEInicializar);
} else {
    aguardarCiaEInicializar();
}

window.addEventListener('beforeunload', (e) => {
    if (AppState.persistentAlertText || (AppState.projectorWindow && !AppState.projectorWindow.closed) || (AppState.currentProjectedType === 'gallery' && AppState.activeMediaURL)) {
        e.preventDefault();
        e.returnValue = 'Você tem uma projeção ativa. Deseja realmente sair?';
    }
});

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
    let b = document.getElementById('tab-content-biblia'), l = document.getElementById('tab-content-louvor');
    if (b && !b.classList.contains('hidden')) {
        if (AppState.currentBibleState) addBibleVerseToSetlist(AppState.currentBibleState.book, AppState.currentBibleState.chapter, AppState.currentBibleState.verse);
        else showToast("Selecione um versículo");
    } else if (l && !l.classList.contains('hidden')) {
        if (AppState.lastPreviewedHymnDbKey) addToSetlist(AppState.lastPreviewedHymnDbKey);
        else showToast("Selecione um louvor");
    }
}

function handleSearchClear(e, k) {
    e.preventDefault();
    document.activeElement?.blur();
    if (k === 'F8') {
        clearProjectionScreen();
        return;
    }
    let b = document.getElementById('tab-content-biblia'), l = document.getElementById('tab-content-louvor');
    if (b && !b.classList.contains('hidden')) {
        document.getElementById('bible-fast-search').value = '';
        document.getElementById('bible-book').value = '';
        loadChapters(); 
        document.getElementById('bible-fast-search').focus();
        showToast("Busca limpa");
    } else if (l && !l.classList.contains('hidden')) {
        document.getElementById('search-input').value = '';
        document.getElementById('search-input').focus();
        if (k === 'F3') filterHymnsDebounced();
        showToast("Busca limpa");
    }
}

document.addEventListener('contextmenu', function(e) {
    if (!['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)) {
        e.preventDefault();
    }
}, false);

window.addEventListener('keydown', (e) => {
    if (['F1', 'F4', 'F5', 'F6', 'F7', 'F10'].includes(e.key) || e.key === 'F12' || (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'i' || e.key === 'J' || e.key === 'j' || e.key === 'C' || e.key === 'c')) || (e.ctrlKey && (e.key === 'u' || e.key === 'U'))) {
        e.preventDefault();
        return false;
    }

    if (e.code === 'Escape') {
        if (AppState.persistentAlertText) { dismissAlert(); }
        else if (!document.getElementById('temp-hymn-modal').classList.contains('hidden')) { closeTempHymnModal(); }
        else if (!document.getElementById('help-modal').classList.contains('hidden')) { closeHelpModal(); }
        else if (!document.getElementById('countdown-modal').classList.contains('hidden')) { closeCountdownModal(); }
        else if (!document.getElementById('online-media-modal').classList.contains('hidden')) { closeOnlineMediaModal(); }
        else { return; }
        e.preventDefault();
        return;
    }

    if (e.ctrlKey || e.metaKey || e.altKey) return;

    let aIsSI = document.activeElement && document.activeElement.classList.contains('setlist-item');
    let aIsHI = document.activeElement && document.activeElement.classList.contains('history-item');

    if (!aIsSI && !aIsHI) {
        if (document.activeElement && (document.activeElement.tagName === 'BUTTON' || document.activeElement.tagName === 'SELECT' || document.activeElement.tagName === 'DIV')) {
            document.activeElement.blur();
        }
    }

    let isI = document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName);
    if (isI && !['F3', 'F8'].includes(e.code)) return;

    if (e.code === 'Space' || e.code === 'Enter') {
        if (AppState.selectedQueueItem) {
            e.preventDefault();
            handleItemProjection(AppState.selectedQueueItem);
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
    if (a) { a(e); }
}, true);
