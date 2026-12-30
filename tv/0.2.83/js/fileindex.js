/*
 * Crimson Stream — Proprietary & Confidential
 * Copyright (c) 2026 محمد. All rights reserved.
 * Unauthorized copying, sharing or use of this file, by any means, is strictly prohibited.
 */
/* The played file's subtitle times from its own index, in a handful of small reads, on any device and for any file size.
   An MKV's Cues list the time of every subtitle line (text tracks, and picture tracks: one entry when a picture shows, one when it
   clears); an MP4's moov gives every subtitle sample's time and byte size. Measured 2026-11-10 on the files watched at home: MKV 5
   requests and 0.3-1.7 MB even for an 81.7 GB film, MP4 5-8 requests and 6-12 MB; 100% of the PC's reference lines within 0.06 s
   of an index entry. The words come from an English subtitle whose times stand on the index (the free OpenSubtitles add-on);
   Arabic fitted to "index times + those words" lands where the PC's fit puts it, 98% of lines on average.
   The same file runs in the app (CS.fileIndex) and in the PC fitter (require). Reads go one at a time, a little apart, and the first
   refusal (429) ends them: the file server shuts a home out for minutes after a burst, and the video with it. */
(function (root) {
  var ID = { SEGMENT: 0x18538067, SEEKHEAD: 0x114D9B74, SEEK: 0x4DBB, SEEKID: 0x53AB, SEEKPOS: 0x53AC, INFO: 0x1549A966, SCALE: 0x2AD7B1,
    TRACKS: 0x1654AE6B, TRACK: 0xAE, NUM: 0xD7, TYPE: 0x83, CODEC: 0x86, LANG: 0x22B59C, LANGB: 0x22B59D, NAME: 0x536E, FORCED: 0x55AA, HEARING: 0x55AB,
    CUES: 0x1C53BB6B, CUEPOINT: 0xBB, CUETIME: 0xB3, CUEPOS: 0xB7, CUETRACK: 0xF7, CUEDUR: 0xB2, CUECLUSTER: 0xF1, CUEREL: 0xF0, CLUSTER: 0x1F43B675,
    GROUP: 0xA0, BLOCK: 0xA1, SIMPLE: 0xA3, BLOCKDUR: 0x9B, ENCODED: 0x6D80,
    MAPPING: 0x41E4, ADDTYPE: 0x41E7, ADDDATA: 0x41ED };
  var DOVI = [0x64766343, 0x64767643]; /* 'dvcC', 'dvvC': a picture track's Dolby Vision record */
  var GAP = 400, HEAD = 256 * 1024, MAXINDEX = 32 * 1024 * 1024, MAXMOOV = 80 * 1024 * 1024;
  var nextSlot = 0, shutUntil = 0;
  var utf8 = typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8') : null;

  function slot() {
    var now = Date.now(), at = Math.max(now, nextSlot);
    nextSlot = at + GAP;
    return at > now ? wait(at - now) : Promise.resolve();
  }
  /* api.wait: another clock, for a page whose own timers are held back while the video covers it (the phone, desktop.js) */
  function wait(ms) { return api.wait ? api.wait(ms) : new Promise(function (ok) { setTimeout(ok, ms); }); }

  /* ---------- MKV (EBML) ---------- */
  function idAt(d, i) {
    if (i >= d.length) return null;
    var b = d[i], n = 1, m = 0x80;
    while (n <= 4 && !(b & m)) { n++; m >>= 1; }
    if (n > 4 || i + n > d.length) return null;
    var v = 0;
    for (var k = 0; k < n; k++) v = v * 256 + d[i + k];
    return { v: v, n: n };
  }
  function sizeAt(d, i) {
    if (i >= d.length) return null;
    var b = d[i], n = 1, m = 0x80;
    while (n <= 8 && !(b & m)) { n++; m >>= 1; }
    if (n > 8 || i + n > d.length) return null;
    var v = b & (m - 1), all = v === m - 1;
    for (var k = 1; k < n; k++) { if (d[i + k] !== 255) all = false; v = v * 256 + d[i + k]; }
    return { v: all ? -1 : v, n: n };
  }
  function walk(d, a, b, f) {
    var i = a;
    while (i < b) {
      var e = idAt(d, i);
      if (!e) return;
      var s = sizeAt(d, i + e.n);
      if (!s) return;
      var h = i + e.n + s.n;
      if (f(e.v, h, s.v) === false) return;
      if (s.v < 0) return;
      i = h + s.v;
    }
  }
  function uint(d, a, n) { var v = 0; for (var i = 0; i < n; i++) v = v * 256 + d[a + i]; return v; }
  function ascii(d, a, n) { var s = ''; for (var i = 0; i < n && d[a + i]; i++) s += String.fromCharCode(d[a + i]); return s; }
  /* the languages whose own lines the app may show (readOwn): Arabic, and English for «لغة الترجمة» */
  function isAr(t) { return /^ar/i.test(t.lang || '') || /arabic|العربية/i.test(t.name || ''); }
  function isEn(t) { return /^en/i.test(t.lang || '') || /english/i.test(t.name || ''); }
  function readable(t) { return isAr(t) || isEn(t); }
  function tracksOf(d, a, b) {
    var out = [];
    walk(d, a, b, function (id, h, sz) {
      if (id !== ID.TRACK) return;
      var t = {};
      walk(d, h, Math.min(d.length, h + sz), function (e, x, s) {
        if (e === ID.NUM) t.num = uint(d, x, s);
        else if (e === ID.TYPE) t.type = uint(d, x, s);
        else if (e === ID.CODEC) t.codec = ascii(d, x, s);
        else if (e === ID.LANG || e === ID.LANGB) t.lang = ascii(d, x, s);
        else if (e === ID.NAME) t.name = utf8 ? utf8.decode(d.subarray(x, x + s)) : '';
        else if (e === ID.FORCED) t.forced = uint(d, x, s) === 1;
        else if (e === ID.HEARING) t.hearing = uint(d, x, s) === 1;
        else if (e === ID.ENCODED) t.encoded = true;
        else if (e === ID.MAPPING) {
          var type = 0, prof = -1;
          walk(d, x, Math.min(d.length, x + s), function (e2, y, s2) {
            if (e2 === ID.ADDTYPE) type = uint(d, y, s2);
            else if (e2 === ID.ADDDATA && s2 >= 4 && y + 3 < d.length) prof = d[y + 2] >> 1; /* version (2 bytes), then 7 bits of profile */
          });
          if (DOVI.indexOf(type) >= 0 && prof >= 0) t.dv = prof;
        }
      });
      out.push(t);
    });
    return out;
  }
  function mkv(get, head) {
    var seg = -1;
    walk(head, 0, head.length, function (id, h) { if (id === ID.SEGMENT) { seg = h; return false; } });
    if (seg < 0) return Promise.resolve(null);
    var seek = {}, scale = 1000000, tracks = null;
    walk(head, seg, head.length, function (id, h, sz) {
      if (id === ID.CLUSTER) return false;
      var inside = sz >= 0 && h + sz <= head.length;
      if (id === ID.SEEKHEAD && inside) walk(head, h, h + sz, function (e, x, s) {
        if (e !== ID.SEEK) return;
        var sid = 0, pos = -1;
        walk(head, x, x + s, function (e2, y, s2) { if (e2 === ID.SEEKID) sid = uint(head, y, s2); if (e2 === ID.SEEKPOS) pos = uint(head, y, s2); });
        if (sid && pos >= 0 && seek[sid] === undefined) seek[sid] = seg + pos;
      });
      if (id === ID.INFO && inside) walk(head, h, h + sz, function (e, x, s) { if (e === ID.SCALE) scale = uint(head, x, s); });
      if (id === ID.TRACKS && inside) tracks = tracksOf(head, h, h + sz);
    });
    /* one whole element at pos: its header first, then its body in one read */
    var element = function (pos) {
      return get(pos, pos + 15).then(function (hd) {
        var e = idAt(hd, 0), s = e && sizeAt(hd, e.n);
        if (!s || s.v < 0 || s.v > MAXINDEX) return null;
        return get(pos + e.n + s.n, pos + e.n + s.n + s.v - 1).then(function (d) { return { id: e.v, d: d }; });
      });
    };
    var needTracks = tracks || !(seek[ID.TRACKS] >= 0) ? Promise.resolve() : element(seek[ID.TRACKS]).then(function (x) { if (x) tracks = tracksOf(x.d, 0, x.d.length); });
    return needTracks.then(function () {
      if (!tracks || !tracks.some(function (t) { return t.type === 17; }) || !(seek[ID.CUES] >= 0)) return { kind: 'mkv', subs: [] };
      return element(seek[ID.CUES]).then(function (x) {
        if (!x || x.id !== ID.CUES) return { kind: 'mkv', subs: [] };
        var d = x.d, per = {};
        walk(d, 0, d.length, function (id, h, sz) {
          if (id !== ID.CUEPOINT) return;
          var tm = 0;
          walk(d, h, h + sz, function (e, a, s) {
            if (e === ID.CUETIME) tm = uint(d, a, s);
            if (e !== ID.CUEPOS) return;
            var tr = 0, du = 0, cl = -1, rel = -1;
            walk(d, a, a + s, function (e2, b, s2) {
              if (e2 === ID.CUETRACK) tr = uint(d, b, s2);
              else if (e2 === ID.CUEDUR) du = uint(d, b, s2);
              else if (e2 === ID.CUECLUSTER) cl = uint(d, b, s2);
              else if (e2 === ID.CUEREL) rel = uint(d, b, s2);
            });
            (per[tr] = per[tr] || []).push({ t: tm, du: du, cl: cl, rel: rel });
          });
        });
        var ms = scale / 1000000;
        var subs = tracks.filter(function (t) { return t.type === 17; }).map(function (t) {
          var text = /^(S_TEXT|S_ASS|S_SSA)/.test(t.codec || ''), mine = text && !t.encoded && readable(t);
          var cues = (per[t.num] || []).map(function (c) {
            var x = { start: Math.round(c.t * ms), end: Math.round((c.t + c.du) * ms) };
            if (mine && c.cl >= 0 && c.rel >= 0) { x.cl = seg + c.cl; x.rel = c.rel; } /* where the line itself is, for readOwn */
            return x;
          });
          cues.sort(function (a, b) { return a.start - b.start; });
          return { num: t.num, codec: t.codec || '', lang: t.lang || 'eng', name: t.name || '', forced: !!t.forced, hearing: !!t.hearing,
            text: text, ms: ms, cues: cues };
        });
        return { kind: 'mkv', subs: subs, indexBytes: d.length };
      });
    });
  }

  /* ---------- MP4 ---------- */
  function u32(d, i) { return ((d[i] << 24) >>> 0) + (d[i + 1] << 16) + (d[i + 2] << 8) + d[i + 3]; }
  function u64(d, i) { return u32(d, i) * 4294967296 + u32(d, i + 4); }
  function s32(d, i) { var v = u32(d, i); return v >= 2147483648 ? v - 4294967296 : v; }
  function s64(d, i) { var hi = u32(d, i), lo = u32(d, i + 4); return hi >= 2147483648 ? -((4294967295 - hi) * 4294967296 + (4294967296 - lo)) : hi * 4294967296 + lo; }
  function name4(d, i) { return String.fromCharCode(d[i], d[i + 1], d[i + 2], d[i + 3]); }
  function boxes(d, a, b) {
    var out = [], i = a;
    while (i + 8 <= b) {
      var size = u32(d, i), hdr = 8, type = name4(d, i + 4);
      if (size === 1) { if (i + 16 > b) break; size = u64(d, i + 8); hdr = 16; } else if (size === 0) size = b - i;
      if (size < hdr) break;
      out.push({ type: type, data: i + hdr, end: Math.min(b, i + size) });
      i += size;
    }
    return out;
  }
  function find(list, type) { for (var i = 0; i < list.length; i++) if (list[i].type === type) return list[i]; return null; }
  /* where each sample of a track is in the file: its chunk's place plus the samples before it in that chunk */
  function samplePlaces(d, sb, samples, sizeOf) {
    var stsc = find(sb, 'stsc'), stco = find(sb, 'stco'), co64 = find(sb, 'co64'), out = [];
    if (!stsc || !(stco || co64) || samples > 20000) return null;
    var runs = u32(d, stsc.data + 4), chunks = u32(d, (stco || co64).data + 4), k = 0;
    for (var r = 0; r < runs && k < samples; r++) {
      var p = stsc.data + 8 + r * 12, first = u32(d, p), per = u32(d, p + 4), last = r + 1 < runs ? u32(d, p + 12) - 1 : chunks;
      for (var c = first; c <= last && k < samples; c++) {
        var at = stco ? u32(d, stco.data + 8 + (c - 1) * 4) : u64(d, co64.data + 8 + (c - 1) * 8);
        for (var q = 0; q < per && k < samples; q++, k++) { out[k] = at; at += sizeOf(k); }
      }
    }
    return out;
  }
  function mp4(get, head, size) {
    /* the top boxes one after another (each header is a 16-byte read past what the first read holds) until moov */
    var at = 0, n = 0;
    var next = function () {
      if (n++ > 16 || at >= size) return Promise.resolve(null);
      var h = at + 16 <= head.length ? Promise.resolve(head.subarray(at, at + 16)) : get(at, Math.min(size - 1, at + 15));
      return h.then(function (b) {
        if (b.length < 8) return null;
        var s = u32(b, 0), type = name4(b, 4);
        if (s === 1) s = u64(b, 8); else if (s === 0) s = size - at;
        if (type === 'moov') return { at: at, size: s };
        if (s < 8) return null;
        at += s;
        return next();
      });
    };
    return next().then(function (moov) {
      if (!moov || moov.size > MAXMOOV) return { kind: 'mp4', subs: [] };
      var body = moov.at + moov.size <= head.length ? Promise.resolve(head.subarray(moov.at, moov.at + moov.size)) : get(moov.at, moov.at + moov.size - 1);
      return body.then(function (d) {
        var top = boxes(d, 8, d.length), mvhd = find(top, 'mvhd');
        var movieScale = mvhd ? (d[mvhd.data] === 1 ? u32(d, mvhd.data + 20) : u32(d, mvhd.data + 12)) : 1000;
        var subs = [];
        top.filter(function (x) { return x.type === 'trak'; }).forEach(function (trak) {
          var tb = boxes(d, trak.data, trak.end), mdia = find(tb, 'mdia');
          if (!mdia) return;
          var mb = boxes(d, mdia.data, mdia.end), hdlr = find(mb, 'hdlr'), mdhd = find(mb, 'mdhd'), minf = find(mb, 'minf');
          var handler = hdlr ? name4(d, hdlr.data + 8) : '';
          if (!/^(sbtl|text|subt)$/.test(handler) || !mdhd || !minf) return;
          var v1 = d[mdhd.data] === 1, scale = u32(d, mdhd.data + (v1 ? 20 : 12)), bits = (d[mdhd.data + (v1 ? 32 : 20)] << 8) + d[mdhd.data + (v1 ? 33 : 21)];
          var lang = String.fromCharCode(((bits >> 10) & 31) + 0x60, ((bits >> 5) & 31) + 0x60, (bits & 31) + 0x60);
          var stbl = find(boxes(d, minf.data, minf.end), 'stbl');
          if (!stbl) return;
          var sb = boxes(d, stbl.data, stbl.end), stsd = find(sb, 'stsd'), stts = find(sb, 'stts'), stsz = find(sb, 'stsz');
          if (!stts || !stsz) return;
          var codec = stsd ? name4(d, stsd.data + 12) : '';
          /* an edit list: where the track's time 0 stands on the film's */
          var shift = 0, edts = find(tb, 'edts'), elst = edts && find(boxes(d, edts.data, edts.end), 'elst');
          if (elst) {
            var ev1 = d[elst.data] === 1, count = u32(d, elst.data + 4), p = elst.data + 8;
            for (var k = 0; k < count; k++) {
              var dur = ev1 ? u64(d, p) : u32(d, p), mt = ev1 ? s64(d, p + 8) : s32(d, p + 4);
              p += ev1 ? 20 : 12;
              if (mt === -1) shift += (dur / movieScale) * 1000; else { shift -= (mt / scale) * 1000; break; }
            }
          }
          var fixed = u32(d, stsz.data + 4), samples = u32(d, stsz.data + 8), runs = u32(d, stts.data + 4), cues = [], t = 0, i = 0;
          var at = /^(tx3g|text)$/.test(codec) && readable({ lang: lang }) ? samplePlaces(d, sb, samples, function (k) { return fixed || u32(d, stsz.data + 12 + k * 4); }) : null;
          for (var r = 0; r < runs; r++) {
            var cnt = u32(d, stts.data + 8 + r * 8), delta = u32(d, stts.data + 12 + r * 8);
            for (var c = 0; c < cnt && i < samples; c++, i++) {
              var bytes = fixed || u32(d, stsz.data + 12 + i * 4);
              if (bytes > 2) {
                var cue = { start: Math.round((t / scale) * 1000 + shift), end: Math.round(((t + delta) / scale) * 1000 + shift), bytes: bytes };
                if (at && at[i] >= 0) cue.pos = at[i];
                cues.push(cue);
              }
              t += delta;
            }
          }
          subs.push({ codec: codec, lang: lang, name: '', text: /^(tx3g|text|wvtt|stpp)$/.test(codec), cues: cues });
        });
        return { kind: 'mp4', subs: subs, indexBytes: moov.size };
      });
    });
  }

  /* The OpenSubtitles hash of a file: its size plus the first and the last 64 KB as little-endian 64-bit numbers, all mod 2^64.
     It finds the subtitles uploaded for this very copy. Kept as two 32-bit halves: old TVs have no BigInt */
  function osHash(head, tail, size) {
    var lo = size % 4294967296, hi = Math.floor(size / 4294967296);
    var add = function (d) {
      for (var i = 0; i + 8 <= 65536 && i + 8 <= d.length; i += 8) {
        var l = d[i] + (d[i + 1] << 8) + (d[i + 2] << 16) + ((d[i + 3] << 24) >>> 0), h = d[i + 4] + (d[i + 5] << 8) + (d[i + 6] << 16) + ((d[i + 7] << 24) >>> 0);
        lo += l;
        hi += h + Math.floor(lo / 4294967296);
        lo %= 4294967296;
        hi %= 4294967296;
      }
    };
    add(head);
    add(tail);
    var hex = function (v) { var s = v.toString(16); while (s.length < 8) s = '0' + s; return s; };
    return hex(hi) + hex(lo);
  }

  /* everything the index says about the file's subtitles: { kind, subs: [{codec, lang, name, text, cues: [{start, end, bytes?}]}],
     size, hash, requests } or null. read(a, b): a promise of bytes a..b (Uint8Array), whose .size is the file's size once known;
     a refusal rejects with .status 429 */
  function paced(read, alive) {
    var g = { requests: 0, refused: false };
    g.get = function (a, b) {
      return slot().then(function () {
        if (g.refused || !alive()) throw new Error('stopped');
        g.requests++;
        return read(a, b);
      }).catch(function (e) {
        if (e && e.status === 429 && !g.refused) { g.refused = true; shutUntil = Date.now() + Math.max(300, +e.retryAfter || 0) * 1000; }
        throw e;
      });
    };
    return g;
  }
  function readIndex(read, alive) {
    alive = alive || function () { return true; };
    if (Date.now() < shutUntil) return Promise.resolve(null);
    var g = paced(read, alive), get = g.get;
    return get(0, HEAD - 1).then(function (head) {
      var size = read.size || 0;
      var isMkv = head[0] === 0x1A && head[1] === 0x45 && head[2] === 0xDF && head[3] === 0xA3;
      var isMp4 = !isMkv && head.length > 8 && /^(ftyp|moov|mdat|free|skip|wide)$/.test(name4(head, 4));
      if ((!isMkv && !isMp4) || (isMp4 && !size)) return null;
      return (isMkv ? mkv(get, head) : mp4(get, head, size)).then(function (out) {
        if (!out) return null;
        out.size = size;
        out.requests = g.requests;
        if (!size || size < 131072) return out;
        /* the hash, for an English subtitle uploaded for this very copy: one more small read */
        return get(size - 65536, size - 1).then(function (tail) { out.hash = osHash(head, tail, size); out.requests = g.requests; return out; }, function () { return out; });
      });
    }).catch(function (e) { if (e && e.message === 'stopped') return null; throw e; });
  }

  /* reading straight from a link (the TV's page, or the PC fitter through its own proxy). Only the first read goes through the
     source's redirects: those have limits of their own */
  function linkReader(url) {
    var at = url;
    var read = function (a, b) {
      var c = typeof AbortController !== 'undefined' ? new AbortController() : null, timer = setTimeout(function () { if (c) c.abort(); }, 60000);
      return fetch(at, { headers: { Range: 'bytes=' + a + '-' + b }, signal: c ? c.signal : undefined }).then(function (r) {
        if (r.status !== 206) {
          var e = new Error('status ' + r.status);
          e.status = r.status;
          e.retryAfter = r.headers.get('retry-after');
          if (c) c.abort();
          throw e;
        }
        if (r.url) at = r.url;
        var range = /\/(\d+)\s*$/.exec(r.headers.get('content-range') || '');
        if (range) read.size = +range[1];
        return r.arrayBuffer();
      }).then(function (buf) { clearTimeout(timer); return new Uint8Array(buf); }, function (e) { clearTimeout(timer); throw e; });
    };
    read.size = 0;
    return read;
  }

  /* ---------- the reference the Arabic is fitted to ---------- */
  function lowerBound(a, x) { var lo = 0, hi = a.length; while (lo < hi) { var m = (lo + hi) >> 1; if (a[m] < x) lo = m + 1; else hi = m; } return lo; }
  function nearest(sorted, t) {
    var i = lowerBound(sorted, t), best = null;
    for (var j = i - 1; j <= i; j++) if (j >= 0 && j < sorted.length && (best === null || Math.abs(sorted[j] - t) < Math.abs(best - t))) best = sorted[j];
    return best;
  }
  function onShare(cues, sorted, w) {
    var n = 0;
    for (var i = 0; i < cues.length; i++) { var x = nearest(sorted, cues[i].start); if (x !== null && Math.abs(x - cues[i].start) <= w) n++; }
    return n / Math.max(1, cues.length);
  }
  function guess(ms) { var n = Math.max(4, Math.min(90, Math.round((ms / 1000) * 14))), s = ''; while (s.length < n) s += 'x'; return s; }

  /* A text track that holds speech: about 10 to 40 lines a minute. Fansubs draw their signs frame by frame, one line a frame: a Jujutsu
     Kaisen BD remux (2026-11-14) had 40 tracks, its English 34,058 lines (1,424 a minute, 87% shorter than 0.1 s) and its Latin Spanish
     140,518, beside Crunchyroll's 400 to 700 each. Those lines say nothing about speech, and fitting to them froze the TV 7 to 11 s a
     subtitle, about a minute and a half in all. Pictures (PGS) are not drawn that way and are always kept */
  function speech(t) {
    if (!t.text) return true;
    var c = t.cues, first = Infinity, last = -Infinity, blink = 0;
    for (var i = 0; i < c.length; i++) {
      if (c[i].start < first) first = c[i].start;
      if (c[i].start > last) last = c[i].start;
      if (c[i].end > c[i].start && c[i].end - c[i].start < 100) blink++;
    }
    var minutes = Math.max(1, (last - first) / 60000);
    return c.length / minutes <= 80 && blink / Math.max(1, c.length) < 0.2;
  }

  /* How much speech a track holds: its lines, no more than thirty of any minute. A song drawn letter by letter is hundreds of lines in one
     minute: a disc copy of Attack on Titan (2026-12-27) has an English track of 1,262 lines, 983 of them in the four minutes of its two
     songs, beside plain ones of 299 to 398. Counted by lines, the plain tracks looked too short to be whole, an Arabic one too */
  function fullness(t) {
    var by = {}, n = 0;
    t.cues.forEach(function (c) { var m = Math.floor(c.start / 60000); by[m] = (by[m] || 0) + 1; if (by[m] <= 30) n++; });
    return n;
  }

  /* the track to read times from: words inside the file before pictures, the fullest kind, plain English first. Only tracks of speech:
     with none, the file gives no times (better than a frozen TV) */
  function pickTrack(subs) {
    var tracks = subs.filter(function (s) { return s.cues.length >= 30 && speech(s); });
    if (!tracks.length) return null;
    var pool = tracks.some(function (t) { return t.text; }) ? tracks.filter(function (t) { return t.text; }) : tracks;
    var most = 0;
    pool.forEach(function (t) { most = Math.max(most, fullness(t)); });
    /* signs alone, and «dubtitles»: the words of the dub, timed to the dubbed voices and not to the original ones */
    var signs = function (t) { return SIGNS.test(t.name || ''); };
    var full = pool.filter(function (t) { return fullness(t) >= most * 0.45 && !signs(t); });
    if (!full.length) full = pool;
    var eng = function (t) { return /^en/i.test(t.lang || '') || /english/i.test(t.name || ''); }, sdh = function (t) { return t.hearing || /sdh|hearing|\bcc\b/i.test(t.name || ''); };
    var by = function (f) { return full.filter(f).sort(function (a, b) { return a.cues.length - b.cues.length; })[0]; }; /* the plainer one: fewer lines than the hearing-impaired */
    /* An Arabic track inside the file comes first: the Arabic to fit is mostly that same translation, split into the same lines. On the
       remux above, a subtitle 14% in time came to 90% on it (79 to 83% on the other languages), and one already 100% stayed untouched,
       where the Vietnamese track moved it to 81% */
    var ar = function (t) { return /^ar/i.test(t.lang || '') || /arabic/i.test(t.name || ''); };
    return by(function (t) { return ar(t) && t.text && !sdh(t); }) ||
      by(function (t) { return eng(t) && t.text && !sdh(t); }) || by(function (t) { return eng(t) && t.text; }) || by(eng) || by(function (t) { return t.text; }) || by(function () { return true; });
  }

  /* ---------- a track put right by the file's other languages ---------- */
  /* The Arabic track inside a file may itself run off. Crunchyroll's, in the anime the owner was watching (2026-12-27: «الترجمة متأخره
     شوي ثم تتصلح ثم تتأخر»), fell behind by 0.06 s a minute (24 pictures a second against 23.976), jumped back, fell behind again, and
     stood 2 s late at the end of one episode, while the file's eleven other languages stood together on the voices. Every Arabic
     subtitle was fitted to that track, so all of them went late, came right and went late again, one that was right as downloaded too.
     So a track is first laid over the file's other languages. Each of them weighs what the rest agree with it; where their lines begin
     together is a moment of the film; and the track's own shift is the smoothest path that puts its lines on those moments: sliding
     slowly costs little, a jump much, one line astray nothing. On that anime 11-78% of the Arabic lines within 0.04 s of another
     language's became 56-81%, and against the sound itself 0.6-1.7 s late became 0.0-0.3. Good tracks damaged on purpose (drift, jumps,
     5 s early, 24 frames a second) came back to within 0.04 s for half their lines and 0.1 s for 95%. A track that already stands with
     the others is left as it is: of 200 tracks of 13 files, the slow part of the shift passes 0.15 s in none that is right.
     Gives { cues: [{start, end, bytes?, was}] in the order of the track's own, moved, slow, before, after, by } or null: nothing to go by */
  var SET = { bin: 40, reach: 6000, width: 140, step: 0.3, jump: 3, rest: 0.03, most: 14, off: 150 };
  var SIGNS = /forced|signs|songs|dubtitle/i;
  function startsOf(t) { return t.cues.map(function (c) { return c.start; }).sort(function (a, b) { return a - b; }); }
  /* the share of a's moments with one of b's within w: one walk along both */
  function meets(a, b, w) {
    var j = 0, n = 0;
    for (var i = 0; i < a.length; i++) {
      while (j < b.length && b[j] < a[i] - w) j++;
      if (j < b.length && b[j] <= a[i] + w) n++;
    }
    return n / Math.max(1, a.length);
  }
  function settle(T, all, L) {
    var N = T.cues.length, least = Math.max(60, fullness(T) * 0.4), langs = {}, i, s, top;
    if (N < 60) return null;
    var tongue = function (t) { return isAr(t) ? 'ar' : isEn(t) ? 'en' : String(t.lang || '').split('-')[0].toLowerCase(); };
    langs[tongue(T)] = 1; /* the same language again (another region, for the deaf) runs off with it */
    var W = all.filter(function (t) {
      if (t === T || !t.text || fullness(t) < least || SIGNS.test(t.name || '') || !speech(t)) return false;
      var k = tongue(t);
      if (langs[k]) return false; /* one of each language: two Spanish or two Chinese are often one timing told twice */
      langs[k] = 1;
      return true;
    }).slice(0, SET.most).map(function (t) { return { t: t, s: startsOf(t), en: isEn(t) }; });
    if (!W.length) return null;
    var sum = 0, strongest = 0;
    W.forEach(function (a) {
      var twins = 1, on = 0, n = 0;
      W.forEach(function (b) {
        if (a === b) return;
        var m = meets(a.s, b.s, 60);
        if (m >= 0.85) twins++; else { on += m; n++; } /* the same timing under two languages counts once */
      });
      a.agree = Math.max(n ? on / n : twins > 1 ? 0.5 : 0, a.en ? 0.2 : 0); /* English is taken at its word a little: alone in the file with the track, it decides */
      strongest = Math.max(strongest, a.agree);
      a.w = Math.max(0.01, a.agree) / twins;
      sum += a.w;
    });
    if (strongest < 0.15) return null; /* no two of them say the same */
    W.forEach(function (a) { a.w /= sum; });

    /* a whole other speed (24 frames against 23.976 is 10 s by the end of a long film) or a far shift first, by the strongest of them */
    var C = T.cues.slice().sort(function (a, b) { return a.start - b.start; }), own = C.map(function (c) { return c.start; });
    var lead = W.slice().sort(function (a, b) { return b.w - a.w; })[0], whole = L && L.align ? L.align(C, lead.t.cues) : null;
    if (whole && !(whole.ratio === 1 && Math.abs(whole.offset) < SET.reach / 2)) C = C.map(function (c) { return { start: c.start * whole.ratio + whole.offset, end: c.end * whole.ratio + whole.offset, bytes: c.bytes }; });

    /* the moments: for every 40 ms of the film, how much of the others' weight begins a line there, fading over 140 ms */
    var bin = SET.bin, pad = SET.reach + 1000, last = C[N - 1].start;
    W.forEach(function (a) { last = Math.max(last, a.s[a.s.length - 1]); });
    var len = Math.ceil((last + 2 * pad) / bin) + 2, D = new Float32Array(len), one = new Float32Array(len), k = Math.ceil(SET.width / bin);
    W.forEach(function (a) {
      var touched = [];
      a.s.forEach(function (x) {
        var p = (x + pad) / bin, m = Math.round(p);
        for (var b = Math.max(0, m - k); b <= Math.min(len - 1, m + k); b++) {
          var v = 1 - Math.abs(b - p) * bin / SET.width;
          if (v > one[b]) { if (!one[b]) touched.push(b); one[b] = v; }
        }
      });
      touched.forEach(function (b) { D[b] += one[b] * a.w; one[b] = 0; });
    });

    /* the path: for every line the shift (-6 to 6 s, 40 ms apart) that lands it on a moment, sliding or jumping from the line before */
    var R = Math.round(SET.reach / bin), S = 2 * R + 1, best = new Float32Array(S), pre = new Float32Array(S), src = new Int16Array(S), from = new Int16Array(N * S), rest = new Float32Array(S);
    var place = C.map(function (c) { return Math.round((c.start + pad) / bin) - R; });
    for (s = 0; s < S; s++) { rest[s] = SET.rest * Math.abs(s - R) * bin / 1000; best[s] = (D[place[0] + s] || 0) - rest[s]; }
    for (i = 1; i < N; i++) {
      top = 0;
      for (s = 1; s < S; s++) if (best[s] > best[top]) top = s;
      var jump = best[top] - SET.jump;
      for (s = 0; s < S; s++) { pre[s] = best[s]; src[s] = s; }
      for (s = 1; s < S; s++) if (pre[s - 1] - SET.step > pre[s]) { pre[s] = pre[s - 1] - SET.step; src[s] = src[s - 1]; }
      for (s = S - 2; s >= 0; s--) if (pre[s + 1] - SET.step > pre[s]) { pre[s] = pre[s + 1] - SET.step; src[s] = src[s + 1]; }
      for (s = 0; s < S; s++) {
        if (jump > pre[s]) { pre[s] = jump; src[s] = top; }
        from[i * S + s] = src[s];
        best[s] = pre[s] + (D[place[i] + s] || 0) - rest[s];
      }
    }
    top = 0;
    for (s = 1; s < S; s++) if (best[s] > best[top]) top = s;
    var path = [];
    for (i = N - 1; i >= 0; i--) { path[i] = (top - R) * bin; if (i) top = from[i * S + top]; }

    /* finer than 40 ms: the middle of the nearby lines' distances to the moment the others agree on; then the line's own moment, if very near */
    var moment = function (x, w) {
      var got = [], by = 0, half = 0, m = 0;
      W.forEach(function (a) { var b = nearest(a.s, x); if (b !== null && Math.abs(b - x) <= w) { got.push({ at: b, w: a.w }); by += a.w; } });
      if (by < 0.2) return null;
      got.sort(function (p, q) { return p.at - q.at; });
      while (m < got.length - 1 && (half += got[m].w) < by / 2) m++;
      return got[m].at;
    };
    /* the middle of v over the lines within ms of line i, on the same stretch of the path */
    var middle = function (v, i, ms) {
      var l = [], a;
      for (a = i; a >= 0 && C[i].start - C[a].start <= ms && Math.abs(path[a] - path[i]) <= 120; a--) if (v[a] !== null) l.push(v[a]);
      for (a = i + 1; a < N && C[a].start - C[i].start <= ms && Math.abs(path[a] - path[i]) <= 120; a++) if (v[a] !== null) l.push(v[a]);
      l.sort(function (p, q) { return p - q; });
      return l.length >= 5 ? l[l.length >> 1] : null;
    };
    var near = C.map(function (c, i) { var m = moment(c.start + path[i], 130); return m === null ? null : m - c.start; });
    var before = 0, after = 0, slow = 0;
    var shift = C.map(function (c, i) {
      var by = middle(near, i, 40000), m;
      if (by === null) by = path[i];
      m = moment(c.start + by, 90);
      return m === null ? by : m - c.start;
    });
    var total = C.map(function (c, i) { return c.start + shift[i] - own[i]; });
    var out = C.map(function (c, i) {
      before += D[Math.round((own[i] + pad) / bin)] || 0;
      after += D[Math.round((c.start + shift[i] + pad) / bin)] || 0;
      var m = middle(total, i, 30000);
      if (Math.abs(m === null ? total[i] : m) > SET.off) slow++;
      var x = { start: Math.round(c.start + shift[i]), end: Math.round(c.end + shift[i]), was: own[i] };
      if (c.bytes) x.bytes = c.bytes;
      return x;
    });
    before /= N; after /= N; slow /= N;
    return { cues: out, moved: slow >= 0.05 && after - before >= 0.05 && after >= 0.2, slow: slow, before: before, after: after, by: W.length };
  }
  /* a track's lines at their right times: put right by the other languages when it runs off, its own otherwise. Worked out once */
  function timesOf(index, T, L) {
    if (T.right === undefined) T.right = settle(T, index.subs, L);
    return T.right && T.right.moved ? T.right.cues : T.cues;
  }

  /* How well an English subtitle stands on the file's own times: { moved (it, aligned), on, tight, back } or null.
     back counts the other way: the file's moments it accounts for (a subtitle of half the film stands well but covers half) */
  function standing(cues, times, entries, L) {
    if (cues.length < 30) return null;
    var fit = L.align(cues, times);
    var moved = fit && !(fit.ratio === 1 && fit.offset === 0) ? cues.map(function (c) { return { start: c.start * fit.ratio + fit.offset, end: c.end * fit.ratio + fit.offset, text: c.text }; }) : cues;
    var marks = moved.map(function (c) { return c.start; }).concat(moved.map(function (c) { return c.end; })).sort(function (a, b) { return a - b; });
    var back = 0;
    for (var i = 0; i < entries.length; i++) { var x = nearest(marks, entries[i]); if (x !== null && Math.abs(x - entries[i]) <= 300) back++; }
    return { moved: moved, on: onShare(moved, entries, 300), tight: onShare(moved, entries, 100), back: back / Math.max(1, entries.length) };
  }

  /* A file with no subtitle inside (RARBG's copies): an English subtitle uploaded for this very copy, known by the file's hash, stands on
     its voices (92-100% of the lines, in the copies that also have a track to measure by, 2026-12-27). About one file in seven has one.
     Its words count half: another subtitle is moved to it only on a clear gain */
  function byHash(index, nextEnglish) {
    var tried = 0;
    var look = function () {
      return nextEnglish().then(function (x) { return x; }, function () { return { hash: true, cues: [] }; }).then(function (x) {
        if (!x || !x.hash || tried++ >= 4) return null; /* the ones of the hash come first in the list */
        var ref = x.cues.filter(function (c) { return c.end > c.start; }).sort(function (a, b) { return a.start - b.start; });
        return ref.length < 60 ? look() : { ref: ref, track: 'no track inside, an English subtitle of its hash, ' + ref.length + ' lines', words: 0.5, english: x.name };
      });
    };
    return index && index.hash ? look() : Promise.resolve(null);
  }

  /* The reference: the file's own line times, with words where an English subtitle stands on them.
     english(): a promise of English subtitles one by one, as next() -> promise of {name, cues (ms, text), hash (uploaded for this very
     file)} or null when there are no more; it stops at the first that stands well. L: the fitting library (align). Gives { ref, track, words, english } or null */
  function reference(index, nextEnglish, L) {
    var T = index && pickTrack(index.subs || []);
    if (!T) return byHash(index, nextEnglish);
    var times = timesOf(index, T, L), put = T.right && T.right.moved ? T.right : null;
    var entries = times.map(function (c) { return c.start; }).sort(function (a, b) { return a - b; });
    var best = null, tried = 0;
    var look = function () {
      if (tried >= 12 || (best && best.tight >= 0.9 && best.back >= 0.9)) return Promise.resolve();
      return nextEnglish().then(function (x) {
        if (!x) return;
        tried++;
        var s = standing(x.cues, times, entries, L);
        if (s && (!best || Math.min(s.tight, s.back) > Math.min(best.tight, best.back) || (Math.min(s.tight, s.back) === Math.min(best.tight, best.back) && s.on > best.on))) { s.name = x.name; best = s; }
        return look();
      }, function () { tried++; return look(); });
    };
    return look().then(function () {
      var good = best && best.on >= 0.6 && best.back >= 0.6, ref, words = 0;
      if (T.text) {
        var S = good ? best.moved.slice().sort(function (a, b) { return a.start - b.start; }) : [], starts = S.map(function (c) { return c.start; }), got = 0;
        ref = times.map(function (c) {
          var text = null;
          if (good) {
            var k = lowerBound(starts, c.start - 300);
            while (k + 1 < starts.length && Math.abs(starts[k + 1] - c.start) < Math.abs(starts[k] - c.start)) k++; /* the nearest English line */
            if (k < starts.length && Math.abs(starts[k] - c.start) <= 300) { text = S[k].text; got++; }
          }
          if (!text) text = c.bytes ? new Array(Math.max(2, Math.min(121, c.bytes - 1))).join('x') : guess(c.end - c.start);
          return { start: c.start, end: c.end > c.start ? c.end : c.start + 2500, text: text };
        });
        ref.sort(function (a, b) { return a.start - b.start; });
        words = got / Math.max(1, ref.length);
      } else if (good) {
        /* pictures: the English lines, each moved onto the moment the file shows and clears a picture */
        ref = best.moved.map(function (c) {
          var s = nearest(entries, c.start), e = nearest(entries, c.end);
          var start = s !== null && Math.abs(s - c.start) <= 300 ? s : c.start;
          var end = e !== null && Math.abs(e - c.end) <= 600 && e > start ? e : c.end + (start - c.start);
          return { start: Math.round(start), end: Math.round(end), text: c.text };
        }).sort(function (a, b) { return a.start - b.start; });
        words = best.on;
      } else {
        ref = [];
        for (var i = 0; i + 1 < entries.length; i++) {
          var gap = entries[i + 1] - entries[i];
          if (gap <= 8000 && gap >= 400) ref.push({ start: entries[i], end: entries[i + 1], text: guess(gap) });
        }
      }
      if (ref.length < 30) return null;
      return { ref: ref, track: (T.lang || '') + ' ' + T.codec + ' ' + T.cues.length + (T.text ? ' lines' : ' entries') + (put ? ' put right by ' + put.by + ' languages (' + Math.round(put.slow * 100) + '% was off)' : ''), words: words, english: good ? best.name : '' };
    });
  }

  /* ---------- the file's own lines ---------- */
  /* The file's own whole translation in a language ('ar', 'en'), or null: a text track of speech whose lines can be read (readOwn), not
     signs or songs, as full as the file's others, the plain one before the one for the deaf. The app never showed it: a viewer whose file
     held the official Arabic was given only what the sites had (three subtitles for an anime of the season, 2026-12-27) */
  function ownTrack(index, lang) {
    var most = 0, is = lang === 'en' ? isEn : isAr;
    var text = ((index && index.subs) || []).filter(function (t) { return t.text && t.cues.length >= 30 && speech(t); });
    text.forEach(function (t) { most = Math.max(most, fullness(t)); });
    var deaf = function (t) { return t.hearing || /sdh|hearing|\bcc\b/i.test(t.name || '') ? 1 : 0; };
    var drawn = function (t) { return t.cues.length > fullness(t) * 1.3 ? 1 : 0; }; /* its songs drawn letter by letter: a read of the file for each letter */
    return text.filter(function (t) {
      return is(t) && !SIGNS.test(t.name || '') && fullness(t) >= most * 0.45 && t.cues.every(function (c) { return c.pos >= 0 || (c.cl >= 0 && c.rel >= 0); });
    }).sort(function (a, b) { return deaf(a) - deaf(b) || drawn(a) - drawn(b) || b.cues.length - a.cues.length; })[0] || null;
  }

  /* the words of one line: a Matroska block of this track at d[i] -> { from, to, du } (its text's place and its length in ticks) or null */
  function blockAt(d, i, num) {
    var e = idAt(d, i), s = e && sizeAt(d, i + e.n);
    if (!s || s.v <= 0 || (e.v !== ID.GROUP && e.v !== ID.SIMPLE)) return null;
    var h = i + e.n + s.n, sz = s.v, du = 0;
    if (e.v === ID.GROUP) {
      var inner = -1, size = 0;
      walk(d, h, Math.min(d.length, h + sz), function (id, a, l) { if (id === ID.BLOCK) { inner = a; size = l; } else if (id === ID.BLOCKDUR) du = uint(d, a, l); });
      if (inner < 0) return null;
      h = inner; sz = size;
    }
    var t = sizeAt(d, h);
    if (!t || t.v !== num) return null;
    return { from: h + t.n + 3, to: h + sz, du: du };
  }
  /* an ASS block is ReadOrder,Layer,Style,Name,MarginL,MarginR,MarginV,Effect,Text; its drawings, and what a template drew (the effect «fx»),
     are not words */
  function wordsOf(codec, s) {
    if (/ASS|SSA/.test(codec)) {
      var cut = 0;
      for (var i = 0; i < 8; i++) { var c = s.indexOf(',', cut); if (c < 0) break; if (i === 7 && /^\s*fx\s*$/i.test(s.slice(cut, c))) return ''; cut = c + 1; }
      s = s.slice(cut);
      if (/\\p[1-9]/.test(s)) return '';
    }
    return s.replace(/\{[^}]*\}/g, '').replace(/\\[Nn]/g, '\n').replace(/\\h/g, ' ').replace(/\r/g, '').trim();
  }

  /* Its lines, each a small read of its own (512 bytes of the file), those the viewer needs first: from where they stand on, then what
     came before. A few a second until AHEAD of the film is in hand, then about one a second: a home that bursts is shut out by the file
     server (429), and one that leaves early has cost it little. Lines side by side in the file come in one read.
     times: timesOf(index, track). o.from(): the viewer's place in ms; o.alive(); o.hold(): true while nobody looks at it; o.got(lines, ahead): all read so far by time, told at
     most every o.every ms, ahead being how far past the viewer they reach without a gap (ms).
     What is read is kept on the track: after a refusal, or with the video opened again, another call goes on from there.
     Gives { lines: [{start, end, text, was (the time written in the file)}], whole, requests, failed } or null when the file cannot be
     read this way */
  var LINE = 512, NEAR = 16384, AHEAD = 240000;
  function readOwn(track, times, read, o) {
    var C = track.cues, N = C.length, alive = o.alive || function () { return true; };
    if (Date.now() < shutUntil || !N) return Promise.resolve(null);
    var kept = track.kept || (track.kept = { state: new Uint8Array(N), text: [], head: 12 });
    var g = paced(read, alive), state = kept.state, text = kept.text, tries = 0, failed = 0, done = 0, told = 0, ms = track.ms || 1;
    for (var z = 0; z < N; z++) { if (state[z] === 1) state[z] = 0; if (state[z]) done++; if (state[z] === 3) failed++; } /* 0 not read, 1 on its way, 2 read, 3 not to be had */
    var mkv = !(C[0].pos >= 0);
    /* an MKV's line stands so far past its cluster's header, which is 5 to 12 bytes long: read from the least, and tried at each */
    var placeOf = function (i) { return mkv ? C[i].cl + 5 + C[i].rel : C[i].pos; };
    var here = function () { /* the first line the viewer has not passed yet */
      var from = o.from ? o.from() : 0, lo = 0, hi = N;
      while (lo < hi) { var m = (lo + hi) >> 1; if (times[m].end < from - 1500 && times[m].start < from - 1500) lo = m + 1; else hi = m; }
      return lo;
    };
    /* how far the lines in hand reach past the viewer, unbroken; whole when none is missing after them */
    var reach = function () {
      var i = here(), from = o.from ? o.from() : 0;
      while (i < N && state[i] >= 2) i++;
      return i < N ? Math.max(0, times[i].start - from) : Infinity;
    };
    var linesNow = function () {
      var out = [];
      for (var i = 0; i < N; i++) if (text[i]) out.push({ start: times[i].start, end: times[i].end > times[i].start ? times[i].end : times[i].start + (text[i].du || 2500), text: text[i].s, was: C[i].start });
      return out.sort(function (a, b) { return a.start - b.start; });
    };
    var tell = function (last) {
      if (!o.got || !alive()) return;
      var r = reach();
      if (!last && !(r > 0 && r < 20000) && Date.now() - told < (o.every || 1500)) return; /* at the start and after a jump: each line as it comes */
      told = Date.now();
      o.got(linesNow(), r);
    };
    var next = function () {
      var i = here(), k;
      for (k = i; k < N; k++) if (!state[k]) return k;
      for (k = i - 1; k >= 0; k--) if (!state[k]) return k;
      return -1;
    };
    var take = function (buf, at, i) { /* line i's words out of the bytes read from at; false: they are not there */
      var p = placeOf(i) - at, b, h;
      if (p < 0) return false;
      if (mkv) {
        b = blockAt(buf, p + kept.head - 5, track.num);
        for (h = 5; !b && h <= 12; h++) { b = blockAt(buf, p + h - 5, track.num); if (b) kept.head = h; }
        if (!b) return false;
      } else {
        if (p + 2 > buf.length) return false;
        b = { from: p + 2, to: p + 2 + buf[p] * 256 + buf[p + 1], du: 0 };
      }
      if (b.to > buf.length) return b.to - p <= 65536 ? { more: b.to - p } : false;
      var raw = buf.subarray(b.from, b.to), s;
      if (!mkv && raw[0] === 0xFE && raw[1] === 0xFF) { s = ''; for (var q = 2; q + 1 < raw.length; q += 2) s += String.fromCharCode(raw[q] * 256 + raw[q + 1]); }
      else s = utf8 ? utf8.decode(raw) : '';
      text[i] = { s: wordsOf(track.codec, s), du: b.du * ms };
      if (!text[i].s) text[i] = null;
      return true;
    };
    var end = function (i, ok) { state[i] = ok ? 2 : 3; done++; if (!ok) failed++; };
    var one = function (i) {
      var j = i;
      state[i] = 1;
      while (j + 1 < N && !state[j + 1] && placeOf(j + 1) >= placeOf(j) && placeOf(j + 1) - placeOf(i) < NEAR) { j++; state[j] = 1; }
      while (i > 0 && !state[i - 1] && placeOf(i - 1) <= placeOf(i) && placeOf(j) - placeOf(i - 1) < NEAR) { i--; state[i] = 1; }
      var a = placeOf(i);
      return g.get(a, placeOf(j) + LINE - 1).then(function (buf) {
        var k = i;
        var step = function () {
          if (k > j) return;
          var n = k++, r = take(buf, a, n);
          if (r && r.more) return g.get(placeOf(n), placeOf(n) + r.more - 1).then(function (b2) { end(n, take(b2, placeOf(n), n) === true); return step(); }); /* a long line */
          end(n, r === true);
          return step();
        };
        return step();
      }).catch(function (e) {
        if (g.refused || !alive()) throw e;
        tries++;
        for (var n = i; n <= j; n++) if (state[n] === 1) { if (tries < 8) state[n] = 0; else end(n, false); }
      });
    };
    /* enough in hand: 1.6 s between a worker's reads, over at once when the viewer jumps to a place not read yet */
    var pause = function (k) { return k > 0 && alive() && reach() > AHEAD ? wait(400).then(function () { return pause(k - 1); }) : Promise.resolve(); };
    /* not wanted now (the viewer put another subtitle on, or none): no reads until it is */
    var held = function () { return o.hold && o.hold() && alive() ? wait(700).then(held) : pause(4); };
    var worker = function () {
      if (!alive() || g.refused || (done >= 12 && failed > done * 0.4)) return Promise.resolve();
      return held().then(function () {
        var i = alive() ? next() : -1;
        if (i >= 0) return one(i).then(function () { tell(false); return worker(); });
      });
    };
    return Promise.all([worker(), worker()]).catch(function () { /* refused, or left: what is in hand stands */ }).then(function () {
      if (!alive()) return null;
      var lines = linesNow(), whole = done >= N && failed <= N * 0.1;
      if (lines.length < Math.min(30, N * 0.5) || failed > done * 0.4) return null;
      tell(true);
      return { lines: lines, whole: whole, requests: g.requests, failed: failed };
    });
  }

  /* A downloaded subtitle that is the file's own track: its lines begin when the track's do (as written in the file) and the few read
     from the file say the same. Then the rest need not be read. Gives all its lines at the track's right times, or null */
  function plain(t) { return String(t).replace(/<[^>]*>|\{[^}]*\}/g, '').replace(/[^\u0621-\u064aA-Za-z0-9]+/g, ''); }
  function sameTrack(cues, track, times, read) {
    var C = track.cues, own = C.map(function (c) { return c.start; }), got = cues.map(function (c) { return c.start; });
    if (cues.length < C.length * 0.9 || cues.length > C.length * 1.15 || meets(own, got, 60) < 0.95 || meets(got, own, 60) < 0.9) return null;
    var alike = 0;
    read.forEach(function (l) {
      var i = Math.max(0, lowerBound(got, l.was - 60)), w = plain(l.text);
      while (i < cues.length && got[i] <= l.was + 60) if (plain(cues[i++].text) === w) { alike++; return; }
    });
    if (alike < read.length * 0.8) return null;
    return cues.map(function (c) {
      var i = Math.min(C.length - 1, lowerBound(own, c.start - 60));
      while (i + 1 < C.length && Math.abs(own[i + 1] - c.start) < Math.abs(own[i] - c.start)) i++;
      var by = times[i].start - own[i];
      return { start: c.start + by, end: c.end + by, text: c.text, was: c.start };
    }).sort(function (a, b) { return a.start - b.start; });
  }

  /* the free OpenSubtitles add-on's English subtitles for this file, best for this very copy first (the hash) */
  var OPENSUBS = 'https://opensubtitles-v3.strem.io';
  function englishList(type, id, index, filename) {
    var extra = [];
    if (index && index.hash) extra.push('videoHash=' + index.hash);
    if (index && index.size) extra.push('videoSize=' + index.size);
    if (filename) extra.push('filename=' + encodeURIComponent(filename));
    var url = OPENSUBS + '/subtitles/' + type + '/' + encodeURIComponent(id) + (extra.length ? '/' + extra.join('&') : '') + '.json';
    return fetch(url).then(function (r) { return r.ok ? r.json() : { subtitles: [] }; }).then(function (j) {
      var all = (j && j.subtitles) || [];
      return all.filter(function (x) { return /^(eng|en)$/i.test(x.lang || ''); }).sort(function (a, b) { return (b.m === 'h' ? 1 : 0) - (a.m === 'h' ? 1 : 0); });
    });
  }

  /* the Dolby Vision profile of an MKV's picture, from its track list: one read of the file's start (two when the list lies further
     on). 7 is the two-layer kind made for Blu-ray players: a TV playing it from a file shows its HDR base instead. 0: no Dolby
     Vision; null: not known (not an MKV, nothing read) */
  function dvProfile(raw) {
    if (Date.now() < shutUntil) return Promise.resolve(null);
    /* paced like the index reads, which may be under way at the same time; a refusal shuts the reads out like theirs */
    var read = function (a, b) {
      return slot().then(function () { return raw(a, b); }).then(null, function (e) {
        if (e && e.status === 429) shutUntil = Date.now() + Math.max(300, +e.retryAfter || 0) * 1000;
        throw e;
      });
    };
    return read(0, HEAD - 1).then(function (head) {
      var seg = -1;
      walk(head, 0, head.length, function (id, h) { if (id === ID.SEGMENT) { seg = h; return false; } });
      if (seg < 0) return null;
      var tracks = null, at = -1;
      walk(head, seg, head.length, function (id, h, sz) {
        if (id === ID.CLUSTER) return false;
        var inside = sz >= 0 && h + sz <= head.length;
        if (id === ID.SEEKHEAD && inside) walk(head, h, h + sz, function (e, x, s) {
          if (e !== ID.SEEK) return;
          var sid = 0, pos = -1;
          walk(head, x, x + s, function (e2, y, s2) { if (e2 === ID.SEEKID) sid = uint(head, y, s2); if (e2 === ID.SEEKPOS) pos = uint(head, y, s2); });
          if (sid === ID.TRACKS && pos >= 0 && at < 0) at = seg + pos;
        });
        if (id === ID.TRACKS && inside) tracks = tracksOf(head, h, h + sz);
      });
      var more = tracks || at < 0 ? Promise.resolve() : read(at, at + 15).then(function (hd) {
        var e = idAt(hd, 0), s = e && sizeAt(hd, e.n);
        if (!s || s.v < 0 || s.v > 4 * 1024 * 1024) return;
        return read(at + e.n + s.n, at + e.n + s.n + s.v - 1).then(function (d) { tracks = tracksOf(d, 0, d.length); });
      });
      return more.then(function () {
        var pic = (tracks || []).filter(function (t) { return t.type === 1; })[0];
        return pic ? pic.dv || 0 : null;
      });
    }).then(null, function () { return null; });
  }

  var api = { readIndex: readIndex, dvProfile: dvProfile, linkReader: linkReader, reference: reference, englishList: englishList, osHash: osHash, pickTrack: pickTrack, settle: settle, timesOf: timesOf, ownTrack: ownTrack, readOwn: readOwn, sameTrack: sameTrack,
    /* how long (ms) the file server's refusal still holds */
    shutFor: function () { return Math.max(0, shutUntil - Date.now()); } };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.CS = root.CS || {}; root.CS.fileIndex = api; }
})(typeof window !== 'undefined' ? window : this);
