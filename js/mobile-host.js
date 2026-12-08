/* =============================================================================
   MOBILE LIGADO AO CULTO (add-only) — lado do CELULAR, usado pelo mobile.html.
   O grupo abre o mobile.html normalmente (busca, letra, lista do dia local).
   Ao conectar com o código do PC (QR da aba "Equipe" ou código digitado), o
   celular GANHA poderes novos sem perder os de hoje:
     - botão "Enviar ao operador" na tela da letra -> adiciona o louvor na
       FILA DO PC (append-only; o operador projeta quando quiser);
     - painel "Fila do PC" na aba Lista para ver o que o operador tem na fila;
     - NOVO: campo "Adicionar versículo" (painel Fila do PC e cartão da aba
       Lista) -> envia SÓ a referência digitada (ex.: "Jo 3 16" = João 3:16).
       O TEXTO do versículo nunca passa pelo celular: quem resolve é o PC,
       com a mesma Bíblia do operador, e o item entra na fila COMPLETO para
       o operador projetar.
     - NOVO 2: AUTOCOMPLETE dos livros — enquanto digita (ex.: "jo" ou "sl"),
       sobe a lista dos livros que batem (com os MESMOS nomes da Bíblia do
       PC, BIBLIA/ARC.js) para escolher com um toque e completar capítulo e
       versículo sem errar o nome do livro.
     - NOVO 3: botão "Enviar Lista ao Operador" na aba Lista -> envia a LISTA
       DO DIA inteira para a fila do PC, NA ORDEM, um louvor por vez (300ms
       entre envios), sem abrir cada louvor. O PC deduplica sozinho ("já está
       na fila"), então reenviar a lista é seguro. Continua add-only.
   SEGURANÇA: este script publica APENAS no tópico maranata-r/<CÓDIGO>/add,
   que no PC (remote-host.js) só aceita hello_add / add_queue / add_bible /
   state_req / bye_add. Comandos de controle (blank/clear/proj/mídia) continuam
   exclusivos do tópico /cmd do controle do operador. O celular não interfere
   no que está sendo projetado.
   Sem conexão, nada muda no mobile.html (este script só injeta a UI).
   ============================================================================= */
(function () {
    'use strict';
    var BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];

    var code = '', client = null, cmdId = 0, brokerIdx = 0;
    var pareado = false, ultimaSt = 0, inicioTentativa = 0, girando = false, helloAgendado = null;
    var filaPC = [], mhKey = null, painelAberto = false, ackPendente = null;

    function $(id) { return document.getElementById(id); }
    function topicoAdd() { return 'maranata-r/' + code + '/add'; }
    function topicoFb() { return 'maranata-r/' + code + '/fb'; }

    function toast(msg) {
        var t = $('toast'); if (!t) return;
        t.textContent = msg; t.classList.add('show');
        clearTimeout(toast._d); toast._d = setTimeout(function () { t.classList.remove('show'); }, 2600);
    }

    function vibrar() { try { if (navigator.vibrate) navigator.vibrate(30); } catch (e) {} }

    /* Se o PC não responder ao envio (add_queue / add_bible) em 6s — ex.: a
       página do console foi aberta ANTES desta atualização e não conhece o
       comando novo — avisa em vez de ficar em silêncio. */
    function aguardarAck() {
        if (ackPendente) clearTimeout(ackPendente);
        ackPendente = setTimeout(function () {
            ackPendente = null;
            toast('O PC não respondeu — atualize a página do PC (F5) e tente de novo');
            try { if (navigator.vibrate) navigator.vibrate([80, 60, 80]); } catch (e) {}
        }, 6000);
    }

    /* Marca de remetente: com VÁRIOS celulares da equipe no mesmo culto, cada
       um tem o seu contador de id; o "s" evita que dois ids iguais (ex.: dois
       celulares no 5º envio) sejam confundidos com reenvio lá no PC. */
    var MEU_ID = Math.random().toString(36).slice(2, 8);
    function enviar(obj) {
        if (!client || !client.connected) return;
        obj.id = ++cmdId; obj.s = MEU_ID;
        try { client.publish(topicoAdd(), JSON.stringify(obj), { qos: 0 }); } catch (e) {}
    }

    /* ----------------------------- UI INJETADA ----------------------------- */
    function el(tag, css, html) { var d = document.createElement(tag); if (css) d.style.cssText = css; if (html != null) d.innerHTML = html; return d; }

    function injetarUI() {
        if ($('mh-fab')) return;
        /* FAB acima da nav (nav = 68px + safe-area) */
        var fab = el('button', 'position:fixed;right:12px;bottom:calc(78px + env(safe-area-inset-bottom));z-index:110;display:none;align-items:center;gap:6px;padding:9px 14px;border-radius:9999px;border:1px solid #475569;background:#1e293b;color:#fbbf24;font:700 11px Inter,sans-serif;box-shadow:0 6px 16px rgba(0,0,0,.45);cursor:pointer;');
        fab.id = 'mh-fab'; fab.type = 'button';
        fab.innerHTML = '<i class="fa-solid fa-link"></i><span id="mh-fab-txt">Conectar ao culto</span>';
        fab.addEventListener('click', function () { if (pareado) alternarPainel(); else pedirCodigo(); });
        document.body.appendChild(fab);

        /* Painel "Fila do PC" (visível só quando conectado) */
        var p = el('div', 'position:fixed;right:12px;bottom:calc(126px + env(safe-area-inset-bottom));z-index:115;width:min(88vw,320px);max-height:45vh;overflow-y:auto;background:#0f172a;border:1px solid #334155;border-radius:14px;padding:12px;display:none;box-shadow:0 10px 30px rgba(0,0,0,.5);');
        p.id = 'mh-panel';
        p.innerHTML = '<div style="font:800 10px Inter,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#94a3b8;margin-bottom:8px">Fila do PC <span id="mh-fila-qtd" style="color:#34d399"></span></div><div id="mh-fila-lista" style="font:600 12px Inter,sans-serif;color:#e2e8f0"></div><div style="margin-top:10px;padding-top:8px;border-top:1px solid #1e293b"><div style="font:800 9px Inter,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#fbbf24;margin-bottom:6px"><i class="fa-solid fa-book-bible" style="margin-right:4px"></i>Adicionar versículo</div><div style="display:flex;gap:6px"><input id="mh-v-ref" placeholder="Ex.: Jo 3 16" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" style="flex:1;min-width:0;background:#0f172a;border:1px solid #475569;color:#fff;border-radius:8px;padding:8px 10px;font:700 12px Inter,sans-serif;outline:none"><button id="mh-v-send" type="button" style="background:#4f46e5;color:#fff;border:0;border-radius:8px;padding:8px 12px;font:700 11px Inter,sans-serif;cursor:pointer"><i class="fa-solid fa-paper-plane"></i></button></div></div><div style="margin-top:10px;padding-top:8px;border-top:1px solid #1e293b;font:600 10px Inter,sans-serif;color:#64748b;display:flex;justify-content:space-between;align-items:center"><span id="mh-st-code"></span><button id="mh-desconectar" type="button" style="background:none;border:0;color:#f87171;font:700 10px Inter,sans-serif;cursor:pointer;padding:0">DESCONECTAR</button></div>';
        document.body.appendChild(p);
        $('mh-desconectar').addEventListener('click', sair);

        /* Cartão "Fila do PC" dentro da aba Lista (antes da lista local) */
        var cl = $('culto-list');
        if (cl && cl.parentNode) {
            var card = el('div', 'display:none;margin-bottom:12px;background:#0f172a;border:1px solid #334155;border-radius:12px;padding:10px;');
            card.id = 'mh-fila-card';
            card.innerHTML = '<div style="font:800 9px Inter,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#94a3b8;margin-bottom:6px"><i class="fa-solid fa-tv" style="color:#34d399;margin-right:4px"></i>Fila do PC (operador projeta)</div><div id="mh-fila-lista2" style="font:600 11px Inter,sans-serif;color:#cbd5e1"></div><div style="margin-top:8px;padding-top:8px;border-top:1px solid #1e293b"><div style="font:800 9px Inter,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#fbbf24;margin-bottom:6px"><i class="fa-solid fa-book-bible" style="margin-right:4px"></i>Adicionar versículo</div><div style="display:flex;gap:6px"><input id="mh-v-ref2" placeholder="Ex.: Jo 3 16" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" style="flex:1;min-width:0;background:#0f172a;border:1px solid #475569;color:#fff;border-radius:8px;padding:8px 10px;font:700 12px Inter,sans-serif;outline:none"><button id="mh-v-send2" type="button" style="background:#4f46e5;color:#fff;border:0;border-radius:8px;padding:8px 12px;font:700 11px Inter,sans-serif;cursor:pointer"><i class="fa-solid fa-paper-plane"></i></button></div></div>';
            cl.parentNode.insertBefore(card, cl);
        }

        /* Botão "Enviar ao operador" no cabeçalho da letra */
        var ref = $('btn-add-culto');
        if (ref && ref.parentNode) {
            var b = el('button', '', '<i class="fa-solid fa-paper-plane"></i>');
            b.id = 'mh-send'; b.type = 'button'; b.className = ref.className.replace('text-emerald-400', 'text-amber-400');
            b.title = 'Enviar ao operador (entra na fila do PC)';
            b.addEventListener('click', enviarSelecionado);
            ref.parentNode.insertBefore(b, null);
            b.style.display = 'none';
        }

        /* Mini-modal para digitar o código */
        var ov = el('div', 'position:fixed;inset:0;background:rgba(0,0,0,.72);z-index:300;display:none;align-items:center;justify-content:center;padding:24px;');
        ov.id = 'mh-modal';
        ov.innerHTML = '<div style="background:#1e293b;border:1px solid #334155;border-radius:14px;padding:18px;width:100%;max-width:300px;text-align:center"><div style="font:800 10px Inter,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#94a3b8;margin-bottom:10px">Código mostrado no PC</div><input id="mh-codigo" inputmode="numeric" maxlength="6" placeholder="000000" autocomplete="off" style="width:100%;background:#0f172a;border:1px solid #475569;color:#fff;border-radius:10px;padding:12px;font:700 22px ui-monospace,Menlo,monospace;letter-spacing:.3em;text-align:center;outline:none"><div id="mh-erro" style="color:#f87171;font:700 11px Inter,sans-serif;min-height:16px;margin-top:6px"></div><div style="display:flex;gap:8px;margin-top:8px"><button id="mh-cancel" type="button" style="flex:1;background:#334155;color:#fff;border:0;border-radius:10px;padding:12px;font:700 11px Inter,sans-serif;cursor:pointer">CANCELAR</button><button id="mh-ok" type="button" style="flex:1;background:#059669;color:#fff;border:0;border-radius:10px;padding:12px;font:700 11px Inter,sans-serif;cursor:pointer">CONECTAR</button></div></div>';
        document.body.appendChild(ov);
        $('mh-ok').addEventListener('click', function () {
            var v = ($('mh-codigo').value || '').replace(/\D/g, '');
            if (!/^\d{6}$/.test(v)) { $('mh-erro').textContent = 'Digite os 6 dígitos do PC.'; return; }
            ov.style.display = 'none'; $('mh-erro').textContent = '';
            iniciar(v);
        });
        $('mh-cancel').addEventListener('click', function () { ov.style.display = 'none'; $('mh-erro').textContent = ''; });
        $('mh-codigo').addEventListener('input', function () { this.value = this.value.replace(/\D/g, '').slice(0, 6); });

        /* NOVO: versículo — botão e Enter no painel "Fila do PC" e no cartão da aba Lista */
        var vB1 = $('mh-v-send'); if (vB1) vB1.addEventListener('click', function () { enviarVersiculo('mh-v-ref'); });
        var vB2 = $('mh-v-send2'); if (vB2) vB2.addEventListener('click', function () { enviarVersiculo('mh-v-ref2'); });
        ['mh-v-ref', 'mh-v-ref2'].forEach(function (idC) {
            var c = $(idC); if (!c) return;
            c.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); enviarVersiculo(idC); } });

            /* NOVO 2: AUTOCOMPLETE — lista dos livros filtrada enquanto digita,
               inserida ACIMA do campo (no painel fixo ela cresce para cima e
               não fica escondida atrás do teclado do iPhone). Seleção por
               touchend com preventDefault: o iOS não desfoca o campo nem
               fecha o teclado ao escolher um livro. */
            var lista = el('div', 'display:none;margin:4px 0 6px;background:#020617;border:1px solid #334155;border-radius:8px;overflow-y:auto;max-height:150px;-webkit-overflow-scrolling:touch;');
            lista.id = idC.replace('mh-v-ref', 'mh-v-sug');
            c.parentNode.parentNode.insertBefore(lista, c.parentNode);
            var toqueX = 0, toqueY = 0;
            lista.addEventListener('touchstart', function (e) { try { toqueX = e.touches[0].clientX; toqueY = e.touches[0].clientY; } catch (e2) {} }, { passive: true });
            lista.addEventListener('touchend', function (e) {
                var t = (e.changedTouches && e.changedTouches[0]) || null;
                if (!t || Math.abs(t.clientX - toqueX) > 10 || Math.abs(t.clientY - toqueY) > 10) return; /* foi rolagem, não toque */
                var alvo = e.target;
                while (alvo && alvo !== lista && !(alvo.getAttribute && alvo.getAttribute('data-liv'))) alvo = alvo.parentNode;
                if (alvo && alvo !== lista && alvo.getAttribute && alvo.getAttribute('data-liv')) { e.preventDefault(); escolherLivro(alvo); }
            }, { passive: false });
            lista.addEventListener('click', function (e) {
                var alvo = e.target;
                while (alvo && alvo !== lista && !(alvo.getAttribute && alvo.getAttribute('data-liv'))) alvo = alvo.parentNode;
                if (alvo && alvo !== lista && alvo.getAttribute && alvo.getAttribute('data-liv')) escolherLivro(alvo);
            });
            c.addEventListener('input', function () { mostrarSugestoes(idC); });
            c.addEventListener('focus', function () { mostrarSugestoes(idC); });
            c.addEventListener('blur', function () { setTimeout(function () { var l = $(idC.replace('mh-v-ref', 'mh-v-sug')); if (l) l.style.display = 'none'; }, 250); });
        });
    }

    function pedirCodigo() {
        injetarUI();
        var ov = $('mh-modal'); if (!ov) return;
        ov.style.display = 'flex';
        setTimeout(function () { try { $('mh-codigo').focus(); } catch (e) {} }, 150);
    }

    function alternarPainel() {
        painelAberto = !painelAberto;
        var p = $('mh-panel'); if (p) p.style.display = painelAberto ? 'block' : 'none';
        renderFila();
    }

    function renderFila() {
        var itens = filaPC.length ? filaPC.map(function (t, i) { return '<div style="padding:5px 0;border-bottom:1px solid #1e293b"><span style="color:#64748b;font-weight:800">' + (i + 1) + '.</span> ' + t + '</div>'; }).join('') : '<div style="color:#64748b;padding:4px 0">Fila vazia no PC.</div>';
        var l1 = $('mh-fila-lista'), l2 = $('mh-fila-lista2');
        if (l1) l1.innerHTML = itens;
        if (l2) l2.innerHTML = itens;
        var q = $('mh-fila-qtd'); if (q) q.textContent = filaPC.length ? '(' + filaPC.length + ')' : '';
        var b = $('mh-fab-txt'); if (b && pareado) b.textContent = 'Fila PC (' + filaPC.length + ')';
    }

    function setUI() {
        injetarUI();
        var fab = $('mh-fab'); if (!fab) return;
        fab.style.display = 'flex';
        var cor = pareado ? '#34d399' : '#fbbf24';
        fab.style.color = cor; fab.style.borderColor = pareado ? 'rgba(52,211,153,.4)' : '#475569';
        fab.innerHTML = pareado ? '<i class="fa-solid fa-tv"></i><span id="mh-fab-txt">Fila PC (' + filaPC.length + ')</span>' : '<i class="fa-solid fa-link"></i><span id="mh-fab-txt">Conectar ao culto</span>';
        var s = $('mh-send'); if (s) s.style.display = (pareado && mhKey) ? '' : 'none';
        /* NOVO 3: botão "Enviar Lista ao Operador" da aba Lista só aparece conectado */
        var be = $('btn-enviar-lista'); if (be) be.style.display = pareado ? '' : 'none';
        var c1 = $('mh-fila-card'); if (c1) c1.style.display = pareado ? 'block' : 'none';
        var c2 = $('mh-st-code'); if (c2) c2.textContent = pareado ? 'conectado · ' + code : '';
        renderFila();
    }

    /* ===================== AUTOCOMPLETE DOS LIVROS =====================
       Enquanto digita (ex.: "jo" ou "sl"), mostra os livros que batem para
       escolher com um toque. Os nomes são EXATAMENTE os da Bíblia do PC
       (BIBLIA/ARC.js), então o que sai daqui o remote-host.js sempre
       reconhece (resolverLivro acha pelo nome completo). Tudo ES5, sem
       normalize('NFD') (Safari velho), e toque por touchend. */
    var LIVROS = [['Gênesis','Gn'],['Êxodo','Êx'],['Levítico','Lv'],['Números','Nm'],['Deuteronômio','Dt'],['Josué','Js'],['Juízes','Jz'],['Rute','Rt'],['1 Samuel','1Sm'],['2 Samuel','2Sm'],['1 Reis','1Rs'],['2 Reis','2Rs'],['1 Crônicas','1Cr'],['2 Crônicas','2Cr'],['Esdras','Ed'],['Neemias','Ne'],['Ester','Et'],['Jó','Jó','job'],['Salmos','Sl'],['Provérbios','Pv'],['Eclesiastes','Ec'],['Cânticos','Ct'],['Isaías','Is'],['Jeremias','Jr'],['Lamentações de Jeremias','Lm'],['Ezequiel','Ez'],['Daniel','Dn'],['Oséias','Os'],['Joel','Jl'],['Amós','Am'],['Obadias','Ob'],['Jonas','Jn'],['Miquéias','Mq'],['Naum','Na'],['Habacuque','Hc'],['Sofonias','Sf'],['Ageu','Ag'],['Zacarias','Zc'],['Malaquias','Ml'],['Mateus','Mt'],['Marcos','Mc'],['Lucas','Lc'],['João','Jo'],['Atos','At'],['Romanos','Rm'],['1 Coríntios','1Co'],['2 Coríntios','2Co'],['Gálatas','Gl'],['Efésios','Ef'],['Filipenses','Fp'],['Colossenses','Cl'],['1 Tessalonicenses','1Ts'],['2 Tessalonicenses','2Ts'],['1 Timóteo','1Tm'],['2 Timóteo','2Tm'],['Tito','Tt'],['Filemom','Fm'],['Hebreus','Hb'],['Tiago','Tg'],['1 Pedro','1Pe'],['2 Pedro','2Pe'],['1 João','1Jo'],['2 João','2Jo'],['3 João','3Jo'],['Judas','Jd'],['Apocalipse','Ap']];

    /* Sem acento, sem espaço, só a-z0-9 (à la normalizeForSearch do PC). */
    function mhNorm(s) {
        s = String(s || '').toLowerCase();
        var de = 'áàâãäéèêëíìîïóòôõöúùûüçñ', para = 'aaaaaeeeeiiiiooooouuuucn', r = '';
        for (var i = 0; i < s.length; i++) {
            var p = de.indexOf(s.charAt(i));
            r += (p >= 0 ? para.charAt(p) : s.charAt(i));
        }
        return r.replace(/[^a-z0-9]/g, '');
    }

    /* Parte do texto que é o LIVRO (tira o que já é capítulo/versículo:
       "jo 3 16" -> "jo", "1 sam 3" -> "1 sam", "apoca" -> "apoca"). */
    function parteLivro(v) { return String(v || '').replace(/\s*\d[\d\s:.,-]*$/, ''); }

    /* Ordem: começa com o nome > começa com a abreviação > contém (>=3),
       igual à cascata do resolverLivro lá no PC. Máximo de 8 na lista. */
    function filtrarLivros(q) {
        var n = mhNorm(q), pref = [], ab = [], inc = [];
        if (!n) return [];
        for (var i = 0; i < LIVROS.length; i++) {
            var nm = mhNorm(LIVROS[i][0]), a = mhNorm(LIVROS[i][1]), al = LIVROS[i][2] ? mhNorm(LIVROS[i][2]) : '';
            if (nm.indexOf(n) === 0) pref.push(i);
            else if (a.indexOf(n) === 0 || (al && al.indexOf(n) === 0)) ab.push(i);
            else if (n.length >= 3 && nm.indexOf(n) > 0) inc.push(i);
        }
        return pref.concat(ab, inc).slice(0, 8);
    }

    function mostrarSugestoes(idC) {
        var campo = $(idC), lista = $(idC.replace('mh-v-ref', 'mh-v-sug'));
        if (!campo || !lista) return;
        var liv = parteLivro(campo.value), n = mhNorm(liv), idxs = filtrarLivros(liv);
        var fechar = function () { lista.style.display = 'none'; lista.innerHTML = ''; };
        if (!n || !idxs.length) { fechar(); return; }
        /* Livro já completo e já digitando o capítulo? Não atrapalha. */
        if (/\d/.test((campo.value || '').slice(liv.length)) && idxs.length === 1 && mhNorm(LIVROS[idxs[0]][0]) === n) { fechar(); return; }
        var html = '';
        for (var i = 0; i < idxs.length; i++) {
            html += '<div data-liv="' + idxs[i] + '" data-alvo="' + idC + '" style="padding:8px 10px;border-bottom:1px solid #1e293b;cursor:pointer"><span style="font:700 12px Inter,sans-serif;color:#e2e8f0">' + LIVROS[idxs[i]][0] + '</span><span style="font:600 10px Inter,sans-serif;color:#64748b;margin-left:8px">' + LIVROS[idxs[i]][1] + '</span></div>';
        }
        lista.innerHTML = html;
        lista.style.display = 'block';
        var p = $('mh-panel'); if (p) p.scrollTop = p.scrollHeight;
        if (idC === 'mh-v-ref2') setTimeout(function () { try { campo.scrollIntoView({ block: 'nearest' }); } catch (e) { try { campo.scrollIntoView(); } catch (e2) {} } }, 60);
    }

    function escolherLivro(div) {
        var i = parseInt(div.getAttribute('data-liv'), 10), idC = div.getAttribute('data-alvo');
        var campo = $(idC);
        if (!campo || isNaN(i) || !LIVROS[i]) return;
        var atual = campo.value || '', liv = parteLivro(atual), resto = atual.slice(liv.length).replace(/^[\s:.,-]+/, '');
        campo.value = LIVROS[i][0] + (resto ? ' ' + resto : ' ');
        mostrarSugestoes(idC);
        try { campo.focus(); } catch (e) {}
    }

    /* ------------------------------ ENVIO ------------------------------ */
    function libDoKey(k) {
        if (/^coletanea_/.test(k)) return 'coletanea';
        if (/^avulsos_/.test(k)) return 'avulsos';
        if (/^adicionado_/.test(k)) return 'adicionado';
        if (/^cia_add_/.test(k)) return 'cia';
        if (/^cia_/.test(k)) return 'cia';
        return '';
    }

    function enviarSelecionado() {
        if (!pareado) { toast('Conecte ao culto primeiro'); return; }
        if (!mhKey) { toast('Abra a letra do louvor primeiro'); return; }
        var t = ($('lyric-title') && $('lyric-title').innerText || '').trim();
        if (!t) { toast('Louvor não identificado'); return; }
        enviar({ t: 'add_queue', key: mhKey, title: t, lib: libDoKey(mhKey) });
        aguardarAck();
        toast('Enviando ao operador…');
    }

    /* NOVO: envia ao PC SÓ a referência digitada (ex.: "Jo 3 16" -> João 3:16).
       O texto do versículo NUNCA passa pelo celular: o PC resolve com a mesma
       Bíblia do operador e o item entra na fila completo para projeção. */
    function enviarVersiculo(idCampo) {
        if (!pareado) { toast('Conecte ao culto primeiro'); return; }
        var campo = $(idCampo); if (!campo) return;
        var v = (campo.value || '').trim().slice(0, 40);
        if (!v) { toast('Digite a referência (ex.: Jo 3 16)'); return; }
        enviar({ t: 'add_bible', ref: v });
        aguardarAck();
        campo.value = '';
        toast('Enviando versículo ao operador…');
    }

    /* NOVO 3: envia a LISTA DO DIA inteira (aba Lista) para a fila do PC, NA
       ORDEM, um louvor por vez com 300ms entre envios (o broker público
       processa sem perder mensagens). O PC deduplica sozinho ("já está na
       fila"), então reenviar a lista é seguro. Continua add-only: nada projeta
       no telão — o operador mantém o controle total do que sai. */
    var lote = null; /* envio da lista em andamento: { total, ok, dup, erros } */
    function enviarListaCulto() {
        if (!pareado) { toast('Conecte ao culto primeiro'); return; }
        if (lote) { toast('Envio da lista já em andamento…'); return; }
        var itens = (typeof window.getCultoList === 'function') ? (window.getCultoList() || []) : [];
        itens = itens.filter(function (h) { return h && h.key; });
        if (!itens.length) { toast('A lista do dia está vazia'); return; }
        lote = { total: itens.length, ok: 0, dup: 0, erros: 0 };
        toast('Enviando ' + itens.length + ' louvor' + (itens.length > 1 ? 'es' : '') + ' ao operador…');
        vibrar();
        var i = 0;
        var passo = function () {
            if (i >= itens.length) { setTimeout(finalizarLote, 3500); return; }
            var h = itens[i++];
            enviar({ t: 'add_queue', key: h.key, title: h.title, lib: h.lib });
            setTimeout(passo, 300);
        };
        passo();
    }
    function finalizarLote() {
        if (!lote) return;
        var r = lote; lote = null;
        var partes = [];
        if (r.ok) partes.push(r.ok + ' entraram na fila');
        if (r.dup) partes.push(r.dup + ' já estavam na fila');
        if (r.erros) partes.push(r.erros + ' não entraram');
        var faltam = r.total - (r.ok + r.dup + r.erros);
        if (faltam > 0) partes.push(faltam + ' sem resposta');
        toast(partes.length ? 'Lista enviada: ' + partes.join(' · ') : 'O PC não respondeu — atualize a página do PC (F5) e tente de novo');
        try { if (navigator.vibrate) navigator.vibrate((r.erros || faltam > 0) ? [80, 60, 80] : 30); } catch (e) {}
    }
    /* O botão da aba Lista (mobile.html) chama por aqui */
    window.mhEnviarListaCulto = enviarListaCulto;

    /* ------------------------------ CONEXÃO ------------------------------ */
    function mandarHello() {
        enviar({ t: 'hello_add' });
        if (helloAgendado) clearTimeout(helloAgendado);
        helloAgendado = setTimeout(function () { if (!pareado) mandarHello(); }, 2500);
    }

    function girarBroker() {
        if (girando) return;
        girando = true;
        (function tentar() {
            var url = BROKERS[brokerIdx % BROKERS.length];
            inicioTentativa = Date.now();
            var achou = false;
            try { client = window.mqtt.connect(url, { clientId: 'mh-mob-' + code + '-' + Date.now().toString(36), keepalive: 30, clean: true, reconnectPeriod: 2500, connectTimeout: 7000 }); }
            catch (e) { brokerIdx++; setTimeout(tentar, 300); return; }
            client.on('connect', function () {
                try { client.subscribe(topicoFb(), { qos: 0 }); } catch (e) {}
                mandarHello();
                setTimeout(function () { if (!achou) { try { client.end(true); } catch (e) {} brokerIdx++; tentar(); } }, 5000);
            });
            client.on('message', function (top, pl) {
                if (top !== topicoFb()) return;
                var m = null;
                try { m = JSON.parse(pl.toString()); } catch (e) { return; }
                if (!m || typeof m !== 'object') return;
                if (m.k === 'add_ack') {
                    achou = true; girando = false; pareado = true; ultimaSt = Date.now();
                    if (ackPendente) { clearTimeout(ackPendente); ackPendente = null; }
                    if (helloAgendado) { clearTimeout(helloAgendado); helloAgendado = null; }
                    /* NOVO 3: durante o envio da lista inteira, cada ack conta para o resumo */
                    if (lote) {
                        if (m.ok) lote.ok++;
                        else if (String(m.msg || '').indexOf('já está na fila') >= 0) lote.dup++;
                        else lote.erros++;
                    }
                    toast(m.msg || (m.ok ? 'Adicionado à fila do PC' : 'O PC não aceitou')); vibrar(); setUI(); return;
                }
                if (m.k !== 'state') return;
                achou = true; girando = false;
                if (!pareado) { pareado = true; toast('Conectado ao culto ✓'); vibrar(); }
                if (helloAgendado) { clearTimeout(helloAgendado); helloAgendado = null; }
                ultimaSt = Date.now();
                filaPC = Array.isArray(m.queue) ? m.queue : [];
                setUI();
            });
            client.on('error', function () {});
            client.on('close', function () { if (!girando) setUI(); });
        })();
    }

    setInterval(function () {
        if (!client) return;
        if (!client.connected) {
            if (!girando && inicioTentativa && Date.now() - inicioTentativa > 15000) {
                try { client.end(true); } catch (e) {}
                pareado = false; brokerIdx++; girarBroker();
            }
            return;
        }
        if (pareado && Date.now() - ultimaSt > 25000) {
            enviar({ t: 'state_req' });
            setTimeout(function () {
                if (pareado && Date.now() - ultimaSt > 25000) {
                    pareado = false; setUI(); mandarHello();
                    setTimeout(function () {
                        if (!pareado && client && client.connected) { try { client.end(true); } catch (e) {} brokerIdx++; girarBroker(); }
                    }, 8000);
                }
            }, 4000);
        }
    }, 5000);

    function sair() {
        enviar({ t: 'bye_add' });
        pareado = false; painelAberto = false; filaPC = [];
        if (helloAgendado) { clearTimeout(helloAgendado); helloAgendado = null; }
        var p = $('mh-panel'); if (p) p.style.display = 'none';
        var c = client; client = null;
        setTimeout(function () { try { if (c) c.end(true); } catch (e) {} }, 200);
        toast('Desconectado do culto'); setUI();
    }

    function iniciar(cod) {
        code = String(cod || '').replace(/\D/g, '');
        if (!/^\d{6}$/.test(code)) return;
        if (client) { try { client.end(true); } catch (e) {} client = null; }
        pareado = false; filaPC = []; girando = false;
        setUI();
        girarBroker();
    }

    /* Acompanha qual louvor está aberto na tela da letra (viewLyric é global) */
    function ganchoLetra() {
        if (typeof window.viewLyric === 'function' && !window.viewLyric.__mh) {
            var ov = window.viewLyric;
            window.viewLyric = function (k) { mhKey = k; setUI(); return ov.apply(this, arguments); };
            window.viewLyric.__mh = 1;
        }
        if (typeof window.closeLyric === 'function' && !window.closeLyric.__mh) {
            var oc = window.closeLyric;
            window.closeLyric = function () { mhKey = null; setUI(); return oc.apply(this, arguments); };
            window.closeLyric.__mh = 1;
        }
    }

    function pronto() {
        injetarUI();
        ganchoLetra();
        setUI(); /* FAB "Conectar ao culto" visível desde o início (descoberta manual) */
        var h = (location.hash || '').match(/(\d{6})/);
        if (h) setTimeout(function () { iniciar(h[1]); }, 600); /* QR da aba Equipe: conecta sozinho */
    }
    pronto();
})();
