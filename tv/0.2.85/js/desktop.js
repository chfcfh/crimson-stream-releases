/*
 * Crimson Stream — Proprietary & Confidential
 * Copyright (c) 2026 محمد. All rights reserved.
 * Unauthorized copying, sharing or use of this file, by any means, is strictly prohibited.
 */
/* The Windows version: the same screens in a window (scaled to fit), and the video handed to mpv in the window
   (CrimsonStream.exe). mpv draws the subtitles on the video's clock; this file still picks them, keeps continue
   watching in the account and starts the next episode. Does nothing on the TV. */
(function () {
  if (!(window.chrome && window.chrome.webview)) return;
  CS.desktop = true;
  CS.isTV = false;
  document.documentElement.classList.add('desktop');
  /* the PC: a way back on the screen (nav.js); the phone has its own on each page */
  if (!window.CS_ANDROID) CS.nav.backButton();

  function host(m) { window.chrome.webview.postMessage(m); }
  CS.host = host;

  /* Windows: the screens reached their first page. A light update's copy that never gets here is dropped by the program,
     which starts the page again on its own copy (MainForm.ScreensFailed) */
  if (!window.CS_ANDROID) {
    var looks = 0, seen = setInterval(function () {
      if (CS.nav && CS.nav.top && CS.nav.top()) { clearInterval(seen); host({ t: 'screens-ok' }); }
      else if (++looks > 120) clearInterval(seen);
    }, 250);
  }

  /* the screens, scaled into the window. "حجم الواجهة" in the settings: below 1 the page is laid out larger than
     1920×1080 (more room) and then shrunk to the window, so everything looks smaller */
  function fit() {
    /* the phone lays the screens out at its own width (mobile.css): nothing to scale */
    if (window.CS_ANDROID) { CS.uiScale = 1; return; }
    var z = (CS.settings && +CS.settings.uiSize) || 0.8;
    var W = Math.round(1920 / z), H = Math.round(1080 / z);
    var s = Math.min(innerWidth / W, innerHeight / H);
    /* «المباراة»'s centre beside the video (match-panel): the page is 720 wide there, at the size it has on a TV, as tall as the window */
    if (document.documentElement.classList.contains('match-panel')) { W = 720; s = innerWidth / 720; H = Math.round(innerHeight / s); }
    CS.uiScale = s;
    var r = document.documentElement.style, b = document.body.style;
    r.width = b.width = W + 'px';
    r.height = b.height = H + 'px';
    b.transformOrigin = '0 0';
    b.transform = 'translate(' + Math.round((innerWidth - W * s) / 2) + 'px,' + Math.round((innerHeight - H * s) / 2) + 'px) scale(' + s + ')';
  }
  CS.fitPage = fit;
  window.addEventListener('resize', fit);
  document.addEventListener('DOMContentLoaded', fit);
  document.addEventListener('keydown', function (e) { if (e.keyCode === 122) { e.preventDefault(); host({ t: 'fullscreen' }); } }, true);

  var P = null, lastPos = 0, watchdog = 0, lastLeft = null;
  var syn = { pos: 0, at: 0, paused: true, cache: false, seeking: false, ahead: 0, idle: false }; /* the window's last 'sync' */
  var sayText = '', sayAt = 0;

  /* 0.2.6 saved the automatic fitting of one file as the title's timing, and the next episode started off by it: those
     saved values are not the viewer's, and go once */
  if (!CS.settings.offsetsClean) {
    CS.settings.subOffsets = {};
    CS.settings.offsetsClean = true;
    CS.saveSettings();
  }

  var screenToast = CS.toast;
  CS.toast = function (msg, ms, kind, action) {
    screenToast(msg, ms, kind, action);
    if (P && P.loaded) host({ t: 'osd', text: msg });
  };

  function toSrt(cues) {
    function t(x) {
      var ms = Math.max(0, Math.round(x * 1000)), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60;
      return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s + ',' + ('00' + (ms % 1000)).slice(-3);
    }
    return cues.map(function (c, i) { return (i + 1) + '\n' + t(c.start) + ' --> ' + t(c.end) + '\n' + c.lines.join('\n') + '\n'; }).join('\n');
  }
  CS.toSrt = toSrt;

  function subTitle(s, i) { return CS.session.subLabel(s, i).label; }
  function subFrom(s) { return s ? CS.session.subLabel(s, 0).from || undefined : undefined; } /* the release it was made for: a second line in the window's list */
  /* an Arabic subtitle is put on by itself: the setting says so, and «لغة الترجمة» is not English with English ones found (loadSubs) */
  function arabicPicks(me) { return CS.settings.subAuto && !me.enMode; }

  var subKeys = 0, rangeN = 0, ranges = {}, probeN = 0, probes = {};

  /* the auto pick asks the best few sources for their first bytes all at once: the app does it (the page may not reach
     another origin, nor plain http under https). A promise of the time it took, or an error */
  CS.hostProbe = function (url, ms) {
    var id = ++probeN;
    return new Promise(function (ok, no) {
      probes[id] = { ok: ok, no: no };
      setTimeout(function () { if (probes[id]) { delete probes[id]; no(new Error('timeout')); } }, ms + 1000);
      host({ t: 'src-probe', id: id, url: url, ms: ms });
    });
  };

  /* the phone reads the file through its app (a page may not follow the source's redirects); the app keeps to the played file */
  function hostRead(a, b) {
    return new Promise(function (ok, no) {
      var id = ++rangeN;
      ranges[id] = { ok: ok, no: no };
      host({ t: 'range', id: id, a: a, b: b });
    });
  }

  /* the phone: the screens are out of sight while the video plays, and Android holds a hidden page's timers back (to one a second, later
     one a minute). The app's own clock wakes it instead */
  var wakeN = 0, wakes = {};
  function wait(ms) {
    return new Promise(function (ok) {
      if (!window.CS_ANDROID) { setTimeout(ok, ms); return; }
      var id = ++wakeN;
      wakes[id] = ok;
      host({ t: 'wake', id: id, ms: Math.round(ms) });
    });
  }
  if (window.CS_ANDROID && CS.fileIndex) CS.fileIndex.wait = wait;

  /* the phone has no second player to read a file's subtitle track with: it goes through the file's index (mkvindex.js), slowly */
  function readOnPhone(me) {
    if (!window.CS_ANDROID || !CS.mkvIndex || !CS.linefit || me.refStarted) return;
    me.refStarted = true;
    var alive = function () { return P === me; }, t0 = Date.now();
    wait(20000).then(function () { /* the video opens first, and a source left at once costs no reads */
      if (!alive()) return;
      CS.mkvIndex.read(hostRead, alive, function (t) { CS.streams.remember(me.stream, t); }).then(function (out) {
        if (!alive()) return;
        CS.log('file track read', out ? out.lines.length + ' lines, ' + out.requests + ' reads, ' + Math.round((Date.now() - t0) / 1000) + 's' : 'not possible for this file');
        if (out) { me.ref = out.lines; fitSent(me); }
      }).catch(function (e) { if (alive()) CS.log('file track not read', e.message || e.name); });
    });
  }

  /* ---------- «من داخل الملف»: the file's own translation (as on the TV: player.js, findOwn) ---------- */
  /* The whole Arabic translation many files hold, made for this very copy: read from the file in small pieces from the viewer's place on,
     put right when it runs off (fileindex.js settle), and put on by itself. The window gets it as one more subtitle, again with more
     lines only when those it has run short: each time mpv takes the subtitle anew */
  function findOwn(me, index) {
    var FI = CS.fileIndex;
    if (P !== me || me.own || !FI.ownTrack) return;
    me.own = {};
    ['ar', 'en'].forEach(function (l) {
      var t = FI.ownTrack(index, l), s = t && CS.subs.ownRow(l);
      if (t) { me.own[l] = { s: s, track: t, index: index, key: 'own-' + l, lang: l }; CS.log('own subtitle in the file', l, t.codec, t.cues.length + ' lines', t.name || ''); }
    });
    startOwn(me);
    offerMore(me);
  }
  /* the one to put on by itself: English when that is the viewer's language, else Arabic */
  function ownWanted(me) {
    if (!me.own || !CS.settings.subAuto || me.subChosen) return null;
    var en = CS.settings.subLang === 'en', o = en ? me.own.en : me.own.ar;
    if (en && !o && me.found && !me.enMode) o = me.own.ar; /* no English anywhere */
    return o && !o.failed ? o : null;
  }
  function startOwn(me) { var o = ownWanted(me); if (o) openOwn(me, o); }
  function openOwn(me, o, asked) {
    var alive = function () { return P === me; }, title = subTitle(o.s, 0) + ' · تطابق 100%';
    var send = function (cues, to) {
      var again = o.sent && !asked;
      host({ t: again ? 'sub-fit' : 'sub', key: o.key, text: toSrt(cues), title: title, lang: o.lang === 'en' ? 'eng' : 'ara', rank: again ? undefined : asked ? 3 : ownWanted(me) === o ? 2 : 0 });
      if (!o.sent) CS.log('own subtitle on', cues.length + ' lines', asked ? 'chosen' : '');
      asked = false;
      o.sent = true;
      o.from = me.pos;
      o.to = to;
    };
    if (asked && o.failed) o.failed = false;
    if (o.run) { if (asked) { if (o.cues) send(o.cues, o.to); else o.asked = true; } return; }
    var t0 = Date.now();
    o.run = CS.subs.readOwn(o.index, o.track, {
      read: hostRead, alive: alive, every: 2000,
      hold: function () { return me.subOn !== undefined && me.subOn !== o.key && ownWanted(me) !== o && !o.asked; }, /* another one is on, or none */
      from: function () { return me.pos || 0; },
      got: function (cues, ahead) {
        if (!alive()) return;
        o.cues = cues;
        var to = ahead === Infinity ? Infinity : me.pos + ahead;
        if (!o.sent || o.back) { if (ahead < 20) return; }
        else if (o.to === Infinity) return;
        else if (to !== Infinity && ((me.pos >= o.from - 2 && me.pos + 45 < o.to) || ahead < 5 || (me.pos >= o.from - 2 && to < o.to + 5))) return; /* the window has enough, or there is nothing new for it */
        if (o.asked) { asked = true; o.asked = false; }
        send(cues, to);
        if (o.back) { o.back = false; if (ownWanted(me) === o) host({ t: 'sub-best', key: o.key }); }
      }
    });
    o.run.done.then(function (whole) {
      if (!alive()) return;
      CS.log('own subtitle', whole ? 'read whole' : 'not read whole', (o.cues || []).length + ' of ' + o.track.cues.length + ' lines', Math.round((Date.now() - t0) / 1000) + 's');
      if (whole) return;
      /* refused for some minutes, or not where the index says: the best downloaded one takes its place meanwhile */
      var was = ownWanted(me) === o;
      o.failed = true;
      o.run = null;
      o.back = !!o.sent; /* on again once more of it can be read */
      var shut = CS.fileIndex.shutFor();
      if (shut && (o.tries = (o.tries || 0) + 1) <= 3) wait(shut + 5000).then(function () { if (alive() && o.failed) { o.failed = false; openOwn(me, o); } });
      if (me.bestKey && arabicPicks(me)) host({ t: 'sub-best', key: me.bestKey });
      else if (was) host({ t: 'sub-inner', lang: o.lang === 'en' ? 'eng' : 'ara' }); /* nothing else: the track as it is in the file */
    });
  }

  /* ---------- the rest of the list ---------- */
  /* The sites often have dozens for a known film. The first few are fetched and fitted as the video opens; the others stand in the window's
     list by name, and one chosen is fetched and fitted then (sub-ask). A window older than 0.2.81 shows only the first few, as before */
  function offerMore(me) {
    var rows = [], own = me.own || {};
    ['ar', 'en'].forEach(function (l) { if (own[l] && own[l] !== ownWanted(me)) rows.push({ key: own[l].key, title: subTitle(own[l].s, 0), lang: l === 'en' ? 'eng' : 'ara', own: own[l] }); });
    rows = rows.concat(me.later || []);
    me.more = {};
    rows.forEach(function (r) { me.more[r.key] = r; });
    host({ t: 'sub-more', rows: rows.map(function (r) { return { key: r.key, title: r.title, lang: r.lang, from: subFrom(r.s) }; }) });
  }
  function askedFor(me, key) {
    var r = me.more && me.more[key];
    if (!r) return;
    if (r.own) { openOwn(me, r.own, true); return; }
    CS.subs.load(r.s.url).then(function (cues) {
      if (P !== me) return;
      if (!cues.length) throw new Error('empty');
      r.title = subTitle(r.s, +(/\d+/.exec(r.title) || [1])[0] - 1); /* its translator, now that its text is here */
      var f = me.fileRef ? CS.subs.fitOne(cues, me.fileRef) : { cues: cues, share: null };
      CS.log('subtitle chosen', r.title, f.share == null ? '' : Math.round(f.before * 100) + '% -> ' + Math.round(f.share * 100) + '%');
      host({ t: 'sub', key: r.key, text: toSrt(f.cues), title: r.title + (f.share == null ? '' : ' · ' + CS.subs.matchText(f.share, f.part)), from: subFrom(r.s), lang: r.lang, rank: 3 });
      /* no times from the index: by the track the window reads, once it is there */
      if (f.share == null) { (me.sent = me.sent || []).push({ key: r.key, cues: cues, title: r.title, s: r.s, en: r.lang === 'eng' }); if (me.ref) fitSent(me); }
    }).catch(function (e) {
      if (P !== me) return;
      CS.log('subtitle failed', String(r.s.id).slice(0, 40), e.message || e.name);
      host({ t: 'sub-failed', key: r.key });
      CS.toast('هالترجمة ما اشتغلت، جرّب غيرها');
    });
  }

  /* As on the TV (player.js, fitByIndex): the file's own index gives the time of every subtitle line in a handful of small reads,
     an English subtitle standing on those times lends its words, and each Arabic subtitle is fitted to that here. On Windows the
     second mpv's reading of the file's track waits meanwhile (ref-hold) and goes on only if the index gave nothing; the phone
     reads the track its older way then */
  function fitFromIndex(me) {
    if (me.indexAsked) return;
    me.indexAsked = true;
    var FI = CS.fileIndex, L = CS.linefit, win = !window.CS_ANDROID;
    var alive = function () { return P === me; }, t0 = Date.now();
    var fallback = function (why) {
      CS.log('index timing', why);
      if (!alive()) return;
      if (win) host({ t: 'ref-hold', on: false }); else readOnPhone(me);
      /* the file server had shut its door (a refusal just before): asked again once it opens */
      var shut = FI ? FI.shutFor() : 0;
      if (shut && (me.indexAgain = (me.indexAgain || 0) + 1) <= 2) wait(shut + 5000).then(function () { if (alive()) { me.indexAsked = false; fitFromIndex(me); } });
    };
    if (!FI || !L || !L.align || (!me.stream.download && !CS.streams.playUrl(me.stream))) { fallback('not for this video'); return; }
    if (win) host({ t: 'ref-hold', on: true });
    wait(1500).then(function () { /* the video opens first, and a source left at once costs no reads */
      if (!alive()) return;
      hostRead.size = 0;
      FI.readIndex(hostRead, alive).then(function (index) {
        if (!alive() || !index) return null;
        findOwn(me, index);
        return CS.subs.reference(index, me.meta.type, me.video.id, me.stream.file, alive);
      }).then(function (r) {
        if (!alive()) return;
        if (r || !FI.shutFor()) CS.streams.fitKnown(me.stream, !!r); /* for the automatic choice next time (streams.js) */
        if (!r) { fallback(FI.shutFor() ? 'refused by the file server for now' : 'nothing in this file\'s index'); return; }
        CS.log('index timing ready', (Date.now() - t0) + 'ms');
        if (win) host({ t: 'ref-hold', on: true }); /* (still held: the second mpv is not needed) */
        me.fileRef = r;
        me.ref = r.ref;
        if (me.indexAgain) { (me.sent || []).forEach(function (x) { x.tried = false; }); me.bestShare = 0; me.bestTold = null; } /* fitted by something else meanwhile */
        fitSent(me);
      }).catch(function (e) { fallback('failed: ' + (e && (e.message || e.name))); });
    });
  }

  /* each Arabic subtitle not fitted yet, one at a time with the page free between them: paired line by line with the file's
     own track. The one that pairs best takes over. One that pairs too little stays as it came. */
  function fitSent(me) {
    if (me.fitting) { me.fitAgain = true; return; }
    me.fitting = true;
    /* (the best is told once, when all are done: the words on the screen change once) */
    (CS.linefit ? Promise.resolve(CS.linefit) : Promise.reject(new Error('no linefit'))).then(function (L) {
      var next = function () {
        if (P !== me) return;
        var one = (me.sent || []).filter(function (x) { return !x.tried; })[0];
        if (!one) {
          me.fitting = false;
          if (me.fitAgain) { me.fitAgain = false; fitSent(me); return; }
          if (me.bestKey && me.bestKey !== me.bestTold && !(me.own && me.own.ar && ownWanted(me) === me.own.ar)) { /* the file's own comes before them all */
            me.bestTold = me.bestKey;
            if (arabicPicks(me)) host({ t: 'sub-best', key: me.bestKey });
            if (!me.fitTold) { me.fitTold = true; CS.toast('ضبطنا الترجمة على ملف الحلقة'); }
          }
          return;
        }
        one.tried = true;
        try {
          var raw = one.cues.map(function (c) { return { start: c.start * 1000, end: c.end * 1000, text: c.lines.join('\n') }; });
          if (me.own && me.own.ar && me.own.ar.run && !one.en) me.own.ar.run.twin(one.cues); /* a copy of the file's own text saves the reading */
          if (one.en || CS.subs.reallyArabic(one.cues)) {
            var f, share, known = me.fileRef; /* from the file's index: as on the TV (subs.js fitOne). One that is not brought closer stays as it came, its match shown all the same */
            if (known) {
              f = CS.subs.fitOne(one.cues, known);
              share = f.worth;
              CS.log('line fit', one.title, Math.round(f.before * 100) + '% -> ' + Math.round(f.after * 100) + '%', f.moved ? '' : '(as it came)', f.part ? 'only ' + Math.round(f.cover * 100) + '% of the speech' : '');
              host({ t: 'sub-fit', key: one.key, text: toSrt(f.cues), title: one.title + ' · ' + CS.subs.matchText(f.share, f.part) });
            } else {
              f = L.fitToFile(raw, me.ref);
              share = f.snapped ? CS.subs.share(f.cues, me.ref) : 0;
              CS.log('line fit', one.title, f.snapped ? Math.round(share * 100) + '% on the file' : 'too little paired');
              if (f.snapped) host({ t: 'sub-fit', key: one.key, text: toSrt(f.cues.map(function (c) { return { start: c.start / 1000, end: c.end / 1000, lines: c.text.split('\n') }; })), title: one.title + ' · تطابق ' + Math.round(share * 100) + '%' });
            }
            if (share > (me.bestShare || 0) && !one.en) { me.bestShare = share; me.bestKey = one.key; }
          } else {
            CS.log('line fit', one.title, 'not really Arabic');
            host({ t: 'sub-fit', key: one.key, text: toSrt(one.cues), title: one.title + ' · مو عربية' });
          }
        } catch (e) { CS.log('line fit failed', one.title, e.message || e.name); }
        wait(30).then(next);
      };
      next();
    }).catch(function (e) { me.fitting = false; CS.log('line fit not available', e.message || e.name); });
  }

  /* The list came short of a site that did not answer: asked once more. The first two of what it has are sent and fitted (a closer one takes
     over by itself), the rest join the list */
  function askAgain(me, g, had) {
    CS.session.lateSubs(me.meta, me.video, me.stream, g, function (ms) { return wait(ms).then(function () { return P === me; }); }, function (rows) {
      if (P !== me) return;
      var first = had, now = CS.subs.free(rows).slice(0, 2), title = function (s) { return subTitle(s, first + rows.indexOf(s)); };
      had += rows.length;
      me.later = rows.filter(function (s) { return now.indexOf(s) < 0; }).reduce(function (l, s) { return l.concat({ key: 'm' + (++subKeys), s: s, title: title(s), lang: 'ara' }); }, me.later || []);
      offerMore(me);
      CS.pool(now, 1, function (s) {
        return CS.subs.load(s.url).then(function (cues) {
          if (P !== me || !cues.length) return;
          var one = { key: 'k' + (++subKeys), cues: cues, title: title(s), s: s };
          host({ t: 'sub', key: one.key, text: toSrt(cues), title: one.title, from: subFrom(s), rank: !first && arabicPicks(me) ? 1 : 0 });
          CS.log('subtitle sent', one.title, cues.length + ' lines', 'late');
          (me.sent = me.sent || []).push(one);
          if (me.ref) fitSent(me);
        }, function (e) { CS.log('subtitle failed', String(s.id).slice(0, 40), e.message || e.name); });
      });
    });
  }

  /* Arabic subtitles: the one fitted to the file comes first and is waited for, the others are there to choose with J. With no
     fitted one, or when it takes long, the first good one is shown instead */
  function loadSubs(me) {
    fitFromIndex(me); /* the file's own translation and times, beside the sites' */
    CS.session.findSubs(me.meta, me.video, me.stream).then(function (g) {
      if (P !== me) return;
      var plain = g.plain.concat(g.others), open = Math.max(1, Math.min(6, CS.subs.free(plain).length)); /* so many are fetched by themselves */
      me.found = true;
      /* English (the owner, 2026-11-27: a friend watches with it): the first two go in the window's list too, «إنجليزية 1 — …». With
         «لغة الترجمة» on English they go first and the first is put on; no Arabic one is put on by itself then (arabicPicks) */
      var en = (g.english || []).slice(0, 2), enOn = false;
      me.enMode = CS.settings.subLang === 'en' && en.length > 0;
      me.later = plain.slice(open).map(function (s, i) { return { key: 'm' + (++subKeys), s: s, title: subTitle(s, i + open), lang: 'ara' }; })
        .concat((g.english || []).slice(2).map(function (s, i) { return { key: 'm' + (++subKeys), s: s, title: subTitle(s, i + 2), lang: 'eng' }; }));
      startOwn(me); /* (in English with none found, the Arabic inside the file) */
      offerMore(me);
      if (g.short) askAgain(me, g, plain.length);
      /* whose the waiting ones are (makers.js), once the video is well under way; the window's list gets the names as they come */
      setTimeout(function () {
        if (P !== me) return;
        CS.makers.fill((me.later || []).filter(function (r) { return r.lang === 'ara'; }).map(function (r) { return r.s; }), function () { return P === me; }, function (s) {
          me.later.forEach(function (r) { if (r.s === s) r.title = subTitle(s, +(/\d+/.exec(r.title) || [1])[0] - 1); });
          offerMore(me);
        });
      }, 30000);
      var english = function () {
        return CS.pool(en, 1, function (s) {
          var i = en.indexOf(s);
          return CS.subs.load(s.url).then(function (cues) {
            if (P !== me || !cues.length) return;
            var pick = me.enMode && !enOn && CS.settings.subAuto;
            if (pick) enOn = true;
            var one = { key: 'k' + (++subKeys), cues: cues, title: subTitle(s, i), s: s, en: true };
            host({ t: 'sub', key: one.key, text: toSrt(cues), title: one.title, from: subFrom(s), lang: 'eng', rank: pick ? 1 : 0 });
            CS.log('english subtitle sent', subTitle(s, i), cues.length + ' lines', pick ? 'put on' : '');
            (me.sent = me.sent || []).push(one); /* fitted to the file's times as the Arabic ones are */
            if (me.ref) fitSent(me);
          }, function (e) { CS.log('english subtitle failed', String(s.id).slice(0, 40), e.message || e.name); });
        });
      };
      var enFirst = me.enMode ? english() : Promise.resolve();
      if (!plain.length && !g.fitted.length) {
        if (en.length && !me.enMode) english();
        /* said once the file itself is known to hold none */
        setTimeout(function () {
          if (P !== me || me.enMode || (me.own && me.own.ar)) return;
          me.noneText = en.length || (me.own && me.own.en) ? 'ما فيه ترجمة عربية لهالحلقة — فيه إنجليزية في قائمة الترجمة' : 'ما فيه ترجمة عربية لهالحلقة';
          /* the file may still hold Arabic the player itself can show (as pictures, or its index could not be read) */
          if (CS.settings.subAuto) host({ t: 'sub-inner', lang: 'ara' }); else CS.toast(me.noneText);
        }, me.own ? 0 : 6000);
        return;
      }
      var first = plain[0], fit = g.fitted[0], good = [];
      /* rank: 2 = fitted to this file (wins), 1 = the first good one, 0 = only to choose with J */
      var deliver = function (s, i, rank, cues, share) {
        if (P !== me || !cues.length) return false;
        var signs = rank === 1 && open > 1 && CS.subs.poor(cues, s); /* it stays in the list, and the next one is put on */
        if (signs) rank = 0;
        var one = { key: 'k' + (++subKeys), cues: cues, title: subTitle(s, i) + (share ? ' · تطابق ' + Math.round(share * 100) + '%' : ''), s: s };
        host({ t: 'sub', key: one.key, text: toSrt(cues), title: one.title, from: subFrom(s), rank: arabicPicks(me) ? rank : 0 });
        CS.log('subtitle sent', subTitle(s, i), cues.length + ' lines', 'rank ' + rank);
        /* the one fitted on the owner's PC is exact already */
        if (rank < 2) {
          good[i] = one.key;
          (me.sent = me.sent || []).push(one);
          if (me.ref) fitSent(me);
        }
        return !signs;
      };
      var send = function (s, i, rank) {
        return CS.subs.load(s.url).then(function (cues) { return deliver(s, i, rank, cues); },
          function (e) { CS.log('subtitle failed', String(s.id).slice(0, 40), e.message || e.name); return false; });
      };
      /* all sent as the video opens, and none is selected while the fitted one is awaited */
      var chain = enFirst.then(function () { return first ? send(first, 0, fit ? 0 : 1) : false; });
      var loaded = chain.then(function (ok) {
        /* the first did not work: select the next one that does */
        var rest = plain.slice(1, open);
        var pickedYet = ok || !!fit;
        return CS.pool(rest, 2, function (s) {
          var idx = plain.indexOf(s);
          return send(s, idx, pickedYet ? 0 : 1).then(function (done) { if (done) pickedYet = true; });
        });
      });
      if (!me.enMode) loaded.then(english); /* after the Arabic ones, at the end of the list */
      if (!fit) { fitFromIndex(me); return; }
      var standIn = false, fitOn = false;
      var showStandIn = function (say) {
        if (standIn) return;
        standIn = true;
        loaded.then(function () {
          var key = good.filter(Boolean)[0];
          if (P !== me || fitOn || !key || !arabicPicks(me)) return;
          host({ t: 'sub-best', key: key });
          if (say) CS.toast('الضبط طوّل، نعرض ترجمة مؤقتة لين يخلص');
        });
      };
      CS.subs.waitFitted(fit.url, function () { return P === me; }, {
        ready: function (cues) {
          fitOn = true;
          /* the others are fitted by the PC too, each with its match share. The fitted one goes in right after; a slow one still arrives later */
          var fitShare = 0;
          var all = loaded.then(function () {
            var sentNow = (me.sent || []).slice();
            return CS.subs.fitAll(fit, [fit].concat(sentNow.map(function (o) { return o.s; })), function () { return P === me; }, function (s, r) {
              if (s === fit) { fitShare = r.share; return; }
              var one = sentNow.filter(function (o) { return o.s === s; })[0];
              if (!one || !r.cues.length) return;
              one.tried = true; /* no need to fit it here again */
              host({ t: 'sub-fit', key: one.key, text: toSrt(r.cues), title: one.title + (r.share == null ? '' : ' · تطابق ' + Math.round(r.share * 100) + '%') });
            });
          });
          Promise.race([all, CS.sleep(4000)]).then(function () {
            if (deliver(fit, 0, 2, cues, fitShare)) CS.toast('ضبطنا الترجمة على ملف الحلقة');
          });
        },
        slow: function () { showStandIn(true); },
        gone: function () { showStandIn(false); fitFromIndex(me); }
      });
    });
  }

  /* a downloaded video brings its subtitles with it, and they are fitted to the file like any others; one saved without
     any looks for them on the internet */
  function loadSavedSubs(me) {
    var d = CS.downloads.byId(me.stream.download);
    var saved = d ? d.subs : [];
    if (!saved.length) { loadSubs(me); return; }
    var fitted = saved.some(function (s) { return s.rank >= 2; });
    CS.pool(saved, 2, function (s) {
      return CS.downloads.readSub(s.url).then(function (cues) {
        if (P !== me || !cues.length) return;
        var one = { key: 'k' + (++subKeys), cues: cues, title: s.title };
        host({ t: 'sub', key: one.key, text: toSrt(cues), title: one.title, rank: CS.settings.subAuto ? s.rank : 0 });
        if (s.rank < 2) {
          (me.sent = me.sent || []).push(one);
          if (me.ref) fitSent(me);
        }
      });
    }).then(function () { if (!fitted) fitFromIndex(me); }); /* (a file on the phone itself: its reads cost nothing) */
  }

  function downloadedNext(nv) { return CS.downloads ? CS.downloads.ready(nv.id) : null; }
  /* the PC bar's count after the episode's code: « · 4/7» (numbers only: the window's bar does not order Arabic mixed with them) */
  function pcCount(meta, video) {
    var p = CS.episodes && CS.episodes.placeOf(meta, video);
    return p ? ' · ' + p.n + '/' + p.of : '';
  }
  /* «الحلقات» (episodes.js): any episode of the title, downloaded or from a source like the one playing; none like it: its sources */
  function playEpisode(vid) {
    if (!P || P.ended || !vid || vid.id === P.video.id || (CS.together && CS.together.locked())) return;
    var me = P, meta = P.meta, prev = P.stream;
    save(true);
    var kept = downloadedNext(vid);
    if (kept) { play(meta, vid, CS.downloads.stream(kept), {}); return; }
    CS.toast(CS.epLabel(vid.season, vid.episode) + '…', 2500);
    CS.session.nextSource(meta, vid, prev).then(function (r) {
      if (P !== me) return;
      if (r.pick) return play(meta, vid, r.pick, {});
      CS.toast('ما لقينا مصدر مثل اللي شغّال — اختر واحد', 4000);
      me.thenSources = vid; /* opened once the window has closed its player (mpv-closed) */
      host({ t: 'stop' });
    });
  }

  function save(force) {
    if (!P || !P.dur || P.live || P.ended) return Promise.resolve(); /* a live match keeps no place */
    var played = P.paused || !lastPos ? 0 : Math.max(0, Math.min(15, P.pos - lastPos));
    lastPos = P.pos;
    var p = CS.lib.progress(P.meta, P.video.id, P.pos, P.dur, played);
    return force ? p.then(CS.lib.flush) : p;
  }

  function prepareNext() {
    if (!P || !P.next || P.nextPrep || downloadedNext(P.next)) return;
    var me = P;
    P.nextPrep = CS.session.nextSource(P.meta, P.next, me.stream);
  }

  /* once per episode: the end of the file and the N key can both ask for it */
  function playNext() {
    if (!P || !P.next || P.ended) return;
    var me = P, meta = P.meta, nv = P.next, prev = P.stream, prep = P.nextPrep || Promise.resolve(null);
    P.ended = true;
    CS.lib.finished(meta, P.video.id, nv.id);
    CS.toast('الحلقة التالية: ' + CS.epLabel(nv.season, nv.episode));
    var kept = downloadedNext(nv);
    if (kept) { play(meta, nv, CS.downloads.stream(kept), {}); return; }
    /* the viewer may leave the video while the next one's source is looked up: then nothing starts */
    prep.then(function (r) {
      if (P !== me) return;
      if (r && r.pick) return play(meta, nv, r.pick, {});
      return CS.session.nextSource(meta, nv, prev).then(function (r2) {
        if (P !== me) return;
        if (!r2.pick) { CS.toast('ما فيه مصدر للحلقة التالية'); host({ t: 'stop' }); return; }
        return play(meta, nv, r2.pick, {});
      });
    }).catch(function (e) {
      CS.log('next episode not started', e && e.message);
      if (P === me) { CS.toast('ما فيه مصدر للحلقة التالية'); host({ t: 'stop' }); }
    });
  }

  function backToScreens() {
    /* the second click of a double click on the bar's «رجوع» lands on the screens: it presses nothing */
    var root = document.documentElement;
    root.style.pointerEvents = 'none';
    setTimeout(function () { root.style.pointerEvents = ''; }, 450);
    var t = CS.nav.top();
    if (t && t.shown) t.shown();
    CS.nav.refocus();
  }

  /* The audio languages wanted for a title (session.js, audioWanted), in the forms files write them (en,eng): the player takes
     the first such track as the file opens. '' while the title's own language is still being asked: audioKnown() sees to it */
  function alangOf(meta) {
    var w = CS.session.audioWantedNow(meta);
    return w ? w.list.map(function (c) { return CS.streams.langForms(c).join(','); }).join(',') : '';
  }
  /* The player has opened the file and names its audio tracks ({id, lang}; on: the one playing). The track in a wanted language
     goes on when the file started on another (a file from a Russian pack starts on its dubs, the original after them), and a file
     with none of them, though each track names its language, gives way to the next source the automatic choice left waiting */
  function audioKnown(me, tracks, on) {
    CS.session.audioWanted(me.meta).then(function (w) {
      if (P !== me) return;
      me.wantAudio = w;
      var langs = tracks.map(function (t) { return t.lang || ''; });
      var k = CS.session.audioPick(w, langs, tracks.findIndex(function (t) { return String(t.id) === String(on); }));
      if (k >= 0) {
        var c = CS.streams.langCode(langs[k]);
        host({ t: 'audio-pick', id: String(tracks[k].id) });
        CS.log('audio track', tracks[k].id, langs[k], 'wanted', w.list.join('/'));
        CS.toast('الصوت: ' + CS.streams.langName(c) + (c === w.orig ? ' (لغة العمل الأصلية)' : ''), 3500);
      }
      if (CS.session.wrongAudio(me, langs)) {
        CS.toast('هالمصدر ما فيه صوت ' + CS.streams.langName(w.list[0]) + ' — نجرّب اللي بعده', 4500);
        play(me.meta, me.video, me.alternates[0], { resume: me.pos, alternates: me.alternates.slice(1), hopped: true });
      }
    });
  }
  /* the auto pick tried several equal sources: one that never opened gives way to the next, quietly */
  function nextSource(me, why) {
    if (!me.alternates || !me.alternates.length) return false;
    var next = me.alternates[0];
    CS.log('source did not start (' + why + '), trying the next', next.addonName, (next.file || '').slice(0, 60));
    CS.toast('المصدر ما اشتغل — نجرّب اللي بعده', 3000);
    play(me.meta, me.video, next, { resume: me.pos, alternates: me.alternates.slice(1) });
    return true;
  }
  function play(meta, video, stream, opts) {
    opts = opts || {};
    var url = stream.download ? '' : CS.streams.playUrl(stream);
    if (!url && !stream.download) { CS.toast(stream.needsServer ? 'هالمصدر يبي Stremio شغّال في جهازك' : 'هالمصدر ما له رابط'); return Promise.resolve(); }
    var live = CS.addons.isLive(meta.type); /* a live match or channel: from now, never from a kept place, and none kept */
    var resume = live ? 0 : opts.resume;
    if (resume == null) {
      var rp = CS.lib.resumePoint(meta.id);
      if (rp && rp.videoId === video.id && rp.offset > 5) resume = rp.offset;
    }
    P = { meta: meta, video: video, stream: stream, live: live, next: CS.session.nextVideo(meta, video), pos: resume || 0, dur: 0, paused: false, t0: performance.now(), loaded: false, retried: !!opts.retried, alternates: opts.alternates || null,
      hopped: !!opts.hopped /* this one took the place of a source with no track in the wanted language */ };
    var me = P;
    var more = me.alternates && me.alternates.length;
    /* «المباراة» (matchplay.js, the other chat's): it follows a live match while it plays here too, though the page is hidden;
       it tells the window what to draw (match-alert, match-score, match-panel). Anything else playing: it stops */
    if (CS.matchplay) { if (live) CS.matchplay.start(meta); else CS.matchplay.stop(); }
    clearTimeout(watchdog);
    watchdog = setTimeout(function () {
      if (P !== me || me.loaded) return;
      P = null;
      host({ t: 'stop' });
      CS.log('video never opened');
      if (nextSource(me, 'no picture after 25 s')) return;
      CS.toast('المصدر ما فتح خلال دقيقة — اختر مصدر ثاني', 6000);
      CS.views.streams(me.meta, me.video, { failed: me.stream });
    }, more ? 25000 : 60000); /* the auto pick has equal ones waiting: no need to wait a whole minute */
    lastPos = 0;
    CS.settings.lastPick[meta.id] = CS.streams.memo(stream);
    CS.saveSettings();
    var st = CS.settings;
    /* «مشاهدة مع صديق» (together.js): the leader with friends in the room, and a friend, start paused and wait for the others */
    var held = !!(CS.together && CS.together.onPlayStart(meta, video, stream, { resume: resume || 0, together: opts.together }));
    var role = CS.together && CS.together.leading() ? 'lead' : opts.together === 'follow' ? 'follow' : '';
    me.together = role;
    syn = { pos: resume || 0, at: performance.now(), paused: held, cache: false, seeking: false, ahead: 0, idle: false };
    host({
      t: 'play', url: url, download: stream.download || '', start: resume || 0, mute: !!opts.mute, alang: alangOf(meta), logo: CS.logoOf ? CS.logoOf(meta) : '',
      together: role, startPaused: held, exact: !!role,
      barTitle: meta.name, hasNext: !!P.next, badges: CS.streams.badges(stream).join('   ·   '),
      /* a series (episodes.js): «الحلقات» and «ملخص الموسم» on the bar. No count drawn apart over the video (epCount, read by 0.2.58's
         window and drawn while its bar was down): it is in barSub now */
      episodes: !!(CS.episodes && CS.episodes.has(meta)), epCount: '',
      /* a series' place, seen only with the bar (the owner, 2026-11-25: not all the time): the phone's bar says «الموسم 1 · الحلقة 4 من 7»
         (episodes.js); the PC's keeps its code with the count after it, «S01E04 · 4/7» */
      barSub: meta.type === 'series' ? (window.CS_ANDROID ? (CS.episodes ? CS.episodes.label(meta, video) : CS.epLabel(video.season, video.episode)) : CS.epCode(video.season, video.episode) + pcCount(meta, video)) + (video.title ? ' · ' + video.title : '') : live ? CS.matchWhen(meta.releaseInfo) : (meta.releaseInfo || ''),
      title: meta.name + (meta.type === 'series' ? ' · ' + CS.epCode(video.season, video.episode) + (video.title ? ' · ' + video.title : '') : ''),
      subDelay: (st.subOffsets[meta.id] || 0) / 1000, seekStep: st.seekStep || 10, speedup: st.seekSpeedup !== false,
      style: { size: st.subSize, color: st.subColor, style: st.subStyle, lift: st.subLift, scale: st.subScale }
    });
    CS.nav.drop('streams');
    CS.log('play', meta.id, video.id, stream.addonName, (stream.file || '').slice(0, 80));
    if (stream.download) loadSavedSubs(P); else if (!live) loadSubs(P); /* a live match has no subtitles to look for */
    return Promise.resolve();
  }

  window.chrome.webview.addEventListener('message', function (e) {
    var m = e.data || {};
    if (m.t === 'host-log') { CS.log(m.text); return; }
    if (m.t === 'sub-view') { CS.settings.subScale = m.scale; CS.settings.subLift = m.lift; CS.saveSettings(); return; } /* the subtitle panel */
    if (m.t === 'host-toast') { CS.toast(m.text, 7000); return; }
    /* the phone: an update is here, and installing it is one touch away */
    /* Windows and the phone: an update is downloaded and checked; the bar stays until «حدّث الآن» (which installs it now) */
    if (m.t === 'update-ready') { CS.updateBar.show(m.version, function () { host({ t: 'check-update' }); }); return; }
    if (m.t === 'update-progress') { CS.updateBar.progress(m.version, m.pct, m.mb); return; } /* Windows: the whole program on its way */
    if (m.t === 'host-error') {
      CS.log('window error', m.error);
      if (P && !P.loaded) { P = null; clearTimeout(watchdog); }
      CS.toast(m.error, 8000);
      return;
    }
    if (m.t === 'mpv-loaded') {
      if (P) { P.loaded = true; clearTimeout(watchdog); }
      if (P) CS.log('file opened', Math.round(performance.now() - P.t0) + 'ms', 'duration ' + Math.round(m.dur) + 's', 'vo ' + m.vo, 'hwdec ' + m.hwdec);
      if (P && CS.together && !P.replay) CS.together.onLoaded();
      /* «تخطي الملخص والمقدمة» (skips.js): the times go to the window, which shows the button and skips (MainForm.SkipTick) */
      if (P && CS.skips) {
        var me = P;
        CS.skips.find(me.meta, me.video, +m.dur).then(function (list) {
          if (P !== me || !list.length) return;
          host({ t: 'skips', auto: !!CS.settings.skipAuto, list: list.map(function (s) { return { kind: s.kind, start: s.start, end: s.end, sure: s.sure, label: CS.skips.name(s), from: s.from }; }) });
        }, function () { /* no button */ });
      }
      return;
    }
    /* «مشاهدة مع صديق»: where the video is, ten times a second (a time from the window is on its clock: ms since 1970) */
    if (m.t === 'sync') {
      var tnow = performance.now();
      syn.pos = +m.pos || 0;
      syn.at = tnow - (Date.now() - (+m.at || Date.now()));
      syn.paused = !!m.paused;
      syn.cache = !!m.cache;
      syn.seeking = !!m.seeking || tnow - (syn.seekAt || 0) < 250; /* a jump just asked for may not have begun yet */
      syn.ahead = +m.ahead || 0;
      syn.idle = !!m.idle;
      syn.mbps = m.mbps != null ? +m.mbps : -1; /* how fast ⚡ gets the pieces (Speeder.cs Mbps), for a room's leader */
      syn.net = m.net || ''; /* what went wrong with TorBox in the last minute, if anything (Speeder.cs Trouble) */
      syn.dl = m.dl || ''; /* the loading as it is: MB in the last 10 s, asks out, mpv's wait (Speeder.cs State) */
      return;
    }
    if (m.t === 'together-play') { if (!(CS.together && CS.together.userAct('play'))) CS.player.sync.play(); return; }
    if (m.t === 'together-act') { if (CS.together) CS.together.userAct(m.a); return; }
    if (m.t === 'mpv') {
      if (!P) return;
      P.pos = m.pos; P.dur = m.dur; P.paused = m.paused;
      if (P.dur && !P.savedAt) P.savedAt = Date.now();
      if (Date.now() - (P.savedAt || 0) > 10000) { P.savedAt = Date.now(); save(false); }
      if (P.next && P.dur && P.pos / P.dur > 0.8) prepareNext();
      return;
    }
    if (m.t === 'ref-lines') { if (P) { P.ref = m.lines; fitSent(P); } return; }
    /* the subtitle on now, by its key ('' : none, or a track the window shows by itself), and whether the viewer chose it */
    if (m.t === 'sub-on') { if (P) { P.subOn = m.key || ''; P.subChosen = !!m.chosen; } return; }
    if (m.t === 'sub-ask') { if (P) askedFor(P, m.key); return; }
    if (m.t === 'sub-inner') { if (P && !m.ok && P.noneText) CS.toast(P.noneText); return; }
    if (m.t === 'audio-tracks') { if (P) audioKnown(P, m.tracks || [], m.on); return; }
    if (m.t === 'audio-chosen') { if (P) CS.session.audioChosen(P.meta, m.lang); return; }
    if (m.t === 'src-probe-r') {
      var pw = probes[m.id];
      if (!pw) return;
      delete probes[m.id];
      if (m.status === 206 || m.status === 200) pw.ok(m.ms); else pw.no(new Error('status ' + m.status));
      return;
    }
    if (m.t === 'wake-r') { var up = wakes[m.id]; delete wakes[m.id]; if (up) up(); return; }
    if (m.t === 'range-r') {
      var w = ranges[m.id];
      if (!w) return;
      delete ranges[m.id];
      if (m.status !== 206) {
        var err = new Error('status ' + m.status);
        err.status = m.status;
        err.retryAfter = m.retry;
        w.no(err);
        return;
      }
      if (m.size) hostRead.size = +m.size;
      var bin = atob(m.data), bytes = new Uint8Array(bin.length);
      for (var bi = 0; bi < bin.length; bi++) bytes[bi] = bin.charCodeAt(bi);
      w.ok(bytes);
      return;
    }
    if (m.t === 'match-key') { if (CS.matchplay && CS.matchplay.active()) CS.matchplay.open(); return; }
    /* the centre beside the video (match-panel): the page lays it out in the narrow box while this is on */
    if (m.t === 'match-panel-shown') { document.documentElement.classList.toggle('match-panel', !!m.on); fit(); return; }
    if (m.t === 'mpv-next') { if (!(CS.together && CS.together.locked())) playNext(); return; }
    if (m.t === 'probe') { CS.lastProbe = m; return; }
    if (m.t === 'mpv-end') {
      if (!P) return;
      if (P.replay) {
        var rp = P;
        P = null;
        clearTimeout(watchdog);
        host({ t: 'stop' });
        if (m.reason !== 'eof') { CS.log('replay did not play', m.error); CS.toast('الإعادة ما اشتغلت' + (m.error ? ' (' + m.error + ')' : ''), 5000); }
        if (rp.back) rp.back(); else backToScreens();
        return;
      }
      /* a friend's next episode comes from the leader */
      if (m.reason === 'eof' && CS.together && CS.together.following()) { host({ t: 'osd', text: 'ننتظر صاحب الغرفة…', ms: 60000 }); return; }
      if (m.reason === 'eof') {
        if (P.next && CS.settings.autoNext) { playNext(); return; }
        var done = P;
        if (!done.live) CS.lib.finished(done.meta, done.video.id, done.next ? done.next.id : null);
        else if (CS.matchplay) CS.matchplay.stop();
        P = null;
        host({ t: 'stop' });
        backToScreens();
        return;
      }
      var me = P;
      P = null;
      clearTimeout(watchdog);
      CS.log('video error', m.error);
      /* a friend's copy of the leader's file did not play: said to the leader; no other source stands in for it */
      if (me.together === 'follow' && !(me.loaded && !me.retried && !/libmpv/.test(m.error || ''))) {
        if (CS.together) CS.together.onLeave(true);
        CS.toast('ما اشتغل نفس ملف صاحب الغرفة عندك (' + (m.error || 'خطأ') + ')', 7000);
        return;
      }
        /* it was playing and stopped (network): once more from the same spot before giving up */
      if (me.loaded && !me.retried && !/libmpv/.test(m.error || '')) {
        CS.log('retrying the source from', Math.round(me.pos));
        CS.toast('انقطع الاتصال — نعيد المحاولة…');
        play(me.meta, me.video, me.stream, { resume: me.pos, retried: true, together: me.together === 'follow' ? 'follow' : undefined });
        return;
      }
      /* the player itself is missing or broken: another source will not help, say only why */
      if (me.live && CS.matchplay) CS.matchplay.stop(); /* another source starts it again */
      if (/libmpv/.test(m.error || '')) { CS.toast(m.error, 10000); return; }
      if (!me.loaded && nextSource(me, m.error || 'error')) return;
      CS.toast('المصدر ما اشتغل (' + (m.error || 'خطأ') + ') — اختر مصدر ثاني', 6000);
      CS.views.streams(me.meta, me.video, { failed: me.stream });
      return;
    }
    if (m.t === 'mpv-closed' || m.t === 'app-closing') {
      var me2 = P;
      var after = function () { if (m.t === 'app-closing') host({ t: 'exit' }); };
      if (!me2) { CS.lib.flush().then(after, after); return; }
      P = null;
      /* a replay left with Back: nothing to keep, nothing to come back into; whoever asked for it goes on */
      if (me2.replay) {
        after();
        if (m.t === 'mpv-closed') { if (me2.back) me2.back(); else backToScreens(); }
        return;
      }
      if (me2.live && CS.matchplay) CS.matchplay.stop();
      if (CS.together) CS.together.onLeave(false);
      lastLeft = { meta: me2.meta, video: me2.video, stream: me2.stream };
      CS.player.leftAt = Date.now();
      if (m.subDelay != null) {
        var ms = Math.round(m.subDelay * 1000);
        if (ms) CS.settings.subOffsets[me2.meta.id] = ms; else delete CS.settings.subOffsets[me2.meta.id];
        CS.saveSettings();
      }
      var dur = m.dur || me2.dur, pos = m.pos || me2.pos;
      var p = me2.live ? Promise.resolve() /* a live match keeps no place */
        : CS.session.isFinished(pos, dur) ? CS.lib.finished(me2.meta, me2.video.id, me2.next ? me2.next.id : null)
        : CS.lib.progress(me2.meta, me2.video.id, pos, dur, me2.paused ? 0 : Math.max(0, Math.min(15, pos - lastPos)));
      p.then(CS.lib.flush).then(after, after);
      /* «المصدر» on the phone's player: this episode's sources, the one just played marked, the next one going on from here */
      if (m.t === 'mpv-closed' && m.sources) CS.views.streams(me2.meta, me2.video, { current: me2.stream, resume: CS.session.isFinished(pos, dur) ? 0 : pos });
      else if (m.t === 'mpv-closed' && me2.thenSources) CS.views.streams(me2.meta, me2.thenSources); /* «الحلقات»: an episode with no source like this one */
      else if (m.t === 'mpv-closed') backToScreens();
    }
  });

  /* the player API the screens use */
  CS.player.play = play;
  CS.player.playEpisode = playEpisode;
  CS.player.playing = function () { return P; };
  CS.player.stop = function () { host({ t: 'stop' }); return Promise.resolve(); };
  /* the mouse's forward button: back into the episode just left, from where it stopped (saved by then) */
  CS.player.resumeLast = function () {
    if (P || !lastLeft) return;
    var l = lastLeft;
    lastLeft = null;
    play(l.meta, l.video, l.stream, {});
  };
  CS.player.flush = function () { return save(true); };
  /* «مشاهدة مع صديق» (together.js): mpv in the window, steered through its messages */
  CS.player.sync = {
    active: function () { return !!P && !!P.loaded; },
    now: function () { return P && P.loaded ? { pos: syn.pos, at: syn.at } : null; },
    paused: function () { return syn.paused; },
    seeking: function () { return syn.seeking; },
    /* ready to start: a second of video loaded past its place, as much as mpv itself waits for after running dry. It was 3 s,
       and a friend on a slow line kept the room waiting after every jump and pause (2026-11-17) */
    ready: function () { return !!P && !!P.loaded && !syn.seeking && (syn.ahead >= 1 || syn.idle); },
    /* seconds loaded past its place (in a friend's reports, for the leader's log) */
    cached: function () { return syn.ahead; },
    /* the file's length (s): a friend on his own copy checks it is the leader's cut */
    dur: function () { return P && P.dur > 0 ? +P.dur : 0; },
    speed: function () { return syn.mbps >= 0 ? syn.mbps : null; },
    trouble: function () { return syn.net || null; },
    loading: function () { return syn.dl || null; },
    buffering: function () { return !syn.paused && (syn.cache || syn.seeking); },
    play: function () { syn.paused = false; host({ t: 'pause-set', on: false }); },
    pause: function () { syn.paused = true; host({ t: 'pause-set', on: true }); },
    seek: function (t) { syn.seeking = true; syn.seekAt = performance.now(); syn.pos = Math.max(0, t); host({ t: 'seek-to', pos: Math.max(0, t) }); },
    setRate: function (r) { host({ t: 'speed', v: r }); },
    open: function (meta, video, stream, opts) { return play(meta, video, stream, opts); },
    stop: function () { host({ t: 'stop' }); return Promise.resolve(); },
    /* a line on the video while the leader waits for a friend (said again before it fades, cleared when done) */
    say: function (text) {
      if (!P || !P.loaded) return;
      if (text) {
        if (text === sayText && performance.now() - sayAt < 3000) return;
        sayText = text; sayAt = performance.now();
        host({ t: 'osd', text: text, ms: 4000 });
      } else if (sayText) { sayText = ''; host({ t: 'osd', text: '', ms: 1 }); }
    },
    /* the room ended: this friend's keys work again */
    unlock: function () { if (P && P.together) { P.together = ''; host({ t: 'together', role: '' }); } }
  };
  /* from the downloads, maybe with no internet: the title's page is taken as last seen, for the next episode and the
     watched marks; without it the video still plays, and the marks wait for the next time it is played from its page */
  /* a goal's replay (replays.js): the clip the window saved from the live match, by its id ({t:'play', replay}). It keeps
     no place and never reaches the library (it is «live»), tells no room, and when it ends, fails or Back leaves it, back()
     is called (to start the live match again) */
  CS.player.playReplay = function (id, title, back) {
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(String(id || ''))) return Promise.resolve(false);
    var name = title || 'إعادة الهدف';
    P = { replay: true, back: typeof back === 'function' ? back : null, meta: { id: 'replay:' + id, type: 'replay', name: name, videos: [] },
      video: { id: 'replay:' + id }, stream: {}, live: true, next: null, pos: 0, dur: 0, paused: false, t0: performance.now(), loaded: false };
    var me = P;
    clearTimeout(watchdog);
    watchdog = setTimeout(function () {
      if (P !== me || me.loaded) return;
      P = null;
      host({ t: 'stop' });
      CS.toast('الإعادة ما فتحت', 4000);
      if (me.back) me.back(); else backToScreens();
    }, 15000);
    host({ t: 'play', replay: id, url: '', start: 0, title: name, barTitle: name, barSub: 'إعادة', badges: '', hasNext: false, together: '', startPaused: false });
    return Promise.resolve(true);
  };
  CS.player.playDownload = function (d) {
    var i = d.info;
    var known = CS.cache.get('meta:' + i.type + ':' + i.metaId);
    return play(known || { id: i.metaId, type: i.type, name: i.name, poster: i.poster, videos: [] }, i.video, CS.downloads.stream(d), {});
  };
})();
