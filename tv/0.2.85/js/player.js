/*
 * Crimson Stream — Proprietary & Confidential
 * Copyright (c) 2026 محمد. All rights reserved.
 * Unauthorized copying, sharing or use of this file, by any means, is strictly prohibited.
 */
/* The player: the file plays straight on the TV (Dolby Vision and Atmos kept), subtitles from subs.js, the remote,
   continue-watching saves, and the next episode readied before the end. */
(function () {
  var v, box, osd, P = null; /* P = what is playing now */
  var hideTimer = 0, saveTick = 0, lastPos = 0, seekAcc = 0, seekTimer = 0, seekTarget = null;
  var heldMuted = false, sayOn = false; /* «مشاهدة مع صديق»: silent while it waits for the others; a line of theirs on the spinner */

  function el(id) { return CS.$(id); }

  function showOsd(ms) {
    if (!el('osd-buttons').children.length) buttons();
    updateBar();
    osd.classList.add('on');
    el('player').classList.add('osd-on');
    clearTimeout(hideTimer);
    if (ms !== 0) hideTimer = setTimeout(function () { if (!v.paused && !panelOpen()) hideOsd(); }, ms || 4500);
  }
  function hideOsd() { osd.classList.remove('on'); el('player').classList.remove('osd-on'); clearTimeout(hideTimer); }
  function panelOpen() { return !el('panel').classList.contains('hidden'); }

  function spin(on, text) {
    el('player-spin').classList.toggle('on', !!on);
    el('player-spin-text').textContent = text || '';
  }
  function spinning() { return el('player-spin').classList.contains('on'); }
  /* the title's logo in the loading mark (its own, or Cinemeta's picture site by the IMDb id); the eye stays when there is none */
  function setLogo(meta) {
    var img = el('player-logo'), box = el('player-spin');
    var src = CS.logoOf ? CS.logoOf(meta) : '';
    box.classList.remove('has-logo');
    img.onload = function () { if (img.getAttribute('src') === src) box.classList.add('has-logo'); };
    img.onerror = function () { box.classList.remove('has-logo'); };
    if (src) img.setAttribute('src', src); else img.removeAttribute('src');
  }
  /* while it waits: how much of the next few seconds is already here (6 s ahead = ready to go on) */
  function loadingText() {
    var ahead = 0;
    try {
      var b = v.buffered;
      for (var i = 0; i < b.length; i++) if (b.start(i) <= v.currentTime + .5 && b.end(i) > v.currentTime) ahead = b.end(i) - v.currentTime;
    } catch (e) { /* nothing yet */ }
    return 'يحمّل… ' + Math.min(99, Math.round(ahead / 6 * 100)) + '٪';
  }

  function updateBar() {
    if (!P) return;
    var d = v.duration || P.duration || 0, c = seekTarget != null ? seekTarget : v.currentTime;
    var onAir = d === Infinity; /* a live stream has no end: «مباشر» and a full bar, no time left */
    el('osd-bar').parentNode.classList.toggle('on-air', onAir);
    el('osd-cur').textContent = onAir ? '' : CS.fmtTime(c);
    el('osd-dur').textContent = onAir ? 'مباشر' : d ? '-' + CS.fmtTime(d - c) : '';
    osd.classList.toggle('with-side', !!P.skipShown || !el('next-card').classList.contains('hidden')); /* the title ends before them */
    var pc = onAir ? 100 : d ? Math.min(100, c / d * 100) : 0;
    el('osd-fill').style.width = pc + '%';
    el('osd-knob').style.left = pc + '%';
    var tip = el('osd-tip');
    if (seekTarget != null) { tip.textContent = CS.fmtTime(seekTarget); tip.style.left = pc + '%'; tip.classList.add('on'); }
    else tip.classList.remove('on');
    try {
      var b = v.buffered, end = 0;
      for (var i = 0; i < b.length; i++) if (b.start(i) <= v.currentTime + 1 && b.end(i) > end) end = b.end(i);
      el('osd-buf').style.width = (d ? Math.min(100, end / d * 100) : 0) + '%';
    } catch (e) { /* nothing buffered yet */ }
  }

  /* the bar comes up with the focus on the time line: right and left seek there, down goes to the buttons */
  function openOsd(ms) {
    showOsd(ms);
    var bar = el('osd-bar');
    if (CS.nav.current() !== bar) CS.nav.focus(bar, 'no-scroll');
  }
  function onBar() { return CS.nav.current() === el('osd-bar'); }

  /* ---------- seeking with the arrows: each press adds a step, the jump happens when you stop pressing ---------- */
  function seekBy(sec) {
    if (!P || !v.duration || v.duration === Infinity || locked()) return; /* live: no end to seek within */
    if (seekTarget == null) { seekTarget = v.currentTime; seekAcc = 0; }
    seekAcc++;
    var base = Math.abs(sec) * (CS.settings.seekStep || 10) / 10; /* sec is in the default 10 s step: 10 = one step, 30 = three */
    var step = !CS.settings.seekSpeedup ? base : seekAcc > 12 ? base * 6 : seekAcc > 5 ? base * 3 : base;
    seekTarget = Math.max(0, Math.min(v.duration - 2, seekTarget + (sec > 0 ? step : -step)));
    /* «مشاهدة مع صديق»: where the jump is heading, while the presses go on, so a friend's player starts loading it now */
    if (CS.together) CS.together.userAct('aim', seekTarget);
    openOsd();
    updateBar();
    clearTimeout(seekTimer);
    seekTimer = setTimeout(function () {
      var t = seekTarget;
      seekTarget = null;
      seekAcc = 0;
      if (t != null) { v.currentTime = t; CS.log('seek to', Math.round(t)); if (CS.together) CS.together.userAct('seek'); }
      updateBar();
    }, 650);
  }

  function seekToPointer(e, jump) {
    if (!P || !v.duration || v.duration === Infinity) return;
    var r = el('osd-bar').getBoundingClientRect();
    var f = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    var t = f * v.duration;
    var tip = el('osd-tip');
    tip.textContent = CS.fmtTime(t);
    tip.style.left = f * 100 + '%';
    tip.classList.add('on');
    if (!jump || locked()) return;
    clearTimeout(seekTimer);
    seekTarget = null;
    seekAcc = 0;
    v.currentTime = Math.min(t, v.duration - 2);
    CS.log('seek by pointer to', Math.round(t));
    if (CS.together) CS.together.userAct('seek');
    updateBar();
  }

  /* ---------- buttons on the bar ---------- */
  var CLOCK = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.500V12l3 2"/></svg>';
  function buttons() {
    var b = el('osd-buttons');
    b.innerHTML = '';
    var list = [
      { id: 'play', label: CS.iconKids(v.paused ? 'play' : 'pause', v.paused ? 'تشغيل' : 'إيقاف'), act: togglePlay },
      { id: 'subs', label: CS.iconKids('sub', 'الترجمة'), act: subsPanel },
      { id: 'delay', label: [CS.h('span.ico-wrap', { html: CLOCK }), CS.h('span', { text: 'توقيت الترجمة' })], act: delayPanel },
      { id: 'audio', label: CS.iconKids('sound', 'الصوت'), act: audioPanel },
      { id: 'source', label: CS.iconKids('list', 'المصادر'), act: function () { var me = P; leave(false).then(function () { CS.player.close(); CS.views.streams(me.meta, me.video, { current: me.stream }); }); } }
    ];
    /* a series (episodes.js): all its episodes, and the season's story so far */
    if (P && CS.episodes && CS.episodes.has(P.meta)) {
      list.push({ id: 'episodes', label: CS.iconKids('tv', 'الحلقات'), act: function () { hideOsd(); CS.episodes.open('list'); } });
      list.push({ id: 'recap', label: CS.iconKids('book', 'ملخص الموسم'), act: function () { hideOsd(); CS.episodes.open('recap'); } });
    }
    /* beside play (the owner, 2026-12-12: «يكون بين زر التشغيل وزر الترجمة»; it was the last one) */
    if (P && P.next) list.splice(1, 0, { id: 'next', label: CS.iconKids('next', 'الحلقة التالية'), act: function () { playNext(); } });
    /* a live match the match player knows (matchplay.js): its centre */
    if (CS.matchplay && CS.matchplay.active()) list.splice(1, 0, { id: 'match', label: CS.iconKids('ball', 'المباراة'), act: function () { hideOsd(); CS.matchplay.open(); } });
    list.forEach(function (x) {
      var btn = CS.h('button.osd-btn.f', { 'data-id': x.id, onclick: function () { x.act(); } }, x.label);
      b.appendChild(btn);
    });
    return b;
  }

  /* «مشاهدة مع صديق» (together.js): a friend's keys for play, pause and jumps do nothing, the leader's go to the others */
  function locked() {
    if (!(CS.together && CS.together.locked())) return false;
    CS.toast('صاحب الغرفة هو اللي يتحكم بالتشغيل', 2500);
    return true;
  }
  function togglePlay() {
    if (!P || locked()) return;
    if (v.paused) { if (!(CS.together && CS.together.userAct('play'))) CS.player.sync.play(); }
    else { v.pause(); CS.lib.flush(); if (CS.together) CS.together.userAct('pause'); }
    showOsd(v.paused ? 0 : 3000);
    var pb = el('osd-buttons').querySelector('[data-id=play]');
    if (pb) CS.setIcon(pb, v.paused ? 'play' : 'pause', v.paused ? 'تشغيل' : 'إيقاف');
  }

  /* ---------- side panels (subtitles, timing, audio) ---------- */
  /* one row's look and action (also used to bring an open list up to date in place) */
  function fillRow(b, r) {
    b.classList.toggle('on', !!r.on);
    b.classList.toggle('dim', !!r.dim);
    b.classList.toggle('two', !!r.from);
    b.onclick = function () { r.act(); };
    b.innerHTML = '';
    var main = CS.h('span.panel-main', null, r.on ? CS.iconKids('check', r.label) : r.label);
    b.appendChild(r.from ? CS.h('span.panel-two', null, [main, CS.h('span.panel-from', { text: r.from, dir: 'ltr' })]) : main); /* a subtitle's release, under its name */
    if (r.note) b.appendChild(CS.h('span.panel-note', { text: r.note }));
  }
  function openPanel(title, rows, focusIdx) {
    var p = el('panel');
    p.innerHTML = '';
    p._kind = '';
    p.appendChild(CS.h('h3', { text: title }));
    var list = CS.h('div.panel-list.vscroll', null, CS.h('div.vtrack'));
    rows.forEach(function (r) {
      var b = CS.h('button.panel-row.f');
      fillRow(b, r);
      list.firstChild.appendChild(b);
    });
    p.appendChild(list);
    p.style.height = Math.min(734, 124 + rows.length * 78) + 'px'; /* as tall as its rows, up to the top of the screen */
    p.classList.remove('hidden');
    el('player').classList.add('list-open'); /* the subtitle stands beside the list, in sight */
    showOsd(0);
    var scr = {
      name: 'panel', modal: true, el: p, keep: true,
      focusRoot: function () { return p; },
      defaultFocus: function () { var all = p.querySelectorAll('.f'); return all[focusIdx || 0] || all[0]; },
      destroy: function () { p.classList.add('hidden'); el('player').classList.remove('list-open'); showOsd(); }
    };
    CS.nav.push(scr);
  }
  function closePanel() { if (CS.nav.top() && CS.nav.top().name === 'panel') CS.nav.pop(); }

  function subLabel(s, i) { return CS.session.subLabel(s, i); }
  /* its name with its place in its own list, the file's own row not counted */
  function labelOf(s) {
    var list = (CS.subs.isEnglish(s) ? P.subEnglish || [] : P.subList).filter(function (x) { return !x.own; });
    return subLabel(s, list.indexOf(s)).label;
  }
  function ownNote(s) { var o = P.own && P.own[s.own]; return o && !o.cues && o.run ? 'نقراها من الملف…' : ''; }

  /* The subtitle list stays up to date while it is open: the shares come in one by one, «نحسب التطابق…» ends, a subtitle fails.
     It used to be drawn once, so the viewer closed and opened it again to see them. Rows are brought up to date in place, the
     focus where it was; a change in their number draws the list again on the same row */
  var subsWatch = 0;
  function subsPanel() {
    if (!P) return;
    var b = subRows();
    openPanel(b.title, b.rows, b.focus);
    el('panel')._kind = 'subs';
    /* once a video: whoever opens the list wants to know whose they are; the open list is brought up to date by itself */
    if (!P.makersAsked && P.subList.length) { P.makersAsked = true; CS.makers.fill(P.subList, (function (me) { return function () { return P === me; }; })(P), function () { /* drawn below */ }); }
    var me = P, look = function (x) { return x.title + '|' + x.rows.map(function (r) { return r.label + '~' + (r.note || '') + '~' + (r.from || '') + '~' + !!r.on + '~' + !!r.dim; }).join('|'); };
    var sig = look(b);
    clearInterval(subsWatch);
    subsWatch = setInterval(function () {
      var p = el('panel'), top = CS.nav.top();
      if (P !== me || !top || top.name !== 'panel' || p._kind !== 'subs') { clearInterval(subsWatch); return; }
      var now = subRows(), s = look(now);
      if (s === sig) return;
      sig = s;
      var btns = p.querySelectorAll('.panel-row');
      if (btns.length !== now.rows.length) {
        var at = Array.prototype.indexOf.call(p.querySelectorAll('.f'), CS.nav.current());
        CS.nav.pop();
        openPanel(now.title, now.rows, Math.max(0, at));
        el('panel')._kind = 'subs';
        return;
      }
      p.querySelector('h3').textContent = now.title;
      now.rows.forEach(function (r, i) { fillRow(btns[i], r); });
    }, 1000);
  }

  /* «لغة الترجمة»: the last language the viewer chose a subtitle in, kept for the next videos */
  function subLang(l) {
    if (CS.settings.subLang === l) return;
    CS.settings.subLang = l;
    CS.saveSettings();
    CS.log('subtitle language', l);
  }
  /* the English ones (the owner, 2026-11-27: «خويي يبي يتابع بترجمة انجليزية»): one chosen keeps English for the next videos; the
     Arabic list is one row away */
  function englishPanel() {
    if (!P) return;
    var en = P.subEnglish || [], focus = 0;
    var rows = [{ label: 'الترجمة العربية', note: 'رجوع لقائمة العربي', act: function () { closePanel(); subsPanel(); } }];
    var n = 0;
    en.forEach(function (s) {
      var l = subLabel(s, s.own ? 0 : n++);
      if (P.sub === s) focus = rows.length;
      rows.push({ label: l.label, note: [l.note, s.own ? ownNote(s) : '', P.subFailed[s.url] ? 'ما اشتغلت' : ''].filter(Boolean).join(' · '), from: l.from, on: P.sub === s, dim: !!P.subFailed[s.url],
        act: function () { chooseSub(s, true); subLang('en'); closePanel(); } });
    });
    if (!en.length) rows.push({ label: P.subsLoading ? 'ندوّر على ترجمات…' : 'ما فيه ترجمة إنجليزية لهالحلقة', act: closePanel });
    closePanel();
    openPanel('الترجمة الإنجليزية', rows, focus || (en.length ? 1 : 0));
  }

  function subRows() {
    var en = P.subEnglish || [], enOn = !!(P.sub && CS.subs.isEnglish(P.sub));
    var rows = [
      /* at the top: the English ones, a list of their own */
      { label: 'ترجمة إنجليزية', note: en.length ? (enOn ? 'شغّالة · ' : '') + en.length + ' ترجمة' : P.subsLoading ? 'ندوّر…' : 'ما لقينا لهالحلقة', on: enOn, dim: !en.length && !P.subsLoading, act: englishPanel },
      { label: 'بدون ترجمة', on: !P.sub, act: function () { chooseSub(null, true); closePanel(); } }
    ];
    /* the way back when the fitting went wrong: every subtitle as it was downloaded, none moved by the PC (the list is brought up
       to date by itself, so it stays open) */
    rows.push({ label: 'الترجمات بدون ضبط', note: P.rawSubs ? 'شغّال: كل ترجمة مثل ما نزلت' : 'لو الضبط خرّبها', on: !!P.rawSubs, act: function () { rawSubs(!P.rawSubs); } });
    var focus = 0;
    var shares = P.match || {}, part = P.part || {}, top = 0; /* part: half a film, or its signs only */
    Object.keys(shares).forEach(function (u) { if (shares[u] > top && !part[u]) top = shares[u]; });
    /* how well each one fits this file; for a file with nothing to compare with, the panel's title says so */
    var matchNote = function (s) {
      var v = shares[s.url];
      if (s.own && ownNote(s)) return ownNote(s);
      if (P.foreign && P.foreign[s.url]) return 'مو عربية'; /* the site calls it Arabic, and it is French inside */
      if (v == null) return P.matchFor && P.matchFor[s.url] && P.matchBusy || '';
      if (!v) return 'ما تطابقت مع ملفك';
      return CS.subs.matchText(v, part[s.url]) + (v === top && !part[s.url] ? ' · الأفضل' : '');
    };
    var place = 0;
    P.subList.forEach(function (s, i) {
      if (P.fitGone && CS.subs.isFitted(s)) return; /* the PC cannot be reached from here: these would not play */
      var l = subLabel(s, s.own ? 0 : place++);
      if (P.sub === s) focus = rows.length;
      var match = matchNote(s);
      /* our own add-on's name on every row says nothing */
      var ours = s._addon && s._addon.manifest.id === CS.addons.SUBS_ID && !CS.subs.isFitted(s);
      var note = [match, match || ours ? '' : l.note, P.subFailed[s.url] ? 'ما اشتغلت' : ''].filter(Boolean).join(' · ');
      rows.push({ label: l.label, note: note, from: l.from, on: P.sub === s, dim: !!P.subFailed[s.url], act: function () { chooseSub(s, true); subLang('ar'); closePanel(); } });
    });
    if (!P.subList.length) rows.push({ label: P.subsLoading ? 'ندوّر على ترجمات…' : 'ما فيه ترجمة عربية لهالحلقة', act: function () { closePanel(); } });
    return { title: 'الترجمة' + (P.matchNone && !top ? ' — ما نقدر نحسب التطابق لهالملف' : ''), rows: rows, focus: focus };
  }

  function delayText(ms) {
    if (!ms) return 'في وقتها';
    return (ms < 0 ? 'أبكر ' : 'أبطأ ') + (Math.abs(ms) / 1000).toFixed(1) + ' ث';
  }
  function nudgeDelay(ms) {
    if (!P) return;
    P.renderer.delay = Math.round((P.renderer.delay + ms) / 100) * 100;
    CS.settings.subOffsets[P.meta.id] = P.renderer.delay;
    CS.saveSettings();
    var n = el('sub-nudge');
    n.textContent = 'الترجمة: ' + delayText(P.renderer.delay);
    n.classList.remove('hidden');
    clearTimeout(n._t);
    n._t = setTimeout(function () { n.classList.add('hidden'); }, 1800);
    P.renderer.shown = null;
  }
  function delayPanel() {
    if (!P) return;
    var rows = [
      { label: 'أبكر 0.1 ثانية', note: 'CH+', act: function () { nudgeDelay(-100); delayPanel(); } },
      { label: 'أبطأ 0.1 ثانية', note: 'CH−', act: function () { nudgeDelay(100); delayPanel(); } },
      { label: 'أبكر 0.5 ثانية', act: function () { nudgeDelay(-500); delayPanel(); } },
      { label: 'أبطأ 0.5 ثانية', act: function () { nudgeDelay(500); delayPanel(); } },
      { label: 'رجّعها لوقتها', note: delayText(P.renderer.delay), act: function () { nudgeDelay(-P.renderer.delay); delayPanel(); } }
    ];
    var keep = CS.nav.top() && CS.nav.top().name === 'panel' ? CS.nav.current() : null;
    var idx = keep ? Array.prototype.indexOf.call(el('panel').querySelectorAll('.f'), keep) : 0;
    closePanel();
    openPanel('توقيت الترجمة — ' + delayText(P.renderer.delay) + ' (ينحفظ لهالعنوان)', rows, Math.max(0, idx));
  }

  function audioTracks() {
    var t = v.audioTracks, out = [];
    if (!t) return out;
    for (var i = 0; i < t.length; i++) out.push(t[i]);
    return out;
  }
  function audioPanel() {
    var tracks = audioTracks();
    var rows = tracks.map(function (t, i) {
      var lang = (t.language || '').toLowerCase();
      var name = [CS.session.langName(lang) || (lang && lang !== 'und' ? lang : ''), t.label].filter(Boolean).join(' · ') || 'مسار ' + (i + 1);
      return { label: name, on: t.enabled, act: function () { tracks.forEach(function (x, j) { x.enabled = j === i; }); CS.log('audio track', i, name); if (P) CS.session.audioChosen(P.meta, t.language || t.label); closePanel(); } };
    });
    if (!rows.length) rows.push({ label: 'مسار صوت واحد', on: true, act: closePanel });
    openPanel('الصوت', rows, Math.max(0, tracks.findIndex(function (t) { return t.enabled; })));
  }
  /* The audio track in a language wanted for this title (session.js, audioWanted: its original, or the viewer's own choice) goes
     on when the file starts on another: a file from a Russian pack starts on its dubs, the original after them. And a file with
     none of them, though each track names its language, gives way to the next source the automatic choice left waiting. Run when
     the file is open and when the wanted languages are known, whichever comes last; once for a file */
  function chooseAudio(me) {
    if (P !== me || me.audioDone || !me.wantAudio || !me.opened) return;
    me.audioDone = true;
    var tracks = audioTracks();
    if (!tracks.length) return;
    var langs = tracks.map(function (t) { return t.language || t.label || ''; });
    var k = CS.session.audioPick(me.wantAudio, langs, tracks.findIndex(function (t) { return t.enabled; }));
    if (k >= 0) {
      tracks.forEach(function (x, j) { x.enabled = j === k; });
      var c = CS.streams.langCode(langs[k]);
      CS.log('audio track', k, langs[k], 'wanted', me.wantAudio.list.join('/'));
      CS.toast('الصوت: ' + CS.streams.langName(c) + (c === me.wantAudio.orig ? ' (لغة العمل الأصلية)' : ''), 3500);
    }
    if (CS.session.wrongAudio(me, langs)) {
      CS.toast('هالمصدر ما فيه صوت ' + CS.streams.langName(me.wantAudio.list[0]) + ' — نجرّب اللي بعده', 4500);
      CS.player.play(me.meta, me.video, me.alternates[0], { resume: me.resume, alternates: me.alternates.slice(1), hopped: true });
    }
  }

  /* ---------- subtitles for this video ---------- */
  /* «الترجمات بدون ضبط»: on, the subtitle on now goes back to how it was downloaded (a fitted row: the one it was made from),
     and fitted lines arriving later are kept for the list's shares only. Off: the fitted lines again */
  function rawSubs(on) {
    if (!P) return;
    P.rawSubs = on;
    P.subPicked = true;
    var s = P.sub;
    if (on && s && CS.subs.isFitted(s)) {
      var u = CS.subs.sourceOf(s.url);
      s = P.subList.filter(function (x) { return x.url === u; })[0] || P.subList.filter(function (x) { return !CS.subs.isFitted(x); })[0] || null;
    }
    CS.toast(on ? 'الترجمة مثل ما نزلت، بدون ضبط' : 'رجعنا الترجمة المضبوطة');
    if (s) chooseSub(s, false);
  }

  function chooseSub(s, byUser) {
    if (!P) return;
    var me = P;
    if (byUser) P.subPicked = true;
    if (byUser && s && CS.subs.isFitted(s)) P.rawSubs = false; /* a «مضبوطة على ملفك» row chosen: the fitting is wanted again */
    /* picked while the fitted one was still on its way: that wait stops here, so the shares are worked out now */
    if (byUser) measure(me, P.subGroups);
    P.sub = s;
    if (!s) { P.renderer.set([]); return; }
    if (s.own) { putOwn(me, me.own[s.own], byUser); return; }
    if (P.fittedCues && P.fittedCues[s.url] && !P.rawSubs) { /* already fitted to this file line by line */
      P.renderer.set(P.fittedCues[s.url]);
      if (byUser) CS.toast('الترجمة: ' + labelOf(s));
      return;
    }
    var t0 = Date.now();
    if (byUser && CS.subs.isFitted(s)) CS.toast('كمبيوترك يضبط الترجمة على ملف الحلقة… يمكن ياخذ دقيقة');
    CS.subs.load(s.url).then(function (cues) {
      if (P !== me || P.sub !== s) return;
      if (!cues.length) throw new Error('empty');
      if (!byUser && CS.subs.poor(cues, s)) {
        (me.poor = me.poor || {})[s.url] = 1;
        var fuller = CS.subs.isEnglish(s) ? null : P.subList.filter(function (x) { return !x.own && !x.costly && !P.subFailed[x.url] && !me.poor[x.url] && !CS.subs.isFitted(x); })[0];
        if (fuller) { CS.log('only signs in it, or not Arabic: the next one', cues.length + ' lines'); chooseSub(fuller, false); return; }
      }
      P.renderer.set(cues);
      P.onCues = { s: s, cues: cues };
      CS.log('subtitle on', String(s.id).slice(0, 40), cues.length + ' lines', (Date.now() - t0) + 'ms');
      if (byUser) CS.toast('الترجمة: ' + labelOf(s));
      fitPicked(me);
    }).catch(function (e) {
      if (P !== me) return;
      P.subFailed[s.url] = 1;
      CS.log('subtitle failed', String(s.id).slice(0, 40), e.message || e.name);
      if (P.sub !== s) return;
      /* try the next one by itself */
      var next = P.subList.filter(function (x) { return !x.own && !P.subFailed[x.url] && !CS.subs.isFitted(x); })[0];
      if (next && !byUser) chooseSub(next, false);
      else if (byUser) CS.toast('هالترجمة ما اشتغلت، جرّب غيرها');
    });
  }

  /* ---------- «من داخل الملف»: the file's own translation ---------- */
  /* The played file's index (fileindex.js), read once in a few small reads; already there when the automatic choice looked into this copy
     (views.js maybeAuto). It gives the time of every subtitle line, and where the lines of its Arabic and English tracks are */
  function indexOf(me) {
    var FI = CS.fileIndex, url = CS.streams.playUrl(me.stream);
    if (!me.indexP) {
      me.indexP = !FI || !CS.linefit || !url ? Promise.resolve(null)
        : (me.stream._index ? Promise.resolve(me.stream._index) : FI.readIndex(FI.linkReader(url), function () { return P === me; }));
      me.indexP.then(function (index) { if (index) findOwn(me, index); }, function () { /* told by fitByIndex */ });
    }
    return me.indexP;
  }
  /* Files often hold a whole Arabic translation of their own (Crunchyroll's, Netflix's, iTunes'), made for this very copy. The app never
     showed it, so an anime of the season had only the two or three the subtitle sites had (the owner, 2026-12-27). It is now the first
     row of the list, and goes on by itself */
  function findOwn(me, index) {
    if (P !== me || me.own) return;
    me.own = {};
    ['ar', 'en'].forEach(function (l) {
      var t = CS.fileIndex.ownTrack(index, l);
      if (t) { me.own[l] = { s: CS.subs.ownRow(l), track: t, index: index }; CS.log('own subtitle in the file', l, t.codec, t.cues.length + ' lines', t.name || ''); }
    });
    listOwn(me);
    var o = ownWanted(me);
    if (o) openOwn(me, o);
  }
  /* its rows, at the top of their lists (the lists come from the sites when they come) */
  function listOwn(me) {
    if (!me.own) return;
    var top = function (list, o) { return o && list.indexOf(o.s) < 0 ? [o.s].concat(list) : list; };
    me.subList = top(me.subList || [], me.own.ar);
    me.subEnglish = top(me.subEnglish || [], me.own.en);
    me.match = me.match || {};
    ['ar', 'en'].forEach(function (l) { var o = me.own[l]; if (o && !o.failed) me.match[o.s.url] = 1; });
  }
  /* the one to put on by itself: the automatic choice is on and the viewer chose none; English when that is their language */
  function ownWanted(me) {
    if (!me.own || !CS.settings.subAuto || me.subPicked) return null;
    var o = CS.settings.subLang === 'en' && (me.own.en || (me.subEnglish || []).length) ? me.own.en : me.own.ar;
    return o && !o.failed ? o : null;
  }
  /* its lines, read from the file a small piece at a time, from the viewer's place on */
  function openOwn(me, o) {
    if (o.run) return;
    var alive = function () { return P === me; }, t0 = Date.now();
    o.run = CS.subs.readOwn(o.index, o.track, {
      read: CS.fileIndex.linkReader(CS.streams.playUrl(me.stream)), alive: alive, every: 2000,
      hold: function () { return me.sub !== o.s && ownWanted(me) !== o; }, /* another one is on, or none */
      from: function () { return me.opened && v.currentTime > 0 ? v.currentTime : me.resume || 0; },
      got: function (cues, ahead, raw) {
        if (!alive()) return;
        o.cues = cues;
        o.raw = raw;
        var lines = me.rawSubs && raw ? raw : cues;
        if (me.sub === o.s) { me.renderer.more(lines); return; }
        /* on by itself once the next twenty seconds are in hand */
        if (ahead < 20 || ownWanted(me) !== o) return;
        me.sub = o.s;
        me.renderer.set(lines);
        CS.log('own subtitle on', cues.length + ' lines', (Date.now() - t0) + 'ms');
        CS.toast('الترجمة من داخل الملف نفسه');
      }
    });
    o.run.done.then(function (whole) {
      if (!alive()) return;
      CS.log('own subtitle', whole ? 'read whole' : 'not read whole', (o.cues || []).length + ' of ' + o.track.cues.length + ' lines', Math.round((Date.now() - t0) / 1000) + 's');
      if (whole) return;
      /* the file server refused for some minutes, or its lines are not where the index says: another takes its place meanwhile. After a
         refusal the reading goes on from where it stopped, and it comes back; choosing it tries at once */
      o.failed = true;
      o.run = null;
      delete me.match[o.s.url];
      var shut = CS.fileIndex.shutFor();
      if (shut && (o.tries = (o.tries || 0) + 1) <= 3) setTimeout(function () { if (alive() && o.failed) { retryOwn(me, o); openOwn(me, o); } }, shut + 5000);
      if (me.sub === o.s && me.subPicked) { CS.toast('ما قدرنا نقرا كل الترجمة من الملف، جرّب غيرها'); return; }
      if (me.sub !== o.s) return;
      me.sub = null;
      takeBest(me);
      if (!me.sub) { var next = me.subList.filter(function (x) { return !x.own && !me.subFailed[x.url]; })[0]; if (next) chooseSub(next, false); }
    });
  }
  function retryOwn(me, o) { o.failed = false; me.match[o.s.url] = 1; }
  function putOwn(me, o, byUser) {
    if (!o) return;
    if (o.failed && byUser) retryOwn(me, o);
    me.renderer.set((me.rawSubs && o.raw ? o.raw : o.cues) || []);
    openOwn(me, o);
    if (byUser) CS.toast(o.cues ? 'الترجمة: ' + labelOf(o.s) : 'نقرا الترجمة من الملف…');
  }
  /* a downloaded copy of that same translation saves the reading */
  function offerTwin(me, cues) { var o = me.own && me.own.ar; if (o && o.run) o.run.twin(cues); }

  /* the subtitle on now, when it is not among those fitted by themselves (chosen far down the list, or an English one): fitted as it is
     chosen, or as soon as the file's times are known */
  function fitPicked(me) {
    var on = me.onCues, r = me.fileRef;
    if (!on || !r || me.rawSubs || on.done || me.sub !== on.s || (me.fittedCues && me.fittedCues[on.s.url])) return;
    on.done = true;
    setTimeout(function () {
      if (P !== me) return;
      try {
        var t1 = Date.now(), f = CS.subs.fitOne(on.cues, r);
        CS.log('index fit, chosen', String(on.s.id).slice(0, 24), Math.round(f.before * 100) + '% -> ' + Math.round(f.after * 100) + '%', f.moved ? '' : '(as it came)', (Date.now() - t1) + 'ms');
        me.match = me.match || {};
        me.match[on.s.url] = f.share;
        if (f.part) (me.part = me.part || {})[on.s.url] = 1;
        if (!f.moved) return;
        me.fittedCues = me.fittedCues || {};
        me.fittedCues[on.s.url] = f.cues;
        if (me.sub === on.s && !me.rawSubs) me.renderer.more(f.cues);
      } catch (e) { CS.log('index fit failed', e.message || e.name); }
    }, 60);
  }

  /* no fitted subtitle from a PC: the file's own subtitle track is read through its index (mkvindex.js), slowly, while the video plays.
     Then each Arabic subtitle is fitted to it and the best one takes over, without a stop. A file with no such index stays as it is. */
  function fitFromFile(me, list) {
    var M = CS.mkvIndex;
    if (!M || !CS.linefit || !window.AbortController || !window.TextDecoder || me.fitStarted || !list.length) return;
    me.fitStarted = true;
    me.match = me.match || {};
    me.matchFor = me.matchFor || {};
    list.forEach(function (s) { me.matchFor[s.url] = 1; });
    me.matchBusy = 'نحسب التطابق، ياخذ كم دقيقة'; /* the file's track is read slowly, to stay within the file server's limits */
    var alive = function () { return P === me; }, t0 = Date.now();
    /* the video opens first, and a source left at once costs no reads */
    setTimeout(function () {
      if (!alive()) return;
      M.read(M.pageRead(me.stream.url), alive, function (t) { CS.streams.remember(me.stream, t); }).then(function (out) {
        if (!alive()) return;
        CS.log('file track read', out ? out.lines.length + ' lines, ' + out.requests + ' reads, ' + Math.round((Date.now() - t0) / 1000) + 's' : 'not possible for this file');
        if (!out) { me.matchBusy = ''; me.matchNone = true; return; }
        var best = null, k = 0;
        me.fittedCues = me.fittedCues || {};
        var next = function () {
          if (!alive()) return;
          if (k >= list.length) {
            me.matchBusy = '';
            if (best && !me.subPicked && CS.settings.subAuto) {
              me.sub = best.s;
              me.renderer.set(best.cues);
              CS.toast('ضبطنا الترجمة على ملف الحلقة');
            }
            return;
          }
          var s = list[k++], t1 = Date.now();
          CS.subs.load(s.url).then(function (cues) {
            if (!alive()) return;
            var f = M.fitCues(cues, out.lines);
            CS.log('line fit', String(s.id).slice(0, 30), f ? Math.round(f.paired * 100) + '% paired' : 'not fitted', (Date.now() - t1) + 'ms');
            me.match[s.url] = f ? f.share : 0;
            if (!f) return;
            me.fittedCues[s.url] = f.cues;
            if (me.subPicked && me.sub === s && !me.rawSubs) me.renderer.set(f.cues); /* the viewer's own choice gets its fitted lines too */
            if (!best || f.share > best.share) best = { s: s, cues: f.cues, share: f.share };
          }).catch(function (e) { CS.log('line fit failed', e.message || e.name); }).then(function () { setTimeout(next, 200); });
        };
        next();
      }).catch(function (e) {
        if (!alive()) return;
        me.matchBusy = '';
        me.matchNone = true;
        CS.log('file track not read', e.message || e.name);
      });
    }, 20000);
  }

  /* a speeder on this TV's own home network (Settings, «عنوان كمبيوترك»): a friend with the fitter on their own PC. Our Arabic
     add-on gives fitted rows only for the owner's PC, so here the links are made by the app. done(true): it fitted at least one */
  function fitNearby(me, all, done) {
    var base = CS.pcUrl(CS.config.ports.speeder);
    var list = all.filter(function (s) { return !CS.subs.isFitted(s); }).slice(0, 16);
    if (!base || !me.stream.file || !list.length) { done(false); return; }
    var alive = function () { return P === me; };
    CS.fetchJson(base + '/manifest.json', { timeout: 2500, cache: 'no-store' }).then(function (m) {
      if (!alive()) return;
      if (!m || m.id !== CS.config.speederId) { done(false); return; }
      var fit = { url: CS.subs.jobLink(base, { t: me.meta.type, id: me.video.id, f: me.stream.file, u: list[0].url, s: CS.subs.leadMs, own: true, p: CS.streams.playUrl(me.stream) || undefined }) };
      var best = null, got = 0;
      me.match = me.match || {};
      me.fittedCues = me.fittedCues || {};
      me.matchFor = {};
      list.forEach(function (s) { me.matchFor[s.url] = 1; });
      me.matchBusy = 'نحسب التطابق…';
      CS.log('fitting on this home network\'s PC', list.length + ' subtitles');
      CS.subs.fitAll(fit, list, alive, function (s, r) {
        me.match[s.url] = r.share;
        if (!r.cues.length) return;
        got++;
        me.fittedCues[s.url] = r.cues;
        if (me.subPicked && me.sub === s && !me.rawSubs) me.renderer.set(r.cues); /* the viewer's own choice gets its fitted lines too */
        if (r.share != null && (!best || r.share > best.share)) best = { s: s, cues: r.cues, share: r.share };
      }).then(function () {
        if (!alive()) return;
        me.matchBusy = '';
        if (best && !me.subPicked && CS.settings.subAuto) {
          me.sub = best.s;
          me.renderer.set(best.cues);
          CS.toast('ضبطنا الترجمة على ملف الحلقة');
        }
        done(got > 0);
      });
    }, function () { if (alive()) done(false); });
  }

  /* No PC fitting here: the file's own index gives the time of every subtitle line in a handful of small reads (fileindex.js), an
     English subtitle that stands on those times lends its words, and each Arabic subtitle is fitted to that on the TV itself, one at
     a time with the page free between them. A subtitle the fitting does not bring closer stays as it came. done(true): the file
     had a reference, whatever came of each subtitle */
  function fitByIndex(me, all, done) {
    var list = all.filter(function (s) { return !s.own && !CS.subs.isFitted(s); }).slice(0, 12);
    if (!CS.fileIndex || !CS.linefit || !CS.linefit.align || !CS.streams.playUrl(me.stream)) { done(false); return; }
    var alive = function () { return P === me; }, t0 = Date.now();
    me.match = me.match || {};
    me.fittedCues = me.fittedCues || {};
    me.matchFor = {};
    list.forEach(function (s) { me.matchFor[s.url] = 1; });
    me.matchBusy = 'نضبط الترجمة على ملف الحلقة…';
    var stop = function (why) {
      CS.log('index timing', why);
      if (!alive()) return;
      me.matchBusy = '';
      /* the file server had shut its door (a refusal just before): asked again once it opens */
      var shut = CS.fileIndex.shutFor();
      if (shut && (me.indexAgain = (me.indexAgain || 0) + 1) <= 2) setTimeout(function () { if (alive()) { me.indexP = null; fitByIndex(me, all, function () { /* the other ways had their turn */ }); } }, shut + 5000);
      done(false);
    };
    indexOf(me).then(function (index) {
      if (!alive() || !index) return null;
      return CS.subs.reference(index, me.meta.type, me.video.id, me.stream.file, alive);
    }).then(function (r) {
      if (!alive()) return;
      if (r || !CS.fileIndex.shutFor()) CS.streams.fitKnown(me.stream, !!r); /* for the automatic choice next time */
      if (!r) { stop(CS.fileIndex.shutFor() ? 'refused by the file server for now' : 'nothing in this file\'s index'); return; }
      CS.log('index timing ready', (Date.now() - t0) + 'ms');
      me.fileRef = r;
      fitPicked(me);
      fitRows(me, list, function (best) {
        me.matchBusy = '';
        if (best && !me.subPicked && CS.settings.subAuto && CS.settings.subLang !== 'en' && !ownWanted(me)) {
          me.sub = best.s;
          me.renderer.set(best.cues);
          CS.toast('ضبطنا الترجمة على ملف الحلقة');
        }
        done(true);
      });
    }).catch(function (e) { stop('failed: ' + (e && (e.message || e.name))); });
  }
  /* each row in turn fitted to the file's own times (me.fileRef); then(best) with the one that stands best on them, null when none */
  function fitRows(me, list, then) {
    var best = null, i = 0, r = me.fileRef;
    var one = function () {
      if (P !== me) return;
      if (i >= list.length) { then(best); return; }
      var s = list[i++], t1 = Date.now();
      CS.subs.load(s.url).then(function (cues) {
        if (P !== me) return;
        if (!CS.subs.reallyArabic(cues)) { (me.foreign = me.foreign || {})[s.url] = 1; return; }
        offerTwin(me, cues);
        var f = CS.subs.fitOne(cues, r);
        me.match[s.url] = f.share;
        if (f.part) (me.part = me.part || {})[s.url] = 1;
        CS.log('index fit', String(s.id).slice(0, 24), Math.round(f.before * 100) + '% -> ' + Math.round(f.after * 100) + '%', f.moved ? '' : '(as it came)', f.part ? 'only ' + Math.round(f.cover * 100) + '% of the speech' : '', (Date.now() - t1) + 'ms');
        if (f.moved) {
          me.fittedCues[s.url] = f.cues;
          if (me.subPicked && me.sub === s && !me.rawSubs) me.renderer.set(f.cues); /* the viewer's own choice gets its fitted lines too */
        }
        if (!best || f.worth > best.share) best = { s: s, cues: f.cues, share: f.worth };
      }).catch(function (e) { CS.log('index fit failed', e.message || e.name); }).then(function () { setTimeout(one, 60); });
    };
    one();
  }
  /* the list came short of a site that did not answer: asked once more, what it has joins the list's end, and the first few are fitted like
     the rest. A closer one takes over by itself, as always */
  function askAgain(me, g) {
    var wait = function (ms) { return new Promise(function (go) { setTimeout(function () { go(P === me); }, ms); }); };
    CS.session.lateSubs(me.meta, me.video, me.stream, g, wait, function (rows) {
      if (P !== me) return;
      me.subList = (me.subList || []).concat(rows);
      if (!me.sub && CS.settings.subAuto && !me.subPicked && CS.settings.subLang !== 'en') chooseSub(rows[0], false);
      if (!me.fileRef) return;
      me.fittedCues = me.fittedCues || {};
      fitRows(me, CS.subs.free(rows).slice(0, 6), function () { takeBest(me); });
    });
  }

  /* the PC cannot be reached from here: the file's own index first (on the TV itself), then a fitter on this home network, then
     with the owner's code the hub, and the file's own track is read line by line only if all are away */
  function fitElsewhere(me, list, all) {
    if (!me.indexTried) {
      me.indexTried = true;
      fitByIndex(me, all, function (ok) { if (!ok && P === me) fitElsewhere(me, list, all); });
      return;
    }
    if (me.nearbyTried) { fitAway(me, list, all); return; }
    me.nearbyTried = true;
    fitNearby(me, all, function (ok) { if (!ok && P === me) fitAway(me, list, all); });
  }

  function fitAway(me, list, all) {
    if (!CS.subs.hubOn() || !me.stream.file) { fitFromFile(me, list); return; }
    var best = null, WAITING = 'ننتظر ضبط الترجمة…';
    me.match = me.match || {};
    me.fittedCues = me.fittedCues || {};
    me.matchFor = {};
    all.forEach(function (s) { me.matchFor[s.url] = 1; });
    me.matchBusy = WAITING;
    CS.subs.hubFit({ t: me.meta.type, id: me.video.id, f: me.stream.file }, all, function () { return P === me; }, {
      one: function (s, r) {
        me.match[s.url] = r.share;
        if (!r.cues.length) return;
        me.fittedCues[s.url] = r.cues;
        if (me.subPicked && me.sub === s && !me.rawSubs) me.renderer.set(r.cues);
        if (r.share != null && (!best || r.share > best.share)) best = { s: s, cues: r.cues, share: r.share };
      },
      asleep: function () { fitFromFile(me, list); },
      bad: function () { CS.toast('رمز ضبط الترجمة غير صحيح'); fitFromFile(me, list); },
      end: function () {
        if (me.matchBusy === WAITING) me.matchBusy = '';
        if (best && !me.subPicked && CS.settings.subAuto) {
          me.sub = best.s;
          me.renderer.set(best.cues);
          CS.toast('ضبطنا الترجمة على ملف الحلقة');
        }
      }
    });
  }

  /* the PC is there: the other subtitles are fitted by it too, so any of them can be chosen, each with its match share */
  function fitTheRest(me, fit, list) {
    me.match = {};
    me.fittedCues = me.fittedCues || {};
    me.matchFor = {};
    list.forEach(function (s) { me.matchFor[s.url] = 1; });
    me.matchBusy = 'نحسب التطابق…';
    CS.subs.fitAll(fit, list, function () { return P === me; }, function (s, r) {
      me.match[s.url] = r.share;
      if (CS.subs.isFitted(s) || !r.cues.length) return;
      me.fittedCues[s.url] = r.cues;
      if (me.subPicked && me.sub === s && !me.rawSubs) me.renderer.set(r.cues); /* the viewer's own choice gets its fitted lines too */
    }).then(function () { me.matchBusy = ''; takeBest(me); });
  }

  /* With every share known: the subtitle with the highest share on this file takes over by itself (the owner wants the highest,
     however small the lead), the automatic choice being on and the viewer not having chosen one. A tie keeps the one on. The one
     on, shown as it came while it was being fitted, gets its fitted lines */
  function takeBest(me) {
    if (P !== me || me.subPicked || me.rawSubs || !CS.settings.subAuto) return;
    var best = null, worth = function (s) { var v = me.match && s ? me.match[s.url] : null; return v != null && me.part && me.part[s.url] ? v / 2 : v; }; /* subs.js fitOne */
    (me.subList || []).forEach(function (s) { var v = worth(s); if (v != null && (!best || v > best.v)) best = { s: s, v: v }; });
    if (!best) return;
    var cur = worth(me.sub);
    if (best.s === me.sub || (cur != null && best.v <= cur)) {
      if (me.sub && me.fittedCues && me.fittedCues[me.sub.url]) me.renderer.set(me.fittedCues[me.sub.url]);
      return;
    }
    CS.log('best match takes over', String(best.s.id).slice(0, 30), Math.round(best.v * 100) + '%', cur != null ? 'from ' + Math.round(cur * 100) + '%' : '');
    chooseSub(best.s, false);
    CS.toast('بدّلنا لترجمة أدق: تطابق ' + Math.round(best.v * 100) + '%');
  }

  /* the match shares of the list, without choosing for the viewer: with the automatic choice off, or once the viewer picked one
     before the fitted subtitle came. Before, neither case worked any share out, so the list showed none. Once per video. */
  function measure(me, g) {
    if (me.measured || !g || P !== me) return;
    me.measured = true;
    var fit = g.fitted[0], all = CS.subs.free(g.plain.concat(g.others)), toFit = all.slice(0, 6);
    if (!fit || me.fitGone) { fitElsewhere(me, toFit, all); return; }
    var home = (/^(https?:\/\/[^\/]+)/.exec(fit.url) || [])[1];
    CS.fetchText(home + '/manifest.json', { timeout: 2500, cache: 'no-store' }).then(function () {
      if (P === me) fitTheRest(me, fit, CS.subs.free(g.list));
    }, function () {
      if (P !== me) return;
      me.fitGone = true; /* the PC is not around: its rows would not play */
      fitElsewhere(me, toFit, all);
    });
  }

  function loadSubs() {
    var me = P;
    P.subsLoading = true;
    /* the file's own translation is looked for beside the sites', a moment after the video begins to open */
    setTimeout(function () { if (P === me) indexOf(me); }, 1500);
    CS.session.findSubs(P.meta, P.video, P.stream).then(function (g) {
      if (P !== me) return;
      P.subsLoading = false;
      P.subList = g.list;
      P.subGroups = g;
      P.subEnglish = g.english || [];
      listOwn(me);
      if (g.short) askAgain(me, g);
      /* «لغة الترجمة» on English (a friend's, 2026-11-27): the file's own, or the first English one, fitted to the file's times; no
         Arabic one put on or fitted by itself */
      if (CS.settings.subLang === 'en' && P.subEnglish.length && CS.settings.subAuto && !P.subPicked) {
        var en = P.subEnglish.filter(function (s) { return !s.own; })[0];
        if (en && P.sub !== (me.own && me.own.en && me.own.en.s)) chooseSub(en, false);
        me.measured = true;
        fitByIndex(me, [], function () { /* its words and times are all there is to do */ });
        CS.log('subtitle language english: the first english one is on');
        return;
      }
      if (!CS.settings.subAuto || P.subPicked) { measure(me, g); return; }
      var first = g.plain[0] || g.others[0];
      var fit = g.fitted[0];
      var free = CS.subs.free(g.plain.concat(g.others)), toFit = free.slice(0, 6);
      if (!fit) {
        if (first && !(me.sub && me.sub.own)) chooseSub(first, false);
        me.measured = true;
        fitElsewhere(me, toFit, free);
        return;
      }
      /* the first subtitle shows at once, and the one fitted to this very file takes over when it comes: as on the phone and on
         Windows. The TV used to show none while it waited, and a slow fit (Primetime: 100 s on the owner's PC) left the film's
         start with no subtitle at all, though its own subtitles were right as they came */
      var t0 = Date.now();
      if (first) chooseSub(first, false); else P.sub = fit;
      CS.subs.waitFitted(fit.url, function () { return P === me && !P.subPicked; }, {
        ready: function (cues, tries) {
          P.sub = fit;
          P.renderer.set(cues);
          CS.log('subtitle fitted to the file is on', cues.length + ' lines', (Date.now() - t0) + 'ms', 'try ' + tries);
          CS.toast('ضبطنا الترجمة على ملف الحلقة');
          me.measured = true;
          fitTheRest(me, fit, CS.subs.free(g.list));
        },
        slow: function () { /* the first one is on already */ },
        gone: function () {
          P.subFailed[fit.url] = 1;
          P.fitGone = true;
          if (first && P.sub === fit) chooseSub(first, false);
          me.measured = true;
          fitElsewhere(me, toFit, free);
        }
      });
    });
  }

  /* ---------- Torrentio's notice clips ---------- */
  /* When TorBox does not hand over the file (the account refused, too many asks, not ready yet), Torrentio plays a 30-second
     1080p clip that says why, in place of the episode. Every one of its clips is exactly 30 s and none can be read by the app
     (no CORS), so the length and the source tell it apart. That clip is never progress: no saving, no «watched», no next episode */
  function isNotice(me) {
    var d = v.duration || 0, s = me.stream || {};
    var viaTorrentio = /torrentio/i.test(s.addonName || '') || /torrentio/i.test(CS.streams.playUrl(s) || '');
    return viaTorrentio && Math.abs(d - 30) < 0.6;
  }
  /* the clip ended: the next equal source the automatic choice kept, or back to the list with this one marked */
  function noticeOver(me) {
    if (P !== me) return;
    var next = me.alternates && me.alternates[0];
    if (next) {
      CS.log('notice clip over, trying the next', next.addonName, (next.file || '').slice(0, 60));
      CS.player.play(me.meta, me.video, next, { resume: me.resume, alternates: me.alternates.slice(1) });
      return;
    }
    leave(false).then(function () { CS.player.close(); CS.views.streams(me.meta, me.video, { failed: me.stream }); });
  }

  /* ---------- coming back after a cut ---------- */
  /* Windows plays with mpv, which reads up to two minutes ahead and, when the connection drops or brings nothing for 30 s,
     reconnects by itself from the same spot, so a short cut at home is never seen there. The TV's own player does neither: it
     waits on «يحمّل…» until it gives up, then fires an error (a friend's TV, 2026-11-14: cut 71 s in, out after the retry, while
     his PC on the same network played on). So the app does it: a wait that brings no data reopens the same source from the
     same second, and so does an error.
     The reopening goes to TorBox's own file address once the app knows it. A Torrentio source opens through two hops (Torrentio,
     then TorBox's API), and reopening through them asks both again, which is what came back refused on that TV. The address
     is learnt once, a few seconds into the video, with a one-byte read (as the file's index reads do). A clip of Torrentio's in
     its place is never kept, and an address that fails gives way to the add-on's link again. It holds the account's key:
     never logged */
  var WAITS = [1500, 5000, 10000, 20000, 30000]; /* the tries after a cut, and the wait before each */
  var STUCK_MS = 15000; /* a wait that brings nothing this long is a dead connection */
  function hostOf(u) { return ((/^https?:\/\/([^\/?#]+)/i.exec(u || '') || [])[1] || '').toLowerCase(); }
  function noticeLink(u) { return /torrentio/.test(hostOf(u)) && /\/videos\/[^\/?#]+\.mp4/i.test(u); }
  function arDigits(n) { return String(n).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.charAt(+d); }); }
  function learnFinal(me) {
    var url = CS.streams.playUrl(me.stream);
    if (P !== me || me.notice || me.live || me.stream.speeder || !me.stream.url || !/^https?:/i.test(url) || typeof fetch === 'undefined') return;
    var c = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = setTimeout(function () { if (c) c.abort(); }, 20000);
    fetch(url, { headers: { Range: 'bytes=0-0' }, signal: c ? c.signal : undefined, cache: 'no-store' }).then(function (r) {
      clearTimeout(timer);
      var to = r.url || '';
      r.arrayBuffer().catch(function () { /* one byte, or none */ });
      if (P !== me) return;
      if (r.status !== 206 || !to || hostOf(to) === hostOf(url) || noticeLink(to)) { CS.log('own address not kept', r.status, hostOf(to)); return; }
      me.final = to;
      me.finalAt = Date.now();
      me.finalBad = false;
      CS.log('own address kept', hostOf(to));
    }, function (e) { clearTimeout(timer); if (P === me) CS.log('own address not learnt', e.message || e.name); });
  }
  /* the end of what is loaded from where the video stands: it grows while data comes */
  function bufEnd() {
    try {
      var b = v.buffered, t = v.currentTime;
      for (var i = 0; i < b.length; i++) if (b.start(i) <= t + 1 && b.end(i) >= t - 0.5) return b.end(i);
    } catch (e) { /* nothing loaded */ }
    return 0;
  }
  function audioOn() {
    var t = audioTracks();
    for (var i = 0; i < t.length; i++) if (t[i].enabled) return i;
    return -1;
  }
  /* the same source again from the same second, after a wait. false: no cut to come back from, or the tries are used up */
  function reconnect(me, why) {
    if (P !== me || !me.started || me.notice || me.ended) return false;
    if (me.retryTimer) return true; /* one is on its way */
    if ((me.retries || 0) >= WAITS.length) return false;
    if (me.viaFinal && !me.resumed) me.finalBad = true; /* TorBox's own address failed before the video came back */
    var wait = WAITS[me.retries || 0];
    me.retries = (me.retries || 0) + 1;
    me.keepAudio = audioOn();
    spin(true, 'انقطع الاتصال — نعيد المحاولة (' + me.retries + ' من ' + WAITS.length + ')…');
    CS.log('reconnect', me.retries, 'of', WAITS.length, '(' + why + ')', 'in', wait + 'ms');
    me.retryTimer = setTimeout(function () {
      me.retryTimer = 0;
      if (P !== me) return;
      var own = !!me.final && !me.finalBad && Date.now() - me.finalAt < 60 * 60 * 1000;
      me.resume = me.live ? 0 : v.seeking && v.currentTime > 1 ? v.currentTime : (me.lastTime || 0); /* a jump the viewer made while it waited */
      me.viaFinal = own;
      me.resumed = false;
      me.reopened = true;
      me.retryAt = Date.now();
      CS.log('reopening from', Math.round(me.resume), own ? 'on TorBox\'s own address' : 'through the add-on');
      openSrc(me, own ? me.final : CS.streams.playUrl(me.stream));
    }, wait);
    return true;
  }
  /* the source into the video. A live match goes through hls.js (livehls.js), which asks again for a piece the relay leaves
     hanging; anything else, a TV where hls.js cannot load or play, goes to the TV's own player as before */
  function openSrc(me, url) {
    dropHls(me);
    var own = function (why) {
      if (P !== me || me.ended) return;
      if (why) CS.log('live on the TV\'s own player:', why);
      me.noHls = true;
      dropHls(me);
      v.src = url;
      v.play().catch(function (e) { CS.log('play refused', e.message); });
    };
    if (!me.live || me.noHls || !CS.livehls || !CS.livehls.fits(url)) { own(''); return; }
    var alive = function () { return P === me && !me.ended; };
    CS.livehls.open(v, url, {
      alive: alive,
      cut: function (why) {
        if (!alive()) return;
        /* never started through hls.js (a relay that answers the TV's own player only, say): that player, as before */
        if (!me.started) { own(why + ' before the start'); return; }
        if (!reconnect(me, why)) giveUp(me, null); /* as the video's own error does (init) */
      },
      fail: function (why) { own(why); }
    }).then(function (h) {
      if (!alive()) { if (h) h.destroy(); return; }
      if (!h) { own('hls.js not here'); return; }
      me.hls = h;
      CS.log('live through hls.js (a stuck piece is asked for again)');
      v.play().catch(function (e) { CS.log('play refused', e.message); });
    });
  }
  function dropHls(me) {
    if (!me || !me.hls) return;
    var h = me.hls;
    me.hls = null;
    if (h.late && h.late()) CS.log('live pieces that came on a second or third ask:', h.late());
    h.destroy();
  }
  /* once a second while a video is on. Waiting (not paused by the viewer) with nothing more loaded and the time standing still
     for 15 s is a connection that died. A slow connection still brings data and is left to fill up. A torrent through the PC's
     Stremio server waits for its peers, as before */
  function watch(me) {
    if (P !== me || me.ended || !me.stream.url) return;
    var now = Date.now(), end = bufEnd(), t = v.currentTime || 0;
    var moved = end > (me.seenEnd || 0) + 0.05 || Math.abs(t - (me.seenTime || 0)) > 0.05;
    me.seenEnd = end;
    me.seenTime = t;
    var waiting = me.started && !me.notice && !v.paused && !v.ended && !v.error && v.readyState < 3;
    if (moved || !waiting || !me.dataAt) { me.dataAt = now; return; }
    if (me.retryTimer || now - me.dataAt < STUCK_MS || now - (me.retryAt || 0) < 2 * STUCK_MS) return;
    CS.log('nothing loaded for', Math.round((now - me.dataAt) / 1000) + 's while waiting at', Math.round(t));
    me.dataAt = now;
    if (!reconnect(me, 'no data')) giveUp(me, null);
  }
  function giveUp(me, err) {
    if (P !== me) return;
    spin(false);
    /* a friend's copy of the leader's file: said to the leader; no other source stands in for it */
    if (me.together === 'follow' && CS.together) {
      CS.together.onLeave(true);
      CS.toast('ما اشتغل نفس ملف صاحب الغرفة عندك' + (err && err.code === 4 ? ' — التلفزيون ما يشغّل هالملف' : ''), 8000);
      leave(false).then(function () { CS.player.close(); });
      return;
    }
    var viaTorBox = /torrentio/i.test(me.stream.addonName || '') && !me.stream.speeder;
    var tries = 'بعد ' + arDigits(WAITS.length) + ' محاولات';
    CS.toast(me.started && viaTorBox ? 'المصدر انقطع وما رجع ' + tries + ' — الاتصال بـ TorBox يطيح (نت البيت أو TorBox نفسه). جرّب بعد شوي أو اختر مصدر ثاني'
      : me.started ? 'المصدر انقطع وما رجع ' + tries + ' — اختر مصدر ثاني'
      : err && err.code === 4 ? 'التلفزيون ما يشغّل هالملف — اختر مصدر ثاني' : 'المصدر وقف — اختر مصدر ثاني', 9000);
    leave(false).then(function () { CS.player.close(); CS.views.streams(me.meta, me.video, { failed: me.stream }); });
  }

  /* ---------- saving progress ---------- */
  function save(force) {
    if (!P || !v.duration || P.live || P.ended || P.notice) return Promise.resolve(); /* a live match keeps no place */
    var pos = v.currentTime, played = 0;
    if (!v.paused && lastPos) played = Math.max(0, Math.min(15, pos - lastPos));
    lastPos = pos;
    var p = CS.lib.progress(P.meta, P.video.id, pos, v.duration, played);
    return force ? p.then(CS.lib.flush) : p;
  }

  /* ---------- the next episode ---------- */
  function prepareNext() {
    if (!P || !P.next || P.nextPrep) return;
    P.nextPrep = CS.session.nextSource(P.meta, P.next, P.stream);
  }
  function nextCard(sec) {
    var c = el('next-card');
    if (!P || !P.next) { c.classList.add('hidden'); return; }
    c.innerHTML = '';
    c.appendChild(CS.h('div.next-label', { text: 'الحلقة التالية' }));
    c.appendChild(CS.h('div.next-name', { text: CS.epLabel(P.next.season, P.next.episode) + (P.next.title ? ' · ' + P.next.title : '') }));
    c.appendChild(CS.h('div.next-count', null, [CS.h('span.next-ok', null, CS.iconKids('play', 'شغّلها الحين')), CS.h('span', { text: sec > 0 ? 'تبدأ بعد ' + sec + ' ث · رجوع للإلغاء' : '' })]));
    c.classList.remove('hidden');
  }
  /* ---------- «تخطي الملخص والمقدمة» (skips.js): a button while the recap or the opening plays. OK presses it, Back puts it away for
     this time. By itself only when the viewer chose that and the time was taken on this very file. A friend in a room has none: the
     leader's jump takes him along ---------- */
  function showSkip(s) {
    var b = el('skip-btn');
    if (P) P.skipShown = s || null;
    if (!s) { b.classList.remove('on'); return; }
    if (b.textContent !== CS.skips.name(s)) b.textContent = CS.skips.name(s);
    b.classList.add('on');
  }
  function doSkip(s, auto) {
    if (!P || !s || (CS.together && CS.together.locked())) return;
    s.done = true;
    showSkip(null);
    v.currentTime = Math.min(s.end, v.duration - 2);
    CS.log((auto ? 'skipped by itself: ' : 'skipped: ') + s.kind + ' to ' + Math.round(s.end) + ' (' + s.from + ')');
    if (auto) CS.toast(s.kind === 'recap' ? 'تخطينا الملخص' : 'تخطينا المقدمة', 2500);
    if (CS.together) CS.together.userAct('seek');
    updateBar();
  }
  function skipTick() {
    var list = P && P.skips;
    if (!list || !list.length || (CS.together && CS.together.following())) { if (P && P.skipShown) showSkip(null); return; }
    var c = v.currentTime;
    /* gone back before one: it is offered again */
    list.forEach(function (x) { if (c < x.start) { x.done = false; x.dismissed = false; } });
    var s = CS.skips.at(list, c);
    if (!s || s.done || s.dismissed) { if (P.skipShown) showSkip(null); return; }
    if (CS.settings.skipAuto && s.sure && !v.paused && !s.autoTried) { s.autoTried = true; doSkip(s, true); return; }
    if (P.skipShown !== s) showSkip(s);
  }
  /* Dolby Vision made for Blu-ray players (profile 7, two layers): the TV shows only its HDR base (the owner, 2026-11-21). Said once
     the file says so: by its name, or by its own track list, read once a few seconds in (fileindex.js dvProfile) and kept, so the
     source list marks it next time */
  function checkDv(me) {
    var o = me.stream, FI = CS.fileIndex, url = CS.streams.playUrl(o);
    if (!CS.isTV || !o || !o.dv || !url) return;
    var tell = function () {
      if (P !== me || !o.dv7) return;
      CS.log('dolby vision profile 7: the TV shows its HDR base');
      CS.toast('هالنسخة دولبي فجن من النوع 7، والشاشة تشغّلها HDR. للدولبي فجن اختر نسخة WEB-DL', 9000);
    };
    if (o.dvSure || !FI || !FI.dvProfile || !/\.mkv(\b|$)/i.test(o.file || url)) { tell(); return; }
    setTimeout(function () {
      if (P !== me) return;
      FI.dvProfile(FI.linkReader(url)).then(function (p) {
        if (p != null) { CS.log('dolby vision profile', p); CS.streams.dvSeen(o, p); }
        tell();
      });
    }, 4000);
  }
  function askSkips(me) {
    if (!CS.skips || !isFinite(v.duration)) return;
    CS.skips.find(me.meta, me.video, v.duration).then(function (list) { if (P === me) { me.skips = list; skipTick(); } }, function () { /* no button */ });
  }

  /* once per episode: the countdown, the end of the file and the button can all ask for it */
  function playNext() {
    if (!P || !P.next || P.ended || locked()) return;
    var meta = P.meta, nv = P.next, prev = P.stream;
    var prep = P.nextPrep || Promise.resolve(null);
    CS.lib.finished(meta, P.video.id, nv.id);
    P.ended = true;
    spin(true, 'الحلقة التالية…');
    prep.then(function (r) {
      if (r && r.pick) return CS.player.play(meta, nv, r.pick, { list: r.list });
      return CS.session.nextSource(meta, nv, prev).then(function (r2) {
        if (!r2.pick) { CS.toast('ما فيه مصدر للحلقة التالية'); return CS.player.stop(); }
        return CS.player.play(meta, nv, r2.pick, { list: r2.list });
      });
    });
  }

  /* «الحلقات» (episodes.js): any episode of the title, from a source like the one playing, as the next episode's is found. None like
     it: the episode's sources to choose from */
  function playEpisode(vid) {
    if (!P || P.ended || !vid || vid.id === P.video.id || locked()) return;
    var me = P, meta = P.meta, prev = P.stream;
    spin(true, CS.epLabel(vid.season, vid.episode) + '…');
    save(true);
    CS.session.nextSource(meta, vid, prev).then(function (r) {
      if (P !== me) return;
      if (r.pick) return CS.player.play(meta, vid, r.pick, { list: r.list });
      spin(false);
      CS.toast('ما لقينا مصدر مثل اللي شغّال — اختر واحد', 4000);
      return leave(false).then(function () { CS.player.close(); CS.views.streams(meta, vid); });
    });
  }

  /* ---------- leaving ---------- */
  /* the auto pick tried several equal sources: one that never started gives way to the next, quietly */
  function nextSource(me, why) {
    if (P !== me || me.started || !me.alternates || !me.alternates.length) return false;
    var next = me.alternates[0];
    CS.log('source did not start (' + why + '), trying the next', next.addonName, (next.file || '').slice(0, 60));
    CS.toast('المصدر ما اشتغل — نجرّب اللي بعده', 3000);
    CS.player.play(me.meta, me.video, next, { resume: me.resume, alternates: me.alternates.slice(1) });
    return true;
  }
  function leave(finishedNow) {
    if (!P) return Promise.resolve();
    var me = P;
    var d = v.duration || 0, c = v.currentTime || 0;
    var done = !me.notice && !me.live && (finishedNow || CS.session.isFinished(c, d));
    var p = done && !me.ended ? CS.lib.finished(me.meta, me.video.id, me.next ? me.next.id : null) : save(true);
    me.ended = true;
    if (CS.matchplay) CS.matchplay.stop();
    if (CS.episodes) CS.episodes.close();
    me.renderer.stop();
    clearInterval(saveTick);
    clearInterval(me.nextTimer);
    clearInterval(me.watchTimer);
    clearTimeout(me.retryTimer);
    me.retryTimer = 0;
    try { v.pause(); } catch (e) { /* already stopped */ }
    dropHls(me);
    v.removeAttribute('src');
    try { v.load(); } catch (e) { /* nothing loaded */ }
    try { v.playbackRate = 1; } catch (e) { /* nothing to undo */ }
    if (heldMuted) { v.muted = false; heldMuted = false; }
    if (sayOn) { sayOn = false; spin(false); }
    if (P === me) P = null;
    el('next-card').classList.add('hidden');
    el('skip-btn').classList.remove('on');
    if (CS.together) CS.together.onLeave(false);
    return p.then(CS.lib.flush);
  }

  /* ---------- the player screen ---------- */
  var screen = {
    name: 'player', keep: true,
    focusRoot: function () { return osd; },
    shown: function () { },
    keys: function (e) {
      var k = e.keyCode, K = CS.KEY;
      if (!P) return false;
      /* the match player's studio card, while it is up: Back puts it away, OK opens the match centre (matchplay.js) */
      if (CS.matchplay && CS.matchplay.keys(e)) return true;
      var nc = el('next-card');
      if (!nc.classList.contains('hidden') && P.nextCountdown != null) {
        if (k === K.OK) { clearInterval(P.nextTimer); playNext(); return true; }
        if (CS.isBack(e)) { clearInterval(P.nextTimer); P.nextCountdown = null; P.cardDismissed = true; nc.classList.add('hidden'); return true; }
      }
      /* the skip button, with the bar hidden: OK skips, Back puts it away */
      if (P.skipShown && !osd.classList.contains('on')) {
        if (k === K.OK) { doSkip(P.skipShown, false); return true; }
        if (CS.isBack(e)) { P.skipShown.dismissed = true; showSkip(null); return true; }
      }
      if (k === K.PLAY) { if (v.paused) togglePlay(); return true; }
      if (k === K.PAUSE) { if (!v.paused) togglePlay(); return true; }
      if (k === K.PLAYPAUSE || k === K.SPACE) { togglePlay(); return true; }
      if (k === K.STOP) { CS.player.stop(); return true; }
      if (k === K.FF) { seekBy(30); return true; }
      if (k === K.REW) { seekBy(-30); return true; }
      if (k === K.CHUP || k === K.RED) { nudgeDelay(-100); return true; }
      if (k === K.CHDOWN || k === K.GREEN) { nudgeDelay(100); return true; }
      if (k === K.YELLOW) { subsPanel(); return true; }
      if (k === K.BLUE || k === K.INFO) { toggleDebug(); return true; }
      var on = osd.classList.contains('on');
      if (!on) {
        if (k === K.LEFT) { seekBy(-10); return true; }
        if (k === K.RIGHT) { seekBy(10); return true; }
        if (k === K.OK) { togglePlay(); openOsd(); return true; }
        if (k === K.DOWN && CS.matchplay && CS.matchplay.active()) { CS.matchplay.open(); return true; }
        if (k === K.UP || k === K.DOWN) { openOsd(); return true; }
        if (CS.isBack(e)) { CS.player.stop(); return true; }
        return true;
      }
      if (CS.isBack(e)) { hideOsd(); return true; }
      var cur = CS.nav.current();
      var inButtons = cur && cur.classList.contains('osd-btn');
      if (!inButtons) {
        /* on the time line (or nowhere yet) */
        showOsd();
        if (!onBar()) CS.nav.focus(el('osd-bar'), 'no-scroll');
        if (k === K.LEFT) { seekBy(-10); return true; }
        if (k === K.RIGHT) { seekBy(10); return true; }
        if (k === K.OK) { togglePlay(); return true; }
        if (k === K.DOWN) { var first = el('osd-buttons').querySelector('.f'); if (first) CS.nav.focus(first, 'no-scroll'); return true; }
        return true;
      }
      showOsd();
      if (k === K.UP) { CS.nav.focus(el('osd-bar'), 'no-scroll'); return true; }
      if (k === K.DOWN) { hideOsd(); return true; }
      return false; /* left/right/OK move between and press the buttons */
    }
  };

  var debugTimer = 0;
  function toggleDebug() {
    var d = el('debug');
    if (!d.classList.contains('hidden')) { d.classList.add('hidden'); clearInterval(debugTimer); return; }
    d.classList.remove('hidden');
    var draw = function () {
      if (!P) return;
      var r = P.renderer.report();
      var q = v.getVideoPlaybackQuality ? v.getVideoPlaybackQuality() : {};
      d.textContent = [
        'video ' + (v.videoWidth || '?') + 'x' + (v.videoHeight || '?') + '  dropped ' + (q.droppedVideoFrames || 0) + '/' + (q.totalVideoFrames || 0),
        'clock: report every ' + r.reportGapMedianMs + ' ms (95%: ' + r.reportGap95Ms + ')  late reports ' + r.reportBehindMedianMs + ' ms (95%: ' + r.reportBehind95Ms + ')  frame reports ' + r.frameReports,
        'lines: ' + r.lines + '  appeared after their time ' + r.lineLateMedianMs + ' ms (95%: ' + r.lineLate95Ms + ')  delay ' + P.renderer.delay + ' ms',
        'sub: ' + String(P.sub ? P.sub.id : 'none').slice(0, 60),
        'src: ' + (P.stream.addonName || '') + ' ' + (P.stream.file || '').slice(0, 70)
      ].join('\n');
    };
    draw();
    debugTimer = setInterval(draw, 1000);
  }

  CS.player = {
    init: function () {
      v = el('video'); box = el('subs'); osd = el('osd');
      /* the Magic Remote pointer: moving it shows the bar; a click on the time line jumps there */
      var bar = el('osd-bar');
      el('player').addEventListener('mousemove', function () { if (P && !panelOpen()) showOsd(); });
      /* the skip button under the Magic Remote's pointer or a mouse */
      el('skip-btn').addEventListener('click', function (e) { e.stopPropagation(); if (P && P.skipShown) doSkip(P.skipShown, false); });
      bar.addEventListener('mousemove', function (e) { seekToPointer(e, false); });
      bar.addEventListener('mouseleave', function () { if (seekTarget == null) el('osd-tip').classList.remove('on'); });
      bar.addEventListener('click', function (e) {
        if (!e.isTrusted || (e.clientX === 0 && e.clientY === 0)) { togglePlay(); return; } /* OK on the remote */
        seekToPointer(e, true);
      });
      v.addEventListener('waiting', function () { if (P) spin(true, P.started ? loadingText() : 'يجهّز التشغيل…'); });
      v.addEventListener('seeking', function () { if (P) spin(true, 'يحمّل…'); });
      v.addEventListener('loadedmetadata', function () { if (P && !P.started && spinning()) spin(true, 'يجهّز التشغيل…'); });
      v.addEventListener('progress', function () { if (P && P.started && spinning()) el('player-spin-text').textContent = loadingText(); });
      v.addEventListener('playing', function () {
        if (!sayOn) spin(false);
        if (!P) return;
        var me = P;
        if (me.startHeld) v.pause(); /* «مشاهدة مع صديق»: it waits, paused (and silent), until all are ready (together.js) */
        if (osd.classList.contains('on') && !panelOpen()) showOsd(2500);
        if (me.retryTimer) { /* it came back by itself before the reconnect */
          clearTimeout(me.retryTimer);
          me.retryTimer = 0;
          me.retries = Math.max(0, (me.retries || 1) - 1);
          CS.log('came back by itself, no reconnect');
        }
        if (me.reopened && !me.resumed) {
          CS.log('back on after the reconnect', me.viaFinal ? 'on TorBox\'s own address' : 'through the add-on');
          if (!me.viaFinal) learnFinal(me); /* a fresh own address for the next cut */
        }
        me.resumed = true;
        if (!me.started) {
          me.started = true;
          askSkips(me);
          checkDv(me);
          CS.log('playing', Math.round(performance.now() - me.t0) + 'ms after the press', v.videoWidth + 'x' + v.videoHeight);
          setTimeout(function () { if (P === me && !me.final) learnFinal(me); }, 4000); /* the player has its start by then */
        }
      });
      v.addEventListener('canplay', function () { spin(false); });
      v.addEventListener('seeked', function () { spin(false); if (P) P.renderer.clock.reset(); });
      v.addEventListener('pause', function () { if (P) { showOsd(0); P.renderer.clock.reset(); } });
      v.addEventListener('timeupdate', function () {
        if (!P) return;
        if (v.currentTime > 1 && !v.seeking) P.lastTime = v.currentTime; /* where to come back after a drop */
        if (osd.classList.contains('on')) updateBar();
        var d = v.duration, c = v.currentTime;
        if (!d || P.notice) return;
        if (P.retries && c > (P.resume || 0) + 60) P.retries = 0; /* a minute back on its feet: a later cut gets all its tries again */
        skipTick();
        if (P.next && !P.nextPrep && c / d > 0.8) prepareNext();
        /* the end card in the last 25 seconds (or at the credits) */
        if (P.next && CS.settings.autoNext && P.nextCountdown == null && !P.cardDismissed && d - c < 25 && d > 300 && !(CS.together && CS.together.following())) {
          P.nextCountdown = Math.max(1, Math.round(d - c - 2));
          nextCard(P.nextCountdown);
          P.nextTimer = setInterval(function () {
            if (!P || P.nextCountdown == null) return;
            P.nextCountdown--;
            nextCard(P.nextCountdown);
            if (P.nextCountdown <= 0) { clearInterval(P.nextTimer); playNext(); }
          }, 1000);
        }
      });
      v.addEventListener('ended', function () {
        if (!P || P.ended) return; /* the next episode is already on its way */
        if (P.notice) { noticeOver(P); return; }
        if (CS.together && CS.together.following()) { spin(true, 'ننتظر صاحب الغرفة…'); return; } /* his next episode comes from him */
        if (P.next && CS.settings.autoNext) playNext();
        else leave(true).then(function () { CS.player.close(); });
      });
      v.addEventListener('loadedmetadata', function () {
        if (!P) return;
        CS.log(P.reopened ? 'file reopened' : 'file opened', (P.reopened ? Date.now() - P.retryAt : Math.round(performance.now() - P.t0)) + 'ms', 'duration ' + Math.round(v.duration) + 's', 'audio tracks ' + (v.audioTracks ? v.audioTracks.length : 'n/a'));
        if (isNotice(P)) {
          P.notice = true;
          P.opened = true;
          CS.log('torrentio notice clip in place of the file: TorBox did not hand it over');
          CS.toast('هذا مو الحلقة: TorBox ما سلّم الملف، فـ Torrentio شغّل مقطع ٣٠ ثانية مكتوب فيه السبب. بعده ' + (P.alternates && P.alternates.length ? 'نجرّب المصدر اللي بعده' : 'نرجعك للمصادر'), 12000, 'error');
          return;
        }
        if (v.duration === Infinity && !P.live) { P.live = true; CS.log('live stream: no end, no place kept'); }
        var r = P.live ? 0 : P.resume || 0;
        /* a reopening after a cut goes back to its second wherever it is; a first start skips a resume too near either end
           (with friends: the very second, wherever it is) */
        if (P.reopened ? r > 1 && r < v.duration - 2 : P.together ? r > 0.05 && r < v.duration - 1 : r > 5 && r < v.duration - 30) v.currentTime = r;
        P.opened = true;
        if (P.reopened && P.keepAudio >= 0) { /* a reopened file starts on its first track again: the one that was on comes back */
          var tr = audioTracks(), k = P.keepAudio;
          if (tr[k] && !tr[k].enabled) { tr.forEach(function (x, j) { x.enabled = j === k; }); CS.log('audio track kept', k); }
        }
        chooseAudio(P);
        if (!P.reopened && CS.together) CS.together.onLoaded();
      });
      v.addEventListener('error', function () {
        if (!P) return;
        var err = v.error || {};
        CS.log('video error', err.code, err.message || '');
        var me = P;
        /* it was playing and stopped (Wi-Fi, the router, the PC's ⚡ restarting, TorBox refusing for a moment): reconnect() */
        if (reconnect(me, 'error ' + err.code)) return;
        if (!me.started && nextSource(me, 'error ' + err.code)) return;
        giveUp(me, err);
      });
    },
    playing: function () { return P; },
    /* meta: title page; video: {id, season, episode, title} (a movie: the movie itself); stream: parsed source */
    play: function (meta, video, stream, opts) {
      opts = opts || {};
      var url = CS.streams.playUrl(stream);
      if (!url) { CS.toast(stream.needsServer ? 'هالمصدر يبي Stremio شغّال في كمبيوترك' : 'هالمصدر ما له رابط'); return Promise.resolve(); }
      var before = P ? leave(false) : Promise.resolve();
      return before.then(function () {
        var live = CS.addons.isLive(meta.type); /* a live match or channel: from now, never from a kept place, and none kept */
        var resume = live ? 0 : opts.resume;
        if (resume == null) {
          var rp = CS.lib.resumePoint(meta.id);
          if (rp && rp.videoId === video.id && rp.offset > 5) resume = rp.offset;
        }
        P = {
          meta: meta, video: video, stream: stream, t0: performance.now(), resume: resume || 0, live: live,
          next: CS.session.nextVideo(meta, video), subList: [], subFailed: {}, sub: null,
          renderer: new CS.subs.Renderer(v, box)
        };
        P.alternates = opts.alternates || null;
        P.hopped = !!opts.hopped; /* this one took the place of a source with no track in the wanted language */
        /* «مشاهدة مع صديق»: the leader with friends in the room, and a friend, start paused and wait for the others */
        P.startHeld = !!(CS.together && CS.together.onPlayStart(meta, video, stream, { resume: P.resume, together: opts.together }));
        P.together = CS.together && CS.together.leading() ? 'lead' : opts.together === 'follow' ? 'follow' : '';
        (function (me) { me.watchTimer = setInterval(function () { watch(me); }, 1000); })(P);
        (function (me) { CS.session.audioWanted(meta).then(function (w) { if (P === me) { me.wantAudio = w; chooseAudio(me); } }); })(P);
        if (P.alternates && P.alternates.length) {
          var me = P;
          /* nothing on screen after 25 s: the next one may be quicker */
          setTimeout(function () { nextSource(me, 'no picture after 25 s'); }, 25000);
        }
        P.renderer.delay = CS.settings.subOffsets[meta.id] || 0;
        CS.subs.applyStyle(box);
        P.renderer.start();
        CS.settings.lastPick[meta.id] = CS.streams.memo(stream);
        CS.saveSettings();
        el('osd-buttons').innerHTML = ''; /* rebuilt for this video (the next-episode button may change) */
        el('skip-btn').classList.remove('on');
        el('osd-name').textContent = meta.name;
        setLogo(meta);
        /* a series: «الموسم 1 · الحلقة 4 من 7» (episodes.js), seen only with the bar (the owner, 2026-11-25) */
        el('osd-sub').textContent = meta.type === 'series' ? (CS.episodes ? CS.episodes.label(meta, video) : CS.epLabel(video.season, video.episode)) + (video.title ? ' ·' : '') : live ? CS.matchWhen(meta.releaseInfo) : (meta.releaseInfo || '');
        /* the episode's own name apart: a long English one is cut at its end, not at its start */
        el('osd-ep').textContent = meta.type === 'series' && video.title || '';
        var badges = el('osd-badges');
        badges.innerHTML = '';
        CS.streams.badges(stream).forEach(function (b) { badges.appendChild(CS.h('span.badge' + (/[\u0600-\u06ff]/.test(b) ? '.ar' : ''), { text: b })); });
        el('player').classList.remove('hidden');
        document.body.classList.add('playing');
        spin(true, (stream.speeder ? 'عبر كمبيوترك — ' : '') + 'يتصل بالمصدر…');
        hideOsd();
        if (!CS.nav.top() || CS.nav.top().name !== 'player') {
          CS.nav.push(Object.assign(screen, { el: el('player') }));
          CS.nav.drop('streams'); /* Back from the video goes to the title page */
        }
        CS.log('play', meta.id, video.id, stream.addonName, (stream.file || '').slice(0, 80), url.replace(/\/[^/]{24,}\//g, '/…/').slice(0, 100));
        v.muted = heldMuted = !!P.startHeld;
        try { v.playbackRate = 1; } catch (e) { /* not on this TV */ }
        openSrc(P, url);
        lastPos = 0;
        clearInterval(saveTick);
        saveTick = setInterval(function () { if (P && !v.paused) save(false); }, 10000);
        if (!live) loadSubs(); /* a live match has no subtitles to look for */
        if (live && CS.matchplay) CS.matchplay.start(meta);
      });
    },
    stop: function () {
      return leave(false).then(function () { CS.player.close(); });
    },
    playEpisode: function (vid) { playEpisode(vid); },
    /* «مشاهدة مع صديق» (together.js): what this player lends it. The place comes from Crimson's clock (subs.js), read every frame */
    sync: {
      active: function () { return !!P && !!P.opened && !P.ended && !P.notice; },
      now: function () { return P ? { pos: P.renderer.clock.now(), at: performance.now() } : null; },
      paused: function () { return v.paused; },
      seeking: function () { return v.seeking; },
      ready: function () { return v.readyState >= 3 && !v.seeking; },
      /* the file's length (s): a friend on his own copy checks it is the leader's cut */
      dur: function () { return isFinite(v.duration) && v.duration > 0 ? v.duration : 0; },
      /* seconds loaded past its place (in a friend's reports, for the leader's log) */
      cached: function () {
        try { var b = v.buffered, t = v.currentTime; for (var i = 0; i < b.length; i++) if (b.start(i) <= t + 0.5 && b.end(i) >= t) return b.end(i) - t; } catch (e) { /* nothing loaded */ }
        return 0;
      },
      buffering: function () { return !v.paused && (v.readyState < 3 || v.seeking); },
      play: function () {
        if (P) P.startHeld = false;
        if (heldMuted) { v.muted = false; heldMuted = false; }
        v.play().catch(function (e) { CS.log('play refused', e.message); });
      },
      pause: function () { v.pause(); },
      seek: function (t) { v.currentTime = Math.max(0, v.duration ? Math.min(t, v.duration - 1) : t); },
      /* the TV's own player stutters when its speed changes: only a browser's (the preview) is steered (together.js, steers) */
      setRate: function (r) { if (CS.isTV && r !== 1) return; try { v.playbackRate = r; } catch (e) { /* not on this TV */ } },
      open: function (meta, video, stream, opts) { return CS.player.play(meta, video, stream, opts); },
      stop: function () { return CS.player.stop(); },
      say: function (text) { if (text) { sayOn = true; spin(true, text); } else if (sayOn) { sayOn = false; spin(false); } }
    },
    close: function () {
      el('player').classList.add('hidden');
      document.body.classList.remove('playing');
      hideOsd();
      el('panel').classList.add('hidden');
      el('player').classList.remove('list-open');
      el('debug').classList.add('hidden');
      clearInterval(debugTimer);
      while (CS.nav.top() && (CS.nav.top().name === 'player' || CS.nav.top().name === 'panel')) CS.nav.pop();
      if (CS.onPlayerClosed) CS.onPlayerClosed();
    },
    flush: function () { return save(true); },
    /* the bar's buttons drawn again (the match player found its match: «المباراة» joins them) */
    refreshButtons: function () { el('osd-buttons').innerHTML = ''; if (osd.classList.contains('on')) buttons(); }
  };
})();
