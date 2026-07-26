function toggleGalleryMode(){
    AppState.isGalleryMode=!AppState.isGalleryMode;
    let ba=document.getElementById('btn-add-gallery'), bo=document.getElementById('btn-search-online'), t=document.getElementById('right-panel-title');
    if(AppState.isGalleryMode){
        t.innerHTML='<i class="fa-regular fa-images mr-1 text-indigo-400"></i> Galeria';
        ba.classList.remove('hidden');
        if(bo) bo.classList.remove('hidden');
        renderGalleryGrid();
    }else{
        t.innerHTML='<i class="fa-regular fa-clone mr-1 text-indigo-400"></i> Miniaturas do Slide';
        ba.classList.add('hidden');
        if(bo) bo.classList.add('hidden');
        renderSlidesGrid(AppState.currentHymn);
    }
}

function renderGalleryGrid(){
    let g=document.getElementById('slides-grid');
    g.innerHTML='';
    if(!AppState.galleryImages.length){
        g.innerHTML='<div class="text-center text-slate-600 text-[10px] py-4">Nenhuma imagem. Clique em ADD ou LINK</div>';
        return;
    }
    AppState.galleryImages.forEach((img,i)=>{
        let isProj=(AppState.currentProjectedType==='gallery'&&AppState.activeGalleryImageId===img.id);
        let isSel=(AppState.selectedGalleryImageId===img.id);
        let cls = isProj ? 'active bg-indigo-900/60 border-indigo-500 ring-2 ring-indigo-400' : (isSel ? 'bg-indigo-900/40 border-indigo-500' : 'bg-slate-800/50 border-slate-700 hover:bg-slate-700 hover:border-slate-500');
        
        let d=document.createElement('div');
        d.className=`slide-thumb p-1.5 rounded-lg border relative group cursor-pointer shadow-sm overflow-hidden shrink-0 ${cls}`;
        
        let content = `<img src="${img.data}" class="w-full h-full object-contain">`;
        if (typeof SmartMediaSystem !== 'undefined') {
            content = SmartMediaSystem.getHTML(img.data, 'thumb');
        }
        
        d.innerHTML=`<div class="w-full h-full aspect-video bg-black rounded flex items-center justify-center overflow-hidden border border-slate-800/50 pointer-events-none">${content}</div><button onclick="removeImageFromGallery('${img.id}');event.stopPropagation();" class="absolute top-0 right-0 bg-red-600 hover:bg-red-500 text-white rounded-bl-lg w-6 h-6 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-[10px]"><i class="fa-solid fa-times"></i></button><div class="absolute bottom-2 right-2 bg-black/80 text-white text-[9px] px-1.5 py-0.5 rounded font-black z-20 shadow pointer-events-none">${i+1}</div>`;
        
        d.onclick = () => {
            AppState.selectedGalleryImageId = img.id;
            renderGalleryGrid();
        };
        
        d.ondblclick=()=>{safeDoubleClickHandler(()=>{AppState.isBlank=false;projectGalleryImage(img.id)})};
        g.appendChild(d);
    });
}

function projectGalleryImage(id){
    if(AppState.isFrozen){showToast("Ação Bloqueada: a tela está congelada.");return}
    document.activeElement?.blur();
    let img=AppState.galleryImages.find(i=>i.id===id);
    if(!img)return;
    AppState.currentProjectedType='gallery';
    AppState.activeMediaURL=img.data;
    AppState.activeGalleryImageId=img.id;
    AppState.selectedGalleryImageId=img.id;
    AppState.isBlank=false;
    document.getElementById('active-hymn-title').innerText=img.name;
    addToHistory({type:'gallery',id:img.id,title:img.name});
    updateLocalPreview();
    sendStateToProjector(true);
    updateButtonsUI();
    if(AppState.isGalleryMode)renderGalleryGrid();
}

let requestDB=indexedDB.open("MaranataMediaDB",1);
requestDB.onupgradeneeded=e=>{let db=e.target.result;if(!db.objectStoreNames.contains("images"))db.createObjectStore("images",{keyPath:"id"})};
requestDB.onerror=()=>{showToast("Erro ao abrir banco de imagens local.");};
requestDB.onsuccess=e=>{AppState.galleryDB=e.target.result;loadGalleryFromDB()};

function loadGalleryFromDB(){
    if(!AppState.galleryDB)return;
    let tx=AppState.galleryDB.transaction("images","readonly");
    tx.onerror=()=>{showToast("Erro ao ler galeria.");};
    tx.objectStore("images").getAll().onsuccess=e=>{AppState.galleryImages=e.target.result;if(AppState.isGalleryMode)renderGalleryGrid()};
}

function addImagesToGallery(files){
    if(!files.length)return;
    Array.from(files).forEach(f=>{
        let r=new FileReader();
        r.onload=ev=>{
            let img={id:'img_'+Date.now()+Math.random().toString(36).substr(2,5),name:f.name,data:ev.target.result};
            let tx=AppState.galleryDB.transaction("images","readwrite");
            tx.onerror=()=>{showToast("Erro ao salvar imagem. Armazenamento cheio?");};
            tx.objectStore("images").add(img);
            tx.oncomplete=()=>{AppState.galleryImages.push(img);if(AppState.isGalleryMode)renderGalleryGrid()};
        };
        r.readAsDataURL(f);
    });
    document.getElementById('gallery-upload').value='';
    showToast(`${files.length} img add`);
}

function removeImageFromGallery(id){
    if(!confirm("Excluir?"))return;
    let tx=AppState.galleryDB.transaction("images","readwrite");
    tx.onerror=()=>{showToast("Erro ao excluir imagem.");};
    tx.objectStore("images").delete(id);
    tx.oncomplete=()=>{
        AppState.galleryImages=AppState.galleryImages.filter(i=>i.id!==id);
        if(AppState.currentProjectedType==='gallery'&&AppState.activeGalleryImageId===id)clearProjectionScreen();
        if(AppState.isGalleryMode)renderGalleryGrid();
        showToast("Excluída");
    };
}

function openOnlineMediaModal() { document.getElementById('online-media-modal').classList.remove('hidden'); document.getElementById('online-media-modal').classList.add('flex'); document.getElementById('custom-media-url').focus(); updateCustomUrlPreview(); }
function closeOnlineMediaModal() { document.getElementById('online-media-modal').classList.add('hidden'); document.getElementById('online-media-modal').classList.remove('flex'); }
function clearCustomUrlForm() { document.getElementById('custom-media-url').value = ''; document.getElementById('custom-media-title').value = ''; document.getElementById('media-type-image').checked = true; updateCustomUrlPreview(); }

function updateCustomUrlPreview() {
    let url = document.getElementById('custom-media-url').value.trim();
    let previewContainer = document.getElementById('custom-media-preview');
    let isVideoRadio = document.getElementById('media-type-video').checked;
    
    if (!url) { previewContainer.innerHTML = '<div class="text-slate-600 text-xs font-semibold">Cole um link acima para visualizar</div>'; return; }

    if (typeof SmartMediaSystem !== 'undefined') {
        let m = SmartMediaSystem.parseMedia(url);
        if (m && m.type === 'image' && isVideoRadio) { m.type = 'video'; m.src = url; }
        previewContainer.innerHTML = SmartMediaSystem.getHTML(m.url || m.src, 'thumb');
    } else {
        previewContainer.innerHTML = `<img src="${url}" class="w-full h-full object-contain">`;
    }
}

function projetarCustomUrl() {
    let url = document.getElementById('custom-media-url').value.trim();
    let title = document.getElementById('custom-media-title').value.trim() || 'Mídia Externa';
    let isVideoRadio = document.getElementById('media-type-video').checked;

    if (!url) { showToast("Informe o link da mídia!"); return; }
    if (AppState.isFrozen) { showToast("Ação Bloqueada: a tela está congelada."); return; }
    document.activeElement?.blur();

    AppState.currentProjectedType = 'gallery';
    AppState.activeGalleryImageId = 'url_' + Date.now();
    AppState.selectedGalleryImageId = AppState.activeGalleryImageId;
    AppState.isBlank = false;

    let m = (typeof SmartMediaSystem !== 'undefined') ? SmartMediaSystem.parseMedia(url) : { type: 'image', url: url };
    if (m && m.type === 'image' && isVideoRadio) {
        AppState.activeMediaURL = `<video src="${url}" autoplay loop muted playsinline class="w-full h-full object-cover"></video>`;
    } else {
        AppState.activeMediaURL = url;
    }

    document.getElementById('active-hymn-title').innerText = title.toUpperCase();
    addToHistory({type:'gallery', id: AppState.activeGalleryImageId, title: title});
    updateLocalPreview();
    sendStateToProjector(true);
    updateButtonsUI();
    closeOnlineMediaModal();
    showToast(`Projetando Mídia`);
}

function salvarCustomUrlNaGaleria() {
    let url = document.getElementById('custom-media-url').value.trim();
    let title = document.getElementById('custom-media-title').value.trim() || 'Mídia Salva';
    let isVideoRadio = document.getElementById('media-type-video').checked;

    if (!url) { showToast("Informe o link da mídia para salvar!"); return; }

    let mediaData = url;
    let m = (typeof SmartMediaSystem !== 'undefined') ? SmartMediaSystem.parseMedia(url) : { type: 'image', url: url };
    if (m && m.type === 'image' && isVideoRadio) {
        mediaData = `<video src="${url}" autoplay loop muted playsinline class="w-full h-full object-cover"></video>`;
    }

    let img = { id: 'img_' + Date.now() + Math.random().toString(36).substr(2, 5), name: title, data: mediaData };

    if (AppState.galleryDB) {
        let tx = AppState.galleryDB.transaction("images", "readwrite");
        tx.onerror = () => { showToast("Erro ao salvar imagem. Armazenamento cheio?"); };
        tx.objectStore("images").add(img);
        tx.oncomplete = () => { 
            AppState.galleryImages.push(img); 
            if (AppState.isGalleryMode) renderGalleryGrid(); 
            showToast("Salvo na Galeria Local!"); 
            closeOnlineMediaModal(); 
        };
    }
}
