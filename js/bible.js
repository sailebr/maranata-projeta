const BIBLE_ABBREV_MAP = {'gn':0,'ge':0,'gên':0,'gen':0,'êx':1,'ex':1,'exo':1,'lv':2,'lev':2,'leví':2,'nm':3,'núm':3,'num':3,'dt':4,'deu':4,'deut':4,'js':5,'jos':5,'jz':6,'juí':6,'jui':6,'rt':7,'rut':7,'1sm':8,'1 sa':8,'1sam':8,'2sm':9,'2 sa':9,'2sam':9,'1rs':10,'1 re':10,'1rei':10,'2rs':11,'2 re':11,'2rei':11,'1cr':12,'1 cr':12,'2cr':13,'2 cr':13,'ed':14,'esd':14,'ne':15,'nee':15,'neem':15,'et':16,'est':16,'jó':17,'job':17,'sl':18,'sal':18,'salm':18,'pv':19,'pro':19,'prov':19,'ec':20,'ecl':20,'ct':21,'can':21,'cant':21,'is':22,'isa':22,'jr':23,'jer':23,'lm':24,'lam':24,'ez':25,'eze':25,'dn':26,'dan':26,'os':27,'ose':27,'jl':28,'joe':28,'am':29,'amós':29,'ob':30,'obd':30,'jn':31,'jon':31,'mq':32,'miq':32,'na':33,'naum':33,'hc':34,'hab':34,'zf':35,'sof':35,'ag':36,'age':36,'zc':37,'zac':37,'ml':38,'mal':38,'mt':39,'mat':39,'mc':40,'mar':40,'marc':40,'lc':41,'luc':41,'jo':42,'joão':42,'joao':42,'at':43,'atos':43,'rm':44,'rom':44,'1co':45,'1 co':45,'1cor':45,'2co':46,'2 co':46,'2cor':46,'gl':47,'gál':47,'gal':47,'ef':48,'efé':48,'efe':48,'fp':49,'fil':49,'cl':50,'col':50,'1ts':51,'1 te':51,'1tes':51,'2ts':52,'2 te':52,'2tes':52,'1tm':53,'1 ti':53,'1tim':53,'2tm':54,'2 ti':54,'2tim':54,'tt':55,'tit':55,'fm':56,'file':56,'hb':57,'heb':57,'tg':58,'tia':58,'1pe':59,'1 pe':59,'1ped':59,'2pe':60,'2 pe':60,'2ped':60,'1jo':61,'1 jo':61,'1joã':61,'2jo':62,'2 jo':62,'3jo':63,'3 jo':63,'jd':64,'jud':64,'ap':65,'apo':65,'apoc':65};

function getSelectedBible(){
    let v = document.getElementById('bible-version').value;
    if(v === 'ARC' && typeof bibliaARC !== 'undefined') return bibliaARC;
    if(v === 'ARA' && typeof bibliaARA !== 'undefined') return bibliaARA;
    if(v === 'NVI' && typeof bibliaNVI !== 'undefined') return bibliaNVI;
    return null;
}

function initBible(){
    let b = getSelectedBible();
    if (!b) { showToast("Versão da Bíblia não disponível"); return; }
    let s = document.getElementById('bible-book');
    if(!s) return;
    s.innerHTML = '<option value="">Selecione o Livro</option>';
    b.forEach((bk, i) => {
        let o = document.createElement('option');
        o.value = i;
        o.innerText = bk.name;
        s.appendChild(o);
    });
    
    let bfs = document.getElementById('bible-fast-search');
    if(bfs) {
        bfs.setAttribute('autocomplete', 'off');
        bfs.oninput = handleFastBibleSearchDebounced;
        bfs.onkeydown = handleBibleEnter;
    }
    
    renderBibleBookList();
}

function renderBibleBookList(){
    let b = getSelectedBible();
    if (!b) { showToast("Versão da Bíblia não disponível"); return; }
    let v = document.getElementById('verses-list');
    if(!v) return;
    v.innerHTML = '';
    let g = document.createElement('div');
    g.className = "grid grid-cols-3 gap-1 p-1";
    b.forEach((bk, i) => {
        let btn = document.createElement('button');
        let isNT = i >= 39;
        let btnColor = isNT 
            ? "bg-indigo-900/40 hover:bg-indigo-700 text-indigo-200 border border-indigo-700/50" 
            : "bg-slate-800 hover:bg-indigo-700 text-slate-300 border border-slate-700";
        btn.className = `${btnColor} text-[8px] font-bold p-1 rounded transition uppercase truncate`;
        btn.innerText = bk.name;
        btn.onclick = () => {
            document.getElementById('bible-book').value = i;
            loadChapters();
            let fs = document.getElementById('bible-fast-search');
            fs.value = bk.name + ' ';
            fs.focus();
            fs.setSelectionRange(fs.value.length, fs.value.length);
        };
        g.appendChild(btn);
    });
    v.appendChild(g);
}

function handleBookSelectChange(){
    loadChapters();
    let b = getSelectedBible();
    if(!b) return;
    let bi = document.getElementById('bible-book').value;
    if(bi !== ''){
        let fs = document.getElementById('bible-fast-search');
        fs.value = b[bi].name + ' ';
        fs.focus();
        fs.setSelectionRange(fs.value.length, fs.value.length);
    }
}

function loadChapters(){
    let b = getSelectedBible();
    if (!b) { showToast("Versão da Bíblia não disponível"); return; }
    let bi = document.getElementById('bible-book').value, cs = document.getElementById('bible-chapter');
    cs.innerHTML = '<option value="">Capítulo</option>';
    document.getElementById('bible-verse-select').innerHTML = '<option value="">Ir Para</option>';
    document.getElementById('label-chapter').innerText = 'Capítulo';
    document.getElementById('label-verse').innerText = 'Versículo';
    if(bi === ''){ renderBibleBookList(); return; }
    let bk = b[bi];
    if(!bk || !bk.chapters) return;
    for(let i = 0; i < bk.chapters.length; i++){
        let o = document.createElement('option');
        o.value = i;
        o.innerText = `Capítulo ${i+1}`;
        cs.appendChild(o);
    }
    document.getElementById('label-chapter').innerText = `Capítulo (1-${bk.chapters.length})`;
    document.getElementById('verses-list').innerHTML = '<div class="text-slate-600 text-center text-[9px] py-2">Selecione um capítulo</div>';
}

function loadVerses(){
    let b = getSelectedBible();
    if (!b) { showToast("Versão da Bíblia não disponível"); return; }
    let bi = document.getElementById('bible-book').value, ci = document.getElementById('bible-chapter').value;
    if(bi === '' || ci === '') return;
    let bk = b[bi];
    if(!bk || !bk.chapters || !bk.chapters[ci]){ showToast("Capítulo não encontrado"); return; }
    let v = bk.chapters[ci], vd = document.getElementById('verses-list');
    vd.innerHTML = '';
    let vs = document.getElementById('bible-verse-select');
    vs.innerHTML = '<option value="">Ir Para</option>';
    v.forEach((t, i) => {
        let o = document.createElement('option');
        o.value = i + 1;
        o.innerText = `Versículo ${i+1}`;
        vs.appendChild(o);
        let d = document.createElement('div');
        d.id = `verse-${i+1}`;
        d.className = "verse-item hover:bg-indigo-900/20 cursor-pointer border border-transparent hover:border-indigo-500/30 transition-colors";
        d.innerHTML = `<div class="verse-header"><span class="verse-number">${i+1}</span><button class="verse-add-btn hover:text-emerald-300" onclick="addBibleVerseToSetlist(${bi},${ci},${i});event.stopPropagation();" title="Adicionar à fila" tabindex="-1"><i class="fa-solid fa-plus text-sm"></i></button></div><div class="verse-text">${escapeHtml(t)}</div>`;
        d.onclick = (e) => {
            if(e.target.closest('button')) return;
            selectBibleVerse(parseInt(bi), parseInt(ci), i);
            AppState.currentBibleState = {book: parseInt(bi), chapter: parseInt(ci), verse: i};
        };
        d.ondblclick = (e) => {
            if(e.target.closest('button')) return;
            AppState.isBlank = false;
            projectBibleVerse(parseInt(bi), parseInt(ci), i);
            addBibleVerseToSetlist(parseInt(bi), parseInt(ci), i);
        };
        vd.appendChild(d);
    });
    document.getElementById('label-verse').innerText = `Versículo (1-${v.length})`;
}

function selectBibleVerse(bi, ci, vi){
    if(AppState.currentProjectedType !== 'biblia') {
        document.querySelectorAll('#verses-list > div').forEach(el => {
            el.classList.remove('bg-indigo-900/60', 'border-indigo-500');
            el.classList.add('border-transparent');
        });
    }
    let el = document.getElementById(`verse-${vi+1}`);
    if(el){
        document.querySelectorAll('#verses-list > div').forEach(el => {
            el.classList.remove('bg-indigo-900/60', 'border-indigo-500');
            el.classList.add('border-transparent');
        });
        el.classList.remove('border-transparent');
        el.classList.add('bg-indigo-900/60', 'border-indigo-500');
        el.scrollIntoView({behavior:'smooth', block:'nearest'});
    }
}

function addBibleVerseToSetlist(bi, ci, vi){
    let bin = parseInt(bi), cin = parseInt(ci), vin = parseInt(vi), b = getSelectedBible();
    if(!b) return;
    let bk = b[bin], r = `${bk.name} ${cin+1}:${vin+1}`, v = document.getElementById('bible-version').value;
    if(!AppState.setlist.some(i => i.type === 'bible' && i.bookIndex === bin && i.chapterIndex === cin && i.verseIndex === vin && i.version === v)){
        AppState.setlist.push({type:'bible', id:r, title:r, bookIndex:bin, chapterIndex:cin, verseIndex:vin, version:v, text:bk.chapters[cin][vin], reference:r});
        saveSetlist();
        renderSetlist();
        showToast(`"${r}" na fila`);
    } else {
        showToast("Já está na fila");
    }
}

function projectBibleVerse(bi, ci, vi, v){
    let bin = parseInt(bi), cin = parseInt(ci), vin = parseInt(vi);
    if(v) document.getElementById('bible-version').value = v;
    AppState.isBlank = false;
    AppState.currentProjectedType = 'biblia';
    AppState.currentBibleState = {book: bin, chapter: cin, verse: vin};
    selectBibleVerse(bin, cin, vin);
    let b = getSelectedBible();
    if(!b){ showToast("Versão da Bíblia não disponível"); return; }
    let bk = b[bin];
    if(!bk || !bk.chapters || !bk.chapters[cin] || !bk.chapters[cin][vin]){ showToast("Versículo não encontrado."); return; }
    let t = bk.chapters[cin][vin], r = `${bk.name} ${cin+1}:${vin+1} (${document.getElementById('bible-version').value})`;
    addToHistory({type:'bible', id:r, title:r, bookIndex:bin, chapterIndex:cin, verseIndex:vin, version:document.getElementById('bible-version').value});
    document.getElementById('active-hymn-title').innerText = r;
    AppState.activeBibleVerseHtml = gerarHtmlVersiculo(t, r);
    updateLocalPreview();
    sendStateToProjector();
    updateButtonsUI();
    atualizarDestaqueSetlist(`${bk.name} ${cin+1}:${vin+1}`);
}

function gerarHtmlVersiculo(t, r){
    return `<div class="preview-bible w-full h-full flex flex-col items-center justify-center p-6"><div class="verse-text-projector" style="text-align:center;">${escapeHtml(t)}</div><div class="verse-ref-projector" style="text-align:center;">${r}</div></div>`;
}

function handleFastBibleSearch(){
    let b = getSelectedBible();
    if (!b) return;
    let inputEl = document.getElementById('bible-fast-search');
    if (!inputEl) return;
    let raw = inputEl.value.trim();
    
    if(!raw){
        document.getElementById('bible-book').value = '';
        loadChapters();
        return;
    }

    let match = raw.match(/^([1-3]?\s*[\p{L}]+(?:\s+[\p{L}]+)?)\s*(\d+)?(?:[\s:.,-]+(\d+))?/u);
    let bookPart = '', chapNum = null, verseNum = null;

    if (match) {
        bookPart = (match[1] || '').trim();
        if (match[2]) chapNum = parseInt(match[2], 10);
        if (match[3]) verseNum = parseInt(match[3], 10);
    } else {
        bookPart = raw.replace(/\d+.*$/, '').trim();
    }

    if (!bookPart) return;

    let bqn = normalizeForSearch(bookPart).replace(/\s/g, "");
    let bql = bookPart.toLowerCase().replace(/\s/g, "");

    let idx = BIBLE_ABBREV_MAP[bql];
    if(idx === undefined) idx = BIBLE_ABBREV_MAP[bqn];
    if(idx === undefined && bqn.length > 0) idx = b.findIndex(bk => normalizeForSearch(bk.name).replace(/\s/g, "") === bqn);
    if(idx === undefined && bqn.length >= 2) idx = b.findIndex(bk => normalizeForSearch(bk.name).replace(/\s/g, "").startsWith(bqn));
    if(idx === undefined && bqn.length >= 3) idx = b.findIndex(bk => normalizeForSearch(bk.name).replace(/\s/g, "").includes(bqn));

    if(idx !== -1 && idx !== undefined){
        let bookSelect = document.getElementById('bible-book');
        if(String(bookSelect.value) !== String(idx)){
            bookSelect.value = idx;
            loadChapters();
        }

        if(chapNum !== null && chapNum > 0){
            let cIdx = chapNum - 1;
            let bkObj = b[idx];
            if(bkObj && bkObj.chapters && cIdx < bkObj.chapters.length){
                let chapSelect = document.getElementById('bible-chapter');
                if(String(chapSelect.value) !== String(cIdx)){
                    chapSelect.value = cIdx;
                    loadVerses();
                }

                if(verseNum !== null && verseNum > 0){
                    let vIdx = verseNum - 1;
                    if(bkObj.chapters[cIdx] && vIdx < bkObj.chapters[cIdx].length){
                        document.getElementById('bible-verse-select').value = verseNum;
                        selectBibleVerse(idx, cIdx, vIdx);
                    }
                }
            }
        }
    }
}

const handleFastBibleSearchDebounced = debounce(handleFastBibleSearch, 40);

function handleBibleEnter(e){
    if(e.key === 'Enter'){
        e.preventDefault();
        document.getElementById('bible-fast-search').blur();
        let b = document.getElementById('bible-book').value,
            c = document.getElementById('bible-chapter').value,
            v = document.getElementById('bible-verse-select').value;
        if(b !== '' && c !== '' && v !== '') addBibleVerseToSetlist(b, c, parseInt(v) - 1);
        else showToast("Termine a referência");
    }
}

function handleVersionChange(){
    let v = document.getElementById('bible-version').value;
    localStorage.setItem('bible_version', v);
    let bi = AppState.currentBibleState ? AppState.currentBibleState.book : document.getElementById('bible-book').value,
        ci = AppState.currentBibleState ? AppState.currentBibleState.chapter : document.getElementById('bible-chapter').value,
        vsv = document.getElementById('bible-verse-select').value,
        vi = AppState.currentBibleState ? AppState.currentBibleState.verse : (vsv ? parseInt(vsv) - 1 : null);
    if(bi !== ""){
        document.getElementById('bible-book').value = bi;
        loadChapters();
        if(ci !== "" && ci !== null){
            document.getElementById('bible-chapter').value = ci;
            loadVerses();
            if(vi !== null && vi >= 0){
                document.getElementById('bible-verse-select').value = vi + 1;
                selectBibleVerse(parseInt(bi), parseInt(ci), vi);
                if(AppState.currentBibleState) projectBibleVerse(parseInt(bi), parseInt(ci), vi, v);
            }
        }
    } else {
        renderBibleBookList();
    }
}

function scrollToVerse(){
    let v = document.getElementById('bible-verse-select').value;
    if(v){
        let el = document.getElementById(`verse-${v}`);
        if(el) el.scrollIntoView({behavior:'smooth', block:'center'});
    }
}

function loadSavedBibleVersion(){
    let s = localStorage.getItem('bible_version');
    if(s && ['ARC','ARA','NVI'].includes(s)) document.getElementById('bible-version').value = s;
}

function navBible(d){
    if(!AppState.currentBibleState) return;
    let b = getSelectedBible();
    if(!b) return;
    let bk = b[AppState.currentBibleState.book],
        c = bk.chapters[AppState.currentBibleState.chapter],
        nv = AppState.currentBibleState.verse + d;
    if(nv < 0){
        let pc = AppState.currentBibleState.chapter - 1;
        if(pc >= 0 && bk.chapters[pc].length){
            AppState.currentBibleState.chapter = pc;
            AppState.currentBibleState.verse = bk.chapters[pc].length - 1;
            document.getElementById('bible-chapter').value = pc;
            loadVerses();
            if(!AppState.isBlank) projectBibleVerse(AppState.currentBibleState.book, pc, AppState.currentBibleState.verse);
            else {
                selectBibleVerse(AppState.currentBibleState.book, pc, AppState.currentBibleState.verse);
                let t = bk.chapters[pc][AppState.currentBibleState.verse],
                    r = `${bk.name} ${pc+1}:${AppState.currentBibleState.verse+1} (${document.getElementById('bible-version').value})`;
                AppState.activeBibleVerseHtml = gerarHtmlVersiculo(t, r);
                updateLocalPreview();
            }
            showToast(`Capítulo ${pc+1}`);
        } else {
            showToast("Início do livro");
        }
    } else if(nv >= c.length){
        let nc = AppState.currentBibleState.chapter + 1;
        if(nc < bk.chapters.length && bk.chapters[nc].length){
            AppState.currentBibleState.chapter = nc;
            AppState.currentBibleState.verse = 0;
            document.getElementById('bible-chapter').value = nc;
            loadVerses();
            if(!AppState.isBlank) projectBibleVerse(AppState.currentBibleState.book, nc, 0);
            else {
                selectBibleVerse(AppState.currentBibleState.book, nc, 0);
                let t = bk.chapters[nc][0],
                    r = `${bk.name} ${nc+1}:1 (${document.getElementById('bible-version').value})`;
                AppState.activeBibleVerseHtml = gerarHtmlVersiculo(t, r);
                updateLocalPreview();
            }
            showToast(`Capítulo ${nc+1}`);
        } else {
            showToast("Fim do livro");
        }
    } else {
        AppState.currentBibleState.verse = nv;
        if(!AppState.isBlank) projectBibleVerse(AppState.currentBibleState.book, AppState.currentBibleState.chapter, nv);
        else {
            selectBibleVerse(AppState.currentBibleState.book, AppState.currentBibleState.chapter, nv);
            let t = c[nv],
                r = `${bk.name} ${AppState.currentBibleState.chapter+1}:${nv+1} (${document.getElementById('bible-version').value})`;
            AppState.activeBibleVerseHtml = gerarHtmlVersiculo(t, r);
            updateLocalPreview();
        }
    }
}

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
    setTimeout(initBible, 300);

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
    
    if (k === 'F8') {
        clearProjectionScreen();
        return;
    }
    
    // Se apertar F3, alterna diretamente para a Bíblia e prepara a busca
    if (k === 'F3') {
        switchMainTab('biblia');
        let bfs = document.getElementById('bible-fast-search');
        if (bfs) {
            bfs.value = '';
            document.getElementById('bible-book').value = '';
            loadChapters();
            bfs.focus();
            showToast("Bíblia: Pronto para buscar");
        }
        return;
    }

    let activeTab = getActiveTab();
    if (activeTab === 'louvor') {
        let si = document.getElementById('search-input');
        if (si) {
            si.value = '';
            si.focus();
        }
        if (typeof filterHymnsDebounced === 'function') filterHymnsDebounced();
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
    let isI = document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName);

    if (!aIsSI && !aIsHI && !isI) {
        if (document.activeElement && (document.activeElement.tagName === 'BUTTON' || document.activeElement.tagName === 'DIV')) {
            document.activeElement.blur();
        }
    }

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
