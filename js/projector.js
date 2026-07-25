const getBaseFontSize = c => { if (!c || c.clientHeight === 0) return 40; return c.clientHeight * 0.07; };
function adjustFontSize(c, t, b, r) { if (!c || !t) return; const bs = b || getBaseFontSize(c); t.style.whiteSpace = 'normal'; t.style.wordBreak = 'break-word'; t.style.fontSize = bs + 'px'; if (r) r.style.fontSize = bs * 0.6 + 'px'; let s = 0, ts = Math.max(12, bs), cH = c.clientHeight, cW = c.clientWidth; while ((c.scrollHeight > cH + 5 || c.scrollWidth > cW + 5) && ts > 12 && s < 60) { ts *= 0.95; t.style.fontSize = ts + 'px'; if (r) r.style.fontSize = ts * 0.6 + 'px'; s++; void c.offsetHeight; } }

function getCurrentDisplayHTML() { 
    if (AppState.isBlank) return '<div class="w-full h-full bg-black"></div>'; 
    if (AppState.currentProjectedType === 'gallery' && AppState.activeMediaURL) {
        if (typeof SmartMediaSystem !== 'undefined') {
            return `<div class="w-full h-full relative overflow-hidden">${SmartMediaSystem.getHTML(AppState.activeMediaURL, 'thumb')}</div>`;
        }
        return `<div class="w-full h-full"><img src="${AppState.activeMediaURL}" class="w-full h-full object-cover"></div>`;
    } 
    if (AppState.currentProjectedType === 'biblia' && AppState.activeBibleVerseHtml) return AppState.activeBibleVerseHtml; 
    if (AppState.currentProjectedType === 'louvor' && AppState.currentHymn) { 
        if (AppState.currentHymn.isTextual) { 
            let s = AppState.currentHymn.slidesText[AppState.currentSlideIndex], t = '', c = s; 
            if (s.startsWith('#')) { let p = s.split('\n\n'); if(p.length){ t = `<div class="textual-title">${escapeHtml(p[0].replace(/^#|#$/g,'').trim())}</div>`; c = p.slice(1).join('\n\n')||''; } } 
            return `<div class="preview-textual w-full h-full">${t}<div class="textual-content">${formatHymnText(c)}</div></div>`; 
        } else { 
            let u = getImageURL(AppState.currentHymn, AppState.currentSlideIndex); 
            return `<div class="w-full h-full"><img src="${u}" data-original-src="${u}" class="w-full h-full object-cover" onerror="this.onerror=null;this.src='data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22100%25%22%20height%3D%22100%25%22%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%231f2937%22%2F%3E%3Ctext%20fill%3D%22%23ef4444%22%20x%3D%2250%25%22%20y%3D%2250%25%22%20text-anchor%3D%22middle%22%20dy%3D%22.3em%22%3Eimagem%20n%C3%A3o%20encontrada%3C%2Ftext%3E%3C%2Fsvg%3E';console.error('[ALERTA DE DIRETÓRIO] Arquivo não localizado: '+this.getAttribute('data-original-src'));if(!window._imageErrorNotified){window._imageErrorNotified=true;showToast('Algumas imagens falharam. Verifique o console (F12) para a lista exata.');}"></div>`; 
        } 
    } 
    return '<div class="w-full h-full flex items-center justify-center bg-black default-msg-text" style="color:#64748b;font-weight:900;letter-spacing:0.3em;text-transform:uppercase;text-shadow:2px 2px 4px rgba(0,0,0,0.5);">IGREJA CRISTÃ MARANATA</div>'; 
}

async function updateLocalPreview() { 
    if (AppState.isFrozen) return; 
    let pc = document.getElementById('preview-slide-content'); if(!pc) return; 
    let nh = getCurrentDisplayHTML(); 
    if (AppState.dimActive && !AppState.isBlank && AppState.currentProjectedType !== 'gallery') { nh = `<div style="opacity:${AppState.dimOpacity};width:100%;height:100%;">${nh}</div>`; } 
    if (nh !== AppState.lastConsoleHtml) { pc.innerHTML = nh; AppState.lastConsoleHtml = nh; } 
    void pc.offsetHeight; 
    if (AppState.currentProjectedType === 'biblia' && !AppState.isBlank && !AppState.isFrozen) { const c = pc.querySelector('.preview-bible'), te = c?.querySelector('.verse-text-projector'), re = c?.querySelector('.verse-ref-projector'); if (c && te) adjustFontSize(c, te, getBaseFontSize(c), re); } 
    if (AppState.currentProjectedType === 'louvor' && AppState.currentHymn && AppState.currentHymn.isTextual && !AppState.isBlank && !AppState.isFrozen) { const c = pc.querySelector('.preview-textual'); if (c) adjustFontSize(c, c.querySelector('.textual-content'), getBaseFontSize(c)*1.2, c.querySelector('.textual-title')); } 
    const dt = pc.querySelector('.default-msg-text'); if (dt) dt.style.fontSize = (pc.clientHeight * 0.08) + 'px'; 
    if (typeof updateMediaControlsUI === 'function') updateMediaControlsUI(); 
    updateStatusBadge(); 
}
window.addEventListener('resize', updateLocalPreview);

function updateStatusBadge() { let b = document.getElementById('status-badge'); if(!b) return; let a = []; if(AppState.isFrozen) a.push('❄️ CONGELADO'); if(AppState.isBlank) a.push('⬛ TELA PRETA'); if(AppState.dimActive) a.push(`🌙 ESCURECIDO ${Math.round(AppState.dimOpacity*100)}%`); if(AppState.currentProjectedType === 'gallery') a.push('🖼️ GALERIA'); if(AppState.showClock) a.push('⏰ RELÓGIO ATIVO'); if(AppState.countdownTarget) a.push('⏳ CONTAGEM'); b.style.display = a.length ? 'block' : 'none'; b.innerHTML = a.join(' | '); }

async function sendStateToProjector(force) { 
    if(!AppState.broadcastChannel || (AppState.isFrozen && !force)) return; 
    
    let nh = getCurrentDisplayHTML(); 
    if (AppState.dimActive && !AppState.isBlank && AppState.currentProjectedType !== 'gallery') { nh = `<div style="opacity:${AppState.dimOpacity};width:100%;height:100%;">${nh}</div>`; } 
    
    let countdownData = { active: false, text: '' };
    if (AppState.countdownTarget) {
        let diff = AppState.countdownTarget - Date.now();
        if (diff > 0) {
            let h = Math.floor(diff / 3600000), m = Math.floor((diff % 3600000) / 60000), s = Math.floor((diff % 60000) / 1000);
            countdownData.active = true;
            countdownData.text = `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
        }
    }

    let mediaUrlToSend = (AppState.currentProjectedType === 'gallery' && AppState.activeMediaURL) ? AppState.activeMediaURL : null;

    if (nh !== AppState.lastSentHtml || mediaUrlToSend !== AppState.lastSentMedia || force || countdownData.active || AppState.showClock) { 
        AppState.lastSentHtml = nh; 
        AppState.lastSentMedia = mediaUrlToSend;
        AppState.broadcastChannel.postMessage({
            type:'update', 
            html: nh, 
            mediaURL: mediaUrlToSend,
            alert: AppState.persistentAlertText, 
            showClock: AppState.showClock, 
            countdown: countdownData
        }); 
    } 
}

async function projectSlide() { if (!AppState.isFrozen) { await updateLocalPreview(); await sendStateToProjector(); } }
function showDefaultMessage() { if(!AppState.currentHymn && !AppState.isBlank && AppState.currentProjectedType !== 'biblia' && AppState.currentProjectedType !== 'gallery') updateLocalPreview(); }

function initBroadcastChannel() { 
    AppState.broadcastChannel = new BroadcastChannel('maranata_projetor'); 
    let lastProjHtml = ""; 
    let lastProjMedia = ""; 
    
    AppState.broadcastChannel.onmessage = (e) => { 
        if(e.data.type === 'update') { 
            let r = document.getElementById('projector-root'); 
            if(r) { 
                let cw = r.querySelector('#proj-content'); 
                if (!cw) { 
                    r.innerHTML = ''; 
                    cw = document.createElement('div'); cw.id = 'proj-content'; cw.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:#000;'; r.appendChild(cw); 
                    let ap = document.createElement('div'); ap.id = 'proj-alert-ph'; ap.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:9999;'; r.appendChild(ap); 
                    let cp = document.createElement('div'); cp.id = 'proj-clock-ph'; cp.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:9998;'; r.appendChild(cp); 
                } 
                
                if (e.data.mediaURL && e.data.mediaURL !== lastProjMedia) {
                    if (lastProjMedia && typeof SmartMediaSystem !== 'undefined') SmartMediaSystem.destroy(cw);
                    if (typeof SmartMediaSystem !== 'undefined') {
                        cw.innerHTML = SmartMediaSystem.getHTML(e.data.mediaURL, 'player');
                        let m = SmartMediaSystem.parseMedia(e.data.mediaURL);
                        if (m && m.type === 'youtube') {
                            let playerDiv = cw.querySelector(`#yt-player-${m.ytId}`);
                            if (playerDiv) {
                                SmartMediaSystem.initYouTubeAPI(playerDiv.id, m.ytId, m.startTime, (data) => {
                                    AppState.broadcastChannel.postMessage({type: 'media_heartbeat', data: data});
                                });
                            }
                        }
                    } else {
                        cw.innerHTML = `<img src="${e.data.mediaURL}" class="w-full h-full object-cover">`;
                    }
                    lastProjMedia = e.data.mediaURL;
                    lastProjHtml = "";
                } else if (!e.data.mediaURL && e.data.html !== lastProjHtml) {
                    if (lastProjMedia && typeof SmartMediaSystem !== 'undefined') {
                        SmartMediaSystem.destroy(cw);
                        lastProjMedia = "";
                    }
                    cw.innerHTML = e.data.html; 
                    lastProjHtml = e.data.html; 
                    void cw.offsetHeight; 
                    if (e.data.html.includes('preview-bible')) { const c = cw.querySelector('.preview-bible'), te = c?.querySelector('.verse-text-projector'), re = c?.querySelector('.verse-ref-projector'); if (c && te) adjustFontSize(c, te, getBaseFontSize(c), re); } 
                    if (e.data.html.includes('preview-textual')) { const c = cw.querySelector('.preview-textual'), te = c?.querySelector('.textual-content'), re = c?.querySelector('.textual-title'); if (c && te) adjustFontSize(c, te, getBaseFontSize(c) * 1.2, re); } 
                    if (e.data.html.includes('default-msg-text')) { const dt = cw.querySelector('.default-msg-text'); if (dt) dt.style.fontSize = (r.clientHeight * 0.08) + 'px'; } 
                }
                
                let ad = r.querySelector('.projector-alert'); if(e.data.alert && e.data.alert.trim()) { if(!ad) { ad = document.createElement('div'); ad.className = 'projector-alert fade-in'; document.getElementById('proj-alert-ph').appendChild(ad); } if (ad.innerText !== e.data.alert) ad.innerText = e.data.alert; } else if(ad) ad.remove(); 
                let cd = r.querySelector('#proj-clock-elem'); if(e.data.showClock) { if(!cd) { cd = document.createElement('div'); cd.id = 'proj-clock-elem'; cd.className = 'projector-clock fade-in'; document.getElementById('proj-clock-ph').appendChild(cd); } const uc = () => { if(cd) cd.innerText = new Date().toLocaleTimeString('pt-BR'); }; uc(); if(!window.clockInterval) window.clockInterval = setInterval(uc, 1000); } else if(cd) { cd.remove(); if(window.clockInterval) { clearInterval(window.clockInterval); window.clockInterval = null; } } 
                let cdo = r.querySelector('#proj-countdown-elem'); if(e.data.countdown && e.data.countdown.active) { if(!cdo) { cdo = document.createElement('div'); cdo.id = 'proj-countdown-elem'; cdo.className = 'projector-clock fade-in'; cdo.style.color = '#fbbf24'; cdo.style.right = 'auto'; cdo.style.left = '3%'; cdo.style.borderColor = 'rgba(251, 191, 36, 0.3)'; cdo.style.textShadow = '0 0 10px rgba(251, 191, 36, 0.5)'; document.getElementById('proj-clock-ph').appendChild(cdo); } if (cdo.innerText !== e.data.countdown.text) cdo.innerText = e.data.countdown.text; } else if(cdo) cdo.remove(); 
            } 
        } else if(e.data.type === 'media_control') {
            if (typeof SmartMediaSystem !== 'undefined') SmartMediaSystem.control(e.data.action);
        } else if(e.data.type === 'media_heartbeat') {
            if (typeof handleMediaHeartbeat === 'function') handleMediaHeartbeat(e.data.data);
        } else if(e.data.type === 'requestState') sendStateToProjector(true); 
        else if(e.data.type === 'projector-ready') sendStateToProjector(true); 
        else if(e.data.type === 'projector-closed') { document.getElementById('status-dot').className = "h
