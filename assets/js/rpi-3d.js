/* T.U.L.O.N.G. RPi Box — 3D product stage loader.
   The compressed viewer (assets/3d/*.gz) is the same one that was embedded in the original About Us page; it is now
   fetched as separate files, decompressed in the browser and run inside a sandbox-free blob iframe.
   Needs to be served over http(s) (GitHub Pages, Netlify, Vercel, `python -m http.server` ...) — not file://. */
(function () {
    'use strict';
    var stage = document.getElementById('stage'), frame = document.getElementById('rpi3d'), host = document.getElementById('product');
    if (!stage || !frame) return;

    var base = (function () {
        var s = document.currentScript && document.currentScript.src;
        return s ? s.replace(/js\/[^\/]*$/, '') : 'assets/';
    })();
    var poster = stage.querySelector('.stage-poster'); if (poster && poster.complete) poster.classList.add('on');
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches, isReady = false, vis = true, started = false;

    function post(m) { try { frame.contentWindow.postMessage(m, '*'); } catch (e) {} }
    function pauseState() { post({ tulong: 'pause', v: reduce || !vis || document.hidden }); }

    function gunzip(url) {
        return fetch(url).then(function (r) {
            if (!r.ok) throw new Error(url + ' ' + r.status);
            return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
        });
    }
    function toB64(buf) {
        var u = new Uint8Array(buf), s = '', CH = 0x8000;
        for (var i = 0; i < u.length; i += CH) s += String.fromCharCode.apply(null, u.subarray(i, i + CH));
        return btoa(s);
    }
    function start() {
        if (started) return; started = true;
        if (typeof DecompressionStream === 'undefined' || !window.fetch) { stage.classList.add('failed'); return; }
        Promise.all([gunzip(base + '3d/rpi-shell.html.gz'), gunzip(base + '3d/rpi-wasm.bin.gz'), gunzip(base + '3d/rpi-model.bin.gz')]).then(function (p) {
            var html = new TextDecoder().decode(p[0])
                .replace('@@WASM@@', function () { return toB64(p[1]); })
                .replace('@@MODEL@@', function () { return toB64(p[2]); });
            frame.src = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
        }).catch(function () { stage.classList.add('failed'); });
    }

    window.addEventListener('message', function (e) {
        if (e.source !== frame.contentWindow || !e.data) return;
        if (e.data.tulong === 'ready') { isReady = true; stage.classList.add('ready'); pauseState(); }
        if (e.data.tulong === 'failed') stage.classList.add('failed');
        if (e.data.tulong === 'phase') stage.setAttribute('data-phase', e.data.name);
    });
    if ('IntersectionObserver' in window) {
        // start downloading the model shortly before the section comes into view; pause rendering while it is off-screen
        new IntersectionObserver(function (en) { if (en[0].isIntersecting) start(); }, { rootMargin: '1400px 0px' }).observe(host);
        new IntersectionObserver(function (en) { vis = en[0].isIntersecting; if (isReady) pauseState(); }, { threshold: 0 }).observe(stage);
    } else start();
    document.addEventListener('visibilitychange', function () { if (isReady) pauseState(); });
    // subtle parallax: the product leans toward the cursor
    addEventListener('pointermove', function (e) {
        if (!isReady || reduce || e.pointerType !== 'mouse' || !vis) return;
        var r = stage.getBoundingClientRect();
        post({ tulong: 'pointer', x: (e.clientX / innerWidth - 0.5) * 2, y: Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2)) });
    }, { passive: true });
})();
