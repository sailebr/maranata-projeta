const SmartMediaSystem = {
    activeYTPlayer: null, ytAPIReady: null, heartbeatInterval: null,

    parseMedia: function(url) {
        if (!url) return null; let str = String(url).trim();
        if (str.startsWith('<video') || str.startsWith('<iframe')) return { type: 'raw_html', html: str };
        let ytMatch = str.match(/^.*(youtu.be\/|v\/|u\/\w\/|embed\/|shorts\/|live\/|watch\?v=|\&v=)([^#\&\?]*).*/), ytId = (ytMatch && ytMatch[2].length === 11) ? ytMatch[2] : null;
        let startMatch = str.match(/[?&]t=(\d+)/) || str.match(/[?&]start=(\d+)/) || str.match(/#t=(\d+)/), startTime = startMatch ? parseInt(startMatch[1]) : 0;
        if (ytId) return { type: 'youtube', ytId, startTime, url: str };
        if (str.match(/\.(mp4|webm|mov)(\?.*)?$/i)) return { type: 'video', src: str, startTime, url: str };
        return { type: 'image', url: str };
    },

    getHTML: function(url, context = 'thumb') {
        let m = this.parseMedia(url); if (!m) return '<div class="w-full h-full bg-black"></div>';
        if (m.type === 'raw_html') return m.html;
        if (m.type === 'youtube') {
            let safeYtId = m.ytId.replace(/"/g, '&quot;').replace(/'/g, '&#39;'), safeStartTime = String(m.startTime || 0).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
            if (context === 'thumb') return `<div class="w-full h-full bg-black overflow-hidden relative flex items-center justify-center"><img src="https://img.youtube.com/vi/${safeYtId}/hqdefault.jpg" class="w-full h-full object-cover opacity-70"><div class="absolute text-white text-4xl pointer-events-none">▶</div></div>`;
            return `<div id="yt-player-${safeYtId}" data-ytid="${safeYtId}" data-start="${safeStartTime}" class="w-full h-full pointer-events-none"></div>`;
        }
        if (m.type === 'video') {
            let safeSrc = m.src.replace(/"/g, '&quot;').replace(/'/g, '&#39;'), safeStartTime = String(m.startTime || 0).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
            if (context === 'thumb') return `<div class="w-full h-full bg-black overflow-hidden relative flex items-center justify-center"><video src="${safeSrc}" muted class="w-full h-full object-cover opacity-70"></video><div class="absolute text-white text-4xl pointer-events-none">▶</div></div>`;
            return `<video src="${safeSrc}#t=${safeStartTime}" autoplay loop playsinline class="w-full h-full object-cover pointer-events-none"></video>`;
        }
        let safeUrl = m.url.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
        return `<img src="${safeUrl}" class="w-full h-full object-contain">`;
    },

    initYouTubeAPI: function(playerDivId, ytId, startTime, onTimeUpdate, resumePaused) {
        if (!window.YT) { let tag = document.createElement('script'); tag.src = "https://www.youtube.com/iframe_api"; document.head.appendChild(tag); window.onYouTubeIframeAPIReady = () => { this.ytAPIReady = true; this.createPlayer(playerDivId, ytId, startTime, onTimeUpdate, resumePaused); }; } 
        else this.createPlayer(playerDivId, ytId, startTime, onTimeUpdate, resumePaused);
    },

    createPlayer: function(playerDivId, ytId, startTime, onTimeUpdate, resumePaused) {
        if (!window.YT || !window.YT.Player) return;
        if (this.activeYTPlayer) { this.activeYTPlayer.loadVideoById({ videoId: ytId, startSeconds: startTime || 0 }); if (resumePaused) try { this.activeYTPlayer.pauseVideo(); } catch(e) {} return; }
        let jaTocou = false;
        this.activeYTPlayer = new YT.Player(playerDivId, {
            videoId: ytId,
            playerVars: { autoplay: 1, controls: 0, start: startTime || 0, rel: 0, modestbranding: 1, iv_load_policy: 3, cc_load_policy: 0, fs: 0, disablekb: 1 },
            events: {
                'onReady': (e) => { if (resumePaused) { try { e.target.seekTo(startTime || 0, true); } catch(err) {} e.target.pauseVideo(); } else e.target.playVideo(); try { e.target.unloadModule('captions'); } catch(err) {} try { e.target.unloadModule('cc'); } catch(err) {} },
                'onStateChange': (e) => { if (e.data === YT.PlayerState.PLAYING) { jaTocou = true; try { e.target.unloadModule('captions'); } catch(err) {} } if (e.data === YT.PlayerState.ENDED && jaTocou) { let dd = 0, tt = 0; try { dd = +e.target.getDuration() || 0; tt = +e.target.getCurrentTime() || 0; } catch(err) {} if (dd && tt < dd - 2) return; e.target.seekTo(0); e.target.playVideo(); } }
            }
        });
        if (onTimeUpdate) {
            if (this.heartbeatInterval) clearInterval(this.heartbeatInterval);
            this.heartbeatInterval = setInterval(() => { try { onTimeUpdate({ time: this.activeYTPlayer.getCurrentTime(), duration: this.activeYTPlayer.getDuration(), state: this.activeYTPlayer.getPlayerState() === 1 ? 'playing' : 'paused' }); } catch(e) {} }, 1000);
        }
    },

    control: function(action, time) {
        if (this.activeYTPlayer) { try { if (action === 'play') this.activeYTPlayer.playVideo(); else if (action === 'pause') this.activeYTPlayer.pauseVideo(); else if (action === 'restart') { this.activeYTPlayer.seekTo(0, true); this.activeYTPlayer.playVideo(); } else if (action === 'seek') this.activeYTPlayer.seekTo(time || 0, true); else if (action === 'back10') this.activeYTPlayer.seekTo(Math.max(0, this.activeYTPlayer.getCurrentTime() - 10), true); else if (action === 'fwd10') this.activeYTPlayer.seekTo(this.activeYTPlayer.getCurrentTime() + 10, true); } catch(e) {} }
        document.querySelectorAll('video').forEach(vid => { if (action === 'play') vid.play().catch(()=>{}); else if (action === 'pause') vid.pause(); else if (action === 'restart') { vid.currentTime = 0; vid.play().catch(()=>{}); } else if (action === 'seek') vid.currentTime = time || 0; else if (action === 'back10') vid.currentTime = Math.max(0, vid.currentTime - 10); else if (action === 'fwd10') vid.currentTime = vid.currentTime + 10; });
    },

    destroy: function(container) {
        if (this.heartbeatInterval) { clearInterval(this.heartbeatInterval); this.heartbeatInterval = null; }
        if (!container) return;
        if (this.activeYTPlayer) { try { this.activeYTPlayer.destroy(); } catch(e) {} this.activeYTPlayer = null; }
        container.querySelectorAll('video').forEach(v => { v.pause(); v.removeAttribute('src'); v.load(); }); container.innerHTML = '';
    }
};
