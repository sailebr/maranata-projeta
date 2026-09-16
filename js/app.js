document.addEventListener('keydown', function(e) {
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
    
    switch(e.key) {
        case 'ArrowRight':
        case 'ArrowDown':
        case 'PageDown':
            e.preventDefault();
            avancarProjecao();
            break;
        case 'ArrowLeft':
        case 'ArrowUp':
        case 'PageUp':
            e.preventDefault();
            voltarProjecao();
            break;
        case 'b':
        case 'B':
        case 'F8':
            e.preventDefault();
            if (typeof toggleBlank === 'function') toggleBlank();
            break;
        case 'F9':
            e.preventDefault();
            if (typeof toggleFreeze === 'function') toggleFreeze();
            break;
        case 'Escape':
            e.preventDefault();
            if (!AppState.isBlank && typeof toggleBlank === 'function') toggleBlank();
            break;
    }
});

function avancarProjecao() {
    if (AppState.isFrozen) return;
    
    if (AppState.currentProjectedType === 'louvor' && AppState.currentHymn) {
        if (AppState.currentSlideIndex < AppState.currentHymn.qtd_slides - 1) {
            AppState.currentSlideIndex++;
            renderSlidesGrid(AppState.currentHymn);
            updateLocalPreview();
            sendStateToProjector();
            scrollToActiveSlide();
        } else if (!AppState.isBlank && typeof toggleBlank === 'function') {
            // Se chegou no último slide e tentou avançar, entra em tela preta
            toggleBlank();
        }
    } else if (AppState.currentProjectedType === 'biblia') {
        if (typeof navBible === 'function') navBible(1);
    }
}

function voltarProjecao() {
    if (AppState.isFrozen) return;
    
    if (AppState.currentProjectedType === 'louvor' && AppState.currentHymn) {
        if (AppState.currentSlideIndex > 0) {
            AppState.currentSlideIndex--;
            renderSlidesGrid(AppState.currentHymn);
            updateLocalPreview();
            sendStateToProjector();
            scrollToActiveSlide();
        }
    } else if (AppState.currentProjectedType === 'biblia') {
        if (typeof navBible === 'function') navBible(-1);
    }
}
