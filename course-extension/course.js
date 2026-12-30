/* APF Course Helper: the Android app's course tools, as a browser extension (Chrome, Edge, Orion on iPad).
   Runs only on autismpartnershipfoundation.org pages. Everything stays on APF's site, so APF keeps tracking your
   progress; this only changes how the page behaves on your device. It never answers quiz questions. */
(() => {
  if (window.__achLoaded) return;
  window.__achLoaded = true;

  /* ---------- settings (kept on this device) ---------- */
  const get = (k, d) => { try { const v = localStorage.getItem('ach:' + k); return v === null ? d : v === '1'; } catch (e) { return d; } };
  const set = (k, v) => { try { localStorage.setItem('ach:' + k, v ? '1' : '0'); } catch (e) {} };
  const opt = { autoPlay: get('autoPlay', true), autoQuiz: get('autoQuiz', true), autoNext: get('autoNext', true) };
  const log = [];
  const note = m => { log.push(Math.round(performance.now() / 1000) + 's ' + m); if (log.length > 40) log.shift(); };

  /* ---------- finding the lesson video (not the floating ad player) ---------- */
  const adBox = el => el && el.closest('[role="application"][aria-label="Video Player"], .pbs__player');
  const fixed = el => { for (let a = el; a && a !== document.body; a = a.parentElement) { const p = getComputedStyle(a).position; if (p === 'fixed' || p === 'sticky') return true; } return false; };
  const label = el => { const a = el.closest('[aria-label*="file-uploads"],[aria-label*=".mp4"]'); return a ? a.getAttribute('aria-label') : ''; };
  const score = v => {
    const r = v.getBoundingClientRect(); let s = 0; const src = (v.currentSrc || v.src || '') + ' ' + label(v);
    if (fixed(v)) s -= 200;
    if (/file-uploads|kajabi|\.mp4|m3u8|hls|wistia/i.test(src)) s += 300;
    if (!v.paused) s += 100; if (v.currentTime > 0) s += 50;
    return s + Math.min(r.width * r.height / 1e4, 100);
  };
  const mainVideo = () => [...document.querySelectorAll('video')]
    .filter(v => !adBox(v) && !/2mdn\.net|doubleclick|googlesyndication|ex\.co/i.test(v.currentSrc || v.src || ''))
    .sort((a, b) => score(b) - score(a))[0] || null;

  /* ---------- hide the floating player and other floating videos ---------- */
  function sweep() {
    const main = mainVideo();
    document.querySelectorAll('[role="application"][aria-label="Video Player"], .pbs__player').forEach(el => {
      if (main && el.contains(main)) return;
      let top = el; while (top.parentElement && top.parentElement !== document.body) top = top.parentElement;
      if (top.id === 'ach-bar') return;
      top.setAttribute('data-ach-hidden', 'player');
    });
    document.querySelectorAll('video, iframe').forEach(el => {
      if (main && (el === main || el.contains(main))) return;
      if (!fixed(el) || /autismpartnershipfoundation|kajabi/i.test(el.src || '')) return;
      let top = el; while (top.parentElement && top.parentElement !== document.body && getComputedStyle(top.parentElement).position !== 'static') top = top.parentElement;
      if (main && top.contains(main)) return;
      top.setAttribute('data-ach-hidden', 'floating');
    });
  }
  let sweepT = 0;
  new MutationObserver(() => { clearTimeout(sweepT); sweepT = setTimeout(sweep, 300); })
    .observe(document.documentElement, { childList: true, subtree: true });

  /* ---------- mute: remember the student's own choice ---------- */
  let touchAt = 0, selfAt = 0;
  ['pointerdown', 'touchstart', 'mousedown', 'keydown'].forEach(t => document.addEventListener(t, () => { touchAt = Date.now(); }, true));
  document.addEventListener('volumechange', e => {
    const v = e.target; if (!v || v.tagName !== 'VIDEO') return;
    const now = Date.now(); if (now - selfAt < 2500 || now - touchAt > 2500) return;
    set('muted', v.muted || v.volume === 0);
  }, true);
  const wantMute = () => get('muted', false);

  /* ---------- play (with a one-tap button when the browser won't start it with sound) ---------- */
  function play(v, why) {
    selfAt = Date.now(); v.muted = wantMute();
    const p = v.play();
    if (p && p.then) p.then(() => note('playing (' + why + ')')).catch(err => { note('play refused: ' + err.name); tapToPlay(v); });
  }
  function tapToPlay(v) {
    if (document.getElementById('ach-play')) return;
    const b = document.createElement('button'); b.id = 'ach-play';
    b.innerHTML = '<span>▶ Tap to play the lesson</span>';
    b.setAttribute('aria-label', 'Play the lesson');
    b.onclick = () => { b.remove(); selfAt = Date.now(); v.muted = wantMute(); v.play().catch(() => {}); note('played after tap'); };
    document.body.appendChild(b);
  }

  /* ---------- quizzes ---------- */
  const visible = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const btn = words => [...document.querySelectorAll('button, a, input[type=submit]')]
    .find(x => words.includes((x.innerText || x.value || '').trim().toLowerCase()) && visible(x) && !x.disabled);
  const pageText = () => (document.body && document.body.innerText || '').toLowerCase();
  let quizStartedPath = '';
  function startQuiz() {
    if (!opt.autoQuiz || quizStartedPath === location.pathname) return;
    const b = btn(['start now', 'start quiz', 'begin quiz', 'start assessment']);
    if (!b) return;
    const near = (b.closest('section, article, div')?.parentElement?.innerText || '').toLowerCase();
    if (!/quiz|question|assessment/.test(near)) return;
    quizStartedPath = location.pathname; note('quiz started'); b.click();
  }
  const isQuiz = () => /(^|\s)quiz(\s|$)/.test(((document.querySelector('h1') || {}).innerText || '').toLowerCase()) ||
    !!btn(['start now', 'start quiz']) || quizStartedPath === location.pathname;
  const quizFinished = () => !!btn(['retake', 'retake quiz', 'try again', 'retry']) ||
    /you scored|your score|you got \d+|\d+\s*(of|out of|\/)\s*\d+\s*(correct|questions? correct)|quiz complete|you passed|you have completed/.test(pageText());
  const nextLink = () => [...document.querySelectorAll('a[href]')].filter(x => /^next\b/i.test((x.innerText || '').trim()) && visible(x)).pop();
  const wantsVideo = () => pageText().includes('watch the video') ||
    !!document.querySelector('.wistia_embed, [class*="wistia"], [id^="wistia"], [aria-label*=".mp4"], [class*="video-player"]');

  /* ---------- lesson autopilot ---------- */
  let lessonPath = '', iv = 0;
  function lesson() {
    const path = location.pathname; if (lessonPath === path) return; lessonPath = path;
    clearInterval(iv);
    const key = 'achReload:' + path, t0 = Date.now(); let tries = +(sessionStorage.getItem(key) || 0), played = false, leaving = false;
    note('lesson ' + path.split('/').pop() + ', reloads so far ' + tries);
    iv = setInterval(() => {
      if (location.pathname !== path) { clearInterval(iv); return; }
      startQuiz();
      const v = mainVideo();
      if (v) {
        sessionStorage.removeItem(key);
        if (!played) { played = true; if (opt.autoPlay && v.paused && !v.ended) play(v, 'auto'); else if (!!v.muted !== wantMute()) { selfAt = Date.now(); v.muted = wantMute(); } }
      } else if (opt.autoPlay && !isQuiz() && wantsVideo() && Date.now() - t0 > 9000 && !leaving && tries < 3) {
        leaving = true; sessionStorage.setItem(key, tries + 1); note('no player after 9s, reloading (' + (tries + 1) + '/3)');
        clearInterval(iv); location.reload(); return;
      }
      if (opt.autoNext && isQuiz() && quizFinished() && !leaving) {
        const n = nextLink();
        if (n) { leaving = true; msg('Quiz done. Next lesson in 3 seconds…'); note('quiz finished, next'); setTimeout(() => { if (location.pathname === path) location.href = n.href; }, 3000); clearInterval(iv); }
      }
    }, 700);
  }
  // The site sometimes changes lessons without a full page load.
  let lastPath = location.pathname;
  setInterval(() => { if (location.pathname !== lastPath) { lastPath = location.pathname; document.getElementById('ach-play')?.remove(); lesson(); } }, 1000);

  /* ---------- pop-out (picture in picture) ---------- */
  async function popOut() {
    const v = mainVideo(); if (!v) { msg('No lesson video on this page yet.'); return; }
    try {
      if (document.pictureInPictureElement) { await document.exitPictureInPicture(); return; }
      if (v.requestPictureInPicture && document.pictureInPictureEnabled !== false) { await v.requestPictureInPicture(); note('pop-out (standard)'); }
      else if (v.webkitSupportsPresentationMode && v.webkitSupportsPresentationMode('picture-in-picture')) { v.webkitSetPresentationMode('picture-in-picture'); note('pop-out (Safari)'); }
      else { msg("This browser can't pop out videos. Try the player's full-screen button."); return; }
      if (v.paused) play(v, 'pop-out');
    } catch (e) { note('pop-out failed: ' + e.name); msg("Couldn't pop out: " + e.message); }
  }

  /* ---------- buttons ---------- */
  let msgT = 0;
  function msg(t) {
    let m = document.getElementById('ach-msg'); if (!m) { m = document.createElement('div'); m.id = 'ach-msg'; m.setAttribute('role', 'status'); document.body.appendChild(m); }
    m.textContent = t; m.hidden = false; clearTimeout(msgT); msgT = setTimeout(() => { m.hidden = true; }, 3500);
  }
  function report() {
    const vids = [...document.querySelectorAll('video')].map(v => ({ main: v === mainVideo(), ad: !!adBox(v), paused: v.paused, muted: v.muted, t: Math.round(v.currentTime), src: (v.currentSrc || '').slice(0, 40), label: label(v).slice(-50) }));
    const hidden = document.querySelectorAll('[data-ach-hidden]').length;
    const fl = [...document.querySelectorAll('body *')].filter(el => { const cs = getComputedStyle(el); return (cs.position === 'fixed' || cs.position === 'sticky') && cs.display !== 'none' && el.getBoundingClientRect().width * el.getBoundingClientRect().height > 4000 && !el.closest('#ach-bar'); })
      .slice(0, 15).map(el => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '') + (el.getAttribute('aria-label') ? ' "' + el.getAttribute('aria-label') + '"' : ''));
    return ['APF Course Helper 0.1.0 page check', navigator.userAgent, 'path ' + location.pathname,
      'options ' + JSON.stringify(opt) + ' savedMute=' + wantMute(), 'PiP: standard=' + !!document.pictureInPictureEnabled + ' safari=' + !!(HTMLVideoElement.prototype.webkitSupportsPresentationMode),
      'hidden by helper: ' + hidden, 'videos: ' + JSON.stringify(vids), 'floating: ' + JSON.stringify(fl), 'steps:', ...log].join('\n');
  }
  function bar() {
    if (document.getElementById('ach-bar')) return;
    const b = document.createElement('div'); b.id = 'ach-bar'; b.setAttribute('role', 'toolbar'); b.setAttribute('aria-label', 'Course helper');
    const mk = (id, text, title, fn, pressed) => { const x = document.createElement('button'); x.id = id; x.textContent = text; x.title = title; x.setAttribute('aria-label', title); if (pressed !== undefined) x.setAttribute('aria-pressed', String(pressed)); x.onclick = fn; b.appendChild(x); return x; };
    mk('ach-pip', '⧉ Pop out', 'Pop the lesson video out into a small window', popOut);
    const toggle = (k, on, off) => {
      const x = mk('ach-' + k, opt[k] ? on : off, on, () => { opt[k] = !opt[k]; set(k, opt[k]); x.textContent = opt[k] ? on : off; x.setAttribute('aria-pressed', String(opt[k])); }, opt[k]);
    };
    toggle('autoPlay', '▶ Auto-play', '▶ Auto-play off');
    toggle('autoQuiz', '📝 Quiz auto-start', '📝 Quiz: tap');
    toggle('autoNext', '⏭ Next after quiz', '⏭ Next: manual');
    mk('ach-check', '🩺', 'Copy a page check report for fixing problems', async () => {
      const r = report();
      try { await navigator.clipboard.writeText(r); msg('Page check copied. Paste it in your chat with Claude.'); }
      catch (e) { window.prompt('Copy this page check:', r); }
    });
    mk('ach-more', '–', 'Show or hide the course helper buttons', () => { b.classList.toggle('ach-small'); document.getElementById('ach-more').textContent = b.classList.contains('ach-small') ? '⧉' : '–'; });
    document.body.appendChild(b);
  }

  sweep(); bar(); lesson(); startQuiz();
})();
