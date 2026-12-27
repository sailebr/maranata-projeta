if (typeof window.getBaseFontSize === 'undefined') {
    window.getBaseFontSize = function(c) { if (!c || c.clientHeight === 0) return 48; return c.clientHeight * 0.088; };
}

var STAGE_W = 1366, STAGE_H = 768;

function adjustFontSize(c, t, b, maxPct) {
    if (!c || !t) return;
    if (!c.clientHeight || !c.clientWidth) return;
    var maxLimit = c.clientHeight * (maxPct || 0.075);
    var bs = Math.max(6, Math.min(b || getBaseFontSize(c), maxLimit));
    /* v3.4.10: a LETRA projetada (.textual-content) NUNCA quebra linha — linha é linha:
       a fonte encolhe até a maior linha caber na largura do telão. Antes o white-space:normal
       deixava o navegador partir linhas compridas (ex.: "(SERVAS)" caindo sozinho para baixo). */
    var nowrap = t.classList && t.classList.contains('textual-content');
    t.style.whiteSpace = nowrap ? 'nowrap' : 'normal';
    t.style.wordBreak = nowrap ? 'normal' : 'break-word';
    t.style.fontSize = bs + 'px';
    if (nowrap) {
        var mw = 0, wLim = t.clientWidth || c.clientWidth;
        t.querySelectorAll('div').forEach(function (d) { if (d.scrollWidth > mw) mw = d.scrollWidth; });
        if (mw > wLim && mw > 0) { bs = Math.max(6, bs * (wLim / mw) * 0.995); t.style.fontSize = bs + 'px'; }
    }

    var re2 = c.querySelector('.verse-ref-projector');
    if (re2) {
        re2.style.fontSize = Math.max(6, bs * 0.55) + 'px';
        re2.style.marginTop = Math.max(4, c.clientHeight * 0.064) + 'px';
    }

    var style = window.getComputedStyle(c);
    var availH = c.clientHeight - (parseFloat(style.paddingTop) || 0) - (parseFloat(style.paddingBottom) || 0);
    var availW = c.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0);
    var ts2 = bs, s2 = 0;
    while ((t.scrollHeight > availH || t.scrollWidth > availW) && ts2 > 6 && s2 < 200) {
        ts2 *= 0.95;
        t.style.fontSize = ts2 + 'px';
        if (re2) re2.style.fontSize = Math.max(4, ts2 * 0.55) + 'px';
        s2++;
    }
}

function aplicarFontesStage(stage) {
    var c = stage.querySelector('.preview-bible'), te = c ? c.querySelector('.verse-text-projector') : null;
    if (c && te) adjustFontSize(c, te, getBaseFontSize(c));
    var w = stage.querySelector('.preview-textual'), ct = w ? w.querySelector('.textual-content') : null;
    var z = w ? w.querySelector('.textual-zone') : null;
    if (z && ct) adjustFontSize(z, ct, z.clientHeight * 0.09, 0.114);
    else if (w && ct) adjustFontSize(w, ct, w.clientHeight * 0.06);
    var dt = stage.querySelector('.default-msg-text');
    if (dt) dt.style.fontSize = (STAGE_H * 0.08) + 'px';
}

function ajustarEscalaProj() {
    var r = document.getElementById('projector-root');
    var stage = document.getElementById('proj-stage');
    if (!r || !stage) return;
    if (r.clientWidth < 10 || r.clientHeight < 10) return;
    var k = Math.min(r.clientWidth / STAGE_W, r.clientHeight / STAGE_H);
    if (k > 0 && isFinite(k)) stage.style.transform = 'scale(' + k + ')';
}

function posAtualizacao(stage) {
    aplicarFontesStage(stage);
    ajustarEscalaProj();
    requestAnimationFrame(ajustarEscalaProj);
    setTimeout(ajustarEscalaProj, 100);
    setTimeout(ajustarEscalaProj, 300);
    setTimeout(ajustarEscalaProj, 800);
    setTimeout(function () {
        var st = document.getElementById('proj-stage');
        if (st) aplicarFontesStage(st);
        ajustarEscalaProj();
    }, 1200);
}

function applyDim(html) {
    if (AppState.dimActive && !AppState.isBlank && AppState.currentProjectedType !== 'gallery') {
        return `<div style="opacity:${AppState.dimOpacity};width:100%;height:100%;">${html}</div>`;
    }
    return html;
}

// =============================================================================
// NOVO: Projeta a imagem de transição (quando definida) em vez da tela preta.
// Retorna true se projetou uma imagem, false se deve ir para tela preta (padrão).
// =============================================================================
function projectTransitionImage() {
    if (!window.AppState || !AppState.transitionImageId) return false;
    let img = AppState.galleryImages.find(i => i.id === AppState.transitionImageId);
    if (!img) return false; // imagem foi removida da galeria — volta ao padrão
    AppState.currentProjectedType = 'gallery';
    AppState.activeMediaURL = img.data;
    AppState.activeGalleryImageId = img.id;
    AppState.isBlank = false;
    // NOVO: ao cair na transição, a seleção de slides do louvor acompanha o slide
    // em que ele terminou — assim as setas seguem com o FOCO total no louvor
    // (selecionar, aguardando para projetar) e nunca na imagem de transição.
    if (AppState.currentHymn && AppState.currentHymn.qtd_slides) {
        AppState.awaitingSlideIndex = Math.max(0, Math.min(AppState.currentSlideIndex || 0, AppState.currentHymn.qtd_slides - 1));
    }
    let t = document.getElementById('active-hymn-title');
    if (t) t.innerText = '→ TRANSIÇÃO';
    updateLocalPreview();
    sendStateToProjector(); /* v3.4.25: não fura o congelamento */
    if (typeof updateButtonsUI === 'function') updateButtonsUI();
    if (typeof updateStatusBadge === 'function') updateStatusBadge();
    return true;
}

function getCurrentDisplayHTML() {
    if (AppState.isBlank) return '<div class="w-full h-full bg-black"></div>';
    if (AppState.currentProjectedType === 'gallery' && AppState.activeMediaURL) {
        if (typeof SmartMediaSystem !== 'undefined') return `<div class="w-full h-full relative overflow-hidden">${SmartMediaSystem.getHTML(AppState.activeMediaURL, 'thumb')}</div>`;
        return `<div class="w-full h-full"><img src="${AppState.activeMediaURL}" class="w-full h-full object-cover"></div>`;
    }
    if (AppState.currentProjectedType === 'biblia' && AppState.activeBibleVerseHtml) return AppState.activeBibleVerseHtml;
    if (AppState.currentProjectedType === 'louvor' && AppState.currentHymn) {
        if (AppState.currentHymn.isTextual) {
            let s = AppState.currentHymn.slidesText[AppState.currentSlideIndex], c = s;
            /* v3.3.14: título do quadro em TODOS os slides textuais (C27 e Adicionados).
               Antes só o slide 1 mostrava — o título vinha do cabeçalho #...# gravado no
               texto do slide 1; nos JPGs das outras bibliotecas o título já vem impresso
               na imagem de cada slide. Fonte: cabeçalho do slide 1; fallback: h.title. */
            let h0 = (AppState.currentHymn.slidesText[0] || '').split('\n\n')[0] || '';
            let tituloFixo = h0.startsWith('#') ? h0.replace(/^#+/, '').replace(/#+$/, '').trim() : '';
            if (!tituloFixo) tituloFixo = String(AppState.currentHymn.title || '').trim();
            tituloFixo = tituloFixo.replace(/^#+/, '').replace(/#+$/, '').trim();
            let formattedTitle = tituloFixo ? escapeHtml(tituloFixo) : '';
            if (formattedTitle.includes('(')) formattedTitle = formattedTitle.replace('(', '<br><span style="font-size: 0.82em; opacity: 0.9;">(') + '</span>';
            /* v3.3.19: título ancorado DENTRO da caixa do fundo_inicial (medida: 4,3%..25,1%),
               centrado verticalmente — 1 linha: fonte maior; 2 linhas (máx.): fonte menor. */
            let titulo2L = formattedTitle.includes('<br>');
            /* v3.3.20: fonte ÚNICA para 1 ou 2 linhas (5.8vmin, como sempre foi) — só a
               centralização na caixa (4,3%..25,1%) permanece; 2 linhas cabem com folga. */
            let t = formattedTitle ? `<div class="textual-title" data-lines="${titulo2L ? 2 : 1}" style="position:absolute;top:4.3%;height:20.8%;left:3%;width:94%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;font-size:clamp(20px, 5.8vmin, 58px);line-height:1.22;letter-spacing:0.07em;font-weight:800;color:#fbbf24;text-shadow:0 2px 10px rgba(0,0,0,0.95);pointer-events:none;z-index:20;">${formattedTitle}</div>` : '';
            if (s.startsWith('#')) {
                let p = s.split('\n\n');
                c = p.slice(1).join('\n\n') || '';
            }
            let finalBadge = (AppState.currentSlideIndex === AppState.currentHymn.qtd_slides - 1) ? '<div style="position:absolute;bottom:12px;right:18px;font-size:12px;font-weight:700;letter-spacing:0.15em;text-transform:uppercase;color:#cbd5e1;opacity:0.55;pointer-events:none;z-index:30;">FINAL</div>' : '';
            /* v3.3.2: fundo por imagem (modelo C27) — inicial para o slide 1, estrofes para os demais; sem imagem, fica o gradiente */
            let fg = (AppState.currentSlideIndex === 0 ? (AppState.currentHymn.fundo_inicial || '') : (AppState.currentHymn.fundo_estrofes || ''));
            let bg = fg ? `<img src="${fg}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;" onerror="this.remove()">` : '';
            return `<div class="preview-textual w-full h-full relative px-10" style="background: radial-gradient(circle at 50% 35%, #1e3a8a 0%, #0f172a 45%, #020617 100%); font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">${bg}${t}<div class="textual-zone" style="position:absolute;left:0;right:0;top:27%;bottom:7%;display:flex;align-items:center;justify-content:center;z-index:10;"><div class="textual-container w-full flex justify-start" style="max-width: 84%; padding-left: 5%;"><div class="textual-content font-semibold text-white uppercase" style="text-align: left; width: 100%; font-weight: 600; line-height: 1.72; letter-spacing: 0.02em; text-shadow: 0 1px 4px rgba(0,0,0,0.8), 0 2px 12px rgba(0,0,0,0.9);">${typeof formatHymnText === 'function' ? formatHymnText(c) : c}</div></div></div>${finalBadge}</div>`;
        } else {
            let u = typeof getImageURL === 'function' ? getImageURL(AppState.currentHymn, AppState.currentSlideIndex) : '';
            return `<div class="w-full h-full"><img src="${u}" data-original-src="${u}" class="w-full h-full object-cover" onerror="this.onerror=null;this.src='data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%231f2937%22%2F%3E%3Ctext%20fill%3D%22%23ef4444%22%20x%3D%2250%25%22%20y%3D%2250%25%22%20text-anchor%3D%22middle%22%20dy%3D%22.3em%22%3Eimagem%20n%C3%A3o%20encontrada%3C%2Ftext%3E%3C%2Fsvg%3E';console.error('[ALERTA DE DIRETÓRIO] '+this.getAttribute('data-original-src'));"></div>`;
        }
    }
    return '<div class="w-full h-full flex items-center justify-center bg-black default-msg-text" style="color:#64748b;font-weight:900;letter-spacing:0.3em;text-transform:uppercase;text-shadow:2px 2px 4px rgba(0,0,0,0.5);">IGREJA CRISTÃ MARANATA</div>';
}

async function updateLocalPreview() {
    /* v3.4.25: congelamento trava SÓ o telão — o preview do console segue atualizando */
    let pc = document.getElementById('preview-slide-content'); if (!pc) return;
    let nh = applyDim(getCurrentDisplayHTML());
    if (nh !== AppState.lastConsoleHtml) { pc.innerHTML = nh; AppState.lastConsoleHtml = nh; }
    void pc.offsetHeight;

    if (AppState.currentProjectedType === 'biblia' && !AppState.isBlank) { /* v3.4.25 */
        const c = pc.querySelector('.preview-bible'), te = c?.querySelector('.verse-text-projector');
        if (c && te) { adjustFontSize(c, te, getBaseFontSize(c)); }
    }
    if (AppState.currentProjectedType === 'louvor' && AppState.currentHymn && AppState.currentHymn.isTextual && !AppState.isBlank) { /* v3.4.25 */
        const wrapper = pc.querySelector('.preview-textual'), content = pc.querySelector('.textual-content'), title = pc.querySelector('.textual-title');
        /* v3.3.20: fonte única do título (6,8% como antes) para 1 ou 2 linhas. */
        if (title) title.style.fontSize = (pc.clientHeight * 0.068) + 'px';
        /* v3.3.17: a letra vive na .textual-zone (abaixo da área do título, 27%..93%);
           o ajuste de fonte passa a medir a zona, não o slide inteiro. */
        const zone = pc.querySelector('.textual-zone');
        if (zone && content) adjustFontSize(zone, content, zone.clientHeight * 0.09, 0.114);
        else if (wrapper && content) adjustFontSize(wrapper, content, wrapper.clientHeight * 0.06);
    }
    const dt = pc.querySelector('.default-msg-text'); if (dt) dt.style.fontSize = (pc.clientHeight * 0.08) + 'px';
    if (typeof updateMediaControlsUI === 'function') updateMediaControlsUI();
    updateStatusBadge();
}
window.addEventListener('resize', updateLocalPreview);
window.addEventListener('resize', () => {
    requestAnimationFrame(ajustarEscalaProj);
    setTimeout(ajustarEscalaProj, 150);
    setTimeout(ajustarEscalaProj, 500);
});

function updateMediaControlsUI() {
    let slideControls = document.getElementById('slide-controls');
    let mediaControls = document.getElementById('media-controls');
    let mediaProgress = document.getElementById('media-progress-container');
    if (!slideControls || !mediaControls) return;

    let isVideo = false;
    if (AppState.currentProjectedType === 'gallery' && AppState.activeMediaURL) {
        if (typeof SmartMediaSystem !== 'undefined') {
            let m = SmartMediaSystem.parseMedia(AppState.activeMediaURL);
            if (m && (m.type === 'youtube' || m.type === 'video' || m.type === 'raw_html')) isVideo = true;
        } else if (typeof AppState.activeMediaURL === 'string' && AppState.activeMediaURL.startsWith('<video')) {
            isVideo = true;
        }
    }

    if (isVideo) {
        slideControls.classList.add('hidden'); slideControls.classList.remove('flex');
        mediaControls.classList.remove('hidden'); mediaControls.classList.add('flex');
        if (mediaProgress) mediaProgress.classList.remove('hidden');
    } else {
        slideControls.classList.remove('hidden'); slideControls.classList.add('flex');
        mediaControls.classList.add('hidden'); mediaControls.classList.remove('flex');
        if (mediaProgress) mediaProgress.classList.add('hidden');
    }
}

function handleMediaHeartbeat(data) {
    window._lastMediaHB = data;
    if (AppState.currentProjectedType === 'gallery' && AppState.activeMediaURL && typeof data.time === 'number' && data.time > 0) { window._mediaResume = { url: AppState.activeMediaURL, time: data.time, paused: data.state === 'paused' }; try { window._mediaResumeByUrl = window._mediaResumeByUrl || {}; window._mediaResumeByUrl[AppState.activeMediaURL] = { time: data.time, paused: data.state === 'paused' }; } catch (e) {} }
    let progressbar = document.getElementById('media-progress-bar');
    let timeDisplay = document.getElementById('media-time-display');
    if (!progressbar || !timeDisplay || !data || !data.duration) return;
    let percent = (data.time / data.duration) * 100;
    progressbar.style.width = `${percent}%`;
    let knob = document.getElementById('media-progress-knob');
    if (knob && !window._mediaSeekDrag) knob.style.left = `${percent}%`;
    let formatTime = (s) => { s = Math.floor(s); let m = Math.floor(s / 60), sec = s % 60; return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`; };
    timeDisplay.innerText = `${formatTime(data.time)} / ${formatTime(data.duration)}`;
}

function mediaSeekAt(e) {
    let c = document.getElementById('media-progress-container');
    if (!c || !window._lastMediaHB || !window._lastMediaHB.duration) return false;
    let r = c.getBoundingClientRect();
    let frac = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    sendMediaCommand('seek', Math.floor(frac * window._lastMediaHB.duration));
    let knob = document.getElementById('media-progress-knob');
    if (knob) { knob.style.transition = 'none'; knob.style.left = (frac * 100) + '%'; }
    return true;
}

(function () {
    let arrastando = false, ultimoEnvio = 0;
    document.addEventListener('mousedown', (e) => { if (e.target && e.target.closest && e.target.closest('#media-progress-container') && mediaSeekAt(e)) { arrastando = true; window._mediaSeekDrag = true; ultimoEnvio = Date.now(); } });
    document.addEventListener('mousemove', (e) => { if (!arrastando) return; let agora = Date.now(); if (agora - ultimoEnvio > 300) { ultimoEnvio = agora; mediaSeekAt(e); } });
    document.addEventListener('mouseup', (e) => { if (!arrastando) return; arrastando = false; mediaSeekAt(e); setTimeout(() => { window._mediaSeekDrag = false; let knob = document.getElementById('media-progress-knob'); if (knob) knob.style.transition = 'left 1000ms linear'; }, 1200); });
})();

function updateStatusBadge() {
    let b = document.getElementById('status-badge'); if (!b) return;
    let a = [];
    if (AppState.isFrozen) a.push('❄️ PROJETOR CONGELADO (sistema livre)'); /* v3.4.25 */
    let fb = document.getElementById('freeze-banner'); if (fb) fb.style.display = AppState.isFrozen ? 'block' : 'none';
    if (AppState.isBlank) a.push('⬛ TELA PRETA');
    if (AppState.dimActive) a.push(`🌙 ESCURECIDO ${Math.round(AppState.dimOpacity * 100)}%`);
    if (AppState.currentProjectedType === 'gallery') a.push('🖼️ GALERIA');
    if (AppState.showClock) a.push('⏰ RELÓGIO ATIVO');
    if (AppState.countdownTarget) a.push('⏳ CONTAGEM');
    b.style.display = a.length ? 'block' : 'none'; b.innerHTML = a.join(' | ');
}

async function sendStateToProjector(force) {
    if (!AppState.broadcastChannel) return;
    /* v3.4.25: congelado = o telão NÃO recebe nada novo. Exceção (force): reenvio do snapshot
       congelado — janela do telão recarregou/focou e deve reabrir exatamente na tela congelada. */
    if (AppState.isFrozen) {
        if (!force || !AppState.frozenState) return;
        let fs = AppState.frozenState;
        AppState.broadcastChannel.postMessage({ type: 'update', html: fs.html, mediaURL: null, resumeTime: null, resumePaused: false, alert: fs.alert, showClock: fs.showClock, countdown: fs.countdown });
        return;
    }
    let nh = applyDim(getCurrentDisplayHTML());
    let countdownData = { active: false, text: '' };
    if (AppState.countdownTarget) {
        let diff = AppState.countdownTarget - Date.now();
        if (diff > 0) {
            let h = Math.floor(diff / 3600000), m = Math.floor((diff % 3600000) / 60000), s = Math.floor((diff % 60000) / 1000);
            countdownData.active = true; countdownData.text = `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
        }
    }
    let mediaUrlToSend = (!AppState.isBlank && AppState.currentProjectedType === 'gallery' && AppState.activeMediaURL) ? AppState.activeMediaURL : null;
    // UNIFICADO: memória por URL — mapa vivo do console (heartbeats) com fallback no slot único antigo.
    let resumeInfo = null; if (mediaUrlToSend) { let mm = (window._mediaResumeByUrl && window._mediaResumeByUrl[mediaUrlToSend]) || (window._mediaResume && window._mediaResume.url === mediaUrlToSend ? window._mediaResume : null); if (mm && typeof mm.time === 'number' && mm.time > 0) resumeInfo = mm; }
    let resumeTime = resumeInfo ? Math.floor(resumeInfo.time) : null;
    let alertaAtual = AppState.persistentAlertText || ''; /* v3.4.25: mudou só o aviso? envia sem force */
    if (nh !== AppState.lastSentHtml || mediaUrlToSend !== AppState.lastSentMedia || force || countdownData.active || AppState.showClock || alertaAtual !== AppState.lastSentAlert) {
        AppState.lastSentHtml = nh; AppState.lastSentMedia = mediaUrlToSend; AppState.lastSentAlert = alertaAtual;
        AppState.broadcastChannel.postMessage({ type: 'update', html: nh, mediaURL: mediaUrlToSend, resumeTime: resumeTime, resumePaused: !!(resumeTime && resumeInfo && resumeInfo.paused), alert: AppState.persistentAlertText, showClock: AppState.showClock, countdown: countdownData });
    }
}

async function projectSlide() { /* v3.4.25: preview sempre roda; quem não envia no congelamento é o sendStateToProjector */ await updateLocalPreview(); await sendStateToProjector(); }
function showDefaultMessage() { if (!AppState.currentHymn && !AppState.isBlank && AppState.currentProjectedType !== 'biblia' && AppState.currentProjectedType !== 'gallery') updateLocalPreview(); }

function initBroadcastChannel() {
    AppState.broadcastChannel = new BroadcastChannel('maranata_projetor');
    let lastProjHtml = "", lastProjMedia = "";
    AppState.broadcastChannel.onmessage = (e) => {
        /* v3.4.32: depois de desativado, o telão ignora tudo — a janela nova do INICIAR recarrega limpa */
        if (window._projDesativado) return;
        if (e.data.type === 'update') {
            let r = document.getElementById('projector-root');
            if (r) {
                let stage = r.querySelector('#proj-stage');
                if (!stage) {
                    r.innerHTML = '';
                    let cw = document.createElement('div'); cw.id = 'proj-content'; cw.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:#000;'; r.appendChild(cw);
                    stage = document.createElement('div'); stage.id = 'proj-stage'; stage.style.cssText = 'width:' + STAGE_W + 'px;height:' + STAGE_H + 'px;position:relative;overflow:hidden;transform-origin:center center;background:#000;flex-shrink:0;'; cw.appendChild(stage);
                    let ap = document.createElement('div'); ap.id = 'proj-alert-ph'; ap.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:9999;'; r.appendChild(ap);
                    let cp = document.createElement('div'); cp.id = 'proj-clock-ph'; cp.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:9998;'; r.appendChild(cp);
                }
                if (e.data.mediaURL && e.data.mediaURL !== lastProjMedia) {
                    if (lastProjMedia && typeof SmartMediaSystem !== 'undefined') { try { _saveProjMediaPos(lastProjMedia); } catch(e) {} SmartMediaSystem.destroy(stage); }
                    if (typeof SmartMediaSystem !== 'undefined') {
                        stage.innerHTML = SmartMediaSystem.getHTML(e.data.mediaURL, 'player');
                        let m = SmartMediaSystem.parseMedia(e.data.mediaURL); let rt = null, rp = false;
                        // UNIFICADO: estado ao vivo do console primeiro; fallback = mapa local por URL (sobrevive a reload do console). Vai-e-volta X->Y->X nao reinicia mais.
                        if (typeof e.data.resumeTime === 'number' && e.data.resumeTime > 0) { rt = Math.floor(e.data.resumeTime); rp = !!e.data.resumePaused; } else if (window._projMediaPosMap && window._projMediaPosMap[e.data.mediaURL] && typeof window._projMediaPosMap[e.data.mediaURL].time === 'number' && window._projMediaPosMap[e.data.mediaURL].time > 0) { rt = Math.floor(window._projMediaPosMap[e.data.mediaURL].time); rp = !!window._projMediaPosMap[e.data.mediaURL].paused; }
                        if (m && m.type === 'youtube') { let pd = stage.querySelector(`#yt-player-${m.ytId}`); if (pd) SmartMediaSystem.initYouTubeAPI(pd.id, m.ytId, rt || m.startTime, (data) => { AppState.broadcastChannel.postMessage({type: 'media_heartbeat', data: data}); }); }
                        let pv = stage.querySelector('video'); if (pv) { if (rt) { try { if (pv.src && pv.src.indexOf('#') !== -1) pv.src = pv.src.split('#')[0]; } catch(e) {} pv.addEventListener('loadedmetadata', () => { try { pv.currentTime = rt; if (rp) pv.pause(); } catch(err) {} }); } pv.addEventListener('timeupdate', () => { AppState.broadcastChannel.postMessage({type: 'media_heartbeat', data: { time: pv.currentTime, duration: pv.duration, state: pv.paused ? 'paused' : 'playing' } }); }); }
                    } else stage.innerHTML = `<img src="${e.data.mediaURL}" class="w-full h-full object-cover">`;
                    lastProjMedia = e.data.mediaURL; lastProjHtml = "";
                } else if (!e.data.mediaURL && e.data.html !== lastProjHtml) {
                    if (lastProjMedia && typeof SmartMediaSystem !== 'undefined') { try { _saveProjMediaPos(lastProjMedia); } catch(e) {} SmartMediaSystem.destroy(stage); lastProjMedia = ""; }
                    stage.innerHTML = e.data.html; lastProjHtml = e.data.html; void stage.offsetHeight;
                    posAtualizacao(stage);
                }
                let ad = r.querySelector('.projector-alert');
                if (e.data.alert && e.data.alert.trim()) { if (!ad) { ad = document.createElement('div'); ad.className = 'projector-alert fade-in'; document.getElementById('proj-alert-ph').appendChild(ad); } if (ad.innerText !== e.data.alert) ad.innerText = e.data.alert; } else if (ad) ad.remove();
                let cd = r.querySelector('#proj-clock-elem');
                if (e.data.showClock) { if (!cd) { cd = document.createElement('div'); cd.id = 'proj-clock-elem'; cd.className = 'projector-clock fade-in'; document.getElementById('proj-clock-ph').appendChild(cd); } const uc = () => { if (cd) cd.innerText = new Date().toLocaleTimeString('pt-BR'); }; uc(); if (!window.clockInterval) window.clockInterval = setInterval(uc, 1000); } else if (cd) { cd.remove(); if (window.clockInterval) { clearInterval(window.clockInterval); window.clockInterval = null; } }
                let cdo = r.querySelector('#proj-countdown-elem');
                if (e.data.countdown && e.data.countdown.active) { if (!cdo) { cdo = document.createElement('div'); cdo.id = 'proj-countdown-elem'; cdo.className = 'projector-clock fade-in'; cdo.style.color = '#fbbf24'; cdo.style.right = 'auto'; cdo.style.left = '3%'; cdo.style.borderColor = 'rgba(251, 191, 36, 0.3)'; cdo.style.textShadow = '0 0 10px rgba(251, 191, 36, 0.5)'; document.getElementById('proj-clock-ph').appendChild(cdo); } if (cdo.innerText !== e.data.countdown.text) cdo.innerText = e.data.countdown.text; } else if (cdo) cdo.remove();
                ajustarEscalaProj();
            }
        } else if (e.data.type === 'media_control') { if (typeof SmartMediaSystem !== 'undefined') SmartMediaSystem.control(e.data.action, e.data.time); }
        else if (e.data.type === 'media_heartbeat') { if (typeof handleMediaHeartbeat === 'function') handleMediaHeartbeat(e.data.data); }
        else if (e.data.type === 'requestState') sendStateToProjector(true);
        else if (e.data.type === 'projector-ready') sendStateToProjector(true);
        else if (e.data.type === 'projector-closed') { let dot = document.getElementById('status-dot'), txt = document.getElementById('projector-status-text'); if (dot) dot.className = "h-1.5 w-1.5 rounded-full bg-slate-600"; if (txt && txt.innerText !== "Desativado") txt.innerText = "Desconectado"; } /* v3.4.32: não sobrescreve "Desativado" (race com o fechamento do telão) */
        /* v3.4.32: DESATIVAR PROJETOR — encerramento limpo no telão (para mídia/timers,
           mostra "PROJEÇÃO ENCERRADA" e fecha a janela) em vez de ficar órfão com erros */
        else if (e.data.type === 'projetor-desativar') {
            window._projDesativado = true;
            try { if (window.clockInterval) { clearInterval(window.clockInterval); window.clockInterval = null; } } catch (err) {}
            let rd = document.getElementById('projector-root');
            if (rd) { let sd = rd.querySelector('#proj-stage'); if (sd && typeof SmartMediaSystem !== 'undefined') { try { SmartMediaSystem.destroy(sd); } catch (err) {} }
                rd.innerHTML = '<div style="position:absolute;inset:0;background:#000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;font-family:Inter,sans-serif;text-align:center;"><div style="font-size:32px;font-weight:900;color:#fff;letter-spacing:2px;">PROJEÇÃO ENCERRADA</div><div style="font-size:15px;color:#94a3b8;">Pode fechar esta janela</div></div>'; }
            setTimeout(() => { try { window.close(); } catch (err) {} }, 250);
        }
    };
}

async function launchProjectorWindow() {
    if (AppState.projectorWindow && !AppState.projectorWindow.closed) { AppState.projectorWindow.focus(); return; }
    let u = location.href.split('#')[0].split('?')[0] + '#projetor', l = 0, t = 0, w = 1280, h = 720, si = "";
    try {
        if ('getScreenDetails' in window) { const s = await window.getScreenDetails(); const sc = s.screens.find(s => !s.isPrimary); if (sc) { l = sc.availLeft; t = sc.availTop; w = sc.width; h = sc.height; si = `(Tela 2: ${w}x${h})`; showToast(`Projeção enviada para a segunda tela`); } else { const p = s.screens.find(s => s.isPrimary); if (p) { l = p.availLeft + p.availWidth; t = p.availTop; w = p.availWidth; h = p.availHeight; } si = "(Apenas uma tela)"; showToast("Arraste a janela para o projetor."); } } else throw new Error("API não suportada");
    } catch (e) { let pW = window.screen.availWidth, pH = window.screen.availHeight, pL = window.screen.availLeft || 0; l = pL < 0 ? pL - pW : pL + pW; t = window.screen.availTop || 0; w = pW; h = pH; si = "(Fallback manual)"; showToast("Detecção automática falhou."); }
    let ah = Math.round(w * 9 / 16); if (ah > h) { w = Math.round(h * 16 / 9); ah = h; } else h = ah;
    AppState.projectorWindow = window.open(u, "MaranataProjetor", `left=${l},top=${t},width=${w},height=${h},menubar=no,toolbar=no,resizable=yes`);
    if (!AppState.projectorWindow) { alert("Permita pop-ups!"); return; }
    document.getElementById('status-dot').className = "h-1.5 w-1.5 rounded-full bg-green-500"; document.getElementById('projector-status-text').innerText = "Conectado " + si;
    updateBtnProjetorUI(); /* v3.4.32 */
    if (window.projHeartbeat) clearInterval(window.projHeartbeat);
    window.projHeartbeat = setInterval(() => {
        if (AppState.projectorWindow && !AppState.projectorWindow.closed && AppState.broadcastChannel) { if (!AppState.isFrozen) sendStateToProjector(true); }
        else if (AppState.projectorWindow && AppState.projectorWindow.closed) { clearInterval(window.projHeartbeat); document.getElementById('status-dot').className = "h-1.5 w-1.5 rounded-full bg-slate-600"; document.getElementById('projector-status-text').innerText = "Desconectado"; if (window.clockInterval) clearInterval(window.clockInterval); updateBtnProjetorUI(); }
    }, 2000);
    AppState.projectorWindow.addEventListener('beforeunload', () => { if (AppState.broadcastChannel) AppState.broadcastChannel.postMessage({type: 'projector-closed'}); });
    AppState.projectorWindow.addEventListener('load', () => sendStateToProjector(true));
    AppState.projectorWindow.addEventListener('focus', () => sendStateToProjector(true));
}

/* ===== v3.4.32: DESATIVAR PROJETOR =====
   O botão INICIAR PROJEÇÃO virou toggle: com o telão aberto ele muda para
   DESATIVAR PROJETOR e encerra a projeção com tela limpa + fecha a janela,
   evitando telão órfão (conteúdo parado/erros) quando o app é fechado. */
function toggleProjetor() { if (AppState.projectorWindow && !AppState.projectorWindow.closed) desativarProjetor(); else launchProjectorWindow(); }

function desativarProjetor() {
    try { if (AppState.broadcastChannel) AppState.broadcastChannel.postMessage({ type: 'projetor-desativar' }); } catch (e) {}
    try { if (AppState.projectorWindow && !AppState.projectorWindow.closed) AppState.projectorWindow.close(); } catch (e) {}
    AppState.projectorWindow = null;
    if (window.projHeartbeat) { clearInterval(window.projHeartbeat); window.projHeartbeat = null; }
    let dot = document.getElementById('status-dot'), txt = document.getElementById('projector-status-text');
    if (dot) dot.className = "h-1.5 w-1.5 rounded-full bg-slate-600";
    if (txt) txt.innerText = "Desativado";
    updateBtnProjetorUI();
    showToast("Projetor desativado — janela de projeção encerrada");
}

function updateBtnProjetorUI() {
    let b = document.getElementById('btn-projecao'); if (!b) return;
    let ativo = AppState.projectorWindow && !AppState.projectorWindow.closed;
    if (ativo) { b.className = "bg-rose-600 hover:bg-rose-500 text-white px-3 py-1 rounded-md text-[9px] font-black flex items-center gap-1 shadow"; b.innerHTML = '<i class="fa-solid fa-plug-circle-xmark"></i> DESATIVAR PROJETOR'; b.title = "Encerra a projeção e fecha a janela do telão"; }
    else { b.className = "bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1 rounded-md text-[9px] font-black flex items-center gap-1 shadow"; b.innerHTML = '<i class="fa-solid fa-external-link"></i> INICIAR PROJEÇÃO'; b.title = "Abre a janela de projeção"; }
}
updateBtnProjetorUI(); /* v3.4.32: estado correto do botão já no carregamento */

function startProjectorMode() { initBroadcastChannel(); setTimeout(() => { AppState.broadcastChannel.postMessage({type: 'requestState'}); }, 100); setTimeout(() => { if (AppState.broadcastChannel) AppState.broadcastChannel.postMessage({type: 'projector-ready'}); }, 500); }

function toggleBlank() { /* v3.4.25: liberado no congelamento — muda só o console; telão recebe ao descongelar */ AppState.isBlank = !AppState.isBlank; projectSlide(); updateButtonsUI(); }

async function toggleFreeze() {
    if (!AppState.isFrozen && !AppState.currentHymn && AppState.currentProjectedType !== 'biblia' && AppState.currentProjectedType !== 'gallery' && !AppState.isBlank) { showToast("Nada para congelar"); return; }
    AppState.isFrozen = !AppState.isFrozen;
    if (AppState.isFrozen) {
        /* v3.4.25: congela o quadro INTEIRO do telão (conteúdo + aviso/relógio/contagem como estão AGORA) */
        let cdF = { active: false, text: '' };
        if (AppState.countdownTarget) { let diff = AppState.countdownTarget - Date.now(); if (diff > 0) { let h = Math.floor(diff / 3600000), m = Math.floor((diff % 3600000) / 60000), s = Math.floor((diff % 60000) / 1000); cdF = { active: true, text: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` }; } }
        AppState.frozenState = { html: applyDim(getCurrentDisplayHTML()), alert: AppState.persistentAlertText || '', showClock: AppState.showClock, countdown: cdF };
        await updateLocalPreview(); showToast("Projetor congelado — o sistema segue liberado"); if (AppState.currentProjectedType === 'gallery') sendMediaCommand('pause', null, true); /* v3.4.27: pausa o telão NO ato de congelar */
    }
    else { AppState.frozenState = null; await updateLocalPreview(); await sendStateToProjector(true); showToast("Descongelado"); }
    updateButtonsUI(); updateStatusBadge();
}

function toggleClock() { /* v3.4.25: liberado no congelamento */ AppState.showClock = !AppState.showClock; updateButtonsUI(); updateStatusBadge(); sendStateToProjector(true); }

function updateButtonsUI() {
    let b = document.getElementById('btn-blank'); if (b) b.innerHTML = `<i class="fa-regular fa-eye-slash mr-2"></i> ${AppState.isBlank ? "Restaurar" : "Tela Preta"}`;
    let c = document.getElementById('btn-clock'); if (c) { if (AppState.showClock) { c.classList.add('bg-red-700', 'text-white'); c.classList.remove('bg-slate-800', 'text-emerald-400'); } else { c.classList.remove('bg-red-700', 'text-white'); c.classList.add('bg-slate-800', 'text-emerald-400'); } }
    let f = document.getElementById('btn-freeze'); if (f) { if (AppState.isFrozen) { f.classList.add('btn-freeze-active'); f.innerHTML = `<i class="fa-solid fa-lock mr-2"></i> DESCONGELAR`; } else { f.classList.remove('btn-freeze-active'); f.innerHTML = `<i class="fa-solid fa-snowflake mr-2"></i> Congelar`; } }
    let d = document.getElementById('btn-dim'); if (d) { if (AppState.dimActive) { d.classList.add('bg-amber-700', 'text-white'); d.classList.remove('bg-slate-700', 'text-slate-300'); d.innerText = 'Desativar'; } else { d.classList.remove('bg-amber-700', 'text-white'); d.classList.add('bg-slate-700', 'text-slate-300'); d.innerText = 'Ativar'; } }
}

function arquivoLemaPorData() { /* v3.4.28: o lema 2027 entra automaticamente em 01/01/2027 00:00 (relógio do console) */ return (new Date() >= new Date(2027, 0, 1, 0, 0, 0)) ? { img: 'LEMA2027.PNG', ano: '2027' } : { img: 'LEMA.PNG', ano: '2026' }; }
function projectLema() { /* v3.4.25: liberado no congelamento · v3.4.28: escolhe o lema do ano corrente */ document.activeElement?.blur(); let L = arquivoLemaPorData(); AppState.currentProjectedType = 'gallery'; AppState.activeMediaURL = toAbsoluteURL(L.img); AppState.activeGalleryImageId = 'lema_static'; AppState.isBlank = false; document.getElementById('active-hymn-title').innerText = 'LEMA ' + L.ano; addToHistory({type: 'gallery', id: 'lema', title: 'LEMA ' + L.ano}); updateLocalPreview(); sendStateToProjector(); updateButtonsUI(); }
function verificarTrocaLemaPorAno() { /* v3.4.28: se o LEMA 2026 estiver projetado na virada de 01/01/2027, troca sozinho para o 2027 (congelado: só o preview muda; telão recebe ao descongelar) */ if (!window.AppState || AppState._lema2027Aplicado || typeof toAbsoluteURL !== 'function') return; if (new Date() < new Date(2027, 0, 1, 0, 0, 0)) return; if (AppState.currentProjectedType === 'gallery' && AppState.activeGalleryImageId === 'lema_static' && typeof AppState.activeMediaURL === 'string' && AppState.activeMediaURL.indexOf('LEMA.PNG') !== -1) { AppState._lema2027Aplicado = true; AppState.activeMediaURL = toAbsoluteURL('LEMA2027.PNG'); let tL = document.getElementById('active-hymn-title'); if (tL) tL.innerText = 'LEMA 2027'; updateLocalPreview(); sendStateToProjector(); updateButtonsUI(); if (typeof showToast === 'function') showToast('Lema 2027 entrou automaticamente'); } }
setInterval(verificarTrocaLemaPorAno, 30000); setTimeout(verificarTrocaLemaPorAno, 1500); /* v3.4.28 */

function setAlert(txt) { let inp = document.getElementById('alert-input'); if (inp) { inp.value = txt; inp.focus(); } }
function sendPersistentAlert() { let inp = document.getElementById('alert-input'); if (!inp) return; let txt = inp.value.trim(); if (!txt) { showToast("Digite o aviso"); return; } AppState.persistentAlertText = txt; let area = document.getElementById('alert-persistent-area'), disp = document.getElementById('alert-text-display'); if (area && disp) { disp.innerText = txt; area.classList.remove('hidden'); area.classList.add('flex'); } inp.value = ''; sendStateToProjector(); updateStatusBadge(); showToast("Aviso enviado"); } /* v3.4.25 */
function dismissAlert() { AppState.persistentAlertText = ""; let area = document.getElementById('alert-persistent-area'); if (area) { area.classList.add('hidden'); area.classList.remove('flex'); } sendStateToProjector(); /* v3.4.25 */ updateStatusBadge(); showToast("Aviso removido"); }

let countdownInterval = null;

function toggleCountdown() { /* v3.4.25: liberado no congelamento */ if (AppState.countdownTarget) { stopCountdown(); showToast("Contagem cancelada"); } else openModal('countdown-modal'); }

function stopCountdown() {
    AppState.countdownTarget = null;
    if (countdownInterval) { clearInterval(countdownInterval); countdownInterval = null; }
    let btn = document.getElementById('btn-countdown');
    if (btn) btn.classList.remove('bg-amber-700', 'text-white');
    updateStatusBadge();
    sendStateToProjector(true);
}

function closeCountdownModal() { closeModal('countdown-modal'); }

function startCountdownFromModal() {
    let inp = document.getElementById('countdown-input');
    if (!inp || !inp.value) { showToast("Digite um horário válido"); return; }
    let parts = inp.value.split(':'), h = parseInt(parts[0]), m = parseInt(parts[1]);
    if (isNaN(h) || isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) { showToast("Horário inválido. Use HH:MM"); return; }
    let now = new Date();
    let target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0);
    if (target.getTime() <= now.getTime()) target.setDate(target.getDate() + 1);
    AppState.countdownTarget = target.getTime();
    if (countdownInterval) clearInterval(countdownInterval);
    countdownInterval = setInterval(() => {
        if (!AppState.countdownTarget) { clearInterval(countdownInterval); countdownInterval = null; return; }
        if (AppState.countdownTarget - Date.now() <= 0) { stopCountdown(); showToast("Hora do culto!"); }
        else { sendStateToProjector(); updateStatusBadge(); } /* v3.4.25: tick não força (não fura o congelamento) */
    }, 1000);
    let btn = document.getElementById('btn-countdown');
    if (btn) btn.classList.add('bg-amber-700', 'text-white');
    closeCountdownModal();
    updateStatusBadge();
    sendStateToProjector(true);
    showToast("Contagem iniciada");
}

function updateDimOpacity() { let s = document.getElementById('dim-slider'); if (s) { AppState.dimOpacity = parseFloat(s.value); if (AppState.dimActive) { updateLocalPreview(); sendStateToProjector(); updateStatusBadge(); } } }
function toggleDim() { AppState.dimActive = !AppState.dimActive; updateLocalPreview(); sendStateToProjector(); updateButtonsUI(); updateStatusBadge(); showToast(AppState.dimActive ? "Escurecimento ativado" : "Escurecimento desativado"); }

function _saveProjMediaPos(url) {
    let pos = null, paused = false;
    if (typeof SmartMediaSystem !== 'undefined' && SmartMediaSystem.activeYTPlayer) { try { let yt = SmartMediaSystem.activeYTPlayer; pos = yt.getCurrentTime(); paused = yt.getPlayerState() === 2; } catch(e) {} }
    if (pos === null) { let pv = document.querySelector('#proj-stage video'); if (pv) { pos = pv.currentTime; paused = pv.paused; } }
    if (pos !== null && pos > 0) { window._projMediaPos = { url: url, time: pos, paused: paused }; try { window._projMediaPosMap = window._projMediaPosMap || {}; window._projMediaPosMap[url] = { time: pos, paused: paused }; } catch (e) {} }
}

function sendMediaCommand(action, time, forcar) {
    /* v3.4.27: congelado NÃO controla o vídeo do telão — só o preview local.
       forcar=true é só para a pausa automática NO ato de congelar. */
    if (AppState.broadcastChannel && (!AppState.isFrozen || forcar)) AppState.broadcastChannel.postMessage({ type: 'media_control', action: action, time: time });
    let vids = document.querySelectorAll('#preview-slide-content video');
    vids.forEach(vid => {
        if (action === 'play') vid.play().catch(() => {});
        else if (action === 'pause') vid.pause();
        else if (action === 'restart') { vid.currentTime = 0; vid.play().catch(() => {}); }
        else if (action === 'seek') vid.currentTime = time || 0;
        else if (action === 'back10') vid.currentTime = Math.max(0, vid.currentTime - 10);
        else if (action === 'fwd10') vid.currentTime = vid.currentTime + 10;
    });
}

if (!window.clearProjectionScreen) {
    window.clearProjectionScreen = function () {
        if (!window.AppState) return;
        try { if (document.activeElement) document.activeElement.blur(); } catch (err) {}
        AppState.currentHymn = null;
        AppState.currentBibleState = null;
        AppState.activeBibleVerseHtml = '';
        AppState.activeMediaURL = null;
        AppState.activeGalleryImageId = null;
        AppState.selectedGalleryImageId = null;
        AppState.currentSlideIndex = 0;
        AppState.awaitingHymnKey = null;
        AppState.awaitingSlideIndex = 0;
        AppState.isBlank = false;
        let t = document.getElementById('active-hymn-title');
        if (t) t.innerText = "Nenhum Louvor";
        if (typeof updateRightPanelTitle === 'function') updateRightPanelTitle();
        if (typeof renderSlidesGrid === 'function' && !AppState.isGalleryMode) renderSlidesGrid(null);
        updateLocalPreview();
        sendStateToProjector(); /* v3.4.25: não fura o congelamento */
        updateButtonsUI();
        if (typeof atualizarDestaqueSetlist === 'function') atualizarDestaqueSetlist(null);
        showToast("Tela limpa");
    };
}

function comTrava(fn) {
    var ultimo = 0;
    return function () {
        var agora = Date.now();
        if (agora - ultimo < 100) return;
        ultimo = agora;
        fn();
    };
}

function getLouvorAguardando() {
    if (!AppState.awaitingHymnKey) return null;
    let h = AppState.activeHymns.find(x => x.db_key === AppState.awaitingHymnKey);
    if (!h || !h.qtd_slides) return null;
    if (AppState.currentProjectedType === 'louvor' && AppState.currentHymn && AppState.currentHymn.db_key === h.db_key) return null;
    return h;
}

function focoLouvorNaTransicao() {
    if (!AppState.transitionImageId || AppState.activeGalleryImageId !== AppState.transitionImageId) return null;
    if (!AppState.currentHymn || !AppState.currentHymn.qtd_slides) return null;
    if (!AppState.awaitingHymnKey) {
        AppState.awaitingHymnKey = AppState.currentHymn.db_key;
        AppState.awaitingSlideIndex = Math.max(0, Math.min(AppState.currentSlideIndex || 0, AppState.currentHymn.qtd_slides - 1));
    }
    return AppState.currentHymn;
}

function avancarInterno() {
    if (!window.AppState) return; /* v3.4.25: navegação liberada no congelamento — só o telão trava */
    if (AppState.currentProjectedType === 'louvor' && AppState.currentHymn) {
        if (AppState.currentSlideIndex < AppState.currentHymn.qtd_slides - 1) {
            AppState.currentSlideIndex++;
            if (typeof renderSlidesGrid === 'function') renderSlidesGrid(AppState.currentHymn);
            updateLocalPreview();
            sendStateToProjector();
            if (typeof scrollToActiveSlide === 'function') scrollToActiveSlide();
        } else if (!AppState.isBlank) {
            if (typeof projectTransitionImage === 'function' && projectTransitionImage()) {
                // imagem de transição projetada com sucesso — não faz toggleBlank()
            } else {
                toggleBlank();
            }
        }
    } else if (AppState.currentProjectedType === 'biblia') {
        if (typeof navBible === 'function') navBible(1);
    } else if (AppState.currentProjectedType === 'gallery') {
        var ag = (typeof getLouvorAguardando === 'function') ? getLouvorAguardando() : null;
        if (!ag && typeof focoLouvorNaTransicao === 'function') ag = focoLouvorNaTransicao();
        if (ag) {
            if (AppState.awaitingSlideIndex < ag.qtd_slides - 1) {
                AppState.awaitingSlideIndex++;
                if (typeof destacarSlidePreparacao === 'function') destacarSlidePreparacao(ag);
            }
        } else if (AppState.galleryImages && AppState.galleryImages.length > 0) {
            var ci = AppState.galleryImages.findIndex(function (i) { return i.id === AppState.activeGalleryImageId; });
            if (ci + 1 < AppState.galleryImages.length && typeof projectGalleryImage === 'function') projectGalleryImage(AppState.galleryImages[ci + 1].id, false);
            else if (!AppState.isBlank) {
                if (typeof projectTransitionImage === 'function' && projectTransitionImage()) {
                    // imagem de transição projetada
                } else {
                    toggleBlank();
                }
            }
        }
    }
}

function voltarInterno() {
    if (!window.AppState) return; /* v3.4.25: navegação liberada no congelamento */
    if (AppState.currentProjectedType === 'louvor' && AppState.currentHymn) {
        if (AppState.currentSlideIndex > 0) {
            AppState.currentSlideIndex--;
            if (typeof renderSlidesGrid === 'function') renderSlidesGrid(AppState.currentHymn);
            updateLocalPreview();
            sendStateToProjector();
            if (typeof scrollToActiveSlide === 'function') scrollToActiveSlide();
        }
    } else if (AppState.currentProjectedType === 'biblia') {
        if (typeof navBible === 'function') navBible(-1);
    } else if (AppState.currentProjectedType === 'gallery') {
        var ag2 = (typeof getLouvorAguardando === 'function') ? getLouvorAguardando() : null;
        if (!ag2 && typeof focoLouvorNaTransicao === 'function') ag2 = focoLouvorNaTransicao();
        if (ag2) {
            if (AppState.awaitingSlideIndex > 0) {
                AppState.awaitingSlideIndex--;
                if (typeof destacarSlidePreparacao === 'function') destacarSlidePreparacao(ag2);
            }
        } else if (AppState.galleryImages && AppState.galleryImages.length > 0) {
            var ci2 = AppState.galleryImages.findIndex(function (i) { return i.id === AppState.activeGalleryImageId; });
            if (ci2 - 1 >= 0 && typeof projectGalleryImage === 'function') projectGalleryImage(AppState.galleryImages[ci2 - 1].id, false);
        }
    }
}

window.avancarProjecao = comTrava(avancarInterno);
window.voltarProjecao = comTrava(voltarInterno);
window.nextSlide = window.avancarProjecao;
window.prevSlide = window.voltarProjecao;

var toggleBlankAnterior = window.toggleBlank;
var ultimoTB = 0;
window.toggleBlank = function () {
    var a = Date.now();
    if (a - ultimoTB < 100) return;
    ultimoTB = a;
    toggleBlankAnterior();
};

(function () { let mk = () => { try { if (document.getElementById('versao-sistema-badge')) return; let b = document.createElement('div'); b.id = 'versao-sistema-badge'; let vv = '3.4.3'; try { if (typeof VERSAO_SISTEMA !== 'undefined') vv = VERSAO_SISTEMA; } catch (e) {} b.textContent = 'versão ' + vv; b.style.cssText = 'position:fixed;bottom:4px;right:8px;z-index:10001;font:600 9px/1.2 system-ui,sans-serif;color:#94a3b8;background:rgba(2,6,23,.45);padding:2px 7px;border-radius:9999px;pointer-events:none;'; document.body.appendChild(b); } catch (e) {} }; if (document.body) mk(); else document.addEventListener('DOMContentLoaded', mk); })();
