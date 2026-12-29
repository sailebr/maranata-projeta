function getTempHymns() { try { return JSON.parse(localStorage.getItem('maranata_temp_hymns') || '[]'); } catch(e) { return []; } }
function saveTempHymns(h) { localStorage.setItem('maranata_temp_hymns', JSON.stringify(h)); }
function addTempHymn(h) { let t = getTempHymns(); t.push(h); saveTempHymns(t); loadHymnsFromLocalStorage(); switchLibrary(); }
function removeTempHymn(k) { let h = getTempHymns().filter(h => h.db_key !== k); saveTempHymns(h); loadHymnsFromLocalStorage(); switchLibrary(); if (AppState.currentHymn && AppState.currentHymn.db_key === k) clearProjectionScreen(); showToast("Removido"); }
function editTempHymn(k) { let h = getTempHymns().find(x => x.db_key === k); if(!h) return; document.getElementById('temp-hymn-title').value = h.title; let l = ''; for(let i=0; i<h.slidesText.length; i++){ let s = h.slidesText[i]; l += (i===0 ? s.replace(/^#.*#\n+/,'') : s).replace(/\n+$/,'') + '\n\n'; } document.getElementById('temp-hymn-lyrics').value = l.trim(); document.getElementById('temp-hymn-modal').setAttribute('data-editing', k); document.getElementById('temp-modal-title').innerText = 'Editar Louvor Temporário'; openTempHymnModal(); }
function openTempHymnModal() { document.getElementById('temp-hymn-modal').classList.remove('hidden'); document.getElementById('temp-hymn-modal').classList.add('flex'); if (!document.getElementById('temp-hymn-modal').hasAttribute('data-editing')) document.getElementById('temp-modal-title').innerText = 'Novo Louvor Temporário'; }
function closeTempHymnModal() { document.getElementById('temp-hymn-modal').classList.add('hidden'); document.getElementById('temp-hymn-modal').classList.remove('flex'); document.getElementById('temp-hymn-modal').removeAttribute('data-editing'); document.getElementById('temp-hymn-title').value = ''; document.getElementById('temp-hymn-lyrics').value = ''; }
/* v3.4.5: REGRA INSTRUMENTOS SOLTOS — o marcador NUNCA fica em slide solto (igual aos bancos):
   slide só com (INSTRUMENTOS) (ou que abre com ele) funde no FIM do slide ANTERIOR com 1 linha
   pulada ('\n\n' = espaçador do telão) e o slide é removido; marcador dentro do slide ganha
   linha em branco antes; sem anterior (slide 1), mantém; dedupe se o anterior já tem marcador. */
function aplicarRegraInstrumentos(s) { const M = l => /^\(\s*INSTRUMENT\w*\s*\)$/.test(String(l).trim()); const r = []; for (let i = 0; i < s.length; i++) { const ls = String(s[i] || '').split('\n'); if (M(ls[0])) { if (!r.length) { r.push(s[i]); } else { if (!M(String(r[r.length - 1]).trimEnd().split('\n').pop())) r[r.length - 1] = String(r[r.length - 1]).replace(/\n+$/, '') + '\n\n' + ls[0].trim(); const resto = ls.slice(1).join('\n').trim(); if (resto) r.push(resto); } } else { let mudou = false; for (let j = 1; j < ls.length; j++) if (M(ls[j]) && ls[j-1].trim() !== '') { ls.splice(j, 0, ''); mudou = true; } r.push(mudou ? ls.join('\n') : s[i]); } } s.length = 0; r.forEach(x => s.push(x)); return s; }
function saveTempHymn() { let t = document.getElementById('temp-hymn-title').value.trim(), l = document.getElementById('temp-hymn-lyrics').value.trim(); if (!t || !l) { alert("Preencha título e letra."); return; } let p = l.split(/\n\s*\n/), s = []; if (p.length) { s.push(`#${t}#\n\n${p[0].trim()}`); for(let i=1;i<p.length;i++) if(p[i].trim()) s.push(p[i].trim()); } else s.push(`#${t}#\n\n${l.trim()}`); aplicarRegraInstrumentos(s); let ek = document.getElementById('temp-hymn-modal').getAttribute('data-editing'); if (ek) { let th = getTempHymns(), idx = th.findIndex(h => h.db_key === ek); if (idx !== -1) { th[idx].title = t; th[idx].slidesText = s; th[idx].qtd_slides = s.length; saveTempHymns(th); loadHymnsFromLocalStorage(); switchLibrary(); if (AppState.currentHymn && AppState.currentHymn.db_key === ek) { AppState.currentHymn = AppState.activeHymns.find(h => h.db_key === ek); if (AppState.currentHymn && AppState.currentSlideIndex >= AppState.currentHymn.qtd_slides) AppState.currentSlideIndex = 0; renderSlidesGrid(AppState.currentHymn); updateLocalPreview(); sendStateToProjector(); } showToast(`"${t}" atualizado`); } } else { let ex = getTempHymns(), mid = ex.reduce((mx,h) => Math.max(mx, parseInt(h.id)||0), 0), nid = String(mid+1).padStart(3,'0'); addTempHymn({db_key: `temp_${nid}`, id: nid, title: t, library: 'adicionado', isTextual: true, slidesText: s, qtd_slides: s.length, temporary: true}); showToast("Adicionado"); } closeTempHymnModal(); }
function getImageURL(h, i) { let s = i+1, f = `slide_${String(s).padStart(2, '0')}.${h.format||'jpg'}`, fo = (h.folder||'').replace(/–/g,'-').trim(); return toAbsoluteURL(`${libraryPaths[h.library]||''}${fo}/${f}`.replace(/([^h])\/{2,}/g, '$1/').replace(/^\/+/, '')); }

// ============ v3.4.13: BUSCA NA LETRA (como a busca de frase da Bíblia) ============
// Acha a LINHA da letra onde o trecho foi encontrado e mostra nos resultados (snippet).
// Fontes: slidesText em memória (todos os bancos; C27/A27 são preenchidos pelos textos).
const normLineCache = new Map();
function normLine(ln) { let c = normLineCache.get(ln); if (c === undefined) { c = normalizeForSearch(ln); normLineCache.set(ln, c); } return c; }
/* v3.4.14: texto corrido (CIA 2027) — quando a linha achada é longa demais, mostra uma
   janela ao redor do trecho (mapeia cada char normalizado de volta ao índice original). */
function janelaTrecho(ln, term) {
    let mapIdx = [], limpo = '';
    for (let i = 0; i < ln.length; i++) { let ch = ln[i].normalize('NFD')[0].toLowerCase(); if (/[a-z0-9\s]/.test(ch)) { limpo += ch; mapIdx.push(i); } }
    let pos = limpo.indexOf(term);
    if (pos < 0) return ln;
    let ini = mapIdx[Math.max(0, pos - 35)], fim = mapIdx[Math.min(mapIdx.length - 1, pos + term.length + 65)];
    while (ini > 0 && /\S/.test(ln[ini - 1])) ini++;
    while (fim < ln.length && /\S/.test(ln[fim])) fim++;
    return (ini > 0 ? '… ' : '') + ln.slice(ini, fim).trim() + (fim < ln.length ? ' …' : '');
}
function acharLinhaLetra(slides, term) { if (!slides || !slides.length) return ''; for (let si = 0; si < slides.length; si++) { let lns = slides[si].split('\n'); for (let li = 0; li < lns.length; li++) if (normLine(lns[li]).includes(term)) { let ln = lns[li].trim(); return ln.length <= 110 ? ln : janelaTrecho(ln, term); } } return ''; }
/* Textos 2027 ainda não em memória (navegador novo): baixa em segundo plano e refaz a busca. */
let letraTextosPedidos = false;
function pedirTextos2027SeFalta(term) {
    if (letraTextosPedidos || term.length < 3 || /^[0-9]+$/.test(term)) return;
    let falta = AppState.activeHymns.some(h => (h.library === 'coletanea2027' || h.library === 'avulso2027') && !(h.slidesText && h.slidesText.length));
    if (!falta) return;
    letraTextosPedidos = true;
    Promise.all([carregarTextosC27(), carregarTextosA27()]).then(rs => { if (rs.some(x => x)) { letraTextosPedidos = false; filterHymnsDebounced(); } }).catch(() => { letraTextosPedidos = false; });
}

function formatHymnText(t) {
    if (!t) return '';
    let e = escapeHtml(t);
    // v3.4.2: Avulsos 2027 — linhas marcadas com (|) viram bloco BIS idêntico ao da Coletânea ([BIS]...[/BIS])
    let grp = [], grpCount = '';
    const out = [];
    const fechaGrupo = () => {
        if (!grp.length) return;
        const linhas = grp.map(l => `<div>${l}</div>`).join('');
        const rot = grpCount ? `BIS ${grpCount}` : 'BIS';
        out.push(`<div class="hymn-bis-wrap" style="margin:0.15em 0;"><div class="hymn-bis" style="display:inline-flex;align-items:center;gap:0.6em;"><div style="border-right:4px solid #fbbf24;padding-right:0.6em;">${linhas}</div>%%${rot}%%</div></div>`);
        grp = []; grpCount = '';
    };
    e.split('\n').forEach(ln => {
        const m = ln.match(/^(.*?)[ \t]*\([ \t]*\|[ \t]*\)([\s\S]*)$/);
        if (!m) { fechaGrupo(); out.push(ln); return; }
        let resto = m[2].replace(/[ \t]*\([ \t]*\|[ \t]*\)[ \t]*/g, '');
        resto = resto.replace(/[ \t]*\((\d+X[^)]*)\)/i, (_, c) => { if (!grpCount) grpCount = c.trim(); return ' '; });
        resto = resto.replace(/[ \t]*\(BIS\)[ \t]*/i, ' ');
        grp.push((m[1].replace(/[ \t]+$/, '') + (resto.trim() ? ' ' + resto.trim() : '')).trim());
    });
    fechaGrupo();
    e = out.join('\n');
    /* v3.4.35: rótulos de voz (SERVAS, VARÕES, HOMENS, MULHERES, TODOS...) ganham estilo
       próprio — azul-claro itálico menor — para nunca se confundirem com a letra no telão.
       Ancorado e seguro: rótulo dentro de parêntese próprio (SERVAS), rótulo logo depois
       de ')' no fim da linha (aceita (2X)/(BIS) depois) ou linha inteira só com o rótulo.
       Nunca estiliza no meio da frase — "TODOS OS DIAS", "HOMENS" etc. continuam letra. */
    const VOZ_RX = '(SERVAS|VARÕES|VAROES|HOMENS|MULHERES|TODOS|DIÁCONOS|DIACONOS|SOPRANOS|CONTRALTOS)';
    const VOZ_SOZINHO_RX = '(SERVAS|VARÕES|VAROES|SOPRANOS|CONTRALTOS|DIÁCONOS|DIACONOS)';
    const spanVoz = w => `<span style="font-style:italic;font-weight:700;font-size:0.82em;color:#7dd3fc;text-shadow:0 1px 3px #000000,0 2px 10px #000000;white-space:nowrap;">🎙 ${w}</span>`; /* sem parênteses no style — o pass de () rodaria em cima */
    e = e.split('\n').map(ln => {
        let L = ln;
        // rótulo solto logo após ')' — fim da linha, ou seguido de (2X)/(BIS), ou fim de bloco
        L = L.replace(new RegExp('\\)[ \\t]*' + VOZ_RX + '[ \\t]*(?=(?:\\([^)]{1,12}\\))?[ \\t]*(?:$|<|%))', 'gi'), (mm, w) => ') ' + spanVoz(w.toUpperCase()));
        // rótulo dentro de parêntese próprio: (SERVAS) → 🎙 SERVAS azul
        L = L.replace(new RegExp('\\(\\s*' + VOZ_RX + '\\s*\\)', 'gi'), (mm, w) => spanVoz(w.toUpperCase()));
        // linha inteira só com o rótulo (sem TODOS/HOMENS/MULHERES — palavras comuns de letra)
        L = L.replace(new RegExp('^\\s*\\(?\\s*' + VOZ_SOZINHO_RX + '\\s*\\)?\\s*$', 'i'), (mm, w) => spanVoz(w.toUpperCase()));
        return L;
    }).join('\n');
    e = e.replace(/\((.*?)\)/g, (m, i) => {
        let w = i.trim().toUpperCase();
        if (['CORO', 'INSTRUMENTOS', 'INTRO', 'FINAL'].includes(w)) return `<div class="hymn-tag">${w}</div>`;
        return `<span class="text-[#fbbf24] font-black whitespace-nowrap">(${w})</span>`;
    });
    e = e.replace(/\[BIS\]\n?([\s\S]*?)\n?\[\/BIS\]/g, (_, bloco) => {
        const linhas = bloco.trim().split('\n').map(l => `<div>${l}</div>`).join('');
        return `<div class="hymn-bis-wrap" style="margin:0.15em 0;"><div class="hymn-bis" style="display:inline-flex;align-items:center;gap:0.6em;"><div style="border-right:4px solid #fbbf24;padding-right:0.6em;">${linhas}</div><span class="text-[#fbbf24] font-black whitespace-nowrap">(BIS)</span></div></div>`;
    });
    e = e.replace(/\n\n/g, '\n<div style="height: 0.4em;"></div>\n');
    e = e.replace(/\s*\\\s*/g, '\n<div style="height: 0.4em;"></div>\n');
    e = e.replace(/%%(BIS[^%]*)%%/g, (_, r) => `<span class="text-[#fbbf24] font-black whitespace-nowrap">(${r.trim()})</span>`);
    return e.split('\n').filter(l => l !== '').map(l => l.startsWith('<div') ? l : `<div>${l}</div>`).join('');
}

function getSortedHymns(h) { const o = {coletanea:1, cia2027:2, avulso2027:4, adicionado:5, coletanea2027:6}; /* v3.4.14: CIA 2027 no lugar do CIA antigo; v3.3.0: C27; v3.4.0: A27 */ return h.sort((a,b) => { if(a.library !== b.library) return (o[a.library]||999) - (o[b.library]||999); return (parseInt(a.id)||0) - (parseInt(b.id)||0); }); }
// ============ v3.3.5: LETRAS da Coletânea 2027 sob demanda (sistema leve) ============
const C27_TXT_URL = 'COLETANEA2027/textos_c27.json';
const c27Map = new Map();
let c27Prom = null;
function c27Ingesta(d) { Object.keys(d.textos || {}).forEach(id => c27Map.set(String(id), d.textos[id])); }
function c27Aplicar(forcar = false) { if (typeof bancoColetanea2027 === 'undefined') return 0; let n = 0; bancoColetanea2027.forEach(h => { let e = c27Map.get(String(h.id)); if (e && (forcar || (h.slidesText && !h.slidesText.length))) { h.slidesText = e.s || []; h.qtd_slides = h.slidesText.length; h.fundo_inicial = e.qi || ''; h.fundo_estrofes = e.fe || ''; n++; } }); return n; }
async function carregarTextosC27() {
    if (c27Prom) return c27Prom;
    c27Prom = (async () => {
        let ok = false;
        let ant = null;
        try { ant = JSON.parse(localStorage.getItem('maranata_c27_textos') || 'null'); if (ant && ant.textos) { c27Ingesta(ant); ok = c27Aplicar() > 0; } } catch (e) {}
        try { let r = await fetch(C27_TXT_URL, { cache: 'no-cache' }); if (r.ok) { let d = JSON.parse(await r.text()); let mudou = !ant || ant.v !== d.v; c27Ingesta(d); c27Aplicar(mudou); ok = true; try { if (mudou) localStorage.setItem('maranata_c27_textos', JSON.stringify(d)); } catch (e) {} } } catch (e) {}
        if (!ok) c27Prom = null;
        return ok;
    })();
    return c27Prom;
}
// ======================= FIM DO BLOCO v3.3.5 (textos C27) ============================

// ============ v3.4.0: LETRAS dos Avulsos 2027 sob demanda (sistema leve) ============
const A27_TXT_URL = 'AVULSO2027/textos_avulso2027.json';
const a27Map = new Map();
let a27Prom = null;
function a27Ingesta(d) { Object.keys(d.textos || {}).forEach(id => a27Map.set(String(id), d.textos[id])); }
function a27Aplicar(forcar = false) { if (typeof bancoAvulso2027 === 'undefined') return 0; let n = 0; bancoAvulso2027.forEach(h => { let e = a27Map.get(String(h.id)); if (e && (forcar || (h.slidesText && !h.slidesText.length))) { h.slidesText = e.s || []; h.qtd_slides = h.slidesText.length; n++; } }); return n; }
async function carregarTextosA27() {
    if (a27Prom) return a27Prom;
    a27Prom = (async () => {
        let ok = false;
        let ant = null;
        try { ant = JSON.parse(localStorage.getItem('maranata_a27_textos') || 'null'); if (ant && ant.textos) { a27Ingesta(ant); ok = a27Aplicar() > 0; } } catch (e) {}
        try { let r = await fetch(A27_TXT_URL, { cache: 'no-cache' }); if (r.ok) { let d = JSON.parse(await r.text()); let mudou = !ant || ant.v !== d.v; a27Ingesta(d); a27Aplicar(mudou); ok = true; try { if (mudou) localStorage.setItem('maranata_a27_textos', JSON.stringify(d)); } catch (e) {} } } catch (e) {}
        if (!ok) a27Prom = null;
        return ok;
    })();
    return a27Prom;
}
// ======================= FIM DO BLOCO v3.4.0 (textos A27) ============================

window.atualizarBancos = async function (btn) {
    let icone = btn.querySelector('i');
    if (icone) icone.className = 'fa-solid fa-rotate animate-spin';
    btn.disabled = true;
    let msg = '';
    try {
        let r = await fetch(C27_TXT_URL, { cache: 'reload' });
        if (r.ok) {
            let d = JSON.parse(await r.text());
            c27Ingesta(d);
            let n = c27Aplicar(true);
            localStorage.setItem('maranata_c27_textos', JSON.stringify(d));
            msg = 'Coletânea 2027 ' + (d.v || '?') + ' — ' + n + ' hino(s) sincronizado(s)';
        } else msg = 'não consegui baixar os textos (HTTP ' + r.status + ')';
    } catch (e) { msg = 'sem conexão — tente novamente'; }
    try { let r2 = await fetch(A27_TXT_URL, { cache: 'reload' }); if (r2.ok) { let d2 = JSON.parse(await r2.text()); a27Ingesta(d2); let n2 = a27Aplicar(true); localStorage.setItem('maranata_a27_textos', JSON.stringify(d2)); msg += ' | Avulsos 2027 ' + (d2.v || '?') + ': ' + n2 + ' sincronizado(s)'; } } catch (e) {}
    try { if (typeof loadHymnsFromLocalStorage === 'function') loadHymnsFromLocalStorage(); } catch (e) {}
    try { if (typeof switchLibrary === 'function') switchLibrary(); } catch (e) {}
    try {
        if (AppState.currentHymn && (AppState.currentHymn.library === 'coletanea2027' || AppState.currentHymn.library === 'avulso2027')) {
            let atual = AppState.activeHymns.find(h => h.db_key === AppState.currentHymn.db_key);
            if (atual) {
                AppState.currentHymn = atual;
                if (AppState.currentSlideIndex >= (atual.qtd_slides || 1)) AppState.currentSlideIndex = 0;
                if (typeof renderSlidesGrid === 'function') renderSlidesGrid(atual);
                if (typeof updateLocalPreview === 'function') updateLocalPreview();
                if (typeof sendStateToProjector === 'function') sendStateToProjector();
            }
        }
        if (AppState.lastPreviewedHymnDbKey && (!AppState.currentHymn || AppState.currentHymn.db_key !== AppState.lastPreviewedHymnDbKey)) {
            let prev = AppState.activeHymns.find(h => h.db_key === AppState.lastPreviewedHymnDbKey);
            if (prev && (prev.library === 'coletanea2027' || prev.library === 'avulso2027') && typeof renderSlidesGrid === 'function') renderSlidesGrid(prev);
        }
    } catch (e) {}
    if (icone) icone.className = 'fa-solid fa-arrows-rotate';
    btn.disabled = false;
    showToast('Atualizar: ' + msg);
};

/* v3.4.19: fundo padrão dos textuais 'adicionado' = as MESMAS imagens do modelo C27
   (o A27 usa as mesmas — arquivos idênticos nas duas pastas, conferido por MD5) */
const FUNDO_ADD_INICIAL = 'COLETANEA2027/fundos/fundo_inicial.jpg', FUNDO_ADD_ESTROFES = 'COLETANEA2027/fundos/fundo_estrofes.jpg';

function loadHymnsFromLocalStorage() { let all = [], sv = localStorage.getItem('maranata_hymns_v6'); if(sv) { try { JSON.parse(sv).filter(h => h.library === 'adicionado').forEach(h => { h.fundo_inicial = h.fundo_inicial || FUNDO_ADD_INICIAL; h.fundo_estrofes = h.fundo_estrofes || FUNDO_ADD_ESTROFES; all.push(h); }); } catch (e) {} } /* v3.4.19: os salvos pelo editor também ganham o fundo padrão */ if(typeof bancoLouvores !== 'undefined') { bancoLouvores.forEach(h => { h.slidesText = (h.slidesText && h.slidesText.length) ? h.slidesText : (h.texto ? [h.texto] : []); }); all.push(...bancoLouvores); } /* v3.4.20: coletânea antiga ganhou a letra no campo texto — vira slidesText SÓ p/ a busca na letra; projeção continua por IMAGEM (isTextual fica falso, igual ao CIA27) */ if(typeof bancoAvulsos !== 'undefined') all.push(...bancoAvulsos); if (typeof bancoCias !== 'undefined') all.push(...bancoCias); if(typeof bancoCiasAdd !== 'undefined') all.push(...bancoCiasAdd); /* v3.4.14: linha morta — CIA antigo saiu do sistema; ver bloco bancoCias2027 abaixo */ if(typeof bancoAdd !== 'undefined') { bancoAdd.forEach(i => { let id = i.id ? String(i.id) : null, t = i.titulo || i.title; if(id && t) all.push({db_key: `adicionado_${id}`, id, title: t, library: 'adicionado', folder: i.pasta || i.folder || '', qtd_slides: i.qtd_slides, format: i.formato || i.format || 'jpg', isTextual: i.isTextual || false, slidesText: i.slidesText || [], fundo_inicial: i.fundo_inicial || FUNDO_ADD_INICIAL, fundo_estrofes: i.fundo_estrofes || FUNDO_ADD_ESTROFES}); }); } if (typeof bancoColetanea2027 !== 'undefined') { bancoColetanea2027.forEach(h => { h.isTextual = true; h.library = 'coletanea2027'; h.db_key = h.db_key || 'c27_' + h.id; h.slidesText = h.slidesText || []; h.fundo_inicial = h.fundo_inicial || ''; h.fundo_estrofes = h.fundo_estrofes || ''; }); all.push(...bancoColetanea2027); } if (typeof bancoAvulso2027 !== 'undefined') { bancoAvulso2027.forEach(h => { h.isTextual = true; h.library = 'avulso2027'; h.db_key = h.db_key || 'a27_' + h.id; h.slidesText = h.slidesText || []; h.fundo_inicial = h.fundo_inicial || ''; h.fundo_estrofes = h.fundo_estrofes || ''; }); all.push(...bancoAvulso2027); } if (typeof bancoCias2027 !== 'undefined') { bancoCias2027.forEach(h => { h.isTextual = false; h.slidesText = h.texto ? [h.texto] : []; }); all.push(...bancoCias2027); } /* v3.4.16: hinos 'adicionado' que duplicam hino oficial (mesmo título, sem acento/número) saem da lista — o oficial vence com a tag certa; cobre cópias antigas gravadas no navegador e títulos de C27/A27 dentro do banco_add; a gravação seguinte já não recria o fantasma */ const norD = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '').replace(/^\d+/, ''); const titulosOficiais = new Set(all.filter(h => h.library !== 'adicionado').map(h => norD(h.title))); all = all.filter(h => h.library !== 'adicionado' || !titulosOficiais.has(norD(h.title))); /* v3.4.14: CIA 2027 — projeção por IMAGEM (folder+qtd_slides); o texto corrido vai em slidesText só p/ a busca na letra */
    all.push(...getTempHymns()); let m = new Map(); for(let h of all) if(!m.has(h.db_key)) m.set(h.db_key, h); AppState.activeHymns = Array.from(m.values()); saveHymnsToLocalStorage(); switchLibrary(); }
function saveHymnsToLocalStorage() { let p = AppState.activeHymns.filter(h => h.library === 'adicionado' && !h.temporary); try { localStorage.setItem('maranata_hymns_v6', JSON.stringify(p)); } catch(e) {} }
function switchLibrary() { let l = document.getElementById('library-selector').value, f = l === 'all' ? AppState.activeHymns : AppState.activeHymns.filter(h => h.library === l); renderHymnsList(getSortedHymns(f)); }

function filterHymns() {
    let term = normalizeForSearch(document.getElementById('search-input').value), l = document.getElementById('library-selector').value, b = l === 'all' ? AppState.activeHymns : AppState.activeHymns.filter(h => h.library === l);
    AppState.letraSnips = new Map();
    if (!term) { renderHymnsList(getSortedHymns(b)); return; }
    pedirTextos2027SeFalta(term);
    let score = h => { let t = normalizeForSearch(h.title), idRaw = normalizeForSearch(String(h.id || '')), idClean = idRaw.replace(/^0+/, ''), termClean = term.replace(/^0+/, ''); if (idRaw === term || (idClean && idClean === termClean)) return 5; if (idRaw.startsWith(term) || (idClean && idClean.startsWith(termClean)) || t.startsWith(term)) return 3; if (t.split(' ').some(w => w.startsWith(term))) return 2; if (t.includes(term) || idRaw.includes(term)) return 1; if (term.length >= 3 && !/^[0-9]+$/.test(term)) { let ln = acharLinhaLetra(h.slidesText, term); if (ln) { AppState.letraSnips.set(h.db_key, ln); return 1; } } return 0; };
    const libOrder = { coletanea: 1, cia2027: 2, avulso2027: 4, adicionado: 5, coletanea2027: 6 }, sortTie = (h1, h2) => { if (h1.library !== h2.library) return (libOrder[h1.library] || 999) - (libOrder[h2.library] || 999); return (parseInt(h1.id) || 0) - (parseInt(h2.id) || 0); };
    renderHymnsList(b.map(h => ({ h, s: score(h) })).filter(x => x.s > 0).sort((a,b) => (b.s - a.s) || sortTie(a.h, b.h)).map(x => x.h));
}
const filterHymnsDebounced = debounce(filterHymns, 150);

function renderHymnsList(h) { let c = document.getElementById('hymns-list'); AppState.currentHymnsRenderQueue = h; AppState.hymnsRenderIndex = 0; if (!h.length) { c.innerHTML = '<div class="text-center text-slate-600 text-[10px] py-3">Nenhum resultado</div>'; return; } c.innerHTML = ''; c.removeEventListener('scroll', handleHymnsScroll); c.addEventListener('scroll', handleHymnsScroll); renderNextHymnsBatch(); }
function handleHymnsScroll(e) { if (e.target.scrollTop + e.target.clientHeight >= e.target.scrollHeight - 50) renderNextHymnsBatch(); }
function renderNextHymnsBatch() { if (AppState.hymnsRenderIndex >= AppState.currentHymnsRenderQueue.length) return; let c = document.getElementById('hymns-list'), f = document.createDocumentFragment(), e = Math.min(AppState.hymnsRenderIndex + HYMNS_PER_PAGE, AppState.currentHymnsRenderQueue.length); for (let i = AppState.hymnsRenderIndex; i < e; i++) { let h = AppState.currentHymnsRenderQueue[i], d = document.createElement('div'); d.className = "flex justify-between items-center py-2 px-2.5 mb-1 bg-slate-900/60 rounded-md hover:bg-slate-800 cursor-pointer group border border-slate-800/30 transition-colors"; d.onclick = (e) => { if(e.target.closest('button')) return; previewHymn(h.db_key); }; d.ondblclick = (e) => { if(e.target.closest('button')) return; addToSetlist(h.db_key); }; let a = ''; if (h.temporary) { a = `<button onclick="event.stopPropagation();editTempHymn('${h.db_key}')" tabindex="-1" class="flex items-center justify-center w-8 h-8 shrink-0 -my-2 mx-0.5 text-indigo-400 hover:text-indigo-300 rounded-md hover:bg-slate-700/60 transition-colors" title="Editar temporário"><i class="fa-regular fa-pen-to-square text-[14px] pointer-events-none"></i></button><button onclick="event.stopPropagation();removeTempHymn('${h.db_key}')" tabindex="-1" class="flex items-center justify-center w-8 h-8 shrink-0 -my-2 mx-0.5 text-red-400 hover:text-red-300 rounded-md hover:bg-slate-700/60 transition-colors" title="Remover temporário"><i class="fa-regular fa-trash-can text-[14px] pointer-events-none"></i></button>`; } let b = ''; if (document.getElementById('library-selector').value === 'all') { let cor = h.library === 'coletanea' ? 'text-blue-400 border-blue-800/50' : (h.library === 'cia2027' ? 'text-violet-400 border-violet-800/50' : (h.library === 'avulsos' ? 'text-emerald-400 border-emerald-800/50' : (h.library === 'avulso2027' ? 'text-emerald-400 border-emerald-800/50' : (h.library === 'coletanea2027' ? 'text-cyan-400 border-cyan-800/50' : 'text-amber-400 border-amber-800/50')))), sg = h.library === 'coletanea' ? 'COL' : (h.library === 'cia2027' ? 'CIA27' : (h.library === 'avulsos' ? 'AVU' : (h.library === 'avulso2027' ? 'AVU' : (h.library === 'coletanea2027' ? 'C27' : 'ADD')))); b = `<span class="ml-2 text-[8px] font-black px-1.5 py-0.5 rounded border ${cor} bg-slate-950">${sg}</span>`; } d.innerHTML = `<div class="flex-1 flex flex-col justify-center min-w-0 overflow-hidden pointer-events-none"><div class="flex items-center min-w-0"><span class="text-[11px] font-bold text-slate-200 uppercase truncate leading-tight">${escapeHtml(h.title)}</span>${b}</div>${AppState.letraSnips && AppState.letraSnips.get(h.db_key) ? `<div class="text-[9px] text-slate-500 truncate italic leading-tight mt-0.5">"${escapeHtml(AppState.letraSnips.get(h.db_key))}"</div>` : ''}</div><div class="flex disables-context-menu items-center">${a}<button onclick="addToSetlist('${h.db_key}');event.stopPropagation();" tabindex="-1" class="flex items-center justify-center w-9 h-9 shrink-0 text-slate-400 hover:text-emerald-300 ml-1 -my-2 -mr-2 rounded-md hover:bg-slate-700/60 transition-colors" title="Adicionar à Fila"><i class="fa-solid fa-plus text-[18px] pointer-events-none"></i></button></div>`; f.appendChild(d); } c.appendChild(f); AppState.hymnsRenderIndex = e; }
async function previewHymn(k) { let h = AppState.activeHymns.find(x => x.db_key === k); if(!h) return; if ((h.library === 'coletanea2027' || h.library === 'avulso2027') && !(h.slidesText && h.slidesText.length)) { if (!await (h.library === 'coletanea2027' ? carregarTextosC27() : carregarTextosA27())) { showToast('Letra não carregou — verifique a internet e tente de novo'); return; } } if(AppState.isGalleryMode) toggleGalleryMode(); if (AppState.awaitingHymnKey !== k) { AppState.awaitingHymnKey = k; AppState.awaitingSlideIndex = 0; } renderSlidesGrid(h); updateLocalPreview(); if (typeof destacarSlidePreparacao === 'function') destacarSlidePreparacao(h); atualizarDestaqueSetlist(k); AppState.lastPreviewedHymnDbKey = k; }
async function selectHymnFromSetlist(k) { let h = AppState.activeHymns.find(x => x.db_key === k); if(!h) return; if ((h.library === 'coletanea2027' || h.library === 'avulso2027') && !(h.slidesText && h.slidesText.length)) { if (!await (h.library === 'coletanea2027' ? carregarTextosC27() : carregarTextosA27())) { showToast('Letra não carregou — verifique a internet e tente de novo'); return; } } if(AppState.isGalleryMode) toggleGalleryMode(); AppState.isBlank = false; AppState.currentProjectedType = 'louvor'; AppState.currentHymn = h; let startIdx = 0; if (AppState.awaitingHymnKey === k && typeof AppState.awaitingSlideIndex === 'number') startIdx = Math.max(0, Math.min(AppState.awaitingSlideIndex, (h.qtd_slides || 1) - 1)); AppState.currentSlideIndex = startIdx; addToHistory({type:'hymn', db_key: h.db_key, id: h.id, title: h.title, library: h.library, isTextual: h.isTextual||false, slidesText: h.slidesText}); document.getElementById('active-hymn-title').innerText = h.title; await renderSlidesGrid(AppState.currentHymn); await updateLocalPreview(); await sendStateToProjector(); scrollToActiveSlide(); updateButtonsUI(); atualizarDestaqueSetlist(k); AppState.awaitingHymnKey = k; AppState.awaitingSlideIndex = AppState.currentSlideIndex; }

function construirThumb(h, i) {
    let th = '';
    if(h.isTextual){
        let t = h.slidesText[i], c = t.replace(/^#.*#\n+/,'').trim(), s = formatHymnText(c);
        let fg = i === 0 ? (h.fundo_inicial || '') : (h.fundo_estrofes || '');
        let bg = fg ? `<img src="${fg}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;" onerror="this.remove()">` : '';
        let padTop = i === 0 ? '27%' : '10%';
        th = `
        <div class="w-full h-full bg-black relative overflow-hidden pointer-events-none">
            <div class="preview-textual w-full h-full relative flex flex-col justify-center items-center" style="background: radial-gradient(circle at 50% 35%, #1e3a8a 0%, #0f172a 45%, #020617 100%); padding: ${padTop} 4% 6% 4%;">
                ${bg}
                <div class="textual-container w-full flex justify-start" style="max-width: 84%; padding-left: 5%; position:relative; z-index:10;">
                    <div class="textual-content font-semibold text-white uppercase" style="text-align: left; width: 100%; font-weight: 600; line-height: 1.72; letter-spacing: 0.02em; text-shadow: 0 1px 4px rgba(0,0,0,0.8), 0 2px 12px rgba(0,0,0,0.9);">
                        ${s}
                    </div>
                </div>
            </div>
        </div>`;
    }else{
        let u = typeof getImageURL === 'function' ? getImageURL(h,i) : '';
        th = `<div class="w-full h-full bg-black flex items-center justify-center overflow-hidden pointer-events-none"><img src="${u}" data-original-src="${u}" class="w-full h-full object-contain" onerror="this.src='data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%231f2937%22%2F%3E%3Ctext%20fill%3D%22%23ef4444%22%20x%3D%2250%25%22%20y%3D%2250%25%22%20text-anchor%3D%22middle%22%20dy%3D%22.3em%22%3Eimagem%20n%C3%A3o%20encontrada%3C%2Ftext%3E%3C%2Fsvg%3E';"></div>`;
    }
    return th;
}

function ajustarFontesThumbs(g) {
    let thumbs = g.querySelectorAll('.slide-thumb');
    thumbs.forEach(thumb => {
        let wrapper = thumb.querySelector('.preview-textual');
        let content = thumb.querySelector('.textual-content');
        if(wrapper && content && typeof adjustFontSize === 'function') {
            adjustFontSize(wrapper, content, wrapper.clientHeight * 0.06);
        }
    });
}

async function renderSlidesGrid(h) {
    let g = document.getElementById('slides-grid');
    g.dataset.hymnKey = h ? (h.db_key || '') : '';
    if(!h){ g.innerHTML=''; updateRightPanelTitle(); return; }

    if (AppState.currentHymn === h && g.querySelectorAll('.slide-thumb').length === h.qtd_slides) {
        let thumbs = g.querySelectorAll('.slide-thumb');
        thumbs.forEach((thumb, idx) => {
            let isActive = (idx === AppState.currentSlideIndex && AppState.currentProjectedType === 'louvor');
            thumb.classList.toggle('active', isActive);
            thumb.classList.toggle('ring-2', isActive);
            thumb.classList.toggle('ring-indigo-400', isActive);
            thumb.classList.toggle('z-10', isActive);
            thumb.classList.toggle('border', !isActive);
            thumb.classList.toggle('border-slate-800', !isActive);
        });
        updateRightPanelTitle(h);
        return;
    }

    g.innerHTML=''; updateRightPanelTitle(h);

    for(let i=1;i<=h.qtd_slides;i++){
        let a = (h === AppState.currentHymn && i-1 === AppState.currentSlideIndex && AppState.currentProjectedType === 'louvor');
        let d = document.createElement('div');
        d.className = `slide-thumb rounded-md overflow-hidden relative cursor-pointer transition-all ${a?'active ring-2 ring-indigo-400 z-10':'border border-slate-800 hover:border-slate-500'}`;
        d.style.aspectRatio = "16/9";

        d.onclick = async(ev) => {
            const rz = d.getBoundingClientRect(), mz = 8;
            if (ev && (ev.clientX - rz.left < mz || rz.right - ev.clientX < mz || ev.clientY - rz.top < mz || rz.bottom - ev.clientY < mz)) return;
            if(h === AppState.currentHymn){ AppState.currentProjectedType='louvor'; AppState.currentSlideIndex = i-1; AppState.awaitingSlideIndex = i-1; await renderSlidesGrid(AppState.currentHymn); await updateLocalPreview(); await sendStateToProjector(); scrollToActiveSlide(); } else { if (AppState.awaitingHymnKey !== h.db_key) { AppState.awaitingHymnKey = h.db_key; } AppState.awaitingSlideIndex = i-1; if (typeof destacarSlidePreparacao === 'function') destacarSlidePreparacao(h); } };

        d.innerHTML = `${construirThumb(h, i-1)}<div class="absolute bottom-1 right-1 bg-black/80 text-white text-[10px] px-1.5 py-0.5 rounded font-black z-20 shadow pointer-events-none">${i}</div>`;
        g.appendChild(d);
    }

    if(h.isTextual) {
        setTimeout(() => ajustarFontesThumbs(g), 50);
    }
}

function destacarSlidePreparacao(h) {
    if (!h) return;
    if (AppState.currentProjectedType === 'louvor' && AppState.currentHymn && AppState.currentHymn.db_key === h.db_key) return;
    if (AppState.isGalleryMode) return;
    let g = document.getElementById('slides-grid'); if (!g) return;
    if (g.dataset.hymnKey !== (h.db_key || '') || !g.querySelectorAll('.slide-thumb').length) { renderSlidesGrid(h); }
    let thumbs = g.querySelectorAll('.slide-thumb');
    if (!thumbs.length) return;
    let alvo = Math.max(0, Math.min(AppState.awaitingSlideIndex || 0, thumbs.length - 1));
    AppState.awaitingSlideIndex = alvo;
    thumbs.forEach((thumb, idx) => {
        let isActive = (idx === alvo);
        thumb.classList.toggle('active', isActive);
        thumb.classList.toggle('ring-2', isActive);
        thumb.classList.toggle('ring-indigo-400', isActive);
        thumb.classList.toggle('z-10', isActive);
        thumb.classList.toggle('border', !isActive);
        thumb.classList.toggle('border-slate-800', !isActive);
    });
    scrollToActiveSlide();
}

function scrollToActiveSlide() { setTimeout(() => { let container = document.getElementById('slides-grid'); let activeEl = document.querySelector('#slides-grid .slide-thumb.active'); if(container && activeEl) { let scrollPos = activeEl.offsetTop - container.offsetTop - (container.clientHeight / 2) + (activeEl.clientHeight / 2); container.scrollTo({ top: scrollPos, behavior: 'smooth' }); } }, 100); }

function atualizarDestaqueSetlist(r) {
    document.querySelectorAll('#setlist-container .setlist-item').forEach(el => el.classList.remove('projetando', 'border-indigo-500', 'bg-indigo-950/60'));
    if(!r) return;
    let it = document.querySelectorAll('#setlist-container .setlist-item');
    let refs = Array.isArray(r) ? r : [r];
    for(let i=0;i<it.length;i++){
        let dbkey = it[i].dataset.dbkey || "";
        let reference = it[i].dataset.reference || "";
        let baseReference = reference.split(' (')[0];

        if(refs.includes(dbkey) || refs.includes(reference) || refs.includes(baseReference)){
            it[i].classList.add('projetando', 'border-indigo-500', 'bg-indigo-950/60');
        }
    }
}

async function addToSetlist(k) { let h = AppState.activeHymns.find(x => x.db_key === k); if(!h){ showToast("Louvor não encontrado — aperte F5 e tente de novo"); return; } if(AppState.setlist.some(i => i.db_key === k)){ showToast("Já está na fila"); return; } if ((h.library === 'coletanea2027' || h.library === 'avulso2027') && !(h.slidesText && h.slidesText.length)) { if (!await (h.library === 'coletanea2027' ? carregarTextosC27() : carregarTextosA27())) { showToast('Letra não carregou — verifique a internet e tente de novo'); return; } } AppState.setlist.push({type:'hymn', db_key: h.db_key, id: h.id, title: h.title, library: h.library, isTextual: h.isTextual||false, slidesText: h.slidesText}); saveSetlist(); window._queueScrollTarget = AppState.setlist.length - 1; renderSetlist(); showToast(`"${h.title}" adicionado`); }
setTimeout(() => { carregarTextosC27(); carregarTextosA27(); }, 4000);
