/* =============================================================================
   QR DO CONTROLE REMOTO — botão discreto "Celular" no topo do console.
   Abre um popup com DUAS abas:
     - Operador: QR do remote.html#<CÓDIGO> — controle total (como antes).
     - Equipe:   QR do mobile.html#<CÓDIGO> — o grupo sugere louvor pelo
       celular (entra na FILA do PC; o operador projeta). O mobile continua
       funcionando como hoje para quem não conectar.
   - O código continua nascendo no remote-host.js (sessionStorage) e continua
     sendo ele que autoriza a conexão — aqui ele só vai embutido no link.
   - Endereço: usa o mesmo link que o PC está usando (se um dia mudar de
     hospedagem, o QR acompanha). Se o PC estiver aberto como arquivo local
     (file://), usa o endereço do Vercel — a conexão é pelo broker MQTT,
     então funciona de qualquer jeito.
   - Biblioteca do QR é local (js/qrcode.min.js, MIT) — nada de CDN novo.
   ============================================================================= */
(function () {
    'use strict';

    /* Mesmo guard do remote-host.js: não roda na janela do telão. */
    if (window.name === 'MaranataProjetor' || location.hash.includes('projetor') || location.search.includes('projetor=1')) return;

    var LINK_FIXO = 'https://maranata-projeta.vercel.app/';
    var ABAS = [
        { id: 'remote', page: 'remote.html', rotulo: 'Operador', icone: 'fa-sliders', dica: 'Aponte a câmera do celular para o QR: o <b>controle do operador</b> abre já conectado. Ou digite o código acima na página <b>remote.html</b>.' },
        { id: 'mobile', page: 'mobile.html', rotulo: 'Equipe', icone: 'fa-users', dica: 'Aponte a câmera: o <b>mobile da equipe</b> abre conectado para sugerir louvor (entra na fila do PC; quem projeta é o operador). Ou digite o código na página <b>mobile.html</b>.' }
    ];
    var aba = 'remote';

    function $(id) { return document.getElementById(id); }

    function codigoAtual() {
        try { return sessionStorage.getItem('maranata_remote_code') || ''; } catch (e) { return ''; }
    }

    function montarLink(cod, page) {
        var base = null;
        try {
            if (location.protocol === 'http:' || location.protocol === 'https:') base = new URL(page, location.href);
        } catch (e) { base = null; }
        if (!base) { try { base = new URL(LINK_FIXO + page); } catch (e2) { return ''; } }
        base.hash = cod;
        return base.toString();
    }

    function confAtual() {
        var c = null;
        ABAS.forEach(function (a) { if (a.id === aba) c = a; });
        return c;
    }

    function injetarAbas(m) {
        if ($('rq-tabs')) return;
        var box = $('qr-box'); if (!box) return;
        var bar = document.createElement('div');
        bar.id = 'rq-tabs';
        bar.style.cssText = 'display:flex;gap:6px;justify-content:center;margin-bottom:12px;';
        ABAS.forEach(function (a) {
            var b = document.createElement('button');
            b.type = 'button';
            b.id = 'rq-tab-' + a.id;
            b.style.cssText = 'display:flex;align-items:center;gap:5px;border-radius:9999px;padding:6px 12px;font:800 10px Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;cursor:pointer;';
            b.innerHTML = '<i class="fa-solid ' + a.icone + '"></i>' + a.rotulo;
            b.addEventListener('click', function () { aba = a.id; pintarAbas(); desenhar(); });
            bar.appendChild(b);
        });
        box.parentNode.insertBefore(bar, box);
    }

    function pintarAbas() {
        ABAS.forEach(function (a) {
            var b = $('rq-tab-' + a.id); if (!b) return;
            var ativo = a.id === aba;
            b.style.background = ativo ? '#312e81' : '#1e293b';
            b.style.color = ativo ? '#c7d2fe' : '#94a3b8';
            b.style.border = '1px solid ' + (ativo ? '#6366f1' : '#334155');
        });
    }

    function desenhar() {
        var m = $('remote-qr-modal'); if (!m) return;
        var conf = confAtual(); if (!conf) return;
        var cod = codigoAtual();
        var valido = /^\d{6,8}$/.test(cod);
        var link = valido ? montarLink(cod, conf.page) : '';
        $('qr-codigo').textContent = valido ? cod : '—';
        $('qr-link').textContent = link || 'Recarregue a página para gerar o código.';
        var p = m.querySelector('p');
        if (p) p.innerHTML = conf.dica;
        var box = $('qr-box');
        box.innerHTML = '';
        if (valido && link && typeof qrcode === 'function') {
            try {
                var qr = qrcode(0, 'M');
                qr.addData(link);
                qr.make();
                box.innerHTML = qr.createImgTag(6, 24);
            } catch (e) {
                box.innerHTML = '<div style="color:#111;font:700 13px system-ui,sans-serif;padding:10px">QR indisponível — digite o código acima no celular.</div>';
            }
        } else {
            box.innerHTML = '<div style="color:#111;font:700 13px system-ui,sans-serif;padding:10px">Sem código — recarregue a página do PC.</div>';
        }
    }

    window.openRemoteQrModal = function () {
        var m = $('remote-qr-modal'); if (!m) return;
        injetarAbas(m);
        pintarAbas();
        desenhar();
        m.classList.remove('hidden');
        m.classList.add('flex');
    };

    window.closeRemoteQrModal = function () {
        var m = $('remote-qr-modal');
        if (m) { m.classList.add('hidden'); m.classList.remove('flex'); }
    };

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') window.closeRemoteQrModal();
    });
})();
