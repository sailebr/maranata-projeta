function nextSlide(){
    if(AppState.isFrozen){ showToast("Ação Bloqueada: a tela está congelada."); return; }
    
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

    if(AppState.currentProjectedType==='biblia'&&AppState.currentBibleState){navBible(1);return}
    if(AppState.currentProjectedType==='louvor'&&AppState.currentHymn&&AppState.currentSlideIndex<AppState.currentHymn.qtd_slides-1){
        AppState.currentSlideIndex++;renderSlidesGrid(AppState.currentHymn);projectSlide();scrollToActiveSlide();
    } else if(AppState.currentProjectedType==='louvor'&&AppState.currentHymn&&AppState.currentSlideIndex===AppState.currentHymn.qtd_slides-1&&!AppState.isBlank){
        AppState.isBlank=true;projectSlide();updateButtonsUI();showToast("Tela preta");
    }
}

function prevSlide(){
    if(AppState.isFrozen){ showToast("Ação Bloqueada: a tela está congelada."); return; }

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

    if(AppState.currentProjectedType==='biblia'&&AppState.currentBibleState){navBible(-1);return}
    if(AppState.currentProjectedType==='louvor'&&AppState.currentSlideIndex>0){
        AppState.currentSlideIndex--;renderSlidesGrid(AppState.currentHymn);projectSlide();scrollToActiveSlide();
    }
}
