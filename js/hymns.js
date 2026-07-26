* { box-sizing: border-box; }
body { font-family: 'Inter', sans-serif; background-color: #050811; color: #f1f5f9; overflow: hidden; height: 100vh; margin: 0; display: flex; justify-content: center; }
#app-wrapper { width: 100%; max-width: 1366px; height: 100vh; display: flex; flex-direction: column; overflow: hidden; }
::-webkit-scrollbar { width: 6px; height: 6px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: #334155; border-radius: 10px; }
::-webkit-scrollbar-thumb:hover { background: #475569; }

.preview-textual { 
    width: 100%; 
    height: 100%; 
    display: flex; 
    flex-direction: column; 
    align-items: center; 
    justify-content: flex-start; 
    text-align: center; 
    background: radial-gradient(circle at 50% 35%, #1e3a8a 0%, #0f172a 45%, #020617 100%); 
    padding: 4vh 1.5rem 2vh 1.5rem; 
    overflow: hidden; 
}
.preview-textual .textual-title { 
    font-weight: 900; 
    text-transform: uppercase; 
    color: #fbbf24; 
    margin-bottom: 2vh; 
    word-break: break-word; 
    max-width: 100%; 
    text-shadow: 3px 3px 8px rgba(0,0,0,0.9); 
    flex-shrink: 0; 
    line-height: 1.2;
}
.preview-textual .textual-content { 
    font-weight: 900; 
    text-transform: uppercase; 
    line-height: 1.3; 
    word-break: break-word; 
    max-width: 100%; 
    color: #ffffff; 
    text-shadow: 3px 3px 8px rgba(0,0,0,0.9); 
    flex-grow: 1; 
    display: flex; 
    align-items: center; 
    justify-content: center; 
    width: 100%; 
    overflow: hidden;
}

.hymn-tag {
    color: #fbbf24;
    font-weight: 900;
    text-align: center;
    width: 100%;
    display: block;
    margin: 1vh 0;
    text-transform: uppercase;
}

.preview-bible { 
    width: 100%; 
    height: 100%; 
    display: flex; 
    flex-direction: column; 
    align-items: center; 
    justify-content: center; 
    background: radial-gradient(circle at 50% 50%, #1e3a8a 0%, #0f172a 45%, #020617 100%); 
    padding: 1.5rem; 
    text-align: center; 
    overflow: hidden; 
}
.verse-text-projector { font-weight: 900; color: white; line-height: 1.3; word-break: break-word; white-space: normal; width: 100%; max-width: 100%; text-shadow: 4px 4px 10px rgba(0,0,0,0.9); }
.verse-ref-projector { font-weight: 900; color: #fbbf24; margin-top: 2vh; word-break: break-word; max-width: 100%; text-shadow: 3px 3px 8px rgba(0,0,0,0.9); }
.projector-alert { position: absolute; bottom: 5%; left: 5%; right: 5%; background-color: rgba(220, 38, 38, 0.95); color: white; padding: 2% 3%; border-radius: 0.8rem; font-size: 3.5vh; font-weight: 900; text-align: center; z-index: 9999; box-shadow: 0 10px 30px rgba(0,0,0,0.8); border: 3px solid #f87171; text-transform: uppercase; text-shadow: 2px 2px 4px rgba(0,0,0,0.5); }
.projector-clock { position: absolute; top: 4%; right: 3%; background-color: rgba(0, 0, 0, 0.75); color: #34d399; padding: 1.5% 2%; border-radius: 1rem; font-size: 4vh; font-family: monospace; font-weight: bold; z-index: 9998; backdrop-filter: blur(4px); border: 2px solid rgba(52, 211, 153, 0.3); text-shadow: 0 0 10px rgba(52, 211, 153, 0.5); }
.left-col { width: 380px; min-width: 380px; flex-shrink: 0; }
.right-col { width: 250px; min-width: 250px; flex-shrink: 0; } 
.slide-thumb { 
    height: 160px; 
    min-height: 120px; 
    flex-shrink: 0; 
    display: flex; 
    flex-direction: column; 
    transition: transform 0.2s ease-out, box-shadow 0.2s ease-out; 
    transform-origin: center; 
    position: relative;
    z-index: 1;
}
.slide-thumb:hover { 
    transform: scale(1.20); 
    z-index: 100; 
    box-shadow: 0 15px 40px rgba(0,0,0,0.95); 
}
.ctrl-btn { background-color: #1e293b; border: 1px solid #334155; border-radius: 0.3rem; color: white; font-size: 0.7rem; font-weight: bold; cursor: pointer; text-align: center; transition: 0.2s; padding: 0.4rem 0.2rem; width: 100%; display: flex; align-items: center; justify-content: center; }
.ctrl-btn:hover { background-color: #334155; }
.ctrl-btn-danger { background-color: #7f1d1d; border-color: #991b1b; }
.ctrl-btn-danger:hover { background-color: #991b1b; }
.ctrl-btn-warning { background-color: #78350f; border-color: #9a3412; color: #fbbf24; }
.ctrl-btn-warning:hover { background-color: #9a3412; color: white;}
.ctrl-btn-primary { background-color: #1e3a8a; border-color: #1e40af; color: #a5b4fc;}
.ctrl-btn-primary:hover { background-color: #1e40af; color: white;}
.ctrl-btn-lema { background-color: #4c1d95; border-color: #6d28d9; color: #ddd6fe;}
.ctrl-btn-lema:hover { background-color: #6d28d9; color: white;}
.toast { position: fixed; bottom: 20px; left: 50%; transform: translateX(-50%); background: #1e293b; color: white; padding: 6px 14px; border-radius: 40px; font-size: 11px; z-index: 1000; animation: fadeOut 2.5s forwards; font-weight: 600; box-shadow: 0 4px 12px rgba(0,0,0,0.3); }
@keyframes fadeOut { 0% { opacity: 1; } 70% { opacity: 1; } 100% { opacity: 0; visibility: hidden; } }
.fade-in { animation: fadeIn 0.3s ease-out; }
@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
.setlist-item.projetando { background-color: #1e3a8a !important; border: 1px solid #3b82f6; box-shadow: 0 0 0 1px rgba(59,130,246,0.6); }
.status-badge { position: absolute; top: 6px; left: 6px; background: rgba(0,0,0,0.8); backdrop-filter: blur(4px); color: #ffd966; padding: 2px 8px; border-radius: 12px; font-size: 9px; font-weight: bold; z-index: 30; pointer-events: none; border-left: 2px solid #ffaa00; }
.verse-item { display: block; padding: 0.25rem; border-radius: 0.3rem; border: 1px solid transparent; margin-bottom: 2px; cursor: pointer; }
.verse-item:hover { border-color: rgba(99, 102, 241, 0.3); background-color: rgba(30, 58, 138, 0.2); }
.verse-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.15rem; }
.verse-number { font-weight: bold; color: #a5b4fc; font-size: 11px; background: #1e293b; padding: 0.1rem 0.4rem; border-radius: 1rem; pointer-events: none; }
.verse-add-btn { background: none; border: none; color: #34d399; font-size: 0.85rem; cursor: pointer; transition: 0.2s; }
.verse-text { font-size: 0.65rem; color: #e2e8f0; line-height: 1.25; margin-left: 0.2rem; padding-left: 0.3rem; border-left: 2px solid #334155; pointer-events: none; }
.btn-freeze-active { background-color: #ea580c !important; border: 2px solid #fbbf24 !important; color: white !important; font-weight: 900; text-shadow: 0 0 6px rgba(0,0,0,0.8); box-shadow: 0 0 12px rgba(234, 88, 12, 0.7); animation: pulse-freeze 1.2s infinite; }
@keyframes pulse-freeze { 0% { box-shadow: 0 0 8px rgba(234, 88, 12, 0.7); } 50% { box-shadow: 0 0 18px rgba(234, 88, 12, 1); } 100% { box-shadow: 0 0 8px rgba(234, 88, 12, 0.7); } }
.dim-slider { width: 100%; height: 4px; -webkit-appearance: none; -moz-appearance: none; appearance: none; background: #334155; border-radius: 5px; outline: none; margin: 4px 0; }
.dim-slider::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 14px; height: 14px; border-radius: 50%; background: #fbbf24;cursor: pointer; border: 2px solid white; }
.dim-slider::-moz-range-thumb { width: 14px; height: 14px; border-radius: 50%; background: #fbbf24; cursor: pointer; border: 2px solid white; }
body.modo-leitura #hymns-list span.text-\[11px\] { font-size: 14px !important; }
body.modo-leitura .setlist-item span.text-\[9px\] { font-size: 12px !important; }
body.modo-leitura #history-container span.text-\[9px\] { font-size: 12px !important; }
body.modo-leitura .verse-text { font-size: 13px !important; line-height: 1.4 !important; }
body.modo-leitura .verse-number { font-size: 11px !important; }
body.modo-leitura input, body.modo-leitura select { font-size: 12px !important; padding-top: 6px !important; padding-bottom: 6px !important; }
body.modo-leitura label.text-\[8px\], body.modo-leitura label.text-\[7px\] { font-size: 10px !important; }
body.modo-leitura .ctrl-btn { font-size: 13px !important; padding: 0.6rem 0.2rem !important; }
body.modo-leitura #active-hymn-title { font-size: 14px !important; }
body.modo-leitura #tab-louvor-btn, body.modo-leitura #tab-biblia-btn, body.modo-leitura #tab-setlist-btn, body.modo-leitura #tab-history-btn { font-size: 12px !important; }
.queue-selected { outline: none; border-color: #6366f1 !important; box-shadow: 0 0 0 2px rgba(99, 102, 241, 0.5); background-color: rgba(30, 41, 59, 0.8) !important; }
