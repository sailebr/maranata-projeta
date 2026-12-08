/* =============================================================================
   QR DO CONTROLE REMOTO — botão discreto "Celular" no topo do console.
   Abre um popup com o QR do link remote.html#<CÓDIGO>; o celular escaneia e
   o controle abre já conectado (o remote.js já aceita o código pelo link).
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

    var LINK_FIXO = 'https://maranata-projeta.vercel.app/remote.html';

    function $(id) { return document.getElementById(id); }

    function codigoAtual() {
        try { return sessionStorage.getItem('maranata_remote_code') || ''; } catch (e) { return ''; }
    }

    function montarLink(cod) {
        var base = null;
        try {
            if (location.protocol === 'http:' || location.protocol === 'https:') base = new URL('remote.html', location.href);
        } catch (e) { base = null; }
        if (!base) { try { base = new URL(LINK_FIXO); } catch (e2) { return ''; } }
        base.hash = cod;
        return base.toString();
    }

    window.openRemoteQrModal = function () {
        var m = $('remote-qr-modal'); if (!m) return;
        var cod = codigoAtual();
        var valido = /^\d{6}$/.test(cod);
        var link = valido ? montarLink(cod) : '';
        $('qr-codigo').textContent = valido ? cod : '—';
        $('qr-link').textContent = link || 'Recarregue a página para gerar o código.';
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
