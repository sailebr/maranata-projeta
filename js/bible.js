const BIBLE_ABBREV_MAP = {'gn':0,'ge':0,'gên':0,'gen':0,'êx':1,'ex':1,'exo':1,'lv':2,'lev':2,'leví':2,'nm':3,'núm':3,'num':3,'dt':4,'deu':4,'deut':4,'js':5,'jos':5,'jz':6,'juí':6,'jui':6,'rt':7,'rut':7,'1sm':8,'1 sa':8,'1sam':8,'2sm':9,'2 sa':9,'2sam':9,'1rs':10,'1 re':10,'1rei':10,'2rs':11,'2 re':11,'2rei':11,'1cr':12,'1 cr':12,'2cr':13,'2 cr':13,'ed':14,'esd':14,'ne':15,'nee':15,'neem':15,'et':16,'est':16,'jó':17,'job':17,'sl':18,'sal':18,'salm':18,'pv':19,'pro':19,'prov':19,'ec':20,'ecl':20,'ct':21,'can':21,'cant':21,'is':22,'isa':22,'jr':23,'jer':23,'lm':24,'lam':24,'ez':25,'eze':25,'dn':26,'dan':26,'os':27,'ose':27,'jl':28,'joe':28,'am':29,'amós':29,'ob':30,'obd':30,'jn':31,'jon':31,'mq':32,'miq':32,'na':33,'naum':33,'hc':34,'hab':34,'zf':35,'sof':35,'ag':36,'age':36,'zc':37,'zac':37,'ml':38,'mal':38,'mt':39,'mat':39,'mc':40,'mar':40,'marc':40,'lc':41,'luc':41,'jo':42,'joão':42,'joao':42,'at':43,'atos':43,'rm':44,'rom':44,'1co':45,'1 co':45,'1cor':45,'2co':46,'2 co':46,'2cor':46,'gl':47,'gál':47,'gal':47,'ef':48,'efé':48,'efe':48,'fp':49,'fil':49,'cl':50,'col':50,'1ts':51,'1 te':51,'1tes':51,'2ts':52,'2 te':52,'2tes':52,'1tm':53,'1 ti':53,'1tim':53,'2tm':54,'2 ti':54,'2tim':54,'tt':55,'tit':55,'fm':56,'file':56,'hb':57,'heb':57,'tg':58,'tia':58,'1pe':59,'1 pe':59,'1ped':59,'2pe':60,'2 pe':60,'2ped':60,'1jo':61,'1 jo':61,'1joã':61,'2jo':62,'2 jo':62,'3jo':63,'3 jo':63,'jd':64,'jud':64,'ap':65,'apo':65,'apoc':65};

var bibleSelectionAnchor = null;

function bibleSafeNormalize(s) {
    if (typeof normalizeForSearch === 'function') return normalizeForSearch(s);
    return s ? s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9\s]/g, "").toLowerCase().trim() : "";
}

function bibleSafeEscape(s) {
    if (typeof escapeHtml === 'function') return escapeHtml(s);
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return String(s || '').replace(/[&<>"']/g, c => map[c]);
}

function bibleDebounce(fn, delay) {
    let timer;
    return function(...args) {
        clearTimeout(timer);
        timer = setTimeout(() => fn.apply(this, args), delay);
    };
}

function getSelectedBible() {
    let v = document.getElementById('bible-version').value;
    if (v === 'ARC' && typeof bibliaARC !== 'undefined') return bibliaARC;
    if (v === 'ARA' && typeof bibliaARA !== 'undefined') return bibliaARA;
    if (v === 'NVI' && typeof bibliaNVI !== 'undefined') return bibliaNVI;
    return null;
}

function initBible() {
    let b = getSelectedBible();
    if (!b) { showToast("Versão da Bíblia não disponível"); return; }
    let s = document.getElementById('bible-book');
    if (!s) return;
    s.innerHTML = '<option value="">Selecione o Livro</option>';
    b.forEach((bk, i) => {
        let o = document.createElement('option');
        o.value = i;
        o.innerText = bk.name;
        s.appendChild(o);
    });
    
    let bfs = document.getElementById('bible-fast-search');
    if (bfs) {
        bfs.setAttribute('autocomplete', 'off');
        bfs.oninput = handleFastBibleSearchDebounced;
        bfs.onkeydown = handleBibleEnter;
    }
    
    renderBibleBookList();
}

function renderBibleBookList() {
    let b = getSelectedBible();
    if (!b) { showToast("Versão da Bíblia não disponível"); return; }
    let v = document.getElementById('verses-list');
    if (!v) return;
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

function handleBookSelectChange() {
    loadChapters();
    let b = getSelectedBible();
    if (!b) return;
    let bi = document.getElementById('bible-book').value;
    if (bi !== '') {
        let fs = document.getElementById('bible-fast-search');
        fs.value = b[bi].name + ' ';
        fs.focus();
        fs.setSelectionRange(fs.value.length, fs.value.length);
    }
}

function loadChapters() {
    let b = getSelectedBible();
    if (!b) { showToast("Versão da Bíblia não disponível"); return; }
    let bi = document.getElementById('bible-book').value, cs = document.getElementById('bible-chapter');
    cs.innerHTML = '<option value="">Capítulo</option>';
    document.getElementById('bible-verse-select').innerHTML = '<option value="">Ir Para</option>';
    document.getElementById('label-chapter').innerText = 'Capítulo';
    document.getElementById('label-verse').innerText = 'Versículo';
    bibleSelectionAnchor = null;
    if (bi === '') { renderBibleBookList(); return; }
    let bk = b[bi];
    if (!bk || !bk.chapters) return;
    for (let i = 0; i < bk.chapters.length; i++) {
        let o = document.createElement('option');
        o.value = i;
        o.innerText = `Capítulo ${i + 1}`;
        cs.appendChild(o);
    }
    document.getElementById('label-chapter').innerText = `Capítulo (1-${bk.chapters.length})`;
    document.getElementById('verses-list').innerHTML = '<div class="text-slate-600 text-center text-[9px] py-2">Selecione um capítulo</div>';
}

function loadVerses() {
    let b = getSelectedBible();
    if (!b) { showToast("Versão da Bíblia não disponível"); return; }
    let bi = document.getElementById('bible-book').value, ci = document.getElementById('bible-chapter').value;
    if (bi === '' || ci === '') return;
    let bk = b[bi];
    if (!bk || !bk.chapters || !bk.chapters[ci]) { showToast("Capítulo não encontrado"); return; }
    let v = bk.chapters[ci], vd = document.getElementById('verses-list');
    vd.innerHTML = '';
    bibleSelectionAnchor = null;
    let vs = document.getElementById('bible-verse-select');
    vs.innerHTML = '<option value="">Ir Para</option>';
    v.forEach((t, i) => {
        let o = document.createElement('option');
        o.value = i + 1;
        o.innerText = `Versículo ${i + 1}`;
        vs.appendChild(o);
        let d = document.createElement('div');
        d.id = `verse-${i + 1}`;
        d.className = "verse-item hover:bg-indigo-900/20 cursor-pointer border border-transparent hover:border-indigo-500/30 transition-colors";
        d.innerHTML = `<div class="verse-header"><span class="verse-number">${i + 1}</span><button class="verse-add-btn hover:text-emerald-300" onclick="addSelectedBibleRangeToSetlist(${bi},${ci});event.stopPropagation();" title="Adicionar à fila" tabindex="-1"><i class="fa-solid fa-plus text-sm"></i></button></div><div class="verse-text">${bibleSafeEscape(t)}</div>`;
        
        d.onclick = (e) => {
            if (e.target.closest('button')) return;
            if (e.shiftKey && bibleSelectionAnchor !== null) {
                selectBibleVerse(parseInt(bi), parseInt(ci), bibleSelectionAnchor, i);
            } else {
                bibleSelectionAnchor = i;
                selectBibleVerse(parseInt(bi), parseInt(ci), i, i);
            }
        };

        d.ondblclick = (e) => {
            if (e.target.closest('button')) return;
            let start = (AppState.currentBibleState && AppState.currentBibleState.startVerse !== undefined) ? AppState.currentBibleState.startVerse : i;
            let end = (AppState.currentBibleState && AppState.currentBibleState.endVerse !== undefined) ? AppState.currentBibleState.endVerse : i;
            if (AppState.isFrozen) {
                addBibleRangeToSetlist(parseInt(bi), parseInt(ci), start, end);
                showToast("Adicionado à fila (Tela congelada)");
            } else {
                AppState.isBlank = false;
                projectBibleVerseRange(parseInt(bi), parseInt(ci), start, end);
                addBibleRangeToSetlist(parseInt(bi), parseInt(ci), start, end);
            }
        };
        vd.appendChild(d);
    });
    document.getElementById('label-verse').innerText = `Versículo (1-${v.length})`;
}

function selectBibleVerse(bi, ci, startVi, endVi) {
    if (endVi === undefined || endVi === null) endVi = startVi;
    let minV = Math.min(startVi, endVi);
    let maxV = Math.max(startVi, endVi);

    let bSelect = document.getElementById('bible-book');
    if (bSelect && String(bSelect.value) !== String(bi)) bSelect.value = bi;
    let cSelect = document.getElementById('bible-chapter');
    if (cSelect && String(cSelect.value) !== String(ci)) cSelect.value = ci;
    let vSelect = document.getElementById('bible-verse-select');
    if (vSelect) vSelect.value = minV + 1;

    document.querySelectorAll('#verses-list > div').forEach(el => {
        el.classList.remove('bg-indigo-900/60', 'border-indigo-500');
        el.classList.add('border-transparent');
    });

    for (let idx = minV; idx <= maxV; idx++) {
        let el = document.getElementById(`verse-${idx + 1}`);
        if (el) {
            el.classList.remove('border-transparent');
            el.classList.add('bg-indigo-900/60', 'border-indigo-500');
        }
    }

    let firstEl = document.getElementById(`verse-${minV + 1}`);
    if (firstEl) firstEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    AppState.currentBibleState = {
        book: parseInt(bi),
        chapter: parseInt(ci),
        verse: minV,
        startVerse: minV,
        endVerse: maxV
    };
}

function addSelectedBibleRangeToSetlist(bi, ci) {
    let start = (AppState.currentBibleState && AppState.currentBibleState.startVerse !== undefined) ? AppState.currentBibleState.startVerse : 0;
    let end = (AppState.currentBibleState && AppState.currentBibleState.endVerse !== undefined) ? AppState.currentBibleState.endVerse : start;
    addBibleRangeToSetlist(parseInt(bi), parseInt(ci), start, end);
}

function addBibleRangeToSetlist(bin, cin, startVi, endVi) {
    let b = getSelectedBible();
    if (!b) return;
    let bk = b[bin];
    let v = document.getElementById('bible-version').value;
    let ref = (startVi === endVi) 
        ? `${bk.name} ${cin + 1}:${startVi + 1}` 
        : `${bk.name} ${cin + 1}:${startVi + 1}-${endVi + 1}`;
    
    let combinedText = [];
    for (let i = startVi; i <= endVi; i++) {
        if (bk.chapters[cin][i]) combinedText.push(`${i + 1}. ${bk.chapters[cin][i]}`);
    }

    if (!AppState.setlist.some(item => item.type === 'bible' && item.bookIndex === bin && item.chapterIndex === cin && item.startVerse === startVi && item.endVerse === endVi && item.version === v)) {
        AppState.setlist.push({
            type: 'bible',
            id: ref,
            title: ref,
            bookIndex: bin,
            chapterIndex: cin,
            verseIndex: startVi,
            startVerse: startVi,
            endVerse: endVi,
            version: v,
            text: combinedText.join('\n'),
            reference: ref
        });
        saveSetlist();
        renderSetlist();
        showToast(`"${ref}" na fila`);
    } else {
        showToast("Já está na fila");
    }
}

function addBibleVerseToSetlist(bi, ci, vi) {
    addBibleRangeToSetlist(parseInt(bi), parseInt(ci), parseInt(vi), parseInt(vi));
}

function projectBibleVerse(bi, ci, vi, v) {
    projectBibleVerseRange(parseInt(bi), parseInt(ci), parseInt(vi), parseInt(vi), v);
}

function projectBibleVerseRange(bin, cin, startVi, endVi, v) {
    if (AppState.isFrozen) { showToast("Ação Bloqueada: a tela está congelada."); return; }
    document.activeElement?.blur();
    let b = getSelectedBible();
    if (!b) { showToast("Versão da Bíblia não disponível"); return; }
    let bk = b[bin];
    if (!bk || !bk.chapters || !bk.chapters[cin]) { showToast("Capítulo não encontrado."); return; }
    
    if (v) document.getElementById('bible-version').value = v;
    let currentVer = document.getElementById('bible-version').value;

    AppState.isBlank = false;
    AppState.currentProjectedType = 'biblia';
    AppState.currentBibleState = {
        book: bin,
        chapter: cin,
        verse: startVi,
        startVerse: startVi,
        endVerse: endVi
    };

    selectBibleVerse(bin, cin, startVi, endVi);

    let ref = (startVi === endVi) 
        ? `${bk.name} ${cin + 1}:${startVi + 1} (${currentVer})` 
        : `${bk.name} ${cin + 1}:${startVi + 1}-${endVi + 1} (${currentVer})`;

    let textArray = [];
    for (let i = startVi; i <= endVi; i++) {
        if (bk.chapters[cin][i]) {
            let prefix = (startVi !== endVi) ? `<span style="color:#fbbf24;font-weight:700;margin-right:6px;">${i + 1}</span>` : '';
            textArray.push(`<div style="margin-bottom:6px;">${prefix}${bibleSafeEscape(bk.chapters[cin][i])}</div>`);
        }
    }
    let fullText = textArray.join('');

    addToHistory({
        type: 'bible',
        id: ref,
        title: ref,
        bookIndex: bin,
        chapterIndex: cin,
        verseIndex: startVi,
        startVerse: startVi,
        endVerse: endVi,
        version: currentVer
    });

    document.getElementById('active-hymn-title').innerText = ref;
    AppState.activeBibleVerseHtml = gerarHtmlVersiculo(fullText, ref);
    updateLocalPreview();
    sendStateToProjector();
    updateButtonsUI();
    if (typeof atualizarDestaqueSetlist === 'function') {
        atualizarDestaqueSetlist(`${bk.name} ${cin + 1}:${startVi + 1}`);
    }
}

function gerarHtmlVersiculo(t, r) {
    return `<div class="preview-bible w-full h-full flex flex-col items-center justify-center p-3 md:p-6 overflow-hidden" style="box-sizing:border-box;">` +
           `<div class="verse-text-projector" style="text-align:left;width:100%;max-width:92%;line-height:1.42;word-break:break-word;">${t}</div>` +
           `<div class="verse-ref-projector font-bold text-amber-400" style="text-align:center;width:100%;margin-top:8px;letter-spacing:0.04em;">${r}</div>` +
           `</div>`;
}

function handleFastBibleSearch() {
    let b = getSelectedBible();
    if (!b) return;
    let inputEl = document.getElementById('bible-fast-search');
    if (!inputEl) return;
    let raw = inputEl.value.trim();
    if (!raw) {
        document.getElementById('bible-book').value = '';
        loadChapters();
        return;
    }

    let s = raw.replace(/[:.,]/g, ' ').replace(/[-–—]/g, ' - ').replace(/\s+/g, ' ').trim();
    let parts = s.split(' ').filter(Boolean);
    if (!parts.length) return;

    let bookParts = [];
    let i = 0;
    if (['1', '2', '3'].includes(parts[0]) && parts.length > 1 && isNaN(parts[1])) {
        bookParts.push(parts[0], parts[1]);
        i = 2;
    } else if (isNaN(parts[0])) {
        bookParts.push(parts[0]);
        i = 1;
    } else {
        return;
    }

    while (i < parts.length && isNaN(parts[i]) && parts[i] !== '-') {
        bookParts.push(parts[i]);
        i++;
    }

    let chap = null, vStart = null, vEnd = null;
    let sawHyphen = false;
    while (i < parts.length) {
        if (parts[i] === '-') {
            sawHyphen = true;
        } else if (!isNaN(parts[i])) {
            let n = parseInt(parts[i], 10);
            if (chap === null) chap = n;
            else if (vStart === null) vStart = n;
            else if (vEnd === null || sawHyphen) vEnd = n;
        }
        i++;
    }
    if (vStart !== null && vEnd === null) vEnd = vStart;

    let bookQuery = bookParts.join(' ').trim();
    if (!bookQuery) return;

    let bqn = bibleSafeNormalize(bookQuery).replace(/\s/g, "");
    let bql = bookQuery.toLowerCase().replace(/\s/g, "");

    let idx = BIBLE_ABBREV_MAP[bql];
    if (idx === undefined) idx = BIBLE_ABBREV_MAP[bqn];
    if (idx === undefined && bqn.length > 0) idx = b.findIndex(bk => bibleSafeNormalize(bk.name).replace(/\s/g, "") === bqn);
    if (idx === undefined && bqn.length >= 2) idx = b.findIndex(bk => bibleSafeNormalize(bk.name).replace(/\s/g, "").startsWith(bqn));
    if (idx === undefined && bqn.length >= 3) idx = b.findIndex(bk => bibleSafeNormalize(bk.name).replace(/\s/g, "").includes(bqn));

    if (idx !== -1 && idx !== undefined) {
        let bSel = document.getElementById('bible-book');
        if (String(bSel.value) !== String(idx)) {
            bSel.value = idx;
            loadChapters();
        }

        if (chap !== null && chap > 0) {
            let cI = chap - 1;
            let bkObj = b[idx];
            if (bkObj && bkObj.chapters && cI < bkObj.chapters.length) {
                let cSel = document.getElementById('bible-chapter');
                let vList = document.getElementById('verses-list');
                if (String(cSel.value) !== String(cI) || !vList || vList.children.length === 0 || vList.innerText.includes('Selecione um capítulo')) {
                    cSel.value = cI;
                    loadVerses();
                }

                if (vStart !== null && vStart > 0) {
                    let sIdx = vStart - 1;
                    let eIdx = (vEnd !== null && vEnd >= vStart) ? (vEnd - 1) : sIdx;
                    if (bkObj.chapters[cI] && sIdx < bkObj.chapters[cI].length) {
                        eIdx = Math.min(eIdx, bkObj.chapters[cI].length - 1);
                        selectBibleVerse(idx, cI, sIdx, eIdx);
                    }
                }
            }
        }
    }
}

const handleFastBibleSearchDebounced = bibleDebounce(handleFastBibleSearch, 40);

function handleBibleEnter(e) {
    if (e.key === 'Enter') {
        e.preventDefault();
        document.getElementById('bible-fast-search').blur();
        let b = document.getElementById('bible-book').value,
            c = document.getElementById('bible-chapter').value;
        if (b !== '' && c !== '' && AppState.currentBibleState) {
            let sV = (AppState.currentBibleState.startVerse !== undefined) ? AppState.currentBibleState.startVerse : AppState.currentBibleState.verse;
            let eV = (AppState.currentBibleState.endVerse !== undefined) ? AppState.currentBibleState.endVerse : sV;
            AppState.isBlank = false;
            projectBibleVerseRange(parseInt(b), parseInt(c), sV, eV);
            addBibleRangeToSetlist(parseInt(b), parseInt(c), sV, eV);
        } else {
            showToast("Termine a referência");
        }
    }
}

function handleVersionChange() {
    let v = document.getElementById('bible-version').value;
    localStorage.setItem('bible_version', v);
    let bi = AppState.currentBibleState ? AppState.currentBibleState.book : document.getElementById('bible-book').value,
        ci = AppState.currentBibleState ? AppState.currentBibleState.chapter : document.getElementById('bible-chapter').value,
        startVi = (AppState.currentBibleState && AppState.currentBibleState.startVerse !== undefined) ? AppState.currentBibleState.startVerse : null,
        endVi = (AppState.currentBibleState && AppState.currentBibleState.endVerse !== undefined) ? AppState.currentBibleState.endVerse : startVi;

    if (bi !== "") {
        document.getElementById('bible-book').value = bi;
        loadChapters();
        if (ci !== "" && ci !== null) {
            document.getElementById('bible-chapter').value = ci;
            loadVerses();
            if (startVi !== null && startVi >= 0) {
                document.getElementById('bible-verse-select').value = startVi + 1;
                selectBibleVerse(parseInt(bi), parseInt(ci), startVi, endVi);
                if (AppState.currentBibleState) projectBibleVerseRange(parseInt(bi), parseInt(ci), startVi, endVi, v);
            }
        }
    } else {
        renderBibleBookList();
    }
}

function scrollToVerse() {
    let v = document.getElementById('bible-verse-select').value;
    if (v) {
        let el = document.getElementById(`verse-${v}`);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
}

function loadSavedBibleVersion() {
    let s = localStorage.getItem('bible_version');
    if (s && ['ARC', 'ARA', 'NVI'].includes(s)) document.getElementById('bible-version').value = s;
}

function navBible(d) {
    if (!AppState.currentBibleState) return;
    let b = getSelectedBible();
    if (!b) return;
    let bk = b[AppState.currentBibleState.book],
        c = bk.chapters[AppState.currentBibleState.chapter];
    
    let curStart = (AppState.currentBibleState.startVerse !== undefined) ? AppState.currentBibleState.startVerse : AppState.currentBibleState.verse;
    let curEnd = (AppState.currentBibleState.endVerse !== undefined) ? AppState.currentBibleState.endVerse : curStart;
    let nv = (d > 0) ? (curEnd + d) : (curStart + d);

    if (nv < 0) {
        let pc = AppState.currentBibleState.chapter - 1;
        if (pc >= 0 && bk.chapters[pc].length) {
            let lastV = bk.chapters[pc].length - 1;
            document.getElementById('bible-chapter').value = pc;
            loadVerses();
            if (!AppState.isBlank) projectBibleVerseRange(AppState.currentBibleState.book, pc, lastV, lastV);
            else selectBibleVerse(AppState.currentBibleState.book, pc, lastV, lastV);
            showToast(`Capítulo ${pc + 1}`);
        } else {
            showToast("Início do livro");
        }
    } else if (nv >= c.length) {
        let nc = AppState.currentBibleState.chapter + 1;
        if (nc < bk.chapters.length && bk.chapters[nc].length) {
            document.getElementById('bible-chapter').value = nc;
            loadVerses();
            if (!AppState.isBlank) projectBibleVerseRange(AppState.currentBibleState.book, nc, 0, 0);
            else selectBibleVerse(AppState.currentBibleState.book, nc, 0, 0);
            showToast(`Capítulo ${nc + 1}`);
        } else {
            showToast("Fim do livro");
        }
    } else {
        if (!AppState.isBlank) projectBibleVerseRange(AppState.currentBibleState.book, AppState.currentBibleState.chapter, nv, nv);
        else selectBibleVerse(AppState.currentBibleState.book, AppState.currentBibleState.chapter, nv, nv);
    }
}
