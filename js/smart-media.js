const SmartMediaSystem = {
    activeYTPlayer: null,
    ytAPIReady: null,
    heartbeatInterval: null,

    parseMedia: function(url) {
        if (!url) return null;
        let str = String(url).trim();

        let ytMatch = str.match(/^.*(youtu.be\/|v\/|u\/\w\/|embed\/|shorts\/|live\/|watch\?v=|\&v=)([^#\&\?]*).*/);
        let ytId = (ytMatch && ytMatch[2].length === 11) ? ytMatch[2] : null;
        let startMatch = str.match(/[?&]t=(\d+)/) || str.match(/[?&]start=(\d+)/) || str.match(/#t=(\d+)/);
        let startTime = startMatch ? parseInt(startMatch[1]) : 0;

        if (ytId) return { type: 'youtube', ytId, startTime, url: str };
        if (str.match(/\.(mp4|webm|mov)(\?.*)?$/i)) return { type: 'video', src: str, startTime, url: str };
        
        return { type: 'image', url: str };
    },

    getHTML: function(url, context = 'thumb') {
        let m = this.parseMedia(url);
        if (!m) return '<div style="width:100%;height:100%;background:#000;"></div>';

        if (m.type === 'youtube') {
            if (context === 'thumb') {
                return `<div style="position:relative;width:100%;height:100%;background:#000;overflow:hidden;">
                            <img src="https://img.youtube.com/vi/${m.ytId}/hqdefault.jpg" style="width:100%;height:100%;object-fit:cover;opacity:0.7;">
                            <div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);font-size:40px;color:#fff;">▶</div>
                        </div>`;
            }
            return `<div id="yt-player-${m.ytId}" data-ytid="${m.ytId}" data-start="${m.startTime||0}" style="width:100%;height:100%;pointer-events:none;"></div>`;
        }

        if (m.type === 'video') {
            if (context === 'thumb') {
                return `<div style="position:relative;width:100%;height:100%;background:#000;overflow:hidden;">
                            <video src="${m.src}" muted style="width:100%;height:100%;object-fit:cover;opacity:0.7;"></video>
                            <div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);font-size:40px;color:#fff;">▶</div>
                        </div>`;
            }
            return `<video src="${m.src}#t=${m.startTime||0}" autoplay loop playsinline style="width:100%;height:100%;object-fit:cover;pointer-events:none;"></video>`;
        }

        return `<img src="${m.url}" style="width:100%;height:100%;object-fit:contain;">`;
    },

    initYouTubeAPI: function(playerDivId, ytId, startTime, onTimeUpdate) {
        if (!window.YT) {
            let tag = document.createElement('script');
            tag.src = "https://www.youtube.com/iframe_api";
            document.head.appendChild(tag);
            window.onYouTubeIframeAPIReady = () => {
                this.ytAPIReady = true;
                this.createPlayer(playerDivId, ytId, startTime, onTimeUpdate);
            };
        } else {
            this.createPlayer(playerDivId, ytId, startTime, onTimeUpdate);
        }
    },

    createPlayer: function(playerDivId, ytId, startTime, onTimeUpdate) {
        if (!window.YT || !window.YT.Player) return;
        
        if (this.activeYTPlayer) {
            this.activeYTPlayer.loadVideoById({ videoId: ytId, startSeconds: startTime || 0 });
            return;
        }

        this.activeYTPlayer = new YT.Player(playerDivId, {
            videoId: ytId,
            playerVars: {
                autoplay: 1, controls: 0, start: startTime || 0,
                rel: 0, modestbranding: 1, iv_load_policy: 3,
                cc_load_policy: 0, fs: 0, disablekb: 1
            },
            events: {
                'onReady': (e) => {
                    e.target.playVideo();
                    try { e.target.unloadModule('captions'); } catch(err) {}
                    try { e.target.unloadModule('cc'); } catch(err) {}
                },
                'onStateChange': (e) => {
                    if (e.data === YT.PlayerState.PLAYING) {
                        try { e.target.unloadModule('captions'); } catch(err) {}
                    }
                    if (e.data === YT.PlayerState.ENDED) {
                        e.target.seekTo(0);
                        e.target.playVideo();
                    }
                }
            }
        });

        if (onTimeUpdate) {
            if (this.heartbeatInterval) clearInterval(this.heartbeatInterval);
            this.heartbeatInterval = setInterval(() => {
                try {
                    onTimeUpdate({
                        time: this.activeYTPlayer.getCurrentTime(),
                        duration: this.activeYTPlayer.getDuration(),
                        state: this.activeYTPlayer.getPlayerState() === 1 ? 'playing' : 'paused'
                    });
                } catch(e) {}
            }, 1000);
        }
    },

    control: function(action) {
        if (this.activeYTPlayer) {
            try {
                if (action === 'play') this.activeYTPlayer.playVideo();
                else if (action === 'pause') this.activeYTPlayer.pauseVideo();
                else if (action === 'restart') { this.activeYTPlayer.seekTo(0, true); this.activeYTPlayer.playVideo(); }
            } catch(e) {}
        }
        let vids = document.querySelectorAll('video');
        vids.forEach(vid => {
            if (action === 'play') vid.play().catch(()=>{});
            else if (action === 'pause') vid.pause();
            else if (action === 'restart') { vid.currentTime = 0; vid.play().catch(()=>{}); }
        });
    },

    destroy: function(container) {
        if (this.heartbeatInterval) { clearInterval(this.heartbeatInterval); this.heartbeatInterval = null; }
        if (!container) return;
        if (this.activeYTPlayer) {
            try { this.activeYTPlayer.destroy(); } catch(e) {}
            this.activeYTPlayer = null;
        }
        container.querySelectorAll('video').forEach(v => { v.pause(); v.removeAttribute('src'); v.load(); });
        container.innerHTML = '';
    }
};
