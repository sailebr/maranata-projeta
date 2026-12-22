// =============================================================================
// NOVO: CONTROLE REMOTO (Opção A — broker público MQTT sobre WebSocket).
// O painel (esta página) conecta a um broker público e escuta comandos do
// celular em "maranata-r/<CÓDIGO>/cmd"; responde com o estado em ".../fb".
// O código de 6 dígitos aparece no selo "CELULAR" (canto inferior esquerdo).
// No celular, abrir remote.html e digitar o código.
// NOVO: o MOBILE DA EQUIPE (mobile.html) publica em ".../add" — tópico com
// poder limitado (só adicionar louvor OU VERSÍCULO à fila; ver executarAdd
// abaixo). O controle de projeção continua exclusivo do tópico /cmd.
// - Não roda na janela do telão (projetor).
// - Se o broker ou o CDN do MQTT falhar, o sistema continua normal.
// - Fallback automático entre 3 brokers públicos.
// =============================================================================
(function () {
    if (window.name === 'MaranataProjetor' || location.hash.includes('projetor') || location.search.includes('projetor=1')) return;

    var BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
    var CODE_KEY = 'maranata_remote_code';
    var code = '';
    try { code = sessionStorage.getItem(CODE_KEY) || ''; } catch (e) {}
    if (!/^\d{6}$/.test(code)) { code = String(Math.floor(100000 + Math.random() * 900000)); try { sessionStorage.setItem(CODE_KEY, code); } catch (e) {} }
    /* v3.4.21: PADRONIZADO EM 6 DÍGITOS (pedido do usuário) — o PC passa a gerar 6 e o regex só
       aceita 6, então um código antigo de 8 gravado na sessão é regenerado p/ 6 no primeiro load.
       O código viaja no QR/link como string, então controle e celular da equipe continuam nos
       mesmos tópicos sem outra mudança. */
    var T_CMD = 'maranata-r/' + code + '/cmd';
    var T_FB = 'maranata-r/' + code + '/fb';
    var T_ADD = 'maranata-r/' + code + '/add'; /* NOVO: celular da EQUIPE (mobile.html) — só adicionar na fila */

    var client = null, paired = false, lastFb = 0, lastCmdId = '', brokerIdx = 0, mobilePaired = false, lastAddId = '';

    function chip(txt, cor) {
        try {
            var b = document.getElementById('remote-badge');
            if (!b) { b = document.createElement('div'); b.id = 'remote-badge'; b.style.cssText = 'position:fixed;bottom:4px;left:8px;z-index:10001;font:600 9px/1.2 system-ui,sans-serif;color:#94a3b8;background:rgba(2,6,23,.45);padding:2px 7px;border-radius:9999px;pointer-events:none;'; document.body.appendChild(b); }
            b.textContent = 'CELULAR ' + code + ' \u00b7 ' + txt;
            b.style.color = cor || '#94a3b8';
        } catch (e) {}
    }
    function toast(m) { if (typeof showToast === 'function') showToast(m); }

    function tituloAtual() {
        var t = '';
        if (AppState.currentProjectedType === 'louvor' && AppState.currentHymn) {
            t = (AppState.currentHymn.title || '') + (AppState.currentHymn.qtd_slides ? ' (' + (AppState.currentSlideIndex + 1) + '/' + AppState.currentHymn.qtd_slides + ')' : '');
        } else if (AppState.currentProjectedType === 'biblia') {
            t = (AppState.activeBibleReferences && AppState.activeBibleReferences[0]) || 'Bíblia';
        } else if (AppState.currentProjectedType === 'gallery') {
            var el = document.getElementById('active-hymn-title'); t = (el && el.innerText) || 'Mídia';
        }
        if (AppState.isFrozen) t = '[CONGELADO] ' + t;
        return t || '—';
    }

    function publicarEstado(force) {
        if (!client || !client.connected || (!paired && !mobilePaired)) return;
        var now = Date.now();
        if (!force && now - lastFb < 2000) return;
        lastFb = now;
        try {
            var hb = window._lastMediaHB || null;
            client.publish(T_FB, JSON.stringify({
                k: 'state',
                title: tituloAtual(),
                type: AppState.currentProjectedType || '',
                blank: !!AppState.isBlank,
                frozen: !!AppState.isFrozen,
                warn: !!AppState.persistentAlertText,
                playing: hb ? (hb.state === 'playing') : null,
                time: hb ? Math.floor(hb.time || 0) : null,
                dur: hb ? Math.floor(hb.duration || 0) : null,
                sel: (AppState.selectedSetlistIndices && AppState.selectedSetlistIndices[0] != null) ? AppState.selectedSetlistIndices[0] : -1,
                queue: (AppState.setlist || []).slice(0, 40).map(function (i) { return i.title || '—'; })
            }), { qos: 0 });
        } catch (e) {}
    }

    window.remoteSetAlert = function (text) {
        text = String(text || '').trim();
        AppState.persistentAlertText = text;
        var area = document.getElementById('alert-persistent-area'), disp = document.getElementById('alert-text-display');
        if (area && disp) { disp.innerText = text; if (text) { area.classList.remove('hidden'); area.classList.add('flex'); } else { area.classList.add('hidden'); area.classList.remove('flex'); } }
        if (typeof sendStateToProjector === 'function') sendStateToProjector(true);
        if (typeof updateStatusBadge === 'function') updateStatusBadge();
        toast(text ? 'Aviso exibido' : 'Aviso removido');
    };

    /* ===================================================================
       NOVO: MOBILE DA EQUIPE (mobile.html) — tópico /add com PODER LIMITADO.
       Aceita APENAS hello_add / state_req / bye_add / add_queue / add_bible.
       Comandos de projeção (blank/clear/proj/mídia) continuam exclusivos do
       /cmd, que só o controle do operador usa: o grupo adiciona louvor ou
       versículo na fila sem interferir no que está projetado.
       Matching do louvor: 1) db_key direto (coletânea/avulsos/adicionados);
       2) fallback por TÍTULO normalizado (sem acento/caixa/pontuação) dentro
       da mesma biblioteca — cobre a CIA (celular monta cia_<nº>, o banco do
       PC guarda cias_<nº> interno, ex.: cia_001 -> cias_032).
       NOVO add_bible: o celular envia SÓ a referência ("Jo 3 16" = João 3:16)
       — nunca o texto. Aqui resolve com a MESMA cascata da busca rápida
       (js/bible.js: resolverLivro + BIBLE_ABBREV_MAP), valida capítulo e
       versículo reais e entra na fila pela própria addBibleVerseToSetlist —
       item idêntico ao do operador, com o TEXTO COMPLETO resolvido no PC
       (projeta igual). A versão é a selecionada no PC no momento (ARC/ARA/NVI).
       =================================================================== */
    function _mhNorm(s) { return (s || '').toString().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9\s]/g, '').toLowerCase().trim().replace(/\s+/g, ' '); }
    function ackAdd(ok, msg) { try { if (client && client.connected) client.publish(T_FB, JSON.stringify({ k: 'add_ack', ok: !!ok, msg: msg }), { qos: 0 }); } catch (e) {} if (!ok) toast(msg); }
    function executarAdd(txt) {
        var m; try { m = JSON.parse(txt); } catch (e) { return; }
        if (!m || typeof m !== 'object' || typeof m.t !== 'string') return;
        if (m.id) { var idK = (m.s ? String(m.s) + ':' : '') + m.id; if (idK === lastAddId) return; lastAddId = idK; }
        try {
            switch (m.t) {
                case 'hello_add': if (!mobilePaired) { mobilePaired = true; toast('Equipe conectada (mobile)'); } publicarEstado(true); break;
                case 'bye_add': mobilePaired = false; break;
                case 'state_req': publicarEstado(true); break;
                case 'add_queue':
                    var k = String(m.key || ''), h = null;
                    if (/^[A-Za-z0-9_]{1,80}$/.test(k)) h = (AppState.activeHymns || []).find(function (x) { return x.db_key === k; });
                    if (!h && m.lib) { var nt = _mhNorm(m.title); if (nt) h = (AppState.activeHymns || []).find(function (x) { return x.library === m.lib && _mhNorm(x.title) === nt; }); }
                    if (!h) { ackAdd(false, 'Equipe: louvor não encontrado no PC'); break; }
                    if ((AppState.setlist || []).some(function (i) { return i.db_key === h.db_key; })) { ackAdd(false, '“' + h.title + '” já está na fila'); break; }
                    var antes = (AppState.setlist || []).length;
                    if (typeof addToSetlist === 'function') { try { addToSetlist(h.db_key); } catch (e2) {} }
                    if ((AppState.setlist || []).length > antes) { ackAdd(true, '“' + h.title + '” entrou na fila do PC ✓'); publicarEstado(true); }
                    else ackAdd(false, 'Não foi possível adicionar agora');
                    break;

                /* NOVO: versículo do mobile da equipe — recebe SÓ a referência
                   (ex.: "Jo 3 16"); o TEXTO completo é resolvido aqui no PC,
                   nunca passa pelo celular. Continua add-only: nada projeta. */
                case 'add_bible':
                    var refV = String(m.ref || '').trim().slice(0, 40);
                    if (!refV) { ackAdd(false, 'Digite a referência (ex.: João 3:16)'); break; }
                    if (typeof addBibleVerseToSetlist !== 'function' || typeof getSelectedBible !== 'function' || typeof resolverLivro !== 'function' || typeof normalizeForSearch !== 'function') { ackAdd(false, 'Módulo da Bíblia ainda não carregou no PC'); break; }
                    if (/\d\s*[-–]\s*\d/.test(refV)) { ackAdd(false, 'Por enquanto, 1 versículo por vez (ex.: João 3:16)'); break; }
                    var mB = refV.match(/^(.*?)(\d+)(?:[\s:.-]+(\d+))?$/);
                    if (!mB || !mB[1].trim()) { ackAdd(false, 'Formato: Livro Cap. Versículo (ex.: Jo 3 16)'); break; }
                    var bib = getSelectedBible();
                    if (!bib) { ackAdd(false, 'Versão da Bíblia não disponível no PC'); break; }
                    var biV = resolverLivro(bib, normalizeForSearch(mB[1]).replace(/\s/g, ''), mB[1].toLowerCase().replace(/\s/g, ''));
                    if (biV === null) { ackAdd(false, 'Livro não encontrado: ' + mB[1].trim()); break; }
                    var ciV = parseInt(mB[2], 10) - 1, nCap = (bib[biV].chapters || []).length;
                    if (!(ciV >= 0) || ciV >= nCap) { ackAdd(false, 'Capítulo ' + mB[2] + ' não existe em ' + bib[biV].name + (nCap ? ' (1-' + nCap + ')' : '')); break; }
                    if (mB[3] === undefined) { ackAdd(false, 'Faltou o versículo: ' + bib[biV].name + ' ' + mB[2] + ':1'); break; }
                    var viV = parseInt(mB[3], 10) - 1, nVer = (bib[biV].chapters[ciV] || []).length;
                    if (!(viV >= 0) || viV >= nVer) { ackAdd(false, 'Versículo ' + mB[3] + ' não existe em ' + bib[biV].name + ' ' + (ciV + 1) + ' (1-' + nVer + ')'); break; }
                    var versaoV = (document.getElementById('bible-version') || {}).value || 'ARC';
                    var refOk = bib[biV].name + ' ' + (ciV + 1) + ':' + (viV + 1);
                    if ((AppState.setlist || []).some(function (it) { return it.type === 'bible' && it.reference === refOk && it.version === versaoV; })) { ackAdd(false, refOk + ' já está na fila'); break; }
                    var antesV = (AppState.setlist || []).length;
                    try { addBibleVerseToSetlist(biV, ciV, viV); } catch (eV) {}
                    if ((AppState.setlist || []).length > antesV) { ackAdd(true, refOk + ' entrou na fila do PC ✓'); publicarEstado(true); }
                    else ackAdd(false, 'Não foi possível adicionar ' + refOk);
                    break;
            }
        } catch (e) {}
    }

    function executarComando(txt) {
        var m; try { m = JSON.parse(txt); } catch (e) { return; }
        if (!m || typeof m !== 'object' || typeof m.t !== 'string') return;
        if (m.id) { if (m.id === lastCmdId) return; lastCmdId = m.id; }
        try {
            switch (m.t) {
                case 'hello':
                    paired = true; chip('conectado', '#34d399'); toast('Controle conectado'); publicarEstado(true); break;
                case 'bye':
                    paired = false; chip('ativo', '#818cf8'); toast('Controle desconectado'); break;
                case 'next':
                    if (typeof navigateSetlist === 'function') { navigateSetlist(1); if (typeof projectSelectedSetlistItems === 'function') projectSelectedSetlistItems(); }
                    publicarEstado(true); break;
                case 'prev':
                    if (typeof navigateSetlist === 'function') { navigateSetlist(-1); if (typeof projectSelectedSetlistItems === 'function') projectSelectedSetlistItems(); }
                    publicarEstado(true); break;
                case 'proj':
                    var i = parseInt(m.i, 10);
                    if (AppState.setlist && i >= 0 && i < AppState.setlist.length) {
                        AppState.selectedSetlistIndices = [i];
                        AppState.selectedQueueItem = AppState.setlist[i];
                        if (typeof renderSetlist === 'function') renderSetlist();
                        if (typeof projectSelectedSetlistItems === 'function') projectSelectedSetlistItems();
                    }
                    publicarEstado(true); break;
                case 'adv':
                    if (typeof avancarProjecao === 'function') avancarProjecao(); publicarEstado(true); break;
                case 'back':
                    if (typeof voltarProjecao === 'function') voltarProjecao(); publicarEstado(true); break;
                case 'media':
                    if (typeof sendMediaCommand === 'function') {
                        var a = String(m.a || '');
                        if (a === 'toggle') { var st = (window._lastMediaHB && window._lastMediaHB.state) || 'paused'; a = (st === 'playing') ? 'pause' : 'play'; }
                        if (['play', 'pause', 'restart', 'back10', 'fwd10'].indexOf(a) !== -1) sendMediaCommand(a);
                        else if (a === 'seek' && typeof m.sec === 'number' && isFinite(m.sec) && m.sec >= 0) sendMediaCommand('seek', Math.floor(m.sec));
                    }
                    publicarEstado(); break;
                case 'blank':
                    if (typeof toggleBlank === 'function') toggleBlank(); publicarEstado(true); break;
                case 'clear':
                    if (typeof clearProjectionScreen === 'function') clearProjectionScreen(); publicarEstado(true); break;
                case 'alert':
                    if (typeof remoteSetAlert === 'function') remoteSetAlert(m.text); publicarEstado(true); break;
                case 'state':
                    publicarEstado(true); break;
            }
        } catch (e) {}
    }

    function conectar() {
        (function tentar() {
            if (brokerIdx >= BROKERS.length) { chip('offline', '#f87171'); setTimeout(function () { brokerIdx = 0; tentar(); }, 20000); return; }
            var url = BROKERS[brokerIdx], ok = false;
            try {
                client = mqtt.connect(url, { clientId: 'mp-host-' + code + '-' + Math.random().toString(36).slice(2, 8), clean: true, reconnectPeriod: 5000, connectTimeout: 8000 });
            } catch (e) { brokerIdx++; setTimeout(tentar, 200); return; }
            client.on('connect', function () { ok = true; chip('ativo', '#818cf8'); try { client.subscribe(T_CMD, { qos: 0 }); client.subscribe(T_ADD, { qos: 0 }); } catch (e) {} publicarEstado(true); });
            client.on('reconnect', function () { if (paired) chip('reconectando', '#fbbf24'); });
            client.on('message', function (top, pl) { if (top === T_CMD) executarComando(pl.toString()); else if (top === T_ADD) executarAdd(pl.toString()); });
            client.on('error', function () {});
            setTimeout(function () {
                if (!ok) { try { client.end(true); } catch (e) {} brokerIdx++; tentar(); }
            }, 9000);
        })();
    }

    // Espera o CDN do MQTT carregar (index.html carrega mqtt.min.js antes deste arquivo).
    var tentativas = 0;
    var espera = setInterval(function () {
        if (typeof mqtt !== 'undefined' && mqtt && typeof mqtt.connect === 'function') { clearInterval(espera); conectar(); }
        else if (++tentativas > 40) { clearInterval(espera); chip('mqtt indisponível', '#f87171'); }
    }, 500);

    // Retransmite o estado quando a mídia mexe ou a fila muda (com limite de taxa).
    if (typeof handleMediaHeartbeat === 'function') {
        var ohb = handleMediaHeartbeat;
        handleMediaHeartbeat = function (d) { var r = ohb(d); publicarEstado(); return r; };
    }
    if (typeof renderSetlist === 'function') {
        var ors = renderSetlist;
        renderSetlist = function () { var r = ors(); publicarEstado(true); return r; };
    }

    window.addEventListener('beforeunload', function () { try { if (client) client.end(true); } catch (e) {} });
})();
