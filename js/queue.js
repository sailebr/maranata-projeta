<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no">
    <title>Maranata Projeta - ICM - Igreja Cristã Maranata</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800;900&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="css/style.css">
</head>
<body>

<div id="app-wrapper">
    <header class="bg-slate-950 border-b border-slate-900 px-3 py-1.5 flex items-center justify-between shrink-0 h-[45px]">
        <div class="flex items-center gap-2">
            <div class="bg-indigo-700 p-1.5 rounded-lg text-white"><i class="fa-solid fa-tv text-xs"></i></div>
            <div>
                <h1 class="text-xs font-black tracking-widest text-white leading-none">MARANATA PROJETA</h1>
                <p class="text-[7px] text-indigo-400 font-bold uppercase leading-none mt-0.5">Projetado para 1366x768</p>
            </div>
        </div>
        <div class="flex items-center gap-2">
            <div id="status-tag" class="flex items-center gap-1 bg-slate-900 px-2 py-0.5 rounded-full text-[9px] border border-slate-800"><span class="h-1.5 w-1.5 rounded-full bg-slate-600" id="status-dot"></span><span id="projector-status-text" class="text-slate-400 font-bold">Desconectado</span></div>
            <button id="btn-modo-leitura" onclick="toggleModoLeitura()" tabindex="-1" class="bg-slate-800 hover:bg-slate-700 text-slate-300 px-2 py-1 rounded-md text-[9px] font-bold transition"><i class="fa-solid fa-text-height"></i> Leitura</button>
            <button onclick="openHelpModal()" tabindex="-1" class="bg-slate-800 hover:bg-slate-700 text-slate-300 px-2 py-1 rounded-md text-[9px] font-bold transition"><i class="fa-solid fa-keyboard"></i> Atalhos</button>
            <div class="flex items-center gap-1">
                <button onclick="launchProjectorWindow()" tabindex="-1" class="bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1 rounded-md text-[9px] font-black flex items-center gap-1 shadow"><i class="fa-solid fa-external-link"></i> INICIAR PROJEÇÃO</button>
                <span title="Após abrir o telão, dê um duplo clique na janela preta para ativar a tela cheia" class="text-slate-500 hover:text-slate-300 cursor-help text-[11px]">&#9432;</span>
            </div>
        </div>
    </header>

    <main class="flex-1 flex flex-row overflow-hidden p-1.5 gap-1.5">
        <section class="left-col bg-slate-950/80 border border-slate-800 rounded-xl flex flex-col overflow-hidden h-full">
            <div class="flex border-b border-slate-800 bg-slate-900/40 shrink-0">
                <button id="tab-louvor-btn" onclick="switchMainTab('louvor')" tabindex="-1" class="flex-1 py-1.5 text-[10px] font-black uppercase text-indigo-400 border-b-2 border-indigo-500 bg-slate-800/40"><i class="fa-solid fa-music mr-1"></i> Louvor</button>
                <button id="tab-biblia-btn" onclick="switchMainTab('biblia')" tabindex="-1" class="flex-1 py-1.5 text-[10px] font-black uppercase text-slate-500 border-b-2 border-transparent"><i class="fa-solid fa-book-bible mr-1"></i> Bíblia</button>
            </div>
            
            <div id="tab-content-louvor" class="flex flex-col flex-1 overflow-hidden">
                <div class="p-1.5 border-b border-slate-800 shrink-0">
                    <div class="flex justify-between items-center gap-1 mb-1">
                        <label class="text-[8px] font-black text-slate-500 uppercase">Biblioteca</label>
                        <button onclick="openTempHymnModal()" tabindex="-1" class="text-[8px] font-black bg-emerald-600 hover:bg-emerald-500 text-white px-2 py-0.5 rounded shadow-sm"><i class="fa-solid fa-plus-circle"></i> Add Temporário</button>
                    </div>
                    <select id="library-selector" onchange="switchLibrary()" tabindex="-1" class="w-full bg-slate-900 border border-slate-700 rounded p-1 text-[9px] text-indigo-300 font-bold uppercase outline-none cursor-pointer">
                        <option value="all">Todas as Bibliotecas</option>
                        <option value="coletanea">Coletânea</option><option value="cia">CIA</option><option value="avulsos">Avulsos</option><option value="adicionado">Adicionado</option>
                    </select>
                    <div class="relative mt-1">
                        <input type="text" id="search-input" oninput="filterHymnsDebounced()" placeholder="Buscar título ou letra..." class="w-full bg-slate-900 border border-slate-700 rounded p-1 pl-6 text-[9px] outline-none focus:border-indigo-500">
                        <i class="fa-solid fa-magnifying-glass absolute left-1.5 top-1.5 text-slate-500 text-[9px]"></i>
                    </div>
                </div>
                <div id="hymns-list" class="flex-1 overflow-y-auto p-1 space-y-0.5"></div>
            </div>

            <div id="tab-content-biblia" class="hidden flex-col flex-1 overflow-hidden">
                <div class="p-1.5 border-b border-slate-800 shrink-0 space-y-1.5">
                    <div class="relative">
                        <input type="text" id="bible-fast-search" oninput="handleFastBibleSearchDebounced()" onkeydown="handleBibleEnter(event)" placeholder="Busca Rápida (F3/F8). Ex: Jo 3 16 ou Jó 1" class="w-full bg-slate-900 border border-indigo-500/50 rounded p-1 pl-6 text-[10px] text-white font-bold outline-none focus:border-indigo-400 transition">
                        <i class="fa-solid fa-bolt absolute left-1.5 top-1.5 text-indigo-400 text-[9px]"></i>
                    </div>
                    <div class="grid grid-cols-2 gap-1">
                        <div><label class="text-[7px] font-black text-slate-500 uppercase">Versão</label><select id="bible-version" onchange="handleVersionChange()" tabindex="-1" class="w-full bg-slate-900 border border-slate-700 rounded p-1 text-[9px] outline-none cursor-pointer"><option value="ARC">ARC</option><option value="ARA">ARA</option><option value="NVI">NVI</option></select></div>
                        <div><label class="text-[7px] font-black text-slate-500 uppercase">Livro</label><select id="bible-book" onchange="handleBookSelectChange()" tabindex="-1" class="w-full bg-slate-900 border border-slate-700 rounded p-1 text-[9px] outline-none cursor-pointer"></select></div>
                    </div>
                    <div class="grid grid-cols-2 gap-1">
                        <div><label id="label-chapter" class="text-[10px] font-black text-slate-500 uppercase">Capítulo</label><select id="bible-chapter" onchange="loadVerses()" tabindex="-1" class="w-full bg-slate-900 border border-slate-700 rounded p-1 text-[9px] outline-none cursor-pointer"></select></div>
                        <div><label id="label-verse" class="text-[10px] font-black text-slate-500 uppercase">Versículo</label><select id="bible-verse-select" onchange="scrollToVerse()" tabindex="-1" class="w-full bg-slate-900 border border-slate-700 rounded p-1 text-[9px] outline-none cursor-pointer"></select></div>
                    </div>
                </div>
                <div id="verses-list" class="flex-1 overflow-y-auto p-1 space-y-1 bg-slate-950/30"></div>
            </div>
        </section>
        
        <section class="flex-1 min-w-0 flex flex-col gap-1.5 overflow-hidden h-full">
            <div class="flex gap-2 shrink-0 h-[240px] w-full">
                <div class="h-full aspect-video bg-black rounded-lg border border-slate-700 shadow-xl relative overflow-hidden shrink-0">
                    <div class="absolute inset-0 flex items-center justify-center">
                        <div id="preview-slide-content" class="w-full h-full"></div>
                        <div id="status-badge" class="status-badge" style="display:none"></div>
                    </div>
                </div>
                
                <div class="flex-1 flex flex-col bg-slate-900/40 p-2 rounded-lg border border-slate-800">
                    <div class="flex flex-col items-center bg-slate-950/80 p-1.5 rounded-md border border-slate-800 mb-2 shrink-0 shadow-sm">
                        <span class="bg-indigo-600 text-white px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider mb-1 w-full text-center"><i class="fa-solid fa-play mr-1"></i> Projetando</span>
                        <span id="active-hymn-title" class="text-[10px] font-bold text-slate-200 uppercase truncate w-full text-center">Nenhum Louvor</span>
                    </div>

                    <div id="slide-controls" class="flex gap-1.5 flex-1 mt-1.5">
                        <button onclick="prevSlide()" tabindex="-1" class="ctrl-btn flex-1"><i class="fa-solid fa-arrow-left mr-2"></i> Anterior</button>
                        <button onclick="nextSlide()" tabindex="-1" class="ctrl-btn flex-1">Próximo <i class="fa-solid fa-arrow-right ml-2"></i></button>
                    </div>

                    <div id="media-controls" class="hidden gap-1.5 flex-1 mt-1.5">
                        <button onclick="sendMediaCommand('restart')" tabindex="-1" class="ctrl-btn flex-1"><i class="fa-solid fa-rotate-left mr-2"></i> Reiniciar</button>
                        <button onclick="sendMediaCommand('pause')" tabindex="-1" class="ctrl-btn ctrl-btn-warning flex-1"><i class="fa-solid fa-pause mr-2"></i> Pausar</button>
                        <button onclick="sendMediaCommand('play')" tabindex="-1" class="ctrl-btn ctrl-btn-primary flex-1"><i class="fa-solid fa-play mr-2"></i> Play</button>
                    </div>

                    <div id="media-progress-container" class="hidden mt-1.5 w-full bg-slate-900/80 border border-slate-700 rounded-full h-4 overflow-hidden relative">
                        <div id="media-progress-bar" class="bg-indigo-500 h-full transition-all duration-1000 ease-linear rounded-full" style="width: 0%;"></div>
                        <div id="media-time-display" class="absolute inset-0 flex items-center justify-center text-[11px] text-white font-bold" style="text-shadow: 1px 1px 3px rgba(0,0,0,0.9);">00:00 / 00:00</div>
                    </div>

                    <div class="flex gap-1.5 flex-1 mt-1.5">
                        <button id="btn-freeze" onclick="toggleFreeze()" tabindex="-1" class="ctrl-btn ctrl-btn-warning flex-1"><i class="fa-solid fa-snowflake mr-2"></i> Congelar</button>
                        <button onclick="toggleBlank()" id="btn-blank" tabindex="-1" class="ctrl-btn ctrl-btn-danger flex-1"><i class="fa-regular fa-eye-slash mr-2"></i> Tela Preta</button>
                    </div>
                    
                    <div class="flex items-center gap-1 mt-1.5">
                        <span class="text-[8px] text-slate-500 font-bold">Escurecer</span>
                        <input type="range" id="dim-slider" class="dim-slider flex-1" min="0.1" max="1" step="0.05" value="0.3" oninput="updateDimOpacity()">
                        <button id="btn-dim" onclick="toggleDim()" class="text-[8px] bg-slate-700 hover:bg-slate-600 text-slate-300 px-1.5 py-0.5 rounded font-bold transition">Ativar</button>
                    </div>
                    
                    <div class="flex gap-1.5 mt-1.5">
                        <button id="btn-gallery" onclick="toggleGalleryMode()" tabindex="-1" class="ctrl-btn ctrl-btn-primary flex-1"><i class="fa-regular fa-images mr-2"></i> Galeria</button>
                        <button onclick="projectLema()" tabindex="-1" class="ctrl-btn ctrl-btn-lema flex-1" title="Projetar Lema da Igreja"><i class="fa-solid fa-flag mr-2"></i> Lema</button>
                    </div>
                </div>
            </div>

            <div class="bg-slate-900/60 border border-slate-800 rounded-xl flex-1 flex flex-col min-h-0 overflow-hidden relative">
                <div class="flex justify-between items-center bg-slate-800/40 border-b border-slate-800 p-1.5 shrink-0">
                    <div class="flex gap-2">
                        <button id="tab-setlist-btn" onclick="switchSideTab('setlist')" tabindex="-1" class="text-[10px] font-black uppercase text-indigo-400 px-2 py-0.5 rounded bg-slate-900"><i class="fa-regular fa-list-alt mr-1"></i> Fila de Projeção</button>
                        <button id="tab-history-btn" onclick="switchSideTab('history')" tabindex="-1" class="text-[10px] font-black uppercase text-slate-500 px-2 py-0.5 rounded hover:bg-slate-800 transition"><i class="fa-solid fa-clock-rotate-left mr-1"></i> Histórico</button>
                    </div>
                    <button onclick="clearSetlistOnly()" tabindex="-1" class="text-[9px] font-bold text-slate-500 hover:text-red-400 transition bg-slate-950 px-2 py-0.5 rounded border border-slate-800"><i class="fa-solid fa-trash-can mr-1"></i>Limpar Fila</button>
                </div>
                <div id="setlist-container" class="flex-1 overflow-y-auto p-1.5 space-y-1"></div>
                <div id="history-container" class="hidden flex-1 overflow-y-auto p-1.5 space-y-1"></div>
            </div>

            <div class="flex gap-1 items-center bg-slate-900/80 border border-slate-800 rounded-lg p-1 shrink-0">
                <i class="fa-solid fa-bullhorn text-slate-500 text-[10px] ml-1"></i>
                <input type="text" id="alert-input" placeholder="Aviso para o telão..." class="flex-1 bg-slate-950 border border-slate-700 rounded p-1 text-[9px] text-white outline-none focus:border-indigo-500">
                <div class="flex gap-1 border-r border-slate-700 pr-1.5">
                    <button onclick="setAlert('Dono do veículo placa [   ] favor comparecer à portaria')" tabindex="-1" class="bg-slate-800 text-slate-300 hover:text-white text-[9px] px-2 py-1 rounded transition" title="Veículo"><i class="fa-solid fa-car"></i></button>
                    <button onclick="setAlert('Mãe da criança [   ] favor comparecer à salinha')" tabindex="-1" class="bg-slate-800 text-slate-300 hover:text-white text-[9px] px-2 py-1 rounded transition" title="Criança"><i class="fa-solid fa-child"></i></button>
                </div>
                <button onclick="sendPersistentAlert()" tabindex="-1" class="bg-red-700 hover:bg-red-600 text-white px-3 py-1 rounded text-[9px] font-bold shadow transition"><i class="fa-solid fa-paper-plane mr-1"></i>Enviar</button>
                <button id="btn-clock" onclick="toggleClock()" tabindex="-1" class="bg-slate-800 text-emerald-400 border border-slate-700 px-3 py-1 rounded text-[9px] font-bold transition"><i class="fa-regular fa-clock"></i></button>
                <button id="btn-countdown" onclick="toggleCountdown()" tabindex="-1" class="bg-slate-800 text-amber-400 border border-slate-700 px-3 py-1 rounded text-[9px] font-bold transition"><i class="fa-solid fa-hourglass-half"></i></button>
            </div>

            <div id="alert-persistent-area" class="hidden shrink-0 bg-red-900/90 border border-red-500 rounded-lg p-1.5 px-3 flex justify-between items-center shadow">
                <div class="flex items-center gap-2 overflow-hidden">
                    <i class="fa-solid fa-triangle-exclamation text-red-300 text-[10px] animate-pulse"></i>
                    <span id="alert-text-display" class="text-[10px] font-bold text-white truncate"></span>
                </div>
                <button onclick="dismissAlert()" tabindex="-1" class="bg-black/40 hover:bg-black text-red-100 text-[8px] font-black px-2 py-1 rounded shrink-0 transition">REMOVER AVISO (ESC)</button>
            </div>
        </section>
        
        <section class="right-col bg-slate-950/80 border border-slate-800 rounded-xl flex flex-col overflow-hidden h-full">
            <div class="p-1.5 border-b border-slate-800 flex justify-between items-center bg-slate-900/40 shrink-0">
                <h2 id="right-panel-title" class="text-[10px] font-black text-slate-300 uppercase tracking-wide"><i class="fa-regular fa-clone mr-1 text-indigo-400"></i> Miniaturas do Slide</h2>
                <div class="flex gap-1">
                    <button id="btn-search-online" onclick="openOnlineMediaModal()" tabindex="-1" class="hidden text-[8px] font-black bg-indigo-700 hover:bg-indigo-600 text-white px-2 py-0.5 rounded shadow-sm"><i class="fa-solid fa-link mr-1"></i> LINK</button>
                    <button id="btn-add-gallery" onclick="document.getElementById('gallery-upload').click()" tabindex="-1" class="hidden text-[8px] font-black bg-indigo-600 hover:bg-indigo-500 text-white px-2 py-0.5 rounded shadow-sm"><i class="fa-solid fa-plus"></i> ADD</button>
                </div>
                <input type="file" id="gallery-upload" multiple accept="image/*" class="hidden" onchange="addImagesToGallery(this.files)">
            </div>
            <div id="slides-grid" class="flex-1 overflow-y-auto p-1.5 flex flex-col gap-1.5 content-start pb-6"></div>
        </section>
    </main>
</div>

<div id="temp-hymn-modal" class="fixed inset-0 bg-black/95 z-50 hidden items-center justify-center">
    <div class="bg-slate-900 border border-slate-800 w-full max-w-lg rounded-2xl p-4 max-h-[95vh] overflow-auto">
        <div class="flex justify-between items-center mb-4">
            <h3 class="text-white font-black text-sm"><i class="fa-solid fa-clock mr-2 text-emerald-400"></i> <span id="temp-modal-title">Novo Louvor Temporário</span></h3>
            <button onclick="closeTempHymnModal()" class="text-slate-500 hover:text-white"><i class="fa-solid fa-times"></i></button>
        </div>
        <div class="space-y-3">
            <div><label class="text-xs font-bold text-indigo-400">Título *</label><input type="text" id="temp-hymn-title" class="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-sm text-white"></div>
            <div><label class="text-xs font-bold text-indigo-400">Letra * (linhas em branco separam slides)</label><textarea id="temp-hymn-lyrics" rows="20" class="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-sm text-white font-mono"></textarea></div>
            <p class="text-[9px] text-amber-400">Use \ para pular linha vazia. (CORO), (INTRO) ficam amarelos. Salvo apenas no navegador.</p>
        </div>
        <div class="mt-5 flex justify-end gap-2">
            <button onclick="closeTempHymnModal()" class="text-xs text-slate-400 px-4 py-2">Cancelar</button>
            <button onclick="saveTempHymn()" class="bg-emerald-600 hover:bg-emerald-500 px-6 py-2 rounded-lg text-xs font-black text-white">SALVAR</button>
        </div>
    </div>
</div>

<div id="countdown-modal" class="fixed inset-0 bg-black/95 z-50 hidden items-center justify-center p-4">
    <div class="bg-slate-900 border border-slate-800 w-full max-w-xs rounded-2xl p-6 text-center shadow-2xl">
        <h3 class="text-white font-black text-base mb-2"><i class="fa-solid fa-hourglass-half text-amber-400 mr-2"></i> Cronômetro do Culto</h3>
        <p class="text-slate-400 text-[10px] mb-4">Digite a hora que o culto vai iniciar (Formato 24h).</p>
        <input type="time" id="countdown-input" class="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-center text-lg text-white mb-4" value="19:30">
        <div class="flex gap-2">
            <button onclick="closeCountdownModal()" class="bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded-lg text-xs font-bold w-full transition">Cancelar</button>
            <button onclick="startCountdownFromModal()" class="bg-amber-600 hover:bg-amber-500 text-white px-4 py-2 rounded-lg text-xs font-black w-full transition">INICIAR</button>
        </div>
    </div>
</div>

<div id="online-media-modal" class="fixed inset-0 bg-black/95 z-50 hidden items-center justify-center p-4">
    <div class="bg-slate-900 border border-slate-800 w-full max-w-2xl rounded-2xl p-5 shadow-2xl flex flex-col gap-4">
        <div class="flex justify-between items-center pb-3 border-b border-slate-800 shrink-0">
            <h3 class="text-white font-black text-sm flex items-center gap-2">
                <i class="fa-solid fa-link text-indigo-400"></i>
                <span>Adicionar Mídia por Link (Imagem, Vídeo ou YouTube)</span>
            </h3>
            <button onclick="closeOnlineMediaModal()" class="text-slate-500 hover:text-white transition"><i class="fa-solid fa-times text-lg"></i></button>
        </div>
        <div class="space-y-3">
            <div>
                <label class="text-xs font-bold text-indigo-400 block mb-1">Link / URL da Mídia *</label>
                <div class="relative">
                    <input type="text" id="custom-media-url" oninput="updateCustomUrlPreview()" placeholder="Cole o link (ex: imagem.jpg, video.mp4 ou https://youtube.com/watch?v=...)" class="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 pl-8 text-xs text-white outline-none focus:border-indigo-500 font-mono transition">
                    <i class="fa-solid fa-globe absolute left-2.5 top-3 text-slate-500 text-xs"></i>
                </div>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                    <label class="text-xs font-bold text-slate-400 block mb-1">Nome (Opcional)</label>
                    <input type="text" id="custom-media-title" placeholder="Ex: Fundo Ceia / Vídeo Louvor" class="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-white outline-none focus:border-indigo-500 transition">
                </div>
                <div>
                    <label class="text-xs font-bold text-slate-400 block mb-1">Modo de Exibição</label>
                    <div class="flex gap-2 pt-0.5">
                        <label class="flex-1 bg-slate-950 border border-slate-800 rounded-lg p-2 flex items-center gap-2 cursor-pointer hover:border-slate-600 transition">
                            <input type="radio" name="media_type_radio" id="media-type-image" checked onchange="updateCustomUrlPreview()" class="accent-indigo-500">
                            <span class="text-xs text-slate-200 font-bold"><i class="fa-solid fa-image text-indigo-400 mr-1"></i> Foto / Capa</span>
                        </label>
                        <label class="flex-1 bg-slate-950 border border-slate-800 rounded-lg p-2 flex items-center gap-2 cursor-pointer hover:border-slate-600 transition">
                            <input type="radio" name="media_type_radio" id="media-type-video" onchange="updateCustomUrlPreview()" class="accent-amber-500">
                            <span class="text-xs text-slate-200 font-bold"><i class="fa-solid fa-film text-amber-400 mr-1"></i> Vídeo Loop</span>
                        </label>
                    </div>
                </div>
            </div>
        </div>
        <div>
            <label class="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-1">Pré-Visualização</label>
            <div id="custom-media-preview" class="w-full aspect-video bg-black rounded-xl border border-slate-800 flex items-center justify-center overflow-hidden relative shadow-inner">
                <div class="text-slate-600 text-xs font-semibold">Cole um link acima para visualizar</div>
            </div>
        </div>
        <div class="pt-2 border-t border-slate-800 flex justify-end gap-2 shrink-0">
            <button onclick="clearCustomUrlForm()" class="text-xs text-slate-400 hover:text-white px-3 py-2 transition">Limpar</button>
            <button onclick="salvarCustomUrlNaGaleria()" class="bg-emerald-700 hover:bg-emerald-600 text-white px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 shadow"><i class="fa-solid fa-plus"></i> Salvar na Galeria</button>
            <button onclick="projetarCustomUrl()" class="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2 rounded-lg text-xs font-black transition flex items-center gap-1.5 shadow"><i class="fa-solid fa-play"></i> PROJETAR AGORA</button>
        </div>
    </div>
</div>

<div id="help-modal" class="fixed inset-0 bg-black/95 z-50 hidden items-center justify-center">
    <div class="bg-slate-900 border border-slate-800 w-full max-w-md rounded-2xl p-5 shadow-2xl">
        <div class="flex justify-between items-center mb-4">
            <h3 class="text-white font-black text-sm uppercase"><i class="fa-solid fa-keyboard text-indigo-400 mr-2"></i> Guia Rápido de Atalhos</h3>
            <button onclick="closeHelpModal()" class="text-slate-500 hover:text-white transition"><i class="fa-solid fa-times text-lg"></i></button>
        </div>
        <div class="space-y-2">
            <div class="flex justify-between items-center bg-slate-950 p-2 rounded border border-slate-800"><span class="text-xs font-bold text-slate-300">Iniciar Projeção (Abre Janela)</span><kbd class="bg-slate-800 text-indigo-400 px-2 py-1 rounded text-xs font-mono font-black shadow">F9</kbd></div>
            <div class="flex justify-between items-center bg-slate-950 p-2 rounded border border-slate-800"><span class="text-xs font-bold text-slate-300">Passar Slides (Avançar/Voltar)</span><kbd class="bg-slate-800 text-indigo-400 px-2 py-1 rounded text-xs font-mono font-black shadow">Setas ⬅ ➡</kbd></div>
            <div class="flex justify-between items-center bg-slate-950 p-2 rounded border border-slate-800"><span class="text-xs font-bold text-slate-300">Navegar na Fila de Projeção</span><kbd class="bg-slate-800 text-indigo-400 px-2 py-1 rounded text-xs font-mono font-black shadow">Setas ⬆ ⬇</kbd></div>
            <div class="flex justify-between items-center bg-slate-950 p-2 rounded border border-slate-800"><span class="text-xs font-bold text-slate-300">Projetar Item Selecionado (Fila)</span><kbd class="bg-slate-800 text-indigo-400 px-2 py-1 rounded text-xs font-mono font-black shadow">Espaço</kbd></div>
            <div class="flex justify-between items-center bg-slate-950 p-2 rounded border border-slate-800"><span class="text-xs font-bold text-slate-300">Add à Fila (Louvor/Bíblia)</span><kbd class="bg-slate-800 text-indigo-400 px-2 py-1 rounded text-xs font-mono font-black shadow">+ ou =</kbd></div>
            <div class="flex justify-between items-center bg-slate-950 p-2 rounded border border-slate-800"><span class="text-xs font-bold text-slate-300">Focar Aviso para o Telão</span><kbd class="bg-slate-800 text-indigo-400 px-2 py-1 rounded text-xs font-mono font-black shadow">A</kbd></div>
            <div class="flex justify-between items-center bg-slate-950 p-2 rounded border border-slate-800"><span class="text-xs font-bold text-slate-300">Ativar/Desativar Modo Leitura</span><kbd class="bg-slate-800 text-indigo-400 px-2 py-1 rounded text-xs font-mono font-black shadow">L</kbd></div>
            <div class="flex justify-between items-center bg-slate-950 p-2 rounded border border-slate-800"><span class="text-xs font-bold text-slate-300">Tela Preta (Ocultar Tudo)</span><kbd class="bg-slate-800 text-indigo-400 px-2 py-1 rounded text-xs font-mono font-black shadow">B</kbd></div>
            <div class="flex justify-between items-center bg-slate-950 p-2 rounded border border-slate-800"><span class="text-xs font-bold text-slate-300">Escurecer Tela (Modo Dim)</span><kbd class="bg-slate-800 text-indigo-400 px-2 py-1 rounded text-xs font-mono font-black shadow">O</kbd></div>
            <div class="flex justify-between items-center bg-slate-950 p-2 rounded border border-slate-800"><span class="text-xs font-bold text-slate-300">Modo Galeria Externa</span><kbd class="bg-slate-800 text-indigo-400 px-2 py-1 rounded text-xs font-mono font-black shadow">F2</kbd></div>
            <div class="flex justify-between items-center bg-slate-950 p-2 rounded border border-slate-800"><span class="text-xs font-bold text-slate-300">Focar/Limpar Busca (Louvor/Bíblia)</span><kbd class="bg-slate-800 text-indigo-400 px-2 py-1 rounded text-xs font-mono font-black shadow">F3</kbd></div>
            <div class="flex justify-between items-center bg-slate-950 p-2 rounded border border-slate-800"><span class="text-xs font-bold text-slate-300">Limpar Tela Projetada</span><kbd class="bg-slate-800 text-indigo-400 px-2 py-1 rounded text-xs font-mono font-black shadow">F8</kbd></div>
        </div>
        <div class="mt-5 text-center">
            <button onclick="closeHelpModal()" class="bg-indigo-600 hover:bg-indigo-500 px-6 py-2 rounded-lg text-xs font-black text-white w-full transition shadow">ENTENDIDO</button>
        </div>
    </div>
</div>

<script src="BIBLIA/ARC.js"></script>
<script src="BIBLIA/ARA.js"></script>
<script src="BIBLIA/NVI.js"></script>
<script src="COLETANEA/banco_louvores.js"></script>
<script src="AVULSOS/banco_avulsos.js"></script>
<script src="CIA/banco_cias.js"></script>
<script src="ADICIONADO/banco_add.js"></script>

<script src="js/app.js"></script>
<script src="js/smart-media.js"></script>
<script src="js/projector.js"></script>
<script src="js/hymns.js"></script>
<script src="js/bible.js"></script>
<script src="js/queue.js"></script>
<script src="js/gallery.js"></script>
<script src="js/keyboard.js"></script>

</body>
</html>
