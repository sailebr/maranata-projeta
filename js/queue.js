// ... [Mantenha o início do queue.js igual até a função updateDimOpacity] ...

function updateDimOpacity() { AppState.dimOpacity = parseFloat(document.getElementById('dim-slider').value); if (AppState.dimActive) projectSlide(); }

function toggleDim() {
    if (AppState.isFrozen) { showToast("Ação Bloqueada: a tela está congelada."); return; }
    if (AppState.isBlank) { showToast("Tela preta ativa."); return; }
    AppState.dimActive = !AppState.dimActive; updateButtonsUI(); updateStatusBadge(); projectSlide();
    showToast(AppState.dimActive ? `Escurecido ${Math.round(AppState.dimOpacity * 100)}%` : "Escurecer desativado");
}

// ... [Mantenha o meio do queue.js igual] ...

// =========================================================
// NOVAS FUNÇÕES DE MÍDIA E CONTROLES DINÂMICOS
// =========================================================

function sendMediaCommand(action) {
    if (AppState.broadcastChannel) {
        AppState.broadcastChannel.postMessage({type: 'media_control', action: action});
    }
    // Também controla localmente caso haja um vídeo MP4 rodando no console
    if (AppState.currentProjectedType === 'gallery') {
        let vids = document.querySelectorAll('#preview-slide-content video');
        vids.forEach(vid => {
            if (action === 'play') vid.play().catch(()=>{});
            else if (action === 'pause') vid.pause();
            else if (action === 'restart') { vid.currentTime = 0; vid.play().catch(()=>{}); }
        });
    }
}

// Verifica o tipo de mídia e troca os botões na interface
function updateMediaControlsUI() {
    let slideControls = document.getElementById('slide-controls');
    let mediaControls = document.getElementById('media-controls');
    if (!slideControls || !mediaControls) return;

    let isVideo = false;
    if (AppState.currentProjectedType === 'gallery' && AppState.activeMediaURL) {
        let m = SmartMediaSystem.parseMedia(AppState.activeMediaURL);
        if (m && (m.type === 'youtube' || m.type === 'video')) {
            isVideo = true;
        } else if (typeof AppState.activeMediaURL === 'string' && AppState.activeMediaURL.startsWith('<video')) {
            isVideo = true;
        }
    }

    if (isVideo) {
        slideControls.classList.add('hidden');
        mediaControls.classList.remove('hidden');
        mediaControls.classList.add('flex');
    } else {
        slideControls.classList.remove('hidden');
        slideControls.classList.add('flex');
        mediaControls.classList.add('hidden');
    }
}

// Recebe o tempo do vídeo do projetor e desenha a barra
function handleMediaHeartbeat(data) {
    let progressbar = document.getElementById('media-progress-bar');
    let timeDisplay = document.getElementById('media-time-display');
    if (!progressbar || !timeDisplay || !data.duration) return;

    let percent = (data.time / data.duration) * 100;
    progressbar.style.width = `${percent}%`;

    let formatTime = (s) => {
        s = Math.floor(s);
        let m = Math.floor(s / 60);
        let sec = s % 60;
        return `${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`;
    };

    timeDisplay.innerText = `${formatTime(data.time)} / ${formatTime(data.duration)}`;
}
