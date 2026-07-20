function startRemoteServer() {
    if (typeof Peer === 'undefined') { showToast("Erro ao carregar módulo de rede."); return; }
    if (AppState.peer) AppState.peer.destroy();
    
    const peerConfig = {
        debug: 1,
        config: {
            'iceServers': [
                { urls: 'stun:stun.l.google.com:19302' },
                { urls: 'stun:stun1.l.google.com:19302' },
                {
                    urls: 'turn:openrelay.metered.ca:80',
                    username: 'openrelayproject',
                    credential: 'openrelayproject'
                },
                {
                    urls: 'turn:openrelay.metered.ca:443',
                    username: 'openrelayproject',
                    credential: 'openrelayproject'
                },
                {
                    urls: 'turn:openrelay.metered.ca:443?transport=tcp',
                    username: 'openrelayproject',
                    credential: 'openrelayproject'
                }
            ]
        }
    };

    AppState.peer = new Peer(peerConfig);
    
    AppState.peer.on('open', (id) => {
        const url = new URL(location.href);
        url.search = `?id=${id}`;
        url.hash = '';
        
        document.getElementById('remote-qr-code').innerHTML = "";
        new QRCode(document.getElementById('remote-qr-code'), { text: url.href, width: 200, height: 200 });
        document.getElementById('remote-link-display').innerText = url.href;
        document.getElementById('remote-modal').classList.remove('hidden');
        document.getElementById('remote-modal').classList.add('flex');
    });

    AppState.peer.on('error', (err) => {
        console.error("Erro no Host Peer:", err);
        showToast("Erro de rede: " + err.type);
    });

    AppState.peer.on('connection', (conn) => {
        AppState.remoteConn = conn;
        conn.on('open', () => {
            showToast("Celular Conectado!");
            document.getElementById('remote-modal').classList.add('hidden');
            document.getElementById('remote-modal').classList.remove('flex');
            syncRemoteState();
        });
        conn.on('data', (data) => handleRemoteCommand(data));
        conn.on('close', () => { showToast("Celular Desconectado."); AppState.remoteConn = null; });
    });
}

function closeRemoteModal() {
    document.getElementById('remote-modal').classList.add('hidden');
    document.getElementById('remote-modal').classList.remove('flex');
}

function handleRemoteCommand(data) {
    if (AppState.isFrozen && data.cmd !== 'FREEZE') return;
    switch(data.cmd) {
        case 'NEXT': nextSlide(); break;
        case 'PREV': prevSlide(); break;
        case 'BLACK': toggleBlank(); break;
        case 'FREEZE': toggleFreeze(); break;
        case 'DIM': toggleDim(); break;
        case 'CLOCK': toggleClock(); break;
        case 'PROJECT': if(data.item) handleItemProjection(data.item); break;
    }
}

function syncRemoteState() {
    if (!AppState.remoteConn || !AppState.remoteConn.open) return;
    AppState.remoteConn.send({
        type: 'STATE',
        setlist: AppState.setlist,
        activeTitle: document.getElementById('active-hymn-title').innerText,
        isBlank: AppState.isBlank,
        isFrozen: AppState.isFrozen,
        dimActive: AppState.dimActive,
        showClock: AppState.showClock,
        currentHymnKey: AppState.currentHymn ? AppState.currentHymn.db_key : null
    });
}

setInterval(syncRemoteState, 1000);

function initRemoteControl(hostId) {
    document.documentElement.style.background = '#020617';
    document.body.className = '';
    document.body.style = 'margin:0; padding:0; font-family: Inter, sans-serif; background:#020617; color:white; height:100vh; display:flex; flex-direction:column; overflow:hidden;';
    document.body.innerHTML = `
        <header class="bg-slate-900 p-3 text-center shadow-md shrink-0">
            <h1 class="text-lg font-black text-indigo-400">MARANATA PROJETA</h1>
            <div id="status-bar" class="text-xs text-slate-400 mt-1 flex flex-col justify-center gap-1 items-center">
                <span id="conn-status">Iniciando módulo de rede...</span>
                <span id="title-display" class="font-bold text-white truncate max-w-[80vw]"></span>
            </div>
            <div id="flags" class="flex justify-center gap-2 mt-1 text-xs"></div>
        </header>
        <main class="flex-1 overflow-y-auto p-3 space-y-3" id="queue-container"></main>
        <footer class="bg-slate-900 p-3 shadow-lg shrink-0 grid grid-cols-2 gap-3">
            <button onmousedown="sendCmd('PREV')" class="btn-remote bg-slate-800 hover:bg-slate-700 text-white font-black py-4 rounded-lg flex flex-col items-center justify-center text-sm" style="transition: transform 0.1s; user-select:none; touch-action: manipulation;">
                <i class="fa-solid fa-arrow-left text-2xl mb-1"></i> ANTERIOR
            </button>
            <button onmousedown="sendCmd('NEXT')" class="btn-remote bg-indigo-600 hover:bg-indigo-500 text-white font-black py-4 rounded-lg flex flex-col items-center justify-center text-sm" style="transition: transform 0.1s; user-select:none; touch-action: manipulation;">
                PRÓXIMO <i class="fa-solid fa-arrow-right text-2xl mt-1"></i>
            </button>
            <div class="col-span-2 grid grid-cols-4 gap-2 mt-1">
                <button onmousedown="sendCmd('BLACK')" class="btn-remote bg-red-800 hover:bg-red-700 text-white py-2 rounded-lg text-xs font-bold" style="user-select:none;"><i class="fa-regular fa-eye-slash block text-lg mb-1"></i>Preto</button>
                <button onmousedown="sendCmd('FREEZE')" class="btn-remote bg-amber-800 hover:bg-amber-700 text-white py-2 rounded-lg text-xs font-bold" style="user-select:none;"><i class="fa-solid fa-snowflake block text-lg mb-1"></i>Congelar</button>
                <button onmousedown="sendCmd('DIM')" class="btn-remote bg-slate-700 hover:bg-slate-600 text-white py-2 rounded-lg text-xs font-bold" style="user-select:none;"><i class="fa-regular fa-moon block text-lg mb-1"></i>Escurecer</button>
                <button onmousedown="sendCmd('CLOCK')" class="btn-remote bg-emerald-800 hover:bg-emerald-700 text-white py-2 rounded-lg text-xs font-bold" style="user-select:none;"><i class="fa-regular fa-clock block text-lg mb-1"></i>Relógio</button>
            </div>
        </footer>
    `;

    let peerConn = null;
    const peerConfig = {
        debug: 1,
        config: {
            'iceServers': [
                { urls: 'stun:stun.l.google.com:19302' },
                { urls: 'stun:stun1.l.google.com:19302' },
                {
                    urls: 'turn:openrelay.metered.ca:80',
                    username: 'openrelayproject',
                    credential: 'openrelayproject'
                },
                {
                    urls: 'turn:openrelay.metered.ca:443',
                    username: 'openrelayproject',
                    credential: 'openrelayproject'
                },
                {
                    urls: 'turn:openrelay.metered.ca:443?transport=tcp',
                    username: 'openrelayproject',
                    credential: 'openrelayproject'
                }
            ]
        }
    };

    const peer = new Peer(peerConfig);
    const statusEl = document.getElementById('conn-status');
    
    const timeout = setTimeout(() => {
        if (statusEl.innerText.includes("...")) {
            statusEl.innerText = "Falha: Rede bloqueou a conexão.";
            statusEl.style.color = "#f87171";
        }
    }, 15000);

    peer.on('open', () => {
        statusEl.innerText = "Localizando o PC...";
        statusEl.style.color = "#94a3b8";
        
        peerConn = peer.connect(hostId, { reliable: true });
        
        peerConn.on('open', () => {
            clearTimeout(timeout);
            statusEl.innerText = "Conectado ✓";
            statusEl.style.color = "#34d399";
        });
        
        peerConn.on('data', (data) => handleHostData(data));
        
        peerConn.on('close', () => {
            statusEl.innerText = "Desconectado do PC.";
            statusEl.style.color = "#f87171";
            document.getElementById('queue-container').innerHTML = '<p class="text-center text-slate-500 mt-10">Conexão perdida.</p>';
        });

        peerConn.on('error', (err) => {
            clearTimeout(timeout);
            statusEl.innerText = "Erro: Não foi possível alcançar o PC.";
            statusEl.style.color = "#f87171";
            console.error("Erro na conexão com o host:", err);
        });
    });

    peer.on('error', (err) => {
        clearTimeout(timeout);
        statusEl.innerText = "Erro de Internet: " + err.type;
        statusEl.style.color = "#f87171";
        console.error("Erro no Peer do celular:", err);
    });

    window.sendCmd = (cmd) => { if (peerConn && peerConn.open) peerConn.send({ cmd: cmd }); };
    window.projectItem = (item) => { if (peerConn && peerConn.open) peerConn.send({ cmd: 'PROJECT', item: item }); };

    function handleHostData(data) {
        if (data.type === 'STATE') {
            document.getElementById('title-display').innerText = data.activeTitle;
            renderQueue(data.setlist, data.currentHymnKey);
            let flags = [];
            if (data.isBlank) flags.push('<span class="text-red-400">⬛ TELA PRETA</span>');
            if (data.isFrozen) flags.push('<span class="text-amber-400">❄️ CONGELADO</span>');
            if (data.dimActive) flags.push('<span class="text-indigo-400">🌙 ESCURECIDO</span>');
            if (data.showClock) flags.push('<span class="text-emerald-400">⏰ RELÓGIO</span>');
            document.getElementById('flags').innerHTML = flags.join(' | ');
        }
    }

    function renderQueue(setlist, currentKey) {
        const c = document.getElementById('queue-container');
        if (!setlist || setlist.length === 0) { c.innerHTML = '<p class="text-center text-slate-500 mt-10 text-sm">A fila está vazia.</p>'; return; }
        c.innerHTML = '';
        setlist.forEach(item => {
            let isCurrent = (item.type !== 'bible' && item.db_key === currentKey);
            let div = document.createElement('div');
            div.className = `p-3 rounded-lg flex items-center gap-2 text-sm font-bold cursor-pointer transition ${isCurrent ? 'bg-indigo-600 text-white shadow-lg' : 'bg-slate-800 text-slate-300 active:bg-slate-700'}`;
            let icon = item.type === 'bible' ? 'fa-book-bible' : (item.isTextual ? 'fa-file-lines' : 'fa-music');
            div.innerHTML = `<i class="fa-solid ${icon} text-xs"></i> <span class="truncate">${item.title}</span>`;
            div.onclick = () => window.projectItem(item);
            c.appendChild(div);
        });
    }
}
