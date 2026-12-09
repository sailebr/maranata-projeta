// js/bible.js
const BIBLE_ABBREV_MAP = {'gn':0,'ge':0,'gên':0,'gen':0,'êx':1,'ex':1,'exo':1,'lv':2,'lev':2,'leví':2,'nm':3,'núm':3,'num':3,'dt':4,'deu':4,'deut':4,'js':5,'jos':5,'jz':6,'juí':6,'jui':6,'rt':7,'rut':7,'1sm':8,'1 sa':8,'1sam':8,'2sm':9,'2 sa':9,'2sam':9,'1rs':10,'1 re':10,'1rei':10,'2rs':11,'2 re':11,'2rei':11,'1cr':12,'1 cr':12,'2cr':13,'2 cr':13,'ed':14,'esd':14,'ne':15,'nee':15,'neem':15,'et':16,'est':16,'jó':17,'job':17,'sl':18,'sal':18,'salm':18,'pv':19,'pro':19,'prov':19,'ec':20,'ecl':20,'ct':21,'can':21,'cant':21,'is':22,'isa':22,'jr':23,'jer':23,'lm':24,'lam':24,'ez':25,'eze':25,'dn':26,'dan':26,'os':27,'ose':27,'jl':28,'joe':28,'am':29,'amós':29,'ob':30,'obd':30,'jn':31,'jon':31,'mq':32,'miq':32,'na':33,'naum':33,'hc':34,'hab':34,'zf':35,'sof':35,'ag':36,'age':36,'zc':37,'zac':37,'ml':38,'mal':38,'mt':39,'mat':39,'mc':40,'mar':40,'marc':40,'lc':41,'luc':41,'jo':42,'joão':42,'joao':42,'at':43,'atos':43,'rm':44,'rom':44,'1co':45,'1 co':45,'1cor':45,'2co':46,'2 co':46,'2cor':46,'gl':47,'gál':47,'gal':47,'ef':48,'efé':48,'efe':48,'fp':49,'fil':49,'cl':50,'col':50,'1ts':51,'1 te':51,'1tes':51,'2ts':52,'2 te':52,'2tes':52,'1tm':53,'1 ti':53,'1tim':53,'2tm':54,'2 ti':54,'2tim':54,'tt':55,'tit':55,'fm':56,'file':56,'hb':57,'heb':57,'tg':58,'tia':58,'1pe':59,'1 pe':59,'1ped':59,'2pe':60,'2 pe':60,'2ped':60,'1jo':61,'1 jo':61,'1joã':61,'2jo':62,'2 jo':62,'3jo':63,'3 jo':63,'jd':64,'jud':64,'ap':65,'apo':65,'apoc':65};

// =============================================================================
// NOVO: carregamento inteligente das versões da Bíblia (~4 MB cada).
// Apenas a ARC vem com a página (<script> no index.html); ARA e NVI entram
// sob demanda na primeira troca e em segundo plano logo após a abertura
// (preCarregarBiblias, chamada pelo app.js). Uma vez carregadas, ficam em
// memória — trocar de versão no meio do culto continua instantâneo.
// A janela do projetor (?projetor=1) não usa Bíblia e nem pré-carrega.
// =============================================================================
const BIBLE_SOURCES = { ARC: 'BIBLIA/ARC.js', ARA: 'BIBLIA/ARA.js', NVI: 'BIBLIA/NVI.js' };
const BIBLE_PENDING = {};

/* CORREÇÃO (teste em navegador): os arquivos de Bíblia declaram `const bibliaX
   = [...]` — const global NÃO vira propriedade de window, então checar
   window.bibliaX dava sempre "não carregada" e reinjetava o script de 4 MB a
   cada troca. A checagem usa typeof direto, igual ao getSelectedBible. */
function bibliaJaCarregada(v) {
    if (v === 'ARC') return typeof bibliaARC !== 'undefined';
    if (v === 'ARA') return typeof bibliaARA !== 'undefined';
    if (v === 'NVI') return typeof bibliaNVI !== 'undefined';
    return false;
}

function garantirBiblia(v, cb, silencioso) {
    if (!BIBLE_SOURCES[v] || bibliaJaCarregada(v)) { if (cb) cb(); return; }
    if (BIBLE_PENDING[v]) { if (cb) BIBLE_PENDING[v].push(cb); return; }
    BIBLE_PENDING[v] = [];
    if (cb) BIBLE_PENDING[v].push(cb);
    if (!silencioso) showToast(`Carregando Bíblia ${v}...`);
    let s = document.createElement('script');
    s.src = BIBLE_SOURCES[v];
    s.onload = () => { let cbs = BIBLE_PENDING[v] || []; delete BIBLE_PENDING[v]; cbs.forEach(f => { try { f(); } catch (e) {} }); };
    s.onerror = () => { delete BIBLE_PENDING[v]; showToast(`Falha ao carregar a Bíblia ${v} — verifique a internet e tente de novo`); };
    document.head.appendChild(s);
}

// NOVO: pré-carrega as versões que não são a ativa, espaçadas, em segundo plano.
// Executa só no painel do operador (app.js chama depois de initBible).
function preCarregarBiblias() {
    if (window.name === 'MaranataProjetor' || location.search.includes('projetor=1') || location.hash.includes('projetor')) return;
    let ativa = (document.getElementById('bible-version') || {}).value || 'ARC';
    ['ARC', 'ARA', 'NVI'].forEach((v, i) => {
        if (v === ativa) return;
        setTimeout(() => garantirBiblia(v, null, true), 4000 + i * 6000);
    });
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
    b.forEach((bk, i) => { let o = document.createElement('option'); o.value = i; o.innerText = bk.name; s.appendChild(o); });
    let bfs = document.getElementById('bible-fast-search');
    if (bfs) bfs.setAttribute('autocomplete', 'off');
    renderBibleBookList();
}

function renderBibleBookList() {
    let b = getSelectedBible();
    if (!b) return;
    let v = document.getElementById('verses-list'); v.innerHTML = '';
    let g = document.createElement('div'); g.className = "grid grid-cols-3 gap-1 p-1";
    b.forEach((bk, i) => {
        let btn = document.createElement('button');
        let isNT = i >= 39;
        btn.className = `${isNT ? "bg-indigo-900/40 hover:bg-indigo-700 text-indigo-200 border-indigo-700/50" : "bg-slate-800 hover:bg-indigo-700 text-slate-300 border-slate-700"} text-[8px] font-bold p-1 rounded border transition uppercase truncate`;
        btn.innerText = bk.name;
        btn.onclick = () => { document.getElementById('bible-book').value = i; loadChapters(); let fs = document.getElementById('bible-fast-search'); fs.value = bk.name + ' '; fs.focus(); fs.setSelectionRange(fs.value.length, fs.value.length); };
        g.appendChild(btn);
    });
    v.appendChild(g);
}

function handleBookSelectChange() {
    loadChapters(); let b = getSelectedBible(); if (!b) return;
    let bi = document.getElementById('bible-book').value;
    if (bi !== '') { let fs = document.getElementById('bible-fast-search'); fs.value = b[bi].name + ' '; fs.focus(); fs.setSelectionRange(fs.value.length, fs.value.length); }
}

function loadChapters() {
    let b = getSelectedBible(); if (!b) return;
    let bi = document.getElementById('bible-book').value, cs = document.getElementById('bible-chapter');
    cs.innerHTML = '<option value="">Capítulo</option>';
    document.getElementById('bible-verse-select').innerHTML = '<option value="">Ir Para</option>';
    document.getElementById('label-chapter').innerText = 'Capítulo'; document.getElementById('label-verse').innerText = 'Versículo';
    if (bi === '') { renderBibleBookList(); return; }
    let bk = b[bi]; if (!bk || !bk.chapters) return;
    for (let i = 0; i < bk.chapters.length; i++) { let o = document.createElement('option'); o.value = i; o.innerText = `Capítulo ${i + 1}`; cs.appendChild(o); }
    document.getElementById('label-chapter').innerText = `Capítulo (1-${bk.chapters.length})`;
    // MODIFICADO: em vez da mensagem "Selecione um capítulo", mostra a grade de
    // capítulos clicáveis — o próximo passo (capítulo) já fica pronto na tela
    // assim que o livro é identificado pela busca ou por clique.
    renderChapterGrid(parseInt(bi));
}

// =============================================================================
// NOVO: grade de capítulos clicáveis. Quando o livro é identificado (busca,
// select ou clique na grade de livros), os capítulos aparecem prontos. Clicar
// num capítulo carrega os versículos e deixa o campo de busca preenchido com
// "Nome Capítulo " para o operador continuar digitando o versículo.
// Fluxo contínuo: Livro → Capítulo → Versículo, sem reiniciar o processo.
// =============================================================================
function renderChapterGrid(bi) {
    let b = getSelectedBible(); if (!b || !b[bi] || !b[bi].chapters) return;
    let v = document.getElementById('verses-list'); if (!v) return;
    v.innerHTML = '';
    let atual = document.getElementById('bible-chapter').value;
    let g = document.createElement('div'); g.className = "grid grid-cols-6 gap-1 p-1";
    b[bi].chapters.forEach((_, i) => {
        let btn = document.createElement('button');
        let isAtual = (String(atual) === String(i));
        btn.className = `${isAtual ? "bg-indigo-900/60 hover:bg-indigo-600 text-indigo-100 border-indigo-500" : "bg-slate-800 hover:bg-indigo-700 text-slate-300 hover:text-white border-slate-700"} text-[9px] font-bold p-1.5 rounded border transition`;
        btn.innerText = i + 1;
        btn.onclick = () => {
            document.getElementById('bible-chapter').value = i;
            loadVerses();
            let fs = document.getElementById('bible-fast-search');
            fs.value = b[bi].name + ' ' + (i + 1) + ' ';
            fs.focus();
            fs.setSelectionRange(fs.value.length, fs.value.length);
        };
        g.appendChild(btn);
    });
    v.appendChild(g);
}

function loadVerses() {
    let b = getSelectedBible(); if (!b) return;
    let bi = document.getElementById('bible-book').value, ci = document.getElementById('bible-chapter').value;
    if (bi === '' || ci === '') return;
    let bk = b[bi]; if (!bk || !bk.chapters || !bk.chapters[ci]) return;
    let v = bk.chapters[ci], vd = document.getElementById('verses-list'), vs = document.getElementById('bible-verse-select');
    vd.innerHTML = ''; vs.innerHTML = '<option value="">Ir Para</option>';

    v.forEach((t, i) => {
        let o = document.createElement('option'); o.value = i + 1; o.innerText = `Versículo ${i + 1}`; vs.appendChild(o);
        let d = document.createElement('div'); d.id = `verse-${i + 1}`;
        d.className = "verse-item hover:bg-indigo-900/20 cursor-pointer border border-transparent hover:border-indigo-500/30 transition-colors";
        d.innerHTML = `<div class="verse-header"><span class="verse-number">${i + 1}</span><button class="verse-add-btn hover:text-emerald-300" onclick="addBibleVerseToSetlist(${bi},${ci},${i});event.stopPropagation();" title="Adicionar à fila" tabindex="-1"><i class="fa-solid fa-plus text-sm"></i></button></div><div class="verse-text">${escapeHtml(t)}</div>`;
        d.onclick = (e) => {
            if (e.target.closest('button')) return;
            selectBibleVerse(parseInt(bi), parseInt(ci), i, false);
            AppState.currentBibleState = { book: parseInt(bi), chapter: parseInt(ci), verse: i, verses: [i] };
        };
        d.ondblclick = (e) => {
            if (e.target.closest('button')) return;
            if (AppState.isFrozen) { addBibleVerseToSetlist(parseInt(bi), parseInt(ci), i); showToast("Adicionado à fila (Tela congelada)"); return; }
            AppState.isBlank = false;
            projectBibleVerse(parseInt(bi), parseInt(ci), i);
            addBibleVerseToSetlist(parseInt(bi), parseInt(ci), i);
        };
        vd.appendChild(d);
    });
    document.getElementById('label-verse').innerText = `Versículo (1-${v.length})`;
}

function selectBibleVerse(bi, ci, versesArray, rolar = true) {
    let verses = Array.isArray(versesArray) ? versesArray : [versesArray];
    // MODIFICADO: removido o primeiro bloco de limpeza duplicado (rodava duas
    // vezes seguidas — o segundo faz a mesma limpeza de forma incondicional).
    document.querySelectorAll('#verses-list > div').forEach(el => { el.classList.remove('bg-indigo-900/60', 'border-indigo-500'); el.classList.add('border-transparent'); });
    verses.forEach(vi => { let el = document.getElementById(`verse-${vi + 1}`); if (el) { el.classList.remove('border-transparent'); el.classList.add('bg-indigo-900/60', 'border-indigo-500'); } });
    // CORREÇÃO (erro no 2º clique): o scrollIntoView 'smooth' rodava em TODO
    // clique e movia a lista sob o cursor — no duplo clique, o 2º clique caía no
    // versículo errado (ou fora da linha), o evento dblclick não disparava e
    // nada era projetado. Agora: clique direto NUNCA rola (rolar=false) e, nos
    // demais fluxos (busca rápida, fila, setas), só rola se o versículo ainda
    // não estiver visível na lista.
    if (verses.length > 0) {
        let firstEl = document.getElementById(`verse-${verses[0] + 1}`);
        if (firstEl && rolar !== false) {
            let lr = document.getElementById('verses-list').getBoundingClientRect();
            let er = firstEl.getBoundingClientRect();
            let margem = 24;
            if (er.top < lr.top + margem || er.bottom > lr.bottom - margem) firstEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }
}

function syncBiblePanel(bi, ci, versesArray, v) {
    if (v) document.getElementById('bible-version').value = v;
    if (String(document.getElementById('bible-book').value) !== String(bi) || String(document.getElementById('bible-chapter').value) !== String(ci)) {
        document.getElementById('bible-book').value = bi;
        loadChapters();
        document.getElementById('bible-chapter').value = ci;
        loadVerses();
    }
    if (versesArray && versesArray.length > 0) {
        document.getElementById('bible-verse-select').value = versesArray[0] + 1;
        selectBibleVerse(bi, ci, versesArray);
    }
}

function addBibleVerseToSetlist(bi, ci, vi_param) {
    let bin = parseInt(bi), cin = parseInt(ci), versesArray = Array.isArray(vi_param) ? vi_param : [parseInt(vi_param)];
    versesArray.sort((a, b) => a - b);
    let v_version = document.getElementById('bible-version').value; let b = getSelectedBible(); if (!b) { garantirBiblia(v_version, () => addBibleVerseToSetlist(bi, ci, vi_param)); return; } let bk = b[bin];
    let isContiguous = versesArray.every((val, i, arr) => i === 0 || val === arr[i - 1] + 1);
    let refStr = (isContiguous && versesArray.length > 1) ? `${versesArray[0] + 1}-${versesArray[versesArray.length - 1] + 1}` : versesArray.map(n => n + 1).join(', ');
    let r = `${bk.name} ${cin + 1}:${refStr}`, combinedText = versesArray.map(idx => bk.chapters[cin][idx]).join(' ');

    if (!AppState.setlist.some(i => i.type === 'bible' && i.reference === r && i.version === v_version)) {
        AppState.setlist.push({ type: 'bible', id: r, title: r, bookIndex: bin, chapterIndex: cin, verseIndex: versesArray[0], verses: versesArray, version: v_version, text: combinedText, reference: r });
        saveSetlist(); window._queueScrollTarget = AppState.setlist.length - 1; renderSetlist(); showToast(`"${r}" na fila`);
    } else showToast("Já está na fila");
}

function projectBibleVerse(bi, ci, vi_param, v) {
    if (AppState.isFrozen) { showToast("Ação Bloqueada."); return; } document.activeElement?.blur();
    let bin = parseInt(bi), cin = parseInt(ci), versesArray = Array.isArray(vi_param) ? vi_param : [parseInt(vi_param)];
    if (versesArray.length === 0) return; versesArray.sort((a, b) => a - b);

    syncBiblePanel(bin, cin, versesArray, v);

    AppState.isBlank = false; AppState.currentProjectedType = 'biblia'; AppState.currentBibleState = { book: bin, chapter: cin, verse: versesArray[0], verses: versesArray };

    let b = getSelectedBible(); if (!b) { garantirBiblia(document.getElementById('bible-version').value, () => projectBibleVerse(bin, cin, versesArray, v)); return; } let bk = b[bin]; if (!bk || !bk.chapters || !bk.chapters[cin]) return;
    let t = versesArray.map(idx => { let numPrefix = versesArray.length > 1 ? `<sup style="font-size:0.55em; color:#fbbf24; opacity:0.9; margin-right:4px;">${idx + 1}</sup>` : ''; return numPrefix + escapeHtml(bk.chapters[cin][idx]); }).join(' ');
    let isContiguous = versesArray.every((val, i, arr) => i === 0 || val === arr[i - 1] + 1);
    let refStr = (isContiguous && versesArray.length > 1) ? `${versesArray[0] + 1}-${versesArray[versesArray.length - 1] + 1}` : versesArray.map(n => n + 1).join(', ');

    let baseRef = `${bk.name} ${cin + 1}:${refStr}`;
    let r = `${baseRef} (${document.getElementById('bible-version').value})`;

    AppState.activeBibleReferences = [baseRef];

    addToHistory({ type: 'bible', id: r, title: r, bookIndex: bin, chapterIndex: cin, verseIndex: versesArray[0], verses: versesArray, version: document.getElementById('bible-version').value });
    document.getElementById('active-hymn-title').innerText = r;
    AppState.activeBibleVerseHtml = gerarHtmlVersiculo(t, r);
    updateLocalPreview(); sendStateToProjector(); updateButtonsUI();
    if (typeof atualizarDestaqueSetlist === 'function') atualizarDestaqueSetlist(AppState.activeBibleReferences);
}

function projectMixedBibleItems(itemsArray) {
    if (AppState.isFrozen) { showToast("Ação Bloqueada: a tela está congelada."); return; }
    document.activeElement?.blur();

    AppState.isBlank = false;
    AppState.currentProjectedType = 'biblia';

    let firstItem = itemsArray[0];
    AppState.currentBibleState = { book: firstItem.bookIndex, chapter: firstItem.chapterIndex, verse: firstItem.verseIndex, verses: firstItem.verses || [firstItem.verseIndex] };

    syncBiblePanel(firstItem.bookIndex, firstItem.chapterIndex, firstItem.verses || [firstItem.verseIndex], firstItem.version);

    let b = getSelectedBible();
    if (!b) { garantirBiblia(document.getElementById('bible-version').value, () => projectMixedBibleItems(itemsArray)); return; }

    let texts = [];
    let refs = [];
    let rawRefs = [];

    itemsArray.forEach(it => {
        let bk = b[it.bookIndex];
        if (!bk || !bk.chapters || !bk.chapters[it.chapterIndex]) return;
        let ch = bk.chapters[it.chapterIndex];

        let vArray = it.verses || [it.verseIndex];
        let t = vArray.map(idx => {
            let numPrefix = `<sup style="font-size:0.55em; color:#fbbf24; opacity:0.9; margin-right:4px;">${idx + 1}</sup>`;
            return numPrefix + escapeHtml(ch[idx]);
        }).join(' ');

        texts.push(t);
        let isContiguous = vArray.every((val, i, arr) => i === 0 || val === arr[i - 1] + 1);
        let refStr = (isContiguous && vArray.length > 1) ? `${vArray[0] + 1}-${vArray[vArray.length - 1] + 1}` : vArray.map(n => n + 1).join(', ');
        let fullRef = `${bk.name} ${it.chapterIndex + 1}:${refStr}`;
        refs.push(fullRef);
        rawRefs.push(it.reference || fullRef);
    });

    let finalHtmlText = texts.join('<div style="height: 0.6em;"></div>');
    let finalReference = refs.join('; ') + ` (${document.getElementById('bible-version').value})`;

    AppState.activeBibleReferences = rawRefs;

    addToHistory({ type: 'bible', id: finalReference, title: finalReference, bookIndex: firstItem.bookIndex, chapterIndex: firstItem.chapterIndex, verseIndex: firstItem.verseIndex, verses: firstItem.verses, version: firstItem.version });
    document.getElementById('active-hymn-title').innerText = finalReference;

    AppState.activeBibleVerseHtml = gerarHtmlVersiculo(finalHtmlText, finalReference);
    updateLocalPreview();
    sendStateToProjector();
    updateButtonsUI();

    if (typeof atualizarDestaqueSetlist === 'function') {
        atualizarDestaqueSetlist(rawRefs);
    }
}

function gerarHtmlVersiculo(t, r) { return `<div class="preview-bible w-full h-full flex flex-col items-center justify-center" style="padding: 5%;"><div class="verse-text-projector" style="text-align:center;font-size:clamp(28px,7vh,96px);">${t}</div><div class="verse-ref-projector" style="text-align:center;margin-top:2vh;font-size:clamp(14px,3.2vh,44px);">${r}</div></div>`; }

// =============================================================================
// NOVO: resolução do livro em cascata REAL. Cada nível só roda se os anteriores
// NÃO encontraram nada — antes, quando a busca pelo nome exato falhava, ela
// gravava -1 e CANCELAVA os níveis de prefixo/contém (o teste usava
// "idx === undefined", e -1 não é undefined), o que fazia a busca parar sem
// resolver o livro e, consequentemente, nunca chegar ao capítulo/versículo.
// Ordem: abreviação (com acento) → abreviação (sem acento) → nome exato →
// começo do nome (2+ letras) → nome contém (3+ letras).
// =============================================================================
function resolverLivro(b, bqn, bql) {
    let idx = BIBLE_ABBREV_MAP[bql];
    if (idx === undefined) idx = BIBLE_ABBREV_MAP[bqn];
    if (idx === undefined || idx === -1) { let t = b.findIndex(bk => normalizeForSearch(bk.name).replace(/\s/g, "") === bqn); if (t !== -1) idx = t; }
    if (idx === undefined || idx === -1) { if (bqn.length >= 2) { let t = b.findIndex(bk => normalizeForSearch(bk.name).replace(/\s/g, "").startsWith(bqn)); if (t !== -1) idx = t; } }
    if (idx === undefined || idx === -1) { if (bqn.length >= 3) { let t = b.findIndex(bk => normalizeForSearch(bk.name).replace(/\s/g, "").includes(bqn)); if (t !== -1) idx = t; } }
    return (idx === undefined || idx === -1) ? null : idx;
}

// =============================================================================
// MODIFICADO: busca mais precisa e progressiva. Ao encontrar o livro, os
// capítulos já ficam prontos (grade clicável) e a busca continua aceitando o
// capítulo e depois o versículo conforme são digitados — sem "parar no livro"
// e sem precisar reiniciar o processo. O destaque do versículo agora é
// imediato (loadVerses é síncrono, o setTimeout não era necessário). Quando o
// capítulo ou versículo não existe, o aviso mostra os limites válidos.
// =============================================================================
function handleFastBibleSearch() {
    let b = getSelectedBible(); if (!b) return; let val = document.getElementById('bible-fast-search').value.trim().replace(/[\s:.-]+$/, ''); if (!val) return;
    let bookQuery = val, chap = null, verse = null, m = val.match(/^(.*?)(\d+)(?:[\s:.-]+(\d+))?$/);
    if (m) { let pb = m[1].trim(); if (pb) { bookQuery = pb; chap = parseInt(m[2]); if (m[3]) verse = parseInt(m[3]); } }
    if (!bookQuery) return;
    let bqn = normalizeForSearch(bookQuery).replace(/\s/g, ""), bql = bookQuery.toLowerCase().replace(/\s/g, "");
    let idx = resolverLivro(b, bqn, bql);
    if (idx === null) return; // livro ainda não reconhecido: não mexe em nada (não desmonta o que já está na tela)
    if (String(document.getElementById('bible-book').value) !== String(idx)) { document.getElementById('bible-book').value = idx; loadChapters(); }
    if (chap !== null && chap > 0) {
        let cI = chap - 1;
        if (cI < b[idx].chapters.length) {
            if (String(document.getElementById('bible-chapter').value) !== String(cI)) { document.getElementById('bible-chapter').value = cI; loadVerses(); }
            if (verse && verse > 0) { let vI = verse - 1; if (vI < b[idx].chapters[cI].length) { document.getElementById('bible-verse-select').value = verse; selectBibleVerse(idx, cI, vI); } else showToast(`Versículo ${verse} não existe em ${b[idx].name} ${chap} (1-${b[idx].chapters[cI].length})`); }
        } else showToast(`Capítulo ${chap} não existe em ${b[idx].name} (1-${b[idx].chapters.length})`);
    }
}
const handleFastBibleSearchDebounced = debounce(handleFastBibleSearch, 200);

function handleBibleEnter(e) {
    if (e.key === 'Enter') {
        e.preventDefault(); document.getElementById('bible-fast-search').blur();
        let b = document.getElementById('bible-book').value, c = document.getElementById('bible-chapter').value, v = document.getElementById('bible-verse-select').value;
        if (b !== '' && c !== '' && v !== '') addBibleVerseToSetlist(b, c, parseInt(v) - 1); else showToast("Termine a referência");
    }
}

// MODIFICADO: a versão escolhida pode ainda não estar carregada (ARA/NVI vêm
// sob demanda). O garantirBiblia baixa o arquivo se precisar e SÓ então aplica
// a troca — antes, escolher uma versão não carregada deixava a aba Bíblia muda.
function handleVersionChange() {
    let v = document.getElementById('bible-version').value;
    localStorage.setItem('bible_version', v);
    garantirBiblia(v, () => aplicarMudancaVersao(v));
}

function aplicarMudancaVersao(v) {
    let bi = AppState.currentBibleState ? AppState.currentBibleState.book : document.getElementById('bible-book').value;
    let ci = AppState.currentBibleState ? AppState.currentBibleState.chapter : document.getElementById('bible-chapter').value;
    let vsv = document.getElementById('bible-verse-select').value;
    let verses = AppState.currentBibleState && AppState.currentBibleState.verses ? AppState.currentBibleState.verses : (vsv ? [parseInt(vsv) - 1] : null);
    if (bi !== "") {
        document.getElementById('bible-book').value = bi; loadChapters();
        if (ci !== "" && ci !== null) {
            document.getElementById('bible-chapter').value = ci; loadVerses();
            if (verses !== null && verses.length > 0) { document.getElementById('bible-verse-select').value = verses[0] + 1; selectBibleVerse(parseInt(bi), parseInt(ci), verses); if (AppState.currentBibleState) projectBibleVerse(parseInt(bi), parseInt(ci), verses, v); }
        }
    } else renderBibleBookList();
    // NOVO: se havia busca por texto aberta, refaz automaticamente na versão escolhida.
    let ts = document.getElementById('bible-text-search');
    if (ts && ts.value.trim()) handleBibleTextSearch();
}

function scrollToVerse() { let v = document.getElementById('bible-verse-select').value; if (v) { let el = document.getElementById(`verse-${v}`); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }
function loadSavedBibleVersion() { let s = localStorage.getItem('bible_version'); if (s && ['ARC', 'ARA', 'NVI'].includes(s)) document.getElementById('bible-version').value = s; }

function navBible(d) {
    if (!AppState.currentBibleState) return; let b = getSelectedBible(); if (!b) return;
    let bk = b[AppState.currentBibleState.book], c = bk.chapters[AppState.currentBibleState.chapter];
    let baseVerse = d > 0 ? (AppState.currentBibleState.verses ? AppState.currentBibleState.verses[AppState.currentBibleState.verses.length - 1] : AppState.currentBibleState.verse) : (AppState.currentBibleState.verses ? AppState.currentBibleState.verses[0] : AppState.currentBibleState.verse);
    let nv = baseVerse + d;
    if (nv < 0) {
        let pc = AppState.currentBibleState.chapter - 1;
        if (pc >= 0 && bk.chapters[pc].length) {
            AppState.currentBibleState.chapter = pc; AppState.currentBibleState.verse = bk.chapters[pc].length - 1; AppState.currentBibleState.verses = [bk.chapters[pc].length - 1];
            document.getElementById('bible-chapter').value = pc; loadVerses();
            if (!AppState.isBlank) projectBibleVerse(AppState.currentBibleState.book, pc, AppState.currentBibleState.verse);
            else { selectBibleVerse(AppState.currentBibleState.book, pc, [AppState.currentBibleState.verse]); let t = escapeHtml(bk.chapters[pc][AppState.currentBibleState.verse]); let r = `${bk.name} ${pc + 1}:${AppState.currentBibleState.verse + 1} (${document.getElementById('bible-version').value})`; AppState.activeBibleVerseHtml = gerarHtmlVersiculo(t, r); updateLocalPreview(); }
        } else showToast("Início do livro");
    } else if (nv >= c.length) {
        let nc = AppState.currentBibleState.chapter + 1;
        if (nc < bk.chapters.length && bk.chapters[nc].length) {
            AppState.currentBibleState.chapter = nc; AppState.currentBibleState.verse = 0; AppState.currentBibleState.verses = [0];
            document.getElementById('bible-chapter').value = nc; loadVerses();
            if (!AppState.isBlank) projectBibleVerse(AppState.currentBibleState.book, nc, 0);
            else { selectBibleVerse(AppState.currentBibleState.book, nc, [0]); let t = escapeHtml(bk.chapters[nc][0]); let r = `${bk.name} ${nc + 1}:1 (${document.getElementById('bible-version').value})`; AppState.activeBibleVerseHtml = gerarHtmlVersiculo(t, r); updateLocalPreview(); }
        } else showToast("Fim do livro");
    } else {
        AppState.currentBibleState.verse = nv; AppState.currentBibleState.verses = [nv];
        if (!AppState.isBlank) projectBibleVerse(AppState.currentBibleState.book, AppState.currentBibleState.chapter, nv);
        else { selectBibleVerse(AppState.currentBibleState.book, AppState.currentBibleState.chapter, [nv]); let t = escapeHtml(c[nv]); let r = `${bk.name} ${AppState.currentBibleState.chapter + 1}:${nv + 1} (${document.getElementById('bible-version').value})`; AppState.activeBibleVerseHtml = gerarHtmlVersiculo(t, r); updateLocalPreview(); }
    }
}

// =============================================================================
// NOVO: Busca por texto (palavra ou frase) em toda a Bíblia da versão ativa.
// - Ignora acentos e maiúsculas/minúsculas (mesma normalização da busca por
//   referência). Frases entre "aspas" são buscadas literalmente; sem aspas,
//   cada palavra digitada precisa estar presente no versículo.
// - Mínimo de 3 letras; exibe no máximo os 100 primeiros resultados, com o
//   total encontrado no cabeçalho.
// - Clique: seleciona o versículo (aguardando, sem projetar). Duplo clique:
//   projeta no telão. Botão +: adiciona à Fila. Enter refaz a busca; limpar
//   o campo volta à visualização normal (livros / capítulos / versículos).
// - O trecho encontrado é destacado re-normalizando o versículo com um mapa
//   de posições, marcando o texto original mesmo com acentos e pontuação.
// =============================================================================
const BIBLE_TEXT_INDEX = {};
const BIBLE_TEXT_LIMIT = 100;

function getBibleByVersion(v) {
    if (v === 'ARC' && typeof bibliaARC !== 'undefined') return bibliaARC;
    if (v === 'ARA' && typeof bibliaARA !== 'undefined') return bibliaARA;
    if (v === 'NVI' && typeof bibliaNVI !== 'undefined') return bibliaNVI;
    return null;
}

function getBibleTextIndex() {
    let v = document.getElementById('bible-version').value;
    let b = getBibleByVersion(v);
    if (!b) return null;
    if (BIBLE_TEXT_INDEX[v]) return BIBLE_TEXT_INDEX[v];
    let idx = [];
    b.forEach((bk, bi) => {
        (bk.chapters || []).forEach((ch, ci) => {
            ch.forEach((t, vi) => { idx.push({ bi: bi, ci: ci, vi: vi, n: normalizeForSearch(t) }); });
        });
    });
    BIBLE_TEXT_INDEX[v] = idx;
    return idx;
}

// Normalização com mapa de posições: devolve o texto normalizado (mesmas
// regras de normalizeForSearch: NFD, remove acentos, mantém apenas letras,
// números e espaços, minúsculas) e, para cada caractere mantido, a posição
// [início, fim] do caractere original correspondente — permite destacar o
// trecho achado no texto original mesmo com acentos e pontuação.
function bibleTextBuildNorm(s) {
    let n = '', map = [];
    let i = 0;
    while (i < s.length) {
        let cp = s.codePointAt(i);
        let ch = String.fromCodePoint(cp);
        let w = ch.length;
        let d = ch.normalize('NFD');
        for (const c of d) {
            let lc = c.toLowerCase();
            for (const cc of Array.from(lc)) {
                if (/[a-z0-9\s]/.test(cc)) { n += cc; map.push([i, i + w]); }
            }
        }
        i += w;
    }
    return { n: n, map: map };
}

function bibleTextFindRanges(norm, needles) {
    let ranges = [];
    needles.forEach(w => {
        if (!w) return;
        let pos = 0;
        while ((pos = norm.indexOf(w, pos)) !== -1) { ranges.push([pos, pos + w.length]); pos += w.length; }
    });
    ranges.sort((a, b) => a[0] - b[0]);
    let merged = [];
    ranges.forEach(r => {
        if (merged.length && r[0] <= merged[merged.length - 1][1]) { if (r[1] > merged[merged.length - 1][1]) merged[merged.length - 1][1] = r[1]; }
        else merged.push([r[0], r[1]]);
    });
    return merged;
}

function bibleTextHighlight(orig, needles) {
    let m = bibleTextBuildNorm(orig);
    let ranges = bibleTextFindRanges(m.n, needles);
    if (ranges.length === 0) return escapeHtml(orig);
    let out = '', last = 0;
    ranges.forEach(r => {
        let s0 = m.map[r[0]][0], e0 = m.map[r[1] - 1][1];
        if (s0 < last) return;
        if (s0 > last) out += escapeHtml(orig.slice(last, s0));
        out += '<span style="background:#fbbf24;color:#0f172a;font-weight:700;border-radius:2px;">' + escapeHtml(orig.slice(s0, e0)) + '</span>';
        last = e0;
    });
    if (last < orig.length) out += escapeHtml(orig.slice(last));
    return out;
}

function restoreBibleNormalView() {
    let bi = document.getElementById('bible-book').value;
    if (bi === '') { renderBibleBookList(); return; }
    if (document.getElementById('bible-chapter').value !== '') loadVerses();
    else loadChapters();
}

function handleBibleTextSearchEnter(e) { if (e.key === 'Enter') { e.preventDefault(); handleBibleTextSearch(); } }

function handleBibleTextSearch() {
    let b = getBibleByVersion(document.getElementById('bible-version').value);
    if (!b) { garantirBiblia(document.getElementById('bible-version').value, handleBibleTextSearch); return; }
    let val = document.getElementById('bible-text-search').value.trim();
    if (!val) { restoreBibleNormalView(); return; }
    let phrase = null, words = [];
    if (/^".+"$/.test(val)) phrase = normalizeForSearch(val.slice(1, -1).trim());
    else words = normalizeForSearch(val).split(/\s+/).filter(Boolean);
    let needles = (phrase !== null ? [phrase] : words).filter(Boolean);
    if (needles.join('').replace(/[^a-z0-9]/g, '').length < 3) { showToast("Digite ao menos 3 letras para buscar por texto"); return; }
    let index = getBibleTextIndex(); if (!index) return;
    let total = 0, results = [];
    for (let i = 0; i < index.length; i++) {
        let it = index[i], ok = true;
        for (let j = 0; j < needles.length; j++) { if (it.n.indexOf(needles[j]) === -1) { ok = false; break; } }
        if (!ok) continue;
        total++;
        if (results.length < BIBLE_TEXT_LIMIT) results.push(it);
    }
    let vd = document.getElementById('verses-list'); if (!vd) return;
    vd.innerHTML = '';
    let h = document.createElement('div');
    h.className = 'text-[9px] font-black uppercase tracking-wide text-emerald-300/90 px-1 py-1';
    h.innerText = (total === 0 ? `Nenhum versículo encontrado para "${val}"` : (total === 1 ? '1 versículo encontrado' : `${total} versículos encontrados`)) + (total > BIBLE_TEXT_LIMIT ? ` — mostrando os ${BIBLE_TEXT_LIMIT} primeiros` : '');
    vd.appendChild(h);
    if (total === 0) return;
    results.forEach(it => {
        let bk = b[it.bi]; if (!bk || !bk.chapters || !bk.chapters[it.ci]) return;
        let ref = `${bk.name} ${it.ci + 1}:${it.vi + 1}`;
        let d = document.createElement('div');
        d.className = 'verse-item hover:bg-indigo-900/20 cursor-pointer border border-transparent hover:border-indigo-500/30 transition-colors';
        d.innerHTML = `<div class="verse-header"><span class="verse-number">${ref}</span><button class="verse-add-btn hover:text-emerald-300" onclick="addBibleVerseToSetlist(${it.bi},${it.ci},${it.vi});event.stopPropagation();" title="Adicionar à fila" tabindex="-1"><i class="fa-solid fa-plus text-sm"></i></button></div><div class="verse-text">${bibleTextHighlight(bk.chapters[it.ci][it.vi], needles)}</div>`;
        d.onclick = (e) => {
            if (e.target.closest('button')) return;
            document.querySelectorAll('#verses-list > div').forEach(el => { el.classList.remove('bg-indigo-900/60', 'border-indigo-500'); el.classList.add('border-transparent'); });
            d.classList.remove('border-transparent'); d.classList.add('bg-indigo-900/60', 'border-indigo-500');
            AppState.currentBibleState = { book: it.bi, chapter: it.ci, verse: it.vi, verses: [it.vi] };
        };
        d.ondblclick = (e) => {
            if (e.target.closest('button')) return;
            if (AppState.isFrozen) { addBibleVerseToSetlist(it.bi, it.ci, it.vi); showToast("Adicionado à fila (Tela congelada)"); return; }
            AppState.isBlank = false;
            projectBibleVerse(it.bi, it.ci, it.vi);
            addBibleVerseToSetlist(it.bi, it.ci, it.vi);
        };
        vd.appendChild(d);
    });
}
const handleBibleTextSearchDebounced = debounce(handleBibleTextSearch, 300);
