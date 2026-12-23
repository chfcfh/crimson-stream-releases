/*
 * Crimson Stream — Proprietary & Confidential
 * Copyright (c) 2026 محمد. All rights reserved.
 * Unauthorized copying, sharing or use of this file, by any means, is strictly prohibited.
 */
/* What is one's own beyond the library (the owner, 2026-12-04):
   «أكملته»: a title one has finished, marked from its page, whether it is in the library or not. Kept per profile: the main one's list
   follows the Stremio account in one hidden library record (DONE_ID: type 'other', removed, like the profiles' in library.js), so every
   device signed in shows the same marks; a device profile keeps its list on the device. Each mark carries its time, a removed one too,
   so two devices' lists join title by title, the later word winning.
   «أخبار أعمالي»: where each title of the library and of «أكملته» stands, asked of the hub (/cat/news, TMDB) and kept 6 hours a title:
   a show on now, coming back, on a break, ended or cancelled; a film not out yet, or its next part. It gives «مكتبتي»'s cards their dot
   (green: ended, red: on now) and the words of «أخبار أعمالي» (views.js library) */
(function () {
  /* ---------- «أكملته» ---------- */
  var DONE_ID = 'crimson_done', LOCAL = 'cs.done.', GONE_KEPT = 90 * 864e5, MAX_DONE = 400;
  var who = null, marks = {}, dirty = false, rev = 0, pushTimer = 0, syncing = null;

  function okId(id) { return typeof id === 'string' && /^[\w:.-]{2,64}$/.test(id); }
  /* a mark as kept: [type, name, poster, time, 1 on | 0 removed]; a poster Cinemeta's picture site gives by IMDb id is left out */
  function shortPoster(id, p) { return !p || p === 'https://images.metahub.space/poster/medium/' + id + '/img' ? '' : String(p).slice(0, 300); }
  function clean(id, a) {
    if (!okId(id) || !Array.isArray(a) || !(+a[3] > 0)) return null;
    return [a[0] === 'movie' ? 'movie' : 'series', String(a[1] || '').slice(0, 120), String(a[2] || '').slice(0, 300), +a[3], a[4] ? 1 : 0];
  }
  function cleanAll(o) {
    var out = {};
    for (var id in (o || {})) { var c = clean(id, o[id]); if (c) out[id] = c; }
    return out;
  }
  function read(p) {
    try { var o = JSON.parse(localStorage.getItem(LOCAL + p) || '{}') || {}; return { marks: cleanAll(o.marks), dirty: !!o.dirty }; }
    catch (e) { return { marks: {}, dirty: false }; }
  }
  function save() {
    try { localStorage.setItem(LOCAL + who, JSON.stringify({ marks: marks, dirty: dirty })); } catch (e) { CS.log('finished list not saved', e.message); }
  }
  /* the list of the profile in use (another may have been picked since the last look) */
  function ensure() {
    var p = CS.profiles.current();
    if (who === p) return;
    clearTimeout(pushTimer); pushTimer = 0;
    who = p;
    var o = read(p);
    marks = o.marks; dirty = o.dirty;
  }
  function onAccount() { return who === 'main' && !!CS.settings.authKey && !!CS.api; }
  /* removed marks are kept a while (so another device learns of the removal), then forgotten; the oldest go past MAX_DONE */
  function prune(m, now) {
    var ids = Object.keys(m).filter(function (id) { return m[id][4] || now - m[id][3] < GONE_KEPT; });
    ids.sort(function (a, b) { return m[b][3] - m[a][3]; });
    var out = {};
    ids.slice(0, MAX_DONE).forEach(function (id) { out[id] = m[id]; });
    return out;
  }
  /* -> the joined list, each title's later word */
  function join(a, b) {
    var out = {}, id;
    for (id in a) out[id] = a[id];
    for (id in b) if (!out[id] || b[id][3] > out[id][3]) out[id] = b[id];
    return out;
  }
  function readDoc(name) {
    var d = null;
    try { d = JSON.parse(name); } catch (e) { return null; }
    return d && d.v === 1 && d.marks && typeof d.marks === 'object' ? cleanAll(d.marks) : null;
  }
  /* Stremio keeps a library record's known fields only, so the list rides in its name */
  function record(t, m) {
    return {
      _id: DONE_ID, name: JSON.stringify({ v: 1, marks: m }), type: 'other', poster: null, posterShape: 'square',
      removed: true, temp: false, _ctime: t, _mtime: t,
      state: { lastWatched: t, timeWatched: 0, timeOffset: 0, overallTimeWatched: 0, timesWatched: 0, flaggedWatched: 0, duration: 0, video_id: null, watched: null, noNotif: true },
      behaviorHints: { defaultVideoId: null, featuredVideoId: null, hasScheduledVideos: false }
    };
  }
  /* the account's list joined with this device's; written back when the account lacks something of ours. -> true when ours changed */
  function sync() {
    ensure();
    if (!onAccount()) return Promise.resolve(false);
    if (syncing) return syncing;
    var mine = who, at = rev;
    syncing = CS.api.libraryGet([DONE_ID]).then(function (list) {
      if (who !== mine) return false;
      var srv = (list || []).filter(function (it) { return it && it._id === DONE_ID; })[0];
      var theirs = (srv && readDoc(srv.name)) || {};
      var before = JSON.stringify(marks);
      marks = prune(join(marks, theirs), Date.now());
      var changed = JSON.stringify(marks) !== before;
      var behind = Object.keys(marks).some(function (id) { return !theirs[id] || theirs[id][3] < marks[id][3]; }) ||
        Object.keys(theirs).some(function (id) { return !marks[id]; }); /* forgotten here: forgotten there too */
      save();
      if (!behind && !dirty) return changed;
      var t = new Date().toISOString();
      return CS.api.libraryPut([record(t, marks)]).then(function () {
        if (who === mine && rev === at) { dirty = false; save(); }
        return changed;
      });
    }).catch(function (e) { CS.log('finished list not synced', e.message); return false; })
      .then(function (c) { syncing = null; if (dirty && who === mine && rev !== at) soon(); return c; });
    return syncing;
  }
  function soon() {
    clearTimeout(pushTimer);
    pushTimer = setTimeout(function () { pushTimer = 0; sync(); }, 800);
  }

  CS.done = {
    has: function (id) { ensure(); return !!(marks[id] && marks[id][4]); },
    /* -> true when it is marked now */
    toggle: function (meta) {
      ensure();
      var on = !(marks[meta.id] && marks[meta.id][4]);
      marks[meta.id] = [meta.type === 'movie' ? 'movie' : 'series', String(meta.name || '').slice(0, 120), shortPoster(meta.id, meta.poster), Date.now(), on ? 1 : 0];
      marks = prune(marks, Date.now());
      rev++;
      if (onAccount()) { dirty = true; soon(); }
      save();
      return on;
    },
    /* the finished titles, the last marked first: {id, type, name, poster, at} */
    list: function () {
      ensure();
      return Object.keys(marks).filter(function (id) { return marks[id][4]; }).sort(function (a, b) { return marks[b][3] - marks[a][3]; }).map(function (id) {
        var m = marks[id];
        return { id: id, type: m[0], name: m[1], poster: m[2] || (/^tt\d+$/.test(id) ? 'https://images.metahub.space/poster/medium/' + id + '/img' : ''), at: m[3] };
      });
    },
    sync: sync,
    DONE_ID: DONE_ID
  };

  /* ---------- «أخبار أعمالي» ---------- */
  var NEWS_FRESH = 6 * 3600e3, NEWS_EACH = 6;
  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  function canAsk(id) { return /^(tt\d{5,10}|kitsu:\d{1,7})$/.test(id || ''); }
  function dayOf(s) { var d = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); return d ? Date.UTC(+d[1], +d[2] - 1, +d[3]) : NaN; }
  function todayOf(now) { return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()); }
  /* a date as people say it: «اليوم», «بكرة», «أمس», «يوم الخميس» this week, else «في 5 يناير» (and its year when not this one) */
  function when(s, now) {
    var at = dayOf(s);
    if (isNaN(at)) return '';
    var n = Math.round((at - todayOf(now)) / 864e5), d = new Date(at);
    if (n === 0) return 'اليوم';
    if (n === 1) return 'بكرة';
    if (n === -1) return 'أمس';
    if (n > 1 && n < 7) return 'يوم ' + DAYS[d.getUTCDay()];
    return 'في ' + d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()] + (d.getUTCFullYear() !== now.getFullYear() ? ' ' + d.getUTCFullYear() : '');
  }
  function monthOf(s) { var at = dayOf(s); if (isNaN(at)) return ''; var d = new Date(at); return MONTHS[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); }
  /* a name in «» inside Arabic words: isolated, so an English name does not turn the marks around it */
  function named(n) { return '«⁨' + n + '⁩»'; }
  function ago(s, now) { var at = dayOf(s); return isNaN(at) ? Infinity : Math.round((todayOf(now) - at) / 864e5); }

  /* -> {group, pill, text, sort} for one title's state, or null when there is nothing to tell. The groups, in the order shown:
     now (on now), soon (coming: a season, a part, a first episode), new (a part out lately), pause (a break), over (ended or cancelled
     within the year: one ended long ago is no news, its green dot says so) */
  function words(x, now) {
    now = now || new Date();
    if (!x || x.none) return null;
    var next = x.next, last = x.last, season = x.season;
    if (x.kind === 'movie') {
      var p = x.part;
      if (p && p.date && ago(p.date, now) > 0) return { group: 'new', pill: 'نزل جديد', text: 'نزل الجزء الجديد ' + named(p.name) + ' ' + when(p.date, now), sort: -dayOf(p.date) };
      if (p) return { group: 'soon', pill: 'جزء جديد', text: p.date ? named(p.name) + ' ينزل ' + when(p.date, now) : named(p.name) + ' مؤكد، وموعده ما انعلن', sort: p.date ? dayOf(p.date) : Infinity };
      if (x.state === 'upcoming') return { group: 'soon', pill: 'قريبًا', text: x.date ? 'ينزل ' + when(x.date, now) : 'موعد نزوله ما انعلن', sort: x.date ? dayOf(x.date) : Infinity };
      return null;
    }
    switch (x.state) {
      case 'airing':
        return { group: 'now', pill: 'يعرض الآن', text: next && next.date ? 'الحلقة ' + next.e + ' من الموسم ' + next.s + ' تنزل ' + when(next.date, now)
          : 'حلقات الموسم ' + (last ? last.s : '') + ' مستمرة', sort: next && next.date ? dayOf(next.date) : Infinity };
      case 'soon':
        if (next && next.date && next.e > 1) return { group: 'soon', pill: 'يرجع', text: 'يرجع بالحلقة ' + next.e + ' من الموسم ' + next.s + ' ' + when(next.date, now), sort: dayOf(next.date) };
        var s = next && next.date ? next.s : season ? season.s : 0, d = next && next.date ? next.date : season ? season.date : '';
        return { group: 'soon', pill: 'موسم جديد', text: d ? 'الموسم ' + s + ' يبدأ ' + when(d, now) : 'الموسم ' + s + ' مؤكد، وموعده ما انعلن', sort: d ? dayOf(d) : Infinity };
      case 'upcoming':
        return { group: 'soon', pill: 'جديد', text: next && next.date ? 'يبدأ عرضه ' + when(next.date, now) : 'قريبًا، وموعده ما انعلن', sort: next && next.date ? dayOf(next.date) : Infinity };
      case 'break':
        if (!last) return null;
        return { group: 'pause', pill: 'متوقف مؤقتًا', text: ago(last.date, now) > 730 ? 'ما نزل له جديد من ' + monthOf(last.date) : 'بين المواسم · آخر حلقة نزلت ' + monthOf(last.date), sort: -dayOf(last.date) };
      case 'ended':
      case 'canceled':
        if (!last || ago(last.date, now) > 365) return null;
        return { group: 'over', pill: x.state === 'ended' ? 'انتهى' : 'انلغى', text: (x.state === 'ended' ? 'انتهى بالموسم ' : 'انلغى بعد الموسم ') + last.s + ' · آخر حلقة نزلت ' + monthOf(last.date), sort: -dayOf(last.date) };
    }
    return null;
  }

  /* one line on where a title stands, for the picture at the top of «مكتبتي»: the news when there is some, else that it ended long ago.
     -> {dot, head, text} or null */
  function standing(x, now) {
    var w = words(x, now), dot = CS.news.dot(x);
    if (w) return { dot: dot, head: w.pill, text: w.text.indexOf(w.pill + ' ') ? w.text : w.text.slice(w.pill.length + 1) }; /* «انتهى» said once */
    if (dot !== 'ended') return null;
    return { dot: dot, head: x.state === 'canceled' ? 'انلغى' : 'انتهى', text: x.last && x.last.s ? 'آخر مواسمه الموسم ' + x.last.s : '' };
  }

  CS.news = {
    canAsk: canAsk,
    standing: standing,
    /* what is known of a title, however old (null: nothing yet) */
    known: function (id) { return CS.cache.get('news:' + id) || null; },
    /* a card's dot: 'airing' (red), 'ended' (green: ended or cancelled), '' none (a film, or a show between seasons or not begun) */
    dot: function (x) {
      if (!x || x.none || x.kind !== 'series') return '';
      return x.state === 'airing' ? 'airing' : x.state === 'ended' || x.state === 'canceled' ? 'ended' : '';
    },
    words: words,
    /* asks the hub for the titles not known within 6 hours, 6 a time, 3 asks at once; each answer is kept as it comes and onPart
       is called. -> {asked, failed} (asks, not titles) */
    ask: function (ids, onPart) {
      var seen = {};
      var need = (ids || []).filter(function (id) {
        if (!canAsk(id) || seen[id]) return false;
        seen[id] = 1;
        return CS.cache.age('news:' + id) > NEWS_FRESH;
      });
      if (!need.length || !CS.config.hubUrl) return Promise.resolve({ asked: 0, failed: 0 });
      var parts = [], failed = 0;
      for (var i = 0; i < need.length; i += NEWS_EACH) parts.push(need.slice(i, i + NEWS_EACH));
      return CS.pool(parts, 3, function (p) {
        return CS.fetchJson(CS.config.hubUrl + '/cat/news?ids=' + encodeURIComponent(p.join(',')), { timeout: 15000 }).then(function (r) {
          ((r && r.items) || []).forEach(function (x) { if (x && canAsk(x.id)) CS.cache.set('news:' + x.id, x); });
          if (onPart) onPart();
        }, function () { failed++; });
      }).then(function () { return { asked: parts.length, failed: failed }; });
    }
  };
})();
