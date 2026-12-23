/*
 * Crimson Stream — Proprietary & Confidential
 * Copyright (c) 2026 محمد. All rights reserved.
 * Unauthorized copying, sharing or use of this file, by any means, is strictly prohibited.
 */
/* Small helpers shared by every part of the app: DOM, fetch with a time limit, formatting, keys, the eye mark, logs. */
var CS = window.CS || {};
window.CS = CS;

CS.$ = function (id) { return document.getElementById(id); };

/* h('div.card.f', {onclick: fn, 'data-x': 1}, [children or text]) */
CS.h = function (tag, attrs, kids) {
  var parts = tag.split('.');
  var el = document.createElement(parts[0] || 'div');
  if (parts.length > 1) el.className = parts.slice(1).join(' ');
  if (attrs) for (var k in attrs) {
    var v = attrs[k];
    if (v == null || v === false) continue;
    if (k === 'text') el.textContent = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.slice(0, 2) === 'on' && typeof v === 'function') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  if (kids != null) (Array.isArray(kids) ? kids : [kids]).forEach(function (c) {
    if (c == null || c === false) return;
    el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
  });
  return el;
};

CS.sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

/* fetch with a time limit; LAN addresses get a short one so a sleeping PC never holds the screen */
CS.isLan = function (url) { return /^https?:\/\/(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.|127\.|localhost)/.test(url); };
/* the Windows version keeps the browser's protections on: other sites are read through its own window (/proxy) */
CS.netUrl = function (url, ms) {
  return CS.desktop && !window.CS_ANDROID && /^https?:/i.test(url) ? 'https://app.crimson/proxy?u=' + encodeURIComponent(url) + '&t=' + (ms || 15000) : url;
};
/* a list in a new order each time */
CS.shuffled = function (list, rnd) {
  var a = list.slice(), r = rnd || Math.random;
  for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; }
  return a;
};
/* one from each queue in turn, in an order that changes every round, until all are empty. next() -> an item, or null at the end */
CS.takeInTurn = function (queues, rnd) {
  var names = Object.keys(queues), round = [];
  return function () {
    for (var tries = 0; tries <= names.length * 2; tries++) {
      if (!round.length) {
        round = CS.shuffled(names.filter(function (n) { return queues[n].length; }), rnd);
        if (!round.length) return null;
      }
      var q = queues[round.shift()];
      if (q.length) return q.shift();
    }
    return null;
  };
};
/* the next pages of a list. fetchPage(skip) -> items; add(fresh) gets only what was not shown yet.
   A page with nothing new is passed over: Kitsu answers skip=20 with its first page again, and goes on at 40. It ends by itself:
   an empty page, three such pages in a row, a failure, or a limit if one is given. Lists may be as long as they like: only what is near the
   viewer is on the page. seen: titles to leave out, shared when several rows should not repeat each other */
CS.pager = function (fetchPage, shown, start, add, limit, seen) {
  var skip = start, busy = false, over = false, count = 0, max = limit || Infinity, step = start || 20;
  seen = seen || {};
  shown.forEach(function (m) { if (m.id) { seen[m.id] = 1; count++; } });
  return function () {
    if (busy || over) return Promise.resolve(false);
    if (count >= max) { over = true; return Promise.resolve(false); }
    busy = true;
    var tryPage = function (left) {
      return fetchPage(skip).then(function (items) {
        skip += items.pageSize || items.length || step;
        var fresh = items.filter(function (m) { if (!m.id || seen[m.id]) return false; seen[m.id] = 1; return true; });
        if (fresh.length) {
          busy = false;
          count += fresh.length;
          add(fresh);
          return true;
        }
        if (items.length && left > 1) return tryPage(left - 1);
        busy = false;
        over = true;
        return false;
      }, function () { busy = false; over = true; return false; });
    };
    return tryPage(3);
  };
};
/* «يعرض الآن» › «مكتبتي»: the soonest next episode first (one already out before one to come), those with no date last; the rest as they came */
CS.soonestFirst = function (metas) {
  return metas.map(function (m, i) { return { m: m, i: i, d: /^\d{4}-\d\d-\d\d$/.test(m.nextAir || '') ? m.nextAir : '~' }; })
    .sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : a.i - b.i; })
    .map(function (x) { return x.m; });
};
/* «يعرض الآن»: a show's next episode as people say it, from its date (YYYY-MM-DD, of the show's own country, as TMDB gives it).
   This week by its day, further by its date; '' when not known */
CS.nextEpisodeWords = function (day, now) {
  var d = /^(\d{4})-(\d\d)-(\d\d)$/.exec(day || '');
  if (!d) return '';
  now = now || new Date();
  var at = Date.UTC(+d[1], +d[2] - 1, +d[3]), n = Math.round((at - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
  if (n < 0) return 'نزلت حلقة جديدة';
  if (n === 0) return 'حلقة جديدة اليوم';
  if (n === 1) return 'حلقة جديدة بكرة';
  if (n < 7) return 'حلقة جديدة ' + ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][new Date(at).getUTCDay()];
  /* a date is longer than a day: "new" is left out so it fits a phone's poster */
  return 'حلقة ' + (+d[3]) + ' ' + ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'][+d[2] - 1];
};
/* «يعرض الآن»: which episode comes, of how many, and when (the owner, 2026-12-23: how much is left until the season ends).
   top and sub stand under the poster, line in the words on top; out: out already or today (the red dot); at: how far the season is, for its
   bar. An older hub gives no numbers: the day alone, as before */
CS.episodesWord = function (n) { return n === 1 ? 'حلقة واحدة' : n === 2 ? 'حلقتين' : n + (n % 100 >= 3 && n % 100 <= 10 ? ' حلقات' : ' حلقة'); };
CS.airingSay = function (m, now) {
  var ep = m && m.ep, said = CS.nextEpisodeWords(m && m.nextAir, now), out = /نزلت|اليوم/.test(said);
  if (!ep || !(ep.e > 0)) return said ? { top: said, sub: '', line: said, left: '', out: out, at: null } : null;
  var when = said.replace(/^نزلت حلقة جديدة$/, 'نزلت').replace(/^حلقة (جديدة )?/, 'تنزل '), of = ep.of || 0;
  if (ep.out && !said) when = 'نزلت'; /* its day is not known here: no dot */
  var aired = when === 'نزلت' ? ep.e : ep.e - 1, name = (ep.end ? 'الحلقة الأخيرة ' : 'الحلقة ') + ep.e + (of && !ep.end ? ' من ' + of : '');
  var sn = ep.s || (m && m.openSeason) || 0, season = sn > 1 ? 'الموسم ' + sn + '، ' : '', at = of ? { done: aired, now: ep.e, of: of } : null;
  if (ep.out && ep.end) return { top: 'الموسم كامل', sub: CS.episodesWord(ep.e), line: season + 'نزل كامل، ' + CS.episodesWord(ep.e), left: '', out: false, at: at };
  return { top: 'الحلقة ' + ep.e + (of ? ' من ' + of : ''), sub: (ep.end ? 'الأخيرة' + (when ? '، ' : '') : '') + when, line: season + name + (when ? ' ' + when : ''),
    left: ep.end ? 'وينتهي الموسم' : of > aired ? 'باقي ' + CS.episodesWord(of - aired) + ' وينتهي الموسم' : '', out: out, at: at };
};
/* when a live add-on's match is, in the viewer's own time: «LIVE» is «مباشر الحين», and a time as Sports Streams writes it
   («15 Nov 2026 · 19:45 UTC») becomes «اليوم 10:45 م», «بكرة …», a weekday or a date, in the digits of the rest of the app (the
   episodes', the years'). soon: a match starting within three hours says how long is left instead («بعد 45 دقيقة», «بعد ساعتين»),
   nothing to work out. Anything else stays as it came */
CS.matchWhen = function (info, now, soon) {
  var s = String(info || '').trim();
  if (/^live(\s+now)?$/i.test(s)) return 'مباشر الحين';
  var MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
  var d = /^(\d{1,2})\s+([A-Za-z]{3})[A-Za-z]*\.?\s+(\d{4})\s*[·•,-]?\s*(\d{1,2}):(\d{2})\s*UTC$/i.exec(s);
  var mon = d ? MONTHS[d[2].toLowerCase()] : null;
  if (mon == null) return s;
  var at = new Date(Date.UTC(+d[3], mon, +d[1], +d[4], +d[5]));
  now = now || new Date();
  var mins = Math.round((at - now) / 60000);
  if (soon && mins > 0 && mins <= 180) {
    if (mins < 60) return 'بعد ' + CS.minLeft(mins);
    var hrs = Math.round(mins / 60);
    return hrs === 1 ? 'بعد ساعة' : hrs === 2 ? 'بعد ساعتين' : 'بعد ' + hrs + ' ساعات';
  }
  var dayOf = function (x) { return Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()); };
  var n = Math.round((dayOf(at) - dayOf(now)) / 864e5);
  var time = at.toLocaleTimeString('ar-SA-u-nu-latn', { hour: 'numeric', minute: '2-digit' });
  if (n === 0) return 'اليوم ' + time;
  if (n === 1) return 'بكرة ' + time;
  if (n === -1) return 'أمس ' + time;
  if (n > 1 && n < 7) return ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][at.getDay()] + ' ' + time;
  return at.getDate() + ' ' + ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'][at.getMonth()] + ' ' + time;
};
/* minutes in Arabic, the way people say them */
CS.minLeft = function (n) {
  if (n === 1) return 'دقيقة';
  if (n === 2) return 'دقيقتين';
  return n + (n >= 3 && n <= 10 ? ' دقايق' : ' دقيقة');
};
CS.fetchText = function (url, opts) {
  opts = opts || {};
  var ctl = new AbortController();
  var ms = opts.timeout || (CS.isLan(url) ? 4000 : 12000);
  var max = opts.maxBytes || 12e6; /* an answer bigger than this is refused, so a broken or hostile add-on cannot freeze the app */
  var t = setTimeout(function () { ctl.abort(); }, ms);
  return fetch(CS.netUrl(url, ms), { method: opts.method || 'GET', body: opts.body, headers: opts.headers, signal: ctl.signal, cache: opts.cache || 'default' })
    .then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      var len = +r.headers.get('content-length');
      if (len && len > max) throw new Error('too large (' + Math.round(len / 1e6) + ' MB)');
      return (opts.binary ? r.arrayBuffer() : r.text()).then(function (b) {
        if ((opts.binary ? b.byteLength : b.length) > max) throw new Error('too large');
        return b;
      });
    })
    .finally(function () { clearTimeout(t); });
};
/* a title's logo (a wide picture of its name): the add-on's, else Cinemeta's picture site by its IMDb id, else '' */
CS.logoOf = function (meta) {
  if (!meta) return '';
  if (meta.logo && /^https?:/.test(meta.logo)) return meta.logo;
  var tt = /^tt\d+/.exec(meta.imdb_id || meta.id || '');
  return tt ? 'https://images.metahub.space/logo/medium/' + tt[0] + '/img' : '';
};
CS.fetchJson = function (url, opts) {
  return CS.fetchText(url, opts).then(function (t) { return JSON.parse(t); });
};

/* run tasks with at most n at once; each result comes back through onEach as soon as it is ready */
CS.pool = function (items, n, worker) {
  var i = 0, out = new Array(items.length);
  function next() {
    if (i >= items.length) return Promise.resolve();
    var k = i++;
    return Promise.resolve().then(function () { return worker(items[k], k); })
      .then(function (v) { out[k] = v; }, function (e) { out[k] = undefined; CS.log('pool item failed', String(e && e.message || e)); })
      .then(next);
  }
  var runners = [];
  for (var j = 0; j < Math.min(n, items.length); j++) runners.push(next());
  return Promise.all(runners).then(function () { return out; });
};

CS.fmtTime = function (sec) {
  if (!isFinite(sec) || sec < 0) sec = 0;
  sec = Math.floor(sec);
  var h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = sec % 60;
  return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (s < 10 ? '0' : '') + s;
};
CS.fmtSize = function (bytes) {
  if (!bytes) return '';
  var gb = bytes / 1073741824;
  return gb >= 1 ? gb.toFixed(gb >= 10 ? 0 : 1) + ' GB' : Math.round(bytes / 1048576) + ' MB';
};
/* an episode in words, for the screens */
CS.epLabel = function (season, episode) {
  return (season ? 'الموسم ' + season : 'خاص') + ' · الحلقة ' + episode;
};
/* the same as a code, for the Windows player's bar (drawn by the program itself, which does not order mixed Arabic and numbers) */
CS.epCode = function (season, episode) {
  return 'S' + (season < 10 ? '0' : '') + season + 'E' + (episode < 10 ? '0' : '') + episode;
};

/* icons, drawn: one weight everywhere, the colour of the text beside them */
var ICONS = {
  play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="none"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  down: '<path d="M12 4v12M6.5 11l5.5 5.5 5.5-5.5M5 20.5h14"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  bolt: '<path d="M13.5 2.5L5 13.5h6l-1 8 9-11.5h-6z" fill="currentColor" stroke="none"/>',
  retry: '<path d="M19.5 12a7.5 7.5 0 1 1-2.3-5.4M19.5 3.5v4h-4"/>',
  update: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="3.2"/>',
  back: '<path d="M9 5l7 7-7 7"/>',
  chevron: '<path d="M6 9l6 6 6-6"/>',
  heart: '<path d="M12 20.5s-8-4.8-8-11A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5c0 6.2-8 11-8 11z"/>',
  /* «أكملته»: a finish flag, its pole on the right (read from the right) */
  flag: '<path d="M18 21V4"/><path d="M18 4.5H7.5l2 4-2 4H18"/>',
  /* the sections' own, in the rail (views.js topbar) */
  home: '<path d="M4 11l8-7 8 7v8.5a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/>',
  film: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M8 5v14M16 5v14M4 12h16"/>',
  tv: '<rect x="3.5" y="5" width="17" height="11.5" rx="2"/><path d="M8.5 20h7"/>',
  star: '<path d="M12 4l2.4 5 5.5.7-4 3.8 1 5.5-4.9-2.7L7.1 19l1-5.5-4-3.8 5.5-.7z"/>',
  live: '<circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14"/>',
  ball: '<circle cx="12" cy="12" r="8.5"/><path d="M12 8.2l3.6 2.6-1.4 4.2H9.8l-1.4-4.2zM12 3.5v4.7M20 10l-4.4.8M17 19l-2.8-4M7 19l2.800-4M4 10l4.4.8"/>',
  shelf: '<path d="M5 4.5v15M9.5 4.5v15M14 5l4.5 14"/>',
  gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>',
  shuffle: '<path d="M17 4l3 3-3 3M17 14l3 3-3 3M4 17h3.2c1.6 0 2.7-.9 3.5-2.2l3-5.6C14.500 7.900 15.600 7 17.200 7H20M4 7h3.2c1.6 0 2.700.9 3.500 2.200M14.200 15.300c.8 1.100 1.700 1.700 3 1.700H20"/>',
  sub: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M7 14.5h5M14.5 14.5H17M7 11h2.5M12 11h5"/>',
  sound: '<path d="M5 9.5v5h3.5L13 18.5v-13L8.5 9.5zM16.500 9a4 4 0 0 1 0 6"/>',
  next: '<path d="M18 5.5v13L8.5 12zM6 5.5v13"/>',
  book: '<path d="M5 5h14v14H5zM8.5 9.5h7M8.5 13.5h4.5"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  /* «أعمال الاستديو»: a clapperboard */
  studio: '<path d="M4 10h16v8.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5z"/><path d="M4 10l-.6-2.7a1.5 1.5 0 0 1 1.1-1.8l12.4-2.8a1.5 1.5 0 0 1 1.8 1.1L19.3 6.6z"/><path d="M8.4 4.6l2.3 3.9M13.4 3.5l2.3 3.9"/>',
  /* «أعمال الكاتب»: a pen */
  pen: '<path d="M4.5 19.5l1-4.2L15.8 5a2.1 2.1 0 0 1 3 3L8.7 18.5z"/><path d="M13.7 7.1l3 3"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
  /* a list read from the right: its dots on the right */
  list: '<path d="M4 6.5h11M4 12h11M4 17.5h11"/><g fill="currentColor" stroke="none"><circle cx="19.5" cy="6.5" r="1.5"/><circle cx="19.5" cy="12" r="1.5"/><circle cx="19.5" cy="17.5" r="1.5"/></g>',
  /* «مشاهدة مع صديق»: two people */
  people: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19.5c.6-3.3 2.8-5 5.5-5s4.9 1.7 5.5 5"/><circle cx="16.6" cy="9.6" r="2.5"/><path d="M15.9 14.6c2.6-.2 4.5 1.4 5 4.6"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><g fill="currentColor" stroke="none"><circle cx="8.6" cy="8.6" r="1.35"/><circle cx="15.4" cy="15.4" r="1.35"/><circle cx="15.4" cy="8.6" r="1.35"/><circle cx="8.6" cy="15.4" r="1.35"/><circle cx="12" cy="12" r="1.35"/></g>'
};
CS.icon = function (name) {
  return '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[name] + '</svg>';
};
/* the kids of a button: its icon and its words */
CS.iconKids = function (name, text) {
  return [CS.h('span.ico-wrap', { html: CS.icon(name) }), text ? CS.h('span', { text: text }) : null];
};
/* the same, into a button already on the screen */
CS.setIcon = function (el, name, text) {
  el.innerHTML = '';
  CS.iconKids(name, text).forEach(function (k) { if (k) el.appendChild(k); });
};

/* remote keys (webOS) plus the PC keyboard for previews */
CS.KEY = {
  LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, OK: 13, BACK: 461, BACKSPACE: 8, ESC: 27,
  PLAY: 415, PAUSE: 19, PLAYPAUSE: 179, STOP: 413, REW: 412, FF: 417,
  RED: 403, GREEN: 404, YELLOW: 405, BLUE: 406, CHUP: 33, CHDOWN: 34, INFO: 457, SPACE: 32
};
CS.isBack = function (e) {
  var k = e.keyCode;
  if (k === CS.KEY.BACK || k === CS.KEY.ESC) return true;
  /* Backspace means "back" except while typing in a box */
  return k === CS.KEY.BACKSPACE && !(document.activeElement && document.activeElement.tagName === 'INPUT');
};

/* the eye (CS.eyeSvg) and the spinner (CS.spinner) are in brand.js, the identity of 2026-11-29 */

/* ---------- notes at the bottom of the screen ----------
   CS.toast(text, ms, kind) — kind: 'ok' | 'error' | 'warn' | 'info'; without it the text decides (a failure word → error,
   a done word → ok). Up to three stay stacked (newest at the bottom), so one never hides another; the same text again
   only renews its time. */
var TOAST_ICONS = { warn: '!', info: 'i' };
function toastKind(msg) {
  if (/ما قدرت|ما قدرنا|ما تثبّت|خطأ|ما فيه|مفقود|تالف|انقطع|رُفض|ما اشتغل|ما اكتمل|ما تكفي|ما لقينا|ما فتح|وقف/.test(msg)) return 'error';
  if (/^تم|انحذف|انضاف|جاهز|نزل تحديث|ضبطنا|رجّعنا|انحفظ|نسخنا/.test(msg)) return 'ok';
  if (/لحظة|يتثبّت|يتطبّق|نعيد/.test(msg)) return 'info';
  return 'info';
}
CS.toast = function (msg, ms, kind, action) {
  var box = CS.$('toast');
  if (!box) return;
  msg = String(msg == null ? '' : msg);
  kind = kind || toastKind(msg);
  var same = Array.prototype.filter.call(box.children, function (t) { return t._msg === msg && !t.classList.contains('out'); })[0];
  var t = same;
  if (!t) {
    t = CS.h('div.toast.' + kind, null, [
      CS.h('span.toast-icon', kind === 'ok' ? { html: CS.icon('check') } : kind === 'error' ? { html: CS.icon('close') } : { text: TOAST_ICONS[kind] || 'i' }),
      CS.h('span.toast-text', { text: msg }),
      /* a note that can be acted on at once (the phone, by touch) */
      action ? CS.h('button.toast-act', { onclick: function () { action.run(); } }, action.label) : null
    ]);
    t._msg = msg;
    box.appendChild(t);
    while (box.children.length > 3) box.removeChild(box.firstChild);
    requestAnimationFrame(function () { t.classList.add('show'); });
  }
  clearTimeout(t._timer);
  t._timer = setTimeout(function () {
    t.classList.add('out');
    t.classList.remove('show');
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 260);
  }, ms || 3500);
};

/* ---------- an update is here: a bar at the bottom of every screen until «حدّث الآن» ----------
   It does not go away on its own: an update used to be told in a note of a few seconds, and nobody knew. Out of the way while
   a video plays on the TV (it would sit on the subtitles), back after. The TV's remote reaches its button from the last row of a
   screen (down), or with the red key; a pointer or a touch presses it. show(version, run): run() does the update */
CS.updateBar = (function () {
  var bar = null, btn = null, run = null;
  function sync() {
    if (!bar) return;
    var t = CS.nav && CS.nav.top && CS.nav.top();
    bar.classList.toggle('away', !!(t && t.name === 'player'));
  }
  function go() {
    if (!run || !btn || btn.disabled) return;
    btn.disabled = true;
    btn.textContent = 'نحدّث…';
    run();
    setTimeout(function () { if (btn) { btn.disabled = false; btn.textContent = 'حدّث الآن'; } }, 15000); /* a refused install: it can be pressed again */
  }
  function make() {
    if (bar) return;
    btn = CS.h('button.update-go', { onclick: go }, 'حدّث الآن');
    bar = CS.h('div.update-bar', { role: 'status' }, [CS.h('span.update-icon', { html: CS.icon('update') }), CS.h('span.update-text'), btn]);
    document.body.appendChild(bar);
    setInterval(sync, 700);
    var before = CS.onAnyKey;
    CS.onAnyKey = function (e) { if (before) before(e); if (e.keyCode === 403 && bar && !bar.classList.contains('away') && !bar.classList.contains('loading')) go(); }; /* the red key */
    requestAnimationFrame(function () { bar.classList.add('show'); });
  }
  return {
    show: function (version, act) {
      run = act;
      make();
      bar.classList.remove('loading');
      bar.querySelector('.update-text').textContent = 'نزل تحديث ' + version + ' — اضغط «حدّث الآن» عشان تاخذه';
      sync();
      CS.log('update bar', version);
    },
    /* the whole Windows program on its way (desktop.js): how far it is, and no button until it is here. A slow line took
       minutes with nothing on the screen, and «حدّث الآن» seemed to do nothing (a friend's PC, 2026-11-16) */
    progress: function (version, pct, mb) {
      make();
      bar.classList.add('loading');
      bar.querySelector('.update-text').textContent = 'ينزل تحديث ' + version + ' — ' + pct + '٪' + (mb ? ' من ' + mb + ' ميقا' : '');
      sync();
    },
    /* the button, while it can be reached (nav.js: down from the last row) */
    button: function () { return bar && !bar.classList.contains('away') && !bar.classList.contains('loading') ? btn : null; }
  };
})();

/* ---------- placeholders while content is on its way (they take the shape of what comes) ---------- */
CS.skel = {
  cards: function (n) { var a = []; for (var i = 0; i < (n || 7); i++) a.push(CS.h('div.card.skeleton')); return a; },
  episodes: function (n) { var a = []; for (var i = 0; i < (n || 4); i++) a.push(CS.h('div.ep.skeleton-ep', null, [CS.h('div.ep-thumb.skeleton'), CS.h('div.skel-line.short')])); return a; },
  sources: function (n) { var a = []; for (var i = 0; i < (n || 4); i++) a.push(CS.h('div.source.skeleton-source', null, [CS.h('div.skel-line.addon'), CS.h('div.skel-line'), CS.h('div.skel-line.short')])); return a; },
  lines: function (widths) { return (widths || [70, 90, 60]).map(function (w) { return CS.h('div.skel-line', { style: { width: w + '%' } }); }); },
  buttons: function (n) { var a = []; for (var i = 0; i < (n || 2); i++) a.push(CS.h('div.skel-pill')); return a; }
};

/* ---------- a failure the viewer can act on ----------
   CS.errorState({ title, reason, retry, details, back }) → an element: what went wrong in plain words, «أعد المحاولة»
   (when there is something to retry), and the technical details — shown on the screen (the TV has no clipboard) and, in
   the Windows version, copied with «انسخ التفاصيل». */
CS.errorState = function (o) {
  var details = CS.h('pre.state-details.hidden', { text: o.details || '' });
  var btns = [];
  if (o.retry) btns.push(CS.h('button.btn.primary.f', { onclick: function () { o.retry(); } }, CS.iconKids('retry', 'جرّب مرة ثانية')));
  if (o.details) {
    btns.push(CS.h('button.btn.f', { onclick: function () {
      details.classList.toggle('hidden');
      if (CS.desktop && navigator.clipboard) navigator.clipboard.writeText(o.details).then(function () { CS.toast('نسخنا التفاصيل', 2500, 'ok'); }, function () { /* shown on the screen anyway */ });
    } }, CS.desktop ? 'انسخ التفاصيل' : 'التفاصيل'));
  }
  if (o.back) btns.push(CS.h('button.btn.f', { onclick: function () { o.back(); } }, 'رجوع'));
  return CS.h('div.state.state-error', null, [
    CS.h('div.state-icon', { text: '!' }),
    CS.h('h2.state-title', { text: o.title || 'صار خطأ' }),
    o.reason ? CS.h('p.state-text', { text: o.reason }) : null,
    btns.length ? CS.h('div.state-btns.group', null, btns) : null,
    details
  ]);
};

/* ---------- nothing here yet: what it means and the next step ---------- */
CS.emptyState = function (o) {
  return CS.h('div.state.state-empty', null, [
    CS.h('div.state-icon', ICONS[o.icon] ? { html: CS.icon(o.icon) } : { text: o.icon || '○' }),
    CS.h('h2.state-title', { text: o.title || '' }),
    o.text ? CS.h('p.state-text', { text: o.text }) : null,
    o.action ? CS.h('div.state-btns.group', null, [CS.h('button.btn.primary.f', { onclick: o.action.run }, o.action.icon ? CS.iconKids(o.action.icon, o.action.label) : o.action.label)]) : null
  ]);
};

/* ---------- a job with steps: a live bar, its share and the step it is on ---------- */
CS.progressBox = function () {
  var fill = CS.h('div.task-fill');
  var label = CS.h('span.task-label');
  var pct = CS.h('span.task-pct');
  var el = CS.h('div.task', null, [CS.h('div.task-head', null, [label, pct]), CS.h('div.task-bar', null, fill)]);
  return {
    el: el,
    set: function (share, text) {
      share = Math.max(0, Math.min(1, share || 0));
      fill.style.transform = 'scaleX(' + share + ')';
      pct.textContent = Math.round(share * 100) + '٪';
      if (text != null) label.textContent = text;
      el.classList.toggle('done', share >= 1);
    }
  };
};

/* logs: kept in memory (settings screen shows the tail) and, when a log address is set, sent to the PC */
CS.logs = [];
var logQueue = [], logTimer = 0;
CS.log = function () {
  var line = new Date().toISOString().slice(11, 23) + ' ' + Array.prototype.map.call(arguments, function (a) {
    return typeof a === 'string' ? a : JSON.stringify(a);
  }).join(' ');
  /* links keep only their site: add-on links can carry personal keys (TorBox, Real-Debrid…) */
  line = line.replace(/https?:\/\/[^\s"')]+/g, function (m) { var h = /^https?:\/\/([^\/?#]+)/.exec(m); return (h ? h[1] : '') + '/…'; });
  CS.logs.push(line);
  if (CS.logs.length > 400) CS.logs.splice(0, 100);
  keepTail();
  try { console.log(line); } catch (e) { /* no console */ }
  var to = CS.settings && CS.settings.logUrl;
  if (!to) return;
  logQueue.push(line);
  if (!logTimer) logTimer = setTimeout(function () {
    var body = logQueue.join('\n');
    logQueue = [];
    logTimer = 0;
    fetch(CS.netUrl(to, 4000), { method: 'POST', body: body }).catch(function () { /* PC off: drop */ });
  }, 800);
};
/* the last lines, kept on the PC and the phone so a crash report about this run can carry them (crash.js); the run
   before's, as it left them, in CS.lastRunLog */
var TAIL_KEY = 'cs.logTail', tailTimer = 0, pageStart = Date.now();
try { CS.lastRunLog = JSON.parse(localStorage.getItem(TAIL_KEY) || 'null'); } catch (e) { CS.lastRunLog = null; }
function keepTail() {
  if (tailTimer || !(window.chrome && window.chrome.webview)) return;
  tailTimer = setTimeout(function () {
    tailTimer = 0;
    try { localStorage.setItem(TAIL_KEY, JSON.stringify({ start: pageStart, at: Date.now(), lines: CS.logs.slice(-40) })); } catch (e) { /* storage full: none kept */ }
  }, 1500);
}
window.addEventListener('error', function (e) { CS.log('ERROR', e.message, (e.filename || '').split('/').pop() + ':' + e.lineno); });
window.addEventListener('unhandledrejection', function (e) { CS.log('REJECTED', String(e.reason && (e.reason.stack || e.reason.message) || e.reason)); });

/* luna service call (webOS only) */
CS.luna = function (uri, params) {
  return new Promise(function (resolve) {
    if (typeof PalmServiceBridge === 'undefined') return resolve({ returnValue: false, errorText: 'not webOS' });
    var b = new PalmServiceBridge();
    b.onservicecallback = function (msg) { try { resolve(JSON.parse(msg)); } catch (e) { resolve({ returnValue: false }); } };
    b.call(uri, JSON.stringify(params || {}));
    CS._bridges = CS._bridges || [];
    CS._bridges.push(b); /* keep a reference until the answer arrives */
    if (CS._bridges.length > 20) CS._bridges.shift();
  });
};
CS.isTV = typeof PalmServiceBridge !== 'undefined' || /Web0S|webOS/i.test(navigator.userAgent);
