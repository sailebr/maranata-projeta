document.addEventListener('keydown', async function(e) {
    // Evita que os atalhos disparem se você estiver digitando na busca
    if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
    
    try {
        switch(e.key) {
            case 'ArrowRight':
            case 'ArrowDown':
            case 'PageDown':
                e.preventDefault();
                await avancarProjecao();
                break;
            case 'ArrowLeft':
            case 'ArrowUp':
            case 'PageUp':
                e.preventDefault();
                await voltarProjecao();
                break;
            case 'b':
            case 'B':
            case 'F8':
                e.preventDefault();
                if (typeof clearProjectionScreen === 'function') clearProjectionScreen();
                break;
            case 'F9':
                e.preventDefault();
                if (typeof toggleFreeze === 'function') toggleFreeze();
                break;
            case 'Escape':
                e.preventDefault();
                if (window.AppState && !AppState.isBlank && typeof clearProjectionScreen === 'function') {
                    clearProjectionScreen();
                }
                break;
        }
    } catch (erro) {
        console.error("Erro nos atalhos:", erro);
    }
});

async function avancarProjecao() {
    if (!window.AppState || AppState.isFrozen) return;
    
    if (AppState.currentProjectedType === 'louvor' && AppState.currentHymn) {
        if (AppState.currentSlideIndex < AppState.currentHymn.qtd_slides - 1) {
            // Avança o slide silenciosamente (mesmo se estiver na tela preta)
            AppState.currentSlideIndex++;
            if (typeof renderSlidesGrid === 'function') await renderSlidesGrid(AppState.currentHymn);
            if (typeof updateLocalPreview === 'function') await updateLocalPreview();
            if (typeof sendStateToProjector === 'function') await sendStateToProjector();
            if (typeof scrollToActiveSlide === 'function') scrollToActiveSlide();
        } else if (!AppState.isBlank) {
            // Se chegou no último slide e tentou avançar, entra em tela preta
            if (typeof clearProjectionScreen === 'function') clearProjectionScreen();
        }
    } else if (AppState.currentProjectedType === 'biblia') {
        if (typeof navBible === 'function') navBible(1);
    }
}

async function voltarProjecao() {
    if (!window.AppState || AppState.isFrozen) return;
    
    if (AppState.currentProjectedType === 'louvor' && AppState.currentHymn) {
        if (AppState.currentSlideIndex > 0) {
            // Volta o slide silenciosamente (mesmo se estiver na tela preta)
            AppState.currentSlideIndex--;
            if (typeof renderSlidesGrid === 'function') await renderSlidesGrid(AppState.currentHymn);
            if (typeof updateLocalPreview === 'function') await updateLocalPreview();
            if (typeof sendStateToProjector === 'function') await sendStateToProjector();
            if (typeof scrollToActiveSlide === 'function') scrollToActiveSlide();
        }
    } else if (AppState.currentProjectedType === 'biblia') {
        if (typeof navBible === 'function') navBible(-1);
    }
}
