/* v3.4.34: imagens fixas da galeria — sempre presentes (carregadas do servidor por URL,
   não ocupam o IndexedDB e não podem ser excluídas). Ordem: Bem-vindo, Feliz Ano Novo
   (2 modelos) e Agradecimento. */
function IMAGENS_FIXAS_GALERIA() {
    let base = [
        { id: 'fixa_bemvindo',      name: 'BEM-VINDO',                file: 'GALERIA/BEM-VINDO.png' },
        { id: 'fixa_feliz_ano_novo_1', name: 'FELIZ ANO NOVO - MODELO 1', file: 'GALERIA/FELIZ-ANO-NOVO-MODELO-1.png' },
        { id: 'fixa_feliz_ano_novo_2', name: 'FELIZ ANO NOVO - MODELO 2', file: 'GALERIA/FELIZ-ANO-NOVO-MODELO-2.png' },
        { id: 'fixa_agradecimento', name: 'AGRADECIMENTO',            file: 'GALERIA/AGRADECIMENTO.png' }
    ];
    return base.map(f => {
        let url = f.file;
        try { url = (typeof toAbsoluteURL === 'function') ? toAbsoluteURL(f.file) : new URL(f.file, location.href).href; } catch (e) {}
        return { id: f.id, name: f.name, data: url, fixa: true };
    });
}

function toggleGalleryMode(){
    AppState.isGalleryMode=!AppState.isGalleryMode;
    let ba=document.getElementById('btn-add-gallery'), bo=document.getElementById('btn-search-online'), t=document.getElementById('right-panel-title');
    if(AppState.isGalleryMode){
        if (typeof updateGalleryTitle === 'function') updateGalleryTitle();
        ba.classList.remove('hidden'); if(bo) bo.classList.remove('hidden'); renderGalleryGrid();
    }else{
        t.innerHTML='<i class="fa-regular fa-clone mr-1 text-indigo-400"></i> Miniaturas do Slide';
        ba.classList.add('hidden'); if(bo) bo.classList.add('hidden'); renderSlidesGrid(AppState.currentHymn);
        // NOVO: ao voltar do painel da Galeria, restaura o destaque do slide
        // selecionado do louvor aguardando (seleção feita com as setas durante a
        // transição, enquanto o painel mostrava a galeria).
        if (AppState.awaitingHymnKey && typeof destacarSlidePreparacao === 'function') {
            let ha = AppState.activeHymns.find(x => x.db_key === AppState.awaitingHymnKey);
            if (ha && !(AppState.currentProjectedType === 'louvor' && AppState.currentHymn && AppState.currentHymn.db_key === ha.db_key)) destacarSlidePreparacao(ha);
        }
    }
}

function renderGalleryGrid(){
    let g=document.getElementById('slides-grid'); g.innerHTML='';
    if(!AppState.galleryImages.length){ g.innerHTML='<div class="text-center text-slate-600 text-[10px] py-4">Nenhuma imagem. Clique em ADD ou LINK</div>'; return; }
    AppState.galleryImages.forEach((img,i)=>{
        let isProj=(AppState.currentProjectedType==='gallery'&&AppState.activeGalleryImageId===img.id), isSel=(AppState.selectedGalleryImageId===img.id);
        let isTransition = (AppState.transitionImageId === img.id);
        let cls = isProj ? 'active bg-indigo-900/60 border-indigo-500 ring-2 ring-indigo-400' : (isSel ? 'bg-indigo-900/40 border-indigo-500' : (isTransition ? 'bg-amber-900/20 border-amber-500 ring-2 ring-amber-400' : 'bg-slate-800/50 border-slate-700 hover:bg-slate-700 hover:border-slate-500'));
        let d=document.createElement('div'); d.dataset.imageId=img.id; d.className=`slide-thumb p-1.5 rounded-lg border relative group cursor-pointer shadow-sm overflow-hidden shrink-0 ${cls}`;
        let content = `<img src="${img.data}" class="w-full h-full object-contain">`;
        if (typeof SmartMediaSystem !== 'undefined') content = SmartMediaSystem.getHTML(img.data, 'thumb');
        let transitionBadge = isTransition ? '<div class="absolute bottom-2 left-2 bg-amber-500 text-white text-[8px] px-1.5 py-0.5 rounded font-black z-50 shadow pointer-events-none">🚩 TRANSIÇÃO</div>' : '';
        let botaoExcluir = img.fixa ? '' : `<button onclick="removeImageFromGallery('${img.id}');event.stopPropagation();" class="absolute top-0 right-0 bg-red-600 hover:bg-red-500 text-white rounded-bl-lg w-6 h-6 flex items-center justify-center transition-opacity text-[10px] z-50 shadow-md" title="Excluir imagem"><i class="fa-solid fa-times"></i></button>`; /* v3.4.34: fixas não têm excluir */
        d.innerHTML=`<div class="w-full h-full aspect-video bg-black rounded flex items-center justify-center overflow-hidden border border-slate-800/50 pointer-events-none">${content}</div>${botaoExcluir}<button class="flag-btn absolute top-0 left-0 ${isTransition?'bg-amber-500 hover:bg-amber-400':'bg-amber-600 hover:bg-amber-500'} text-white rounded-br-lg w-6 h-6 flex items-center justify-center transition-opacity text-[9px] z-50 shadow-md" title="Usar como imagem de transição"><i class="fa-solid fa-flag"></i></button>${transitionBadge}<div class="absolute bottom-2 right-2 bg-black/80 text-white text-[9px] px-1.5 py-0.5 rounded font-black z-50 shadow pointer-events-none">${i+1}</div>`;
        let flagBtn = d.querySelector('.flag-btn');
        if (flagBtn) flagBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            e.preventDefault();
            if (typeof window.setTransitionImage === 'function') {
                window.setTransitionImage(img.id);
            } else {
                showToast("Erro: função de transição não carregou");
            }
        });
        d.onclick = () => { AppState.selectedGalleryImageId = img.id; if (typeof atualizarDestaquesGaleria === 'function') atualizarDestaquesGaleria(); };
        d.ondblclick=()=>{ AppState.isBlank=false; projectGalleryImage(img.id); };
        g.appendChild(d);
    });
}

// =============================================================================
// NOVO: atualiza apenas os destaques das miniaturas da galeria, sem recriar o
// painel — assim a lista não pula para o topo e as imagens não recarregam a
// cada toque nas setas ou clique (o painel fica estável durante o culto).
// =============================================================================
function atualizarDestaquesGaleria(){
    let g=document.getElementById('slides-grid'); if(!g) return;
    let thumbs=g.querySelectorAll('.slide-thumb[data-image-id]');
    if(!thumbs.length) return;
    thumbs.forEach(th=>{
        let id=th.dataset.imageId;
        let isProj=(AppState.currentProjectedType==='gallery'&&AppState.activeGalleryImageId===id), isSel=(AppState.selectedGalleryImageId===id);
        let isTransition=(AppState.transitionImageId===id);
        let cls = isProj ? 'active bg-indigo-900/60 border-indigo-500 ring-2 ring-indigo-400' : (isSel ? 'bg-indigo-900/40 border-indigo-500' : (isTransition ? 'bg-amber-900/20 border-amber-500 ring-2 ring-amber-400' : 'bg-slate-800/50 border-slate-700 hover:bg-slate-700 hover:border-slate-500'));
        th.className=`slide-thumb p-1.5 rounded-lg border relative group cursor-pointer shadow-sm overflow-hidden shrink-0 ${cls}`;
    });
    let ativo=g.querySelector('.slide-thumb.active');
    if(ativo){ let pos=ativo.offsetTop-g.offsetTop-(g.clientHeight/2)+(ativo.clientHeight/2); if(!isFinite(pos)) pos=0; g.scrollTo({top:Math.max(0,pos),behavior:'smooth'}); }
}

function projectGalleryImage(id, registrarHistorico){
    let img=AppState.galleryImages.find(i=>i.id===id); if(!img)return;
    AppState.currentProjectedType='gallery'; AppState.activeMediaURL=img.data; AppState.activeGalleryImageId=img.id; AppState.selectedGalleryImageId=img.id; AppState.isBlank=false;
    document.getElementById('active-hymn-title').innerText=img.name;
    // NOVO: o Histórico registra somente a projeção intencional (clique, duplo
    // clique, Fila). Navegar com as setas (registrarHistorico === false) não cria
    // registro — o Histórico fica limpo, só com o que foi projetado de verdade.
    if (registrarHistorico !== false) addToHistory({type:'gallery',id:img.id,title:img.name});
    updateLocalPreview(); sendStateToProjector(); updateButtonsUI(); /* v3.4.27: sem force — congelado só o console atualiza */ if(AppState.isGalleryMode && typeof atualizarDestaquesGaleria === 'function') atualizarDestaquesGaleria();
    // NOVO: projetar uma imagem por escolha direta devolve o foco das setas à galeria
    AppState.awaitingHymnKey = null; AppState.awaitingSlideIndex = 0;
}

let requestDB=indexedDB.open("MaranataMediaDB",1);
requestDB.onupgradeneeded=e=>{let db=e.target.result;if(!db.objectStoreNames.contains("images"))db.createObjectStore("images",{keyPath:"id"})};
requestDB.onerror=()=>{showToast("Erro ao abrir banco de imagens.");};
requestDB.onsuccess=e=>{AppState.galleryDB=e.target.result;loadGalleryFromDB()};

function loadGalleryFromDB(){ if(!AppState.galleryDB)return; let tx=AppState.galleryDB.transaction("images","readonly"); tx.onerror=()=>{showToast("Erro ao ler galeria.");}; tx.objectStore("images").getAll().onsuccess=e=>{AppState.galleryImages=IMAGENS_FIXAS_GALERIA().concat(e.target.result);if(AppState.isGalleryMode)renderGalleryGrid()}; } /* v3.4.34: fixas primeiro + salvas no IndexedDB */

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
    if (String(id).indexOf('fixa_') === 0) { showToast("Imagem fixa não pode ser excluída"); return; } /* v3.4.34 */
    if(!confirm("Excluir?"))return;
    if(!AppState.galleryDB){ showToast("Banco de imagens indisponível"); return; }
    let tx=AppState.galleryDB.transaction("images","readwrite"); tx.onerror=()=>{showToast("Erro ao excluir imagem.");}; tx.objectStore("images").delete(id);
    tx.oncomplete=()=>{ AppState.galleryImages=AppState.galleryImages.filter(i=>i.id!==id); if(AppState.currentProjectedType==='gallery'&&AppState.activeGalleryImageId===id)clearProjectionScreen(); if(AppState.isGalleryMode)renderGalleryGrid(); showToast("Excluída"); };
    if (AppState.transitionImageId === id) {
        AppState.transitionImageId = null;
        try { localStorage.removeItem('maranata_transition_image'); } catch(e) {}
        setTimeout(() => { showToast("Imagem de transição também removida — voltou ao padrão (tela preta)"); if (typeof updateGalleryTitle === 'function') updateGalleryTitle(); }, 800);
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
    document.getElementById('active-hymn-title').innerText = title.toUpperCase(); addToHistory({type:'gallery', id: AppState.activeGalleryImageId, title: title, data: AppState.activeMediaURL}); if (typeof addGalleryToSetlist === 'function') addGalleryToSetlist({ id: AppState.activeGalleryImageId, title: title, data: AppState.activeMediaURL }); updateLocalPreview(); sendStateToProjector(); updateButtonsUI(); /* v3.4.27: sem force */ closeOnlineMediaModal(); showToast(`Projetando`);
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
    tx.oncomplete = () => { AppState.galleryImages.push(img); if (AppState.isGalleryMode) renderGalleryGrid(); if (typeof addGalleryToSetlist === 'function') addGalleryToSetlist({ id: img.id, title: title, data: mediaData }); showToast("Salvo"); closeOnlineMediaModal(); };
}
