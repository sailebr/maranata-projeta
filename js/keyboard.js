function aguardarCiaEInicializar(){
    if(typeof bancoCias==='undefined'||typeof bancoLouvores==='undefined'||typeof bancoAvulsos==='undefined'||typeof bancoAdd==='undefined'){setTimeout(aguardarCiaEInicializar,100);return}
    
    const urlParams = new URLSearchParams(window.location.search);
    const remoteRoom = urlParams.get('room');
    
    if (remoteRoom) {
        initRemoteControl(remoteRoom);
        return;
    }

    let isP=window.name==="MaranataProjetor"||location.search.includes('projetor=1')||location.hash.includes('projetor');
    if(isP){
        document.documentElement.style.background='#000';document.body.style.background='#000';
        document.body.innerHTML=`<div id="projector-bg" style="width:100vw;height:100vh;background:#000;display:flex;align-items:center;justify-content:center;overflow:hidden;cursor:none !important;"><div id="projector-root" style="aspect-ratio:16/9;width:100%;max-height:100vh;max-width:177.777vh;position:relative;overflow:hidden;background:#000;"></div></div>`;
        document.getElementById('projector-bg').addEventListener('dblclick',()=>{if(!document.fullscreenElement){document.documentElement.requestFullscreen().catch(err=>console.log(err))}else{document.exitFullscreen()}});
        window.addEventListener('beforeunload',()=>{if(AppState.broadcastChannel)AppState.broadcastChannel.postMessage({type:'projector-closed'})});
        startProjectorMode();return;
    }
    loadHymnsFromLocalStorage();loadSavedSetlist();initBroadcastChannel();loadSavedBibleVersion();
    showDefaultMessage();updateLocalPreview();updateStatusBadge();renderHistory();
    setTimeout(initBible,500);
    if(AppState.currentHymn)atualizarDestaqueSetlist(AppState.currentHymn.db_key);
    else if(AppState.currentBibleState){let b=getSelectedBible();if(b&&b.length>0){let bk=b[AppState.currentBibleState.book];atualizarDestaqueSetlist(`${bk.name} ${AppState.currentBibleState.chapter+1}:${AppState.currentBibleState.verse+1}`)}}
}
