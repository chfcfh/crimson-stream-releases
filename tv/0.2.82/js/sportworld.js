/*
 * Crimson Stream — Proprietary & Confidential
 * Copyright (c) 2026 محمد. All rights reserved.
 * Unauthorized copying, sharing or use of this file, by any means, is strictly prohibited.
 */
/* «رياضة», the sports world (2026-11-15): the viewer's own sports channel, not a shelf of posters.
   The screen is the home page's stage (the redesign, 2026-12-22): the words in bone on night at the right, and for a picture the
   chosen favourite's colours with its crest sewn on (a club, a league, a national team or a player): the score of its match
   while it is on, else the time left to the next one, where it stands in the race, its last five, and its headlines running along
   the foot as on a sports channel. Below the stage, one after another: the season's path (results and fixtures on one line of
   time), the league as a race of points, the side on the pitch, the news desk, the scorers, and what can be watched now. Every
   name opens its own page (club, league, player, match). Data: crimson-hub's /sport/* (free public sources), kept on the device
   so the stage draws at once and freshens behind. Favourites are kept per profile (CS.settings.sportFavs). */
(function () {
  var h = CS.h;
  var KINDS = { team: 'نادي', league: 'دوري', nation: 'منتخب', player: 'لاعب' };
  var DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var STILL = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- the hub ---------- */
  function hub(path) { return CS.config.hubUrl + '/sport/' + path; }
  /* the kept copy at once when there is one (fresh() is called with a newer one when it comes), else the hub's answer */
  function ask(path, keepMs, fresh) {
    var key = 'sp:' + path, kept = CS.cache.get(key), age = CS.cache.age(key);
    if (!CS.config.hubUrl) return Promise.reject(new Error('no hub'));
    var asking = function () {
      return CS.fetchJson(hub(path), { timeout: 20000, cache: 'no-store' }).then(function (d) {
        if (!d || d.error) throw new Error((d && d.error) || 'empty');
        CS.cache.set(key, d);
        return d;
      });
    };
    if (kept && age < keepMs) return Promise.resolve(kept);
    if (kept) { asking().then(function (d) { if (fresh) fresh(d); }, function () { /* the kept one stays */ }); return Promise.resolve(kept); }
    return asking();
  }

  /* the hub's news can come back empty for a while (the news sources turn its addresses away after many asks): the device then asks
     Bing News itself, from home. The TV may read any address and Windows reads it through its own proxy (CS.netUrl); the phone keeps
     what the hub gave */
  function newsHere(q) {
    if (window.CS_ANDROID || !q || typeof DOMParser === 'undefined') return Promise.resolve([]);
    return CS.fetchText('https://www.bing.com/news/search?q=' + encodeURIComponent(q) + '&format=rss&setlang=ar&cc=SA', { timeout: 9000, cache: 'no-store' }).then(function (x) {
      var doc = new DOMParser().parseFromString(x, 'text/xml'), since = Date.now() - 10 * 864e5;
      return Array.prototype.slice.call(doc.getElementsByTagName('item')).map(function (it) {
        var t = function (n) { var e = it.getElementsByTagName(n)[0]; return e ? e.textContent.trim() : ''; };
        var at = Date.parse(t('pubDate'));
        return { title: t('title'), source: t('News:Source').replace(/\s+on MSN$/i, ''), at: isNaN(at) ? '' : new Date(at).toISOString(), link: t('link'), image: t('News:Image'), desc: t('description').replace(/<[^>]+>/g, '').slice(0, 220) };
      }).filter(function (a) { return a.title && (!a.at || Date.parse(a.at) > since); }).slice(0, 14);
    }).catch(function () { return []; });
  }
  /* a world drawn with no news: they join it when the TV's own ask brings some (the ticker on the stage, the desk above the story) */
  function lateNews(page, stage, q, label) {
    newsHere(q).then(function (list) {
      if (!list.length || !stage.isConnected || page.querySelector('.sw-news')) return;
      var tk = ticker(list, label, function () { var n = page.querySelector('.sw-news .f'); if (n) CS.nav.focus(n); });
      if (tk) stage.appendChild(tk);
      var seg = segNews(list, label);
      if (!seg) return;
      page.insertBefore(seg, page.querySelector('.sw-about, .sw-watch'));
      var bar = stage.querySelector('.sw-segbar');
      if (bar) bar.appendChild(h('button.chip.f', { onclick: function () { var f = seg.querySelector('.f'); if (f) CS.nav.focus(f); } }, 'الأخبار'));
    });
  }
  function newsAsk(t, nation) {
    var n = nm(t);
    return nation ? 'منتخب ' + n : t && t.ar && /^ال/.test(t.ar) && t.ar.length <= 8 ? 'نادي ' + t.ar : n;
  }

  /* ---------- favourites, per profile ---------- */
  function favBox() {
    var all = CS.settings.sportFavs || (CS.settings.sportFavs = {});
    var who = CS.profiles && CS.profiles.current ? CS.profiles.current() : 'main';
    return all[who] || (all[who] = { list: [], cur: 0 });
  }
  function favs() { return favBox().list; }
  function keyOf(f) { return f.kind + ':' + f.code + ':' + f.id; }
  function isFav(kind, code, id) { return favs().some(function (f) { return f.kind === kind && f.code === code && String(f.id) === String(id); }); }
  function toggleFav(f) {
    var box = favBox(), at = box.list.map(keyOf).indexOf(keyOf(f));
    if (at >= 0) { box.list.splice(at, 1); if (box.cur >= box.list.length) box.cur = Math.max(0, box.list.length - 1); }
    else if (box.list.length >= 10) { CS.toast('عشر مفضلات بالكثير: شيل وحدة أول'); return false; }
    else box.list.push(f);
    CS.saveSettings();
    return at < 0;
  }
  function favOfTeam(t, code, nation) { return { kind: nation ? 'nation' : 'team', code: code, id: t.id, name: t.name, ar: t.ar || '', logo: t.logo || '', color: t.color || '', alt: t.alt || '' }; }

  /* ---------- words and colours ---------- */
  function nm(t) { return t ? (t.ar || t.name || '') : ''; }
  function clock(at) { return new Date(at).toLocaleTimeString('ar-SA-u-nu-latn', { hour: 'numeric', minute: '2-digit' }); }
  function day(at) {
    var d = new Date(at), now = new Date(), n = Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
    if (n === 0) return 'اليوم';
    if (n === 1) return 'بكرة';
    if (n === -1) return 'أمس';
    if (n > 1 && n < 7) return DAYS[d.getDay()];
    return d.getDate() + ' ' + MONTHS[d.getMonth()];
  }
  function when(at) { return day(at) + ' · ' + clock(at); }
  function lum(hex) {
    var c = /^#?([0-9a-f]{6})$/i.exec(hex || '');
    if (!c) return 0.1;
    var n = parseInt(c[1], 16);
    var ch = [n >> 16, (n >> 8) & 255, n & 255].map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  }
  /* the colour as a thin wash behind a line («ours» in a table); the TV's browser knows no color-mix */
  function wash(hex, a) {
    var c = /^#?([0-9a-f]{6})$/i.exec(hex || ''), n = c ? parseInt(c[1], 16) : 0xffffff;
    return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  /* a competition's own colour (ESPN gives none): crimson stays the focus's and what is live's */
  var LEAGUE_COLORS = { 'ksa.1': '#1b6b52', 'ksa.kings.cup': '#1b6b52', 'afc.champions': '#123a8c', 'eng.1': '#4b1a63', 'esp.1': '#b8362b', 'ita.1': '#0a5fa8', 'ger.1': '#8c1018', 'fra.1': '#1b3fa0', 'uefa.champions': '#16277a', 'uefa.europa': '#b4530a' };
  function leagueColor(code) { return LEAGUE_COLORS[code] || '#4a4145'; }
  function favColor(f) { return f ? (f.kind === 'league' ? leagueColor(f.code) : f.color) || '#4a4145' : '#4a4145'; }
  /* the stage's colours from a team's: its own colour owns the band; one too dark to tell from the night gives way to its second;
     words on the band are black or white, whichever reads (4.5:1) */
  function paint(el, t) {
    var a = (t && t.color) || '', b = (t && t.alt) || '';
    if (!a || lum(a) < 0.012) { if (b && lum(b) > 0.012) { var x = a; a = b; b = x; } }
    if (!a || lum(a) < 0.012) a = '#4a4145';
    if (!b || b.toLowerCase() === a.toLowerCase()) b = lum(a) > 0.5 ? '#111111' : '#ffffff';
    /* on the whole screen, so the sections under the stage take the same colours */
    var root = (el.closest && el.closest('.sw')) || el;
    root.style.setProperty('--club', a);
    root.style.setProperty('--club2', b);
    root.style.setProperty('--club-ink', lum(a) > 0.32 ? '#101010' : '#ffffff');
    root.style.setProperty('--club2-ink', lum(b) > 0.32 ? '#101010' : '#ffffff');
    /* the night under the stage takes the darker of the two (Al-Nassr's navy, not its yellow, which turns olive on black) */
    var dark = lum(b) < lum(a) && lum(b) > 0.004 ? b : a;
    root.style.setProperty('--club-tint', dark);
    /* and the lighter one marks «ours» on the night (a score, a name) */
    var light = lum(a) >= lum(b) ? a : b;
    root.style.setProperty('--club-light', lum(light) < 0.12 ? '#f5f3f3' : light);
    root.style.setProperty('--club-wash', wash(light, 0.2));
  }
  /* the away side's colours, for a match: its own, unless it is the home side's (yellow against yellow): then its second */
  function near(x, y) {
    var p = /^#?([0-9a-f]{6})$/i.exec(x || ''), q = /^#?([0-9a-f]{6})$/i.exec(y || '');
    if (!p || !q) return false;
    var a = parseInt(p[1], 16), b = parseInt(q[1], 16);
    return Math.abs((a >> 16) - (b >> 16)) + Math.abs(((a >> 8) & 255) - ((b >> 8) & 255)) + Math.abs((a & 255) - (b & 255)) < 90;
  }
  function paintAway(el, t) {
    var root = (el.closest && el.closest('.sw')) || el;
    var a = (t && t.color) || '', b = (t && t.alt) || '';
    if (!a || lum(a) < 0.012) { if (b && lum(b) > 0.012) { var x = a; a = b; b = x; } }
    if (!a || lum(a) < 0.012) a = '#8a8f98';
    if (!b || b.toLowerCase() === a.toLowerCase()) b = lum(a) > 0.5 ? '#111111' : '#ffffff';
    if (near(root.style.getPropertyValue('--club'), a)) { var y = a; a = b; b = y; }
    /* that second may be black, which the night swallows (Al-Taawoun's, beside Al-Nassr's yellow): a pale grey stands in */
    if (lum(a) < 0.012) a = '#c9cdd3';
    root.style.setProperty('--away', a);
    root.style.setProperty('--away2', b);
    root.style.setProperty('--away-ink', lum(a) > 0.32 ? '#101010' : '#ffffff');
  }
  /* ESPN draws each crest twice, for white paper and for the night: here always the night's (Juventus and the Premier League are
     black and purple on paper). One it does not have falls back to the paper's */
  function nightLogo(url, big) {
    var u = String(url || '').replace('/soccer/500/', '/soccer/500-dark/');
    return big ? u.replace(/&w=\d+&h=\d+/, '&w=500&h=500') : u;
  }
  function crest(t, cls) {
    var wrap = h('span.sw-crest' + (cls ? '.' + cls : ''));
    if (t && t.logo) {
      var src = nightLogo(t.logo, cls === 'mark' || cls === 'big');
      var img = h('img', { src: src, alt: '', loading: 'lazy', decoding: 'async' });
      img.onerror = function () { if (src !== t.logo) { src = t.logo; img.src = src; return; } img.remove(); wrap.textContent = (nm(t) || '?').replace(/^ال/, '').charAt(0); wrap.classList.add('sw-crest-text'); };
      wrap.appendChild(img);
    } else { wrap.textContent = (nm(t) || '?').replace(/^ال/, '').charAt(0); wrap.classList.add('sw-crest-text'); }
    return wrap;
  }
  /* a number of points the way it is said: نقطة واحدة، نقطتين، 3 نقاط، 11 نقطة */
  function points(n) { return n === 1 ? 'نقطة واحدة' : n === 2 ? 'نقطتين' : n <= 10 ? n + ' نقاط' : n + ' نقطة'; }
  function resultWord(r) { return r === 'W' ? 'فوز' : r === 'D' ? 'تعادل' : r === 'L' ? 'خسارة' : ''; }
  function title(text, sub) { return h('div.sw-seg-head', null, [h('h2.sw-seg-title', { text: text }), sub ? h('span.sw-seg-sub', { text: sub }) : null]); }

  /* ---------- what can be watched: the live add-ons' matches (Sports Streams…), matched by the teams' names ---------- */
  var liveItems = null, liveItemsAt = 0;
  function streamsNow() {
    /* kept two minutes; an empty answer (the add-on not answering) is asked again next time */
    if (liveItems && liveItems.length && Date.now() - liveItemsAt < 120e3) return Promise.resolve(liveItems);
    var cats = CS.addons.liveCatalogs().filter(function (c) { return c.cat.type !== 'tv'; }).slice(0, 4);
    return Promise.all(cats.map(function (c) { return CS.addons.catalog(c.addon, c.cat, {}).catch(function () { return []; }); })).then(function (lists) {
      var seen = {}; liveItems = [].concat.apply([], lists).filter(function (m) { return !seen[m.id] && (seen[m.id] = 1); });
      liveItemsAt = Date.now();
      return liveItems;
    });
  }
  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\b(al|el|fc|sc|cf|afc|club|the|de)\b/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
  }
  /* The add-ons do not name teams as ESPN does («Inter Milan» for «Internazionale», «Rennes» for «Stade Rennais», «Hamburg» for
     «Hamburg SV»), and a match that had started showed no «شاهد الحين» (the owner, 2026-11-22: 6 of a day's 21 matches found). A side
     is the same team when the names are equal, or they share a word of their own (not «real», «city», «united»…), or one word starts
     the other (inter, internazionale), or two long words start alike for 4 letters (rennes, rennais). Both sides must agree, either
     way round; the closest item wins */
  var SAID = { man: 'manchester', utd: 'united', psg: 'paris saint germain', spurs: 'tottenham', wolves: 'wolverhampton', gladbach: 'monchengladbach' };
  var COMMON = { real: 1, city: 1, united: 1, sporting: 1, athletic: 1, atletico: 1, borussia: 1, olympique: 1, stade: 1, racing: 1, deportivo: 1,
    saint: 1, town: 1, county: 1, rovers: 1, wanderers: 1, albion: 1, hotspur: 1, union: 1, dynamo: 1, sport: 1, sports: 1, calcio: 1, club: 1 };
  function words(s) { return norm(s).split(' ').map(function (w) { return SAID[w] || w; }).join(' ').split(' ').filter(Boolean); }
  function lead(a, b) { var i = 0; while (i < a.length && i < b.length && a.charAt(i) === b.charAt(i)) i++; return i; }
  function alike(team, side) {
    var a = words(team), b = words(side), best = 0;
    if (!a.length || !b.length) return 0;
    if (a.join(' ') === b.join(' ')) return 3;
    /* «Manchester City» is not «Manchester United», nor «Real Madrid» «Atlético Madrid»: common words that differ tell them apart */
    var ca = a.filter(function (x) { return COMMON[x]; }), cb = b.filter(function (y) { return COMMON[y]; });
    if (ca.length && cb.length && !ca.some(function (x) { return cb.indexOf(x) >= 0; })) return 0;
    /* a team ESPN names by a common word alone («Deportivo» for «Deportivo de A Coruña», 2026-12-20: no «شاهد»): those words
       inside the other name count a little; the other team still has to agree */
    var within = function (p, q) { return p.every(function (x) { return COMMON[x] && q.indexOf(x) >= 0; }); };
    if (within(a, b) || within(b, a)) best = 0.5;
    a.forEach(function (x) {
      if (x.length < 3 || COMMON[x]) return;
      b.forEach(function (y) {
        if (y.length < 3 || COMMON[y]) return;
        var p = lead(x, y);
        if (x === y) best = Math.max(best, 2);
        else if (p >= 4 && (p === x.length || p === y.length)) best = Math.max(best, 1.5);
        else if (p >= 4 && x.length >= 5 && y.length >= 5) best = Math.max(best, 1);
      });
    });
    return best;
  }
  function streamFor(m, items) {
    var home = m && m.home && m.home.name, away = m && m.away && m.away.name, best = null, top = 0;
    if (!norm(home) || !norm(away)) return null;
    (items || []).forEach(function (it) {
      /* «LaLiga: Real Madrid vs Celta Vigo», «Real Madrid - Celta», «Real Madrid x Celta» */
      var sides = String(it.name || '').replace(/^[^:]*:\s*/, '').split(/\s+(?:vs\.?|v\.?|x|@|-|–)\s+/i);
      if (sides.length !== 2) return;
      var pair = function (p, q) { var x = alike(home, p), y = alike(away, q); return x && y ? x + y : 0; };
      var s = Math.max(pair(sides[0], sides[1]), pair(sides[1], sides[0]));
      if (s > top) { top = s; best = it; }
    });
    return best;
  }
  /* m: the match the stream is of, handed to the match player (matchplay.js) so it need not look for it */
  function watch(item, m) { if (m && m.id && CS.matchplay) CS.matchplay.hint(item, m.id); CS.views.streams(item, { id: item.id, title: item.name }, {}); }

/* «.group» marks a row that runs sideways (nav.js: left and right stay in it, up and down go to the next one); a list that runs
   down (the race, the scorers, the side on the pitch, the picker's grid) is not one, so the arrows move in it by place */
  /* =============== the stage =============== */
  /* the score graphic: the match on now (its score and minute), else the next (the time left, counted down) */
  function bug(m, me, opts) {
    opts = opts || {};
    var box = h('div.sw-bug' + (m && m.state === 'in' ? '.on-air' : ''));
    if (!m) { box.appendChild(h('div.sw-bug-none', { text: opts.none || 'ما فيه مباراة قادمة معروفة الحين' })); return box; }
    var side = function (t, where) {
      return h('div.sw-bug-team.' + where + (me && t && t.id === me ? '.mine' : ''), null, [crest(t, 'big'), h('span.sw-bug-name', { text: nm(t) })]);
    };
    var mid = h('div.sw-bug-mid');
    if (m.state === 'in' || m.done) {
      mid.appendChild(h('div.sw-score', null, [h('span', { text: m.hs != null ? String(m.hs) : '-' }), h('i'), h('span', { text: m.as != null ? String(m.as) : '-' })]));
      mid.appendChild(h('div.sw-bug-state', null, m.state === 'in' ? [h('span.sw-live', { text: 'مباشر' }), h('span', { text: m.clock || m.detail || '' })] : [h('span', { text: 'انتهت · ' + day(m.at) })]));
    } else {
      var count = h('div.sw-count');
      mid.appendChild(count);
      mid.appendChild(h('div.sw-bug-state', null, [h('span', { text: when(m.at) })]));
      var tick = function () {
        var left = Math.max(0, Date.parse(m.at) - Date.now()), d = Math.floor(left / 864e5), hr = Math.floor(left % 864e5 / 36e5), mi = Math.floor(left % 36e5 / 6e4);
        count.innerHTML = '';
        [[d, 'يوم'], [hr, 'ساعة'], [mi, 'دقيقة']].forEach(function (x, i) {
          if (i === 0 && !d) return;
          count.appendChild(h('span.sw-count-part', null, [h('b', { text: String(x[0]).padStart(i ? 2 : 1, '0') }), h('small', { text: x[1] })]));
        });
      };
      tick();
      box._tick = tick;
    }
    box.appendChild(side(m.home, 'home'));
    box.appendChild(mid);
    box.appendChild(side(m.away, 'away'));
    box.appendChild(h('div.sw-bug-league', { text: [m.league, m.venue].filter(Boolean).join(' · ') }));
    return box;
  }
  function formStrip(form) {
    if (!form || !form.length) return null;
    return h('div.sw-form', null, [h('span.sw-mini-label', { text: 'آخر ' + form.length })].concat(form.map(function (f) {
      var m = f.m, mine = m.home && f.r ? (m.hs + '-' + m.as) : '';
      return h('span.sw-form-cell.' + (f.r || 'n'), { title: resultWord(f.r) }, [h('b', { text: resultWord(f.r).charAt(0) || '·' }), h('small', { text: mine })]);
    })));
  }
  /* where it stands: the rows around it, as a broadcast's standings graphic */
  function ladder(st, me, open) {
    if (!st || !st.around || !st.around.length) return null;
    var top = st.around[0].pts || 1;
    var rows = st.around.map(function (r) {
      var mine = r.team && r.team.id === me;
      var b = h('button.sw-ladder-row.f' + (mine ? '.mine' : ''), { onclick: function () { open(r.team); } }, [
        h('span.sw-ladder-pos', { text: String(r.pos) }), crest(r.team), h('span.sw-ladder-name', { text: nm(r.team) }),
        h('span.sw-ladder-bar', null, h('i', { style: { width: Math.max(8, Math.round((r.pts / top) * 100)) + '%' } })), h('span.sw-ladder-pts', { text: String(r.pts) })
      ]);
      return b;
    });
    var gap = st.gap > 0 ? 'يبعد ' + points(st.gap) + ' عن الصدارة' : st.pos === 1 ? 'في الصدارة' : 'متساوي مع المتصدر';
    return h('div.sw-ladder', null, [h('div.sw-mini-head', null, [h('span.sw-mini-label', { text: st.league || 'الترتيب' }), h('span.sw-ladder-gap', { text: gap })])].concat(rows));
  }
  function ticker(news, label, go) {
    if (!news || !news.length) return null;
    var line = function () { return h('span.sw-ticker-copy', null, news.slice(0, 10).map(function (n) { return h('span.sw-ticker-item', null, [h('i'), n.title]); })); };
    var run = h('span.sw-ticker-run', null, [line(), line()]);
    var seconds = Math.max(40, Math.round(news.slice(0, 10).reduce(function (s, n) { return s + n.title.length; }, 0) / 5));
    if (!STILL) run.style.animationDuration = seconds + 's';
    return h('button.sw-ticker.f', { onclick: go, 'aria-label': 'الأخبار' }, [h('span.sw-ticker-tag', { text: label }), h('span.sw-ticker-window', null, run)]);
  }

  /* =============== the sections under the stage =============== */
  /* the season's path: what is done on the right, what is to come on the left, now between them (the focus starts there) */
  function segPath(results, fixtures, me, openMatch) {
    var done = (results || []).slice(0, 8).reverse(), next = (fixtures || []).slice(0, 8);
    if (!done.length && !next.length) return null;
    var node = function (m) {
      var other = m.home && m.home.id === me ? m.away : m.home, home = m.home && m.home.id === me;
      var r = m.done ? (m.hs === m.as ? 'D' : ((m.hs > m.as) === home ? 'W' : 'L')) : '';
      return h('button.sw-node.f' + (m.done ? '.done.' + r : '.next') + (m.state === 'in' ? '.on-air' : ''), { onclick: function () { openMatch(m); } }, [
        h('span.sw-node-day', { text: m.done ? day(m.at) : when(m.at) }), crest(other),
        h('span.sw-node-vs', { text: (home ? 'ضد ' : 'عند ') + nm(other) }),
        m.done || m.state === 'in' ? h('span.sw-node-score', null, [h('b', { text: String(home ? m.hs : m.as) }), ' - ', h('span', { text: String(home ? m.as : m.hs) })])
          : h('span.sw-node-score', { text: m.league })
      ]);
    };
    var track = h('div.htrack', null, done.map(node).concat([h('div.sw-now', null, h('span', { text: 'الآن' }))]).concat(next.map(node)));
    var seg = h('section.sw-seg.sw-path', null, [title('المشوار', done.length + ' لعبها · ' + next.length + ' جاية'), h('div.row.group.sw-path-row', null, h('div.hscroll', { 'data-pad': '160' }, track))]);
    seg._start = function () { return track.querySelector('.sw-node.next') || track.querySelector('.sw-node:last-of-type'); };
    return seg;
  }
  /* the league as a race: each club a bar of its points, its rank and its name on it; the favourite in its own colour */
  function segRace(table, me, openTeam, name) {
    var g = table && table[0];
    if (!g || !g.rows || !g.rows.length) return null;
    var top = Math.max.apply(null, g.rows.map(function (r) { return r.pts || 0; })) || 1;
    var rows = g.rows.map(function (r) {
      var mine = r.team && r.team.id === me;
      return h('button.sw-race-row.f' + (mine ? '.mine' : ''), { onclick: function () { openTeam(r.team); } }, [
        h('span.sw-race-pos', { text: String(r.pos) }),
        h('span.sw-race-lane', null, h('span.sw-race-bar', { style: { width: Math.max(14, Math.round((r.pts / top) * 100)) + '%' } }, [crest(r.team), h('span.sw-race-name', { text: nm(r.team) })])),
        h('span.sw-race-pts', { text: String(r.pts) }),
        h('span.sw-race-rec', { text: r.w + ' ف · ' + r.d + ' ت · ' + r.l + ' خ' }),
        h('span.sw-race-gd', { text: (r.gd > 0 ? '+' : '') + r.gd })
      ]);
    });
    var tables = table.length > 1 ? ' · ' + table.length + ' مجموعات' : '';
    return h('section.sw-seg.sw-race', null, [title('السباق', (name || '') + tables)].concat(rows));
  }
  /* the side on the pitch: the last match's eleven in their places (our goal on the right, attacking left); else the squad by line */
  var ROWS = [/^G/, /^(LB|RB|LWB|RWB|CD|CB|SW|D)/, /^(DM|CDM)/, /^(LM|RM|CM|M\b|M$|M-)/, /^(AM|CAM|LW|RW)/, /^(F|CF|ST|LF|RF|S)/];
  function rowOf(pos) { for (var i = 0; i < ROWS.length; i++) if (ROWS[i].test(pos || '')) return i; return 3; }
  function sideOf(pos) { return /(^L|-L$|L$)/.test(pos || '') && !/^CL/.test(pos) ? 0 : /(^R|-R$|R$)/.test(pos || '') ? 2 : 1; }
  /* a short name on the pitch: the last word, kept whole for «عبد الله», «حمد الله», «نور الدين», «أبو بكر», «بن شرقي», «دي بروين» */
  function shortName(s) {
    var w = String(s || '').trim().split(/\s+/);
    var n = w.length > 1 && (/^(عبد|أبو|ابو|بن|آل|دي|دا|دو|فان)$/.test(w[w.length - 2]) || /^(الله|الدين)$/.test(w[w.length - 1])) ? 2 : 1;
    return w.slice(-n).join(' ');
  }
  /* the hub sends the whole Arabic name beside its last word: shorten it here, where «عبد الله» stays whole */
  function shortOf(p) { return /[\u0600-\u06FF]/.test(p.full || '') ? shortName(p.full) : p.name; }
  function linesOf(players, formation) {
    var keep = players.filter(function (p) { return /^G/.test(p.pos || ''); });
    var out = players.filter(function (p) { return !/^G/.test(p.pos || ''); }).sort(function (a, b) { return rowOf(a.pos) - rowOf(b.pos); });
    var counts = /^\d+(-\d+)+$/.test(formation || '') ? formation.split('-').map(Number) : null;
    if (keep.length === 1 && counts && counts.reduce(function (s, n) { return s + n; }, 0) === out.length) {
      var lines = [keep], at = 0;
      counts.forEach(function (n) { lines.push(out.slice(at, at + n)); at += n; });
      return lines;
    }
    var by = [];
    players.forEach(function (p) { var r = rowOf(p.pos); (by[r] = by[r] || []).push(p); });
    return by.filter(Boolean);
  }
  function pitch(players, openPlayer, cls, formation) {
    var lines = linesOf(players, formation);
    var field = h('div.sw-pitch' + (cls ? '.' + cls : ''), null, [h('i.sw-pitch-half'), h('i.sw-pitch-circle'), h('i.sw-pitch-box.right'), h('i.sw-pitch-box.left')]);
    lines.forEach(function (line, li) {
      line.sort(function (a, b) { return sideOf(b.pos) - sideOf(a.pos); }); /* right-footed side on top, as a team attacking left sees it */
      line.forEach(function (p, pi) {
        /* the phone's narrow pitch keeps the outer names off its edge */
        var edge = window.CS_ANDROID ? 10.5 : 8;
        var x = lines.length === 1 ? 50 : (100 - edge) - li * ((100 - 2 * edge) / (lines.length - 1)), y = (pi + 1) * (100 / (line.length + 1));
        field.appendChild(h('button.sw-player.f', { style: { right: (100 - x) + '%', top: y + '%' }, onclick: function () { if (p.id) openPlayer(p); } }, [
          h('span.sw-player-num', { text: p.num || '·' }), h('span.sw-player-name', { text: shortOf(p) })
        ]));
      });
    });
    return field;
  }
  function segSide(lineup, squad, openPlayer, note) {
    var seg = h('section.sw-seg.sw-side', null, [title('التشكيلة', note || '')]);
    if (lineup && lineup.start && lineup.start.length >= 7) { seg.appendChild(pitch(lineup.start, openPlayer, null, lineup.formation)); return seg; }
    if (!squad || !squad.length) return null;
    var by = {};
    squad.forEach(function (p) { (by[p.line || 'أخرى'] = by[p.line || 'أخرى'] || []).push(p); });
    var cols = h('div.sw-squad');
    ['حارس', 'دفاع', 'وسط', 'هجوم'].concat(Object.keys(by).filter(function (k) { return ['حارس', 'دفاع', 'وسط', 'هجوم'].indexOf(k) < 0; })).forEach(function (k) {
      if (!by[k]) return;
      cols.appendChild(h('div.sw-squad-col', null, [h('h3', { text: k })].concat(by[k].map(function (p) {
        return h('button.sw-squad-man.f', { onclick: function () { openPlayer(p); } }, [h('b', { text: p.num || '·' }), h('span', { text: p.name })]);
      }))));
    });
    seg.appendChild(cols);
    return seg;
  }
  /* how long ago, as it is said: «قبل 5 دقائق»، «قبل ساعتين»، «أمس», then the day */
  function ago(at) {
    var t = Date.parse(at);
    if (!t) return '';
    var m = Math.round((Date.now() - t) / 60000), hh = Math.round(m / 60);
    if (m < 1) return 'الحين';
    if (m < 60) return m === 1 ? 'قبل دقيقة' : m === 2 ? 'قبل دقيقتين' : m <= 10 ? 'قبل ' + m + ' دقائق' : 'قبل ' + m + ' دقيقة';
    if (hh < 24) return hh === 1 ? 'قبل ساعة' : hh === 2 ? 'قبل ساعتين' : hh <= 10 ? 'قبل ' + hh + ' ساعات' : 'قبل ' + hh + ' ساعة';
    return hh < 48 ? 'أمس' : day(at);
  }
  /* the news desk (the owner's wish, 2026-11-15: «تصميم جاذب وذكي وواضح»): a cover story, the newest that has a picture, its headline on
     it; beside it the next headlines as lines, then the rest under it in two columns, each with its picture when it has one. Each says its
     source and how long ago. No story with a picture: the newest one stands on the club's shirt. The arrows go where the eye goes. OK reads one */
  function segNews(news, label) {
    if (!news || !news.length) return null;
    var story = function (n, lead) {
      var pic = n.image || lead ? h('span.sw-story-pic' + (n.image ? '' : '.bare')) : null;
      if (n.image) {
        var img = h('img', { src: n.image, alt: '', loading: 'lazy', decoding: 'async' });
        img.onerror = function () { if (lead) { img.remove(); pic.classList.add('bare'); } else pic.remove(); };
        pic.appendChild(img);
      }
      return h('button.sw-story.f.' + (lead ? 'lead' : 'line'), { onclick: function () { read(n); } }, [
        pic,
        lead ? h('span.sw-story-shade') : null,
        h('span.sw-story-words', null, [
          h('span.sw-story-title', { text: n.title }),
          lead && n.desc ? h('span.sw-story-desc', { text: n.desc }) : null,
          h('span.sw-story-tags', null, [n.source ? h('span.sw-story-src', { text: n.source }) : null, n.at ? h('span.sw-story-ago', { text: ago(n.at) }) : null])
        ])
      ]);
    };
    var list = news.slice(0, 11), cover = list.filter(function (n) { return n.image; })[0] || list[0];
    var rest = list.filter(function (n) { return n !== cover; });
    var line = function (n) { return story(n); };
    var seg = h('section.sw-seg.sw-news', null, [title('الأخبار', label || ''), h('div.sw-news-top', null, [story(cover, true), h('div.sw-news-lines', null, rest.slice(0, 5).map(line))])]);
    if (rest.length > 5) seg.appendChild(h('div.sw-news-more', null, rest.slice(5).map(line)));
    return seg;
  }
  function read(n) {
    var pic = n.image ? h('img.sw-read-pic', { src: n.image, alt: '' }) : null;
    if (pic) pic.onerror = function () { pic.remove(); box.classList.add('plain'); };
    var box = h('div.sw-read' + (pic ? '' : '.plain'), null, [
      pic,
      h('div.sw-read-words', null, [h('h2', { text: n.title }), h('p.sw-read-meta', { text: [n.source, n.at ? when(n.at) : ''].filter(Boolean).join(' · ') }),
        h('p.sw-read-desc', { text: n.desc || 'ما وصلنا من الخبر غير عنوانه. الخبر كامل في موقع ' + (n.source || 'المصدر') + '.' }),
        h('button.btn.f.primary', { onclick: function () { CS.nav.pop(); } }, CS.iconKids('back', 'رجوع'))])
    ]);
    var el = h('section.screen.sw-reader', null, box);
    CS.nav.push({ name: 'sw-read', el: el, modal: true, defaultFocus: function () { return el.querySelector('.f'); } });
  }
  function segScorers(goals, assists, openPlayer) {
    if (!goals || !goals.length) return null;
    var top = goals[0].value || 1;
    var col = function (list, word) {
      return h('div.sw-score-col', null, [h('h3', { text: word })].concat(list.slice(0, 6).map(function (p, i) {
        return h('button.sw-scorer.f', { onclick: function () { openPlayer(p); } }, [
          h('span.sw-scorer-rank', { text: String(i + 1) }), crest(p.team), h('span.sw-scorer-name', { text: p.name }),
          h('span.sw-scorer-bar', null, h('i', { style: { width: Math.round(p.value / (list[0].value || top) * 100) + '%' } })), h('span.sw-scorer-n', { text: String(p.value) })
        ]);
      })));
    };
    return h('section.sw-seg.sw-scorers', null, [title('الهدّافون'), h('div.sw-score-cols', null, [col(goals, 'أهداف'), assists && assists.length ? col(assists, 'صناعة') : null])]);
  }
  function segAbout(about) {
    if (!about || !about.text) return null;
    return h('section.sw-seg.sw-about', null, [title('الحكاية'), h('div.sw-about-box', null, [about.image ? h('img', { src: about.image, alt: '', loading: 'lazy' }) : null,
      h('p', { text: about.text }), h('span.sw-about-src', { text: 'من ويكيبيديا' })])]);
  }
  /* what can be watched now: the favourite's matches that have a stream, then the live add-ons' whole section */
  function segWatch(matches) {
    var seg = h('section.sw-seg.sw-watch.group', null, [title('شاهد')]);
    var row = h('div.sw-watch-row');
    seg.appendChild(row);
    row.appendChild(h('button.sw-watch-all.f', { onclick: function () { CS.views.browse('sport'); } }, [h('span.sw-watch-ico', { html: CS.icon('play') }), h('span', { text: 'كل البث المباشر' })]));
    streamsNow().then(function (items) {
      (matches || []).forEach(function (m) {
        var it = streamFor(m, items);
        if (!it || !row.isConnected) return;
        row.insertBefore(h('button.sw-watch-one.f', { onclick: function () { watch(it, m); } }, [crest(m.home), h('span', { text: nm(m.home) + ' × ' + nm(m.away) }), crest(m.away), h('span.sw-live', { text: m.state === 'in' ? 'مباشر' : day(m.at) })]), row.lastChild);
      });
    }, function () { /* no live add-on answered */ });
    return seg;
  }
  /* the bar of sections at the stage's foot: one press goes down to that section */
  function segBar(page) {
    var bar = h('div.sw-segbar.group');
    page.querySelectorAll('.sw-seg').forEach(function (s) {
      var t = s.querySelector('.sw-seg-title');
      if (!t) return;
      bar.appendChild(h('button.chip.f', { onclick: function () { var f = s._start ? s._start() : s.querySelector('.f'); if (f) CS.nav.focus(f); } }, t.textContent));
    });
    return bar;
  }

  /* =============== one world: a club, a national team, a league or a player =============== */
  function openTeam(t, code) {
    if (!t || !t.id) return;
    teamPage(code, t.id);
  }
  function openMatch(m) { if (m && m.id) matchPage(m.code || '', m.id, m); }
  function openPlayer(p, code) { if (p && p.id) playerPage(code, p.id); }

  /* draws a team's world into page; me: its id. Gives back what the stage polls */
  function drawTeam(page, stage, d, code, opts) {
    var me = d.team.id;
    paint(stage, d.team);
    stage.innerHTML = '';
    stage.appendChild(h('i.sw-band'));
    stage.appendChild(h('div.sw-mark', null, crest(d.team, 'mark')));
    if (opts.rail) stage.appendChild(opts.rail);
    var line = [d.league || (d.nation ? 'منتخب' : ''), d.standing ? 'المركز ' + d.standing.pos + ' من ' + d.standing.of : '', d.standing ? d.standing.pts + ' نقطة' : ''].filter(Boolean);
    stage.appendChild(h('div.sw-id', null, [nameEl(nm(d.team)), h('div.sw-id-line', { text: line.join('   ') }), opts.favBtn || null]));
    var now = d.live || d.next;
    var b = bug(now, me);
    var act = h('div.sw-bug-acts.group');
    if (now) act.appendChild(h('button.btn.f.primary', { onclick: function () { openMatch(now); } }, CS.iconKids('list', now.state === 'in' ? 'المباراة' : 'تفاصيل المباراة')));
    b.appendChild(act);
    stage.appendChild(b);
    stage._bug = b;
    streamsNow().then(function (items) {
      var it = now && streamFor(now, items);
      if (it && act.isConnected) act.insertBefore(h('button.btn.f.watch', { onclick: function () { watch(it, now); } }, CS.iconKids('play', now.state === 'in' ? 'شاهد الحين' : 'البث')), act.firstChild);
    }, function () { });
    var side = h('div.sw-side-col');
    var lad = ladder(d.standing, me, function (t) { openTeam(t, code); });
    if (lad) side.appendChild(lad);
    var fs = formStrip(d.form);
    if (fs) side.appendChild(fs);
    stage.appendChild(side);
    var tk = ticker(d.news, nm(d.team), function () { var n = page.querySelector('.sw-news .f'); if (n) CS.nav.focus(n); });
    if (tk) stage.appendChild(tk);

    var segs = [];
    segs.push(segPath(d.results, d.fixtures, me, openMatch));
    if (d.standing) {
      var race = h('section.sw-seg.sw-race.wait', null, [title('السباق', d.standing.league)]);
      segs.push(race);
      ask('league/' + code, 5 * 60e3).then(function (L) { var r = segRace(L.table, me, function (t) { openTeam(t, code); }, L.name); if (r && race.isConnected) race.replaceWith(r); else race.remove(); }, function () { race.remove(); });
    }
    var side2 = segSide(null, d.squad, function (p) { openPlayer(p, code); }, d.squad && d.squad.length ? d.squad.length + ' لاعب' : '');
    if (side2) segs.push(side2);
    /* the eleven of the last match, when it is known, take the squad's place */
    var last = d.results && d.results[0];
    if (last && side2) ask('match/' + (last.code || code) + '/' + last.id, 6 * 3600e3).then(function (M) {
      var mine = (M.lineups || []).filter(function (l) { return (l.side === 'home' ? M.match.home : M.match.away).id === me; })[0];
      if (!mine || !side2.isConnected) return;
      var fresh = segSide(mine, null, function (p) { openPlayer(p, code); }, 'آخر تشكيلة: ' + (mine.formation || '') + ' ضد ' + nm(M.match.home.id === me ? M.match.away : M.match.home));
      if (fresh) side2.replaceWith(fresh);
    }, function () { });
    segs.push(segNews(d.news, nm(d.team)));
    segs.push(segAbout(d.about));
    segs.push(segWatch([].concat(d.live ? [d.live] : [], (d.fixtures || []).slice(0, 3))));
    segs.filter(Boolean).forEach(function (s) { page.appendChild(s); });
    stage.appendChild(segBar(page));
    if (!(d.news && d.news.length)) lateNews(page, stage, newsAsk(d.team, d.nation), nm(d.team));
    return { tick: function () { if (b._tick) b._tick(); }, live: { code: code, id: me } };
  }

  function drawLeague(page, stage, L, opts) {
    paint(stage, { color: leagueColor(L.code), alt: '#f5f3f3' });
    stage.innerHTML = '';
    stage.appendChild(h('i.sw-band'));
    stage.appendChild(h('div.sw-mark.league', null, crest({ logo: L.logo, name: L.name }, 'mark')));
    if (opts.rail) stage.appendChild(opts.rail);
    var leader = L.table && L.table[0] && L.table[0].rows[0];
    stage.appendChild(h('div.sw-id', null, [nameEl(L.name), h('div.sw-id-line', { text: [leader ? 'المتصدر: ' + nm(leader.team) + ' ' + leader.pts + ' نقطة' : '', L.scorers && L.scorers[0] ? 'الهداف: ' + L.scorers[0].name + ' (' + L.scorers[0].value + ')' : ''].filter(Boolean).join('   ') }), opts.favBtn || null]));
    var now = (L.live && L.live[0]) || (L.fixtures && L.fixtures[0]) || null;
    var b = bug(now, '');
    var act = h('div.sw-bug-acts.group');
    if (now) act.appendChild(h('button.btn.f.primary', { onclick: function () { openMatch(now); } }, CS.iconKids('list', now.state === 'in' ? 'المباراة' : 'تفاصيل المباراة')));
    b.appendChild(act);
    stage.appendChild(b);
    var side = h('div.sw-side-col');
    if (L.table && L.table[0]) {
      var st = { league: 'القمة', around: L.table[0].rows.slice(0, 5), pos: 1, gap: 0 };
      var lad = ladder(st, '', function (t) { openTeam(t, L.code); });
      if (lad) {
        var diff = L.table[0].rows[0].pts - ((L.table[0].rows[1] || {}).pts || 0);
        lad.querySelector('.sw-ladder-gap').textContent = diff > 0 ? 'الأول يسبق الثاني بـ' + points(diff) : 'الأول والثاني متساويين';
        side.appendChild(lad);
      }
    }
    stage.appendChild(side);
    var tk = ticker(L.news, L.name, function () { var n = page.querySelector('.sw-news .f'); if (n) CS.nav.focus(n); });
    if (tk) stage.appendChild(tk);
    /* the round: matches on now, then the next ones, then the last results, as one line of time */
    var segs = [];
    var round = h('section.sw-seg.sw-round', null, [title('الجولة', (L.live && L.live.length ? L.live.length + ' مباشر الحين · ' : '') + (L.fixtures || []).length + ' جاية')]);
    var track = h('div.htrack', null, [].concat((L.results || []).slice(0, 6).reverse(), L.live || [], (L.fixtures || []).slice(0, 10)).map(function (m) {
      return h('button.sw-fix.f' + (m.state === 'in' ? '.on-air' : m.done ? '.done' : ''), { onclick: function () { openMatch(m); } }, [
        h('span.sw-fix-when', { text: m.state === 'in' ? 'مباشر ' + (m.clock || '') : m.done ? 'انتهت · ' + day(m.at) : when(m.at) }),
        h('span.sw-fix-side', null, [crest(m.home), h('span', { text: nm(m.home) }), h('b', { text: m.hs != null ? String(m.hs) : '' })]),
        h('span.sw-fix-side', null, [crest(m.away), h('span', { text: nm(m.away) }), h('b', { text: m.as != null ? String(m.as) : '' })])
      ]);
    }));
    round.appendChild(h('div.row.group', null, h('div.hscroll', { 'data-pad': '120' }, track)));
    round._start = function () { return track.querySelector('.on-air') || track.querySelector('.sw-fix:not(.done)') || track.querySelector('.sw-fix'); };
    segs.push(round);
    segs.push(segRace(L.table, '', function (t) { openTeam(t, L.code); }, L.name));
    segs.push(segScorers(L.scorers, L.assists, function (p) { openPlayer(p, L.code); }));
    segs.push(segNews(L.news, L.name));
    segs.push(segWatch([].concat(L.live || [], (L.fixtures || []).slice(0, 4))));
    segs.filter(Boolean).forEach(function (s) { page.appendChild(s); });
    stage.appendChild(segBar(page));
    if (!(L.news && L.news.length)) lateNews(page, stage, L.name, L.name);
    return { tick: function () { if (b._tick) b._tick(); }, live: null };
  }

  function drawPlayer(page, stage, P, club, opts) {
    paint(stage, P.team || {});
    stage.innerHTML = '';
    stage.appendChild(h('i.sw-band'));
    stage.appendChild(h('div.sw-mark.player', null, P.photo ? h('img.sw-photo', { src: P.photo, alt: '' }) : h('span.sw-shirt', null, [h('b', { text: shortName(P.name) }), h('span.sw-big-num', { text: P.num || '' })])));
    if (opts.rail) stage.appendChild(opts.rail);
    stage.appendChild(h('div.sw-id', null, [nameEl(P.name), h('div.sw-id-line', { text: [P.team ? nm(P.team) : '', P.line || P.pos, P.num ? 'رقم ' + P.num : '', P.age ? P.age + ' سنة' : '', P.country].filter(Boolean).join('   ') }), opts.favBtn || null]));
    /* this season in numbers: the league first, then the other competitions */
    var main = (P.splits || []).filter(function (s) { return /pro league|premier|liga|serie|bundesliga|ligue/i.test(s.name); })[0] || (P.splits || [])[0];
    var nums = h('div.sw-numbers');
    if (main) {
      ['G', 'A', 'STRT', 'SOG', 'YC'].forEach(function (k) {
        var v = main.values.filter(function (x) { return x.key === k; })[0];
        if (v) nums.appendChild(h('div.sw-number', null, [h('b', { text: String(v.value) }), h('small', { text: v.ar })]));
      });
      nums.appendChild(h('div.sw-numbers-note', { text: main.name }));
    }
    var b = h('div.sw-bug.sw-bug-numbers', null, nums);
    stage.appendChild(b);
    var tk = ticker(P.news, P.name, function () { var n = page.querySelector('.sw-news .f'); if (n) CS.nav.focus(n); });
    if (tk) stage.appendChild(tk);
    var segs = [];
    if ((P.splits || []).length > 1) {
      var comp = h('section.sw-seg.sw-splits', null, [title('في كل بطولة')]);
      P.splits.forEach(function (s) {
        var pick = function (k) { var v = s.values.filter(function (x) { return x.key === k; })[0]; return v ? v.value : '-'; };
        comp.appendChild(h('button.sw-split.f', null, [h('span.sw-split-name', { text: s.name }), h('span', { text: pick('STRT') + ' أساسي' }), h('span', { text: pick('G') + ' أهداف' }), h('span', { text: pick('A') + ' صناعة' })]));
      });
      segs.push(comp);
    }
    if (club) segs.push(segPath(club.results, club.fixtures, club.team.id, openMatch));
    segs.push(segNews(P.news, P.name));
    segs.filter(Boolean).forEach(function (s) { page.appendChild(s); });
    stage.appendChild(segBar(page));
    if (!(P.news && P.news.length)) lateNews(page, stage, P.name, P.name);
    return { tick: function () { }, live: null };
  }

  /* =============== the screen that holds a world =============== */
  function worldScreen(opts) {
    var el = h('section.screen.sw' + (opts.home ? '.sw-home' : ''));
    var stage = h('div.sw-stage');
    var page = h('div.vtrack', null, [stage]);
    var box = h('div.rows.vscroll.sw-scroll', { 'data-pad': '120' }, page);
    el.appendChild(CS.views.topbar(opts.home ? 'sport' : null));
    el.appendChild(box);
    var timers = [], polled = null;
    var screen = {
      name: opts.home ? 'sportworld' : 'sportpage', el: el, tab: opts.home ? 0.75 : undefined,
      defaultFocus: function () { return el.querySelector('.sw-bug-acts .f') || el.querySelector('.sw-rail .on') || el.querySelector('.f'); },
      destroy: function () { timers.forEach(clearInterval); },
      shown: function () { if (opts.home && screen._redraw) screen._redraw(); }
    };
    /* the phone: a way back on the pages, not on the tab itself (no tab has one) */
    if (window.CS_ANDROID && !opts.home) el.appendChild(h('button.m-back', { 'aria-label': 'رجوع', html: CS.icon('back'), onclick: function () { CS.nav.pop(); } }));
    CS.nav.push(screen);
    if (CS.setBg) CS.setBg('', true);
    /* the stage's clock (the countdown) each 20 s; the favourite's live score each minute while this screen is on top */
    timers.push(setInterval(function () { if (polled && polled.tick) polled.tick(); }, 20000));
    timers.push(setInterval(function () {
      if (!polled || !polled.live || CS.nav.top() !== screen) return;
      CS.fetchJson(hub('live?t=' + polled.live.code + ':' + polled.live.id), { timeout: 12000, cache: 'no-store' }).then(function (r) {
        var m = (r.matches || [])[0], b = stage._bug;
        if (!m || !b || !b.isConnected) return;
        if (m.state === 'in' || (b.classList.contains('on-air') && m.done)) screen._redraw && screen._redraw(true);
      }, function () { });
    }, 60000));
    return { el: el, stage: stage, page: page, screen: screen, set: function (p) { polled = p; } };
  }
  function clear(page, stage) { Array.prototype.slice.call(page.children).forEach(function (c) { if (c !== stage) c.remove(); }); }
  /* f: the favourite it is for, when known: its colours and crest stand there from the first moment */
  function loading(stage, f) {
    stage.innerHTML = '';
    stage.appendChild(h('i.sw-band'));
    if (f) {
      paint(stage, { color: favColor(f), alt: f.alt });
      if (f.kind !== 'player' && f.logo) stage.appendChild(h('div.sw-mark' + (f.kind === 'league' ? '.league' : ''), null, crest(f, 'mark')));
    }
    stage.appendChild(h('div.sw-id.skel', null, CS.skel.lines([40, 60])));
    stage.appendChild(h('div.sw-bug.skel', null, CS.skel.lines([80, 50])));
  }
  /* the hub did not answer: said on the stage itself, in the colours already there, the retry where the match's button stands */
  function failed(stage, again) {
    var band = stage.querySelector('.sw-band');
    stage.innerHTML = '';
    stage.appendChild(band || h('i.sw-band'));
    stage.appendChild(h('div.sw-welcome.sw-failed', { role: 'alert' }, [
      h('h1.sw-name.long', { text: 'ما قدرنا نجيب عالمك الرياضي' }),
      h('p', { text: 'خدمة الرياضة ما ردّت. تأكد من الإنترنت وجرّب مرة ثانية.' }),
      h('div.sw-bug-acts.group', null, [h('button.btn.f.primary', { onclick: function () { again(); } }, CS.iconKids('retry', 'جرّب مرة ثانية'))])
    ]));
    CS.nav.refocus();
  }

  /* a favourite's face: its crest, or for a player his shirt number in his club's colours (his club's crest is the club's) */
  function favFace(f) {
    return f.kind === 'player' ? h('span.sw-rail-num', { text: f.num || (f.name || '?').charAt(0), style: { background: f.color || '#4a4145', color: lum(f.color) > 0.32 ? '#101010' : '#fff', borderColor: f.alt || '#fff' } })
      : crest({ logo: f.logo, name: f.ar || f.name });
  }
  /* a long name (a competition's) a size down, so its line stays clear of the card under it */
  function nameEl(text) { return h('h1.sw-name' + (String(text || '').length > 12 ? '.long' : ''), { text: text }); }
  /* the favourites as a rail of crests at the stage's top left: OK switches world, the last one adds */
  function rail(cur, pick) {
    var list = favs();
    return h('div.sw-rail.group', null, list.map(function (f, i) {
      var face = favFace(f);
      var b = h('button.sw-rail-fav.f' + (i === cur ? '.on' : ''), { onclick: function () { pick(i); }, 'aria-label': (f.ar || f.name) + ' · ' + (KINDS[f.kind] || '') }, [
        face, h('span.sw-rail-name', { text: f.ar || f.name })
      ]);
      return b;
    }).concat([h('button.sw-rail-add.f', { onclick: function () { pickFavs(); }, 'aria-label': 'المفضلات' }, [h('span.ico-wrap', { html: CS.icon('plus') }), h('span.sw-rail-name', { text: 'مفضلاتي' })])]));
  }
  /* «تابعه» on a page: the world joins (or leaves) the favourites */
  function favButton(f) {
    var on = isFav(f.kind, f.code, f.id);
    var b = h('button.btn.f.sw-fav-btn' + (on ? '.on' : ''), null, CS.iconKids(on ? 'check' : 'heart', on ? 'من مفضلاتك' : 'أضفه لمفضلاتك'));
    b.onclick = function () { var now = toggleFav(f); CS.setIcon(b, now ? 'check' : 'heart', now ? 'من مفضلاتك' : 'أضفه لمفضلاتك'); b.classList.toggle('on', now); CS.toast(now ? 'انضاف لمفضلاتك' : 'انشال من مفضلاتك'); };
    return b;
  }

  /* draws a favourite (or any entity) into a world screen */
  /* a favourite kept before its logo or number was known (or from an older list) takes them from its own world */
  function fillFav(f, o) {
    var changed = false;
    Object.keys(o).forEach(function (k) { if (o[k] && !f[k]) { f[k] = o[k]; changed = true; } });
    if (changed) CS.saveSettings();
  }
  function drawEntity(w, f, opts, again) {
    var done = function (p) { w.set(p); CS.nav.refocus(); };
    /* the hub did not answer for this one: the rail stays, another may */
    var fail = function () { failed(w.stage, again); if (opts.rail && (!opts.alive || opts.alive())) w.stage.appendChild(opts.rail); };
    if (f.kind === 'team' || f.kind === 'nation') {
      return ask('team/' + f.code + '/' + f.id, 3 * 60e3, again && function () { again(true); }).then(function (d) {
        if (opts.alive && !opts.alive()) return;
        fillFav(f, { logo: d.team.logo, color: d.team.color, alt: d.team.alt, ar: d.team.ar });
        clear(w.page, w.stage); done(drawTeam(w.page, w.stage, d, f.code, opts));
      }, fail);
    }
    if (f.kind === 'league') {
      return ask('league/' + f.code, 3 * 60e3, again && function () { again(true); }).then(function (L) {
        if (opts.alive && !opts.alive()) return;
        fillFav(f, { logo: L.logo });
        clear(w.page, w.stage); done(drawLeague(w.page, w.stage, L, opts));
      }, fail);
    }
    if (f.kind === 'player') {
      return ask('player/' + f.code + '/' + f.id, 30 * 60e3).then(function (P) {
        fillFav(f, { num: P.num, color: P.team && P.team.color, alt: P.team && P.team.alt });
        var club = P.team && P.team.id ? ask('team/' + (f.teamCode || f.code) + '/' + P.team.id, 3 * 60e3).catch(function () { return null; }) : Promise.resolve(null);
        return club.then(function (c) { if (opts.alive && !opts.alive()) return; clear(w.page, w.stage); done(drawPlayer(w.page, w.stage, P, c, opts)); });
      }, fail);
    }
    return Promise.resolve();
  }

  /* =============== which sport: football or UFC (the owner's wish, 2026-11-17: «خيار فوق يمين تبديل الرياضة») ===============
     Two segments at the stage's top right, kept per profile with the favourites. Their icons are drawn here in the app's own stroke */
  var SPORTS = [['football', 'كرة القدم', 'ball'], ['ufc', 'UFC', 'glove']];
  var SPORT_ICONS = {
    ball: '<circle cx="12" cy="12" r="8.6"/><path d="M12 8.2l3.3 2.4-1.3 3.9h-4l-1.3-3.9z"/><path d="M12 3.4v4.8M15.3 10.6l4.4-1.5M14 14.5l2.7 3.8M10 14.5l-2.7 3.8M8.7 10.6L4.3 9.1"/>',
    glove: '<path d="M6.8 11V7.6a3.3 3.3 0 0 1 3.3-3.3h4.4a3.7 3.7 0 0 1 3.7 3.7v5.4a5 5 0 0 1-5 5H10.9a4.1 4.1 0 0 1-4.1-4.1z"/><path d="M6.8 11.3h4.6a1.6 1.6 0 0 1 0 3.2H9.2"/><path d="M8.6 18.4v2.3h7.6v-2.6"/><path d="M11 4.3v3.4M14.4 4.3v3.4"/>'
  };
  function sportIcon(n) { return '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + SPORT_ICONS[n] + '</svg>'; }
  function sportOf() { return favBox().sport === 'ufc' && CS.ufc ? 'ufc' : 'football'; }
  /* go(sport) is called with the other one */
  function sportSwitch(go) {
    var cur = sportOf();
    return h('div.sw-sport.group', { role: 'tablist', 'aria-label': 'الرياضة' }, SPORTS.map(function (s) {
      var on = s[0] === cur;
      return h('button.sw-sport-btn.f' + (on ? '.on' : ''), { role: 'tab', 'aria-selected': on ? 'true' : 'false', onclick: function () { if (s[0] !== sportOf()) go(s[0]); } }, [
        h('span.sw-sport-ico', { html: sportIcon(s[2]) }), h('span', { text: s[1] })
      ]);
    }));
  }

  /* =============== the section itself («رياضة») =============== */
  function sportWorld() {
    if (!CS.config.hubUrl) { CS.views.browse('sport'); return; }
    var w = worldScreen({ home: true });
    var drawn = '', token = 0;
    /* the switch, put on the stage after each drawing (a drawing empties the stage); after a change the focus stays on it */
    function switcher() {
      return sportSwitch(function (s) {
        favBox().sport = s; CS.saveSettings();
        var f = favBox().list[favBox().cur];
        sweep(w.el, s === 'ufc' ? '#4a4145' : favColor(f), function () { draw(false, false, true); });
      });
    }
    function putSwitch(focusIt) {
      var old = w.stage.querySelector('.sw-sport');
      if (old) old.remove();
      /* one line of the remote with the favourites' rail: right from the first favourite is the switch, right from the switch the sections */
      var s = switcher(), r = w.stage.querySelector('.sw-rail'), row = w.stage.querySelector('.sw-top');
      if (!row) {
        row = h('div.sw-top.group');
        w.stage.insertBefore(row, r);
        if (r) { r.classList.remove('group'); row.appendChild(r); }
      }
      s.classList.remove('group');
      row.appendChild(s);
      if (focusIt) CS.nav.focus(s.querySelector('.on') || s.querySelector('.f'), 'instant');
    }
    /* each drawing has its number: an answer for an earlier favourite, arriving late after quick presses, is dropped */
    function draw(quiet, keepRail, keepSwitch) {
      var mine = ++token;
      var box = favBox(), list = box.list;
      if (sportOf() === 'ufc') {
        drawn = CS.ufc.key();
        CS.ufc.world(w, { quiet: quiet, keepRail: keepRail, alive: function () { return mine === token; }, again: function () { draw(true); },
          redraw: function (q, k) { draw(q, k); }, done: function () { if (mine === token) putSwitch(keepSwitch); } });
        return;
      }
      if (!list.length) { welcome(w); putSwitch(keepSwitch); return; }
      if (box.cur >= list.length) box.cur = 0;
      var f = list[box.cur];
      drawn = keyOf(f) + '|' + list.map(keyOf).join(',');
      if (!quiet) loading(w.stage, f);
      var r = rail(box.cur, function (i) {
        if (i === favBox().cur) return;
        favBox().cur = i; CS.saveSettings();
        sweep(w.el, favColor(list[i]), function () { draw(false, true); });
      });
      drawEntity(w, f, { rail: r, alive: function () { return mine === token; } }, draw).then(function () {
        if (mine !== token) return;
        putSwitch(keepSwitch);
        if (keepSwitch) return;
        var on = w.stage.querySelector('.sw-rail .on');
        /* after a change of favourite the focus stays on the rail, where the next press may go on along it */
        if (keepRail && on) { CS.nav.focus(on, 'instant'); return; }
        if (!quiet && on && (!CS.nav.current() || !w.el.contains(CS.nav.current()) || CS.nav.current().classList.contains('tab'))) CS.nav.focus(w.screen.defaultFocus() || on, 'instant');
      });
    }
    /* coming back from the picker (or after a change of favourites elsewhere): drawn again only when they changed */
    w.screen._redraw = function (force) {
      var box = favBox(), list = box.list, f = list[box.cur];
      var now = sportOf() === 'ufc' ? CS.ufc.key() : f ? keyOf(f) + '|' + list.map(keyOf).join(',') : '';
      if (force || now !== drawn) draw(!!force);
    };
    draw();
  }
  /* the channel change: the new favourite's colour sweeps across the screen (over the stage, which is drawn again under it), and the
     new world is put in at the moment it covers all of it (half way, 190 ms of 380) */
  function sweep(screenEl, color, then) {
    if (STILL) { then(); return; }
    var s = h('i.sw-sweep', { style: { background: color || '#4a4145' } });
    screenEl.appendChild(s);
    void s.offsetWidth; /* its start is laid out before it moves, or a slow TV jumps to its end */
    s.classList.add('go');
    setTimeout(then, 190);
    setTimeout(function () { s.remove(); }, 420);
  }
  function welcome(w) {
    paint(w.stage, { color: leagueColor('ksa.1'), alt: '#f5f3f3' });
    clear(w.page, w.stage);
    w.stage.innerHTML = '';
    w.stage.appendChild(h('i.sw-band'));
    var crests = h('div.sw-welcome-crests', { 'aria-hidden': 'true' });
    w.stage.appendChild(crests);
    w.stage.appendChild(h('div.sw-welcome', null, [
      h('h1.sw-name', { text: 'عالمك الرياضي' }),
      h('p', { text: 'اختر ناديك ودوريك ومنتخبك ولاعبك المفضل، ويصير هذا القسم قناتك: نتيجة مباراتهم وقت ما تلعب، والوقت الباقي على اللي بعدها، ومركزهم، وأخبارهم بالعربي، والتشكيلة، وكل شي عنهم.' }),
      h('button.btn.f.primary', { onclick: pickFavs }, CS.iconKids('heart', 'اختر مفضلاتك'))
    ]));
    /* the leagues' world meanwhile: the Saudi league, to start from */
    ask('league/ksa.1', 5 * 60e3).then(function (L) {
      if (!crests.isConnected) return;
      ((L.table && L.table[0] && L.table[0].rows) || []).slice(0, 9).forEach(function (x) { crests.appendChild(crest(x.team, 'mark')); });
      var r = segRace(L.table, '', function (t) { openTeam(t, 'ksa.1'); }, L.name);
      if (r) w.page.appendChild(r);
      var n = segNews(L.news, L.name);
      if (n) w.page.appendChild(n);
      w.page.appendChild(segWatch(L.live || []));
    }, function () { });
    CS.nav.focus(w.stage.querySelector('.f'), 'instant');
  }

  /* =============== pages: a club, a league, a player, a match =============== */
  function teamPage(code, id) {
    var w = worldScreen({});
    var nation = code === 'fifa.friendly';
    loading(w.stage);
    var go = function () {
      ask('team/' + code + '/' + id, 3 * 60e3).then(function (d) {
        clear(w.page, w.stage);
        w.set(drawTeam(w.page, w.stage, d, code, { favBtn: favButton(favOfTeam(d.team, code, nation)) }));
        CS.nav.focus(w.screen.defaultFocus(), 'instant');
      }, function () { failed(w.stage, go); });
    };
    go();
  }
  function leaguePage(code) {
    var w = worldScreen({});
    loading(w.stage);
    var go = function () {
      ask('league/' + code, 3 * 60e3).then(function (L) {
        clear(w.page, w.stage);
        w.set(drawLeague(w.page, w.stage, L, { favBtn: favButton({ kind: 'league', code: code, id: code, name: L.en || L.name, ar: L.name, logo: L.logo, color: leagueColor(code), alt: '#ffffff' }) }));
        CS.nav.focus(w.screen.defaultFocus(), 'instant');
      }, function () { failed(w.stage, go); });
    };
    go();
  }
  function playerPage(code, id) {
    var w = worldScreen({});
    loading(w.stage);
    var go = function () {
      ask('player/' + code + '/' + id, 30 * 60e3).then(function (P) {
        var club = P.team && P.team.id ? ask('team/' + code + '/' + P.team.id, 3 * 60e3).catch(function () { return null; }) : Promise.resolve(null);
        club.then(function (c) {
          clear(w.page, w.stage);
          var f = { kind: 'player', code: code, teamCode: code, id: P.id, name: P.name, ar: '', num: P.num || '', logo: P.photo || '', color: P.team && P.team.color, alt: P.team && P.team.alt };
          w.set(drawPlayer(w.page, w.stage, P, c, { favBtn: favButton(f) }));
          CS.nav.focus(w.screen.defaultFocus(), 'instant');
        });
      }, function () { failed(w.stage, go); });
    };
    go();
  }
  /* the match centre: the score graphic, the minute of each goal and card on a line of 90, both elevens on one pitch, the numbers */
  function matchPage(code, id, seed) {
    var el = h('section.screen.sw.sw-match');
    var stage = h('div.sw-stage');
    var page = h('div.vtrack', null, [stage]);
    el.appendChild(CS.views.topbar(null));
    el.appendChild(h('div.rows.vscroll.sw-scroll', { 'data-pad': '120' }, page));
    if (window.CS_ANDROID) el.appendChild(h('button.m-back', { 'aria-label': 'رجوع', html: CS.icon('back'), onclick: function () { CS.nav.pop(); } }));
    var timer = 0;
    var screen = { name: 'sw-match', el: el, defaultFocus: function () { return el.querySelector('.sw-bug-acts .f') || el.querySelector('.f'); }, destroy: function () { clearInterval(timer); } };
    CS.nav.push(screen);
    if (seed) { paint(stage, seed.home); stage.appendChild(h('i.sw-band')); stage.appendChild(bug(seed, '')); } else loading(stage);
    var draw = function (first) {
      return ask('match/' + code + '/' + id, 25e3).then(function (M) {
        var m = M.match;
        paint(stage, m.home);
        paintAway(stage, m.away);
        stage.innerHTML = '';
        Array.prototype.slice.call(page.children).forEach(function (c) { if (c !== stage) c.remove(); });
        /* a match is two sides: the home side's colours on the right, the away side's on the left */
        stage.appendChild(h('i.sw-band'));
        stage.appendChild(h('i.sw-band.away'));
        var b = bug(m, '');
        var act = h('div.sw-bug-acts.group');
        act.appendChild(h('button.btn.f', { onclick: function () { openTeam(m.home, code); } }, nm(m.home)));
        act.appendChild(h('button.btn.f', { onclick: function () { openTeam(m.away, code); } }, nm(m.away)));
        b.appendChild(act);
        stage.appendChild(b);
        streamsNow().then(function (items) {
          var it = streamFor(m, items);
          if (it && act.isConnected) act.insertBefore(h('button.btn.f.watch', { onclick: function () { watch(it, m); } }, CS.iconKids('play', m.state === 'in' ? 'شاهد الحين' : 'البث')), act.firstChild);
        }, function () { });
        /* each goal and card at its minute, home above the line and away under it */
        if ((M.events || []).length) {
          var line = h('div.sw-events', null, [h('i.sw-events-line'), h('span.sw-events-ht', { text: 'الشوط الثاني' })]);
          /* two of a side too close for their words (13 minutes; the phone's line is a quarter as long): the later one stands a step
             further out, so neither covers the other */
          var tight = window.CS_ANDROID ? 26 : 13, stepPx = window.CS_ANDROID ? 18 : 34;
          var lastAt = { home: -99, away: -99 }, step = { home: 0, away: 0 };
          M.events.filter(function (e) { return e.type !== 'sub'; }).forEach(function (e) {
            var min = Math.min(95, parseInt(e.min, 10) || 0), side = e.side || 'home';
            step[side] = min - lastAt[side] < tight ? (step[side] + 1) % (window.CS_ANDROID ? 6 : 4) : 0;
            lastAt[side] = min;
            var mark = h('span.sw-event.' + e.type + '.' + side, { style: { right: (min / 95 * 100) + '%' }, title: e.min + ' ' + e.who }, h('span', null, [h('i'), h('small', { text: e.min + ' ' + shortName(e.who) })]));
            if (step[side]) mark.style[side === 'home' ? 'paddingBottom' : 'paddingTop'] = (12 + step[side] * stepPx) + 'px';
            line.appendChild(mark);
          });
          stage.appendChild(line);
        }
        if ((M.stats || []).length) {
          var seg = h('section.sw-seg.sw-stats', null, [title('الأرقام')]);
          M.stats.forEach(function (s) {
            var a = parseFloat(s.home) || 0, c = parseFloat(s.away) || 0, sum = a + c || 1;
            seg.appendChild(h('div.sw-stat', null, [h('b', { text: s.home }), h('span.sw-stat-bars', null, [h('i.home', { style: { width: Math.round(a / sum * 100) + '%' } }), h('i.away', { style: { width: Math.round(c / sum * 100) + '%' } })]), h('b', { text: s.away }), h('span.sw-stat-name', { text: s.ar })]));
          });
          page.appendChild(seg);
        }
        (M.lineups || []).forEach(function (l) {
          if (!l.start || !l.start.length) return;
          var t = l.side === 'home' ? m.home : m.away;
          var seg = h('section.sw-seg.sw-side', null, [title(nm(t), l.formation || '')]);
          seg.appendChild(pitch(l.start, function (p) { openPlayer(p, code); }, l.side, l.formation));
          if (l.bench && l.bench.length) seg.appendChild(h('div.sw-bench', null, [h('span.sw-mini-label', { text: 'الاحتياط' })].concat(l.bench.slice(0, 12).map(function (p) { return h('span', null, (p.num ? [h('b', { text: p.num })] : []).concat([h('bdi', { text: shortOf(p) })])); }))));
          page.appendChild(seg);
        });
        /* the goals' replays of this match, while they are kept (replays.js) */
        var rs = CS.replays && CS.replays.section(id);
        if (rs) page.appendChild(rs);
        if (first) CS.nav.focus(screen.defaultFocus(), 'instant');
        clearInterval(timer);
        if (m.state === 'in') timer = setInterval(function () { if (CS.nav.top() === screen) draw(false); }, 30000);
      }, function () { if (first) failed(stage, function () { draw(true); }); });
    };
    draw(true);
  }

  /* =============== the favourites' picker ===============
     Two levels, so a competition is never chosen through its teams: on top what to follow (clubs, competitions, national teams,
     players), and only for clubs a second row of the leagues they play in. A competition (a league, the Champions League, a cup)
     is a tile of its own: following it gives its whole world */
  var PICK_KINDS = [['clubs', 'الأندية'], ['comps', 'البطولات'], ['nations', 'المنتخبات'], ['players', 'اللاعبين']];
  var PICK_LEAGUES = [['ksa.1', 'السعودي'], ['eng.1', 'الإنجليزي'], ['esp.1', 'الإسباني'], ['ita.1', 'الإيطالي'], ['ger.1', 'الألماني'], ['fra.1', 'الفرنسي']];
  function pickFavs() {
    var el = h('section.screen.sw.sw-pick');
    var head = h('div.sw-pick-head', null, [h('h1', { text: 'مفضلاتك' }), h('p', { text: 'اختر اللي تتابعه: يطلع فوق في قسم الرياضة، وتصير له قناته.' })]);
    var kinds = h('div.row.group.sw-pick-seg');
    var leagues = h('div.row.group.genre-row.sw-pick-leagues', null, h('div.hscroll', null, h('div.htrack')));
    var mine = h('div.sw-pick-mine.group');
    var body = h('div.vtrack', null, [head, mine, kinds, leagues]);
    el.appendChild(CS.views.topbar(null));
    el.appendChild(h('div.rows.vscroll.sw-scroll', { 'data-pad': '120' }, body));
    if (window.CS_ANDROID) el.appendChild(h('button.m-back', { 'aria-label': 'رجوع', html: CS.icon('back'), onclick: function () { CS.nav.pop(); } }));
    var screen = { name: 'sw-pick', el: el, defaultFocus: function () { return el.querySelector('.sw-pick-seg .on') || el.querySelector('.f'); } };
    CS.nav.push(screen);
    var grid = null, kind = 'clubs', league = 'ksa.1', turn = 0;
    function drawMine() {
      mine.innerHTML = '';
      var list = favs();
      if (!list.length) { mine.appendChild(h('p.sw-pick-none', { text: 'ما اخترت شي للحين.' })); return; }
      list.forEach(function (f) {
        mine.appendChild(h('button.sw-pick-chosen.f', { onclick: function () { toggleFav(f); drawMine(); if (grid && grid._paint) grid._paint(); } }, [favFace(f), h('span', { text: f.ar || f.name }), h('span.ico-wrap', { html: CS.icon('close') })]));
      });
    }
    drawMine();
    var isOn = function (f) { return isFav(f.kind, f.code, f.id); };
    var tiles = function (items, make, cls) {
      var g = h('div.sw-pick-grid' + (cls ? '.' + cls : ''));
      g._paint = function () { Array.prototype.forEach.call(g.querySelectorAll('.sw-pick-tile'), function (b) { b.classList.toggle('on', !!(b._f && isOn(b._f))); }); };
      items.forEach(function (it) {
        var f = make(it);
        var b = h('button.sw-pick-tile.f', { onclick: function () { toggleFav(f); paintAll(); drawMine(); } }, [crest(it), h('span', { text: nm(it) || it.name })]);
        b._f = f;
        g.appendChild(b);
      });
      g._paint();
      return g;
    };
    /* the content under the rows: one box, its grids painted together when a favourite changes */
    var paintAll = function () { if (grid) Array.prototype.forEach.call(grid.querySelectorAll('.sw-pick-grid'), function (g) { g._paint(); }); if (grid && grid._paint) grid._paint(); };
    var show = function (node) { if (grid) grid.remove(); grid = node; body.appendChild(node); };
    var compFav = function (l) { return { kind: 'league', code: l.code, id: l.code, name: l.en || l.name || l.ar, ar: l.ar, logo: l.logo || '', color: leagueColor(l.code), alt: '#ffffff' }; };
    function fill() {
      var mineTurn = ++turn;
      leagues.style.display = kind === 'clubs' ? '' : 'none';
      show(h('div.sw-pick-wait', null, CS.skel.cards(6)));
      ask('leagues', 24 * 3600e3).then(function (all) {
        if (mineTurn !== turn) return;
        var box = h('div.sw-pick-body');
        if (kind === 'clubs') {
          var lg = all.leagues.filter(function (l) { return l.code === league; })[0] || all.leagues[0];
          box.appendChild(tiles(lg.teams, function (t) { return favOfTeam(t, lg.code, false); }));
        } else if (kind === 'comps') {
          /* the leagues, then the continental competitions and the cups; each a world of its own */
          var home = all.leagues.filter(function (l) { return /\.1$/.test(l.code); }), rest = all.leagues.filter(function (l) { return !/\.1$/.test(l.code); });
          var comp = function (l) { return { id: l.code, name: l.ar, ar: l.ar, logo: l.logo || '', code: l.code }; };
          box.appendChild(h('h2.sw-pick-sub', { text: 'الدوريات' }));
          box.appendChild(tiles(home.map(comp), function (l) { return compFav(all.leagues.filter(function (x) { return x.code === l.code; })[0]); }, 'comps'));
          if (rest.length) {
            box.appendChild(h('h2.sw-pick-sub', { text: 'القارية والكؤوس' }));
            box.appendChild(tiles(rest.map(comp), function (l) { return compFav(all.leagues.filter(function (x) { return x.code === l.code; })[0]); }, 'comps'));
          }
        } else if (kind === 'nations') {
          box.appendChild(tiles(all.nations.teams, function (t) { return favOfTeam(t, all.nations.code || 'fifa.friendly', true); }));
        } else {
          var clubs = favs().filter(function (f) { return f.kind === 'team'; });
          if (!clubs.length) box.appendChild(h('p.sw-pick-none', { text: 'اختر ناديك أول من «الأندية»، وبعدها تطلع لك هنا تشكيلته تختار منها.' }));
          clubs.forEach(function (c) {
            var part = h('div.sw-pick-squad', null, [h('h2.sw-pick-sub', { text: c.ar || c.name })]);
            box.appendChild(part);
            ask('team/' + c.code + '/' + c.id, 3 * 60e3).then(function (d) {
              part.appendChild(tiles((d.squad || []).map(function (p) { return { id: p.id, name: p.num ? p.num + ' · ' + p.name : p.name, logo: p.photo || '', num: p.num }; }), function (p) {
                return { kind: 'player', code: c.code, teamCode: c.code, id: p.id, name: p.name.replace(/^\d+ · /, ''), ar: '', num: p.num || '', logo: p.logo || '', color: c.color, alt: c.alt };
              }));
            }, function () { part.appendChild(h('p.sw-pick-none', { text: 'ما قدرنا نجيب تشكيلة ' + (c.ar || c.name) })); });
          });
        }
        show(box);
        CS.nav.refocus();
      }, function () { if (mineTurn === turn) show(CS.errorState({ title: 'ما قدرنا نجيب القوائم', reason: 'خدمة الرياضة ما ردّت. جرّب بعد شوي.', retry: fill })); });
    }
    var mark = function (row, on) { Array.prototype.forEach.call(row.querySelectorAll('.chip'), function (c) { c.classList.toggle('on', c === on); }); };
    var firstKind = null;
    PICK_KINDS.forEach(function (k, i) {
      var c = h('button.chip.f' + (i ? '' : '.on'), { onclick: function () { kind = k[0]; mark(kinds, c); fill(); } }, k[1]);
      if (!i) firstKind = c;
      kinds.appendChild(c);
    });
    var tr = leagues.querySelector('.htrack');
    PICK_LEAGUES.forEach(function (k, i) {
      var c = h('button.chip.f' + (i ? '' : '.on'), { onclick: function () { league = k[0]; mark(leagues, c); fill(); } }, k[1]);
      tr.appendChild(c);
    });
    fill();
    CS.nav.focus(firstKind, 'instant');
  }

  /* the parts the UFC world (ufcworld.js) is drawn with, so both sports keep one look */
  CS.sw = {
    ask: ask, hub: hub, newsHere: newsHere, ticker: ticker, segNews: segNews, segAbout: segAbout, segBar: segBar, title: title, worldScreen: worldScreen,
    clear: clear, loading: loading, failed: failed, sweep: sweep, day: day, when: when, clock: clock, ago: ago, paint: paint, paintAway: paintAway, lum: lum,
    streamsNow: streamsNow, norm: norm, streamFor: streamFor, watch: watch, nameEl: nameEl, box: favBox, still: STILL, shortName: shortName, read: read, near: near, wash: wash, nightLogo: nightLogo
  };
  CS.views.sportWorld = sportWorld;
  CS.views.sportTeam = teamPage;
  CS.views.sportLeague = leaguePage;
  CS.views.sportMatch = matchPage;
  CS.views.sportPick = pickFavs;
})();
