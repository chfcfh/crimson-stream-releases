/*
 * Crimson Stream — Proprietary & Confidential
 * Copyright (c) 2026 محمد. All rights reserved.
 * Unauthorized copying, sharing or use of this file, by any means, is strictly prohibited.
 */
/* Subtitles drawn by the app itself, timed by the video's own clock.
   The TV reports the playing position in steps (and sometimes late); the clock below keeps the most advanced of the recent
   reports and runs it forward with the real time between them, so a line appears on the frame it belongs to — never on a
   late report — and never jumps back to the previous line. */
(function () {
  /* ---------- reading the file ---------- */
  function decode(buf) {
    var b = new Uint8Array(buf);
    if (b[0] === 0xEF && b[1] === 0xBB && b[2] === 0xBF) return rescue(new TextDecoder('utf-8').decode(b.subarray(3)));
    if (b[0] === 0xFF && b[1] === 0xFE) return new TextDecoder('utf-16le').decode(b.subarray(2));
    if (b[0] === 0xFE && b[1] === 0xFF) return new TextDecoder('utf-16be').decode(b.subarray(2));
    if (b.length > 4 && !b[1] && !b[3]) return new TextDecoder('utf-16le').decode(b); /* two bytes a letter, and no mark that says so */
    if (b.length > 4 && !b[0] && !b[2]) return new TextDecoder('utf-16be').decode(b);
    try { return rescue(new TextDecoder('utf-8', { fatal: true }).decode(b)); }
    catch (e) {
      /* a letter cut in half somewhere does not make it another encoding */
      var u = new TextDecoder('utf-8').decode(b);
      return count(u, LETTERS) > 100 * count(u, /\ufffd/g) ? u : new TextDecoder('windows-1256').decode(b);
    }
  }
  var LETTERS = /[\u0621-\u064a]/g;
  function count(t, re) { return (t.match(re) || []).length; }
  /* Arabic whose bytes were read as Western letters on its way and written so («ÓíÏÊí», «Ø³ÙŠØ¯»: 2 of 117 of OpenSubtitles' Arabic
     files, 2026-12-27): each such line goes back to its bytes, read as what they were */
  var WEST = '\u20ac\u0081\u201a\u0192\u201e\u2026\u2020\u2021\u02c6\u2030\u0160\u2039\u0152\u008d\u017d\u008f\u0090\u2018\u2019\u201c\u201d\u2022\u2013\u2014\u02dc\u2122\u0161\u203a\u0153\u009d\u017e\u0178';
  function rescue(t) {
    var west = count(t, /[\u00c0-\u00ff]/g);
    if (west < 100 || west < count(t, LETTERS)) return t;
    var read = function (kind) {
      var ar = 0, az = 0, out = t.split('\n').map(function (l) {
        if (!/[\u00c0-\u00ff]/.test(l) || /[\u0621-\u064a]/.test(l)) return l;
        var b = new Uint8Array(l.length);
        for (var i = 0; i < l.length; i++) {
          var c = l.charCodeAt(i), at = c < 256 ? c : WEST.indexOf(l.charAt(i));
          if (at < 0) return l;
          b[i] = c < 256 ? c : 128 + at;
        }
        try { l = new TextDecoder(kind, { fatal: kind === 'utf-8' }).decode(b); } catch (e) { return l; }
        ar += count(l, LETTERS);
        az += count(l.replace(/^Dialogue:.*?,,|<[^>]*>|\{[^}]*\}/g, ''), /[a-z\u00c0-\u00ff]/gi); /* another language's own accents */
        return l;
      }).join('\n');
      return ar > west * 0.3 && ar > az ? out : '';
    };
    return read('utf-8') || read('windows-1256') || t;
  }

  function ts(s) {
    /* 01:02:03,456 | 02:03.456 | 0:02:03.45 (ASS) */
    var m = /(?:(\d+):)?(\d{1,2}):(\d{1,2})(?:[.,](\d{1,3}))?/.exec(s);
    if (!m) return NaN;
    var frac = m[4] ? +('0.' + m[4]) : 0;
    return (+(m[1] || 0)) * 3600 + (+m[2]) * 60 + (+m[3]) + frac;
  }

  function clean(t) {
    return t.replace(/\{[^}]*\}/g, '').replace(/<\/?(i|b|u|font|span|c)[^>]*>/gi, '').replace(/\\N|\\n/g, '\n').replace(/\\h/g, ' ')
      .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
      .split('\n').map(function (l) { return l.trim(); }).filter(Boolean).join('\n');
  }

  /* A fansub's file is drawn as much as written: its songs letter by letter, its signs picture by picture and in layers. One episode of One
     Piece has 14 thousand such lines, up to 428 of them at once for two minutes (2026-12-27), and here, where lines are only read, they
     covered the translation. Kept is what is read: no drawings, nothing a template drew (its lines carry the effect «fx»), and in an
     Arabic file no style without a word of Arabic (the song in Japanese). Our add-on reads its files the same way */
  function parseAss(text) {
    var out = [], at = null, n = 0, inEvents = false, arabic = {}, many = 0;
    text.split(/\r?\n/).forEach(function (line) {
      if (/^\[events\]/i.test(line)) { inEvents = true; return; }
      if (/^\[/.test(line)) { inEvents = false; return; }
      if (!inEvents) return;
      if (/^format:/i.test(line)) {
        at = {};
        line.slice(7).split(',').forEach(function (x, i, all) { at[x.trim().toLowerCase()] = i; n = all.length; });
        return;
      }
      if (!/^dialogue:/i.test(line) || !at) return;
      var rest = line.slice(9), f = rest.split(',', n - 1), cut = n - 1; /* the words come last, commas and all */
      if (f.length < n - 1 || /^\s*fx\s*$/i.test(f[at.effect] || '')) return;
      f.forEach(function (x) { cut += x.length; });
      var words = rest.slice(cut);
      if (/\\p[1-9]/.test(words)) return; /* drawings */
      var t = clean(words), style = '$' + f[at.style];
      if (!t) return;
      if (ARABIC.test(t)) { arabic[style] = 1; many++; }
      out.push({ start: ts(f[at.start]), end: ts(f[at.end]), text: t, style: style });
    });
    return out.filter(function (c) { return many < 30 || arabic[c.style]; }).map(function (c) { return { start: c.start, end: c.end, text: c.text }; });
  }
  /* The same words again at once are one line (layers, or a sign drawn picture by picture); and of a crowd, more than five lines at once,
     the single words and letters go: a song drawn piece by piece, in a file whose styles are no longer told */
  function readable(cues) {
    var last = {}, out = [];
    cues.forEach(function (c) {
      var was = last['$' + c.text];
      if (was && c.start <= was.end + 0.1) { if (c.end > was.end) was.end = c.end; return; }
      last['$' + c.text] = c;
      out.push(c);
    });
    var up = function (a, b) { return a - b; }, starts = out.map(function (c) { return c.start; }), ends = out.map(function (c) { return c.end; }).sort(up);
    var upTo = function (l, x) { var a = 0, b = l.length; while (a < b) { var m = (a + b) >> 1; if (l[m] <= x) a = m + 1; else b = m; } return a; };
    return out.filter(function (c) { var x = (c.start + c.end) / 2; return upTo(starts, x) - upTo(ends, x) <= 5 || /\S\s+\S/.test(c.text); });
  }

  function parseSrtVtt(text) {
    var out = [];
    text.replace(/\r/g, '').split(/\n{2,}/).forEach(function (block) {
      var lines = block.split('\n');
      for (var i = 0; i < lines.length; i++) {
        var m = /^\s*([\d:.,]+)\s*-->\s*([\d:.,]+)/.exec(lines[i]);
        if (!m) continue;
        var t = clean(lines.slice(i + 1).join('\n'));
        if (t) out.push({ start: ts(m[1]), end: ts(m[2]), text: t });
        break;
      }
    });
    return out;
  }

  var ARABIC = /[؀-ۿ]/;
  /* A subtitle typed for players that lay every line out from left to right: the full stop or «!» that ends an Arabic sentence stands
     before its first letter, so that it falls on the left (Crunchyroll's official Arabic and every copy of it on the subtitle sites:
     «.هذه غنيمة جيّدة», 220 lines of 307). Laid out right to left, as here, it showed at the start of the sentence. Where such lines are
     common each one gets its mark back at its end, and the dash of a speaker typed at the end comes back to the start */
  var LED = /^["'«»“”\s]*(?:\.(?!\.)|!+|،|:)["'«»“”\s]*[ء-ي]/;
  function turned(texts) {
    var all = 0, led = 0;
    texts.forEach(function (t) { t.split('\n').forEach(function (l) { if (ARABIC.test(l)) { all++; if (LED.test(l)) led++; } }); });
    return led >= 3 && led >= all * 0.05;
  }
  function turn(l) {
    var dash = /^(.*[^\s\-–—])\s*[-–—]\s*$/.exec(l);
    if (dash) l = dash[1];
    var m = /^(["'«»“”\s]*)([.!،,:;؛…]+)\s*(.*\S)\s*$/.exec(l);
    if (m) {
      var q = m[1].trim() && /^(.*?)(\s*["'«»“”]+)$/.exec(m[3]); /* inside the quotes it stood in */
      l = q ? m[1] + q[1] + m[2] + q[2] : m[1] + m[3] + m[2];
    }
    return (dash ? '- ' : '') + l;
  }
  /* cues {start, end, text} as the player draws them: their lines, each Arabic one marked right to left */
  function dress(cues) {
    /* the marks other players need around a line (Netflix's) are of no use here, and hide that two texts are the same */
    cues.forEach(function (c) { c.text = c.text.replace(/[‪-‮⁦-⁩]/g, '').split('\n').map(function (l) { return l.replace(/^[‎‏\s]+|[‎‏\s]+$/g, ''); }).filter(Boolean).join('\n'); });
    var flip = turned(cues.map(function (c) { return c.text; }));
    cues.forEach(function (c) {
      if (flip) c.text = c.text.split('\n').map(function (l) { return ARABIC.test(l) ? turn(l) : l; }).join('\n');
      c.lines = c.text.split('\n').map(function (l) { return ARABIC.test(l) ? '‏' + l + '‏' : l; });
    });
    return cues;
  }
  function parse(text) {
    var cues = /\[script info\]|\[events\]/i.test(text.slice(0, 4000)) ? parseAss(text) : parseSrtVtt(text);
    cues = cues.filter(function (c) { return isFinite(c.start) && isFinite(c.end) && c.end > c.start; });
    cues.sort(function (a, b) { return a.start - b.start; });
    return readable(dress(cues).filter(function (c) { return c.text; }));
  }

  /* ---------- the clock ---------- */
  function Clock(video) {
    this.v = video;
    this.reports = [];   /* recent {m: media seconds, p: performance.now()} while playing */
    this.last = -1;
    this.stats = { reports: 0, gaps: [], behind: [], frameReports: 0 };
    var self = this;
    if (video.requestVideoFrameCallback) {
      var onFrame = function (now, meta) {
        if (self.dead) return;
        if (meta && meta.mediaTime != null && !video.paused) { self.add(meta.mediaTime, meta.expectedDisplayTime || now, true); }
        video.requestVideoFrameCallback(onFrame);
      };
      video.requestVideoFrameCallback(onFrame);
    }
  }
  Clock.prototype.reset = function () { this.reports = []; this.last = -1; };
  Clock.prototype.add = function (m, p, fromFrame) {
    var est = this.estimate(p, true);
    /* a jump of more than 1.5 s either way is a seek: start over */
    if (this.reports.length && Math.abs(m - est) > 1.5) this.reports = [];
    else if (this.reports.length) { this.stats.behind.push(Math.round((est - m) * 1000)); if (this.stats.behind.length > 300) this.stats.behind.shift(); }
    this.reports.push({ m: m, p: p });
    while (this.reports.length > 1 && p - this.reports[0].p > 3000) this.reports.shift();
    if (fromFrame) this.stats.frameReports++;
  };
  /* media time now: the most advanced of the last reports, run forward to now */
  Clock.prototype.estimate = function (p, quiet) {
    var v = this.v, rate = v.playbackRate || 1;
    if (!this.reports.length) return v.currentTime;
    var best = -Infinity, newest = this.reports[this.reports.length - 1];
    for (var i = 0; i < this.reports.length; i++) {
      var r = this.reports[i], e = r.m + (p - r.p) / 1000 * rate;
      if (e > best) best = e;
    }
    /* reports stopped (stall): do not run more than a second past the newest one */
    return Math.min(best, newest.m + 1.0);
  };
  Clock.prototype.now = function () {
    var v = this.v, p = performance.now();
    var raw = v.currentTime;
    var playing = !v.paused && !v.seeking && v.readyState >= 3;
    if (!playing) { this.reset(); this.last = raw; return raw; }
    if (raw !== this.last) {
      if (this.last >= 0 && this.lastAt) { this.stats.gaps.push(Math.round(p - this.lastAt)); if (this.stats.gaps.length > 300) this.stats.gaps.shift(); }
      this.stats.reports++;
      this.lastAt = p;
      this.last = raw;
      this.add(raw, p);
    }
    return this.estimate(p);
  };

  function median(a) { if (!a.length) return 0; var b = a.slice().sort(function (x, y) { return x - y; }); return b[b.length >> 1]; }
  function pct(a, q) { if (!a.length) return 0; var b = a.slice().sort(function (x, y) { return x - y; }); return b[Math.min(b.length - 1, Math.floor(b.length * q))]; }

  /* ---------- drawing ---------- */
  function Renderer(video, box) {
    this.v = video;
    this.box = box;
    this.cues = [];
    this.delay = 0;          /* ms; + = later, - = earlier */
    this.clock = new Clock(video);
    this.shown = null;
    this.i = 0;
    this.err = [];           /* how far from its own time each line appeared (ms) */
    this.running = false;
    var self = this;
    this.tick = function () {
      if (!self.running) return;
      self.draw();
      requestAnimationFrame(self.tick);
    };
  }
  Renderer.prototype.set = function (cues) { this.cues = cues || []; this.i = 0; this.shown = null; this.prevT = null; this.box.innerHTML = ''; };
  /* the same subtitle with more of its lines read, or their times put right: the line on screen stays */
  Renderer.prototype.more = function (cues) { this.cues = cues || []; };
  Renderer.prototype.start = function () { if (!this.running) { this.running = true; requestAnimationFrame(this.tick); } };
  Renderer.prototype.stop = function () { this.running = false; this.clock.dead = true; this.box.innerHTML = ''; };
  Renderer.prototype.find = function (t) {
    var c = this.cues, lo = 0, hi = c.length - 1, at = -1;
    while (lo <= hi) { var mid = (lo + hi) >> 1; if (c[mid].start <= t) { at = mid; lo = mid + 1; } else hi = mid - 1; }
    /* overlapping lines: show every line that is on at t */
    var on = [];
    for (var k = at; k >= 0 && k > at - 6; k--) if (c[k].end > t && c[k].start <= t) on.unshift(c[k]);
    return on;
  };
  Renderer.prototype.draw = function () {
    /* the clock is read every frame, lines or not: «مشاهدة مع صديق» (together.js) takes the video's place from it, and a
       report of the TV's is known the frame it comes */
    var est = this.clock.now();
    if (!this.cues.length) return;
    var t = est - this.delay / 1000;
    var prevT = this.prevT;
    this.prevT = t;
    var on = this.find(t);
    var key = on.map(function (c) { return c.start; }).join('|');
    if (key === this.shown) return;
    this.shown = key;
    var box = this.box;
    box.innerHTML = '';
    var self = this;
    on.forEach(function (c) {
      var d = document.createElement('div');
      d.className = 'cue';
      c.lines.forEach(function (l) { var s = document.createElement('div'); s.className = 'line'; s.textContent = l; d.appendChild(s); });
      box.appendChild(d);
      if (!self.v.paused && prevT != null && prevT < c.start && t - prevT < 0.25) { self.err.push(Math.round((t - c.start) * 1000)); if (self.err.length > 500) self.err.shift(); }
    });
  };
  Renderer.prototype.report = function () {
    var s = this.clock.stats;
    return {
      lines: this.err.length,
      lineLateMedianMs: median(this.err), lineLate95Ms: pct(this.err, 0.95),
      reportGapMedianMs: median(s.gaps), reportGap95Ms: pct(s.gaps, 0.95),
      reportBehindMedianMs: median(s.behind), reportBehind95Ms: pct(s.behind, 0.95),
      frameReports: s.frameReports
    };
  };

  /* Our add-on shows the fitted lines a quarter second early, to make up for Stremio's LG app drawing them late (SYNC_LEAD in
     stremio-arabic-subs). This app's own clock draws them on time: on the TV, 0 to 42 ms from the picture in 300 captures of the
     screen (2026-11-09). So the lead comes off here, and Stremio's apps keep theirs. tools/test.js checks the two numbers agree. */
  var FITTED_LEAD = 0.25;
  function withoutLead(url, cues) {
    if (!/\/subsync\//.test(url)) return cues;
    cues.forEach(function (c) { c.start += FITTED_LEAD; c.end += FITTED_LEAD; });
    return cues;
  }

  /* the player's cues (seconds, lines) and the fitting's (ms, text) */
  function toMs(cues) { return cues.map(function (c) { return { start: Math.round(c.start * 1000), end: Math.round(c.end * 1000), text: c.lines.join('\n') }; }); }
  function toApp(cues) { return cues.map(function (c) { return { start: c.start / 1000, end: c.end / 1000, lines: c.text.split('\n') }; }); }

  CS.subs = {
    /* the shift (ms) a link made by this app asks the PC for: the same lead as the add-on's rows, which comes off again here */
    leadMs: -Math.round(FITTED_LEAD * 1000),
    parse: parse,
    decode: decode,
    dress: dress,
    Renderer: Renderer,
    FITTED_LEAD: FITTED_LEAD,
    load: function (url) {
      /* our add-on joins quick lines and shows a reply early, for Stremio's app on LG, which draws one line at a time. Here they are drawn
         as they were written (an older add-on takes no notice of the asking) */
      var ask = /^https:\/\/arabic-subs\.[^\/]+\/(?:p\/|u\/[^\/]+\/)?sub\/[^?#]+$/.test(url) ? url + '?as=is' : url;
      var get = function () {
        return CS.fetchText(ask, { binary: true, timeout: CS.isLan(url) ? 90000 : 20000, maxBytes: 6e6 }).then(function (buf) { var cues = parse(decode(buf)); if (CS.makers) CS.makers.read(url, cues); return withoutLead(url, cues); });
      };
      if (!CS.isLan(url)) return get();
      /* from the PC: fitting can take a while (up to 90 s), but a PC that is off or asleep is known in 2.5 s */
      var home = (/^(https?:\/\/[^\/]+)/.exec(url) || [])[1];
      return CS.fetchText(home + '/manifest.json', { timeout: 2500, cache: 'no-store' })
        .then(get, function () { throw new Error('كمبيوترك غير متاح'); });
    },
    /* The subtitle fitted to the file comes first and is waited for. A big file takes the PC minutes; it goes on working after a
       request gives up, so asking again gets the result when it is ready.
       on.ready(cues, tries): it is here. on.slow(): the first request ended without it, show something meanwhile (once).
       on.gone(): it will not come, the PC is off or it stopped trying. alive() false ends it all silently. */
    waitFitted: function (url, alive, on) {
      var tries = 0, done = false, slowTold = false, wait = on.wait || 5000;
      setTimeout(function () { if (!done && !slowTold && alive()) CS.toast('نضبط الترجمة على ملف الحلقة…'); }, 3000);
      /* a stand-in after 15 s, not only once a request gives up: that took 90 s, and a slow file (a friend's Dexter, 4 minutes)
         played its first minute and a half with no subtitle at all. The fitted one still takes over when it comes */
      setTimeout(function () { if (!done && !slowTold && alive()) { slowTold = true; on.slow(); } }, on.slowAfter || 15000);
      var ask = function () {
        if (!alive()) return;
        tries++;
        CS.subs.load(url).then(function (cues) {
          if (!alive()) return;
          if (!cues.length) { done = true; on.gone(); return; }
          done = true;
          on.ready(cues, tries);
        }, function (e) {
          if (!alive()) return;
          CS.log('fitted subtitle not ready', e.message || e.name, 'try ' + tries);
          /* a PC still at work keeps the request open; one that answers 502 has failed (the subtitle could not be fetched): twice is
             enough, where it was asked twelve times over 70 s before the TV fitted it from the file's index itself */
          if (tries >= 12 || /غير متاح/.test(e.message || '') || (/HTTP 50\d/.test(e.message || '') && tries >= 2)) { done = true; on.gone(); return; }
          if (!slowTold) { slowTold = true; on.slow(); }
          setTimeout(ask, wait);
        });
      };
      ask();
    },
    /* the link that has the PC fit this very subtitle to the played file: the fitted link's job, with another subtitle in it */
    fitLink: function (fit, s) {
      if (CS.subs.isFitted(s)) return s.url;
      var m = /^(.*\/subsync\/)([A-Za-z0-9_-]+)(\.\w+)$/.exec(fit.url);
      if (!m) return '';
      var job = JSON.parse(decodeURIComponent(escape(atob(m[2].replace(/-/g, '+').replace(/_/g, '/')))));
      job.u = s.url;
      job.own = true;
      return CS.subs.jobLink(m[1].slice(0, -'/subsync/'.length), job, m[3]);
    },
    /* the subtitle a fitted link was made from (its job's u), or '' */
    sourceOf: function (url) {
      var m = /\/subsync\/([A-Za-z0-9_-]+)\.\w+$/.exec(url || '');
      if (!m) return '';
      try { return JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))))).u || ''; } catch (e) { return ''; }
    },
    /* a link that has the speeder at base fit job.u to the file job.f: {t: type, id: video id, f: file name, u: subtitle, s: shift ms, own} */
    jobLink: function (base, job, ext) {
      return base + '/subsync/' + btoa(unescape(encodeURIComponent(JSON.stringify(job)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') + (ext || '.srt');
    },
    /* a fit with its match share -> {cues, share}. share: 0-1, the lines on the file's own timing; null when the PC had nothing to compare with */
    loadFit: function (link, timeout) {
      return CS.fetchJson(link.replace(/\.\w+$/, '.json'), { timeout: timeout || 90000, cache: 'no-store' }).then(function (r) {
        return { cues: withoutLead(link, parse(r.srt)), share: r.share };
      });
    },
    /* each of these subtitles fitted by the PC, two at a time; onOne(s, {cues, share}). One that fails is simply left out */
    fitAll: function (fit, list, alive, onOne, timeout) {
      return CS.pool(list, 2, function (s) {
        if (!alive()) return null;
        var link = CS.subs.fitLink(fit, s);
        if (!link) return null;
        return CS.subs.loadFit(link, timeout).then(function (r) { if (alive()) onOne(s, r); }, function (e) { CS.log('fit not ready', String(s.id).slice(0, 30), e.message || e.name); });
      });
    },
    /* From afar (crimson-hub): the request is left with the hub, the owner's PC takes it when it can, and results stay there.
       on.one(s, {cues, share}) for each result; on.asleep(): the PC is not around, something else may be tried meanwhile (once);
       on.bad(): the code was refused; on.end(): nothing more will come. */
    hubOn: function () { return !!(CS.config.hubUrl && CS.settings.fitCode); },
    hubFit: function (what, list, alive, on) {
      var base = CS.config.hubUrl, headers = { 'x-cs-key': CS.settings.fitCode, 'content-type': 'application/json' };
      var byUrl = {}, taken = {}, jobId = '', sleepTold = false, started = Date.now(), wait = on.wait || 10000, limit = on.limit || 20 * 60000;
      var subs = list.filter(function (s) { return !CS.subs.isFitted(s); }).slice(0, 16);
      subs.forEach(function (s) { byUrl[s.url] = s; });
      var opts = function (extra) { return Object.assign({ headers: headers, timeout: 20000, cache: 'no-store' }, extra); };
      var asleep = function () { if (!sleepTold) { sleepTold = true; on.asleep(); } };
      var turn = function (st) {
        if (!alive()) return;
        var fresh = Object.keys(st.subs).filter(function (h) { return st.subs[h].state === 'done' && !taken[h] && byUrl[st.subs[h].url]; });
        CS.pool(fresh, 2, function (h) {
          return CS.fetchText(base + '/fit/' + st.job + '/' + h, opts()).then(function (srt) {
            taken[h] = 1;
            if (alive()) on.one(byUrl[st.subs[h].url], { cues: parse(srt), share: st.subs[h].share });
          }, function (e) { CS.log('fitted subtitle not read', e.message || e.name); });
        }).then(function () {
          if (!alive()) return;
          if (!st.waiting || Date.now() - started > limit) { on.end(); return; }
          if (!st.pcAwake) asleep();
          setTimeout(poll, wait);
        });
      };
      var fail = function (e) {
        if (!alive()) return;
        CS.log('hub', e.message || e.name);
        if (/HTTP 401/.test(e.message || '')) { on.bad(); on.end(); return; }
        asleep();
        if (Date.now() - started > limit || !jobId) { on.end(); return; }
        setTimeout(poll, wait);
      };
      var poll = function () { if (alive()) CS.fetchJson(base + '/fit/' + jobId, opts()).then(turn, fail); };
      if (!subs.length) { on.end(); return; }
      CS.fetchJson(base + '/fit', opts({ method: 'POST', body: JSON.stringify({ t: what.t, id: what.id, f: what.f, subs: subs.map(function (s) { return { url: s.url }; }) }) }))
        .then(function (st) { jobId = st.job; turn(st); }, fail);
    },
    /* ---------- a downloaded subtitle on the played file's own times ---------- */
    toMs: toMs,
    toApp: toApp,
    /* the file's reference (fileindex.js): its line times with the words of an English subtitle that stands on them */
    reference: function (index, type, id, file, alive) {
      var FI = CS.fileIndex, k = 0;
      return FI.englishList(type, id, index, file).catch(function () { return []; }).then(function (eng) {
        var next = function () {
          var x = eng[k++];
          if (!x || !alive()) return Promise.resolve(null);
          return CS.subs.load(x.url).then(function (cues) { return { name: String(x.id || '').slice(0, 30), cues: toMs(cues), hash: x.m === 'h' }; });
        };
        return FI.reference(index, next, CS.linefit).then(function (r) {
          CS.log('index timing', r ? r.ref.length + ' lines from ' + r.track + ', words ' + Math.round(r.words * 100) + '%' : 'no reference', index.requests + ' reads', k + ' English');
          return r;
        });
      });
    },
    /* One subtitle fitted to it: { cues, share, before, moved }. One the fitting does not bring closer stays as it came (a reference of
       times alone, without words, moves a subtitle only on a clear gain) */
    fitOne: function (cues, r) {
      var S = CS.subs.share, raw = toMs(cues), f = CS.linefit.fitToFile(raw, r.ref), before = S(raw, r.ref), after = f.snapped ? S(f.cues, r.ref) : before, take = false;
      /* nearer by the lines within 0.3 s and by those within 0.1 s together: one with 94% of its lines within 0.3 s had only 55% within 0.1 s,
         and 97% once fitted (Attack on Titan, 2026-12-27) */
      if (f.snapped && after >= before - 0.02) take = after - before + S(f.cues, r.ref, 100) - S(raw, r.ref, 100) > (r.words >= 0.6 ? 0.02 : 0.1);
      var share = take ? after : before, cover = CS.subs.cover(take ? f.cues : raw, r.ref), part = cover < 0.3 || (cover < 0.6 && share >= 0.5);
      /* worth: what the automatic choice goes by. Nine lines of signs stood 100% on the file, and beat a whole translation of 97% */
      return { cues: take ? toApp(f.cues) : cues, share: share, before: before, after: after, moved: take, cover: cover, part: part, worth: part ? share / 2 : share };
    },
    /* The share of the file's lines (ref, ms) with a line of the subtitle on them. Whole translations had 92-100% (72 of 73, the other 71%),
       half a film 46-53%, signs and songs alone 7-12% (14 real files, 2026-12-27). The minutes of a song drawn letter by letter are left out */
    cover: function (raw, ref) {
      var c = raw.slice().sort(function (a, b) { return a.start - b.start; }), per = {}, i = 0, n = 0, on = 0;
      ref.forEach(function (r) { var m = Math.floor(r.start / 60000); per[m] = (per[m] || 0) + 1; });
      ref.forEach(function (r) {
        if (per[Math.floor(r.start / 60000)] > 40) return;
        n++;
        while (i < c.length && c[i].end <= r.start) i++;
        for (var k = i; k < c.length && c[k].start < Math.max(r.end || 0, r.start + 500); k++) if (c[k].end > r.start) { on++; break; }
      });
      return n < 60 ? 1 : on / n;
    },
    /* what the lists say of it */
    matchText: function (share, part) { return part ? 'ناقصة' : 'تطابق ' + Math.round(share * 100) + '%'; },
    /* The share of a subtitle's lines (ms) that begin with a line of the file's own (ref), within 0.3 s. What it has where the file is silent,
       five seconds and more from any line of it, is the words of a song or a sign on the picture: it says nothing of the timing and does not
       count. The best timed of Attack on Titan's first (2026-12-27: 267 lines of speech, 233 of its two songs) came to 51% and was passed
       over for one less exact */
    share: function (raw, ref, within) {
      var k = 0, talk = 0, on = 0, w = within || 300;
      raw.slice().sort(function (a, b) { return a.start - b.start; }).forEach(function (c) {
        while (k + 1 < ref.length && ref[k + 1].start <= c.start) k++;
        var a = ref[k], b = ref[k + 1], near = Math.min(a ? Math.abs(a.start - c.start) : Infinity, b ? Math.abs(b.start - c.start) : Infinity);
        if (near <= w) on++;
        if (near < 5000 || (a && a.start <= c.start && a.end > c.start - 5000)) talk++;
      });
      return on / Math.max(1, talk >= Math.max(60, raw.length * 0.3) ? talk : raw.length);
    },
    /* a subtitle marked Arabic that is another language inside (some have one Arabic line, the translator's) */
    reallyArabic: function (cues) {
      var t = cues.map(function (c) { return c.lines.join(' '); }).join(' ');
      return count(t, LETTERS) > count(t, /[a-z]/gi) * 0.3 && CS.linefit.reallyArabic(toMs(cues));
    },
    /* ---------- «من داخل الملف»: the file's own translation ---------- */
    /* Its row in the list of subtitles, in Arabic ('ar') or English ('en'); its lines come from the file itself (readOwn) */
    ownRow: function (lang) { return { id: 'own', own: lang, lang: lang === 'en' ? 'eng' : 'ara', url: 'own:' + lang }; },
    /* The played file's own track read line by line from the viewer's place on (fileindex.js), in the player's form. track: ownTrack's.
       o.read: the reader of the file; o.alive(); o.hold(): no reads while it is true; o.from(): the viewer's place in seconds.
       o.got(cues, ahead, raw): the lines so far, how many seconds past the viewer they reach without a gap, and the same at the times
       written in the file (what «الترجمات بدون ضبط» shows). A downloaded subtitle that is this very text (o.twin(cues) offers one)
       ends the reading: all its lines are there at once. Gives a promise of true: every line is in hand */
    readOwn: function (index, track, o) {
      var FI = CS.fileIndex, times = FI.timesOf(index, track, CS.linefit), offered = [], whole = false, lines = [], left = false;
      var shifted = !!(track.right && track.right.moved);
      var app = function (list, key) {
        return dress(list.map(function (l) { var by = key ? l[key] - l.start : 0; return { start: (l.start + by) / 1000, end: (l.end + by) / 1000, text: clean(l.text) }; }).filter(function (c) { return c.text; }));
      };
      var tell = function (ahead) { o.got(app(lines), ahead / 1000, shifted ? app(lines, 'was') : null); };
      var twin = function () {
        while (!whole && lines.length >= 6 && offered.length) {
          var all = FI.sameTrack(offered.shift(), track, times, lines);
          if (all) { whole = true; lines = all; CS.log('own subtitle: a downloaded copy is the same text, no more reads'); tell(Infinity); }
        }
      };
      return {
        twin: function (cues) { offered.push(toMs(cues)); twin(); },
        stop: function () { left = true; },
        done: FI.readOwn(track, times, o.read, {
          alive: function () { return o.alive() && !whole && !left; }, from: function () { return o.from() * 1000; }, hold: o.hold, every: o.every,
          got: function (list, ahead) { lines = list; twin(); if (!whole) tell(ahead); }
        }).then(function (r) { return whole || !!(r && r.whole); })
      };
    },
    /* fitted to the played file by the PC (the speeder's /subsync/ route, given by our Arabic add-on) */
    isFitted: function (s) { return /\/subsync\//.test(s.url || ''); },
    isEnglish: function (s) {
      var l = (s.lang || '').toLowerCase();
      return l === 'eng' || l === 'en' || l === 'english' || l === 'en-us' || l === 'en-gb';
    },
    isArabic: function (s) {
      var l = (s.lang || '').toLowerCase();
      return l === 'ara' || l === 'ar' || l === 'arabic' || l === 'ar-sa' || (s._addon && s._addon.manifest.id === CS.addons.SUBS_ID);
    },
    /* Arabic subtitles from all add-ons; ours first (fitted to the file, then as downloaded), then the others */
    /* only the signs and the songs: a few lines over a long stretch («[Rhythm] Frieren - 10»: 21 lines for the whole episode, and the site's
       closest by name). Not put on by itself while there is another */
    sparse: function (cues) { var n = cues.length; return n > 0 && n < 45 && cues[n - 1].end - cues[0].start > 480; },
    /* one not to put on by itself while there is another: signs only, or not in its language */
    poor: function (cues, s) { return CS.subs.sparse(cues) || (!CS.subs.isEnglish(s) && !CS.subs.reallyArabic(cues)); },
    /* those the app may fetch by itself. A costly one (our add-on's word: SubDL gives its old files fifty a day to a key) is fetched when
       chosen, or when there is nothing else */
    free: function (list) { return list.filter(function (s) { return !s.costly; }); },
    arrange: function (all) {
      /* the add-on's «مضبوطة على ملفك» rows are fitted by the owner's PC: left out, the app fits them itself (faster) */
      var ours = all.filter(function (s) { return s._addon && s._addon.manifest.id === CS.addons.SUBS_ID && !CS.subs.isFitted(s); });
      var fitted = [];
      var plain = ours.filter(function (s) { return fitted.indexOf(s) < 0; });
      var others = all.filter(function (s) { return !(s._addon && s._addon.manifest.id === CS.addons.SUBS_ID) && CS.subs.isArabic(s); });
      var seen = {};
      others = others.filter(function (s) { if (seen[s.url]) return false; seen[s.url] = 1; return true; });
      others = others.concat(plain.filter(function (s) { return s.costly; })); /* the last of the list */
      plain = CS.subs.free(plain);
      /* English ones apart, for the player's «ترجمة إنجليزية» and the setting «لغة الترجمة» (the owner, 2026-11-27): never in the
         Arabic list, which stays as it was */
      var english = all.filter(function (s) { return CS.subs.isEnglish(s) && !CS.subs.isFitted(s); }).filter(function (s) { if (seen[s.url]) return false; seen[s.url] = 1; return true; });
      return { fitted: fitted, plain: plain, others: others, english: english };
    },
    applyStyle: function (box) {
      var st = CS.settings;
      /* keep the box's own classes; only the subs-* ones change */
      box.className = box.className.split(' ').filter(function (c) { return c && c.indexOf('subs-') !== 0; })
        .concat(['subs-' + st.subSize, 'subs-' + st.subStyle, 'subs-' + st.subColor]).join(' ');
      box.style.bottom = st.subLift + '%';
    }
  };
})();
