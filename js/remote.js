/* =============================================================================
   CONTROLE REMOTO — lado do CELULAR (aberto por remote.html).
   Fala com o console do PC (js/remote-host.js) através de um broker MQTT
   público e gratuito, sem cadastro:
     celular -> PC : maranata-r/<CODIGO>/cmd
     PC -> celular : maranata-r/<CODIGO>/fb
   O PC fica conectado a UM broker (o primeiro da lista que respondeu).
   Este celular tenta um broker; se em 5s o PC não responder ao "hello",
   gira para o próximo da lista até encontrá-lo. Se a conexão cair, o
   mqtt.js reconecta sozinho; se ficar 15s sem conectar, gira de broker.
   ============================================================================= */
(function () {
    'use strict';
    var BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];

    var code = '', client = null, cmdId = 0, brokerIdx = 0;
    var pareado = false, ultimaSt = 0, inicioTentativa = 0, girando = false, helloAgendado = null;

    var st = { title: '—', type: '', blank: false, frozen: false, warn: false, playing: null, time: null, dur: null, sel: -1, queue: [] };
    var arrastando = false;

    function $(id) { return document.getElementById(id); }
    function topicoCmd() { return 'maranata-r/' + code + '/cmd'; }
    function topicoFb() { return 'maranata-r/' + code + '/fb'; }

    function enviar(obj) {
        if (!client || !client.connected) return;
        obj.id = ++cmdId;
        try { client.publish(topicoCmd(), JSON.stringify(obj), { qos: 0 }); } catch (e) {}
    }

    function status(txt, cor) {
        var d = $('dot'); if (d) d.style.background = cor || '#f59e0b';
        var s = $('st-conexao'); if (s) s.textContent = txt;
    }

    /* ------------------------------- TELA -------------------------------- */
    function mm(s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }

    function render() {
        $('st-title').textContent = st.title || '—';
        $('chip-preto').classList.toggle('oculto', !st.blank);
        $('chip-congelado').classList.toggle('oculto', !st.frozen);
        $('chip-aviso').classList.toggle('oculto', !st.warn);

        var lista = $('fila-lista');
        lista.innerHTML = '';
        var fila = st.queue || [];
        fila.forEach(function (t, i) {
            var b = document.createElement('button');
            b.type = 'button';
            b.textContent = (i + 1) + '. ' + t;
            if (i === st.sel) b.className = 'sel';
            b.addEventListener('click', function () { enviar({ t: 'proj', i: i }); });
            lista.appendChild(b);
        });
        if (!fila.length) lista.innerHTML = '<div class="vazio">A fila está vazia no PC.</div>';

        var temVideo = st.type === 'gallery' && typeof st.dur === 'number' && st.dur > 0;
        /* NOVO: cartão do vídeo só aparece quando há vídeo projetado (some em louvor/bíblia/imagens).
           Guard p/ null: nunca quebra se o celular pegar html novo com js antigo em cache. */
        var cv = $('card-video'); if (cv) cv.classList.toggle('oculto', !temVideo);
        ['b-toggle', 'b-restart', 'b-back10', 'b-fwd10', 'seek'].forEach(function (id) { $(id).disabled = !temVideo; });
        $('b-toggle').textContent = (st.playing === false) ? 'Play' : 'Pausar';
        if (temVideo) {
            if (!arrastando) $('seek').value = Math.round((st.time || 0) * 1000 / st.dur);
            $('seek-lbl').textContent = mm(st.time) + ' / ' + mm(st.dur) + (st.playing === false ? ' · pausado' : '');
        } else {
            $('seek-lbl').textContent = 'Sem vídeo projetado no telão';
        }
    }

    function mostrarControle() {
        $('scr-controle').classList.remove('oculto');
        $('scr-conectar').classList.add('oculto');
        $('hdr-codigo').textContent = '· ' + code;
        render();
        status('Procurando o PC…', '#f59e0b');
    }
    function mostrarConexao() {
        $('scr-conectar').classList.remove('oculto');
        $('scr-controle').classList.add('oculto');
    }

    /* ------------------------------ CONEXÃO ------------------------------ */
    function mandarHello() {
        enviar({ t: 'hello' });
        if (helloAgendado) clearTimeout(helloAgendado);
        helloAgendado = setTimeout(function () { if (!pareado) mandarHello(); }, 2500);
    }

    function girarBroker() {
        if (girando) return;
        girando = true;
        (function tentar() {
            var url = BROKERS[brokerIdx % BROKERS.length];
            status('Conectando ao canal (' + (brokerIdx % BROKERS.length + 1) + '/' + BROKERS.length + ')…', '#f59e0b');
            inicioTentativa = Date.now();
            var achou = false;
            try { client = window.mqtt.connect(url, { clientId: 'mp-rem-' + code + '-' + Date.now().toString(36), keepalive: 30, clean: true, reconnectPeriod: 2500, connectTimeout: 7000 }); }
            catch (e) { brokerIdx++; setTimeout(tentar, 300); return; }
            client.on('connect', function () {
                try { client.subscribe(topicoFb(), { qos: 0 }); } catch (e) {}
                mandarHello();
                /* PC não respondeu neste broker em 5s? passa para o próximo. */
                setTimeout(function () {
                    if (!achou) { try { client.end(true); } catch (e) {} brokerIdx++; tentar(); }
                }, 5000);
            });
            client.on('message', function (top, pl) {
                if (top !== topicoFb()) return;
                var m = null;
                try { m = JSON.parse(pl.toString()); } catch (e) { return; }
                if (!m || m.k !== 'state') return;
                achou = true;
                girando = false;
                pareado = true;
                ultimaSt = Date.now();
                if (helloAgendado) { clearTimeout(helloAgendado); helloAgendado = null; }
                st = m;
                render();
                status('Conectado ao PC', '#34d399');
            });
            client.on('error', function () {});
            client.on('close', function () {
                if (!girando) status(pareado ? 'Reconectando…' : 'Conectando…', pareado ? '#fbbf24' : '#f59e0b');
            });
        })();
    }

    /* Vigia: conexão presa sem conectar gira de broker; PC sem resposta
       pede estado e, persistindo o silêncio, procura o PC novamente. */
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
            enviar({ t: 'state' });
            setTimeout(function () {
                if (pareado && Date.now() - ultimaSt > 25000) {
                    pareado = false;
                    status('Sem resposta do PC — procurando…', '#fbbf24');
                    mandarHello();
                    setTimeout(function () {
                        if (!pareado && client && client.connected) { try { client.end(true); } catch (e) {} brokerIdx++; girarBroker(); }
                    }, 8000);
                }
            }, 4000);
        }
    }, 5000);

    function sair() {
        enviar({ t: 'bye' });
        pareado = false;
        if (helloAgendado) { clearTimeout(helloAgendado); helloAgendado = null; }
        var c = client; client = null;
        setTimeout(function () { try { if (c) c.end(true); } catch (e) {} }, 200);
        status('Desconectado', '#64748b');
        mostrarConexao();
    }

    /* ------------------------------- INÍCIO ------------------------------- */
    function iniciar() {
        if (!window.mqtt || typeof window.mqtt.connect !== 'function') {
            $('st-erro').textContent = 'Carregando biblioteca de rede… tente novamente em 2s.';
            return;
        }
        var v = ($('codigo').value || '').replace(/\D/g, '');
        if (!/^\d{6}$/.test(v)) { $('st-erro').textContent = 'Digite o código completo mostrado no PC (6 dígitos).'; return; }
        code = v;
        try { localStorage.setItem('maranata_remote_last_code', v); } catch (e) {}
        $('st-erro').textContent = '';
        if (client) { try { client.end(true); } catch (e) {} client = null; }
        pareado = false;
        st = { title: '—', type: '', blank: false, frozen: false, warn: false, playing: null, time: null, dur: null, sel: -1, queue: [] };
        mostrarControle();
        girarBroker();
    }

    function ligarEventos() {
        $('b-conectar').addEventListener('click', iniciar);
        var inp = $('codigo');
        inp.addEventListener('input', function () {
            this.value = this.value.replace(/\D/g, '').slice(0, 6);
            if (this.value.length === 6) { clearTimeout(iniciar._d); iniciar._d = setTimeout(iniciar, 350); }
        });
        inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); iniciar(); } });
        $('b-prev').addEventListener('click', function () { enviar({ t: 'prev' }); });
        $('b-next').addEventListener('click', function () { enviar({ t: 'next' }); });
        $('b-back').addEventListener('click', function () { enviar({ t: 'back' }); });
        $('b-adv').addEventListener('click', function () { enviar({ t: 'adv' }); });
        $('b-toggle').addEventListener('click', function () { enviar({ t: 'media', a: 'toggle' }); });
        $('b-restart').addEventListener('click', function () { enviar({ t: 'media', a: 'restart' }); });
        $('b-back10').addEventListener('click', function () { enviar({ t: 'media', a: 'back10' }); });
        $('b-fwd10').addEventListener('click', function () { enviar({ t: 'media', a: 'fwd10' }); });
        var sk = $('seek');
        sk.addEventListener('touchstart', function () { arrastando = true; }, { passive: true });
        sk.addEventListener('mousedown', function () { arrastando = true; });
        sk.addEventListener('touchend', function () { setTimeout(function () { arrastando = false; }, 300); }, { passive: true });
        sk.addEventListener('change', function () {
            arrastando = false;
            if (st.dur > 0) enviar({ t: 'media', a: 'seek', sec: Math.floor(sk.value * st.dur / 1000) });
        });
        $('b-blank').addEventListener('click', function () { enviar({ t: 'blank' }); });
        $('b-clear').addEventListener('click', function () { enviar({ t: 'clear' }); });
        $('b-alert-on').addEventListener('click', function () { enviar({ t: 'alert', text: $('aviso-text').value }); });
        $('b-alert-off').addEventListener('click', function () { $('aviso-text').value = ''; enviar({ t: 'alert', text: '' }); });
        $('b-sair').addEventListener('click', sair);
        document.addEventListener('visibilitychange', function () { if (!document.hidden && pareado) enviar({ t: 'state' }); });
        window.addEventListener('beforeunload', function () {
            try { if (client && client.connected && pareado) { client.publish(topicoCmd(), JSON.stringify({ t: 'bye', id: ++cmdId }), { qos: 0 }); client.end(true); } } catch (e) {}
        });
    }

    function pronto() {
        try { var u = localStorage.getItem('maranata_remote_last_code'); if (u) $('codigo').value = u; } catch (e) {}
        var h = (location.hash || '').match(/(\d{6})/);
        if (h) $('codigo').value = h[1];
        ligarEventos();
        if (h) setTimeout(iniciar, 400); /* abriu por link/QR com o código: conecta sozinho */
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pronto);
    else pronto();
})();
