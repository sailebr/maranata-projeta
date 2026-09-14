if (typeof window.getBaseFontSize === 'undefined') {
    window.getBaseFontSize = function(c) { 
        if (!c || c.clientHeight === 0) return 40; 
        return c.clientHeight * 0.07; 
    };
}

function adjustFontSize(c, t, b) { 
    if (!c || !t) return; 
    const maxLimit = c.clientHeight * 0.045;
    const bs = Math.min(b || getBaseFontSize(c), maxLimit); 
    t.style.whiteSpace = 'normal'; 
    t.style.wordBreak = 'break-word'; 
    t.style.fontSize = bs + 'px'; 
    
    let s = 0, ts = Math.max(12, bs); 
    let cH = c.clientHeight;
    let cW = c.clientWidth;
    
    while ((t.scrollHeight > cH + 5 || t.scrollWidth > cW + 5) && ts > 12 && s < 60) { 
        ts *= 0.95; 
        t.style.fontSize = ts + 'px'; 
        s++; 
        void t.offsetHeight; 
    } 
}

function applyDim(html) {
    if (AppState.dimActive && !AppState.isBlank && AppState.currentProjectedType !== 'gallery') {
        return `<div style="opacity:${AppState.dimOpacity};width:100%;height:100%;">${html}</div>`;
    }
    return html;
}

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
            if (s.startsWith('#')) { 
                let p = s.split('\n\n'); 
                if (p.length) { 
                    let rawTitle = p[0].replace(/^#|#$/g,'').trim();
                    let formattedTitle = escapeHtml(rawTitle);
                    if (formattedTitle.includes('(')) {
                        formattedTitle = formattedTitle.replace('(', '<br><span style="font-size: 0.82em; opacity: 0.9;">(') + '</span>';
                    }

                    // Título em destaque com tamanho fixado proporcionalmente à tela (não é reduzido pelo script)
                    t = `<div class="textual-title" style="position:absolute;top:3.5%;left:3%;width:94%;text-align:center;font-size:clamp(20px, 5.8vmin, 58px);line-height:1.22;letter-spacing:0.07em;font-weight:800;color:#fbbf24;text-shadow:0 2px 10px rgba(0,0,0,0.95);pointer-events:none;z-index:20;">${formattedTitle}</div>`; 
                    c = p.slice(1).join('\n\n') || ''; 
                } 
            } 
            
            let isLastSlide = (AppState.currentSlideIndex === AppState.currentHymn.qtd_slides - 1);
            let finalBadge = isLastSlide 
                ? '<div style="position:absolute;bottom:12px;right:18px;font-size:12px;font-weight:700;letter-spacing:0.15em;text-transform:uppercase;color:#cbd5e1;opacity:0.55;pointer-events:none;z-index:30;">FINAL</div>' 
                : '';

            return `
                <div class="preview-textual w-full h-full relative flex flex-col justify-center items-center px-10 pt-20 pb-8" style="background: radial-gradient(circle at 50% 35%, #1e3a8a 0%, #0f172a 45%, #020617 100%); font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
                    ${t}
                    <div class="textual-container w-full flex justify-start" style="max-width: 84%; padding-left: 5%;">
                        <div class="textual-content font-semibold text-white uppercase" style="text-align: left; width: 100%; font-weight: 600; line-height: 1.72; letter-spacing: 0.02em; text-shadow: 0 1px 4px rgba(0,0,0,0.8);">
                            ${formatHymnText(c)}
                        </div>
                    </div>
                    ${finalBadge}
                </div>
            `; 
        } else { 
            let u = getImageURL(AppState.currentHymn, AppState.currentSlideIndex); 
            return `<div class="w-full h-full"><img src="${u}" data-original-src="${u}" class="w-full h-full object-cover" onerror="this.onerror=null;this.src='data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%231f2937%22%2F%3E%3Ctext%20fill%3D%22%23ef4444%22%20x%3D%2250%25%22%20y%3D%2250%25%22%20text-anchor%3D%22middle%22%20dy%3D%22.3em%22%3Eimagem%20n%C3%A3o%20encontrada%3C%2Ftext%3E%3C%2Fsvg%3E';console.error('[ALERTA DE DIRETÓRIO] Arquivo não localizado: '+this.getAttribute('data-original-src'));if(!window._imageErrorNotified){window._imageErrorNotified=true;showToast('Algumas imagens falharam. Verifique o console (F12) para a lista exata.');}"></div>`; 
        } 
    } 
    return '<div class="w-full h-full flex items-center justify-center bg-black default-msg-text" style="color:#64748b;font-weight:900;letter-spacing:0.3em;text-transform:uppercase;text-shadow:2px 2px 4px rgba(0,0,0,0.5);">IGREJA CRISTÃ MARANATA</div>'; 
}

async function updateLocalPreview() { 
    if (AppState.isFrozen) return; 
    let pc = document.getElementById('preview-slide-content'); if (!pc) return; 
    let nh = applyDim(getCurrentDisplayHTML()); 
    if (nh !== AppState.lastConsoleHtml) { pc.innerHTML = nh; AppState.lastConsoleHtml = nh; } 
    void pc.offsetHeight; 
    
    if (AppState.currentProjectedType === 'biblia' && !AppState.isBlank && !AppState.isFrozen) { 
        const c = pc.querySelector('.preview-bible'), te = c?.querySelector('.verse-text-projector'), re = c?.querySelector('.verse-ref-projector'); 
        if (c && te) {
            adjustFontSize(c, te, getBaseFontSize(c));
            if (re) re.style.fontSize = (parseFloat(te.style.fontSize) * 0.85) + 'px';
        }
    } 
    if (AppState.currentProjectedType === 'louvor' && AppState.currentHymn && AppState.currentHymn.isTextual && !AppState.isBlank && !AppState.isFrozen) { 
        const wrapper = pc.querySelector('.preview-textual'); 
        const content = pc.querySelector('.textual-content'); 
        const title = pc.querySelector('.textual-title'); 
        // No preview pequeno do operador, escala o título e o texto de forma independente e proporcional
        if (title) title.style.fontSize = (pc.clientHeight * 0.068) + 'px';
        if (wrapper && content) adjustFontSize(wrapper, content, wrapper.clientHeight * 0.044); 
    } 
    const dt = pc.querySelector('.default-msg-text'); if (dt) dt.style.fontSize = (pc.clientHeight * 0.08) + 'px'; 
    if (typeof updateMediaControlsUI === 'function') updateMediaControlsUI(); 
    updateStatusBadge(); 
}
window.addEventListener('resize', updateLocalPreview);

function updateStatusBadge() { 
    let b = document.getElementById('status-badge'); if (!b) return; 
    let a = []; 
    if (AppState.isFrozen) a.push('❄️ CONGELADO'); 
    if (AppState.isBlank) a.push('⬛ TELA PRETA'); 
    if (AppState.dimActive) a.push(`🌙 ESCURECIDO ${Math.round(AppState.dimOpacity * 100)}%`); 
    if (AppState.currentProjectedType === 'gallery') a.push('🖼️ GALERIA'); 
    if (AppState.showClock) a.push('⏰ RELÓGIO ATIVO'); 
    if (AppState.countdownTarget) a.push('⏳ CONTAGEM'); 
    b.style.display = a.length ? 'block' : 'none'; 
    b.innerHTML = a.join(' | '); 
}

async function sendStateToProjector(force) { 
    if (!AppState.broadcastChannel || (AppState.isFrozen && !force)) return; 
    
    let nh = applyDim(getCurrentDisplayHTML()); 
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
            type: 'update', 
            html: nh, 
            mediaURL: mediaUrlToSend,
            alert: AppState.persistentAlertText, 
            showClock: AppState.showClock, 
            countdown: countdownData
        }); 
    } 
}

async function projectSlide() { 
    if (!AppState.isFrozen) { 
        await updateLocalPreview(); 
        await sendStateToProjector(); 
    } 
}

function showDefaultMessage() { 
    if (!AppState.currentHymn && !AppState.isBlank && AppState.currentProjectedType !== 'biblia' && AppState.currentProjectedType !== 'gallery') {
        updateLocalPreview(); 
    }
}

function initBroadcastChannel() { 
    AppState.broadcastChannel = new BroadcastChannel('maranata_projetor'); 
    let lastProjHtml = ""; 
    let lastProjMedia = ""; 
    
    AppState.broadcastChannel.onmessage = (e) => { 
        if (e.data.type === 'update') { 
            let r = document.getElementById('projector-root'); 
            if (r) { 
                let cw = r.querySelector('#proj-content'); 
                if (!cw) { 
                    r.innerHTML = ''; 
                    cw = document.createElement('div'); 
                    cw.id = 'proj-content'; 
                    cw.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:#000;'; 
                    r.appendChild(cw); 
                    
                    let ap = document.createElement('div'); 
                    ap.id = 'proj-alert-ph'; 
                    ap.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:9999;'; 
                    r.appendChild(ap); 
                    
                    let cp = document.createElement('div'); 
                    cp.id = 'proj-clock-ph'; 
                    cp.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:9998;'; 
                    r.appendChild(cp); 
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
                    
                    if (e.data.html.includes('preview-bible')) { 
                        const c = cw.querySelector('.preview-bible'), te = c?.querySelector('.verse-text-projector'), re = c?.querySelector('.verse-ref-projector'); 
                        if (c && te) {
                            adjustFontSize(c, te, getBaseFontSize(c));
                            if (re) re.style.fontSize = (parseFloat(te.style.fontSize) * 0.85) + 'px';
                        }
                    } 
                    if (e.data.html.includes('preview-textual')) { 
                        const wrapper = cw.querySelector('.preview-textual'); 
                        const content = cw.querySelector('.textual-content'); 
                        // No telão, a proporção exata da Coletânea: título se impõe e o texto cabe de forma solta
                        if (wrapper && content) adjustFontSize(wrapper, content, wrapper.clientHeight * 0.044); 
                    } 
                    if (e.data.html.includes('default-msg-text')) { 
                        const dt = cw.querySelector('.default-msg-text'); 
                        if (dt) dt.style.fontSize = (r.clientHeight * 0.08) + 'px'; 
                    } 
                }
                
                let ad = r.querySelector('.projector-alert'); 
                if (e.data.alert && e.data.alert.trim()) { 
                    if (!ad) { 
                        ad = document.createElement('div'); 
                        ad.className = 'projector-alert fade-in'; 
                        document.getElementById('proj-alert-ph').appendChild(ad); 
                    } 
                    if (ad.innerText !== e.data.alert) ad.innerText = e.data.alert; 
                } else if (ad) { 
                    ad.remove(); 
                }
                
                let cd = r.querySelector('#proj-clock-elem'); 
                if (e.data.showClock) { 
                    if (!cd) { 
                        cd = document.createElement('div'); 
                        cd.id = 'proj-clock-elem'; 
                        cd.className = 'projector-clock fade-in'; 
                        document.getElementById('proj-clock-ph').appendChild(cd); 
                    } 
                    const uc = () => { if (cd) cd.innerText = new Date().toLocaleTimeString('pt-BR'); }; 
                    uc(); 
                    if (!window.clockInterval) window.clockInterval = setInterval(uc, 1000); 
                } else if (cd) { 
                    cd.remove(); 
                    if (window.clockInterval) { 
                        clearInterval(window.clockInterval); 
                        window.clockInterval = null; 
                    } 
                } 
                
                let cdo = r.querySelector('#proj-countdown-elem'); 
                if (e.data.countdown && e.data.countdown.active) { 
                    if (!cdo) { 
                        cdo = document.createElement('div'); 
                        cdo.id = 'proj-countdown-elem'; 
                        cdo.className = 'projector-clock fade-in'; 
                        cdo.style.color = '#fbbf24'; 
                        cdo.style.right = 'auto'; 
                        cdo.style.left = '3%'; 
                        cdo.style.borderColor = 'rgba(251, 191, 36, 0.3)'; 
                        cdo.style.textShadow = '0 0 10px rgba(251, 191, 36, 0.5)'; 
                        document.getElementById('proj-clock-ph').appendChild(cdo); 
                    } 
                    if (cdo.innerText !== e.data.countdown.text) cdo.innerText = e.data.countdown.text; 
                } else if (cdo) { 
                    cdo.remove(); 
                }
            } 
        } else if (e.data.type === 'media_control') { 
            if (typeof SmartMediaSystem !== 'undefined') SmartMediaSystem.control(e.data.action); 
        } else if (e.data.type === 'media_heartbeat') { 
            if (typeof handleMediaHeartbeat === 'function') handleMediaHeartbeat(e.data.data); 
        } else if (e.data.type === 'requestState') { 
            sendStateToProjector(true); 
        } else if (e.data.type === 'projector-ready') { 
            sendStateToProjector(true); 
        } else if (e.data.type === 'projector-closed') { 
            document.getElementById('status-dot').className = "h-1.5 w-1.5 rounded-full bg-slate-600"; 
            document.getElementById('projector-status-text').innerText = "Desconectado"; 
        } 
    }; 
}

async function launchProjectorWindow() { 
    if (AppState.projectorWindow && !AppState.projectorWindow.closed) { 
        AppState.projectorWindow.focus(); 
        return; 
    } 
    let u = location.href.split('#')[0].split('?')[0] + '#projetor', l = 0, t = 0, w = 1280, h = 720, si = ""; 
    try { 
        if ('getScreenDetails' in window) { 
            const s = await window.getScreenDetails(); 
            const sc = s.screens.find(s => !s.isPrimary); 
            if (sc) { 
                l = sc.availLeft; t = sc.availTop; w = sc.width; h = sc.height; si = `(Tela 2: ${w}x${h})`; 
                showToast(`Projeção enviada para a segunda tela (${w}x${h})`); 
            } else { 
                const p = s.screens.find(s => s.isPrimary); 
                if (p) { l = p.availLeft + p.availWidth; t = p.availTop; w = p.availWidth; h = p.availHeight; } 
                si = "(Apenas uma tela)"; 
                showToast("Apenas uma tela detectada. Arraste a janela para o projetor."); 
            } 
        } else throw new Error("API não suportada"); 
    } catch (e) { 
        let pW = window.screen.availWidth, pH = window.screen.availHeight, pL = window.screen.availLeft || 0; 
        l = pL < 0 ? pL - pW : pL + pW; 
        t = window.screen.availTop || 0; 
        w = pW; h = pH; 
        si = "(Fallback manual)"; 
        showToast("Detecção automática falhou. Janela enviada para posição presumida."); 
    } 
    let ah = Math.round(w * 9 / 16); 
    if (ah > h) { w = Math.round(h * 16 / 9); ah = h; } else h = ah; 
    AppState.projectorWindow = window.open(u, "MaranataProjetor", `left=${l},top=${t},width=${w},height=${h},menubar=no,toolbar=no,resizable=yes`); 
    if (!AppState.projectorWindow) { 
        alert("Pop-up bloqueado! Permita pop-ups e tente novamente."); 
        return; 
    } 
    document.getElementById('status-dot').className = "h-1.5 w-1.5 rounded-full bg-green-500"; 
    document.getElementById('projector-status-text').innerText = "Conectado " + si; 
    
    if (window.projHeartbeat) clearInterval(window.projHeartbeat); 
    window.projHeartbeat = setInterval(() => { 
        if (AppState.projectorWindow && !AppState.projectorWindow.closed && AppState.broadcastChannel) { 
            sendStateToProjector(true); 
        } else if (AppState.projectorWindow && AppState.projectorWindow.closed) { 
            clearInterval(window.projHeartbeat); 
            document.getElementById('status-dot').className = "h-1.5 w-1.5 rounded-full bg-slate-600"; 
            document.getElementById('projector-status-text').innerText = "Desconectado"; 
            if (window.clockInterval) clearInterval(window.clockInterval); 
        } 
    }, 2000); 
    
    AppState.projectorWindow.addEventListener('beforeunload', () => { 
        if (AppState.broadcastChannel) AppState.broadcastChannel.postMessage({type: 'projector-closed'}); 
    }); 
    AppState.projectorWindow.addEventListener('load', () => sendStateToProjector(true)); 
    AppState.projectorWindow.addEventListener('focus', () => sendStateToProjector(true)); 
}

function startProjectorMode() { 
    initBroadcastChannel(); 
    setTimeout(() => { AppState.broadcastChannel.postMessage({type: 'requestState'}); }, 100); 
    setTimeout(() => { if (AppState.broadcastChannel) AppState.broadcastChannel.postMessage({type: 'projector-ready'}); }, 500); 
}

function toggleBlank() { 
    if (AppState.isFrozen) { showToast("Ação Bloqueada: a tela está congelada."); return; } 
    AppState.isBlank = !AppState.isBlank; 
    projectSlide(); 
    updateButtonsUI(); 
}

async function toggleFreeze() { 
    if (!AppState.isFrozen && !AppState.currentHymn && AppState.currentProjectedType !== 'biblia' && AppState.currentProjectedType !== 'gallery' && !AppState.isBlank) { 
        showToast("Nada para congelar"); 
        return; 
    } 
    AppState.isFrozen = !AppState.isFrozen; 
    if (AppState.isFrozen) { 
        AppState.frozenState = { html: getCurrentDisplayHTML() }; 
        await updateLocalPreview(); 
        showToast("Tela congelada"); 
        if (AppState.currentProjectedType === 'gallery') { 
            sendMediaCommand('pause'); 
        } 
    } else { 
        AppState.frozenState = null; 
        await updateLocalPreview(); 
        await sendStateToProjector(true); 
        showToast("Descongelado"); 
    } 
    updateButtonsUI(); 
    updateStatusBadge(); 
}

function toggleClock() { 
    if (AppState.isFrozen) { showToast("Ação Bloqueada: a tela está congelada."); return; } 
    AppState.showClock = !AppState.showClock; 
    updateButtonsUI(); 
    updateStatusBadge(); 
    sendStateToProjector(true); 
}

function updateButtonsUI() { 
    let b = document.getElementById('btn-blank'); 
    b.innerHTML = `<i class="fa-regular fa-eye-slash mr-2"></i> ${AppState.isBlank ? "Restaurar" : "Tela Preta"}`; 
    let c = document.getElementById('btn-clock'); 
    if (AppState.showClock) { 
        c.classList.add('bg-red-700', 'text-white'); 
        c.classList.remove('bg-slate-800', 'text-emerald-400'); 
    } else { 
        c.classList.remove('bg-red-700', 'text-white'); 
        c.classList.add('bg-slate-800', 'text-emerald-400'); 
    } 
    let f = document.getElementById('btn-freeze'); 
    if (AppState.isFrozen) { 
        f.classList.add('btn-freeze-active'); 
        f.innerHTML = `<i class="fa-solid fa-lock mr-2"></i> DESCONGELAR`; 
    } else { 
        f.classList.remove('btn-freeze-active'); 
        f.innerHTML = `<i class="fa-solid fa-snowflake mr-2"></i> Congelar`; 
    } 
    let d = document.getElementById('btn-dim'); 
    if (AppState.dimActive) { 
        d.classList.add('bg-amber-700', 'text-white'); 
        d.classList.remove('bg-slate-700', 'text-slate-300'); 
        d.innerText = 'Desativar'; 
    } else { 
        d.classList.remove('bg-amber-700', 'text-white'); 
        d.classList.add('bg-slate-700', 'text-slate-300'); 
        d.innerText = 'Ativar'; 
    } 
}

function projectLema() { 
    if (AppState.isFrozen) { showToast("Ação Bloqueada: a tela está congelada."); return; } 
    document.activeElement?.blur(); 
    AppState.currentProjectedType = 'gallery'; 
    AppState.activeMediaURL = toAbsoluteURL('LEMA.PNG'); 
    AppState.activeGalleryImageId = 'lema_static'; 
    AppState.isBlank = false; 
    document.getElementById('active-hymn-title').innerText = "LEMA"; 
    addToHistory({type: 'gallery', id: 'lema', title: 'LEMA'}); 
    updateLocalPreview(); 
    sendStateToProjector(); 
    updateButtonsUI(); 
}
