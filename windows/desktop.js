// OCHAGWU Bible Windows v2.0 — Windows (Neutralino) fitting layer.
// The app itself is the exact same shared source as Android v3.7
// (index.html/style.css/app.js/audio.js/plans.js/bible-data.js + bundled
// verse/chapter MP3s). This file only bridges the two things a desktop
// WebView cannot do the Android way:
//  1. GitHub Releases sends no CORS header, so fetch() of
//     audio-manifest.json is blocked in the WebView. Route that one
//     request through Windows' built-in curl.exe via Neutralino, so new
//     chapter batches appear in the Windows app as they upload to
//     GitHub — no app update needed, same as Android.
//  2. Book-pack download links open in the default browser, and the
//     Windows media overlay / media keys drive the same player logic
//     (play/pause exact position, Prev/Next verse/chapter, seek).
(function () {
  var nativeFetch = window.fetch ? window.fetch.bind(window) : null;
  function isManifestUrl(url) {
    return typeof url === 'string' &&
      /^https:\/\/github\.com\/OCHAGWU-001\/ochagwu-bible\/releases\/download\/audio-manifest\/audio-manifest\.json$/.test(url);
  }
  if (nativeFetch) {
    window.fetch = function (input, init) {
      var url = typeof input === 'string' ? input : (input && input.url);
      if (isManifestUrl(url) && window.Neutralino && Neutralino.os && Neutralino.os.execCommand) {
        return Neutralino.os.execCommand('curl.exe -sL --max-time 30 "' + url + '"')
          .then(function (r) {
            var text = (r && r.stdOut) || '';
            return {
              ok: text.trim().charAt(0) === '{',
              text: function () { return Promise.resolve(text); }
            };
          })
          .catch(function () { return nativeFetch(input, init); });
      }
      return nativeFetch(input, init);
    };
  }

  // SEEK FIX (Isaac video, 22 Dec 2026): dragging the seek bar on a
  // bundled chapter (Genesis 1 Male) reset playback to 0:00 instead of
  // jumping. Cause: Neutralino's embedded-resource server does not
  // answer HTTP Range requests, and Chromium/WebView2 media seeking
  // needs Range — without it a seek reloads the file from the start.
  // Fix, Windows-only: bundled (relative-URL) audio is fetched once
  // into a Blob and played from an object URL, which is fully
  // seekable locally (drag, click-to-jump and +-10s all land exactly).
  // Streamed GitHub chapters (https) keep direct playback — GitHub's
  // download servers do support Range. Shared/Android code untouched.
  var NativeAudio = window.Audio;
  if (NativeAudio) {
    window.Audio = function (url) {
      if (!url || /^https?:\/\//i.test(url)) return new NativeAudio(url);
      var a = new NativeAudio();
      var nativePlay = a.play.bind(a);
      var ready = fetch(url)
        .then(function (r) { if (!r.ok) throw new Error('audio fetch ' + r.status); return r.blob(); })
        .then(function (blob) { a.src = URL.createObjectURL(blob); return a; })
        .catch(function () { a.src = url; return a; }); // fallback: direct src
      // app.js calls play() immediately; queue it until the blob src is
      // set so playback starts normally (and its promise still settles).
      a.play = function () { return ready.then(function () { return nativePlay(); }); };
      return a;
    };
  }

  var nativeOpen = window.open ? window.open.bind(window) : null;
  window.open = function (url) {
    if (window.Neutralino && Neutralino.os && Neutralino.os.open &&
        typeof url === 'string' && /^https:\/\//.test(url)) {
      Neutralino.os.open(url);
      return null;
    }
    return nativeOpen ? nativeOpen(url) : null;
  };
  // Windows media overlay + keyboard media keys (equivalent of the
  // Android lock-screen / Xiaomi panel controls in v3.4+).
  if ('mediaSession' in navigator) {
    try {
      navigator.mediaSession.setActionHandler('play', function () { togglePlayer(); });
      navigator.mediaSession.setActionHandler('pause', function () { togglePlayer(); });
      navigator.mediaSession.setActionHandler('previoustrack', function () { playerStep(-1); });
      navigator.mediaSession.setActionHandler('nexttrack', function () { playerStep(1); });
      navigator.mediaSession.setActionHandler('seekbackward', function () { skipPlayer(-10); });
      navigator.mediaSession.setActionHandler('seekforward', function () { skipPlayer(10); });
      navigator.mediaSession.setActionHandler('seekto', function (d) {
        if (d && typeof d.seekTime === 'number') seekPlayerTo(d.seekTime);
      });
    } catch (e) { /* older WebView: in-app player still works */ }
    var lastTitle = '';
    setInterval(function () {
      var el = document.getElementById('playerTitle');
      var title = el ? el.textContent : '';
      if (title && title !== lastTitle) {
        lastTitle = title;
        try {
          navigator.mediaSession.metadata = new MediaMetadata({
            title: title.split(' · ')[0],
            artist: 'OCHAGWU Bible',
            album: title
          });
        } catch (e) {}
      }
    }, 1000);
  }
})();

// FULLSCREEN + FILL-SCREEN (Isaac 22 Dec 2026): Windows content fills
// the whole window like Android (no narrow middle column), starts
// maximized, and users can enter true game-style fullscreen (no
// taskbar/side icons) via the ⛶ button or F11; Esc/F11 exits.
(function(){
 var st=document.createElement('style');
 st.textContent='.shell{max-width:none!important;width:100%!important;padding-left:clamp(20px,4vw,64px)!important;padding-right:clamp(20px,4vw,64px)!important}.bottomnav{width:100%!important}.player{width:min(1100px,calc(100% - 24px))!important}@media(min-width:900px){.shell{max-width:none!important}}#fsBtn{position:fixed;right:18px;bottom:96px;z-index:40;width:48px;height:48px;border-radius:50%;border:1px solid #ece6dc;background:#fff;color:#92400e;font-size:22px;box-shadow:0 10px 24px rgba(41,32,24,.22);cursor:pointer}';
 document.head.appendChild(st);
 var fs=false;
 function setFs(on){
   fs=on;
   try{
     if(window.Neutralino&&Neutralino.window&&Neutralino.window.setFullScreen){if(on)Neutralino.window.setFullScreen();else if(Neutralino.window.exitFullScreen)Neutralino.window.exitFullScreen();return;}
   }catch(e){}
   try{
     if(on&&document.documentElement.requestFullscreen)document.documentElement.requestFullscreen();
     if(!on&&document.fullscreenElement)document.exitFullscreen();
   }catch(e){}
 }
 function toggle(){setFs(!fs);}
 function addBtn(){
   if(document.getElementById('fsBtn'))return;
   var b=document.createElement('button');b.id='fsBtn';b.type='button';
   b.textContent='\u26F6';b.title='Full screen (F11)';b.setAttribute('aria-label','Toggle full screen');
   b.onclick=toggle;document.body.appendChild(b);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',addBtn);else addBtn();
 document.addEventListener('keydown',function(e){
   if(e.key==='F11'){e.preventDefault();toggle();}
   else if(e.key==='Escape'&&fs){setFs(false);}
 });
 document.addEventListener('fullscreenchange',function(){fs=!!document.fullscreenElement;});
})();
