function toggleGalleryMode(){
    AppState.isGalleryMode=!AppState.isGalleryMode;
    let ba=document.getElementById('btn-add-gallery'), bo=document.getElementById('btn-search-online'), t=document.getElementById('right-panel-title');
    if(AppState.isGalleryMode){
        t.innerHTML='<i class="fa-regular fa-images mr-1 text-indigo-400"></i> Galeria';
        ba.classList.remove('hidden'); if(bo) bo.classList.remove('hidden'); renderGalleryGrid();
        // NOVO: garante o badge de status da transição ao abrir a galeria
        if (typeof ensureTransitionBadge === 'function') setTimeout(ensureTransitionBadge, 50);
    }else{
        t.innerHTML='<i class="fa-regular fa-clone mr-1 text-indigo-400"></i> Miniaturas do Slide';
        ba.classList.add('hidden'); if(bo) bo.classList.add('hidden'); renderSlidesGrid(AppState.currentHymn);
    }
}

function renderGalleryGrid(){
    let g=document.getElementById('slides-grid'); g.innerHTML='';
    if(!AppState.galleryImages.length){ g.innerHTML='<div class="text-center text-slate-600 text-[10px] py-4">Nenhuma imagem. Clique em ADD ou LINK</div>'; if (typeof ensureTransitionBadge === 'function') ensureTransitionBadge(); return; }
    AppState.galleryImages.forEach((img,i)=>{
        let isProj=(AppState.currentProjectedType==='gallery'&&AppState.activeGalleryImageId===img.id), isSel=(AppState.selectedGalleryImageId===img.id);
        // NOVO: verifica se esta imagem é a de transição
        let isTransition = (AppState.transitionImageId === img.id);
        let cls = isProj ? 'active bg-indigo-900/60 border-indigo-500 ring-2 ring-indigo-400' : (isSel ? 'bg-indigo-900/40 border-indigo-500' : (isTransition ? 'bg-amber-900/30 border-amber-500 ring-2 ring-amber-400/70' : 'bg-slate-800/50 border-slate-700 hover:bg-slate-700 hover:border-slate-500'));
        let d=document.createElement('div'); d.className=`slide-thumb p-1.5 rounded-lg border relative group cursor-pointer shadow-sm overflow-hidden shrink-0 ${cls}`;
        let content = `<img src="${img.data}" class="w-full h-full object-contain">`;
        if (typeof SmartMediaSystem !== 'undefined') content = SmartMediaSystem.getHTML(img.data, 'thumb');
        // NOVO: botão bandeira no canto superior esquerdo + selo TRANSIÇÃO na imagem selecionada
        let transitionBtnClass = isTransition ? 'bg-amber-500 hover:bg-amber-400 opacity-100' : 'bg-amber-600 hover:bg-amber-500 opacity-0 group-hover:opacity-100';
        let transitionBadge = isTransition ? '<div class="absolute bottom-2 left-2 bg-amber-500 text-white text-[8px] px-1.5 py-0.5 rounded font-black z-20 shadow pointer-events-none"><i class="fa-solid fa-flag mr-0.5"></i>TRANSIÇÃO</div>' : '';
        d.innerHTML=`<div class="w-full h-full aspect-video bg-black rounded flex items-center justify-center overflow-hidden border border-slate-800/50 pointer-events-none">${content}</div><button onclick="removeImageFromGallery('${img.id}');event.stopPropagation();" class="absolute top-0 right-0 bg-red-600 hover:bg-red-500 text-white rounded-bl-lg w-6 h-6 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-[10px]"><i class="fa-solid fa-times"></i></button><button onclick="setTransitionImage('${img.id}');event.stopPropagation();" class="absolute top-0 left-0 ${transitionBtnClass} text-white rounded-br-lg w-6 h-6 flex items-center justify-center transition-opacity text-[9px]" title="Usar como imagem de transição (aparece ao terminar o louvor)"><i class="fa-solid fa-flag"></i></button>${transitionBadge}<div class="absolute bottom-2 right-2 bg-black/80 text-white text-[9px] px-1.5 py-0.5 rounded font-black z-20 shadow pointer-events-none">${i+1}</div>`;
        d.onclick = () => { AppState.selectedGalleryImageId = img.id; renderGalleryGrid(); };
        d.ondblclick=()=>{ AppState.isBlank=false; projectGalleryImage(img.id); };
        g.appendChild(d);
    });
    // NOVO: garante o badge de status no topo da galeria
    if (typeof ensureTransitionBadge === 'function') ensureTransitionBadge();
}

function projectGalleryImage(id){
    let img=AppState.galleryImages.find(i=>i.id===id); if(!img)return;
    AppState.currentProjectedType='gallery'; AppState.activeMediaURL=img.data; AppState.activeGalleryImageId=img.id; AppState.selectedGalleryImageId=img.id; AppState.isBlank=false;
    document.getElementById('active-hymn-title').innerText=img.name; addToHistory({type:'gallery',id:img.id,title:img.name});
    updateLocalPreview(); sendStateToProjector(true); updateButtonsUI(); if(AppState.isGalleryMode) renderGalleryGrid();
}

let requestDB=indexedDB.open("MaranataMediaDB",1);
requestDB.onupgradeneeded=e=>{let db=e.target.result;if(!db.objectStoreNames.contains("images"))db.createObjectStore("images",{keyPath:"id"})};
requestDB.onerror=()=>{showToast("Erro ao abrir banco de imagens.");};
requestDB.onsuccess=e=>{AppState.galleryDB=e.target.result;loadGalleryFromDB()};

function loadGalleryFromDB(){ if(!AppState.galleryDB)return; let tx=AppState.galleryDB.transaction("images","readonly"); tx.onerror=()=>{showToast("Erro ao ler galeria.");}; tx.objectStore("images").getAll().onsuccess=e=>{AppState.galleryImages=e.target.result;if(AppState.isGalleryMode)renderGalleryGrid()}; }

function addImagesToGallery(files){
    if(!files.length)return;
    if(!AppState.galleryDB){ showToast("Banco de imagens indisponível"); return; }
    Array.from(files).forEach(f=>{
        let r=new FileReader();
        r.onload=ev=>{
            let img={id:'img_'+Date.now()+Math.random().toString(36).substr(2,5),name:f.name,data:ev.target.result};
            let tx=AppState.galleryDB.transaction("images","readwrite");
            tx.onerror=()=>{showToast("Armazenamento cheio?");};
            tx.objectStore("images").add(img);
            tx.oncomplete=()=>{AppState.galleryImages.push(img);if(AppState.isGalleryMode)renderGalleryGrid()};
        }; r.readAsDataURL(f);
    });
    document.getElementById('gallery-upload').value=''; showToast(`${files.length} img add`);
}

function removeImageFromGallery(id){
    if(!confirm("Excluir?"))return;
    if(!AppState.galleryDB){ showToast("Banco de imagens indisponível"); return; }
    let tx=AppState.galleryDB.transaction("images","readwrite"); tx.onerror=()=>{showToast("Erro ao excluir imagem.");}; tx.objectStore("images").delete(id);
    tx.oncomplete=()=>{ AppState.galleryImages=AppState.galleryImages.filter(i=>i.id!==id); if(AppState.currentProjectedType==='gallery'&&AppState.activeGalleryImageId===id)clearProjectionScreen(); if(AppState.isGalleryMode)renderGalleryGrid(); showToast("Excluída"); };
    // NOVO: se a imagem excluída era a de transição, remove a referência
    if (AppState.transitionImageId === id) {
        AppState.transitionImageId = null;
        try { localStorage.removeItem('maranata_transition_image'); } catch(e) {}
        setTimeout(() => { showToast("Imagem de transição também removida — voltou ao padrão (tela preta)"); if (typeof updateTransitionBadge === 'function') updateTransitionBadge(); }, 800);
    }
}

function openOnlineMediaModal() { document.getElementById('online-media-modal').classList.remove('hidden'); document.getElementById('online-media-modal').classList.add('flex'); document.getElementById('custom-media-url').focus(); updateCustomUrlPreview(); }
function closeOnlineMediaModal() { document.getElementById('online-media-modal').classList.add('hidden'); document.getElementById('online-media-modal').classList.remove('flex'); }
function clearCustomUrlForm() { document.getElementById('custom-media-url').value = ''; document.getElementById('custom-media-title').value = ''; document.getElementById('media-type-image').checked = true; updateCustomUrlPreview(); }

function updateCustomUrlPreview() {
    let url = document.getElementById('custom-media-url').value.trim(), previewContainer = document.getElementById('custom-media-preview'), isVideoRadio = document.getElementById('media-type-video').checked;
    if (!url) { previewContainer.innerHTML = '<div class="text-slate-600 text-xs font-semibold">Cole um link acima</div>'; return; }
    if (typeof SmartMediaSystem !== 'undefined') { let m = SmartMediaSystem.parseMedia(url); if (m && m.type === 'image' && isVideoRadio) { m.type = 'video'; m.src = url; } previewContainer.innerHTML = SmartMediaSystem.getHTML(m.url || m.src, 'thumb'); } 
    else previewContainer.innerHTML = `<img src="${url}" class="w-full h-full object-contain">`;
}

function projetarCustomUrl() {
    let url = document.getElementById('custom-media-url').value.trim(), title = document.getElementById('custom-media-title').value.trim() || 'Mídia Externa', isVideoRadio = document.getElementById('media-type-video').checked;
    if (!url) { showToast("Informe o link!"); return; }
    document.activeElement?.blur();
    AppState.currentProjectedType = 'gallery'; AppState.activeGalleryImageId = 'url_' + Date.now(); AppState.selectedGalleryImageId = AppState.activeGalleryImageId; AppState.isBlank = false;
    let m = (typeof SmartMediaSystem !== 'undefined') ? SmartMediaSystem.parseMedia(url) : { type: 'image', url: url };
    if (m && m.type === 'image' && isVideoRadio) AppState.activeMediaURL = `<video src="${url}" autoplay loop muted playsinline class="w-full h-full object-cover"></video>`; else AppState.activeMediaURL = url;
    document.getElementById('active-hymn-title').innerText = title.toUpperCase(); addToHistory({type:'gallery', id: AppState.activeGalleryImageId, title: title}); updateLocalPreview(); sendStateToProjector(true); updateButtonsUI(); closeOnlineMediaModal(); showToast(`Projetando`);
}

function salvarCustomUrlNaGaleria() {
    let url = document.getElementById('custom-media-url').value.trim(), title = document.getElementById('custom-media-title').value.trim() || 'Mídia Salva', isVideoRadio = document.getElementById('media-type-video').checked;
    if (!url) { showToast("Informe o link!"); return; }
    if(!AppState.galleryDB){ showToast("Banco de imagens indisponível"); return; }
    let mediaData = url, m = (typeof SmartMediaSystem !== 'undefined') ? SmartMediaSystem.parseMedia(url) : { type: 'image', url: url };
    if (m && m.type === 'image' && isVideoRadio) mediaData = `<video src="${url}" autoplay loop muted playsinline class="w-full h-full object-cover"></video>`;
    let img = { id: 'img_' + Date.now() + Math.random().toString(36).substr(2, 5), name: title, data: mediaData };
    let tx = AppState.galleryDB.transaction("images", "readwrite");
    tx.onerror = () => { showToast("Armazenamento cheio?"); };
    tx.objectStore("images").add(img);
    tx.oncomplete = () => { AppState.galleryImages.push(img); if (AppState.isGalleryMode) renderGalleryGrid(); showToast("Salvo"); closeOnlineMediaModal(); };
}
