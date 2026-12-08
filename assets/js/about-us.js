/* T.U.L.O.N.G. About Us — UI behaviour (loader, scramble text, reveals, hero video, hotspots, FAQ, team tilt) */
(function () {
    'use strict';

    var d = document, body = d.body;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    function $(s, r) { return (r || d).querySelector(s); }
    function $$(s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); }
    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

    /* ───────── 1 · split text into masked words / hero characters ───────── */
    $$('.split').forEach(function (el) {
        var i = 0;
        (function walk(node) {
            Array.prototype.slice.call(node.childNodes).forEach(function (n) {
                if (n.nodeType === 3) {
                    var frag = d.createDocumentFragment();
                    n.textContent.split(/(\s+)/).forEach(function (part) {
                        if (!part) return;
                        if (/^\s+$/.test(part)) { frag.appendChild(d.createTextNode(' ')); return; }
                        var w = d.createElement('span'), s = d.createElement('span');
                        w.className = 'w'; s.textContent = part; s.style.setProperty('--i', i++);
                        w.appendChild(s); frag.appendChild(w);
                    });
                    node.replaceChild(frag, n);
                } else if (n.nodeType === 1) { walk(n); }
            });
        })(el);
    });
    $$('[data-split-chars]').forEach(function (el) {
        var t = el.textContent; el.textContent = '';
        t.split('').forEach(function (ch, i) {
            var s = d.createElement('span'); s.className = 'c'; s.textContent = ch; s.style.setProperty('--i', i); el.appendChild(s);
        });
    });

    /* ───────── 2 · scramble text (nav + back-to-top) ───────── */
    var GLYPHS = '!<>-_\\/[]{}=+*^?#0123456789';
    function scramble(el) {
        if (reduce || el._scr) return;
        var final = el.getAttribute('data-final') || el.textContent;
        el.setAttribute('data-final', final);
        el.style.minWidth = el.getBoundingClientRect().width + 'px';
        var start = performance.now(), dur = 520, len = final.length;
        el._scr = true;
        (function tick(now) {
            var p = clamp((now - start) / dur, 0, 1), out = '';
            for (var i = 0; i < len; i++) {
                var ch = final.charAt(i);
                out += (ch === ' ' || p > i / len + .25) ? ch : GLYPHS.charAt((Math.random() * GLYPHS.length) | 0);
            }
            el.textContent = out;
            if (p < 1) requestAnimationFrame(tick); else { el.textContent = final; el._scr = false; }
        })(start);
    }
    $$('[data-scramble]').forEach(function (a) {
        var b = $('b', a); if (!b) return;
        a.addEventListener('mouseenter', function () { scramble(b); });
        a.addEventListener('focus', function () { scramble(b); });
    });

    /* ───────── 3 · scroll reveal ───────── */
    var revealEls = $$('.reveal, .split');
    function shown(el) {
        el.classList.add('in');
        if (el.classList.contains('member')) {
            var dl = parseFloat(el.style.getPropertyValue('--d')) || 0;
            setTimeout(function () { el.classList.add('done'); }, (dl + 1.9) * 1000);
        }
    }
    // staggered portrait entrance (gallery opens from the middle outwards)
    var members = $$('.gallery .member'), mid = (members.length - 1) / 2;
    members.forEach(function (m, i) {
        m.style.setProperty('--d', (Math.abs(i - mid) * 0.09) + 's');
        m.style.setProperty('--fd', (-i * 0.7) + 's');
    });
    var guide = $('.guide .member'); if (guide) guide.style.setProperty('--fd', '-2s');

    var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) { shown(en.target); io.unobserve(en.target); } });
    }, { threshold: 0.15, rootMargin: '0px 0px -4% 0px' }) : null;
    function observeReveals() { revealEls.forEach(function (e) { io ? io.observe(e) : shown(e); }); }

    /* ───────── 4 · loader ───────── */
    var loader = $('#loader'), wordsEl = $('#loaderWords'), countEl = $('#loaderCount'), barEl = $('#loaderBar');
    var heroVideo = $('#heroVideo');
    var done = false;

    function setWord(text, accent) {
        return new Promise(function (res) {
            wordsEl.className = 'loader__words' + (accent ? ' acc' : '');
            wordsEl.innerHTML = '';
            text.split('').forEach(function (ch, i) {
                var s = d.createElement('span'); s.textContent = ch; s.style.setProperty('--i', i); wordsEl.appendChild(s);
            });
            void wordsEl.offsetWidth;
            wordsEl.classList.add('on');
            setTimeout(res, 260 + text.length * 35);
        });
    }
    function hideWord() {
        return new Promise(function (res) { wordsEl.classList.remove('on'); wordsEl.classList.add('off'); setTimeout(res, 300); });
    }
    function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

    function finish() {
        if (done) return; done = true;
        body.classList.remove('is-loading');
        loader.classList.add('is-out');
        setTimeout(function () { body.classList.add('is-ready'); }, 450);
        setTimeout(function () { loader.style.display = 'none'; }, 1700);
        observeReveals();
    }
    function runLoader() {
        var seen = false;
        try { seen = sessionStorage.getItem('tulong-about-seen') === '1'; } catch (e) {}
        if (reduce || !loader) { finish(); return; }

        var pct = 0, target = 0;
        (function count() {
            pct += (target - pct) * 0.12 + 0.2; if (pct > target) pct = target;
            countEl.textContent = String(Math.round(pct)).padStart(3, '0');
            barEl.style.transform = 'scaleX(' + pct / 100 + ')';
            if (!done) requestAnimationFrame(count);
        })();

        var ready = new Promise(function (res) {
            var t = setTimeout(res, 4500);
            function ok() { clearTimeout(t); res(); }
            if (!heroVideo) return ok();
            if (heroVideo.readyState >= 3) ok(); else heroVideo.addEventListener('canplay', ok, { once: true });
            heroVideo.addEventListener('error', ok, { once: true });
        });
        var fontsReady = (d.fonts && d.fonts.ready) ? d.fonts.ready : Promise.resolve();

        var words = seen ? [['Loading', false], ['Reach', true]] : [['Loading', false], ['Locate', true], ['Respond', false], ['Reach', true]];
        (async function seq() {
            await fontsReady.catch(function () {});
            for (var i = 0; i < words.length; i++) {
                target = Math.round((i + 1) / words.length * 78);
                if (i === 1) loader.classList.add('show-box');
                await setWord(words[i][0], words[i][1]);
                await sleep(seen ? 100 : 180);
                if (i < words.length - 1) await hideWord();
            }
            target = 100;
            await ready;
            await sleep(450);
            try { sessionStorage.setItem('tulong-about-seen', '1'); } catch (e) {}
            finish();
        })();
    }
    runLoader();

    /* ───────── 5 · header, menu, dock, progress, glow ───────── */
    var hdr = $('#hdr'), dock = $('#dock'), bar = $('#progress'), menu = $('#menu'), menuBtn = $('#menuBtn');
    var navLinks = $$('.hdr__nav a'), ticking = false;
    function onScroll() {
        ticking = false;
        var y = window.scrollY || 0, h = d.documentElement.scrollHeight - innerHeight;
        hdr.classList.toggle('is-scrolled', y > 60);
        dock.classList.toggle('is-compact', y > innerHeight * 0.5);
        bar.style.transform = 'scaleX(' + (h > 0 ? clamp(y / h, 0, 1) : 0) + ')';
        if (y < innerHeight * 1.2 && !reduce) heroVideo && heroVideo.style.setProperty('--py', (y * 0.14).toFixed(1) + 'px');
        var mi = $('#missionImg');
        if (mi && !reduce) { var r = mi.parentNode.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) mi.style.setProperty('--my', ((r.top + r.height / 2 - innerHeight / 2) * -0.08).toFixed(1) + 'px'); }
        $$('[data-par]').forEach(function (el) {
            if (reduce) return;
            var r = el.getBoundingClientRect(); if (r.bottom < -200 || r.top > innerHeight + 200) return;
            var k = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
            el.style.setProperty('--gy', (k * parseFloat(el.getAttribute('data-par'))).toFixed(1) + 'px');
        });
    }
    addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    addEventListener('resize', onScroll);
    onScroll();

    // active nav link
    if ('IntersectionObserver' in window) {
        var map = {};
        navLinks.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
        var so = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
                var a = map[en.target.id]; if (!a) return;
                if (en.isIntersecting) { navLinks.forEach(function (n) { n.classList.remove('is-active'); }); a.classList.add('is-active'); }
                else a.classList.remove('is-active');
            });
        }, { rootMargin: '-45% 0px -50% 0px' });
        Object.keys(map).forEach(function (id) { var s = d.getElementById(id); if (s) so.observe(s); });
    }

    function setMenu(open) {
        menu.classList.toggle('open', open);
        menu.setAttribute('aria-hidden', open ? 'false' : 'true');
        menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
        $('b', menuBtn).textContent = open ? 'Close' : 'Menu';
        body.classList.toggle('is-locked', open);
    }
    menuBtn.addEventListener('click', function () { setMenu(!menu.classList.contains('open')); });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });

    // cursor glow
    var glow = $('#glow');
    addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        glow.style.setProperty('--gx', e.clientX + 'px'); glow.style.setProperty('--gy', e.clientY + 'px');
    });

    /* ───────── 6 · hero video: step caption, cursor chip, modal ───────── */
    var STEP_T = [1.6, 5.0, 8.6, 12.0, 14.6, 18.4];
    var stepEl = $('#heroStep'), lastStep = -1;
    var names = ['Base plate', 'Raspberry Pi board', 'Enclosure shell', 'Status buttons', 'Touchscreen', 'Ready for the grid'];
    function updateStep() {
        if (!heroVideo) return;
        var t = heroVideo.currentTime, idx = 0;
        STEP_T.forEach(function (s, i) { if (t >= s) idx = i; });
        if (idx !== lastStep) {
            lastStep = idx;
            $('span', stepEl).textContent = '[ 0' + (idx + 1) + ' / 06 ]';
            var b = $('b', stepEl); b.style.opacity = 0;
            setTimeout(function () { b.textContent = names[idx]; b.style.opacity = 1; }, 160);
        }
    }
    if (heroVideo) {
        heroVideo.addEventListener('timeupdate', updateStep);
        var show = function () { heroVideo.classList.add('ready'); };
        if (heroVideo.readyState >= 2) show(); else heroVideo.addEventListener('loadeddata', show, { once: true });
        heroVideo.addEventListener('error', function () { /* poster stays visible */ }, true);
        var p = heroVideo.play && heroVideo.play(); if (p && p.catch) p.catch(function () {});
        // pause when the hero is off-screen
        if ('IntersectionObserver' in window) new IntersectionObserver(function (en) {
            if (en[0].isIntersecting) { var q = heroVideo.play(); if (q && q.catch) q.catch(function () {}); } else heroVideo.pause();
        }, { threshold: 0 }).observe($('.hero'));
    }

    // cursor chip over the hero
    var cursor = $('#cursor'), hero = $('.hero'), cx = 0, cy = 0, tx = 0, ty = 0, cOn = false, cRaf = false;
    function cursorLoop() {
        cx += (tx - cx) * 0.2; cy += (ty - cy) * 0.2;
        cursor.style.setProperty('--cx', (cx + 22) + 'px'); cursor.style.setProperty('--cy', (cy + 22) + 'px');
        if (cOn || Math.abs(tx - cx) > .5) requestAnimationFrame(cursorLoop); else cRaf = false;
    }
    if (finePointer && hero && cursor) {
        hero.classList.add('has-cursor');
        hero.addEventListener('pointermove', function (e) {
            if (e.pointerType !== 'mouse') return;
            tx = e.clientX; ty = e.clientY;
            var over = e.target.closest && e.target.closest('a, button');
            var on = !over;
            if (on && !cOn) { cx = tx; cy = ty; }
            cOn = on; cursor.classList.toggle('on', on);
            if (!cRaf) { cRaf = true; requestAnimationFrame(cursorLoop); }
        });
        hero.addEventListener('pointerleave', function () { cOn = false; cursor.classList.remove('on'); });
        hero.addEventListener('click', function (e) { if (!(e.target.closest && e.target.closest('a, button'))) openVideo(); });
    }

    // modal
    var vmodal = $('#vmodal'), vv = $('#vmodalVideo'), lastFocus = null;
    function openVideo() {
        lastFocus = d.activeElement;
        if (!vv.querySelector('source')) {
            ['mp4:video/mp4', 'webm:video/webm'].forEach(function (t) {
                var s = d.createElement('source'); s.src = 'assets/video/rpi-build-full.' + t.split(':')[0]; s.type = t.split(':')[1]; vv.appendChild(s);
            });
            vv.load();
        }
        vmodal.classList.add('open'); vmodal.setAttribute('aria-hidden', 'false'); body.classList.add('is-locked');
        cursor && cursor.classList.remove('on');
        var p = vv.play(); if (p && p.catch) p.catch(function () {});
        $('.vmodal__close', vmodal).focus();
    }
    function closeVideo() {
        vv.pause(); vmodal.classList.remove('open'); vmodal.setAttribute('aria-hidden', 'true'); body.classList.remove('is-locked');
        if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    $('#playBtn').addEventListener('click', function (e) { e.stopPropagation(); openVideo(); });
    $$('[data-close]', vmodal).forEach(function (b) { b.addEventListener('click', closeVideo); });

    /* ───────── 7 · showcase hotspots + specs panel ───────── */
    var stage = $('#stage'), specs = $('#specs'), hots = $$('.hot'), specItems = $$('.spec'), cur = -1, hotLast = null;
    function openSpec(i) {
        var n = specItems.length; i = (i + n) % n; cur = i;
        specItems.forEach(function (s, k) { s.classList.toggle('is-on', k === i); s.setAttribute('aria-hidden', k === i ? 'false' : 'true'); });
        hots.forEach(function (h) { h.classList.toggle('is-active', +h.getAttribute('data-spec') === i); });
        specs.classList.add('open'); specs.setAttribute('aria-hidden', 'false');
    }
    function closeSpec() {
        specs.classList.remove('open'); specs.setAttribute('aria-hidden', 'true'); hots.forEach(function (h) { h.classList.remove('is-active'); }); cur = -1;
        if (hotLast && hotLast.focus) hotLast.focus();
    }
    hots.forEach(function (h) {
        h.addEventListener('click', function () {
            var i = +h.getAttribute('data-spec');
            if (cur === i && specs.classList.contains('open')) { closeSpec(); return; }
            hotLast = h; openSpec(i);
        });
    });
    $$('[data-specs-close]').forEach(function (b) { b.addEventListener('click', closeSpec); });
    $('#specPrev').addEventListener('click', function () { openSpec(cur - 1); });
    $('#specNext').addEventListener('click', function () { openSpec(cur + 1); });
    // buttons appear with the stage even if the 3D model cannot load
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (en, o) { if (en[0].isIntersecting) { setTimeout(function () { stage.classList.add('show-hud'); }, 600); o.disconnect(); } }, { threshold: 0.2 }).observe(stage);
    } else stage.classList.add('show-hud');

    addEventListener('keydown', function (e) {
        if (e.key !== 'Escape') return;
        if (vmodal.classList.contains('open')) closeVideo();
        else if (specs.classList.contains('open')) closeSpec();
        else if (menu.classList.contains('open')) setMenu(false);
    });

    /* ───────── 8 · how-it-works: highlight the step in view ───────── */
    var stepEls = $$('[data-step]');
    if ('IntersectionObserver' in window) {
        var sio = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) { en.target.classList.toggle('is-active', en.isIntersecting); });
        }, { rootMargin: '-35% 0px -35% 0px' });
        stepEls.forEach(function (s) { sio.observe(s); });
    } else stepEls.forEach(function (s) { s.classList.add('is-active'); });

    /* ───────── 9 · FAQ accordion ───────── */
    $$('.qa__q').forEach(function (q) {
        q.addEventListener('click', function () {
            var qa = q.parentNode, open = !qa.classList.contains('open');
            $$('.qa.open').forEach(function (o) { if (o !== qa) { o.classList.remove('open'); $('.qa__q', o).setAttribute('aria-expanded', 'false'); } });
            qa.classList.toggle('open', open); q.setAttribute('aria-expanded', open ? 'true' : 'false');
        });
    });

    /* ───────── 10 · 3D tilt + spotlight on each portrait (mouse only) ───────── */
    $$('.member').forEach(function (m) {
        var photo = $('.photo', m);
        m.addEventListener('pointermove', function (e) {
            if (e.pointerType !== 'mouse') return;
            var r = m.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
            m.style.setProperty('--mx', x + 'px'); m.style.setProperty('--my', y + 'px');
            photo.classList.add('tilting');
            photo.style.setProperty('--ry', ((x / r.width - 0.5) * 14) + 'deg');
            photo.style.setProperty('--rx', ((y / r.height - 0.5) * -12) + 'deg');
        });
        m.addEventListener('pointerleave', function () {
            photo.classList.remove('tilting');
            photo.style.setProperty('--rx', '0deg'); photo.style.setProperty('--ry', '0deg');
        });
    });

    // expose phase label for the 3D tag (rpi-3d.js sets data-phase on #stage)
    var tag = $('#tagtxt'), PH = { assembled: 'Assembled', exploding: 'Exploding view', exploded: 'Exploded', assembling: 'Assembling' };
    if (stage && tag && 'MutationObserver' in window) new MutationObserver(function () { tag.textContent = PH[stage.getAttribute('data-phase')] || 'Assembled'; }).observe(stage, { attributes: true, attributeFilter: ['data-phase'] });
})();
