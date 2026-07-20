function startRemoteServer() {
    if (typeof Peer === 'undefined') { showToast("Erro ao carregar módulo de rede."); return; }
    if (AppState.peer) AppState.peer.destroy();
    
    AppState.peer = new Peer();
    
    AppState.peer.on('open', (id) => {
        const url = new URL(location.href);
        let pathParts = url.pathname.split('/');
        
        if (pathParts[pathParts.length - 1] === '' || pathParts[pathParts.length - 1].indexOf('.html') === -1) {
            pathParts.push('remote.html');
        } else {
            pathParts[pathParts.length - 1] = 'remote.html';
        }
        
        url.pathname = pathParts.join('/');
        url.search = `?id=${id}`;
        url.hash = '';
        
        document.getElementById('remote-qr-code').innerHTML = "";
        new QRCode(document.getElementById('remote-qr-code'), { text: url.href, width: 200, height: 200 });
        document.getElementById('remote-link-display').innerText = url.href;
        document.getElementById('remote-modal').classList.remove('hidden');
        document.getElementById('remote-modal').classList.add('flex');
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
