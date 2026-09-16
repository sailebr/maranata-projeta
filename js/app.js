document.addEventListener('keydown', function(e) {
    if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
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
            else if (typeof clearProjectionScreen === 'function') clearProjectionScreen();
            break;
        case 'F9':
            e.preventDefault();
            if (typeof toggleFreeze === 'function') toggleFreeze();
            break;
        case 'Escape':
            e.preventDefault();
            if (window.AppState && !AppState.isBlank) {
                if (typeof toggleBlank === 'function') toggleBlank();
                else if (typeof clearProjectionScreen === 'function') clearProjectionScreen();
            }
            break;
    }
});

function avancarProjecao() {
    if (!window.AppState || AppState.isFrozen) return;
    if (AppState.currentProjectedType === 'louvor' && AppState.currentHymn) {
        if (AppState.currentSlideIndex < AppState.currentHymn.qtd_slides - 1) {
            AppState.currentSlideIndex++;
            if (typeof renderSlidesGrid === 'function') renderSlidesGrid(AppState.currentHymn);
            if (typeof updateLocalPreview === 'function') updateLocalPreview();
            if (typeof sendStateToProjector === 'function') sendStateToProjector();
            if (typeof scrollToActiveSlide === 'function') scrollToActiveSlide();
        } else if (!AppState.isBlank) {
            if (typeof toggleBlank === 'function') toggleBlank();
            else if (typeof clearProjectionScreen === 'function') clearProjectionScreen();
        }
    } else if (AppState.currentProjectedType === 'biblia') {
        if (typeof navBible === 'function') navBible(1);
    }
}

function voltarProjecao() {
    if (!window.AppState || AppState.isFrozen) return;
    if (AppState.currentProjectedType === 'louvor' && AppState.currentHymn) {
        if (AppState.currentSlideIndex > 0) {
            AppState.currentSlideIndex--;
            if (typeof renderSlidesGrid === 'function') renderSlidesGrid(AppState.currentHymn);
            if (typeof updateLocalPreview === 'function') updateLocalPreview();
            if (typeof sendStateToProjector === 'function') sendStateToProjector();
            if (typeof scrollToActiveSlide === 'function') scrollToActiveSlide();
        }
    } else if (AppState.currentProjectedType === 'biblia') {
        if (typeof navBible === 'function') navBible(-1);
    }
}
