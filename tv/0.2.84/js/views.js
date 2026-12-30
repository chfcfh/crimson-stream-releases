/*
 * Crimson Stream — Proprietary & Confidential
 * Copyright (c) 2026 محمد. All rights reserved.
 * Unauthorized copying, sharing or use of this file, by any means, is strictly prohibited.
 */
/* The screens: sign-in, home, title page, sources, search, library, settings. */
(function () {
  var h = CS.h;
  var BG_DEFAULT = 'night'; /* the night (index.html #bg-night), drawn: no picture to load. Plain behind the pages; its moon rises on the app's doors (nav.js show) */
  var bgTimer = 0, bgNow = '', bgWant = '';

  /* only the last picture asked for is shown: one asked for earlier that arrives later (a poster passed on the way) is dropped,
     and a picture that does not load gives the plain background, not the last title's */
  function setBg(url, now) {
    url = url || BG_DEFAULT;
    bgWant = url;
    clearTimeout(bgTimer);
    if (url === bgNow) return;
    bgTimer = setTimeout(function () {
      var art = CS.$('bg-art');
      /* the night: the title's picture fades away from over it */
      if (url === BG_DEFAULT) {
        bgNow = url;
        CS.$('bg').classList.remove('title-art');
        art.style.opacity = 0;
        return;
      }
      var img = new Image();
      img.onerror = function () { if (bgWant === url) setBg(BG_DEFAULT, true); };
      img.onload = function () {
        if (bgWant !== url) return;
        bgNow = url;
        art.style.opacity = 0;
        CS.$('bg').classList.add('title-art'); /* the phone darkens a title's picture behind its words */
        setTimeout(function () { if (bgWant === url) { art.style.backgroundImage = 'url("' + url + '")'; art.style.opacity = 1; } }, 180);
      };
      img.src = url;
    }, now ? 0 : 380);
  }
  CS.setBg = setBg;

  function section(cls) { return h('section.screen.' + cls); }
  /* the phone: a way back on the screen, for a hand that does not know the system's gesture */
  function addBack(el) {
    if (window.CS_ANDROID) el.appendChild(h('button.m-back', { 'aria-label': 'رجوع', html: CS.icon('back'), onclick: function () { CS.nav.pop(); } }));
  }

  /* ---------- «TorBox» at the top left (the owner, 2026-11-28: «يطلع لهم فوق يسار نقطة خضره متصل وسليم»): the TorBox key inside the
     account's «Torrentio ⚡ Cloud» link, asked of that add-on (its /status.json gives the state only, never the key) when the screens
     are drawn, at most every 30 minutes. A friend's sources all failed with an old key in his link while others played. No cloud
     add-on, or one too old to say: nothing shown ---------- */
  var SRC = { state: '', until: '', at: 0, asking: false };
  var SRC_SAY = {
    ok: ['ok', 'TorBox', 'TorBox متصل وسليم'],
    soon: ['warn', 'TorBox', 'اشتراك TorBox ينتهي قريب'],
    free: ['warn', 'TorBox: مجاني', 'حساب TorBox مجاني: أغلب المصادر تحتاج اشتراك مدفوع'],
    expired: ['bad', 'TorBox: انتهى', 'اشتراك TorBox انتهى. جدّده من موقع TorBox وترجع المصادر تشتغل'],
    'bad-key': ['bad', 'TorBox: المفتاح', 'مفتاح TorBox في رابط «Torrentio ⚡ Cloud» ما يشتغل. افتح torrentio-cloud.aeneme9.workers.dev وسوّ رابط جديد بمفتاحك الحالي، وركّبه في Stremio بدال القديم'],
    unknown: ['idle', 'TorBox', 'ما قدرنا نتحقق من TorBox الحين، نجرّب بعد شوي']
  };
  function srcAddon() { return CS.addons.all().filter(function (a) { return a.manifest && a.manifest.id === CS.config.cloudId; })[0] || null; }
  function srcCheck() {
    var a = srcAddon();
    if (!a) { SRC.state = ''; return; }
    if (SRC.asking || Date.now() - SRC.at < 30 * 60e3) return;
    SRC.asking = true;
    SRC.at = Date.now();
    CS.fetchJson(a.base + '/status.json', { timeout: 12000, cache: 'no-store' }).then(function (r) {
      var s = r && SRC_SAY[r.state] ? r.state : 'unknown';
      var left = r && r.until ? Date.parse(r.until) - Date.now() : 0;
      if (s === 'ok' && left > 0 && left < 3 * 86400e3) s = 'soon';
      SRC.state = s;
      SRC.until = r && r.until || '';
      CS.log('torbox status', s);
    }, function (e) {
      /* an add-on from before this check answers 404: nothing to say then */
      SRC.state = /404/.test(e && e.message || '') ? '' : 'unknown';
    }).then(function () { SRC.asking = false; srcPaint(); });
  }
  function srcWords() {
    var w = SRC_SAY[SRC.state];
    if (!w) return null;
    var until = SRC.until && (SRC.state === 'ok' || SRC.state === 'soon') ? ' — اشتراكك لين ' + new Date(SRC.until).toLocaleDateString('ar-SA-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
    return { kind: w[0], label: w[1], said: w[2] + until };
  }
  function srcPaint() {
    var w = srcWords();
    Array.prototype.forEach.call(document.querySelectorAll('.tab-src'), function (b) {
      b.hidden = !w;
      b.classList.toggle('f', !!w); /* the remote passes it by while it says nothing */
      if (!w) return;
      b.className = b.className.replace(/\bsrc-(ok|warn|bad|idle)\b/g, '').trim() + ' src-' + w.kind;
      b.querySelector('.src-word').textContent = w.label;
      b.setAttribute('aria-label', w.said);
      b.title = w.said;
    });
  }
  function srcButton() {
    var b = h('button.tab.tab-src.f', { hidden: true, onclick: function () { var w = srcWords(); if (w) CS.toast(w.said, w.kind === 'bad' ? 12000 : 6000, w.kind === 'bad' ? 'error' : null); } },
      [h('span.src-dot'), h('span.src-word')]);
    setTimeout(function () { srcPaint(); srcCheck(); }, 0);
    return b;
  }

  function topbar(active) {
    var T = {
      home: { id: 'home', label: 'الرئيسية', go: function () { CS.nav.popToRoot(); } },
      movie: { id: 'movie', label: 'أفلام', go: function () { browse('movie'); } },
      series: { id: 'series', label: 'مسلسلات', go: function () { browse('series'); } },
      anime: { id: 'anime', label: 'أنمي', go: function () { browse('anime'); } },
      airing: CS.config.hubUrl ? { id: 'airing', label: 'يعرض الآن', go: function () { airing(); } } : null,
      /* the sports world (sportworld.js): the favourites' clubs, leagues, national teams and players from the hub, and the live
         add-ons' matches to watch. Without the hub, only the live add-ons' rows */
      sport: CS.config.hubUrl || CS.addons.liveCatalogs().length ? { id: 'sport', label: 'رياضة', go: function () { if (CS.config.hubUrl && CS.views.sportWorld) CS.views.sportWorld(); else browse('sport'); } } : null,
      random: { id: 'random', label: 'عشوائي', go: function () { rollOptions(); } },
      search: { id: 'search', label: 'بحث', go: function () { CS.views.search(); } },
      library: { id: 'library', label: 'مكتبتي', go: function () { CS.views.library(); } },
      downloads: CS.downloads ? { id: 'downloads', label: 'التحميلات', go: function () { CS.views.downloads(); } } : null,
      settings: { id: 'settings', label: 'الإعدادات', go: function () { CS.views.settings(); } }
    };
    var ICON = { home: 'home', search: 'search', movie: 'film', series: 'tv', anime: 'anime', airing: 'live', sport: 'ball', random: 'shuffle', library: 'shelf', downloads: 'down', settings: 'gear' };
    var phone = !!window.CS_ANDROID, bar;
    /* the phone's bar at the bottom, in the owner's order (2026-11-13): search second, the three kinds, then random. What is on now
       (2026-11-14) follows the kinds, and sports (2026-11-15) follow it. The TV's and the PC's stand in a rail at the right edge
       (the redesign, 2026-12-22): icons alone, their words when the remote or the pointer is on it */
    var order = phone ? ['home', 'search', 'movie', 'series', 'anime', 'airing', 'sport', 'random', 'library', 'downloads', 'settings']
      : ['home', 'search', 'movie', 'series', 'anime', 'airing', 'sport', 'library', 'random', 'downloads', 'settings'];
    var tabs = order.map(function (k) { return T[k]; }).filter(Boolean);
    var tab = function (t) {
      return alive(h('button.tab.f' + (t.id === active ? '.on' : ''), { 'aria-label': t.label, onclick: function () {
        if (t.id !== active) { t.go(); return; }
        /* the section already open: back into its page (search: into its box, ready to type) */
        var box = active === 'search' && bar.parentNode && bar.parentNode.querySelector('.search-input');
        if (box) { CS.nav.focus(box); if (CS.desktop && !phone) box.focus(); }
        else if (!phone) CS.nav.leaveRail();
      } }, CS.liveIcon.kids(ICON[t.id], t.label)));
    };
    /* its icon plays a scene of its section when the remote or the pointer comes to it (liveicons.js) */
    function alive(b) { b._onFocus = CS.liveIcon.over; return b; }
    if (phone) {
      /* more than a phone's width: the bar slides, and the open section is brought to its middle */
      setTimeout(function () {
        var nav = bar.querySelector('.tabs'), on = nav && nav.querySelector('.tab.on');
        if (!on || nav.scrollWidth <= nav.clientWidth + 1) return;
        var nb = nav.getBoundingClientRect(), ob = on.getBoundingClientRect();
        nav.scrollLeft += (ob.left + ob.width / 2) - (nb.left + nb.width / 2);
      }, 0);
      /* a thumb has no hover: the section just opened plays its scene once */
      if (CS.touched) setTimeout(function () { var on = bar.isConnected && bar.querySelector('.tab.on'); if (on) CS.liveIcon.play(on); }, 160);
      bar = h('header.topbar', null, [h('nav.tabs.group', null, tabs.map(tab)), srcButton()]);
      return bar;
    }
    var items = tabs.map(tab), last = items.pop(); /* the settings stay last */
    items = items.concat([
      /* the home page: a random pick with the last choices, in one press */
      active === 'home' ? alive(h('button.tab.tab-dice.f', { 'aria-label': 'اختر لي بآخر اختياراتك', title: 'اختر لي بآخر اختياراتك', onclick: function () { rollResult(CS.roll.choices()); } },
        CS.liveIcon.kids('dice', 'اختر لي'))) : null,
      /* watching with a friend (the phone has no part in it yet): what the room is doing, one press away */
      CS.together && CS.config.hubUrl ? alive(h('button.tab.tab-dice.tab-room.f' + (CS.together.status() ? '.in-room' : ''), { 'aria-label': 'مشاهدة مع صديق', title: 'مشاهدة مع صديق', onclick: function () { together(); } },
        CS.liveIcon.kids('people', CS.together.status() ? 'في غرفة' : 'مع صديق'))) : null,
      last,
      /* who is watching: shown once there is more than one profile (the phone has it in settings) */
      CS.profiles.askAtStart() ? alive(h('button.tab.tab-pf.f', { 'aria-label': 'تبديل الملف', title: CS.profiles.name(CS.profiles.get(CS.profiles.current())), onclick: function () { profiles(false); } },
        [avatar(CS.profiles.get(CS.profiles.current())), h('span', { text: CS.profiles.name(CS.profiles.get(CS.profiles.current())) })])) : null
    ]).filter(Boolean);
    bar = h('header.topbar.rail.group', null, [
      h('div.brand', { 'aria-label': 'Crimson Stream' }, [CS.eyeLife ? CS.eyeLife.make() : h('span.brand-eye', { html: CS.eyeSvg() }), h('span.brand-word', { html: CS.wordmarkSvg() })]),
      h('nav.tabs', null, items),
      /* TorBox's state (the phone: at the top left of the screen, mobile.css) and the time, at the rail's foot */
      srcButton(),
      h('div.clock', { 'data-clock': 1 })
    ]);
    return bar;
  }

  /* a row's name: the usual ones in Arabic, any other as its add-on wrote it */
  var CAT_NAMES = { popular: 'الأشهر', top: 'الأشهر', trending: 'الرائج', featured: 'مختارات', new: 'الجديد', latest: 'الجديد' };
  function catName(cat) {
    var n = cat.name || cat.id || '';
    return CAT_NAMES[n.toLowerCase()] || n;
  }

  /* what a catalog holds, whatever add-on it comes from */
  function kindOf(c) {
    var a = c.addon && c.addon.manifest || {};
    if (c.cat.type === 'anime' || /kitsu|anime/i.test((a.id || '') + ' ' + (a.name || '') + ' ' + (c.cat.name || c.cat.id || ''))) return 'anime';
    return c.cat.type === 'movie' || c.cat.type === 'series' ? c.cat.type : 'other';
  }
  var ROW_NAMES = {
    movie: { 'الأشهر': 'أشهر الأفلام', 'الرائج': 'أفلام رائجة', 'مختارات': 'أفلام مختارة', 'الجديد': 'أفلام جديدة' },
    series: { 'الأشهر': 'أشهر المسلسلات', 'الرائج': 'مسلسلات رائجة', 'مختارات': 'مسلسلات مختارة', 'الجديد': 'مسلسلات جديدة' }
  };
  var ANIME_NAMES = [[/trending/i, 'أنمي رائج'], [/airing/i, 'أنمي يعرض الحين'], [/popular/i, 'أشهر الأنمي'], [/rated|top/i, 'أعلى الأنمي تقييمًا']];
  /* «رياضة»: the names of live lists and of sports in Arabic, as Sports Streams and most sports add-ons write them; any other as written */
  var SPORT_NAMES = {
    'live now': 'مباشر الحين', live: 'مباشر الحين', today: 'مباريات اليوم', football: 'كرة القدم', soccer: 'كرة القدم', basketball: 'كرة السلة',
    'american football': 'كرة القدم الأمريكية', hockey: 'الهوكي', 'ice hockey': 'هوكي الجليد', baseball: 'البيسبول', 'motor sports': 'سباقات السيارات',
    'motor sport': 'سباقات السيارات', motorsport: 'سباقات السيارات', 'formula 1': 'فورمولا 1', f1: 'فورمولا 1', 'fight (ufc, boxing)': 'نزالات UFC والملاكمة',
    fight: 'النزالات', fighting: 'النزالات', boxing: 'الملاكمة', mma: 'الفنون القتالية', wrestling: 'المصارعة', tennis: 'التنس', rugby: 'الرغبي',
    golf: 'الغولف', billiards: 'البلياردو', snooker: 'السنوكر', afl: 'الكرة الأسترالية', darts: 'السهام', cricket: 'الكريكت', volleyball: 'الكرة الطائرة',
    handball: 'كرة اليد', cycling: 'الدراجات', other: 'رياضات ثانية', sports: 'رياضة', sport: 'رياضة'
  };
  function sportName(n) { return SPORT_NAMES[String(n || '').trim().toLowerCase()] || n || ''; }
  /* a match's line: when it is (the viewer's time), then what it is: its sport and its league. A channel's code
     (AU-FOX-SPORTS-502-HD) is left out */
  function isOnNow(m) { return /^live(\s+now)?$/i.test(String(m && m.releaseInfo || '').trim()); }
  function liveWhat(m) {
    var g = (m.genres || []).filter(function (x) { return x && !/^[A-Z0-9]+(-[A-Z0-9]+)+$/.test(x); });
    return [g[0] ? sportName(g[0]) : '', g[1] || ''].filter(Boolean).join(' · ');
  }
  function liveLine(m) { return [CS.matchWhen(m.releaseInfo), liveWhat(m)].filter(Boolean).join('   '); }
  /* the line under a name (the hero's, a title page's). A match on now opens it with the red «مباشر» of its card, then what it is
     (a right-to-left mark first: a league's English name must not turn the line round) */
  function fillLine(el, m, text) {
    el.textContent = '';
    if (!CS.addons.isLive(m.type) || !isOnNow(m)) { el.textContent = String(text != null ? text : metaLine(m)).split('   ').join('\u2003\u200f'); return el; } /* one wide space each, or the year reads as part of the length */
    el.appendChild(h('span.live-pill', { text: 'مباشر' }));
    el.appendChild(document.createTextNode('‏' + liveWhat(m)));
    return el;
  }
  /* a row's name for the viewer. Only a catalog with a name of its own still shows it */
  function rowName(c) {
    if (CS.addons.isLive(c.cat.type)) return sportName(c.cat.name || c.cat.id);
    var n = catName(c.cat), kind = kindOf(c), known = ROW_NAMES[kind] && ROW_NAMES[kind][n];
    if (known) return known;
    if (kind === 'anime') {
      var hit = ANIME_NAMES.filter(function (x) { return x[0].test(n); })[0];
      return hit ? hit[1] : n.replace(/kitsu/i, '').trim() || 'أنمي';
    }
    if (/public\s*domain/i.test(n)) return 'أفلام ملكية عامة';
    if (/أفلام|مسلسلات/.test(n)) return n; /* its name already says */
    return n + (kind === 'movie' ? ' — أفلام' : kind === 'series' ? ' — مسلسلات' : '');
  }
  function isPopular(c) { return /popular|^top$/i.test(c.cat.name || '') || /popular/i.test(c.cat.id || ''); }
  function hasGenres(c) { return (c.cat.extra || []).some(function (x) { return x.name === 'genre' && x.options && x.options.length; }); }
  /* a kind's list to ask by genre: "airing" holds only what is on now (3 action anime, against hundreds), the popular list is the widest */
  function widestByGenre(cats) {
    var able = cats.filter(hasGenres);
    return able.filter(isPopular)[0] || able[0] || null;
  }
  function arabicGenres(c) {
    var seen = {};
    return c.cat.extra.filter(function (x) { return x.name === 'genre'; })[0].options.filter(function (o) { var n = genreName(o); if (!n || seen[n]) return false; seen[n] = 1; return true; });
  }
  /* the home page opens with the most popular of movies, series and anime */
  function homeTops(cats) {
    var tops = ['movie', 'series', 'anime'].map(function (kind) {
      var mine = cats.filter(function (c) { return kindOf(c) === kind; });
      return mine.filter(isPopular)[0] || mine[0];
    }).filter(Boolean);
    return tops.length ? tops : cats.slice(0, 3);
  }
  /* and its anime row is this season's, the most popular first («أشهر أنمي الخريف», findbar.js CS.anilist.seasonList), in place of the
     add-on's most popular of all time (the owner, 2026-11-18). That list still comes as a row of its own further down. If AniList does not
     answer, the add-on's list takes the row. The season is today's: a new one brings its own row */
  function seasonTops(tops) {
    if (!CS.anilist) return tops;
    return tops.map(function (c) {
      if (kindOf(c) !== 'anime') return c;
      var s = CS.anilist.seasonList(), mine = false;
      return {
        key: 'anilist-season:' + s.id, cat: { type: 'anime', id: 'season', name: 'أشهر أنمي ' + s.label }, addon: null, ranked: true,
        ask: function (skip) {
          if (mine) return CS.addons.catalog(c.addon, c.cat, skip ? { skip: skip } : undefined);
          return s.ask(skip).then(function (list) {
            if (!skip && !list.length) throw new Error('nothing this season');
            return list;
          }).then(null, function (e) {
            if (skip) throw e;
            CS.log('season anime not read, the add-on list instead:', e.message);
            mine = true;
            return CS.addons.catalog(c.addon, c.cat);
          });
        }
      };
    });
  }
  /* and goes on with rows of every section in turn: its genres and its other lists, in a new order each time. When a list has had its row it
     goes to the back of its section and comes round again from where it stopped, so going down reaches everything every list holds. It ends only
     when every list has run out (one.ended, set by whoever asked the add-on) */
  var KIND_WORD = { movie: 'أفلام', series: 'مسلسلات', anime: 'أنمي' };
  function homeMix(cats, tops) {
    var queues = {};
    ['movie', 'series', 'anime', 'other'].forEach(function (kind) {
      var mine = cats.filter(function (c) { return kindOf(c) === kind; });
      var rows = mine.map(function (c) { return { c: c, title: rowName(c), skip: 0, round: tops.indexOf(c) < 0 ? 0 : 1 }; });
      var wide = kind === 'other' ? null : widestByGenre(mine);
      if (wide) rows = rows.concat(arabicGenres(wide).map(function (g) { return { c: wide, extra: { genre: g }, title: KIND_WORD[kind] + ' ' + genreName(g), skip: 0, round: 0 }; }));
      rows.forEach(function (one) { one.queue = kind; });
      if (rows.length) queues[kind] = CS.shuffled(rows);
    });
    var take = CS.takeInTurn(queues);
    return function () {
      for (var one = take(); one; one = take()) {
        if (one.ended) continue;
        queues[one.queue].push(one);
        return one;
      }
      return null;
    };
  }

  /* rows of lists (homeMix's next()), added as the viewer goes down, with no end: the home page's, and a tab's once its own lists are all
     shown (the owner, 2026-12-09: «قسم الانمي اذا نزلت تحت موب لا نهائي زي القسم الرئيسي بس كم سطر وبس»). add(n) puts n more rows at the
     end of track; one that comes back empty makes way for the next. seen: what the page shows already, left out of them.
     add.left(): whether any list has more */
  function mixRows(track, next, seen) {
    var no = 0;
    function add(count) {
      if (!next) return;
      var fresh = [];
      for (var i = 0; i < count; i++) {
        var one = next();
        if (!one) { next = null; break; }
        var title = one.round ? 'المزيد من ' + one.title : one.title;
        one.round++;
        var r = skeletonRow(title, 'mix' + (++no));
        r.setAttribute('data-mix', '1');
        track.appendChild(r);
        fresh.push({ one: one, r: r });
      }
      CS.pool(fresh, 3, function (f) {
        var c = f.one.c;
        return nextOfList(f.one, seen, 2).then(function (metas) {
          if (!f.r.isConnected) return;
          if (!metas.length) { dropRow(f.r); add(1); return; }
          /* a list ending here gives its row; going on along it takes up from where the list as a whole has reached */
          fillList(f.r, metas, function (m) { return card(m); }, canPage(c) && function () {
            var at = f.one.skip;
            return CS.addons.catalog(c.addon, c.cat, Object.assign({}, f.one.extra || {}, { skip: at })).then(function (page) {
              f.one.skip = Math.max(f.one.skip, at + (page.pageSize || page.length));
              return page;
            });
          }, seen);
        }, function (e) {
          /* this list does not answer: it is not asked again now, or a dead line would ask for ever */
          f.one.ended = true;
          CS.log('row failed', c.key, e.message || e.name);
          if (f.r.isConnected) { dropRow(f.r); add(1); }
        });
      });
    }
    add.left = function () { return !!next; };
    return add;
  }
  /* far down a page with no end: back goes up to the top before anything else. From a long way it fades and comes back, not flying past
     everything. A screen's back(): true when it went up */
  function backToTop(track, box) {
    return function () {
      var cur = CS.nav.current(), row = cur && cur.closest && cur.closest('.row'), first = track.querySelector('.row:not(.genre-row)');
      if (!row || row === first || row.classList.contains('genre-row') || !first) return false;
      unpark(first);
      var top = first.querySelector('.card.f');
      if (!top) return false;
      var list = track.querySelectorAll('.row');
      if (Array.prototype.indexOf.call(list, row) <= 4 || window.CS_ANDROID) { CS.nav.focus(top); return true; }
      box.classList.add('leaping');
      setTimeout(function () {
        CS.nav.focus(top, 'instant');
        box.classList.remove('leaping');
      }, 140);
      return true;
    };
  }

  var GENRES = {
    action: 'أكشن', adventure: 'مغامرة', animation: 'رسوم متحركة', biography: 'سيرة ذاتية', comedy: 'كوميديا', crime: 'جريمة', documentary: 'وثائقي',
    drama: 'دراما', family: 'عائلي', fantasy: 'خيال', history: 'تاريخي', horror: 'رعب', music: 'موسيقى', musical: 'موسيقي', mystery: 'غموض',
    romance: 'رومانسي', 'sci-fi': 'خيال علمي', 'science fiction': 'خيال علمي', sport: 'رياضة', sports: 'رياضة', thriller: 'إثارة', war: 'حرب', western: 'غرب أمريكي',
    reality: 'واقع', 'reality-tv': 'واقع', 'talk-show': 'برامج حوارية', 'game-show': 'مسابقات', news: 'أخبار', short: 'قصير', 'film-noir': 'نوار',
    supernatural: 'خوارق', 'slice of life': 'يوميات', psychological: 'نفسي', mecha: 'ميكا', school: 'مدرسي', isekai: 'عالم آخر', martial_arts: 'فنون قتالية', 'martial arts': 'فنون قتالية',
    space: 'فضاء', magic: 'سحر', police: 'شرطة', cars: 'سيارات', racing: 'سباقات', 'super power': 'قوى خارقة', vampire: 'مصاصو دماء', historical: 'تاريخي', military: 'عسكري',
    demons: 'شياطين', samurai: 'ساموراي', parody: 'ساخر', game: 'ألعاب', kids: 'أطفال', medical: 'طبي', political: 'سياسي', cooking: 'طبخ', friendship: 'صداقة', tragedy: 'مأساة', zombies: 'زومبي', workplace: 'عمل', youth: 'شباب', law: 'قانون'
  };
  function genreName(g) { return GENRES[String(g).toLowerCase()] || ''; }
  function metaLine(m) {
    if (CS.addons.isLive(m.type)) return liveLine(m);
    var bits = [];
    if (m.releaseInfo) bits.push(m.releaseInfo);
    if (m.runtime) bits.push(String(m.runtime).replace(/(\d+)\s*min\b/i, function (x, n) { return CS.minLeft(+n); }));
    if (m.imdbRating) bits.push('★ ' + m.imdbRating);
    if (m.genres && m.genres.length) bits.push(m.genres.slice(0, 3).map(function (g) { return genreName(g) || g; }).join(' · '));
    return bits.join('   ');
  }
  /* Arabic words already known for this title take the place of the English ones */
  function arabicNow(m) {
    var a = m && CS.cache.get('ar:' + m.id);
    if (a && a.text) { m.description = a.text; m.arabic = true; }
    if (a && a.name) m.arName = a.name;
    return !!(a && a.text);
  }

  function poster(m) {
    var wrap = h('div.poster');
    if (m.poster) {
      var img = h('img', { src: m.poster, loading: 'lazy', decoding: 'async', alt: '' });
      var tries = 0;
      /* while it is tried again, the browser's broken-picture mark stays out of sight */
      img.onload = function () { img.style.visibility = ''; };
      img.onerror = function () {
        img.style.visibility = 'hidden';
        var more = m.fallbacks && m.fallbacks.length;
        if (tries < 2 && !more) {
          tries++;
          setTimeout(function () { img.src = m.poster + (m.poster.indexOf('?') < 0 ? '?' : '&') + 'r=' + tries; }, 900 * tries + Math.random() * 700);
          return;
        }
        if (more) { m = Object.assign({}, m, { poster: m.fallbacks[0], fallbacks: m.fallbacks.slice(1) }); tries = 0; img.src = m.poster; return; }
        img.remove();
        wrap.classList.add('noimg');
      };
      wrap.appendChild(img);
    } else wrap.classList.add('noimg');
    wrap.appendChild(h('div.poster-name', { text: m.name || '' }));
    return wrap;
  }

  function card(m, opts) {
    opts = opts || {};
    var c = h('button.card.f' + (opts.wide ? '.wide' : ''), { onclick: function () {
      var go = function (morphed) { (opts.open || openMeta)(m, morphed); };
      var t = CS.nav.top();
      if (t && t.tab != null) morphOpen(c, m, go); else go(false);
    } });
    c.appendChild(poster(opts.image ? Object.assign({}, m, { poster: opts.image, fallbacks: [opts.image2, m.poster].filter(Boolean) }) : m));
    if (opts.rank) c.appendChild(h('div.card-rank', { text: String(opts.rank) }));
    if (opts.caption) c.appendChild(h('div.card-cap', null, [h('div.card-cap-name', { dir: 'auto', text: m.name || '' }), h('div.card-cap-line', { text: opts.caption })]));
    if (opts.progress != null) c.appendChild(h('div.progress', null, h('div', { style: { width: Math.round(opts.progress * 100) + '%' } })));
    if (opts.tag) c.appendChild(h('div.card-tag' + (opts.tagLive ? '.card-tag-live' : ''), { text: opts.tag }));
    c._meta = m;
    c._hero = opts.hero;
    if (CS.desktop && m.name) c.title = m.name;
    c._onFocus = function () { prefetch(m); };
    return c;
  }

  /* a live match or channel: as wide as its picture (Sports Streams' are 16:9). Its state sits at the top right, clear of the picture's
     own words (top left, and its league across the foot): «مباشر» in red while it is on, otherwise when it starts («بعد 45 دقيقة»,
     «بكرة 6:00 م») */
  function liveCard(m) {
    var on = isOnNow(m);
    return card(m, { wide: m.posterShape === 'landscape', tag: on ? 'مباشر' : CS.matchWhen(m.releaseInfo, null, true), tagLive: on });
  }

  /* resting on a poster for a moment fetches its title page in the background, so OK opens it at once */
  var prefetchTimer = 0;
  function prefetch(m) {
    clearTimeout(prefetchTimer);
    if (!m || !m.id || !m.type) return;
    prefetchTimer = setTimeout(function () {
      if (!m.arabic) CS.session.arabicInfo(m).then(function () {
        var cur = CS.nav.current(), top = CS.nav.top();
        if (arabicNow(m) && cur && cur._meta === m && top && top.focusChanged) top.focusChanged(cur);
      });
      CS.addons.meta(m.type, m.id).then(function (full) {
        /* a card that knew little (its title page was not kept) gets its logo and words while it is still chosen */
        var cur = CS.nav.current();
        if (!full || !cur || cur._meta !== m || (m.logo && m.description)) return;
        ['logo', 'background', 'description', 'releaseInfo', 'runtime', 'imdbRating', 'genres'].forEach(function (k) { if (!m[k] && full[k]) m[k] = full[k]; });
        var top = CS.nav.top();
        if (top && top.focusChanged) top.focusChanged(cur);
      }).catch(function () { /* opened normally later */ });
    }, 450);
  }

  /* the posters a row shows come in one after another (the rest are off screen and need no motion). As many as fit the
     screen: the PC's page is wider than the TV's, and the owner saw only the right half of its row step in (2026-11-29, it
     was the first six) */
  function stagger(cards) {
    var wide = (document.body && document.body.clientWidth) || 1920;
    var fit = Math.min(cards.length, Math.ceil(wide / (window.CS_ANDROID ? 120 : 226)) + 1);
    var step = Math.max(28, Math.min(45, Math.round(420 / Math.max(1, fit)))); /* the whole row within about half a second */
    cards.slice(0, fit).forEach(function (c, i) {
      if (!c.classList || c.classList.contains('skeleton')) return;
      c.style.animationDelay = (i * step) + 'ms';
      c.classList.add('stagger');
      c.addEventListener('animationend', function () { c.classList.remove('stagger'); c.style.animationDelay = ''; }, { once: true });
    });
  }

  function row(title, cards, key, hint) {
    stagger(cards);
    var r = h('div.row.group', { 'data-key': key || '' }, [
      h('h2.row-title', null, [title, hint ? h('span.row-hint', { text: hint }) : null]),
      h('div.hscroll', null, h('div.htrack', null, cards))
    ]);
    return r;
  }
  function fillRow(r, cards) {
    var tr = r.querySelector('.htrack');
    if (tr.querySelector('.skeleton, .spin-wrap')) stagger(cards); /* the first real posters, not a redraw */
    tr.innerHTML = '';
    cards.forEach(function (c) { tr.appendChild(c); });
  }

  function openMeta(m, morphed) { CS.views.detail(m.type, m.id, m, { morph: morphed }); }

  /* opening a title from a poster: the poster itself grows from its place to the whole screen while it turns into the
     title's big picture, and the title page rises out of it. A copy of the poster is drawn over the page and only its
     visible area (clip-path), its size (transform) and its opacity move, so the TV draws it smoothly. */
  var morphing = false;

  /* the TV: the same opening as on Windows — the poster swells from its place toward the middle of the screen and melts
     into the title's big picture — but without clipping a growing box every frame (the TV's processor redraws that
     whole picture each time and stutters). The big picture comes in by fading over the page instead; only movement and
     fading are used, which the TV draws without redrawing anything. */
  var LITE_T = 340;
  function liteLayer(bgUrl, src, x, y, w, hh) {
    return h('div.morph.morph-tv', null, [
      bgUrl ? h('div.morph-bg', { style: { backgroundImage: 'url("' + bgUrl + '")', opacity: 1 } }) : null,
      h('div.morph-shade'),
      h('img.morph-poster', { src: src, alt: '', style: { left: x + 'px', top: y + 'px', width: w + 'px', height: hh + 'px' } })
    ]);
  }
  function liteSwell(x, y, w, hh) {
    var W = document.body.offsetWidth, H = document.body.offsetHeight;
    var cx = W / 2 - (x + w / 2), cy = H * .42 - (y + hh / 2), sc = Math.max(W / w, H / hh) * .55;
    return { mid: 'translate(' + cx * .6 + 'px,' + cy * .6 + 'px) scale(' + sc * .6 + ')', end: 'translate(' + cx + 'px,' + cy + 'px) scale(' + sc + ')' };
  }
  function morphOpenLite(c, img, m, go) {
    var r = c.getBoundingClientRect();
    var x = r.left, y = r.top, w = r.width, hh = r.height;
    var cached = CS.cache.get('meta:' + m.type + ':' + m.id);
    var bgUrl = m.background || (cached && cached.background) || '';
    if (bgUrl && !m.background) m.background = bgUrl;
    var layer = liteLayer(bgUrl, img.src, x, y, w, hh);
    var poster = layer.querySelector('.morph-poster');
    document.body.appendChild(layer);
    /* the poster moves above the fading layer (inside it, it would start invisible) */
    layer.removeChild(poster);
    poster.classList.add('morph-poster-alone');
    document.body.appendChild(poster);
    var ease = 'cubic-bezier(.22,1,.36,1)', sw = liteSwell(x, y, w, hh);
    /* the picture behind fades in (the whole layer is one piece: only its opacity changes) */
    var fade = layer.animate([{ opacity: 0 }, { opacity: 1 }], { duration: LITE_T * .6, easing: 'ease-out', fill: 'forwards' });
    void fade;
    poster.animate([
      { transform: 'none', opacity: 1 },
      { transform: sw.mid, opacity: bgUrl ? .55 : 1, offset: .55 },
      { transform: sw.end, opacity: bgUrl ? 0 : .25 }
    ], { duration: LITE_T, easing: ease, fill: 'forwards' });
    setTimeout(function () {
      go(true);
      morphing = false; /* the page is there: what is left is only the copy fading, and it holds nothing up */
      var t = CS.nav.top();
      if (t && t.morph) t.morphFrom = { id: m.id, card: c, poster: img.src, bg: bgUrl, lite: true };
    }, LITE_T * .55);
    setTimeout(function () {
      layer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: 'linear', fill: 'forwards' }).onfinish = function () { layer.remove(); poster.remove(); };
    }, LITE_T + 20);
  }
  function morphCloseLite(f, card) {
    var r = card.getBoundingClientRect();
    if (!r.width) return false;
    var x = r.left, y = r.top, w = r.width, hh = r.height;
    var layer = liteLayer(f.bg, f.poster, x, y, w, hh);
    var poster = layer.querySelector('.morph-poster');
    document.body.appendChild(layer);
    var ease = 'cubic-bezier(.22,1,.36,1)', sw = liteSwell(x, y, w, hh), T = LITE_T - 40;
    layer.animate([{ opacity: 1 }, { opacity: 1, offset: .3 }, { opacity: 0 }], { duration: T, easing: 'ease-in', fill: 'forwards' }).onfinish = function () { layer.remove(); };
    /* the poster comes back down into its card (it is not part of the fading, so it stays whole to the end) */
    layer.removeChild(poster);
    document.body.appendChild(poster);
    poster.classList.add('morph-poster-alone');
    poster.animate([
      { transform: sw.end, opacity: f.bg ? 0 : .25 },
      { transform: sw.mid, opacity: .7, offset: .45 },
      { transform: 'none', opacity: 1 }
    ], { duration: T, easing: ease, fill: 'forwards' }).onfinish = function () {
      poster.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'forwards' }).onfinish = function () { poster.remove(); };
    };
    return true;
  }

  function morphOpen(c, m, go) {
    if (morphing) return;
    /* the viewer asked the device for less movement: the page simply opens */
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { go(false); return; }
    if (!CS.desktop) {
      var tvImg = c.querySelector('.poster img');
      if (!tvImg || !tvImg.complete || !tvImg.naturalWidth || !document.body.animate) { go(false); return; }
      morphing = true;
      morphOpenLite(c, tvImg, m, go);
      return;
    }
    var img = c.querySelector('.poster img');
    if (!img || !img.complete || !document.body.animate) { go(false); return; }
    morphing = true;
    var k = CS.uiScale || 1, b = document.body.getBoundingClientRect(), r = c.getBoundingClientRect();
    var W = document.body.offsetWidth, H = document.body.offsetHeight;
    var x = (r.left - b.left) / k, y = (r.top - b.top) / k, w = r.width / k, hh = r.height / k;
    var cached = CS.cache.get('meta:' + m.type + ':' + m.id);
    var bgUrl = m.background || (cached && cached.background) || '';
    if (bgUrl && !m.background) m.background = bgUrl; /* the title page starts on the same picture the poster opened into */
    var layer = h('div.morph', null, [
      bgUrl ? h('div.morph-bg', { style: { backgroundImage: 'url("' + bgUrl + '")' } }) : null,
      h('div.morph-shade'),
      h('img.morph-poster', { src: img.src, alt: '', style: { left: x + 'px', top: y + 'px', width: w + 'px', height: hh + 'px' } })
    ]);
    document.body.appendChild(layer);
    var ease = 'cubic-bezier(.22,1,.36,1)', T = 420;
    /* the page opens like an eye: a slit across the poster, then lids parting past the edges */
    var at = ' at ' + (x + w / 2) + 'px ' + (y + hh / 2) + 'px)';
    layer.animate([{ clipPath: 'ellipse(' + w * .7 + 'px 0px' + at }, { clipPath: 'ellipse(' + W * 1.5 + 'px ' + H * 1.6 + 'px' + at }], { duration: T, easing: 'cubic-bezier(.3,.1,.3,1)', fill: 'forwards' });
    /* the poster swells toward the middle of the screen and dissolves into the big picture */
    var cx = W / 2 - (x + w / 2), cy = H * .42 - (y + hh / 2), sc = Math.max(W / w, H / hh) * .55;
    layer.querySelector('.morph-poster').animate([
      { transform: 'none', opacity: 1 },
      { transform: 'translate(' + cx * .6 + 'px,' + cy * .6 + 'px) scale(' + sc * .6 + ')', opacity: bgUrl ? .55 : 1, offset: .55 },
      { transform: 'translate(' + cx + 'px,' + cy + 'px) scale(' + sc + ')', opacity: bgUrl ? 0 : .25 }
    ], { duration: T, easing: ease, fill: 'forwards' });
    if (bgUrl) layer.querySelector('.morph-bg').animate([{ opacity: 0, transform: 'scale(1.08)' }, { opacity: 1, transform: 'none' }], { duration: T, easing: ease, fill: 'forwards' });
    /* the title page comes up while the poster is still opening; the copy fades away over it */
    setTimeout(function () {
      go(true);
      morphing = false; /* the page is there: what is left is only the copy fading, and it holds nothing up */
      var t = CS.nav.top();
      if (t && t.morph) t.morphFrom = { id: m.id, card: c, poster: img.src, bg: bgUrl };
    }, T * .55);
    setTimeout(function () {
      var out = layer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: 'linear', fill: 'forwards' });
      out.onfinish = function () { layer.remove(); };
    }, T + 20);
  }

  /* removing a title from "continue watching": always asked first. The place in the episode is forgotten (in the
     account too); the title itself stays in the library if it is there. */
  function askDismiss(id, name, done, openPage) {
    var box = h('section.screen.confirm', null, h('div.confirm-box', null, [
      h('p', { text: openPage ? '«' + name + '»' : 'تحذف «' + name + '» من متابعة المشاهدة؟' }),
      h('p.confirm-note', { text: openPage ? 'الحذف من المتابعة ينسّينا وين وقفت، وفي أجهزتك الثانية بعد.' : 'بننسى وين وقفت فيه، وفي أجهزتك الثانية بعد.' }),
      h('div.confirm-btns.group', null, [
        openPage ? h('button.btn.f', { onclick: function () { CS.nav.pop(); openPage(); } }, 'صفحة العنوان') : null,
        h('button.btn.primary.f', { onclick: function () {
          CS.lib.dismiss(id);
          CS.nav.pop();
          CS.toast('انحذف من متابعة المشاهدة');
          if (done) done();
        } }, 'احذف'),
        h('button.btn.f', { onclick: function () { CS.nav.pop(); } }, 'إلغاء')
      ])
    ]));
    CS.nav.push({
      name: 'confirm', modal: true, el: box,
      defaultFocus: function () { var all = box.querySelectorAll('.f'); return all[all.length - 1]; },
      /* the OK still held from the long press (it repeats) presses nothing here; only a new press does */
      keys: function (e) { return e.keyCode === CS.KEY.OK && press.holding; }
    });
  }

  /* a long OK press on a "continue watching" card offers its page or removing it; a short one opens its page (on release).
     The card may have been drawn again meanwhile (the library arrived): the one still focused counts. */
  var press = { card: null, timer: 0, holding: false };
  function pressDown(c) {
    clearTimeout(press.timer);
    press.card = c;
    press.timer = setTimeout(function () {
      press.timer = 0;
      var card = press.card;
      press.card = null;
      if (card && CS.nav.current() === card) { press.holding = true; card._askRemove(); }
    }, 650);
  }
  document.addEventListener('keyup', function (e) {
    if (e.keyCode !== CS.KEY.OK) return;
    press.holding = false;
    if (!press.card) return;
    var card = press.card;
    press.card = null;
    if (press.timer) { clearTimeout(press.timer); press.timer = 0; if (CS.nav.current() === card) card.click(); }
  });
  /* the window lost the keyboard while OK was down (its release never comes) */
  window.addEventListener('blur', function () { press.holding = false; });

  /* leaving a title page that a poster opened: the page shrinks back into that poster, in its place in the row (the
     screen under it is already showing; the copy covers it and only its visible area, size and opacity move) */
  CS.morphClose = function (f) {
    var t = CS.nav.top();
    var card = f.card && f.card.isConnected ? f.card : null;
    if (!card && t) card = Array.prototype.filter.call(t.el.querySelectorAll('.card'), function (x) { return x._meta && x._meta.id === f.id; })[0] || null;
    if (!card || !document.body.animate) return false;
    if (CS.nav.current() !== card) CS.nav.focus(card, 'instant');
    if (!CS.desktop || f.lite) return morphCloseLite(f, card);
    var k = CS.uiScale || 1, b = document.body.getBoundingClientRect(), r = card.getBoundingClientRect();
    if (!r.width) return false;
    var W = document.body.offsetWidth, H = document.body.offsetHeight;
    var x = (r.left - b.left) / k, y = (r.top - b.top) / k, w = r.width / k, hh = r.height / k;
    var layer = h('div.morph', null, [
      f.bg ? h('div.morph-bg', { style: { backgroundImage: 'url("' + f.bg + '")', opacity: 1 } }) : null,
      h('div.morph-shade'),
      h('img.morph-poster', { src: f.poster, alt: '', style: { left: x + 'px', top: y + 'px', width: w + 'px', height: hh + 'px' } })
    ]);
    document.body.appendChild(layer);
    var ease = 'cubic-bezier(.22,1,.36,1)', T = 320;
    var at = ' at ' + (x + w / 2) + 'px ' + (y + hh / 2) + 'px)';
    layer.animate([{ clipPath: 'ellipse(' + W * 1.5 + 'px ' + H * 1.6 + 'px' + at }, { clipPath: 'ellipse(' + w * .7 + 'px 0px' + at }], { duration: T, easing: ease, fill: 'forwards' });
    var cx = W / 2 - (x + w / 2), cy = H * .42 - (y + hh / 2), sc = Math.max(W / w, H / hh) * .55;
    layer.querySelector('.morph-poster').animate([
      { transform: 'translate(' + cx + 'px,' + cy + 'px) scale(' + sc + ')', opacity: f.bg ? 0 : .25 },
      { transform: 'translate(' + cx * .4 + 'px,' + cy * .4 + 'px) scale(' + Math.max(1, sc * .4) + ')', opacity: .7, offset: .45 },
      { transform: 'none', opacity: 1 }
    ], { duration: T, easing: ease, fill: 'forwards' });
    if (f.bg) layer.querySelector('.morph-bg').animate([{ opacity: 1 }, { opacity: 0 }], { duration: T * .8, easing: ease, fill: 'forwards' });
    setTimeout(function () {
      var out = layer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: 'linear', fill: 'forwards' });
      out.onfinish = function () { layer.remove(); };
    }, T);
    return true;
  };

  /* =============== sign-in =============== */
  /* the eye over the app's doors (sign-in, who is watching, the PIN, the subscription): the night's red moon is its iris, two blades its
     lids. It looks at what has the focus (look), shuts while a PIN is typed or the app is stopped (.shut), its iris turns while something
     is awaited (.spin), and with no connection the moon is in eclipse (.out). Moved by transform and opacity only */
  CS.doorEye = function (state) {
    var el = h('div.door-eye' + (state ? '.' + state : ''), { 'aria-hidden': 'true', html:
      '<div class="de-ball"><div class="de-moon"></div><div class="de-iris"><svg viewBox="-36 -36 72 72"><circle r="28" fill="none" stroke="#080205" stroke-width="1.7" stroke-linecap="round" stroke-dasharray="146 29.9"/></svg></div>' +
      '<div class="de-pupil"><svg viewBox="-48 -48 96 96"><path d="M-9 -14 Q-9 -17 -6.4 -15.6 L13.2 -2.4 Q15.6 0 13.2 2.4 L-6.4 15.6 Q-9 17 -9 14 Z" fill="#080205"/></svg></div></div>' +
      '<svg class="de-lid de-low" viewBox="-106 -50 212 100"><path d="M-105 0 Q0 91 105 0 Q0 83 -105 0 Z" fill="#f5f3f3"/><path class="de-lash" d="M-67.5 25.9 L-76.6 36.7 L-64.5 27.5 ZM-41.5 37.6 L-46.4 50.1 L-38.5 38.6 ZM-15.5 43.7 L-16.3 57.9 L-12.5 44.1 ZM12.5 44.1 L16.3 57.9 L15.5 43.7 ZM38.5 38.6 L46.4 50.1 L41.5 37.6 ZM64.5 27.5 L76.6 36.7 L67.5 25.9 Z" fill="#f5f3f3"/></svg>' +
      '<svg class="de-lid de-up" viewBox="-106 -50 212 100"><path d="M-105 0 Q0 -91 105 0 Q0 -83 -105 0 Z" fill="#f5f3f3"/></svg>' });
    var ball = el.querySelector('.de-ball'), pupil = el.querySelector('.de-pupil');
    el.look = function (to) {
      if (!to || !el.isConnected) return;
      var a = el.getBoundingClientRect(), b = to.getBoundingClientRect();
      if (!a.width || !b.width) return;
      var x = Math.max(-1, Math.min(1, (b.left + b.width / 2 - a.left - a.width / 2) / a.width));
      var y = Math.max(-1, Math.min(1, (b.top + b.height / 2 - a.top - a.height / 2) / a.width));
      ball.style.transform = 'translate(' + (x * 13).toFixed(1) + '%,' + (y * 5).toFixed(1) + '%)';
      pupil.style.transform = 'translate(' + (x * 11).toFixed(1) + '%,' + (y * 11).toFixed(1) + '%)';
    };
    return el;
  };
  /* a door opened over another screen (the PIN, a profile's page) has its own night under it, with the same ridges */
  function doorOver(cls, kids) {
    var ridges = document.querySelector('#bg-night svg');
    return h('section.screen.door.door-over.' + cls, null, [h('div.door-sky', { 'aria-hidden': 'true' }, ridges ? ridges.cloneNode(true) : null)].concat(kids));
  }
  function login() {
    var el = section('login');
    var codeBox = h('div.code', { text: '····' });
    var qr = h('img.qr', { alt: '' });
    var note = h('p.login-note', { text: 'نجهّز الرمز…' });
    var poll = 0, renew = 0, alive = true;
    var linkUrl = 'https://link.stremio.com';
    var eye = CS.doorEye();
    /* how it goes, seen on the eye and the code: being made (the old one, run out, fades), ready, or no connection */
    function mood(m) { eye.classList.toggle('spin', m === 'wait'); eye.classList.toggle('out', m === 'off'); el.classList.toggle('no-code', m !== 'ready'); }
    function fresh() {
      clearInterval(poll); clearTimeout(renew);
      note.textContent = 'نجهّز الرمز…';
      mood('wait');
      CS.api.linkCreate().then(function (r) {
        if (!alive) return;
        mood('ready');
        eye.look(codeBox);
        codeBox.textContent = r.code;
        qr.src = r.qrcode;
        if (r.link && /^https:\/\/link\.stremio\.com\//.test(r.link)) linkUrl = r.link;
        note.textContent = window.CS_ANDROID ? 'اضغط «افتح صفحة الربط»، وادخل حسابك في Stremio، واكتب الرمز، وبعدها وافق وارجع هنا.' : 'امسح الرمز بجوالك أو افتح link.stremio.com واكتب الرمز وأنت داخل حسابك في Stremio، وبعدها وافق.';
        poll = setInterval(function () {
          CS.api.linkRead(r.code).then(function (key) {
            if (!key || !alive) return;
            clearInterval(poll); clearTimeout(renew);
            CS.settings.authKey = key;
            CS.saveSettings();
            note.textContent = 'تم الربط ✓';
            CS.log('signed in by code');
            CS.api.user().then(function (u) { CS.settings.email = u && u.email || ''; CS.saveSettings(); }).catch(function () { });
            CS.enter(true);
          });
        }, 3000);
        renew = setTimeout(fresh, 5 * 60e3);
      }).catch(function (e) {
        mood('off');
        note.textContent = 'ما قدرنا نتصل بـ Stremio (' + e.message + ') — بنحاول مرة ثانية';
        renew = setTimeout(fresh, 8000);
      });
    }
    el.classList.add('door');
    el.appendChild(eye);
    el.appendChild(h('div.door-head', null, [
      h('div.login-word', { html: CS.wordmarkSvg('stack'), 'aria-label': 'Crimson Stream' }),
      h('p.login-lead', { text: 'اربط التطبيق بحسابك في Stremio مرة واحدة: إضافاتك ومتابعة المشاهدة تصير هنا.' })
    ]));
    el.appendChild(h('div.login-body', null, [
      h('div.login-pair', null, [qr, h('div', null, [h('div.code-label', { text: 'الرمز' }), codeBox, h('div.code-site', { text: 'link.stremio.com' })])]),
      note
    ]));
    el.appendChild(h('div.door-foot', null, [
      h('div.door-btns.group', null, [
        /* a phone cannot scan its own screen: it opens the page instead */
        window.CS_ANDROID ? h('button.btn.primary.f', { onclick: function () { CS.host({ t: 'open-link', url: linkUrl }); } }, 'افتح صفحة الربط') : null,
        h('button.btn.f', { onclick: fresh }, 'رمز جديد')
      ]),
      /* what the subscription check sends (sub.js), said before anyone signs in */
      h('p.login-privacy', { text: 'لإدارة الاشتراك يرسل التطبيق لصاحبه: حسابك في Stremio، واسم الجهاز ونظامه، واسم المستخدم فيه، ورقم يميّز الجهاز.' })
    ]));
    CS.nav.reset({ name: 'login', moon: true, el: el, destroy: function () { alive = false; clearInterval(poll); clearTimeout(renew); } });
    setBg(BG_DEFAULT, true);
    fresh();
  }

  /* =============== home =============== */
  var homeScreen = null;

  /* a logo drawn in black is lost on the night: measured once from a small copy, and one that is nearly all dark is shown in white
     (the logos' host lets a page read its pictures; where it does not, the logo stays as it is) */
  var darkLogos = {};
  function lightLogo(img, src) {
    var set = function () { if (darkLogos[src]) img.classList.add('logo-dark'); };
    if (darkLogos[src] != null) { set(); return img; }
    var probe = new Image();
    probe.crossOrigin = 'anonymous';
    probe.onload = function () {
      try {
        var c = document.createElement('canvas'), g = c.getContext('2d'), seen = 0, dark = 0;
        c.width = 48; c.height = 24;
        g.drawImage(probe, 0, 0, 48, 24);
        var d = g.getImageData(0, 0, 48, 24).data;
        for (var i = 0; i < d.length; i += 4) if (d[i + 3] > 100) { seen++; if (Math.max(d[i], d[i + 1], d[i + 2]) < 70) dark++; }
        darkLogos[src] = seen > 20 && seen < 1000 && dark / seen > 0.85; /* a full box is a picture with a ground of its own */
        set();
      } catch (e) { darkLogos[src] = false; }
    };
    probe.src = src;
    return img;
  }
  function heroShower(hero) {
    return function (c) {
      var m = c && c._meta;
      if (!m) return;
      arabicNow(m);
      var logo = hero.querySelector('.hero-logo');
      logo.innerHTML = '';
      /* a name in place of a logo: a long one (a match's, «Georgia Tech vs UNC Asheville») gets smaller letters, so its lines fit */
      var asText = function () {
        var n = (m.name || '').length;
        logo.textContent = '';
        logo.appendChild(h('div.hero-name', { dir: 'auto', text: m.name || '' }));
        logo.classList.toggle('long', n > 16);
        logo.classList.toggle('longer', n > 34);
      };
      logo.classList.remove('long');
      logo.classList.remove('longer');
      if (m.logo) {
        var img = h('img', { src: m.logo, alt: '' });
        img.onerror = asText;
        logo.appendChild(lightLogo(img, m.logo));
      } else asText();
      fillLine(hero.querySelector('.hero-line'), m, c._hero || metaLine(m));
      hero.querySelector('.hero-desc').textContent = CS.addons.isLive(m.type) ? '' : m.description || ''; /* a match's: its name and UTC time again */
      setBg(m.background || wideImage(m.id));
    };
  }
  function wideImage(id) { return id && /^tt/.test(id) ? 'https://images.metahub.space/background/medium/' + id + '/img' : ''; }
  /* lists of any length: thousands of titles are known, but only the posters near the viewer are on the page. The space of the others is kept,
     so the page never changes size or moves by itself.
     A row keeps its titles in r._metas and draws r._make(meta, i); a poster knows its place in c._at */
  var CARDS_BEHIND = 6, CARDS_AHEAD = 12, LINES_BEHIND = 3, LINES_AHEAD = 5;
  var isRtl = null;
  /* the step from one poster to the next, each row its own: a row of wide cards («رياضة», continue watching) steps nearly twice a
     poster's. It was one step for the whole app, taken from the first row drawn (the home page's posters), so a long row of wide
     cards slid back by itself each time the posters behind were let go, and a resting pointer then took the focus to whatever came
     under it (2026-11-15). Read from the styles, so neither the focused card's zoom nor a moving row changes it */
  function stepOf(tr) {
    if (tr._step) return tr._step;
    var c = tr.querySelector('.card:not(.skeleton)');
    if (!c) return 0;
    var cs = getComputedStyle(c), w = parseFloat(cs.width) || 0, px = function (v) { return parseFloat(v) || 0; };
    if (!w) return 0;
    if (cs.boxSizing !== 'border-box') w += px(cs.paddingLeft) + px(cs.paddingRight) + px(cs.borderLeftWidth) + px(cs.borderRightWidth);
    tr._step = w + px(getComputedStyle(tr).columnGap) + px(cs.marginLeft) + px(cs.marginRight);
    return tr._step;
  }
  function placeOf(c) { return c._at == null ? -1 : c._at; }
  function wantMore(holder, c, within) {
    if (holder._more && holder._metas && placeOf(c) >= holder._metas.length - within) holder._more();
  }
  /* takes away the posters outside [from, to), and adds the missing ones in their order. Posters that stay stay untouched */
  function drawRange(holder, from, to) {
    var have = {}, kids = Array.prototype.slice.call(holder.children), i;
    kids.forEach(function (k) {
      if (k._at == null) { holder.removeChild(k); return; } /* a waiting poster */
      if (k._at < from || k._at >= to) holder.removeChild(k); else have[k._at] = k;
    });
    var after = null;
    for (i = to - 1; i >= from; i--) {
      var c = have[i];
      if (!c) {
        c = holder._make(holder._metas[i], i);
        c._at = i;
        holder.insertBefore(c, after);
      }
      after = c;
    }
  }
  /* few: only that many posters for now (rowUnfinished says more are to come) */
  /* the first poster on screen in a row, by how far the row has gone (where it is going, when it is moving) */
  function firstShown(r, tr, at) {
    var step = stepOf(tr);
    if (!step) return at;
    var gone = window.CS_ANDROID ? Math.abs(r.querySelector('.hscroll').scrollLeft) : Math.abs(tr._sx || 0);
    return Math.floor(gone / step);
  }
  function rowWindow(r, at, force, few) {
    var metas = r._metas;
    if (!metas || r._parked) return;
    var tr = r.querySelector('.htrack');
    /* what is on screen is always kept, wherever the focus is in it: a mouse (or a wide screen) can focus a poster far from
       the first one shown, and the posters between were taken away while still in view */
    var seen = firstShown(r, tr, at);
    var from = Math.max(0, Math.min(at - CARDS_BEHIND, seen - 1));
    var to = Math.min(metas.length, Math.max(at + CARDS_AHEAD + 1, seen + CARDS_ACROSS + 2));
    /* only every few posters, and at once when the next would be missing */
    if (!force && r._at != null && Math.abs(at - r._at) < 4 && (r._to >= metas.length || r._to - at > 4) && (r._from <= 0 || at - r._from > 2) &&
      r._from <= from && r._to >= to) return;
    r._at = at;
    r._from = from;
    r._to = to;
    if (few) r._to = Math.min(r._to, Math.max(at, r._from) + few);
    tr._metas = metas;
    tr._make = r._make;
    drawRange(tr, r._from, r._to);
    var step = stepOf(tr);
    if (isRtl == null) isRtl = getComputedStyle(tr).direction === 'rtl';
    var start = r._from * step + 'px', end = (metas.length - r._to) * step + 'px';
    tr.style.paddingRight = isRtl ? start : end;
    tr.style.paddingLeft = isRtl ? end : start;
  }
  /* the same for a page of posters, by whole lines */
  function gridWindow(g, at, force) {
    var metas = g._metas;
    if (!metas) return;
    if (!g._perLine) {
      var kids = g.children, per = 0;
      while (per < kids.length && kids[per].offsetTop === kids[0].offsetTop) per++;
      if (per >= kids.length) { if (metas.length <= kids.length) return; force = true; per = 0; }
      if (per) {
        g._perLine = per;
        g._lineH = kids[per].offsetTop - kids[0].offsetTop;
        var st = getComputedStyle(g);
        g._padTop = parseFloat(st.paddingTop) || 0;
        g._padBottom = parseFloat(st.paddingBottom) || 0;
      }
    }
    if (!g._perLine) { drawRange(g, 0, Math.min(metas.length, 42)); return; }
    var line = Math.floor(at / g._perLine);
    var lines = Math.ceil(metas.length / g._perLine);
    if (!force && g._line != null && Math.abs(line - g._line) < 2 && (g._lastLine >= lines || g._lastLine - line > 2)) return;
    g._line = line;
    var first = Math.max(0, line - LINES_BEHIND);
    g._lastLine = Math.min(lines, line + LINES_AHEAD + 1);
    drawRange(g, first * g._perLine, Math.min(metas.length, g._lastLine * g._perLine));
    g.style.paddingTop = g._padTop + first * g._lineH + 'px';
    g.style.paddingBottom = g._padBottom + (lines - g._lastLine) * g._lineH + 'px';
  }

  /* a page with no end: rows far from the viewer let go of everything but their height (a TV has little memory: at 60 rows, with 1,800 pictures
     held, each frame took 100 ms instead of 17), and draw again on the way back. That work is done between presses, a few posters at a time and the
     nearest row first, so a press never waits for it: the page has already set off */
  var ROWS_BEHIND = 2, ROWS_AHEAD = 3, CARDS_AT_ONCE = 5, CARDS_ACROSS = 9;
  function park(r) {
    if (r._parked || !r._metas || r.querySelector('.card.focused')) return;
    r.style.height = r.offsetHeight + 'px';
    r._parked = true;
    r.classList.add('parked');
    r.querySelector('.htrack').innerHTML = '';
  }
  /* few: what fits across the screen is enough for a row being moved into, the rest follows */
  function unpark(r, few) {
    if (!r._parked) return;
    r._parked = false;
    r.classList.remove('parked');
    r.style.height = '';
    rowWindow(r, r._at || 0, true, few || CARDS_ACROSS);
  }
  function rowUnfinished(r) { return !r._parked && r._metas && r._to != null && r._to < r._metas.length && r._to - (r._at || 0) < CARDS_AHEAD + 1; }
  function growRow(r) {
    if (r._parked) unpark(r, CARDS_AT_ONCE);
    else if (rowUnfinished(r)) rowWindow(r, r._at || 0, true, r._to - Math.max(r._at || 0, r._from) + CARDS_AT_ONCE);
    return rowUnfinished(r);
  }
  function parkFar(track, near) {
    clearTimeout(track._tidy);
    var rows = track.querySelectorAll('.row'), at = Array.prototype.indexOf.call(rows, near);
    if (at < 0) return;
    var i, grow = [], leave = [];
    /* the row itself, what is coming, then what was just left */
    [0, 1, 2, 3, -1, -2].forEach(function (d) { var r = rows[at + d]; if (r && (r._parked || rowUnfinished(r))) grow.push(r); });
    for (i = 0; i < rows.length; i++) {
      if ((i < at - ROWS_BEHIND || i > at + ROWS_AHEAD) && !rows[i]._parked && rows[i]._metas) leave.push(rows[i]);
    }
    (function work() {
      if (!grow.length && !leave.length) return;
      track._tidy = setTimeout(function () {
        if (grow.length) {
          if (!grow[0].isConnected || !growRow(grow[0])) grow.shift();
        } else {
          var r = leave.shift();
          if (r.isConnected) park(r);
        }
        work();
      }, 24);
    })();
  }
  /* the row in the middle of what is on screen, for what has no focus to follow */
  function rowInView(box, track) {
    var mid = box.getBoundingClientRect().top + box.clientHeight / 2, list = track.querySelectorAll('.row');
    for (var i = 0; i < list.length; i++) {
      var b = list[i].getBoundingClientRect();
      if (b.top <= mid && b.bottom >= mid) return list[i];
    }
    return null;
  }
  /* a row taken away (its list came back empty) above the viewer: everything under it rises, and the viewer must not see that */
  function dropRow(r) {
    var cur = CS.nav.current(), here = cur && cur.closest && cur.closest('.row');
    var above = here && r.isConnected && here !== r && (r.compareDocumentPosition(here) & Node.DOCUMENT_POSITION_FOLLOWING);
    r.remove();
    if (above && here.isConnected) CS.nav.ensureVisible(cur, true);
  }
  function canPage(c) {
    if (c.ask) return true;
    var ex = c.cat.extra || [];
    return ex.some(function (x) { return x.name === 'skip'; }) || (c.cat.extraSupported || []).indexOf('skip') >= 0;
  }
  /* a finger's scrolling on a phone, the wheel and the arrows of a mouse: nothing focuses, so where the row now stands says what it should hold */
  function rowFromPosition(r) {
    var tr = r.querySelector('.htrack'), box = r.querySelector('.hscroll');
    var step = stepOf(tr);
    if (!r._metas || r._parked || !step) return;
    var gone = window.CS_ANDROID ? Math.abs(box.scrollLeft) : Math.abs(tr._sx || 0);
    var at = Math.round(gone / step) + 2;
    rowWindow(r, at);
    keepFocusIn(tr);
    if (r._more && at >= r._metas.length - 8) r._more();
  }
  /* the wheel can carry the focused poster out of what is kept: the focus moves to what is in view, or the next press would start from nowhere */
  function keepFocusIn(holder) {
    var cur = CS.nav.current();
    if (cur && !cur.isConnected && holder.children.length) CS.nav.focus(holder.children[Math.floor(holder.children.length / 2)], 'no-scroll');
  }
  function followRow(r) {
    if (!window.CS_ANDROID) return;
    var wait = 0;
    r.querySelector('.hscroll').addEventListener('scroll', function () {
      if (wait) return;
      wait = setTimeout(function () { wait = 0; rowFromPosition(r); }, 120);
    }, { passive: true });
  }
  function gridFromPosition(g, box) {
    if (!g._perLine) return;
    var gone = window.CS_ANDROID ? box.scrollTop : Math.abs(g.parentNode._sy || 0);
    var at = Math.round(gone / g._lineH) * g._perLine;
    gridWindow(g, at);
    keepFocusIn(g);
    if (g._more && at >= g._metas.length - g._perLine * 3) g._more();
  }
  function followGrid(g, box) {
    if (!window.CS_ANDROID) return;
    var wait = 0;
    box.addEventListener('scroll', function () {
      if (wait) return;
      wait = setTimeout(function () { wait = 0; if (g.isConnected) gridFromPosition(g, box); }, 120);
    }, { passive: true });
  }
  /* the wheel on a page of rows or of posters. Called on every turn, looked at once it calms */
  function followWheel(screen, gridOf, rowsMoved) {
    var wait = 0;
    screen.slid = function (box, axis) {
      if (axis === 'x') { var r = box.closest('.row'); if (r) rowFromPosition(r); return; }
      clearTimeout(wait);
      wait = setTimeout(function () {
        var g = gridOf && gridOf();
        if (g) gridFromPosition(g, box);
        else if (rowsMoved) rowsMoved(box);
      }, 120);
    };
  }
  /* below the first row the words give way, and about two rows fit. Only movement and fading, which the TV draws smoothly */
  function followDepth(el, c) {
    if (window.CS_ANDROID) return;
    var row = c.closest('.row'), first = el.querySelector('.rows .row:not(.genre-row)'), grid = c.closest('.genre-grid');
    if (grid) { el.classList.add('deep'); wantMore(grid, c, 14); gridSoon(grid, c); return; }
    if (row) { wantMore(row, c, 8); rowSoon(row, c); }
    el.classList.toggle('deep', !!row && row !== first);
  }
  /* just after the press, so the press itself only moves things */
  var windowWait = 0;
  function rowSoon(row, c) {
    if (c._at == null) return;
    clearTimeout(windowWait);
    windowWait = setTimeout(function () { rowWindow(row, c._at); }, 30);
  }
  function gridSoon(grid, c) {
    if (c._at == null) return;
    clearTimeout(windowWait);
    windowWait = setTimeout(function () { gridWindow(grid, c._at); }, 30);
  }

  /* one row of a catalog: from what was kept at once, and fresh when it is old. first(): the row has its first posters */
  /* homeSeen: titles the home page has shown, so that its rows do not repeat each other */
  function loadCatalog(c, r, first, extra, homeSeen) {
    var key = 'cat:' + c.key + (extra && extra.genre ? ':' + extra.genre : '');
    var live = CS.addons.isLive(c.cat.type); /* what is on changes by the minute: a live list is asked fresh each time, never kept */
    var ranked = !live && !extra && (c.ranked || catName(c.cat) === 'الأشهر' || /most popular/i.test(c.cat.name || ''));
    /* a row with a list of its own (c.ask: the season's anime) or its add-on's */
    var ask = function (x) { return c.ask ? c.ask(x && x.skip || 0) : CS.addons.catalog(c.addon, c.cat, x); };
    var cached = live ? null : CS.cache.get(key);
    /* a list that keeps only part of what its add-on gives (c.only: «لاحقاً اليوم»); its pages still count the add-on's own length */
    var keep = function (metas) {
      if (!c.only) return metas;
      var out = metas.filter(c.only);
      out.pageSize = metas.pageSize || metas.length;
      return out;
    };
    var draw = function (metas) {
      if (!r || !r.isConnected) return;
      metas = keep(metas);
      if (!metas.length) { dropRow(r); return; }
      fillList(r, metas, function (m, i) { return live ? liveCard(m) : card(m, ranked && i < 10 ? { rank: i + 1 } : null); }, canPage(c) && function (skip) { return ask(Object.assign({}, extra || {}, { skip: skip })).then(keep); }, homeSeen);
      first();
    };
    if (cached) {
      draw(cached);
      if (CS.cache.age(key) > 3 * 3600e3) ask(extra).then(function (m) { CS.cache.set(key, m); });
      return;
    }
    return ask(extra).then(function (metas) {
      if (!live) CS.cache.set(key, metas);
      draw(metas);
    }, function (e) {
      CS.log('row failed', c.key, e.message || e.name);
      if (r) dropRow(r);
    });
  }
  /* a row's first posters and how it goes on */
  function fillList(r, metas, make, ask, seen) {
    r._metas = metas.slice();
    r._make = make;
    r._wake = function () { unpark(r); };
    var tr = r.querySelector('.htrack'), waiting = !!tr.querySelector('.skeleton, .spin-wrap');
    rowWindow(r, 0, true);
    if (waiting) stagger(Array.prototype.slice.call(tr.children));
    if (seen) metas.forEach(function (m) { seen[m.id] = 1; });
    if (ask) {
      r._more = CS.pager(ask, metas, metas.pageSize || metas.length, function (fresh) {
        Array.prototype.push.apply(r._metas, fresh);
        rowWindow(r, r._at || 0, true);
      }, 0, seen);
      followRow(r);
    }
  }
  /* the next row of a list that comes round again: from where it stopped, leaving out what the home page has shown. A page with little new
     is added to the next, so a row is never a few lonely posters */
  function nextOfList(one, seen, tries) {
    var c = one.c;
    return CS.addons.catalog(c.addon, c.cat, Object.assign({}, one.extra || {}, one.skip ? { skip: one.skip } : {})).then(function (metas) {
      if (!metas.length) { one.ended = true; return []; }
      one.skip += metas.pageSize || metas.length;
      if (!canPage(c)) one.ended = true;
      var fresh = metas.filter(function (m) { return !seen[m.id]; });
      fresh.forEach(function (m) { seen[m.id] = 1; });
      if (fresh.length >= 8 || !tries || one.ended) return fresh;
      return nextOfList(one, seen, tries - 1).then(function (more) { return fresh.concat(more); });
    });
  }
  function skeletonRow(title, key) {
    return row(title, [h('div.card.skeleton'), h('div.card.skeleton'), h('div.card.skeleton'), h('div.card.skeleton'), h('div.card.skeleton'), h('div.card.skeleton'), h('div.card.skeleton')], key);
  }

  /* =============== a tab of its own: movies, series or anime =============== */
  var BROWSE_TAB = { movie: 0.2, series: 0.4, anime: 0.6, sport: 0.75 };
  /* the browsing sections (the redesign, 2026-12-22): one line over the picture holds the section's name and its choices, plain words, always
     in reach; under it the words of the title chosen, then the posters. Each has a shape of its own (app.css .br-…): the films' large posters,
     the series' wide stills, the anime's tall panels */
  function browseHead(name, chips, more) {
    return h('div.br-head.group', null, [
      h('h1.br-name', { text: name }),
      chips.length ? h('div.hscroll', { 'data-pad': '60' }, h('div.htrack', null, chips)) : null,
      more || null
    ]);
  }
  /* the words on top, their line in parts with room between them; what is said of the next episode («يعرض الآن») opens it */
  function browseHero(hero) {
    var show = heroShower(hero), line = hero.querySelector('.hero-line');
    /* until the first title is known, the place of its words */
    hero.querySelector('.hero-logo').appendChild(h('div.skel-line'));
    line.appendChild(h('div.skel-line'));
    CS.skel.lines([88, 64]).forEach(function (x) { hero.querySelector('.hero-desc').appendChild(x); });
    return function (c) {
      show(c);
      var m = c && c._meta;
      if (!m || CS.addons.isLive(m.type)) return;
      line.textContent = '';
      if (c._said) {
        line.appendChild(h('b.br-said' + (c._out ? '.out' : ''), { text: c._said.line }));
        if (c._said.left) line.appendChild(h('span.br-left', null, [seasonBar(c._said.at), h('span', { text: c._said.left })]));
      }
      /* what is left of the season takes the kinds' place: with both, the line grows over the choices under it */
      metaLine(c._said && c._said.left ? Object.assign({}, m, { genres: [] }) : m).split('   ').forEach(function (t) { if (t) line.appendChild(h('span', { text: t })); });
    };
  }
  /* the season, an episode a step: those out are filled, the next one is lit. A long season is a line instead of steps */
  function seasonBar(at) {
    if (!at || at.of < 2) return null;
    if (at.of > 26) return h('i.br-steps.long', null, h('i', { style: 'width:' + Math.round(at.done / at.of * 100) + '%' }));
    var steps = [];
    for (var i = 1; i <= at.of; i++) steps.push(h('i' + (i <= at.done ? '.done' : i === at.now ? '.next' : '')));
    return h('i.br-steps', null, steps);
  }
  /* a page of posters: its first line stands under the words, the next ones rise as at home */
  function gridDepth(el, c) {
    followDepth(el, c);
    var g = c.closest('.genre-grid');
    if (g && !window.CS_ANDROID) el.classList.toggle('deep', c._at >= (g._perLine || Infinity));
  }
  /* still on the section's own icon in the rail, as when it was opened: the page may take the focus once it has something. On another icon
     the viewer is on the way elsewhere */
  function waitingAt(c) { return c.classList.contains('tab') && c.classList.contains('on'); }
  /* nothing to show, or no answer: said where the posters would stand, on the plain night (not over the last title's picture). A way to try
     again takes the focus, unless the viewer is on something else */
  function sayInstead(hero, box, state) {
    ['.hero-logo', '.hero-line', '.hero-desc'].forEach(function (s) { hero.querySelector(s).textContent = ''; });
    setBg(BG_DEFAULT, true);
    box.appendChild(state);
    var cur = CS.nav.current(), b = state.querySelector('.f');
    if (b && (!cur || !cur.isConnected || waitingAt(cur))) CS.nav.focus(b, 'instant');
    else CS.nav.refocus();
  }
  /* the focus is on a choice, not a poster: the words come back, unless the pointer went up there from far down the page. A message's
     button does not pull the page along: its words stay in sight over it */
  function offPosters(el, track, c) {
    if (c.closest('.state')) { track._sy = 0; track.style.transform = ''; }
    if (!track._sy) el.classList.remove('deep');
  }
  /* another choice begins from the top, however far down the last one was (a pointer reaches the choices from anywhere) */
  function trackToTop(track, box) {
    track._sy = 0;
    track.style.transform = '';
    box.scrollTop = 0;
  }
  /* «مسلسلات» opens with its first list as stills, each show's name under its picture. The small picture is enough for the TV's 470 px */
  function stillCard(m, rank) {
    var wide = wideImage(m.id).replace('/medium/', CS.desktop || window.CS_ANDROID ? '/medium/' : '/small/') || m.background;
    var line = [m.releaseInfo, (m.genres || []).slice(0, 2).map(function (g) { return genreName(g) || g; }).join(' · ')].filter(Boolean).join('   ');
    var c = card(m, { wide: true, image: wide || m.poster, image2: m.background, rank: rank, caption: line || ' ' });
    return c;
  }
  function loadStills(c, r, first, seen) {
    var key = 'cat:' + c.key, kept = CS.cache.get(key), ranked = isPopular(c);
    var ask = function (x) { return CS.addons.catalog(c.addon, c.cat, x); };
    var draw = function (metas) {
      if (!r.isConnected) return;
      if (!metas.length) { dropRow(r); return; }
      fillList(r, metas, function (m, i) { return stillCard(m, ranked && i < 10 ? i + 1 : 0); }, canPage(c) && function (skip) { return ask({ skip: skip }); }, seen);
      first();
    };
    if (kept) {
      draw(kept);
      if (CS.cache.age(key) > 3 * 3600e3) ask().then(function (m) { CS.cache.set(key, m); }, function () { /* the kept one stands */ });
      return;
    }
    return ask().then(function (metas) { CS.cache.set(key, metas); draw(metas); }, function (e) {
      CS.log('row failed', c.key, e.message || e.name);
      dropRow(r);
    });
  }

  function browse(kind) {
    var el = section('home.br.br-' + kind);
    var hero = h('div.hero', null, [h('div.hero-logo'), h('div.hero-line'), h('p.hero-desc')]);
    var track = h('div.vtrack');
    var showHero = browseHero(hero);
    el.appendChild(topbar(kind));
    el.appendChild(hero);
    var rowsBox = h('div.rows.vscroll', { 'data-anchor': '0' }, track);
    el.appendChild(rowsBox);
    /* «رياضة»: the account's live lists, each a row of its own as a kind's are (no genres). Two lists of one name (two add-ons'
       «Live Now») are told apart by their add-on's */
    var cats = kind === 'sport' ? CS.addons.liveCatalogs() : CS.addons.homeCatalogs().filter(function (c) { return kindOf(c) === kind; });
    /* Sports Streams' «Today» holds what is on now too: beside its own «Live Now» it keeps only what is still to come («لاحقاً اليوم») */
    var listName = function (c) { return String(c.cat.name || c.cat.id || '').trim().toLowerCase(); };
    if (kind === 'sport') cats.forEach(function (c) {
      if (!/(^|[\s_-])today$/.test(listName(c))) return;
      var hasLive = cats.some(function (o) { return o.addon === c.addon && /(^|[\s_-])live(\s+now)?$/.test(listName(o)); });
      if (hasLive) { c.only = function (m) { return !isOnNow(m); }; c.title = 'لاحقاً اليوم'; }
    });
    var titles = {}, usedTitle = {};
    cats.forEach(function (c) {
      var t = c.title || rowName(c);
      if (kind === 'sport' && usedTitle[t]) t += ' — ' + (c.addon.manifest.name || '');
      usedTitle[t] = 1;
      titles[c.key] = t;
    });
    /* a tab can hold dozens of lists: their rows come as the viewer goes down, and far ones let go, as on the home page. When they are all
       shown, more rows come with no end, as at home (mixRows): the lists again further along, and the kind by genre. Not in «رياضة»:
       what is on now has no «further along» */
    var catsLeft = [], loadedAt = 0, seen = null, mix = mixRows(null), mixing = false, loading = 0;
    function addMix(n) {
      if (!mixing) { mixing = true; mix(Math.max(n, 4)); } else mix(n);
    }
    function addCats(n) {
      /* a batch's rows go in at once, in the lists' own order (they went in as each was asked, so a later batch could pass them) */
      var batch = catsLeft.splice(0, n).map(function (c) {
        var r = skeletonRow(titles[c.key] || rowName(c), c.key);
        /* the tab's first list is its face: larger, in the kind's own shape */
        if (c === cats[0] && kind !== 'sport') r.classList.add('br-lead');
        track.appendChild(r);
        return { c: c, r: r };
      });
      if (batch.length) loading++;
      if (batch.length) CS.pool(batch, 4, function (x) {
        if (kind === 'series' && x.c === cats[0]) return loadStills(x.c, x.r, firstPoster, seen || undefined);
        return loadCatalog(x.c, x.r, firstPoster, null, seen || undefined);
      }).then(function () {
        loading--;
        nothingShown();
        if (!screen.heroSet) firstPoster();
        /* the tab's own lists all in: the rows under them begin (and with only a few lists, the page is not left short) */
        if (!catsLeft.length && !mixing && mix.left() && track.isConnected) addMix(4);
      });
    }
    /* «رياضة»: when every list asked so far came back empty or did not answer, nothing on screen would ask for the next ones: they are
       asked here, and with none left the section says so, with a way to ask again, instead of standing blank */
    function nothingShown() {
      if (!track.isConnected || track.querySelector('.row:not(.genre-row), .genre-grid, .state')) return;
      /* a tab whose first lists all failed: the same, and no rows are begun under it */
      if (kind !== 'sport') {
        catsLeft = [];
        mix = mixRows(null);
        sayInstead(hero, track, CS.errorState({ title: 'ما وصلتنا القوائم', reason: 'ما ردّت إضافات حسابك. تأكد من الإنترنت وجرّب مرة ثانية.', retry: function () { pick(null, chips[0]); } }));
        return;
      }
      if (catsLeft.length) { addCats(4); return; }
      track.appendChild(CS.errorState({ title: 'ما فيه مباريات تطلع الحين', reason: 'إضافة الرياضة ما رجّعت شي أو ما ردّت. جرّب بعد شوي.', retry: reload }));
      CS.nav.refocus();
    }
    function reload() {
      catsLeft = [];
      Array.prototype.slice.call(track.querySelectorAll('.row:not(.genre-row), .state')).forEach(function (x) { x.remove(); });
      el.classList.remove('deep');
      draw(null);
    }
    function nearRow(row) {
      parkFar(track, row);
      var all = track.querySelectorAll('.row'), near = Array.prototype.indexOf.call(all, row) >= all.length - 4;
      if (catsLeft.length && near) addCats(4);
      else if (near && mixing && mix.left()) addMix(4);
    }
    var screen = {
      name: 'browse', el: el, tab: BROWSE_TAB[kind],
      /* «رياضة»: coming back to it ten minutes or more after its lists came (a match watched), what is on is asked again */
      shown: function () { if (kind === 'sport' && loadedAt && Date.now() - loadedAt > 10 * 60e3) reload(); },
      back: backToTop(track, rowsBox),
      focusChanged: function (c) {
        if (!c.classList.contains('card')) { offPosters(el, track, c); return; }
        showHero(c);
        gridDepth(el, c);
        var row = c.closest('.row');
        if (row) nearRow(row);
      },
      defaultFocus: function () { return el.querySelector('.row .card.f') || el.querySelector('.tab.on'); }
    };
    followWheel(screen, function () { return track.querySelector('.genre-grid'); }, function (box) {
      var r = rowInView(box, track);
      if (r) { if (r._wake) r._wake(); nearRow(r); }
    });
    /* a phone has no focus to follow: its scrolling says where the viewer is, and the words on top open their title, as at home */
    if (window.CS_ANDROID) {
      hero.onclick = function () { var c = CS.nav.current(); if (c && c._meta) c.click(); };
      var scrollWait = 0;
      rowsBox.addEventListener('scroll', function () {
        if (scrollWait) return;
        scrollWait = setTimeout(function () {
          scrollWait = 0;
          if (!rowsBox.isConnected || track.querySelector('.genre-grid')) return; /* a genre's posters follow the scrolling themselves */
          var r = rowInView(rowsBox, track);
          if (r) { if (r._wake) r._wake(); nearRow(r); }
          var low = rowsBox.scrollHeight - rowsBox.clientHeight - rowsBox.scrollTop < 900;
          if (catsLeft.length && low) addCats(3);
          else if (low && mixing && mix.left()) addMix(3);
        }, 250);
      }, { passive: true });
    }
    CS.nav.push(screen);
    setBg(BG_DEFAULT, true);
    if (!cats.length) {
      el.insertBefore(browseHead(KIND_WORD[kind] || 'رياضة', []), hero);
      sayInstead(hero, track, CS.emptyState(kind === 'sport' ? { icon: 'plus', title: 'ما عندك إضافة رياضة', text: 'ركّب في حسابك على Stremio إضافة فيها مباريات أو قنوات مباشرة، وبعدها حدّثها من الإعدادات.' }
        : { icon: 'plus', title: 'ما فيه قوائم لهالقسم', text: 'ركّب إضافة فيها هالنوع في حسابك على Stremio، وبعدها حدّثها من الإعدادات.' }));
      return;
    }
    /* the first catalog that can be asked by genre gives the choices; only genres with an Arabic name are offered */
    var genreCat = null, genres = [];
    genreCat = kind === 'sport' ? null : widestByGenre(cats); /* a live list's genres are channel groups, not kinds of film */
    if (genreCat) genres = arabicGenres(genreCat);
    var chips = [];
    function pick(genre, chip) {
      chips.forEach(function (x) { x.classList.toggle('on', x === chip); });
      catsLeft = [];
      mix = mixRows(null);
      mixing = false;
      Array.prototype.slice.call(track.querySelectorAll('.row:not(.genre-row), .genre-grid, .state')).forEach(function (r) { r.remove(); });
      el.classList.remove('deep');
      trackToTop(track, rowsBox);
      draw(genre);
    }
    function firstPoster() {
      var f = track.querySelector('.genre-grid .card.f, .row:not(.genre-row) .card.f');
      /* a list under the first one answered sooner: the page still opens on the first, once it is in or given up (addCats asks again then) */
      var lead = track.querySelector('.row, .genre-grid');
      if (lead && lead.querySelector('.skeleton') && loading) return;
      if (f && f._meta && !screen.heroSet) { screen.heroSet = true; showHero(f); }
      var cur = CS.nav.current();
      if (CS.nav.top() !== screen) return;
      if (!cur || waitingAt(cur) || !cur.isConnected) {
        if (f) CS.nav.focus(f, 'instant');
      } else CS.nav.refocus();
    }
    function draw(genre) {
      screen.heroSet = false;
      rowsBox.dataset.anchor = genre ? '12' : '0';
      if (genre) {
        var grid = h('div.grid.genre-grid', null, CS.skel.cards(16));
        track.appendChild(grid);
        var key = 'cat:' + genreCat.key + ':' + genre, kept = CS.cache.get(key);
        var fill = function (metas) {
          if (!grid.isConnected) return;
          grid.innerHTML = '';
          if (!metas.length) { sayInstead(hero, grid, CS.emptyState({ icon: 'search', title: 'ما فيه عناوين في هالتصنيف', text: 'جرّب تصنيف ثاني.' })); return; }
          grid._metas = metas.slice();
          grid._make = function (m) { return card(m); };
          drawRange(grid, 0, Math.min(metas.length, 42));
          gridWindow(grid, 0, true);
          if (canPage(genreCat)) {
            grid._more = CS.pager(function (skip) { return CS.addons.catalog(genreCat.addon, genreCat.cat, { genre: genre, skip: skip }); }, metas, metas.length, function (fresh) {
              Array.prototype.push.apply(grid._metas, fresh);
              gridWindow(grid, Math.max(0, grid._line || 0) * (grid._perLine || 1), true);
            });
            followGrid(grid, rowsBox);
          }
          firstPoster();
        };
        if (kept) { fill(kept); return; }
        CS.addons.catalog(genreCat.addon, genreCat.cat, { genre: genre }).then(function (metas) { CS.cache.set(key, metas); fill(metas); }, function () {
          if (!grid.isConnected) return;
          grid.innerHTML = '';
          sayInstead(hero, grid, CS.errorState({ title: 'ما ردّت الإضافة', reason: 'ما قدرنا نجيب هالتصنيف الحين.', retry: function () { pick(genre, el.querySelector('.chip.on')); } }));
        });
        return;
      }
      catsLeft = cats.slice();
      loadedAt = Date.now();
      if (kind !== 'sport') {
        seen = {};
        mix = mixRows(track, homeMix(cats, cats), seen);
      }
      addCats(6);
    }
    if (genres.length) {
      var all = h('button.chip.f.on', { onclick: function () { pick(null, all); } }, 'الكل');
      chips = [all].concat(genres.map(function (g) {
        var b = h('button.chip.f', { onclick: function () { pick(g, b); } }, genreName(g));
        return b;
      }));
    }
    el.insertBefore(browseHead(KIND_WORD[kind] || 'رياضة', chips), hero);
    draw(null);
  }

  /* =============== on now (يعرض الآن): series and anime still giving episodes (the owner's wish, 2026-11-14) ===============
     Asked of the hub (/cat/airing), which keeps only shows with an episode in the last 15 days and more to come: one that ends leaves by
     itself. Each poster says when its next episode comes (CS.nextEpisodeWords). One page of posters, line under line, as a genre's */
  /* What is on, tidied (the owner's wish, 2026-11-15: one mixed grid brought every Indian and Chinese daily show). Two levels, as the owner
     asked: series or anime first, then what of it (the most watched now, a service, the best rated, the next to air, a language; the season's anime). Every choice asks the
     hub for shows with a least number of votes, so what almost nobody rated stays out */
  var AIRING_KINDS = [['مسلسلات', 'series'], ['أنمي', 'anime'], ['مكتبتي', 'mine']];
  var AIRING_OPTS = {
    series: [['الأشهر الحين', { kind: 'series', min: 100 }],
      /* the services' own shows (TMDB's networks); a service drops a whole season at once, so the hub keeps its shows 30 days */
      ['نتفلكس', { kind: 'series', net: '213', min: 20 }], ['HBO', { kind: 'series', net: '49|3186', min: 20 }], ['آبل', { kind: 'series', net: '2552', min: 20 }],
      ['برايم', { kind: 'series', net: '1024', min: 20 }], ['ديزني+', { kind: 'series', net: '2739', min: 20 }], ['منصات ثانية', { kind: 'series', net: '453|4330|3353', min: 20 }],
      ['الأعلى تقييمًا', { kind: 'series', min: 300, sort: 'top' }], ['تنزل قريب', { kind: 'series', min: 100, soon: true }],
      ['كوري', { kind: 'series', lang: 'ko', min: 5 }], ['تركي', { kind: 'series', lang: 'tr', min: 10 }]],
    /* «أنمي الموسم»: a season begun within the last months, not one running for decades */
    anime: [['أنمي الموسم', { kind: 'anime', min: 10, fresh: true }], ['الأشهر الحين', { kind: 'anime', min: 30 }], ['الأعلى تقييمًا', { kind: 'anime', min: 100, sort: 'top' }],
      ['تنزل قريب', { kind: 'anime', min: 30, soon: true }]]
  };
  /* «الكل» first in each kind (the owner's wish, 2026-11-15): everything its choices hold, one after another and each once. Series: the most
     watched, then the services, then the languages; anime: the season's, then the rest airing. The best rated and the soonest only reorder those */
  ['series', 'anime'].forEach(function (k) {
    var parts = AIRING_OPTS[k].filter(function (o) { return !o[1].sort && !o[1].soon; }).map(function (o) { return o[1]; });
    AIRING_OPTS[k].unshift(['الكل', { kind: k, all: parts }]);
  });
  /* the grid's titles: the hub's pages one after another; «تنزل قريب» takes the three most watched pages at once, the soonest episode first */
  function airingSource(spec) {
    if (spec.all) return airingAll(spec.all);
    var ask = airingRow(spec), done = false;
    if (!spec.soon) return ask;
    return function () {
      if (done) return Promise.resolve([]);
      done = true;
      return ask().then(function (a) { return ask().then(function (b) { return ask().then(function (c) { return CS.soonestFirst(a.concat(b, c)); }); }); });
    };
  }
  /* «الكل»: one part's pages to its end, then the next part's. A title already shown is not shown again, and a page with nothing new is passed
     over here (the grid would stop after three such). A part that fails is passed over; all failing is the screen's error */
  function airingAll(specs) {
    var asks = specs.map(airingRow), at = 0, seen = {}, failed = 0, got = 0;
    function next(left) {
      if (at >= asks.length) return failed && !got ? Promise.reject(new Error('hub')) : Promise.resolve([]);
      return asks[at]().then(function (metas) {
        if (!metas.length) { at++; return next(left); }
        var fresh = metas.filter(function (m) { if (seen[m.id]) return false; seen[m.id] = 1; return true; });
        if (!fresh.length && left > 1) return next(left - 1);
        got += fresh.length;
        return fresh;
      }, function () { failed++; at++; return next(left); });
    }
    return function () { return next(12); };
  }
  /* one row's titles, a page of the hub's at a time. A page left empty by a language the row leaves out goes on to the next, up to three */
  function airingRow(spec) {
    var page = 1, over = false;
    /* anime: AniList's lists (findbar.js), asked by the device: the season's, the most watched airing, the best rated airing */
    if (spec.kind === 'anime') return function () {
      if (over) return Promise.resolve([]);
      var f = spec.fresh ? { season: CS.anilist.seasonOf(new Date()), page: page } : { status: 'RELEASING', page: page };
      if (spec.sort === 'top') { f.sort = 'SCORE_DESC'; f.pop = 10000; }
      page++;
      return CS.anilist.page(f).then(function (metas) { if (!metas.more) over = true; return metas; });
    };
    function one(tries) {
      if (over) return Promise.resolve([]);
      var q = '/cat/airing?kind=' + spec.kind + '&page=' + (page++) + (spec.lang ? '&lang=' + spec.lang : '') + (spec.min ? '&min=' + spec.min : '') + (spec.sort ? '&sort=' + spec.sort : '') + (spec.net ? '&net=' + encodeURIComponent(spec.net) : '') + (spec.fresh ? '&fresh=1' : '');
      return CS.fetchJson(CS.config.hubUrl + q).then(function (r) {
        if (!r || !r.more) over = true;
        var metas = ((r && r.metas) || []).filter(function (m) { return m.id && !(spec.skip && spec.skip.indexOf(m.lang) >= 0); });
        metas.forEach(function (m) { if (m.arDescription && !arabicNow(m)) { m.description = m.arDescription; m.arabic = true; } });
        return metas.length || over || tries <= 1 ? metas : one(tries - 1);
      });
    }
    return function () { return one(3); };
  }
  /* «مكتبتي» (the owner's wish, 2026-11-14): the shows in this profile's library that are on now, the soonest episode first. The hub is asked
     8 at a time (/cat/airing/mine); it knows IMDb and Kitsu ids. One answer for all: the posters are as the library has them */
  function libraryShows() {
    var own = {}, ids = [];
    CS.lib.libraryList().forEach(function (it) {
      if (it.type === 'movie' || own[it._id] || !/^(tt\d+|kitsu:\d+)$/.test(it._id || '')) return;
      own[it._id] = it;
      ids.push(it._id);
    });
    return { own: own, ids: ids.slice(0, 96) };
  }
  function airingMine(shows) {
    var done = false;
    return function () {
      if (done || !shows.ids.length) return Promise.resolve([]);
      done = true;
      var parts = [], failed = 0;
      for (var i = 0; i < shows.ids.length; i += 8) parts.push(shows.ids.slice(i, i + 8));
      return Promise.all(parts.map(function (p) {
        return CS.fetchJson(CS.config.hubUrl + '/cat/airing/mine?ids=' + encodeURIComponent(p.join(','))).then(function (r) { return (r && r.metas) || []; },
          function () { failed++; return []; });
      })).then(function (lists) {
        if (failed === parts.length) throw new Error('hub');
        var out = [], twice = {};
        lists.forEach(function (l) {
          l.forEach(function (m) {
            var it = m && shows.own[m.id];
            /* one show kept under both its Kitsu and its IMDb id: once */
            if (!it || twice[m.imdb || m.id]) return;
            twice[m.imdb || m.id] = 1;
            m.type = it.type;
            if (it.name) m.name = it.name;
            if (it.poster) m.poster = it.poster;
            if (m.arDescription && !arabicNow(m)) { m.description = m.arDescription; m.arabic = true; }
            out.push(m);
          });
        });
        return CS.soonestFirst(out);
      });
    };
  }
  function airing() {
    var el = section('home.br.br-airing');
    var hero = h('div.hero', null, [h('div.hero-logo'), h('div.hero-line'), h('p.hero-desc')]);
    var track = h('div.vtrack');
    var showHero = browseHero(hero);
    el.appendChild(topbar('airing'));
    el.appendChild(hero);
    var box = h('div.rows.vscroll', { 'data-anchor': '78' }, track);
    el.appendChild(box);
    var screen = {
      name: 'airing', el: el, tab: 0.7,
      focusChanged: function (c) {
        if (!c.classList.contains('card')) { offPosters(el, track, c); return; }
        showHero(c);
        gridDepth(el, c);
      },
      defaultFocus: function () { return el.querySelector('.genre-grid .card.f') || el.querySelector('.chip.on') || el.querySelector('.tab.on'); }
    };
    followWheel(screen, function () { return track.querySelector('.genre-grid'); });
    /* a phone has no focus to follow: the words on top open their title, as in the other sections */
    if (window.CS_ANDROID) hero.onclick = function () { var c = CS.nav.current(); if (c && c._meta) c.click(); };
    CS.nav.push(screen);
    setBg(BG_DEFAULT, true);
    var chips = AIRING_KINDS.map(function (k, i) {
      var b = h('button.chip.f' + (i ? '' : '.on'), { onclick: function () { pickKind(k[1], b); } }, k[0]);
      return b;
    });
    el.insertBefore(browseHead('يعرض الآن', chips), hero);
    /* under the words, right over the posters, what of the kind: the services and the rest, one on */
    var optTrack = h('div.htrack'), optRow = h('div.row.group.genre-row.airing-opts', { 'data-key': 'opts' }, h('div.hscroll', null, optTrack));
    track.appendChild(optRow);
    var opts = [];
    function drawOpts(kind) {
      optTrack.innerHTML = '';
      optTrack._sx = 0;
      optTrack.style.transform = '';
      opts = (AIRING_OPTS[kind] || []).map(function (o, i) {
        var b = h('button.chip.f' + (i ? '' : '.on'), { onclick: function () { pick(o[1], b, opts); } }, o[0]);
        optTrack.appendChild(b);
        return b;
      });
      optRow._last = opts[0]; /* coming down into them: on the chosen one */
      optRow.style.display = opts.length ? '' : 'none';
    }
    function pickKind(kind, chip) {
      chips.forEach(function (x) { x.classList.toggle('on', x === chip); });
      drawOpts(kind);
      pick(kind === 'mine' ? 'mine' : AIRING_OPTS[kind][0][1], null, opts);
    }
    var asked = 0;
    function make(m) {
      var said = CS.airingSay(m);
      var c = card(m);
      if (said) {
        /* the episode of how many and its day under the poster, clear of its picture. Out already or today: the red dot of what is on */
        c._said = said;
        c._out = said.out;
        c.appendChild(h('div.br-day' + (c._out ? '.out' : ''), null, [h('b', { text: said.top }), said.sub ? h('span', { text: said.sub }) : null]));
      }
      return c;
    }
    function pick(kinds, chip, row) {
      if (chip) (row || chips).forEach(function (x) { x.classList.toggle('on', x === chip); });
      Array.prototype.slice.call(track.querySelectorAll('.genre-grid')).forEach(function (g) { g.remove(); });
      el.classList.remove('deep');
      trackToTop(track, box);
      draw(kinds);
    }
    function firstPoster() {
      var f = track.querySelector('.genre-grid .card.f');
      if (f && f._meta && !screen.heroSet) { screen.heroSet = true; showHero(f); }
      if (CS.nav.top() !== screen) return;
      var cur = CS.nav.current();
      if (!cur || waitingAt(cur) || !cur.isConnected) {
        var onChip = el.querySelector('.chip.on');
        if (onChip || f) CS.nav.focus(onChip || f, 'instant');
      } else CS.nav.refocus();
    }
    function draw(kinds) {
      var shows = kinds === 'mine' ? libraryShows() : null;
      var mine = ++asked, more = shows ? airingMine(shows) : airingSource(kinds);
      screen.heroSet = false;
      var grid = h('div.grid.genre-grid', null, CS.skel.cards(14));
      track.appendChild(grid);
      /* a short first page leaves the screen half empty and nothing to scroll: the next pages come at once until it is full */
      var fillUp = function () { if (grid.isConnected && grid._more && grid._metas.length < 30) grid._more(); };
      more().then(function (metas) {
        if (mine !== asked || !grid.isConnected) return;
        grid.innerHTML = '';
        if (!metas.length) {
          sayInstead(hero, grid, CS.emptyState(!shows ? { icon: 'search', title: 'ما فيه شي يعرض الآن', text: 'جرّب بعدين.' }
            : !shows.ids.length ? { icon: 'heart', title: 'ما في مكتبتك مسلسلات ولا أنمي', text: 'أضف اللي تتابعه بزر «أضف لمكتبتي» من صفحته، ويطلع هنا لما تنزل حلقاته.' }
            : { icon: 'heart', title: 'ولا شي من مكتبتك يعرض الآن', text: 'أول ما يرجع واحد منها وتنزل له حلقة، أو يقرب موسمه الجديد، يطلع هنا.' }));
          return;
        }
        grid._metas = metas.slice();
        grid._make = make;
        drawRange(grid, 0, Math.min(metas.length, 42));
        gridWindow(grid, 0, true);
        grid._more = CS.pager(more, metas, metas.length, function (fresh) {
          Array.prototype.push.apply(grid._metas, fresh);
          gridWindow(grid, Math.max(0, grid._line || 0) * (grid._perLine || 1), true);
          fillUp();
        });
        followGrid(grid, box);
        firstPoster();
        fillUp();
      }, function () {
        if (mine !== asked || !grid.isConnected) return;
        grid.innerHTML = '';
        sayInstead(hero, grid, CS.errorState({ title: 'ما قدرنا نجيب اللي يعرض الآن', reason: 'تأكد من الإنترنت وجرّب مرة ثانية.', retry: function () { pick(kinds); } }));
      });
    }
    drawOpts('series');
    draw(AIRING_OPTS.series[0][1]);
  }

  function home() {
    var el = section('home');
    var hero = h('div.hero', null, [h('div.hero-logo'), h('div.hero-line'), h('p.hero-desc')]);
    if (window.CS_ANDROID) hero.onclick = function () { var c = CS.nav.current(); if (c && c._meta) c.click(); };
    var track = h('div.vtrack');
    var rows = h('div.rows.vscroll', { 'data-anchor': '0' }, track);
    el.appendChild(topbar('home'));
    el.appendChild(hero);
    el.appendChild(rows);
    function viewMoved() {
      if (!rows.isConnected) return;
      var r = rowInView(rows, track);
      if (!r) return;
      /* being next, the rows around it are needed now: it may have been a long way */
      r._wake && r._wake();
      parkFar(track, r);
      var all = track.querySelectorAll('.row');
      if (addMix.left() && Array.prototype.indexOf.call(all, r) >= all.length - 4) addMix(4);
    }
    /* a phone has no focus to follow: its scrolling tells where the viewer is. Looked at a few times a second, not on every step */
    if (window.CS_ANDROID) {
      var scrollWait = 0;
      rows.addEventListener('scroll', function () {
        if (rows.scrollHeight - rows.clientHeight - rows.scrollTop < 900) addMix(3);
        if (scrollWait) return;
        scrollWait = setTimeout(function () { scrollWait = 0; viewMoved(); }, 250);
      }, { passive: true });
    }

    var showHero = heroShower(hero);
    /* going from row to row the words wait for the page to have set off. Along a row they change at once, as they always did */
    var heroWait = 0, heroRow = null;
    function heroFor(c) {
      var row = c.closest('.row');
      clearTimeout(heroWait);
      if (row === heroRow) { showHero(c); return; }
      heroRow = row;
      heroWait = setTimeout(function () { if (CS.nav.current() === c) showHero(c); }, 170);
    }

    /* continue watching first */
    var cwRow = null;
    function drawCW() {
      var list = CS.lib.continueWatching().slice(0, 20);
      var cards = list.map(function (it) {
        var m = { id: it._id, type: it.type, name: it.name, poster: it.poster, background: '', logo: '' };
        var st = it.state, vid = st.video_id || '', ep = /:(\d+):(\d+)$/.exec(vid);
        var left = st.duration ? Math.max(0, Math.round((st.duration - st.timeOffset) / 60000)) : 0;
        var kept = CS.cache.get('meta:' + it.type + ':' + it._id);
        /* before anything can take the focus: the hero reads these at once */
        if (kept) { m.background = kept.background; m.logo = kept.logo; m.description = kept.description; }
        var line = [ep ? CS.epLabel(+ep[1], +ep[2]) : '', st.timeOffset <= 1 ? 'الحلقة التالية' : left ? 'باقي ' + CS.minLeft(left) : ''].filter(Boolean).join(' · ');
        /* the title's own picture, never a frame of the episode (owner's choice). OK opens its page, where the first
           button goes on from the episode left off */
        var c = card(m, {
          progress: st.duration ? st.timeOffset / st.duration : null,
          wide: true,
          image: (kept && kept.background) || wideImage(it._id),
          caption: line,
          hero: line
        });
        c._cwId = it._id;
        c._askRemove = function () { askDismiss(it._id, it.name, function () { afterRemove(c); }, function () { CS.views.detail(m.type, m.id, m, { resume: true }); }); };
        c.addEventListener('contextmenu', function (e) { e.preventDefault(); CS.nav.focus(c, 'no-scroll'); c._askRemove(); });
        return c;
      });
      if (!cards.length) { if (cwRow) { cwRow.remove(); cwRow = null; } return; }
      var hint = window.CS_ANDROID ? 'اضغط مطوّل على البطاقة لخيارات أكثر' : CS.desktop ? 'زر الفأرة اليمين أو Delete لخيارات أكثر' : 'اضغط مطوّل على OK لخيارات أكثر';
      var was = CS.nav.current();
      if (!cwRow) {
        cwRow = row('متابعة المشاهدة', cards, 'cw', CS.settings.cwHintSeen ? null : hint);
        if (!CS.settings.cwHintSeen) { CS.settings.cwHintSeen = true; CS.saveSettings(); }
        track.insertBefore(cwRow, track.firstChild);
      }
      else fillRow(cwRow, cards);
      /* the focused card was drawn again: the focus moves to its new copy */
      if (was && was._cwId && !was.isConnected && homeScreen && CS.nav.top() === homeScreen) {
        var again = cards.filter(function (c) { return c._cwId === was._cwId; })[0];
        if (again) CS.nav.focus(again, 'instant');
      }
      /* fill hero info from the cached title pages */
      cards.forEach(function (c) {
        var cached = CS.cache.get('meta:' + c._meta.type + ':' + c._meta.id);
        if (cached) { c._meta.background = cached.background; c._meta.logo = cached.logo; c._meta.description = cached.description; }
      });
      drawBecause();
    }

    /* "because you watched": the newest title with a known genre, and the same genre from a catalog that can be asked by it */
    var becauseDone = false;
    function drawBecause() {
      if (becauseDone || !cwRow) return;
      var seed = null, gen = '';
      CS.lib.continueWatching().some(function (it) {
        var k = CS.cache.get('meta:' + it.type + ':' + it._id);
        var g = k && k.genres && k.genres.filter(genreName)[0];
        if (g && (it.type === 'movie' || it.type === 'series')) { seed = it; gen = g; return true; }
        return false;
      });
      if (!seed) return;
      var cat = CS.addons.homeCatalogs().filter(function (c) {
        return c.cat.type === seed.type && (c.cat.extra || []).some(function (x) { return x.name === 'genre' && x.options && x.options.indexOf(gen) >= 0; });
      })[0];
      if (!cat) return;
      becauseDone = true;
      var r = skeletonRow('لأنك شفت ' + seed.name, 'because');
      var afterTops = track.querySelector('.row[data-mix]');
      track.insertBefore(r, afterTops || null);
      var mine = {};
      CS.lib.libraryList().forEach(function (i) { mine[i._id] = 1; });
      CS.lib.continueWatching().forEach(function (i) { mine[i._id] = 1; });
      CS.addons.catalog(cat.addon, cat.cat, { genre: gen }).then(function (metas) {
        var fresh = metas.filter(function (m) { return !mine[m.id]; });
        if (fresh.length < 5 || !r.isConnected) { dropRow(r); return; }
        fillList(r, fresh.slice(0, 20), function (m) { return card(m); });
        CS.nav.refocus();
      }, function () { dropRow(r); });
    }

    /* after a removal: the focus moves to the card that took its place (or the one before), else the first poster */
    function afterRemove(c) {
      var cards = cwRow ? Array.prototype.slice.call(cwRow.querySelectorAll('.card')) : [];
      var i = cards.indexOf(c);
      drawCW();
      var now = cwRow ? cwRow.querySelectorAll('.card') : [];
      var next = now[Math.min(Math.max(i, 0), now.length - 1)] || track.querySelector('.row .card.f');
      if (next) CS.nav.focus(next, 'instant');
    }

    /* rows of every section, added as the viewer goes down (mixRows) */
    var addMix = mixRows(null), homeSeen = {};
    function moreRowsNear(c) {
      var row = c.closest('.row');
      if (!row) return;
      parkFar(track, row);
      if (!addMix.left()) return;
      var all = track.querySelectorAll('.row');
      if (Array.prototype.indexOf.call(all, row) >= all.length - 4) addMix(4);
    }
    function drawRows() {
      Array.prototype.slice.call(track.querySelectorAll('.row:not([data-key=cw]):not([data-key=because])')).forEach(function (r) { r.remove(); });
      homeSeen = {};
      var allCats = CS.addons.homeCatalogs(), cats = seasonTops(homeTops(allCats)), rowOf = {};
      cats.forEach(function (c) {
        var r = skeletonRow(rowName(c), c.key);
        r._cat = c;
        rowOf[c.key] = r;
        track.appendChild(r);
      });
      var kept = track.querySelector('.row[data-key=because]');
      if (kept) track.appendChild(kept);
      addMix = mixRows(track, homeMix(allCats, cats), homeSeen);
      var t0 = Date.now();
      CS.pool(cats, 4, function (c) {
        /* by reference: catalog ids may hold characters a selector cannot take */
        return loadCatalog(c, rowOf[c.key], function () {
          /* the first row arrived before any key was pressed: start on its first poster */
          var cur = CS.nav.current();
          if (!CS.touched && CS.nav.top() === homeScreen && (!cur || cur.classList.contains('tab'))) {
            var first = track.querySelector('.row .card.f');
            if (first) CS.nav.focus(first, 'instant');
          } else CS.nav.refocus();
        }, null, homeSeen);
      }).then(function () {
        CS.log('home rows ready', cats.length, (Date.now() - t0) + 'ms');
        var old = track.querySelector('.state');
        if (old) old.remove();
        /* after the first rows, so the rows under them do not repeat what they show */
        if (track.querySelector('.row:not([data-key=cw])')) { addMix(6); return; }
        var box = cats.length
          ? CS.errorState({ title: 'ما وصلنا للإضافات', reason: 'ما ردّت أي إضافة بقوائمها. غالبًا الإنترنت مقطوع أو بطيء الحين.', retry: function () { box.remove(); drawRows(); },
            details: 'home rows: ' + cats.length + ' asked, 0 answered\n' + CS.logs.slice(-8).join('\n') })
          : CS.emptyState({ icon: 'plus', title: 'ما فيه إضافات بقوائم', text: 'ركّب إضافات في حسابك على Stremio (مثل Cinemeta)، وبعدها حدّثها من الإعدادات.',
            action: { label: 'افتح الإعدادات', run: function () { CS.views.settings(); } } });
        track.appendChild(box);
        if (CS.nav.top() === homeScreen && (!CS.nav.current() || !CS.nav.current().isConnected)) CS.nav.refocus();
      });
    }

    homeScreen = {
      name: 'home', el: el, tab: 0,
      /* on a "continue watching" card: Delete asks to remove it, OK waits to tell a long press from a short one */
      keys: function (e) {
        var cur = CS.nav.current();
        if (!cur || !cur._cwId) return false;
        if (e.keyCode === 46) { cur._askRemove(); return true; }
        if (e.keyCode !== CS.KEY.OK) return false;
        if (!e.repeat && press.card !== cur) pressDown(cur);
        return true;
      },
      focusChanged: function (c) { if (c.classList.contains('card')) { heroFor(c); followDepth(el, c); moreRowsNear(c); } else el.classList.remove('deep'); },
      back: backToTop(track, rows),
      defaultFocus: function () { return el.querySelector('.row .card.f') || el.querySelector('.tab.f'); },
      shown: function () { drawCW(); if (CS.nav.current() && CS.nav.current()._meta) showHero(CS.nav.current()); },
      redrawRows: drawRows,
      redrawCW: drawCW
    };
    followWheel(homeScreen, null, viewMoved);
    CS.nav.reset(homeScreen);
    drawCW();
    drawRows();
    setBg(BG_DEFAULT, true);
  }

  /* =============== title page =============== */
  /* «ترتيب الحلقات»: true = «طول», a list down the page. Unset, each device keeps its own: the phone a list, the TV and the PC a row */
  function epTall() { var v = CS.settings.epLayout; return v ? v === 'tall' : !!window.CS_ANDROID; }

  /* the title page's main button: what it does, and under it where (the season, what is left) */
  function goKids(words) {
    return [h('span.ico-wrap', { html: CS.icon('play') }), h('span.go-words', null, [h('b', { text: words[0] }), words[1] ? h('small', { text: words[1] }) : null])];
  }
  function epSeason(v) { return v.season ? 'الموسم ' + v.season : 'حلقة خاصة'; }

  function paintDone(b, on) {
    CS.setIcon(b, on ? 'check' : 'flag', 'أكملته');
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  function detail(type, id, seed, opts) {
    opts = opts || {};
    var el = section('detail');
    var info = h('div.detail-info');
    var actions = h('div.actions.group');
    var seasonsBar = h('div.seasons.group.hscroll', { 'data-pad': '60' }, h('div.htrack'));
    /* «ترتيب الحلقات» (settings): a row across, or a list down the page. On the TV and the PC the list is one group the arrows
       go down through (nav.js vlist), with no sideways row around it; the phone keeps its own scrolling either way */
    var tall = epTall();
    var episodes = tall && !window.CS_ANDROID ? h('div.row.episodes.group.vlist', null, h('div.htrack'))
      : h('div.row.episodes.group' + (tall ? '' : '.wide'), null, h('div.hscroll', null, h('div.htrack')));
    var epInfo = h('p.ep-info');
    if (tall) epInfo.style.display = 'none'; /* each episode in the list says its own date and story */
    /* «أعمال الاستديو» and «أعمال الكاتب»: a row of their own under the buttons, smaller (they lead away from this title) */
    var makersRow = h('div.makers.group', { style: { display: 'none' } });
    /* «ذات صلة»: the rest of an anime's story at the foot of the page (findRelated) */
    var relatedBox = h('div.related');
    el.appendChild(h('div.vscroll.detail-scroll', { 'data-pad': '80' }, h('div.vtrack', null, [info, actions, makersRow, seasonsBar, episodes, epInfo, relatedBox])));
    addBack(el);
    /* no top bar here: the eye tears its way through the page to watch what is chosen (brand.js) */
    if (CS.eyeLife && CS.eyeLife.peek) CS.eyeLife.peek(el);
    var meta = null, watched = new Set(), season = null;
    /* «أعمال الاستديو» and «أعمال الكاتب» (the owner, 2026-12-09): on an anime's page, once its studio and writer are known
       (findbar.js CS.anilist.makersOf), each with its name; a title that is not an anime has none, and no row. Both open one screen.
       They were among the buttons first: seven were too many for one line on the TV (each word broke in two) */
    function makerChip(kind, icon, words, list) {
      return h('button.chip.f.maker-chip', { onclick: function () { makersScreen(makers, kind); } }, [
        h('span.maker-ico', { html: CS.icon(icon) }), h('span', { text: words }),
        h('span.maker-name', { dir: 'auto', text: list.map(function (x) { return x.name; }).join('، ') })]);
    }
    var makers = null;
    function findMakers(m) {
      if (!CS.anilist || !CS.anilist.makersOf || CS.addons.isLive(m.type)) return;
      CS.anilist.makersOf(m).then(function (got) {
        if (!got.studios.length && !got.writers.length || meta !== m || !el.isConnected) return;
        makers = got;
        makersRow.innerHTML = '';
        if (got.studios.length) makersRow.appendChild(makerChip('studio', 'studio', 'أعمال الاستديو', got.studios));
        if (got.writers.length) makersRow.appendChild(makerChip('writer', 'pen', 'أعمال الكاتب', got.writers));
        makersRow.style.display = '';
      });
    }
    /* «ذات صلة» (the owner, 2026-12-09: «في اعمال زي كيميتسو اعماله منفصلة لازم ابحث في كل بطاقه وكل فلم و موسم»): an anime's other
       seasons, arcs, films and specials, in the order they came out (findbar.js CS.anilist.relatedOf), each with what it is and its
       year under it; none for a title that is not an anime or has nothing else */
    function findRelated(m) {
      if (!CS.anilist || !CS.anilist.relatedOf || CS.addons.isLive(m.type)) return;
      CS.anilist.relatedOf(m).then(function (list) {
        if (!list.length || meta !== m || !el.isConnected) return;
        var short = CS.anilist.shortNames(list.map(function (x) { return x.name; }).concat(list.length < 2 ? [m.name] : []));
        var cards = list.map(function (x, i) {
          var c = card(x, { caption: [x.form, x.releaseInfo].filter(Boolean).join(' · ') });
          /* under the poster, what tells it from the rest («Infinity Castle», not «Demon Slayer: Kimetsu no…») */
          var nm = c.querySelector('.card-cap-name');
          if (nm) { nm.textContent = short[i]; nm.dir = 'auto'; }
          return c;
        });
        relatedBox.innerHTML = '';
        relatedBox.appendChild(row('ذات صلة', cards, 'related', 'بترتيب نزولها'));
      });
    }
    /* the phone's download button, and the small mark on each episode: they follow the download while it runs */
    var dlBtn = null, dlVideo = null, dlMarks = {};
    var stopDl = CS.downloads ? CS.downloads.onChange(paintDl) : null;

    function dlAct(video) {
      var d = CS.downloads.forVideo(video.id);
      if (d && d.state !== 'failed') CS.views.downloads();
      else streams(meta, video, { download: true });
    }
    function paintDlBtn() {
      if (!dlBtn) return;
      var d = CS.downloads.forVideo(dlVideo.id);
      var what = meta.type === 'series' ? ' الحلقة ' + dlVideo.episode : '';
      if (!d) CS.setIcon(dlBtn, 'down', 'تحميل' + what);
      else if (d.state === 'done') CS.setIcon(dlBtn, 'check', 'محمّل' + what);
      else if (d.state === 'failed') CS.setIcon(dlBtn, 'down', 'أعد التحميل');
      else CS.setIcon(dlBtn, 'down', d.total > 0 ? CS.downloads.short(d) : 'يتحمّل…');
    }
    function paintMark(b, video) {
      var d = CS.downloads.forVideo(video.id);
      if (!d || d.state === 'done') CS.setIcon(b, d ? 'check' : 'down');
      else b.textContent = CS.downloads.short(d);
      b.className = 'ep-dl' + (d ? ' ' + d.state : '');
    }
    function paintDl() {
      paintDlBtn();
      Object.keys(dlMarks).forEach(function (id) { paintMark(dlMarks[id].el, dlMarks[id].video); });
    }

    function drawInfo(m) {
      info.innerHTML = '';
      CS.session.originalLang(m); /* asked now (once per title), so it is known by the time a source is chosen */
      var title = m.logo ? h('div.detail-logo', null, lightLogo(h('img', { src: m.logo, alt: '', onerror: function () { this.parentNode.textContent = m.name; } }), m.logo)) : h('h1.detail-title', { text: m.name });
      info.appendChild(title);
      info.appendChild(fillLine(h('div.detail-line'), m));
      arabicNow(m);
      var desc = CS.addons.isLive(m.type) ? '' : m.description || ''; /* a match's words only say its name and its time in UTC again */
      var descEl = h('p.detail-desc', { text: desc });
      var descFrom = h('div.detail-source', { text: m.arabic ? 'الوصف من ويكيبيديا' : '' });
      if (desc) info.appendChild(descEl);
      info.appendChild(descFrom);
      if (!m.arabic) CS.session.arabicInfo(m).then(function () {
        if (!arabicNow(m) || !descEl.isConnected) return;
        descEl.textContent = m.description;
        descFrom.textContent = 'الوصف من ويكيبيديا';
      });
      if (m.cast && m.cast.length) info.appendChild(h('div.detail-cast', { text: m.cast.slice(0, 5).join('، ').replace(/&apos;|&#0?39;/g, '’').replace(/&amp;/g, '&') }));
      setBg(m.background || wideImage(m.id), true);
    }
    if (seed) drawInfo(seed);
    else CS.skel.lines([55, 35, 90, 80, 60]).forEach(function (x) { info.appendChild(x); });
    CS.skel.buttons(2).forEach(function (x) { actions.appendChild(x); });
    if (type === 'series') CS.skel.episodes(4).forEach(function (x) { episodes.querySelector('.htrack').appendChild(x); });

    function epVideo(vid) { return meta.videos.filter(function (x) { return x.id === vid; })[0]; }

    function drawActions() {
      actions.innerHTML = '';
      var live = CS.addons.isLive(meta.type); /* a live match: watched now or not at all, so no place to go on from, no library, no download */
      var rp = live ? null : CS.lib.resumePoint(meta.id);
      var first = null, playV = null, playAt = 0;
      dlVideo = null;
      if (meta.type === 'series') {
        var vid = rp && epVideo(rp.videoId);
        if (vid) {
          var left = rp.offset > 5 && rp.duration ? Math.max(0, Math.round((rp.duration - rp.offset) / 60)) : 0;
          var label = [(rp.offset > 5 ? 'أكمل الحلقة ' : 'شغّل الحلقة ') + vid.episode, epSeason(vid) + (left ? ' · باقي ' + CS.minLeft(left) : rp.offset > 5 ? ' · من ' + CS.fmtTime(rp.offset) : '')];
          first = h('button.btn.primary.go.f', { onclick: function () { streams(meta, vid, { resume: rp.offset > 5 ? rp.offset : 0 }); } }, goKids(label));
          dlVideo = vid; playV = vid; playAt = rp.offset > 5 ? rp.offset : 0;
        } else {
          var e1 = meta.videos.filter(function (x) { return x.season > 0; })[0];
          if (e1) first = h('button.btn.primary.go.f', { onclick: function () { streams(meta, e1); } }, goKids(['شغّل الحلقة ' + e1.episode, epSeason(e1)]));
          dlVideo = e1 || null; playV = e1 || null;
        }
      } else {
        var mv = { id: meta.id, title: meta.name };
        dlVideo = mv;
        var resumeAt = rp && rp.videoId === meta.id && rp.offset > 5 ? rp.offset : 0;
        first = h('button.btn.primary.go.f', { onclick: function () { streams(meta, mv, { resume: resumeAt }); } }, goKids(resumeAt ? ['أكمل', 'من ' + CS.fmtTime(resumeAt)] : ['شغّل']));
        playV = mv; playAt = resumeAt;
      }
      if (first) actions.appendChild(first);
      /* «المصادر»: what «شغّل» would play, but its list of sources to choose from instead of the best one playing by itself.
         With the automatic choice turned off, or for a match (its channels always open as a list), «شغّل» already opens the list,
         so it is not there */
      if (first && playV && CS.settings.autoBest && !CS.addons.isLive(meta.type)) {
        var srcV = playV, srcAt = playAt;
        first.classList.add('with-sources');
        actions.appendChild(h('button.btn.f.sources-btn', { onclick: function () { streams(meta, srcV, { resume: srcAt, choose: true }); } }, CS.iconKids('list', 'المصادر')));
        actions.appendChild(h('div.actions-break')); /* the phone: «شغّل» and «المصادر» on a line of their own */
      }
      var lib = h('button.btn.f.half', {
        onclick: function () {
          var on = CS.lib.toggleLibrary(meta);
          CS.setIcon(lib, on ? 'check' : 'plus', on ? 'في مكتبتي' : 'أضف لمكتبتي');
          CS.toast(on ? 'انضاف لمكتبتك' : 'انحذف من مكتبتك');
        }
      }, CS.lib.inLibrary(meta.id) ? CS.iconKids('check', 'في مكتبتي') : CS.iconKids('plus', 'أضف لمكتبتي'));
      if (!live) actions.appendChild(lib);
      /* «أكملته» (the owner, 2026-12-04): on every title, in the library or not; what is marked moves to «مكتبتي» › «أكملتها» (2026-12-30), and
         its news are in «أخبار أعمالي» */
      var doneB = h('button.btn.f.half.done-btn', {
        onclick: function () {
          var on = CS.done.toggle(meta);
          paintDone(doneB, on);
          CS.toast(on ? 'تم، تلقاه في مكتبتك تحت «أكملتها»' : CS.lib.inLibrary(meta.id) ? 'رجع مع أعمالك اللي ما أكملتها' : 'انشال من «أكملتها»');
        }
      });
      paintDone(doneB, CS.done.has(meta.id));
      if (!live) actions.appendChild(doneB);
      /* a series of many episodes: one of them at random, to its sources like any other */
      if (meta.type === 'series' && CS.roll.randomEpisode(meta, Math.random, Date.now())) actions.appendChild(h('button.btn.f.half', { onclick: function () {
        var v = CS.roll.randomEpisode(meta, Math.random, Date.now());
        if (!v) return;
        CS.toast('حلقة عشوائية: ' + CS.epLabel(v.season, v.episode));
        streams(meta, v);
      } }, CS.iconKids('dice', 'حلقة عشوائية')));
      dlBtn = null;
      if (CS.downloads && dlVideo && !live) {
        var forDl = dlVideo;
        dlBtn = h('button.btn.f.half', { onclick: function () { dlAct(forDl); } });
        paintDlBtn();
        actions.appendChild(dlBtn);
      }
      if (CS.lib.inContinueWatching(meta.id)) actions.appendChild(h('button.btn.f', { onclick: function () {
        askDismiss(meta.id, meta.name, function () { refreshProgress(); });
      } }, CS.iconKids('close', 'شيلها من المتابعة')));
      return first;
    }

    function drawSeasons() {
      var seasons = [];
      meta.videos.forEach(function (x) { if (x.season != null && seasons.indexOf(x.season) < 0) seasons.push(x.season); });
      seasons.sort(function (a, b) { return (a || 999) - (b || 999); });
      var tr = seasonsBar.querySelector('.htrack');
      tr.innerHTML = '';
      seasons.forEach(function (s) {
        var b = h('button.season.f' + (s === season ? '.on' : ''), { onclick: function () { season = s; drawSeasons(); drawEpisodes(); } }, s === 0 ? 'خاص' : 'الموسم ' + s);
        b._onFocus = function () { };
        tr.appendChild(b);
      });
      seasonsBar.style.display = seasons.length > 1 ? '' : 'none';
    }

    /* an episode's story on the phone: two lines, and all of it when its words are touched (a touch elsewhere plays) */
    function storyOf(text) {
      var more = h('span.ep-more', { text: 'المزيد' });
      var words = h('span.ep-words', { text: text });
      var box = h('div.ep-story', { onclick: function (e) {
        if (!box.classList.contains('long')) return;
        e.stopPropagation();
        more.textContent = box.classList.toggle('open') ? 'أقل' : 'المزيد';
      } }, [words, more]);
      setTimeout(function () { if (box.isConnected && words.scrollHeight > words.clientHeight + 1) box.classList.add('long'); }, 0);
      return box;
    }
    function epDate(vid) { return new Date(vid.released).toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { year: 'numeric', month: 'long', day: 'numeric' }); }

    function drawEpisodes(focusVid) {
      var tr = episodes.querySelector('.htrack');
      tr.innerHTML = '';
      tr._sx = 0; tr.style.transform = '';
      var rp = CS.lib.resumePoint(meta.id);
      var target = null;
      dlMarks = {};
      /* in the order of the story: the add-ons do not always list a season's episodes that way */
      meta.videos.filter(function (x) { return x.season === season; }).sort(function (a, b) { return (a.episode || 0) - (b.episode || 0); }).forEach(function (vid) {
        var future = vid.released && new Date(vid.released) > new Date();
        var mark = null;
        if (CS.downloads && !future) {
          mark = h('span.ep-dl', { onclick: function (e) { e.stopPropagation(); dlAct(vid); } });
          paintMark(mark, vid);
          dlMarks[vid.id] = { el: mark, video: vid };
        }
        var c = h('button.ep.f' + (future ? '.future' : ''), { onclick: function () { if (future) { CS.toast('للحين ما نزلت'); return; } streams(meta, vid); } }, [
          h('div.ep-thumb', null, h('span.ep-pic', null, vid.thumbnail ? h('img', { src: vid.thumbnail, loading: 'lazy', alt: '', onerror: function () { this.remove(); } }) : null)),
          h('div.ep-name', null, vid.title ? [h('span.ep-n', { text: String(vid.episode) }), h('span', { text: vid.title })] : 'الحلقة ' + vid.episode),
          /* the phone shows these in the row (a finger has no focus to bring them up by), and so does a list down the page */
          (window.CS_ANDROID || tall) && vid.released ? h('div.ep-date', { text: epDate(vid) }) : null,
          window.CS_ANDROID && vid.overview ? storyOf(vid.overview) : null,
          !window.CS_ANDROID && tall && vid.overview ? h('div.ep-story', null, h('span.ep-words', { text: vid.overview })) : null,
          watched.has(vid.id) ? h('div.ep-watched', { html: CS.icon('check') }) : null,
          rp && rp.videoId === vid.id && rp.duration ? h('div.progress', null, h('div', { style: { width: Math.round(rp.offset / rp.duration * 100) + '%' } })) : null,
          mark
        ]);
        c._onFocus = function () {
          epInfo.textContent = (vid.released ? epDate(vid) + ' — ' : '') + (vid.overview || '');
        };
        if (vid.id === focusVid) target = c;
        tr.appendChild(c);
      });
      if (target) { episodes._last = target; }
    }

    function sink() {
      var vt = el.querySelector('.vscroll > .vtrack');
      if (vt && !window.CS_ANDROID) el.classList.toggle('deep', (vt._sy || 0) < -200);
    }
    var scr = {
      name: 'detail', el: el, morph: !!opts.morph,
      /* down the page (the remote or the wheel) the picture sinks into the night, so the episodes are read on it and not on the picture */
      focusChanged: sink, slid: sink,
      destroy: function () { if (stopDl) stopDl(); },
      defaultFocus: function () { return actions.querySelector('.f'); },
      shown: function () {
        if (!meta) return;
        setBg(meta.background || wideImage(meta.id), true);
        /* coming back from the player: progress and watched marks changed */
        refreshProgress();
      }
    };
    function refreshProgress() {
      var cur = CS.nav.current();
      var keepIdx = cur && cur.classList.contains('ep') ? Array.prototype.indexOf.call(episodes.querySelectorAll('.ep'), cur) : -1;
      var it = CS.lib.get(meta.id);
      var p = meta.type === 'series' && it ? CS.lib.readWatched(it.state.watched, CS.lib.videoOrder(meta)) : Promise.resolve({ set: new Set() });
      /* the buttons are drawn again: the focus goes to the same place among them (the first when that one is gone) */
      var actIdx = cur && cur.parentNode === actions ? Array.prototype.indexOf.call(actions.children, cur) : -1;
      return p.then(function (r) {
        watched = r.set;
        var first = drawActions();
        if (meta.type === 'series') {
          drawEpisodes();
          if (keepIdx >= 0) { var eps = episodes.querySelectorAll('.ep'); if (eps[keepIdx]) CS.nav.focus(eps[keepIdx], 'instant'); }
        }
        var btn = actIdx >= 0 ? actions.children[actIdx] || first || actions.querySelector('.f') : null;
        if (btn && CS.nav.top() === scr) CS.nav.focus(btn, 'instant');
      });
    }
    CS.nav.push(scr);
    /* the account may hold a newer position for this title (watched on the phone): read it fresh */
    CS.lib.refreshItem(id).then(function (changed) { if (changed && meta && CS.nav.top() === scr) refreshProgress(); });

    CS.addons.meta(type, id).then(function (m) {
      if (!meta && CS.eyeLife && CS.eyeLife.title) CS.eyeLife.title(m);
      meta = m;
      drawInfo(m);
      findMakers(m);
      findRelated(m);
      var it = CS.lib.get(m.id);
      if (m.type === 'series' && m.videos.length) {
        var rp = CS.lib.resumePoint(m.id);
        var at = rp && epVideo(rp.videoId);
        season = at ? at.season : (m.videos.filter(function (x) { return x.season > 0; })[0] || m.videos[0]).season;
        /* an anime's season card (findbar.js asShows) opens on its season, and a show airing now on the season it airs in */
        if (!at && seed) {
          var now = Date.now(), aired = m.videos.filter(function (x) { return x.season > 0 && x.released && Date.parse(x.released) <= now; });
          if (seed.openSeason && m.videos.some(function (x) { return x.season === seed.openSeason; })) season = seed.openSeason;
          else if (seed.openSeason && seed.nextAir && aired.length) season = aired.sort(function (a, b) { return Date.parse(b.released) - Date.parse(a.released); })[0].season;
        }
        drawSeasons();
        var wp = it ? CS.lib.readWatched(it.state.watched, CS.lib.videoOrder(m)) : Promise.resolve({ set: new Set(), ok: true });
        wp.then(function (r) {
          watched = r.set;
          if (it && it.state.watched) CS.log('watched list read', m.id, r.set.size + ' watched', 'order matches: ' + r.ok);
          drawEpisodes(at ? at.id : null);
          var first = drawActions();
          if (first) CS.nav.focus(first, 'instant');
        });
      } else {
        seasonsBar.style.display = 'none';
        episodes.style.display = 'none';
        var first = drawActions();
        if (first) CS.nav.focus(first, 'instant');
      }
    }).catch(function (e) {
      info.innerHTML = '';
      actions.innerHTML = '';
      seasonsBar.style.display = 'none';
      episodes.style.display = 'none';
      if (seed && seed.name) info.appendChild(h('h1.detail-title', { text: seed.name }));
      actions.appendChild(CS.errorState({
        title: 'ما قدرنا نفتح صفحة العنوان',
        reason: 'ما ردّت إضافات حسابك بمعلومات هالعنوان. تأكد من الإنترنت وجرّب مرة ثانية.',
        retry: function () { CS.nav.pop(); detail(type, id, seed, opts); },
        back: function () { CS.nav.pop(); },
        details: 'meta ' + type + ' ' + id + '\n' + (e && e.message || e)
      }));
      CS.nav.refocus();
    });
  }

  /* =============== «أعمال الاستديو» و«أعمال الكاتب» =============== */
  /* what an anime's studio or writer made, the best known first, one card a show (findbar.js CS.anilist.worksOf). Each studio and writer
     is a word to choose, the studios first (a show two studios made has both, the earlier first), and the screen opens on the first of the kind
     pressed. The maker's column stands at the right, the works beside it; the phone has the name on top and no words of a title */
  var MAKER_WORDS = { studio: 'أعمال الاستديو', writer: 'أعمال الكاتب' };
  function makersScreen(makers, kind) {
    var list = makers.studios.map(function (x) { return { kind: 'studio', id: x.id, name: x.name }; })
      .concat(makers.writers.map(function (x) { return { kind: 'writer', id: x.id, name: x.name }; }));
    if (!list.length) return;
    var start = list.filter(function (x) { return x.kind === kind; })[0] || list[0];
    var el = section('home.br.studio' + (list.length > 1 ? '.many' : ''));
    var hero = h('div.hero', null, [h('div.hero-logo'), h('div.hero-line'), h('p.hero-desc')]);
    var track = h('div.vtrack');
    var showHero = browseHero(hero);
    var name = h('h1.studio-name', { dir: 'auto' }), kicker = h('p.studio-kicker');
    /* a column that stays: whose works these are, the others of the show, and at its foot the words of the title chosen. The posters go by beside it */
    var others = h('div.studio-makers');
    el.appendChild(h('div.studio-head', null, [name, kicker, others]));
    el.appendChild(hero);
    var box = h('div.rows.vscroll', { 'data-anchor': '60' }, track);
    el.appendChild(box);
    addBack(el);
    var screen = {
      name: 'studio', el: el,
      focusChanged: function (c) {
        if (!c.classList.contains('card')) { offPosters(el, track, c); return; }
        showHero(c);
        followDepth(el, c);
        el.classList.remove('deep'); /* the words have their own place here: nothing gives way */
      },
      defaultFocus: function () { return el.querySelector('.chip.on') || el.querySelector('.genre-grid .card.f'); }
    };
    followWheel(screen, function () { return track.querySelector('.genre-grid'); });
    CS.nav.push(screen);
    setBg(BG_DEFAULT, true);
    var chips = [];
    if (list.length > 1) {
      chips = list.map(function (s) {
        var b = h('button.chip.f' + (s === start ? '.on' : ''), { onclick: function () { pick(s, b); } },
          [h('span.chip-name', { dir: 'auto', text: s.name }), h('span.chip-kind', { text: s.kind === 'writer' ? 'الكاتب' : 'الاستديو' })]);
        b._maker = s;
        return b;
      });
      chips.forEach(function (b) { others.appendChild(b); });
    }
    var asked = 0;
    function pick(s, chip) {
      chips.forEach(function (x) { x.classList.toggle('on', x === chip); });
      name.textContent = s.name;
      kicker.textContent = MAKER_WORDS[s.kind];
      Array.prototype.slice.call(track.querySelectorAll('.genre-grid')).forEach(function (g) { g.remove(); });
      trackToTop(track, box);
      draw(s, chip);
    }
    function firstPoster() {
      var f = track.querySelector('.genre-grid .card.f');
      if (f && f._meta && !screen.heroSet) { screen.heroSet = true; showHero(f); }
      if (CS.nav.top() !== screen) return;
      var cur = CS.nav.current();
      /* as «يعرض الآن»: on the chip when there are several, so they are seen; down goes to the posters */
      if (!cur || !cur.isConnected || !el.contains(cur)) {
        var to = el.querySelector('.chip.on') || f;
        if (to) CS.nav.focus(to, 'instant');
      } else CS.nav.refocus();
    }
    function draw(s, chip) {
      var mine = ++asked, more = CS.anilist.worksOf(s.kind, s.id);
      screen.heroSet = false;
      var grid = h('div.grid.genre-grid', null, CS.skel.cards(15));
      track.appendChild(grid);
      var fillUp = function () { if (grid.isConnected && grid._more && grid._metas.length < 30) grid._more(); };
      more().then(function (metas) {
        if (mine !== asked || !grid.isConnected) return;
        grid.innerHTML = '';
        if (!metas.length) {
          sayInstead(hero, grid, CS.emptyState({ icon: 'search', title: s.kind === 'writer' ? 'ما لقينا أعمال ثانية لهالكاتب' : 'ما لقينا أعمال لهالاستديو', text: 'جرّب بعدين.' }));
          return;
        }
        grid._metas = metas.slice();
        grid._make = function (m) { return card(m); };
        drawRange(grid, 0, Math.min(metas.length, 42));
        gridWindow(grid, 0, true);
        grid._more = CS.pager(more, metas, metas.length, function (fresh) {
          Array.prototype.push.apply(grid._metas, fresh);
          gridWindow(grid, Math.max(0, grid._line || 0) * (grid._perLine || 1), true);
          fillUp();
        });
        followGrid(grid, box);
        firstPoster();
        fillUp();
      }, function () {
        if (mine !== asked || !grid.isConnected) return;
        grid.innerHTML = '';
        sayInstead(hero, grid, CS.errorState({ title: 'ما قدرنا نجيب ' + MAKER_WORDS[s.kind], reason: 'تأكد من الإنترنت وجرّب مرة ثانية.', retry: function () { pick(s, chip); } }));
      });
    }
    pick(start, chips.filter(function (b) { return b._maker === start; })[0] || null);
  }

  /* =============== sources =============== */
  function streams(meta, video, opts) {
    opts = opts || {};
    /* a match: its channels are listed to choose from (the commentary's language, the channel), none plays by itself */
    var live = CS.addons.isLive(meta.type);
    /* already on the phone: it plays from there. (Choosing a source for a download, or after the file failed, the list opens as usual) */
    var kept = CS.downloads && !opts.download && !opts.failed && !opts.current ? CS.downloads.ready(video.id) : null;
    if (kept) { CS.player.play(meta, video, CS.downloads.stream(kept), { resume: opts.resume }); return; }
    var el = section('streams');
    var subLine = meta.type === 'series' ? CS.epLabel(video.season, video.episode) + (video.title ? ' · ' + video.title : '') : CS.addons.isLive(meta.type) ? CS.matchWhen(meta.releaseInfo) : (meta.releaseInfo || '');
    var head = h('div.streams-head', null, [
      h('h1', { text: meta.name }),
      h('div.streams-sub', { text: opts.download ? 'اختر مصدر التحميل' + (subLine ? ' · ' + subLine : '') : subLine })
    ]);
    var status = h('div.streams-status');
    /* the filter row on top, then the sources (redrawn on their own, so the row keeps its focus) */
    var filterBar = h('div.row.group.source-filters');
    var rowsBox = h('div.source-rows');
    var track = h('div.vtrack', null, [filterBar, rowsBox]);
    var listBox = h('div.streams-list.vscroll', { 'data-pad': '120' }, track);
    el.appendChild(head);
    el.appendChild(status);
    el.appendChild(listBox);
    addBack(el);

    var raw = [], answered = {}, touched = false, shownKeys = {};
    /* the audio languages wanted for this title (session.js: its original, or the viewer's own choice), once known: a copy with
       none of them goes after the others and is said to be dubbed only; the automatic choice waits a moment for the answer */
    var wanted = [], langKnown = false;
    var memo = opts.current ? CS.streams.memo(opts.current) : CS.settings.lastPick[meta.id];
    var adds = CS.addons.all().filter(function (a) { return CS.addons.supports(a, 'stream', meta.type, video.id); });

    function keyOf(o) { return o.addonId + '|' + (o.url || o.infoHash) + '|' + o.fileIdx; }
    function isArabic(o) { return CS.streams.channel(o).arabic; }
    function arabicFirst(list) { return list.filter(isArabic).concat(list.filter(function (o) { return !isArabic(o); })); }
    /* a source's name in words: the one through the PC says what it is */
    function addonLabel(id, name) { return id === CS.config.speederId ? 'سريع عبر كمبيوترك' : name; }
    var task = CS.progressBox();
    var taskDetail = h('div.task-detail');
    status.appendChild(task.el);
    status.appendChild(taskDetail);
    function drawStatus() {
      var parts = adds.map(function (a) {
        var n = answered[a.manifest.id];
        return addonLabel(a.manifest.id, a.manifest.name) + (n === undefined ? ' …' : n === null ? ' ✕' : ' ' + n);
      });
      var done = Object.keys(answered).length, total = adds.length;
      var waiting = adds.filter(function (a) { return answered[a.manifest.id] === undefined; }).map(function (a) { return a.manifest.name; });
      task.set(total ? done / total : 1, done >= total
        ? 'انتهى البحث — ' + raw.length + ' مصدر'
        : 'نسأل إضافاتك عن المصادر: ' + done + ' من ' + total + (waiting.length ? ' — ننتظر ' + waiting[0] : ''));
      taskDetail.textContent = parts.join('   ·   ');
      /* it stays when something is wrong: no source at all, and the reason is in its words */
      if (done >= total && raw.length) setTimeout(function () { if (el.isConnected) el.classList.add('searched'); }, 900);
    }
    function rowFor(o, isMemo) {
      var failed = opts.failed && keyOf(opts.failed) === keyOf(o);
      var isBest = o === bestNow;
      /* a match's source is a channel: its name leads, with its country, and Arabic commentary said on it */
      var ch = live ? CS.streams.channel(o) : null;
      /* a source the service has not fetched yet would send its "please wait" clip instead of the video */
      var notReady = opts.download && o.cached === false;
      var b = h('button.source.f' + (failed || notReady ? '.dim' : '') + (o.speeder ? '.fast' : '') + (isBest ? '.best' : ''), {
        onclick: function () {
          if (!opts.download) { CS.player.play(meta, video, o, { resume: opts.resume }); return; }
          if (notReady) { CS.toast('هالمصدر مو جاهز للتحميل — اختر مصدر عليه «جاهز»', 5000, 'warn'); return; }
          if (!CS.downloads.start(meta, video, o)) return;
          CS.nav.pop();
          CS.toast('بدأ التحميل — تابعه في «التحميلات»', 4000, 'ok');
        }
      }, [
        h('div.source-addon', null, [h('span.source-name', null, o.speeder ? CS.iconKids('bolt', addonLabel(o.addonId, o.addonName)) : o.addonName), isBest ? h('span.best-tag', { text: 'الأفضل لك' }) : o.cached === true ? h('span.cached', { text: 'جاهز' }) : o.cached === false ? h('span.uncached', { text: 'يحتاج تحميل' }) : null,
          o.dubOnly ? h('span.uncached', { text: 'دبلجة فقط' }) : null, ch && ch.arabic ? h('span.voice-tag', { text: 'تعليق عربي' }) : null, ch ? speedTag(o) : null]),
        h('div.source-badges', null, CS.streams.badges(o).map(function (t) { return h('span.badge' + (t === 'Dolby Vision' ? '.dv' : /[\u0600-\u06ff]/.test(t) ? '.ar' : ''), { text: t }); })),
        /* the best one is told by what it offers; a file's name is for telling the others apart */
        ch ? h('div.source-file.source-channel', { text: ch.name || o.lines[0] || o.name }) :
          isBest && CS.streams.badges(o).length ? null : h('div.source-file', { text: o.file || o.lines[0] || o.name }),
        langLine(o),
        h('div.source-note', { text: ch && !failed ? channelNote(ch, isMemo) : notReady ? 'مو جاهز للتحميل' : opts.download && o.speeder ? 'يمر عبر كمبيوترك: يلزم يبقى شغّال وأنت في البيت' : failed ? 'ما اشتغل قبل شوي' : isMemo ? 'مثل اختيارك السابق' : o.needsServer ? 'يحتاج Stremio في كمبيوترك' :
          /* the mark after the site's Latin name keeps the count beside its own word (right to left) */
          [o.site ? 'من ' + o.site + '‏' : '', o.seeds ? o.seeds + ' مشارك' : ''].filter(Boolean).join(' · ') })
      ]);
      b._stream = o;
      b._onFocus = function () { probeSoon(o, b); };
      return b;
    }
    /* a match's channels: how quick each is now (CS.streams.liveSpeed: its list and a quarter MB of a segment), measured three at a
       time once the list is drawn, so the quickest can be chosen (the owner, 2026-11-22). Nothing moves: each row gets its word */
    var speedOf = {}, speedAsked = {};
    function speedTag(o) {
      var s = speedOf[keyOf(o)];
      if (s === undefined) return null;
      var slow = s === null || s.ms >= 2000;
      return h('span.speed-tag' + (s && s.fastest ? '.fastest' : slow ? '.slow' : ''), { text: s === null ? 'ما رد' : s.fastest ? 'الأسرع' : s.ms < 700 ? 'سريع' : slow ? 'بطيء' : 'متوسط' });
    }
    function paintSpeeds() {
      var best = null, n = 0;
      Object.keys(speedOf).forEach(function (k) { var s = speedOf[k]; if (!s) return; n++; s.fastest = false; if (!best || s.ms < best.ms) best = s; });
      if (best && n > 1) best.fastest = true;
      Array.prototype.forEach.call(rowsBox.querySelectorAll('.source'), function (b) {
        if (!b._stream) return;
        var old = b.querySelector('.speed-tag'), now = speedTag(b._stream), at = b.querySelector('.source-addon');
        if (old) old.remove();
        if (now && at) at.appendChild(now);
      });
    }
    /* a match's clearest channel: the most Mbps its add-on gives (the same 1080p looks cleaner with more), once the channels differ
       in it. Painted again as late answers come in, like the speeds; it stands before the speed tag (the owner, 2026-11-25) */
    function paintClear() {
      var rows = Array.prototype.filter.call(rowsBox.querySelectorAll('.source'), function (b) { return b._stream; });
      var rates = rows.map(function (b) { return b._stream.mbps || 0; }).filter(Boolean);
      var top = rates.length ? Math.max.apply(null, rates) : 0, low = rates.length ? Math.min.apply(null, rates) : 0;
      rows.forEach(function (b) {
        var old = b.querySelector('.clear-tag'), at = b.querySelector('.source-addon');
        var want = top > low && b._stream.mbps === top;
        if (old && !want) old.remove();
        if (want && !old && at) at.insertBefore(h('span.clear-tag', { text: 'الأوضح' }), at.querySelector('.speed-tag'));
      });
    }
    function measureLive(list) {
      var todo = list.filter(function (o) { return !speedAsked[keyOf(o)] && /\.m3u8/i.test(CS.streams.playUrl(o) || ''); });
      todo.forEach(function (o) { speedAsked[keyOf(o)] = 1; });
      if (todo.length) CS.pool(todo, 3, function (o) {
        return CS.streams.liveSpeed(o).then(function (r) { if (!alive) return; speedOf[keyOf(o)] = r; paintSpeeds(); });
      });
    }
    /* under a channel: the one chosen before, its country, how far behind the match it runs, and the add-on's server */
    function channelNote(ch, isMemo) { return [isMemo ? 'مثل اختيارك السابق' : '', ch.placeName, ch.delay, ch.server].filter(Boolean).join(' · '); }
    /* the languages a source has: its audio, and the subtitles inside the file (a guess from its name, unless the file
       was opened before and its own track list read). A long list shows its first few */
    var LANGS_SHOWN = 6;
    function langLine(o) {
      var L = o.langs || {};
      var names = function (list, more) {
        var shown = list.slice(0, LANGS_SHOWN).map(CS.streams.langName).join('، ');
        var rest = list.length - LANGS_SHOWN;
        return shown + (rest > 0 ? ' و' + rest + ' غيرها' : more ? ' وغيرها' : '');
      };
      var asking = o._probing;
      var unknown = o.speeder && !L.sure ? 'عدة لغات، وقف عليه ونقرا لغاته' : 'عدة لغات، ما ذكروا أي لغات';
      var audio = L.audio && L.audio.length ? names(L.audio, L.multiAudio) : L.multiAudio ? unknown : '';
      var subs = L.subs && L.subs.length ? names(L.subs, L.multiSubs) : L.multiSubs ? unknown : L.anySubs ? 'فيه، ولغتها مو مذكورة' : '';
      if (!audio && !subs && !asking) return null;
      return h('div.source-langs', null, [
        audio ? h('span.lang-part', null, [h('span.lang-k', { text: 'الصوت' }), h('span', { text: audio })]) : null,
        subs ? h('span.lang-part', null, [h('span.lang-k', { text: 'ترجمة مدمجة' }), h('span', { text: subs })]) : null,
        L.sure ? h('span.lang-sure', { text: 'من الملف نفسه' }) : asking ? h('span.lang-sure', { text: 'نقرا لغات الملف…' }) : null
      ]);
    }
    function redrawLangs(o, row) {
      var old = row.querySelector('.source-langs'), now = langLine(o);
      if (old && now) row.replaceChild(now, old);
      else if (old) row.removeChild(old);
      else if (now) row.insertBefore(now, row.querySelector('.source-note'));
    }
    /* a source through the PC whose name does not say its languages: the PC reads them from the file's start, for the one
       the viewer stops on, one at a time (a burst of reads gets the home shut out by the file server) */
    var probeTimer = 0, probing = false;
    function needsProbe(o) {
      var L = o.langs || {};
      if (L.sure || o._probed || !o.speeder || !/\/play\/[A-Za-z0-9_-]+/.test(o.url || '')) return false;
      return L.multiAudio || L.multiSubs || (L.anySubs && !L.subs.length) || (!L.audio.length && !L.subs.length);
    }
    function probeSoon(o, row) {
      clearTimeout(probeTimer);
      if (!needsProbe(o)) return;
      probeTimer = setTimeout(function () {
        if (probing || !alive || !row.isConnected) return;
        probing = true; o._probed = true; o._probing = true;
        redrawLangs(o, row);
        var u = o.url.replace(/\/play\/([A-Za-z0-9_-]+).*$/, '/tracks/$1.json');
        CS.fetchJson(u, { timeout: 70000, cache: 'no-store' }).then(function (r) {
          CS.streams.remember(o, (r && r.tracks) || []);
        }, function (e) { CS.log('file languages not read', e.message || e.name); }).then(function () {
          probing = false; o._probing = false;
          if (alive && row.isConnected) redrawLangs(o, row);
          /* the filter's choices count what is known now (not while one of its buttons is in use) */
          if (alive && lastAll && !filterBar.contains(CS.nav.current())) drawBar(lastAll);
          /* still on a row that needs it: that one next */
          var c = CS.nav.current();
          if (alive && c && c._stream && c !== row) probeSoon(c._stream, c);
        });
      }, 700);
    }

    /* ---------- the filter: one audio language, one language of the subtitles inside the file, one quality, and where
       the source comes from: the site it was found on (Nyaa, The Pirate Bay…) and the team that put it out (Erai-raws…).
       A button for each opens its choices. The languages and quality are kept for next time; the site and team for this
       title only (its next episodes), since another title may have nothing from them ---------- */
    var fromKept = (CS.settings.sourceFrom || {})[meta.id] || {}, placeNames = {};
    function keyName(s) { return (s || '').toLowerCase(); }
    /* the kind of copy, by its name (the owner, 2026-11-28: «فلتر الجودة وش بلو ري ريمكس و WEB-DL»): a WEBRip before a WEB-DL («web-rip» holds
       «web»), a camera copy said by its own words only («ts» is also a file's ending) */
    var COPY = { remux: 'Remux', bluray: 'BluRay', webdl: 'WEB-DL', webrip: 'WEBRip', hdtv: 'HDTV', dvd: 'DVD', cam: 'تصوير سينما' };
    var COPY_RANK = ['remux', 'bluray', 'webdl', 'webrip', 'hdtv', 'dvd', 'cam'];
    function copyKind(o) {
      if (o._copy != null) return o._copy;
      var t = ((o.file || '') + ' ' + (o.name || '') + ' ' + (o.lines || []).join(' ')).toLowerCase();
      o._copy = /remux\b/.test(t) ? 'remux' : /blu-?ray|\bbd-?rip\b|\bbrrip\b|\bbdmv\b/.test(t) ? 'bluray' : /web-?rip/.test(t) ? 'webrip'
        : /web-?dl|\bweb\b/.test(t) ? 'webdl' : /\bhdtv|\bpdtv\b/.test(t) ? 'hdtv' : /\bdvd(-?rip|r|5|9)?\b/.test(t) ? 'dvd'
        : /\b(cam|hdcam|camrip|hdts|telesync|telecine|screener)\b/.test(t) ? 'cam' : '';
      return o._copy;
    }
    var filt = (function () {
      var f = CS.settings.sourceFilter || {};
      var one = function (x) { return Array.isArray(x) && x.length ? [x[0]] : []; };
      var from = function (n) { if (!n) return []; placeNames[keyName(n)] = n; return [keyName(n)]; };
      return { audio: one(f.audio), subs: one(f.subs), res: one(f.res), kind: one(f.kind), site: from(fromKept.site), team: from(fromKept.team) };
    })();
    function filtered() { return filt.audio.length + filt.subs.length + filt.res.length + filt.kind.length + filt.site.length + filt.team.length > 0; }
    /* but: one kind left out, to count its choices among what the other kinds let through (Erai-raws picked: the sites
       counted are the ones it is on) */
    function passesBut(o, but) {
      var L = o.langs || {}, any = function (want, have) { return !want.length || want.some(function (c) { return (have || []).indexOf(c) >= 0; }); };
      return (but === 'audio' || any(filt.audio, L.audio)) && (but === 'subs' || any(filt.subs, L.subs)) &&
        (but === 'res' || !filt.res.length || filt.res.indexOf(o.res) >= 0) && (but === 'kind' || !filt.kind.length || filt.kind[0] === copyKind(o)) &&
        (but === 'site' || !filt.site.length || filt.site[0] === keyName(o.site)) && (but === 'team' || !filt.team.length || filt.team[0] === keyName(o.team));
    }
    /* the settings' «المصادر» on «تنخفي»: a source one of them says otherwise about is out of the list, until the chip shows them
       (prefsAll). Never a match's channels */
    var prefsAll = false;
    function prefsHide() { return CS.streams.strictPrefs() && !prefsAll && !live; }
    function passes(o) { return passesBut(o, '') && (!prefsHide() || CS.streams.fitsPrefs(o)); }
    function saveFilter() {
      CS.settings.sourceFilter = { audio: filt.audio, subs: filt.subs, res: filt.res, kind: filt.kind };
      var all = CS.settings.sourceFrom || {};
      var mine = { site: filt.site.length ? placeNames[filt.site[0]] || filt.site[0] : '', team: filt.team.length ? placeNames[filt.team[0]] || filt.team[0] : '', t: Date.now() };
      delete all[meta.id];
      if (mine.site || mine.team) all[meta.id] = mine;
      Object.keys(all).sort(function (a, b) { return (all[b].t || 0) - (all[a].t || 0); }).slice(40).forEach(function (id) { delete all[id]; });
      CS.settings.sourceFrom = all;
      CS.saveSettings();
    }
    function setFilter(kind, v) {
      filt[kind] = v == null ? [] : [v];
      saveFilter();
      draw(kind);
    }
    function clearFilter() {
      filt = { audio: [], subs: [], res: [], kind: [], site: [], team: [] };
      saveFilter();
      draw('clear');
    }
    var placeLabel = function (v) { return placeNames[v] || v; };
    var KINDS = [
      { key: 'audio', title: 'الصوت', label: function (c) { return CS.streams.langName(c); } },
      { key: 'subs', title: 'الترجمة المدمجة', label: function (c) { return CS.streams.langName(c); } },
      { key: 'res', title: 'الجودة', label: function (r) { return r === 2160 ? '4K' : r + 'p'; } },
      { key: 'kind', title: 'النسخة', label: function (k) { return COPY[k] || k; } },
      { key: 'site', title: 'الموقع', label: placeLabel },
      { key: 'team', title: 'الفريق', label: placeLabel }
    ];
    var counts = null, lastAll = null;
    /* the choices of one kind, in a small list: "all", then what the sources found have */
    function pickFilter(k, total) {
      var c = counts[k.key], cur = filt[k.key][0];
      var vals = Object.keys(c).map(function (v) { return k.key === 'res' ? +v : v; })
        .sort(function (a, b) { return k.key === 'res' ? b - a : k.key === 'kind' ? COPY_RANK.indexOf(a) - COPY_RANK.indexOf(b) : (c[b] - c[a]); });
      var rows = [{ v: null, label: 'الكل', note: total + ' مصدر' }].concat(vals.map(function (v) { return { v: v, label: k.label(v), note: c[v] + ' مصدر' }; }));
      var track = h('div.vtrack');
      var list = h('div.filter-list.vscroll', { 'data-pad': '20' }, track);
      rows.forEach(function (r) {
        var on = r.v === (cur == null ? null : cur);
        var b = h('button.panel-row.f' + (on ? '.on' : ''), { onclick: function () { CS.nav.pop(); setFilter(k.key, r.v); } }, [
          h('span.panel-main', null, on ? CS.iconKids('check', r.label) : r.label), h('span.panel-note', { text: r.note })
        ]);
        b._on = on;
        track.appendChild(b);
      });
      list.style.maxHeight = '560px';
      var box = h('div.confirm-box.filter-box', null, [h('p', { text: k.title }), list]);
      var modal = h('section.screen.confirm', null, box);
      CS.nav.push({ name: 'filter-pick', modal: true, el: modal, defaultFocus: function () {
        return Array.prototype.filter.call(track.children, function (x) { return x._on; })[0] || track.firstChild;
      } });
    }
    /* a button for each kind the sources differ in, saying what is picked */
    function drawBar(all) {
      lastAll = all;
      counts = { audio: {}, subs: {}, res: {}, kind: {}, site: {}, team: {} };
      var totals = {};
      /* each kind's choices counted among the sources the other kinds let through */
      KINDS.forEach(function (k) {
        var c = counts[k.key], add = function (v) { c[v] = (c[v] || 0) + 1; };
        var some = all.filter(function (o) { return passesBut(o, k.key); });
        totals[k.key] = some.length;
        some.forEach(function (o) {
          var L = o.langs || {};
          if (k.key === 'audio') (L.audio || []).forEach(function (x) { if (x !== 'orig') add(x); });
          else if (k.key === 'subs') (L.subs || []).forEach(add);
          else if (k.key === 'res') { if (o.res) add(o.res); }
          else if (k.key === 'kind') { if (copyKind(o)) add(copyKind(o)); }
          else if (o[k.key]) {
            /* a site or team written in two ways (BiA, bia) is one */
            var key = keyName(o[k.key]);
            if (!placeNames[key]) placeNames[key] = o[k.key];
            add(key);
          }
        });
      });
      var kids = [];
      KINDS.forEach(function (k) {
        var c = counts[k.key];
        filt[k.key].forEach(function (v) { if (!c[v]) c[v] = 0; }); /* what is picked stays, so it can be let go */
        var keys = Object.keys(c), n = keys.length;
        /* one quality for all, or every source from one site or one team: nothing to choose between */
        if (!n || ((k.key === 'res' || k.key === 'kind') && n < 2 && !filt[k.key].length)) return;
        if ((k.key === 'site' || k.key === 'team') && n === 1 && c[keys[0]] >= totals[k.key] && !filt[k.key].length) return;
        var cur = filt[k.key][0];
        var b = h('button.chip.f.filter-btn' + (cur != null ? '.on' : ''), { onclick: function () { pickFilter(k, totals[k.key]); } }, [
          h('span.filter-k', { text: k.title + ':' }), h('span', { text: cur != null ? k.label(cur) : 'الكل' }), h('span.ico-wrap', { html: CS.icon('chevron') })
        ]);
        b._fkey = k.key;
        kids.push(b);
      });
      if (filtered()) { var x = h('button.chip.f.filter-clear', { onclick: clearFilter }, 'امسح الفلتر'); x._fkey = 'clear'; kids.push(x); }
      /* «تنخفي»: how many the preferences hid, and the way to see them (or hide them again) */
      if (CS.streams.strictPrefs() && !live) {
        var hidden = all.filter(function (o) { return passesBut(o, '') && !CS.streams.fitsPrefs(o); }).length;
        if (hidden || prefsAll) {
          var px = h('button.chip.f.filter-clear' + (prefsAll ? '' : '.on'), { onclick: function () { prefsAll = !prefsAll; draw('prefs'); } },
            prefsAll ? 'اخفِ اللي ما يطابق تفضيلاتك' : 'مخفي ' + hidden + ' حسب تفضيلاتك — اعرضها');
          px._fkey = 'prefs';
          kids.push(px);
        }
      }
      filterBar.innerHTML = '';
      if (!kids.length) { filterBar.style.display = 'none'; return; }
      filterBar.style.display = '';
      filterBar.appendChild(h('div.filter-btns', null, kids));
      filterBar._last = filterBar.querySelector('.chip');
    }

    /* the one to take without thinking: for a download, a direct and ready one; after a failure, none is promised */
    var bestNow = null;
    function bestOf(list, pick) {
      if (opts.failed) return null;
      if (!opts.download) return pick;
      var fit = list.filter(function (o) { return !o.speeder && o.cached !== false; });
      return CS.streams.pickLike(fit, memo) || list.filter(function (o) { return o.cached !== false; })[0] || null;
    }
    /* chip: the filter chip just pressed (its key): everything is drawn again and the focus stays on it */
    /* «شغّل أفضل مصدر تلقائيًا»: the best of the list by quality plays by itself once the add-ons have answered (or after 6 s),
       unless a key was pressed meanwhile (then the list stays, to choose from). Not for a download, after a failure, or when the
       list was opened from the player to change the source */
    var autoOn = (CS.settings.autoBest || opts.auto) && !live && !opts.download && !opts.failed && !opts.current && !opts.choose, autoDone = false, autoStart = Date.now();
    /* meanwhile a waiting screen instead of the list; back or an arrow shows the list, to choose from */
    var waitBox = null;
    if (autoOn) {
      waitBox = h('div.auto-wait', null, [h('div.eye-spin', { html: CS.eyeSvg({ lid: false, spin: true }) }), h('div.auto-wait-title', { text: 'نجهّز أفضل مصدر…' }),
        h('div.auto-wait-sub', { text: 'أعلى جودة جاهزة، وأدق ترجمة بعدها. اضغط «رجوع» إذا تبي تختار بنفسك' })]);
      el.classList.add('auto-on');
      el.appendChild(waitBox);
    }
    function showList(why) {
      if (!waitBox) return;
      el.removeChild(waitBox);
      waitBox = null;
      el.classList.remove('auto-on');
      touched = true;
      if (why) CS.toast(why, 5000);
      CS.nav.refocus();
    }
    /* only an add-on's messages came in place of sources (streams.js NOTICE): what they mean, for the viewer */
    function noticeSaid() {
      var N = CS.streams.NOTICE, got = raw.map(CS.streams.parse);
      var relink = got.filter(function (o) { return o.why === N.relink; })[0];
      if (relink) return { title: 'إضافة «' + relink.addonName + '» تبي رابط جديد', text: 'رابطها في حسابك قديم: افتح صفحة إعداداتها وخذ رابط جديد، وركّبه في Stremio بدال القديم.' };
      if (got.some(function (o) { return o.why === N.none; })) return { title: 'ما فيه بث للحين', text: 'الإضافة ما حطّت رابط بث لهذا للحين. تحطه عادةً قرب بداية المباراة، فارجع له وقتها.' };
      return null;
    }
    function maybeAuto(final) {
      if (!autoOn || autoDone || touched || !alive) return;
      var everyone = Object.keys(answered).length >= adds.length;
      if (!everyone && !final && Date.now() - autoStart < 6000) return;
      if (!langKnown && !final) return; /* the title's own language is still being asked (a moment, once per title) */
      var best = bestNow && bestNow.cached !== false && CS.streams.playUrl(bestNow) ? bestNow : null;
      if (!best) {
        var said = !list0().length && noticeSaid();
        if (final || everyone) showList(said ? said.title : 'ما لقينا مصدر جاهز للتشغيل الحين، اختر بنفسك');
        return;
      }
      autoDone = true;
      /* The best and up to four others of its very class (the same picture, sound and language; only the size differs) are asked
         at once for two bytes, and the first to answer plays. With none equal to it, the best and the next three in the list are
         asked: the best plays if it answers, else the first after it that did. Behind the one playing wait the others that
         answered, then the next in the list, so a failure goes on to the next without the list. None answering: the best plays */
      var playable = list0().filter(function (o) { return o.cached !== false && CS.streams.playUrl(o) && !o.needsServer; });
      if (playable.indexOf(best) < 0) playable.unshift(best);
      /* a dubbed-only copy (the title's own language not in it) is neither tried nor waited behind, while any other can play */
      var own = playable.filter(function (o) { return !o.dubOnly; });
      if (own.length) { playable = own; if (best.dubOnly) best = own[0]; }
      var peers = CS.streams.peers(playable, 5);
      if (peers.indexOf(best) < 0) peers = [best].concat(peers).slice(0, 5);
      var race = peers.length >= 2, asked = race ? peers : playable.slice(0, 4);
      var state = asked.map(function () { return 0; }); /* 0 waiting, 1 answered, -1 no answer */
      var answeredAt = asked.map(function () { return 0; }), firstAt = 0, graceTimer = null;
      /* Among copies of one class, one a subtitle can be fitted to comes first (the owner, 2026-12-02: The Office S02E07 played the
         fastest copy, a RARBG one with no subtitle inside, and its subtitle could not be fitted nor its match shown). Known from a
         play before (streams.js fitKnown); else, on the TV, read from its index now beside the two-byte ask: a few small reads, the
         very ones the player makes after it starts, kept for it. A name saying subtitles is the last hint. A copy that answered is
         taken at once when none could beat it, else after GRACE from the first answer, the best of those that answered */
      var GRACE = 2500, FI = CS.fileIndex, chosen = null;
      var fits = asked.map(function (o) { return o.fits != null ? o.fits : null; }), looking = asked.map(function () { return false; });
      var rank = function (i) { return fits[i] === 1 ? 0 : fits[i] === 0 ? 3 : asked[i].langs && asked[i].langs.anySubs ? 1 : 2; };
      var tries = [], decided = false;
      var go = function (first, why) {
        if (decided || !alive) return;
        decided = true;
        chosen = first;
        clearTimeout(graceTimer);
        tries.forEach(function (x) { x.abort(); });
        var none = why === 'none answered';
        var rest = asked.filter(function (o, i) { return o !== first && (none || state[i] === 1); })
          .concat(playable.filter(function (o) { return asked.indexOf(o) < 0; })).slice(0, 6);
        CS.log('auto source', why, (first.file || first.name).slice(0, 70), CS.streams.badges(first).join(' '), rest.length + ' behind');
        CS.toast('نشغّل أفضل مصدر: ' + CS.streams.badges(first).join(' · '), 4000);
        CS.player.play(meta, video, first, { resume: opts.resume, alternates: rest });
      };
      var settle = function () {
        if (decided) return;
        var i;
        if (race) {
          var got = [];
          for (i = 0; i < asked.length; i++) if (state[i] === 1) got.push(i);
          if (got.length) {
            got.sort(function (x, y) { return rank(x) - rank(y) || answeredAt[x] - answeredAt[y]; });
            var top = got[0], r0 = rank(top);
            /* one not settled could still beat it: it may still answer, or its index may still show a subtitle inside */
            var better = asked.some(function (o, j) { return j !== top && state[j] !== -1 && (state[j] === 0 || looking[j]) && (looking[j] ? 0 : rank(j)) < r0; });
            if (r0 === 0 || !better || Date.now() - firstAt >= GRACE) {
              go(asked[top], (r0 === 0 ? 'fastest with a subtitle inside, of ' : 'fastest of ') + asked.length);
              return;
            }
            if (!graceTimer) graceTimer = setTimeout(settle, GRACE - (Date.now() - firstAt) + 20);
            return;
          }
        }
        else {
          for (i = 0; i < asked.length; i++) {
            if (state[i] === 0) return; /* one higher in the list may still answer */
            if (state[i] === 1) { go(asked[i], i ? 'the best did not answer, number ' + (i + 1) + ' did' : 'the best answers'); return; }
          }
        }
        if (state.indexOf(0) < 0) go(best, 'none answered');
      };
      if (asked.length < 2) { go(best, 'alone'); return; }
      if (waitBox) waitBox.querySelector('.auto-wait-title').textContent = race ? 'نجرّب أفضل ' + asked.length + ' مصادر، وأسرعها يشتغل…' : 'نتأكد إن أفضل مصدر يشتغل…';
      tries = asked.map(function (o) { return CS.streams.probe(o, 12000); });
      /* the TV reads straight from the links; a PC or phone reads only the file it plays, through its app */
      if (race && FI && FI.pickTrack && CS.isTV && !CS.desktop && !window.CS_ANDROID) asked.forEach(function (o, i) {
        if (fits[i] != null) return;
        looking[i] = true;
        FI.readIndex(FI.linkReader(CS.streams.playUrl(o)), function () { return alive && (!decided || chosen === o); }).then(function (index) {
          looking[i] = false;
          if (index) {
            var ok = !!FI.pickTrack(index.subs || []);
            o._index = index;
            fits[i] = ok ? 1 : 0;
            CS.streams.fitKnown(o, ok);
            CS.log('auto source: copy', i + 1, ok ? 'has a subtitle inside' : 'has no subtitle inside', index.requests + ' reads');
          }
          settle();
        }, function (e) { looking[i] = false; CS.log('auto source: copy', i + 1, 'index not read', e && (e.message || e.name)); settle(); });
      });
      tries.forEach(function (t, i) {
        t.then(function (ms) {
          state[i] = 1;
          answeredAt[i] = Date.now();
          if (!firstAt) firstAt = answeredAt[i];
          CS.log('auto source: answered', i + 1, 'of', asked.length, ms + 'ms');
          settle();
        }, function (e) {
          state[i] = -1;
          CS.log('auto source: no answer', i + 1, e && e.message);
          settle();
        });
      });
    }
    /* the whole list as it stands, ordered and filtered (maybeAuto) */
    function list0() { return (opts.download ? CS.streams.forDownload(raw, wanted) : CS.streams.order(raw, false, wanted)).filter(passes); }
    if (autoOn) setTimeout(function () { maybeAuto(true); }, 6100);
    function draw(chip) {
      var all = opts.download ? CS.streams.forDownload(raw, wanted) : CS.streams.order(raw, !!(opts.failed && opts.failed.speeder), wanted);
      if (live) all = arabicFirst(all);
      var list = all.filter(passes);
      /* in the automatic mode the best by quality, not the kind chosen last time */
      var pick = autoOn ? list.filter(function (o) { return o.cached !== false && CS.streams.playUrl(o); })[0] || list[0] || null : CS.streams.pickLike(list, memo);
      var inBar = filterBar.contains(CS.nav.current());
      if (chip || !touched || !inBar) drawBar(all);
      if (!touched || chip) {
        bestNow = live ? null : bestOf(list, pick); /* a match keeps its channels in their order; the last choice is only focused */
        if (bestNow) {
          pick = bestNow;
          list = [bestNow].concat(list.filter(function (o) { return o !== bestNow; }));
        }
        rowsBox.innerHTML = '';
        shownKeys = {};
        if (!list.length && all.length) {
          /* there are sources, none of them as the filter asks */
          rowsBox.appendChild(CS.emptyState({
            icon: 'search', title: 'ما فيه مصدر بهالفلتر',
            text: 'لقينا ' + all.length + ' مصدر، بس ولا واحد فيه اللي اخترته.' +
              (filt.audio.length || filt.subs.length ? ' اللغات مأخوذة من اسم المصدر، فممكن الملف فيه أكثر من المكتوب.' : ''),
            action: { icon: 'close', label: 'امسح الفلتر', run: clearFilter }
          }));
        }
        else if (!list.length) {
          var allAnswered = Object.keys(answered).length >= adds.length;
          var failedAll = allAnswered && adds.length && adds.every(function (a) { return answered[a.manifest.id] === null; });
          if (!allAnswered) CS.skel.sources(4).forEach(function (x) { rowsBox.appendChild(x); });
          else if (failedAll) rowsBox.appendChild(CS.errorState({
            title: 'ما ردّت الإضافات', reason: 'كل إضافات المصادر في حسابك ما ردّت. غالبًا الإنترنت مقطوع أو الإضافة متوقفة.',
            retry: function () { CS.nav.pop(); streams(meta, video, opts); }, back: function () { CS.nav.pop(); },
            details: 'streams ' + meta.type + ' ' + video.id + '\n' + adds.map(function (a) { return a.manifest.name + ': no answer'; }).join('\n')
          }));
          else if (noticeSaid()) rowsBox.appendChild(CS.emptyState(Object.assign({ icon: 'search' }, noticeSaid(), {
            action: { icon: 'retry', label: 'دوّر مرة ثانية', run: function () { CS.nav.pop(); streams(meta, video, opts); } }
          })));
          else rowsBox.appendChild(CS.emptyState({
            icon: 'search', title: 'ما فيه مصادر لهالعنوان',
            text: adds.length ? 'إضافاتك ما لقت له أي رابط الحين. جرّب بعد شوي، أو أضف إضافة مصادر ثانية في حسابك.' : 'ما في حسابك إضافة مصادر (مثل Torrentio). أضفها في Stremio ثم حدّث الإضافات من الإعدادات.',
            action: { icon: 'retry', label: 'دوّر مرة ثانية', run: function () { CS.nav.pop(); streams(meta, video, opts); } }
          }));
        }
        /* a match: the channels with Arabic commentary first, under their own heading, then the others */
        var arabicN = live ? list.filter(isArabic).length : 0, split = arabicN > 0 && arabicN < list.length;
        list.forEach(function (o, i) {
          if (split && i === 0) rowsBox.appendChild(h('h2.sources-head', { text: 'بتعليق عربي' }));
          if (split && i === arabicN) rowsBox.appendChild(h('h2.sources-head', { text: 'قنوات ثانية' }));
          if (bestNow && i === 1) rowsBox.appendChild(h('h2.sources-head', { text: 'مصادر ثانية' }));
          shownKeys[keyOf(o)] = 1;
          rowsBox.appendChild(rowFor(o, memo && o === pick));
        });
        if (live) { paintClear(); measureLive(list); }
        var target = null;
        /* a filter chip just pressed keeps the focus */
        if (chip) target = Array.prototype.filter.call(filterBar.querySelectorAll('.chip'), function (x) { return x._fkey === chip; })[0] || null;
        if (target) { CS.nav.focus(target, 'instant'); return; }
        if (opts.failed) target = Array.prototype.filter.call(rowsBox.querySelectorAll('.source'), function (x) { return !x.classList.contains('dim'); })[0];
        else if (pick) target = Array.prototype.filter.call(rowsBox.querySelectorAll('.source'), function (x) { return x._stream === pick; })[0];
        target = target || rowsBox.querySelector('.source.f') || rowsBox.querySelector('.f') || filterBar.querySelector('.f'); /* nothing found: the state's first button */
        if (target) CS.nav.focus(target, 'instant');
      } else {
        /* the user is already choosing: add late answers at the end, without moving anything */
        list.forEach(function (o) { if (!shownKeys[keyOf(o)]) { shownKeys[keyOf(o)] = 1; rowsBox.appendChild(rowFor(o, false)); } });
        if (live) { paintClear(); measureLive(list); }
      }
    }
    var alive = true;
    var scr = {
      name: 'streams', el: el,
      keys: function (e) {
        if (e.keyCode >= 37 && e.keyCode <= 40) { if (waitBox) { showList(); return true; } touched = true; }
        return false;
      },
      back: function () { if (waitBox) { showList(); return true; } return false; }, /* the automatic mode's waiting screen: back shows the list */
      destroy: function () { alive = false; } /* late answers after leaving are dropped */
    };
    CS.nav.push(scr);
    drawStatus();
    draw();
    CS.session.audioWanted(meta).then(function (w) {
      langKnown = true;
      if (!alive) return;
      if (w.list.length) { wanted = w.list; draw(); }
      maybeAuto(false);
    });
    CS.addons.streams(meta.type, video.id, function (a, s) {
      if (!alive) return;
      answered[a.manifest.id] = s ? s.length : null;
      if (s) raw = raw.concat(s);
      drawStatus();
      draw();
      maybeAuto(false);
    });
  }

  /* =============== a random pick: the choices ===============
     The choices stand on the right, one line each under one column of names: chips for what to watch, steppers for the conditions and
     for the two settings (OK goes through their values). On the left stands the eye, always in sight: it is the button. Under it how
     many titles fit and, in one sentence, what it will look for. It turns while counting, blinks at a new count, and shuts when nothing fits.
     The phone keeps the same eye and count in a bar at the foot of the page */
  var ROLL_KINDS = [['movie', 'فيلم'], ['series', 'مسلسل'], ['anime', 'أنمي']];
  var ROLL_SOURCES = [['all', 'من كل شي'], ['library', 'من مكتبتي']];
  var ROLL_COUNTRIES = [['', 'أي بلد'], ['KR', 'كوري'], ['JP', 'ياباني'], ['US', 'أمريكي'], ['GB', 'بريطاني'], ['TR', 'تركي'], ['IN', 'هندي'], ['ES', 'إسباني'], ['TH', 'تايلندي'], ['CN', 'صيني'], ['FR', 'فرنسي']];
  var ROLL_FORMS = [['series', 'مسلسل'], ['movie', 'فيلم'], ['any', 'أي واحد']];
  var ROLL_GENRES = [['', 'الكل'], ['action', 'أكشن'], ['romance', 'رومانسي'], ['comedy', 'كوميديا'], ['drama', 'دراما'], ['crime', 'جريمة'], ['mystery', 'غموض'], ['thriller', 'إثارة'],
    ['horror', 'رعب'], ['scifi', 'خيال علمي'], ['fantasy', 'فانتازيا'], ['adventure', 'مغامرة'], ['family', 'عائلي'], ['history', 'تاريخي'], ['war', 'حرب'], ['documentary', 'وثائقي']];
  var ROLL_MINS = [[0, 'أي تقييم'], [6, '★ 6 وفوق'], [7, '★ 7 وفوق'], [7.5, '★ 7.5 وفوق'], [8, '★ 8 وفوق']];
  var ROLL_ERAS = [['', 'أي وقت'], ['new', 'جديد'], ['2010', 'العشرية الماضية'], ['2000', 'الألفينات'], ['old', 'قبل 2000']];
  var ROLL_LENGTHS = [[false, 'أي مدة'], [true, 'أقل من ساعة ونص']];
  var ROLL_SEEN = [[true, 'لا تطلعه'], [false, 'عادي يطلع']];
  var ROLL_THEN = [['card', 'اعرض البطاقة'], ['play', 'شغّل على طول']];
  function rollWords(list, v) { var x = list.filter(function (o) { return o[0] === v; })[0]; return x ? x[1] : ''; }
  /* the choices in one line, under the button: what «اختر لي» is about to look for */
  function rollSummary(c) {
    var lib = c.source === 'library';
    var what = c.kind === 'anime' ? (c.form === 'movie' ? 'فيلم أنمي' : c.form === 'series' ? 'مسلسل أنمي' : 'أنمي') : rollWords(ROLL_KINDS, c.kind) + (c.country ? ' ' + rollWords(ROLL_COUNTRIES, c.country) : '');
    var bits = lib ? ['من مكتبتي', c.kind === 'anime' ? 'أي نوع' : rollWords(ROLL_KINDS, c.kind)] : [what];
    if (!lib) {
      if (c.genres.length) bits.push(c.genres.map(function (g) { return rollWords(ROLL_GENRES, g); }).join(' أو '));
      if (c.min) bits.push(rollWords(ROLL_MINS, c.min).replace(/ /g, '\u00a0')); /* its star stays with its number */
      if (c.era) bits.push(c.era === 'new' ? 'آخر 3 سنين' : rollWords(ROLL_ERAS, c.era));
      if (c.short && CS.roll.shortApplies(c)) bits.push('أقل من ساعة ونص');
    }
    if (c.skipSeen) bits.push('ما شفته');
    return bits.join(' · ');
  }

  /* the eye in parts (its shapes are brand.js's): each its own layer, so the TV moves it without drawing it again */
  var EYE_LID = 'M-100 0 Q0 -86 100 0 Q0 86 -100 0 Z';
  function rollEye() {
    return h('span.roll-eye', { 'aria-hidden': 'true', html:
      '<span class="re-open"><svg class="re-lid" viewBox="-106 -50 212 100"><path d="' + EYE_LID + '" fill="none" stroke="currentColor" stroke-width="4"/></svg>' +
      '<span class="re-iris">' + rollRing() + '</span><svg class="re-pupil" viewBox="-40 -40 80 80"><path d="M-9 -14 Q-9 -17 -6.4 -15.6 L13.2 -2.4 Q15.6 0 13.2 2.4 L-6.4 15.6 Q-9 17 -9 14 Z" fill="currentColor"/></svg></span>' +
      '<svg class="re-shut" viewBox="-106 -50 212 100"><path d="M-100 0 Q0 50 100 0 M-62 16 L-72 32 M-22 24 L-25 42 M22 24 L25 42 M62 16 L72 32" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>' });
  }
  /* the iris; thin, it goes round a whole poster (the show) */
  function rollRing(thin) { return '<svg viewBox="-40 -40 80 80"><circle r="' + (thin ? 35 : 31) + '" fill="none" stroke="#ed0b18" stroke-width="' + (thin ? 4.5 : 10) + '" stroke-linecap="round" stroke-dasharray="' + (thin ? '185.91 34' : '160.78 34') + '"/></svg>'; }

  function rollOptions() {
    var c = CS.roll.choices();
    var el = section('roll');
    var track = h('div.vtrack');
    el.appendChild(topbar('random'));
    var goBtn = h('button.f.roll-go-btn', { onclick: function () {
      if (count.now === 0) { CS.toast(c.source === 'library' ? 'ما فيه شي في مكتبتك يناسب' : 'ما فيه شي يناسب هالاختيارات، خفّف شرط', 'warn'); return; }
      rollResult(CS.roll.choices());
    } }, [
      rollEye(),
      h('span.roll-what', null, [h('span.roll-count'), h('span.roll-sum')]),
      h('span.btn.roll-go-label', null, CS.iconKids('dice', 'اختر لي'))
    ]);
    el.appendChild(h('div.roll-go.group', null, goBtn));
    el.appendChild(h('div.vscroll.roll-scroll', { 'data-pad': '60' }, track));
    function choose(set) { return function (v) { set(v); CS.settings.roll = c; CS.saveSettings(); draw(); }; }
    function chips(key, items, isOn, pick, multi) {
      return h('div.hscroll', { 'data-pad': '40' }, h('div.htrack', null, items.map(function (it) {
        var on = isOn(it[0]);
        return h('button.chip.f' + (on ? '.on' : '') + (multi && it[0] ? '.multi' : ''), { 'data-key': key, 'data-v': String(it[0]), 'aria-pressed': on ? 'true' : 'false', onclick: function () { pick(it[0]); } }, it[1]);
      })));
    }
    function optRow(key, label, items, isOn, pick, hint, multi) {
      return h('div.row.group.roll-opt', { 'data-row': key }, [
        h('div.roll-label', null, [label ? h('span', { text: label }) : null, hint ? h('span.roll-hint', { text: ' ' + hint }) : null]), /* the space keeps the two words' letters from joining */
        chips(key, items, isOn, pick, multi)
      ]);
    }
    /* a stepper: its name, its value, and dots for where the value is among the others. OK takes the next one */
    function stepper(key, label, list, value, set) {
      var at = Math.max(0, list.map(function (o) { return o[0]; }).indexOf(value));
      return h('button.roll-step.f', { 'data-key': key, onclick: function () { choose(set)(CS.roll.next(list, value)); } }, [
        h('span.roll-step-label', { text: label }),
        h('span.roll-step-value', { text: list[at][1] }),
        h('span.roll-dots', { 'aria-hidden': 'true' }, list.map(function (o, i) { return h('i' + (i === at ? '.on' : '')); }))
      ]);
    }
    function steps(label, kids) {
      return h('div.row.group.roll-steps', null, [h('div.roll-label', null, h('span', { text: label }))].concat(kids));
    }
    var genresOn = function (x) { return x ? c.genres.indexOf(x) >= 0 : !c.genres.length; };
    var pickGenre = choose(function (x) { c.genres = CS.roll.toggleGenre(c.genres, x); });
    function draw() {
      /* what had the focus keeps it when the page is drawn again (a kind brings other rows) */
      var cur = CS.nav.current(), key = cur && cur.dataset ? cur.dataset.key : null, v = cur && cur.dataset ? cur.dataset.v : null;
      var lib = c.source === 'library';
      track.innerHTML = '';
      track.appendChild(h('div.roll-head', null, [h('h1', { text: 'اختيار عشوائي' }), h('p', { text: 'حدّد اللي تبيه، ونختار لك عمل منه بالصدفة.' })]));
      track.appendChild(optRow('source', 'من وين', ROLL_SOURCES, function (x) { return x === c.source; }, choose(function (x) { c.source = x; })));
      track.appendChild(optRow('kind', 'النوع', ROLL_KINDS, function (x) { return x === c.kind; }, choose(function (x) { c.kind = x; })));
      if (lib) {
        track.appendChild(h('p.roll-note', { text: c.kind === 'anime' ? 'نختار من اللي حفظته في مكتبتك، أفلام ومسلسلات: المكتبة ما تفرّق الأنمي عن غيره.' : 'نختار من اللي حفظته في مكتبتك. البلد والتصنيف والشروط ما تنطبق هنا.' }));
      } else {
        if (c.kind === 'anime') track.appendChild(optRow('form', 'الشكل', ROLL_FORMS, function (x) { return x === c.form; }, choose(function (x) { c.form = x; })));
        else track.appendChild(optRow('country', 'البلد', ROLL_COUNTRIES, function (x) { return x === c.country; }, choose(function (x) { c.country = x; })));
        /* the genres in two lines, all in sight; each line is a row of its own, so up and down go between them */
        /* the hint sits beside the second line on the TV; on the phone the lines wrap into one block, so it goes by the name */
        var multiHint = 'أكثر من واحد';
        track.appendChild(optRow('genres', 'التصنيف', ROLL_GENRES.slice(0, 8), genresOn, pickGenre, window.CS_ANDROID ? multiHint : '', true));
        track.appendChild(optRow('genres', '', ROLL_GENRES.slice(8), genresOn, pickGenre, window.CS_ANDROID ? '' : multiHint, true));
        track.appendChild(steps('الشروط', [
          stepper('min', 'أقل تقييم', ROLL_MINS, c.min, function (x) { c.min = x; }),
          stepper('era', 'الفترة', ROLL_ERAS, c.era, function (x) { c.era = x; }),
          CS.roll.shortApplies(c) ? stepper('short', 'المدة', ROLL_LENGTHS, !!c.short, function (x) { c.short = x; }) : null
        ]));
      }
      track.appendChild(steps('الإعداد', [
        stepper('seen', 'اللي شفته', ROLL_SEEN, !!c.skipSeen, function (x) { c.skipSeen = x; }),
        stepper('then', 'بعد الاختيار', ROLL_THEN, c.then, function (x) { c.then = x; })
      ]));
      goBtn.querySelector('.roll-sum').textContent = rollSummary(c);
      var recent = CS.settings.rollRecent || [];
      if (recent.length) track.appendChild(row('آخر اختياراتك', recent.map(function (m) { return card(m); }), 'roll-recent'));
      askCount();
      var back = key ? track.querySelector('.f[data-key="' + key + '"][data-v="' + v + '"]') || track.querySelector('.f[data-key="' + key + '"]') : null;
      if (back) CS.nav.focus(back, 'no-scroll');
    }
    /* how many titles fit, asked of the hub a moment after the choices stop changing (the library is counted here) */
    var count = { now: null, asked: '', timer: 0 };
    function askCount() {
      if (c.source === 'library') { count.asked = 'library'; count.now = CS.roll.libraryPicks(CS.lib.libraryList(), c).length; paintCount(); return; }
      if (!CS.config.hubUrl) return;
      var q = CS.roll.query(c, true);
      if (q === count.asked) { paintCount(); return; }
      count.asked = q;
      count.now = null;
      paintCount();
      clearTimeout(count.timer);
      count.timer = setTimeout(function () {
        CS.fetchJson(CS.config.hubUrl + q, { timeout: 12000 }).then(function (r) {
          if (count.asked !== q) return;
          count.now = r && typeof r.total === 'number' ? r.total : -1;
          paintCount();
        }, function () { if (count.asked === q) { count.now = -1; paintCount(); } });
      }, 450);
    }
    var lastCount = null; /* the eye blinks when the number is another one, not at every drawing */
    function paintCount() {
      var n = count.now, lib = c.source === 'library', about = !lib && (c.genres.length > 1 || (c.kind === 'anime' && c.form === 'any'));
      var num = n > 0 ? n.toLocaleString('en-US') : '';
      var p = goBtn.querySelector('.roll-count');
      p.textContent = '';
      if (n > 0) { p.appendChild(h('b', { text: num })); p.appendChild(h('span', { text: lib ? 'عنوان في مكتبتك' : 'عنوان ' + (about ? 'تقريبًا ' : '') + 'يناسبك' })); }
      else p.appendChild(h('span', { text: n == null ? 'نحسب كم عنوان يناسبك…' : n < 0 ? '' : lib ? 'ما فيه شي في مكتبتك يناسب' : 'ما فيه شي يناسب، خفّف شرط' }));
      goBtn.classList.toggle('counting', n == null);
      goBtn.classList.toggle('none', n === 0);
      var eye = goBtn.querySelector('.re-open');
      if (n > 0 && lastCount && lastCount !== num && !reduceMotion && eye.animate) eye.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(.06)', offset: 0.4 }, { transform: 'scaleY(1)' }], { duration: 260, easing: 'ease-in-out' });
      if (n > 0) lastCount = num;
    }
    var spot = null; /* where the choices were left for the eye: a choice's key and value (they are drawn again at every change) */
    function backToChoices() {
      var to = spot && (spot.isConnected ? spot : track.querySelector('.f[data-key="' + spot.dataset.key + '"]')) || track.querySelector('.chip.on') || track.querySelector('.f');
      if (to) CS.nav.focus(to);
    }
    var screen = { name: 'roll', el: el, tab: 0.8, defaultFocus: function () { return goBtn; },
      /* the eye is left of every line: left from a line's end goes to it, and any other way out of it goes back to the choices */
      keys: function (e) {
        var cur = CS.nav.current(), k = e.keyCode;
        if (window.CS_ANDROID || !cur) return false;
        if (cur === goBtn && (k === 38 || k === 39 || k === 40)) { backToChoices(); return true; }
        if (k !== 37 || !track.contains(cur)) return false;
        var line = cur.closest('.group').querySelectorAll('.f');
        if (cur !== line[line.length - 1]) return false;
        if (!e.repeat) { spot = cur; CS.nav.focus(goBtn); }
        return true;
      },
      /* back from a pick: its poster is in "your last picks" now */
      shown: function () { if (screen.drawn) draw(); screen.drawn = true; },
      destroy: function () { clearTimeout(count.timer); } };
    draw();
    CS.nav.push(screen);
    setBg(BG_DEFAULT, true);
  }

  /* =============== a random pick: the reel and what it lands on ===============
     The eye fills the screen and the posters run through it, bright in its pupil, while the hub is asked and the titles are checked
     for a source ready to play. When one is found the reel slows down onto it, the iris opens wide around it, the eye blinks, and it
     opens on that title's own picture, the screen going in through it as at the app's start (brand.js CS.intro). Then the words come.
     Only moving and fading, layers drawn once, which the TV draws without redrawing anything. OK during the show ends it at once.
     With less movement asked for, the eye stays still and only fades */
  var REEL = { loop: 8, lead: 5, tail: 10, past: 3, cells: 9, land: 1100 }; /* past: posters beyond the one it stops on, so the eye is full on both sides; cells: how many go by in a second */
  var rollPosters = [];
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function rollResult(c) {
    var el = section('roll-result');
    var stage = h('div.roll-stage');
    el.appendChild(stage);
    addBack(el);
    var alive = true, run = 0, spin = null, lately = [];
    var show = null, hurried = false, moving = [], after = 0; /* the eye on screen, and what moves in it now; when the words came */
    var screen = {
      name: 'roll-result', el: el,
      destroy: function () { alive = false; stopSpin(); },
      defaultFocus: function () { return stage.querySelector('.f'); },
      keys: function (e) {
        if (e.keyCode !== CS.KEY.OK) return false;
        /* OK in the show hurries it to its end; one pressed as the words arrive is that same press, not «شغّل» */
        if (show) { hurry(); return true; }
        return Date.now() - after < 400;
      }
    };
    el.addEventListener('click', function (e) { if (show && !(e.target.closest && e.target.closest('.m-back'))) hurry(); }, true);
    CS.nav.push(screen);
    setBg(BG_DEFAULT, true);

    function stopSpin() { if (spin) { spin.cancel(); spin = null; } }
    function hurry() { if (!show || !show.landing) return; hurried = true; moving.splice(0).forEach(function (a) { try { a.finish(); } catch (e) { /* it was over */ } }); }
    /* one motion of the show: a list of [element, frames], all of one length, and what comes after. Hurried, it is over at once */
    function go(list, ms, easing, then) {
      var mine = run, over = false, last = null;
      var end = function () { if (over) return; over = true; if (mine === run && alive && then) then(); };
      list.forEach(function (x) {
        if (!x[0] || !x[0].animate) return;
        last = x[0].animate(x[1], { duration: ms, easing: easing, fill: 'both' });
        moving.push(last);
      });
      if (last) last.onfinish = end;
      setTimeout(end, ms + 200); /* in case a motion never says it ended */
      if (hurried) moving.splice(0).forEach(function (a) { a.finish(); });
    }

    /* the eye over the whole screen. Its lids are night: each a strip under the curve and a block beyond it, so the eye shuts by
       flattening the strips onto its middle line while the blocks follow them, and nothing is drawn again */
    function makeShow() {
      var W = stage.clientWidth || 1920, H = stage.clientHeight || 1080, phone = W < 900;
      var k = phone ? W * 0.0092 : Math.min(W * 0.0043, H * 0.0076), cx = W / 2, cy = Math.round(H * (phone ? 0.4 : 0.45)), arch = Math.round(45 * k);
      var curve = 'M' + (cx - 100 * k) + ' ' + arch + ' Q' + cx + ' ' + (arch - 86 * k) + ' ' + (cx + 100 * k) + ' ' + arch;
      var lid = function (cls) {
        var svg = '<svg width="' + W + '" height="' + arch + '" viewBox="0 0 ' + W + ' ' + arch + '"><path d="' + curve + ' L' + W + ' ' + arch + ' V0 H0 V' + arch + ' Z" fill="#080205"/><path d="' + curve + '" fill="none" stroke="#f5f3f3" stroke-width="' + (1.3 * k).toFixed(1) + '"/></svg>';
        return h('div.rs-lid.' + cls, { html: svg });
      };
      var up = lid('up'), low = lid('low'), upBlock = h('div.rs-block'), lowBlock = h('div.rs-block');
      up.style.top = (cy - arch) + 'px'; low.style.top = (cy - 1) + 'px';
      up.style.height = low.style.height = arch + 'px';
      upBlock.style.height = cy + 40 + 'px'; upBlock.style.top = (2 - arch - 40) + 'px';
      lowBlock.style.height = (H - cy + 40) + 'px'; lowBlock.style.top = (cy + arch - 3) + 'px';
      var lids = h('div.rs-lids', null, [up, low, upBlock, lowBlock]);
      lids.style.transformOrigin = cx + 'px ' + cy + 'px';
      var reel = h('div.roll-reel'), slot = h('div.roll-slot'), iris = h('div.rs-iris', null, h('div.rs-ring', { html: rollRing(true) }));
      var world = h('div.rs-world', null, [reel, slot, h('div.rs-shade'), iris]);
      var box = h('div.roll-show', null, [world, lids]);
      box.style.setProperty('--k', k.toFixed(3) + 'px');
      box.style.setProperty('--cy', cy + 'px');
      return { box: box, world: world, reel: reel, slot: slot, iris: iris, lids: lids, landing: false,
        /* the lids from one openness to another: 0 shut, 1 the eye's own shape */
        lidMoves: function (a, b) {
          var y = function (s) { return arch * (1 - s); };
          return [[up, [{ transform: 'scaleY(' + a + ')' }, { transform: 'scaleY(' + b + ')' }]], [low, [{ transform: 'scaleY(' + a + ')' }, { transform: 'scaleY(' + b + ')' }]],
            [upBlock, [{ transform: 'translateY(' + y(a) + 'px)' }, { transform: 'translateY(' + y(b) + 'px)' }]], [lowBlock, [{ transform: 'translateY(' + -y(a) + 'px)' }, { transform: 'translateY(' + -y(b) + 'px)' }]]];
        } };
    }

    /* one go: the stage drawn afresh, the eye opening on the reel, then the hunt for a title */
    function start() {
      var mine = ++run;
      stopSpin();
      hurried = false;
      moving = [];
      stage.innerHTML = '';
      stage.scrollTop = 0;
      stage.classList.remove('landed');
      setBg(BG_DEFAULT, true);
      var info = h('div.roll-info');
      var status = h('p.roll-status', { text: 'نختار لك…' });
      var ask = h('p.roll-ask', { text: rollSummary(c) });
      var eye = show = makeShow(), reel = eye.reel, slot = eye.slot;
      stage.appendChild(info);
      stage.appendChild(eye.box);
      eye.box.appendChild(h('div.roll-say', null, [status, ask]));
      if (!reduceMotion) go(eye.lidMoves(0, 1), 420, 'cubic-bezier(.22,1,.36,1)');
      var cells = [];
      var n = REEL.loop * 2 + REEL.tail + 1;
      for (var i = 0; i < n + REEL.past; i++) { var cell = h('div.roll-cell'); cells.push(cell); reel.appendChild(cell); }
      var step = 0, speed = 0;
      /* the reel lies along the pupil's line, the cell it stops on in the pupil itself */
      requestAnimationFrame(function () {
        if (mine !== run) return;
        reel.style.top = slot.offsetTop + 'px';
        step = cells[1].offsetLeft - cells[0].offsetLeft;
        reel.style.right = (eye.box.clientWidth - slot.offsetLeft - slot.offsetWidth - REEL.past * step) + 'px';
        speed = step * REEL.cells;
        if (reduceMotion || !reel.animate || !step) { reel.style.visibility = 'hidden'; return; }
        var from = (n - 1 - REEL.lead) * step;
        spin = reel.animate([{ transform: 'translate3d(' + from + 'px,0,0)' }, { transform: 'translate3d(' + (from - REEL.loop * step) + 'px,0,0)' }],
          { duration: REEL.loop / REEL.cells * 1000, iterations: Infinity, easing: 'linear' });
      });
      /* a poster goes onto the reel only once it is decoded, away from the page: put in while still being decoded, it held up
         a frame of the turning reel on the TV (94 ms) */
      function paint(cell, m) {
        if (!m || !m.poster || cell._id === m.id) return;
        cell._id = m.id;
        var img = new Image();
        img.alt = '';
        img.decoding = 'async';
        img.src = m.poster;
        var put = function () { if (cell._id !== m.id || mine !== run) return; cell.innerHTML = ''; cell.appendChild(img); };
        if (img.decode) img.decode().then(put, function () { /* a poster that does not load leaves its cell plain */ });
        else img.onload = put;
      }
      function fill(metas) {
        metas = metas.filter(function (m) { return m && m.poster; });
        if (!metas.length) return;
        rollPosters = metas.concat(rollPosters.filter(function (x) { return metas.indexOf(x) < 0; })).slice(0, 16);
        var some = CS.shuffled(metas);
        for (var k = 0; k < REEL.loop; k++) { paint(cells[k], some[k % some.length]); paint(cells[k + REEL.loop], some[k % some.length]); }
        for (var t = 0; t < REEL.tail + REEL.past; t++) paint(cells[REEL.loop * 2 + t + (t < REEL.tail ? 0 : 1)], some[(t + 3) % some.length]);
      }
      function say(text) { if (mine === run) status.textContent = text; }
      function failed(kind, shut) {
        if (mine !== run || !alive) return;
        /* the eye shuts, and what it could not find is said under it */
        if (!shut && !reduceMotion) {
          if (eye.landing) return;
          eye.landing = true;
          go(eye.lidMoves(1, 0), 200, 'cubic-bezier(.4,0,.2,1)', function () { failed(kind, true); });
          return;
        }
        stopSpin();
        eye.box.remove();
        show = null;
        var words = {
          none: { icon: 'search', title: 'ما لقينا شي بهالاختيارات', text: 'خفّف الشروط شوي: تقييم أقل، أو فترة أوسع، أو تصنيفات أكثر.' },
          seen: { icon: 'check', title: 'شفت كل اللي لقيناه هنا', text: 'جرّب اختيارات ثانية، أو خلّ «اللي شفته» على «عادي يطلع».' },
          nosource: { icon: 'search', title: 'لقينا عناوين بس ما لها مصدر جاهز الحين', text: 'جرّب مرة ثانية بعد شوي، أو غيّر الاختيارات.' },
          nohub: { icon: 'search', title: 'الاختيار العشوائي مو متاح', text: 'يحتاج crimson-hub، وهالنسخة ما فيها عنوانه.' },
          emptylib: { icon: 'heart', title: 'ما فيه شي في مكتبتك يناسب', text: 'ضيف أعمال لمكتبتك من صفحاتها، أو خلّ «من وين» على «من كل شي».' }
        }[kind];
        var box = words ? CS.emptyState(words) : CS.errorState({ title: 'ما قدرنا نختار الحين', reason: 'ما ردّ crimson-hub. تأكد من الإنترنت وجرّب مرة ثانية.', retry: start });
        var mark = box.querySelector('.state-icon'), shutEye = rollEye();
        shutEye.classList.add('shut');
        if (mark) box.replaceChild(shutEye, mark);
        stage.appendChild(box);
        after = Date.now();
        if (words) box.appendChild(h('div.state-btns.group', null, [
          h('button.btn.primary.f', { onclick: start }, CS.iconKids('dice', 'جرّب مرة ثانية')),
          h('button.btn.f', { onclick: function () { CS.nav.pop(); } }, 'عدّل الاختيارات')
        ]));
        CS.nav.focus(box.querySelector('.f'), 'instant');
      }
      var fromLibrary = c.source === 'library';
      if (!CS.config.hubUrl && !fromLibrary) { failed('nohub'); return; }
      /* while the first answer is on its way the reel turns with posters already known: the last answers and the last picks */
      fill(rollPosters.length ? rollPosters : (CS.settings.rollRecent || []));

      /* a title is worth landing on when it has a source ready to play: its page, the episode it starts at, the source */
      function ready(m) {
        return CS.addons.meta(m.type, m.id).then(function (meta) {
          if (!meta) return null;
          /* the rating asked is TMDB's; the title's page shows IMDb's. One under it on IMDb is passed over, so the two never disagree */
          if (!fromLibrary && c.min && meta.imdbRating && +meta.imdbRating < c.min) return null;
          var rp = CS.lib.resumePoint(meta.id), video = CS.roll.startVideo(meta, rp);
          if (!video) return null;
          return Promise.all([Promise.race([CS.addons.streams(meta.type, video.id), CS.sleep(10000).then(function () { return null; })]), CS.session.audioWanted(meta)]).then(function (got) {
            var raw = got[0];
            if (!raw || !raw.length || mine !== run || !alive) return null;
            var list = CS.streams.order(raw, false, got[1].list); /* a dubbed-only copy after the others */
            var pick = CS.streams.pickLike(list, CS.settings.lastPick[meta.id]) || list.filter(function (o) { return o.cached !== false && CS.streams.playUrl(o); })[0];
            if (!pick || !CS.streams.playUrl(pick)) return null;
            return { m: m, meta: meta, video: video, list: list, pick: pick, resume: rp && rp.videoId === video.id && rp.offset > 5 ? rp.offset : 0 };
          });
        }).catch(function () { return null; });
      }
      /* three at a time; the first one ready wins */
      function firstReady(list) {
        return new Promise(function (done) {
          var i = 0, running = 0, over = false;
          (function next() {
            if (over) return;
            if (i >= list.length && !running) { over = true; done(null); return; }
            while (running < 3 && i < list.length) {
              running++;
              ready(list[i++]).then(function (got) {
                running--;
                if (over) return;
                if (got || mine !== run || !alive) { over = true; done(got); return; }
                next();
              });
            }
          })();
        });
      }
      var tested = 0;
      var neverAgain = CS.settings.rollNever || [];
      /* from the library: what was saved there, in a new order; ones passed by in this sitting come round again once the rest are used up */
      function huntLibrary() {
        var all = CS.roll.libraryPicks(CS.lib.libraryList(), c);
        var pool = CS.roll.fresh(all, null, neverAgain.concat(lately));
        if (!pool.length && lately.length) { lately = []; pool = CS.roll.fresh(all, null, neverAgain); }
        if (!pool.length) { failed('emptylib'); return; }
        pool = CS.shuffled(pool).slice(0, 12);
        fill(pool);
        pool.forEach(function (m) { lately.push(m.id); });
        say('نتأكد إن له مصدر جاهز…');
        firstReady(pool).then(function (got) {
          if (mine !== run || !alive) return;
          if (got) { got.total = all.length; got.library = true; land(got); } else failed('nosource');
        });
      }
      function hunt(round) {
        if (mine !== run || !alive) return;
        if (fromLibrary) { huntLibrary(); return; }
        if (round >= 4) { failed(tested ? 'nosource' : 'seen'); return; }
        CS.fetchJson(CS.config.hubUrl + CS.roll.query(c), { cache: 'no-store', timeout: 20000 }).then(function (r) {
          if (mine !== run || !alive) return;
          var metas = r && r.metas || [];
          if (!metas.length && !(r && r.total)) { failed('none'); return; }
          fill(metas);
          var worth = CS.roll.fresh(metas, c.skipSeen ? CS.roll.seen : null, lately.concat(neverAgain, (CS.settings.rollRecent || []).map(function (x) { return x.id; })));
          worth.forEach(function (m) { lately.push(m.id); });
          tested += worth.length;
          if (worth.length) say('نتأكد إن له مصدر جاهز…');
          return firstReady(worth).then(function (got) {
            if (mine !== run || !alive) return;
            if (got) { got.total = r.total; land(got); } else hunt(round + 1);
          });
        }).catch(function (e) { CS.log('random pick failed', String(e && e.message || e)); failed('net'); });
      }
      hunt(0);

      function land(got) {
        CS.settings.rollRecent = CS.roll.remember(CS.settings.rollRecent, got.m);
        CS.saveSettings();
        eye.landing = true;
        eye.box.classList.add('landing');
        var shown = wordsOf(got), art = { ok: false, bad: !shown.background };
        /* the title's picture is fetched now and put behind the eye, so it is there when the eye opens on it */
        if (shown.background) {
          var img = new Image();
          img.onload = function () { art.ok = true; };
          img.onerror = function () { art.bad = true; if (mine === run && stage.classList.contains('landed')) stage.classList.add('no-art'); };
          img.src = shown.background;
          setBg(shown.background, true);
        }
        if (shown.logo) { art.logo = new Image(); art.logo.src = shown.logo; }
        var last = cells[n - 1];
        paint(last, got.m);
        if (!spin || !step) {
          stopSpin();
          result(got, shown, art);
          go([[eye.box, [{ opacity: 1 }, { opacity: 0 }]]], 260, 'ease-out', over);
          return;
        }
        var mx = /matrix\(([^)]+)\)/.exec(getComputedStyle(reel).transform || '');
        var now = mx ? +mx[1].split(',')[4] : (n - 1 - REEL.lead) * step;
        stopSpin();
        reel.style.transform = 'translate3d(' + now + 'px,0,0)';
        go([[reel, [{ transform: 'translate3d(' + now + 'px,0,0)' }, { transform: 'translate3d(0px,0,0)' }]]], REEL.land, CS.roll.landing(now, REEL.land, speed), seen);
        /* it saw it: the iris opens wide around the poster, a moment to read it, */
        function seen() {
          go([[eye.iris, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.45)', opacity: 0 }]], [last, [{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }]]], 280, 'cubic-bezier(.22,1,.36,1)', function () { hold(0); });
        }
        /* (a little longer while its picture is still on the way) */
        function hold(waited) {
          if (!hurried && (waited < 320 || (waited < 1400 && !art.ok && !art.bad))) { setTimeout(function () { if (mine === run && alive) hold(waited + 80); }, 80); return; }
          go(eye.lidMoves(1, 0), 170, 'cubic-bezier(.4,0,.2,1)', open);
        }
        /* a blink, and it opens on the title's own picture: the screen goes in through the eye */
        function open() {
          eye.world.remove();
          eye.box.querySelector('.roll-say').remove();
          result(got, shown, art);
          go(eye.lidMoves(0, 1).concat([[eye.lids, [{ transform: 'scale(1)' }, { transform: 'scale(3.6)' }]]]), 640, 'cubic-bezier(.45,0,.15,1)', over);
        }
        function over() { eye.box.remove(); if (show === eye) show = null; }
      }

      /* what the result says of a title: its page's words, in Arabic when they are known */
      function wordsOf(got) {
        var m = got.m, meta = got.meta;
        var shown = Object.assign({}, m, {
          name: meta.name || m.name, logo: meta.logo || m.logo, runtime: meta.runtime, genres: (meta.genres && meta.genres.length ? meta.genres : m.genres),
          imdbRating: meta.imdbRating || m.imdbRating, background: m.background || meta.background, description: m.description || meta.description
        });
        arabicNow(shown);
        /* Arabic words from TMDB, when the Wikipedia ones are not already known */
        if (!shown.arabic && m.arDescription) { shown.description = m.arDescription; shown.arabic = true; }
        return shown;
      }

      /* the result: the title's picture is the screen, its words on the right as on the home page, and what to do next. The poster
         stands on the phone, and wherever the title has no picture of its own */
      function result(got, shown, art) {
        var m = got.m, meta = got.meta;
        stage.classList.toggle('no-art', art.bad);
        var poster = card(shown);
        poster.classList.add('roll-card');
        stage.insertBefore(poster, info);
        /* English words keep their own direction (a question mark at the end, not the start) */
        var desc = h('p.roll-desc', { dir: 'auto', text: shown.description || '' });
        /* its drawn name, and under it the name in words, the Arabic one when known: nobody asked for this title by name, and some drawn
           names are black, unseen on the night. Without a drawing, the words alone, large */
        var title = h('h2.roll-title', { dir: 'auto', text: shown.arName || shown.name });
        var arName = h('p.roll-ar', { dir: 'auto', text: shown.arName || shown.name });
        title.classList.toggle('long', title.textContent.length > 38);
        var logo = art.logo, drawn = function () { title.classList.add('drawn'); head.insertBefore(logo, title); };
        var head = h('div.roll-name', null, [title, arName]);
        if (logo) { logo.alt = shown.name; if (logo.complete && logo.naturalWidth) drawn(); else logo.onload = drawn; }
        var label = meta.type === 'series' && got.video.season != null ? [(got.resume ? 'أكمل الحلقة ' : 'شغّل الحلقة ') + got.video.episode, epSeason(got.video) + (got.resume ? ' · من ' + CS.fmtTime(got.resume) : '')]
          : got.resume ? ['أكمل', 'من ' + CS.fmtTime(got.resume)] : ['شغّل'];
        var play = function () { CS.player.play(meta, got.video, got.pick, { list: got.list, resume: got.resume }); };
        var never = function () {
          CS.settings.rollNever = CS.roll.never(CS.settings.rollNever, m.id);
          CS.settings.rollRecent = (CS.settings.rollRecent || []).filter(function (x) { return x.id !== m.id; });
          CS.saveSettings();
          CS.toast('ما راح يطلع لك مرة ثانية');
          start();
        };
        info.appendChild(h('p.roll-from', { text: !got.total ? '' : got.library ? 'من بين ' + got.total + ' عنوان في مكتبتك' : 'من بين ' + got.total.toLocaleString('en-US') + ' عنوان يناسب اختياراتك' }));
        info.appendChild(head);
        info.appendChild(h('div.roll-line', { text: metaLine(shown).split('   ').join(' · ') }));
        info.appendChild(desc);
        info.appendChild(h('div.roll-btns.actions.group', null, [
          h('button.btn.primary.go.f', { onclick: play }, goKids(label)),
          h('button.btn.f.half', { onclick: start }, CS.iconKids('dice', 'غيره')),
          h('button.btn.f.half', { onclick: function () { openMeta(shown, false); } }, CS.iconKids('book', 'صفحة العمل')),
          h('button.btn.f.half', { onclick: never, 'aria-label': 'لا تطلعه مرة ثانية' }, CS.iconKids('close', window.CS_ANDROID ? 'ما أبيه' : 'لا تطلعه مرة ثانية')),
          h('button.btn.f.half', { onclick: function () { CS.nav.pop(); } }, CS.iconKids('gear', 'عدّل الاختيارات'))
        ]));
        if (!shown.arabic) CS.session.arabicInfo(shown).then(function () {
          if (mine !== run || !alive || !arabicNow(shown)) return;
          desc.textContent = shown.description;
          if (shown.arName) { title.textContent = shown.arName; arName.textContent = shown.arName; }
        });
        void info.offsetWidth; /* the words are drawn hidden first, so they come in rather than just appear */
        stage.classList.add('landed');
        after = Date.now();
        CS.nav.focus(info.querySelector('.f'), 'instant');
        if (c.then === 'play') {
          CS.toast('نشغّل «' + (shown.arName || shown.name) + '»…');
          setTimeout(function () { if (mine === run && alive && CS.nav.top() === screen) play(); }, 900);
        }
      }
    }
    start();
  }

  /* =============== the search boxes' guard =============== */
  /* guard.js (the owner, 2026-12-07): a dirty word is not searched. A sure one empties the box and locks the whole app for 10 minutes
     (guard.js draws the lock over everything and lifts it). One that also starts normal words (نيك, نيكولاس) shows «ممنوعة الكلمة
     هذي» here, and locks only when sent. o: {input, track} */
  function searchGuard(o) {
    return {
      locked: function () { return CS.guard.left() > 0; },
      /* true: the box's words are not searched. sent: Enter, or the box left with them in it */
      stop: function (sent) {
        var hit = CS.guard.check(o.input.value);
        if (!hit) return false;
        if (!hit.soft || sent) {
          /* emptied: under the lock, and after it, the screen is as it is before anything is typed */
          o.input.value = '';
          CS.guard.ban();
          return false;
        }
        o.track.innerHTML = '';
        var box = CS.emptyState({ icon: 'lock', title: 'ممنوعة الكلمة هذي', text: 'امسحها واكتب اسم ثاني.' });
        box.classList.add('state-lock');
        o.track.appendChild(box);
        return true;
      }
    };
  }

  /* =============== search =============== */
  function search() {
    var el = section('search');
    var input = h('input.search-input.f', { type: 'text', placeholder: 'اكتب اسم فيلم أو مسلسل…', autocomplete: 'off' });
    var track = h('div.vtrack');
    /* posters in lines, as a genre's: the remote's poster stays a little under the top, never cut by it */
    var results = h('div.rows.vscroll', { 'data-anchor': '30' }, track);
    el.appendChild(topbar('search'));
    el.appendChild(h('div.search-bar', null, [input, h('span.search-lens', { html: CS.icon('search') })]));
    el.appendChild(results);
    var timer = 0, last = null, wantResults = false, screen = null, art = '';
    var guard = searchGuard({ input: input, track: track });
    /* the random pick's choices and «الأكثر مشاهدة» (findbar.js): with any chosen, the hub answers, with or without a name */
    var findBar = CS.config.hubUrl && CS.find ? CS.find.bar(function () { last = null; run(); }) : null;

    /* The answers are one page of posters, line under line, down to the end: no rows in search (the owner's wish, 2026-11-13).
       As with a genre's posters, only the lines near the viewer are on the page, and the next page comes on the way down */
    function gridFor(title) {
      var head = h('h2.row-title', { text: title });
      var g = h('div.grid.genre-grid.search-grid', null, CS.skel.cards(window.CS_ANDROID ? 9 : 14));
      track.appendChild(head);
      track.appendChild(g);
      g._head = head;
      return g;
    }
    function gridGone(g, empty) {
      g._head.remove();
      g.remove();
      if (empty) track.appendChild(CS.emptyState(empty));
    }
    /* nothing found: said in words, and what is popular now under them, so the page is not left empty */
    function gridNone(g, empty) {
      wantResults = false;
      gridGone(g, empty);
      popularGrid();
    }
    function gridFailed(g) {
      wantResults = false;
      gridGone(g, { icon: 'search', title: 'ما قدرنا نجيب النتائج', text: 'تأكد من الإنترنت وجرّب مرة ثانية.',
        action: { label: 'جرّب مرة ثانية', icon: 'retry', run: function () { CS.nav.focus(input); last = null; run(); } } });
    }
    /* a result says what it is under its poster: its name, a film or a series or an anime, and its year */
    function result(m, opts, anime) {
      var year = /\d{4}/.exec(m.releaseInfo || ''), kind = m.type === 'movie' ? 'فيلم' : anime || m.type === 'anime' || (CS.anilist && CS.anilist.isAnime(m)) ? 'أنمي' : m.type === 'series' ? 'مسلسل' : '';
      var c = card(m, Object.assign({ caption: [kind, year && year[0]].filter(Boolean).join(' · ') || ' ' }, opts));
      return c;
    }
    /* the picture behind the box: the first title's on the page */
    function cover(metas) {
      var m = metas.filter(function (x) { return x.background || wideImage(x.id); })[0];
      art = m ? m.background || wideImage(m.id) : '';
      if (screen && CS.nav.top() === screen) setBg(art, true);
    }
    /* down among the posters it sinks into the night */
    function sink() { el.classList.toggle('deep', (track._sy || 0) < -30); }
    function gridFill(g, metas, make) {
      cover(metas);
      g.innerHTML = '';
      g._metas = metas.slice();
      g._make = make;
      drawRange(g, 0, Math.min(metas.length, 42));
      gridWindow(g, 0, true);
      followGrid(g, results);
      /* typing is over (Enter pressed): the first result takes the focus */
      if (wantResults && document.activeElement !== input) { wantResults = false; var f = g.querySelector('.card.f'); if (f) CS.nav.focus(f); }
    }
    function gridAdd(g, fresh) {
      if (!g.isConnected || !g._metas || !fresh.length) return;
      Array.prototype.push.apply(g._metas, fresh);
      gridWindow(g, Math.max(0, g._line || 0) * (g._perLine || 1), true);
    }
    /* several lists in one: their first titles, then their second ones…, each title once */
    function inTurns(parts, seen) {
      var out = [], most = 0;
      parts.forEach(function (p) { most = Math.max(most, p.length); });
      for (var i = 0; i < most; i++) parts.forEach(function (p) { var m = p[i]; if (m && m.id && !seen[m.id]) { seen[m.id] = 1; out.push(m); } });
      return out;
    }

    function findGrid(fc, q, mark) {
      var g = gridFor(CS.find.title(fc, q));
      var ask = function (skip) { return CS.find.page(fc, q, skip); };
      ask(0).then(function (metas) {
        if (last !== mark || !g.isConnected) return;
        if (!metas.length) { gridNone(g, { icon: 'search', title: 'ما لقينا شي يناسب', text: q ? 'خفّف فلتر، أو اكتب الاسم بالإنجليزي.' : 'خفّف فلتر وجرّب مرة ثانية.' }); return; }
        if (q) remember(q);
        /* most watched: the first ten carry their place */
        gridFill(g, metas, function (m, i) { return result(m, fc.sort === 'watched' && i < 10 ? { rank: i + 1 } : null, fc.kind === 'anime'); });
        g._more = CS.pager(ask, metas, metas.pageSize || metas.length, function (fresh) { gridAdd(g, fresh); });
      }, function () { if (last === mark && g.isConnected) gridFailed(g); });
    }

    /* a name, asked of every add-on that searches: their answers in turns (a film, a series, an anime…). They are waited for together,
       but a slow add-on holds the others up for 2.5 s at most: what it brings later goes at the end */
    function nameGrid(q) {
      var cats = CS.addons.searchCatalogs();
      if (!cats.length) { track.appendChild(CS.emptyState({ icon: 'plus', title: 'ما فيه إضافة بحث', text: 'إضافات حسابك ما فيها بحث. Cinemeta مثلاً تبحث في الأفلام والمسلسلات.' })); return; }
      var g = gridFor('نتائج «' + q + '»');
      var parts = cats.map(function () { return []; }), left = cats.length, seen = {}, drawn = false, soon = 0, failed = 0;
      function draw() {
        clearTimeout(soon);
        soon = 0;
        if (drawn || last !== q || !g.isConnected) return;
        var metas = inTurns(parts, seen);
        if (!metas.length) {
          if (!left && failed === cats.length) gridFailed(g);
          else if (!left) gridNone(g, { icon: 'search', title: 'ما لقينا شيء باسم «' + q + '»', text: 'جرّب الاسم بالإنجليزي أو جزء منه، مثل «breaking» بدل «بريكنق باد».' });
          return;
        }
        drawn = true;
        remember(q);
        gridFill(g, metas, function (m) { return result(m); });
      }
      cats.forEach(function (c, k) {
        CS.addons.catalog(c.addon, c.cat, { search: q }).then(function (metas) { return metas.slice(0, 50); }, function () { failed++; return []; }).then(function (metas) {
          if (last !== q) return;
          left--;
          if (drawn) { gridAdd(g, inTurns([metas], seen)); return; }
          parts[k] = metas;
          if (!left) draw();
          else if (!soon && metas.length) soon = setTimeout(draw, 2500);
        });
      });
    }

    /* before anything is typed, under what was searched lately: what is popular now, films and series in turns, going on as far as
       the lists go. A list's first page is the one the home page keeps */
    function popularGrid(alone) {
      /* no list to show and nothing typed: a word on what to do, not an empty night */
      function nothing() { if (alone) track.appendChild(CS.emptyState({ icon: 'search', title: 'وش تبي تشوف؟', text: 'اكتب اسم فيلم أو مسلسل أو أنمي، والنتائج تطلع لك هنا.' })); }
      var lists = CS.addons.homeCatalogs().filter(function (c) { return catName(c.cat) === 'الأشهر' && kindOf(c) !== 'other' && kindOf(c) !== 'anime'; });
      if (!lists.length) { nothing(); return; }
      var g = gridFor('الأشهر الحين');
      Promise.all(lists.map(function (c) {
        var key = 'cat:' + c.key, kept = CS.cache.get(key, 3 * 3600e3);
        if (kept) return kept;
        return CS.addons.catalog(c.addon, c.cat).then(function (m) { CS.cache.set(key, m); return m; }, function () { return CS.cache.get(key) || []; });
      })).then(function (firsts) {
        if (!g.isConnected) return;
        var seen = {}, metas = inTurns(firsts, seen);
        if (!metas.length) { gridGone(g, null); nothing(); return; }
        gridFill(g, metas, function (m) { return result(m); });
        /* further down: the next page of each list, in turns again (seen is shared, so no title comes twice) */
        var got = [], busy = false;
        var pagers = lists.map(function (c, k) {
          return canPage(c) ? CS.pager(function (skip) { return CS.addons.catalog(c.addon, c.cat, { skip: skip }); }, firsts[k], firsts[k].pageSize || firsts[k].length, function (fresh) { got[k] = fresh; }, 0, seen) : null;
        });
        g._more = function () {
          if (busy) return Promise.resolve(false);
          busy = true;
          got = [];
          return Promise.all(pagers.map(function (p) { return p ? p() : false; })).then(function () {
            busy = false;
            var fresh = inTurns(got.map(function (x) { return x || []; }), {});
            gridAdd(g, fresh);
            return fresh.length > 0;
          });
        };
      });
    }
    function remember(q) {
      var kept = (CS.settings.recentSearches || []).filter(function (x) { return x.toLowerCase() !== q.toLowerCase(); });
      kept.unshift(q);
      CS.settings.recentSearches = kept.slice(0, 8);
      CS.saveSettings();
    }
    /* before anything is typed: what was searched lately, and what is popular now */
    function startingPoints() {
      var recent = (CS.settings.recentSearches || []).filter(function (q) { return !CS.guard.check(q); });
      if (recent.length) {
        track.appendChild(h('div.row.group.genre-row.recent-row', { 'data-key': 'recent' }, [
          h('h2.row-title', { text: 'بحثت عنها قبل' }),
          h('div.hscroll', null, h('div.htrack', null, recent.map(function (q) {
            return h('button.chip.f', { dir: 'auto', onclick: function () { input.value = q; clearTimeout(timer); wantResults = true; run(); } }, q);
          })))
        ]));
      }
      popularGrid(true);
    }
    /* an English name reads from its own start, also when it is longer than the box */
    function facing() { input.dir = input.value ? 'auto' : 'rtl'; }
    function run(sent) {
      /* a dirty word: nothing is asked of anyone (searchGuard) */
      if (guard.stop(sent === true)) { last = null; return; }
      var q = input.value.trim();
      facing();
      var fc = findBar && CS.find.choices(), finding = !!fc && CS.find.active(fc);
      var mark = finding ? CS.find.query(fc, q, 1) : q;
      if (mark === last) return;
      last = mark;
      track.innerHTML = '';
      /* a new page starts from its top */
      track._sy = 0;
      track.style.transform = '';
      results.scrollTop = 0;
      sink();
      if (findBar) track.appendChild(findBar);
      if (finding && (q.length >= 2 || !q)) { findGrid(fc, q, mark); return; }
      if (q.length < 2) { startingPoints(); return; }
      nameGrid(q);
    }
    input.addEventListener('input', function () { facing(); clearTimeout(timer); timer = setTimeout(run, 700); });
    input.addEventListener('keydown', function (e) {
      if (e.keyCode !== 13) return;
      clearTimeout(timer);
      wantResults = true;
      run(true);
      input.blur();
      var f = track.querySelector('.card.f');
      if (f) { wantResults = false; CS.nav.focus(f); }
    });
    /* leaving the box with a word that locks only when sent sends it */
    input.addEventListener('blur', function () { if (!guard.locked() && CS.guard.check(input.value)) { clearTimeout(timer); run(true); } });
    screen = {
      name: 'search', el: el, tab: 1, defaultFocus: function () { return input; },
      shown: function () { setBg(art || BG_DEFAULT, !art); },
      /* the remote down the posters: the lines near it are drawn, and the next page is asked before the end */
      focusChanged: function (c) {
        var g = c.closest && c.closest('.search-grid');
        if (g && c.classList.contains('card')) { wantMore(g, c, 14); gridSoon(g, c); }
        /* on what was searched lately the page stays at its top, the filters above it in sight */
        else if (c.closest && c.closest('.recent-row')) { track._sy = 0; track.style.transform = ''; }
        sink();
      }
    };
    /* the mouse's wheel */
    followWheel(screen, function () { return track.querySelector('.search-grid'); });
    var slid = screen.slid;
    screen.slid = function (box, axis) { slid(box, axis); sink(); };
    CS.nav.push(screen);
    run();
    if (window.CS_ANDROID) setTimeout(function () { if (input.isConnected) { input.focus(); CS.host({ t: 'show-keyboard' }); } }, 200);
    /* the PC: the caret waits in the box, so the name can be typed at once (the TV's remote opens its keyboard with OK, as before) */
    else if (CS.desktop) setTimeout(function () { if (input.isConnected && CS.nav.top() === screen) input.focus(); }, 0);
  }

  /* =============== library =============== */
  /* «أنمي» in the library (the owner, 2026-11-28: «في قسم مكتبتي اضف فلاتر الكل و افلام و مسلسلات وانمي»). The library keeps no genres:
     a Kitsu title is anime; one from Cinemeta is when the hub says it is animated and Japanese (/cat/kind), asked once a title and
     kept here (1 anime, 0 not). Films and series that are anime go under «أنمي» only */
  var ANIME_KEY = 'cs.animeOf';
  function animeKept() { try { return JSON.parse(localStorage.getItem(ANIME_KEY) || '{}') || {}; } catch (e) { return {}; } }
  function libKind(it, kept) {
    if (/^kitsu:/.test(it._id) || kept[it._id] === 1) return 'anime';
    return it.type === 'movie' ? 'movie' : 'series';
  }
  /* «أكملتها» (the owner, 2026-12-30: «اذا ضغطته يحطه في قسم في المكتبة اعمال اكملتها عشان ما اضيع بينه وبين الي ما اكملته»): what is
     marked «أكملته» stands there alone, the last marked first, in the library or not; «الكل» and the kinds are of the rest.
     Inside it films, series and anime stand apart («لا تجمع كل شيء في مكان واحد … ابي تصنيفات فرقهم»): a second line of kinds, one at a time.
     «أخبار أعمالي» comes last (the owner, 2026-12-04): the news of the library's titles and of those marked «أكملته» */
  var LIB_KINDS = [['all', 'الكل'], ['movie', 'أفلام'], ['series', 'مسلسلات'], ['anime', 'أنمي'], ['done', 'أكملتها'], ['news', 'أخبار أعمالي']];
  var LIB_EMPTY = { movie: 'ما في مكتبتك أفلام', series: 'ما في مكتبتك مسلسلات', anime: 'ما في مكتبتك أنمي' };
  var NEWS_GROUPS = [['now', 'يعرض الآن'], ['soon', 'جاي قريب'], ['new', 'نزل جديد'], ['pause', 'متوقف مؤقتًا'], ['over', 'انتهى أو انلغى']];
  /* a show's dot on its card, top left (the owner: «دائرة خضرة يعرض منهي دائرة حمراء جمبها يعرض الأن و الدائرة تنبض»): green ended,
     red on now and beating; nothing for a film, a show between seasons, or one not known yet */
  var DOT_SAYS = { ended: 'منتهي', airing: 'يعرض الآن' };
  function paintDot(c, x) {
    var kind = CS.news.dot(x), d = c.querySelector('.card-dot');
    if (!kind) { if (d) d.remove(); return false; }
    if (!d) { d = h('span.card-dot'); c.appendChild(d); }
    d.className = 'card-dot ' + kind;
    d.setAttribute('aria-label', DOT_SAYS[kind]);
    return true;
  }

  /* where one stopped in a title: «وقفت عند الموسم 2 · الحلقة 4 · باقي 35 دقيقة»; '' when it was not begun */
  function libPlace(it) {
    var st = it && it.state;
    if (!st || !(st.timeOffset > 0)) return '';
    var ep = /:(\d+):(\d+)$/.exec(st.video_id || ''), at = ep ? CS.epLabel(+ep[1], +ep[2]) : '';
    if (st.timeOffset <= 1) return at ? 'التالية: ' + at : '';
    var left = st.duration ? Math.max(0, Math.round((st.duration - st.timeOffset) / 60000)) : 0;
    return [at ? 'وقفت عند ' + at : 'بديته', left ? 'باقي ' + CS.minLeft(left) : ''].filter(Boolean).join(' · ');
  }
  /* what a card says of its title: its dot, and how far one got in it (nothing left to say of that once «أكملته») */
  function paintMarks(c) {
    var id = c._meta.id, it = CS.lib.get(id), st = it && it.state;
    paintDot(c, CS.news.known(id));
    var bar = c.querySelector('.progress');
    var share = !CS.done.has(id) && st && st.duration > 0 && st.timeOffset > 1 ? Math.min(1, st.timeOffset / st.duration) : 0;
    if (!share) { if (bar) bar.remove(); return; }
    if (!bar) { bar = h('div.progress', null, h('div')); c.appendChild(bar); }
    bar.firstChild.style.width = Math.round(share * 100) + '%';
  }

  /* The redesign (2026-12-22): the picture of the title one stands on fills the screen, with its name, where it stands and where one
     stopped; the kinds stay at the top; from the second line of posters down (.deep) the words give way to the posters, and the name goes
     up beside the kinds. «أخبار أعمالي» is a list at the right, the picture of the chosen title at its left. On the phone the picture
     and the kinds go up with the page, and the kinds stay at its top */
  function library() {
    var el = section('library'), phone = !!window.CS_ANDROID;
    var grid = h('div.grid.lib-grid');
    var chipTrack = h('div.htrack');
    var chipRow = h('div.row.group.genre-row.lib-kinds', { 'data-key': 'lib-kinds' }, h('div.hscroll', { 'data-pad': '0' }, chipTrack));
    /* the kinds inside «أكملتها» */
    var subRow = h('div.row.group.genre-row.lib-subs', { 'data-key': 'lib-subs' }), subs = {};
    var stands = h('div.lib-state'), place = h('div.lib-place'), mini = h('div.lib-mini');
    /* the phone's picture, across its top: the one behind its pages is too dark to be seen as one */
    var pic = phone ? h('img.lib-pic', { alt: '', onload: function () { pic.style.opacity = 1; }, onerror: function () { pic.style.opacity = 0; } }) : null;
    var hero = h('div.hero.lib-hero', null, [pic, h('div.hero-logo'), stands, place, h('div.hero-line'), h('p.hero-desc')]);
    if (phone) hero.onclick = function () { if (heroCard && heroCard.isConnected) heroCard.click(); };
    var legend = h('div.lib-legend', null, [h('span.lib-key', null, [h('span.card-dot.airing'), 'يعرض الآن']), h('span.lib-key', null, [h('span.card-dot.ended'), 'منتهي'])]);
    var newsBox = h('div.news-box');
    el.appendChild(topbar('library'));
    var head = h('div.lib-top', null, [chipRow, subRow, legend, mini]);
    var track = h('div.vtrack', null, phone ? [hero, head, grid, newsBox] : [grid, newsBox]);
    var box = h('div.vscroll.grid-scroll', { 'data-pad': '80' }, track);
    if (!phone) { el.appendChild(hero); el.appendChild(head); }
    el.appendChild(box);
    var items = CS.lib.libraryList(), kept = animeKept();
    var cur = LIB_KINDS.some(function (k) { return k[0] === CS.settings.libKind; }) ? CS.settings.libKind : 'all';
    var chips = {};
    var DONE_KINDS = LIB_KINDS.filter(function (k) { return k[0] === 'movie' || k[0] === 'series' || k[0] === 'anime'; });
    /* the news: what is asked and what came back of it */
    var newsAsking = false, newsFailed = false, askMore = false;
    /* ---- the picture and the words at the top ---- */
    var showHero = heroShower(hero), heroCard = null, heroWait = 0, lineNow = -1, stood = null, upAt = 0;
    function libMeta(it) {
      var m = { id: it._id, type: it.type, name: it.name, poster: it.poster }, kept = CS.cache.get('meta:' + it.type + ':' + it._id);
      if (kept) ['logo', 'background', 'description', 'releaseInfo', 'runtime', 'imdbRating', 'genres'].forEach(function (k) { if (kept[k]) m[k] = kept[k]; });
      return m;
    }
    function heroFor(c) {
      heroCard = c;
      var m = c._meta, s = CS.news.standing(CS.news.known(m.id)), at = CS.done.has(m.id) ? '' : libPlace(CS.lib.get(m.id));
      /* its logo, by its number, before its page is known; the picture's own words otherwise */
      showHero({ _meta: m.logo || !/^tt\d+$/.test(m.id) ? m : Object.assign({}, m, { logo: 'https://images.metahub.space/logo/medium/' + m.id + '/img' }) });
      var kids = function () { return s ? [s.dot ? h('span.card-dot.' + s.dot) : null, h('b', { text: s.head }), s.text ? h('span', { text: s.text }) : null].filter(Boolean) : []; };
      stands.innerHTML = ''; kids().forEach(function (k) { stands.appendChild(k); });
      place.textContent = at;
      mini.innerHTML = ''; mini.appendChild(h('span.lib-mini-name', { dir: 'auto', text: m.name || '' })); kids().slice(0, s && s.dot ? 2 : 1).forEach(function (k) { mini.appendChild(k); });
      hero.classList.toggle('full', !!(s && at));
      var wide = pic && (m.background || wideImage(m.id));
      if (wide && pic.getAttribute('src') !== wide) { pic.style.opacity = 0; pic.src = wide; }
    }
    /* below the first line the words give way. The pointer resting on a poster never moves the page under itself: only the keys and the wheel do */
    function lineOf(c) { return grid._perLine && c._at != null ? Math.floor(c._at / grid._perLine) : 0; }
    function byKey() { return !!window.event && window.event.type === 'keydown'; }
    function deepen(on) { if (!phone) el.classList.toggle('deep', on && cur !== 'news'); }
    function chosen(c) {
      if (c._newsId) { setBg(c._wide); return; }
      if (!c._meta) { if (byKey()) deepen(false); return; }
      var line = lineOf(c), far = line !== lineNow;
      if (c !== stood && byKey()) deepen(line > 0);
      stood = c;
      gridSoon(grid, c);
      clearTimeout(heroWait);
      lineNow = line;
      if (far && line > 0) heroWait = setTimeout(function () { if (CS.nav.current() === c) heroFor(c); }, 170);
      else heroFor(c);
    }
    /* the posters near the viewer only (gridWindow): a library of hundreds costs the TV no more than one of twenty */
    function layGrid(at) {
      if (!grid._metas) return;
      grid.style.paddingTop = grid.style.paddingBottom = '';
      grid._perLine = 0; grid._line = null;
      drawRange(grid, 0, Math.min(grid._metas.length, 42));
      gridWindow(grid, 0, true);
      if (at) gridWindow(grid, at, true);
      el.classList.toggle('few', !grid._perLine); /* one line of posters or less: it stands at the foot, the picture has the rest */
    }
    function toTop() {
      track._sy = 0; track.style.transform = '';
      if (phone) box.scrollTop = Math.min(box.scrollTop, hero.offsetHeight); /* the kinds stay where they are, at the top */
      deepen(false);
    }
    /* what stands under a kind: the finished ones apart, the rest by what they are */
    function finished(k) {
      return CS.done.list().map(function (d) { return CS.lib.inLibrary(d.id) ? CS.lib.get(d.id) : { _id: d.id, type: d.type, name: d.name, poster: d.poster }; })
        .filter(function (it) { return !k || libKind(it, kept) === k; });
    }
    /* the kind shown inside «أكملتها»: the one last chosen, or the first that holds something */
    function subNow() {
      var want = CS.settings.libDone, full = DONE_KINDS.map(function (k) { return k[0]; }).filter(function (k) { return finished(k).length; });
      return full.indexOf(want) >= 0 ? want : full[0] || 'movie';
    }
    function under(k) {
      if (k === 'done') return finished(subNow());
      return items.filter(function (it) { return !CS.done.has(it._id) && (k === 'all' || libKind(it, kept) === k); });
    }
    function counts() {
      var c = { news: newsList().length };
      ['all', 'movie', 'series', 'anime'].forEach(function (k) { c[k] = under(k).length; });
      c.done = finished().length;
      return c;
    }
    function idsOf(list) { return list.map(function (it) { return it._id; }).sort().join(' '); }
    /* a title was marked, unmarked, added or taken out meanwhile: it moves to its place, and the viewer stays where they were */
    function moved() {
      items = CS.lib.libraryList();
      chipRow.style.display = items.length || CS.done.list().length ? '' : 'none';
      drawChips();
      if (cur === 'news' || idsOf(under(cur)) === (grid._metas ? idsOf(grid._metas) : '')) return false;
      var on = CS.nav.top() === screen && grid.contains(CS.nav.current()), was = on ? CS.nav.current() : screen.lastFocus;
      var at = was && was._at != null && grid.contains(was) ? was._at : -1;
      drawGrid(Math.max(0, at));
      if (at < 0) return true;
      var to = Math.min(at, (grid._metas || []).length - 1);
      var next = Array.prototype.filter.call(grid.children, function (c) { return c._at === to; })[0] || grid.querySelector('.f') || chips[cur];
      if (on) CS.nav.focus(next, 'instant'); else screen.lastFocus = next;
      return true;
    }
    function drawChips() {
      var c = counts();
      LIB_KINDS.forEach(function (k) {
        var b = chips[k[0]];
        if (!b) {
          b = chips[k[0]] = h('button.chip.f' + (k[0] === 'news' ? '.chip-news' : ''), { onclick: function () { pick(k[0]); } });
          chipTrack.appendChild(b);
        }
        b.textContent = k[1];
        if (k[0] !== 'news' || c.news) { b.appendChild(document.createTextNode(' ')); b.appendChild(h('span.lib-n', { text: String(c[k[0]]) })); }
        b.classList.toggle('on', k[0] === cur);
        b.classList.toggle('dim', !c[k[0]] && k[0] !== 'all' && k[0] !== 'news');
      });
      var on = cur === 'done' && c.done > 0, now = subNow();
      el.classList.toggle('subbed', on);
      DONE_KINDS.forEach(function (k) {
        var n = finished(k[0]).length, b = subs[k[0]];
        if (!b) subRow.appendChild(b = subs[k[0]] = h('button.chip.f', { onclick: function () { pickSub(k[0]); } }));
        b.textContent = k[1] + ' ';
        b.appendChild(h('span.lib-n', { text: String(n) }));
        b.classList.toggle('on', k[0] === now);
        b.style.display = n ? '' : 'none'; /* only what holds something */
      });
    }
    function pickSub(k) {
      if (k === subNow()) return;
      CS.settings.libDone = k;
      CS.saveSettings();
      drawChips();
      drawGrid();
      CS.nav.focus(subs[k], 'instant');
    }
    /* the titles the news is about: the library's, then those marked «أكملته» that are not in it */
    function newsTitles() {
      var out = [], seen = {};
      items.forEach(function (it) { if (!seen[it._id]) { seen[it._id] = 1; out.push({ id: it._id, type: it.type, name: it.name, poster: it.poster }); } });
      CS.done.list().forEach(function (d) { if (!seen[d.id]) { seen[d.id] = 1; out.push({ id: d.id, type: d.type, name: d.name, poster: d.poster, done: true }); } });
      return out;
    }
    function newsList() {
      var now = new Date();
      return newsTitles().map(function (t) {
        var w = CS.news.words(CS.news.known(t.id), now);
        return w ? { t: t, w: w } : null;
      }).filter(Boolean);
    }
    function paintDots() {
      var any = (grid._metas || []).some(function (it) { return !!CS.news.dot(CS.news.known(it._id)); });
      Array.prototype.forEach.call(grid.querySelectorAll('.card'), function (c) { if (c._meta) paintMarks(c); });
      legend.style.display = any && cur !== 'news' && !el.classList.contains('lib-void') ? '' : 'none';
      if (heroCard && cur !== 'news' && grid._metas) heroFor(heroCard);
    }
    /* at: the poster the viewer is at, to stay there (without it: from the top) */
    function drawGrid(at) {
      grid.innerHTML = '';
      newsBox.innerHTML = '';
      grid._metas = null; heroCard = null; lineNow = -1; stood = null;
      clearTimeout(heroWait);
      if (!at) toTop();
      el.classList.toggle('news-on', cur === 'news');
      el.classList.remove('lib-void', 'few');
      if (cur === 'news') { grid.style.display = 'none'; newsBox.style.display = ''; legend.style.display = 'none'; drawNews(); return; }
      grid.style.display = ''; newsBox.style.display = 'none';
      var shown = under(cur);
      if (shown.length) { /* drawn below */ }
      else if (cur === 'done') grid.appendChild(CS.emptyState({ icon: 'flag', title: 'ما علّمت على شي إلى الحين', text: 'إذا خلصت فيلم أو مسلسل اضغط «أكملته» من صفحته، وينتقل هنا بعيد عن اللي ما أكملته.', action: { label: 'الكل', run: function () { pick('all'); } } }));
      else if (!items.length) grid.appendChild(CS.emptyState({
        icon: 'heart', title: 'مكتبتك فاضية', text: 'أي فيلم أو مسلسل تضيفه بزر «أضف لمكتبتي» من صفحته يطلع هنا' + (CS.profiles.isMain() ? '، ويتزامن مع أجهزتك.' : '. ملفك محفوظ في هذا الجهاز بس.'),
        action: { label: 'دوّر على عنوان', run: function () { CS.views.search(); } }
      }));
      else if (cur === 'all') grid.appendChild(CS.emptyState({ icon: 'check', title: 'أكملت كل اللي في مكتبتك', text: 'تلقاها في «أكملتها». وأي عمل جديد تضيفه يطلع هنا.', action: { label: 'أكملتها', run: function () { pick('done'); } } }));
      else grid.appendChild(CS.emptyState({ icon: 'heart', title: LIB_EMPTY[cur], text: 'اختر «الكل» تشوف كل مكتبتك.', action: { label: 'الكل', run: function () { pick('all'); } } }));
      if (!shown.length) {
        toTop();
        /* nothing here yet: the shelf it will stand on */
        el.classList.add('lib-void');
        grid.appendChild(h('div.lib-shelf', { 'aria-hidden': 'true' }, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(function () { return h('i'); })));
        setBg(BG_DEFAULT, true);
        paintDots();
        return;
      }
      grid._metas = shown;
      grid._make = function (it) { var c = card(libMeta(it)); paintMarks(c); return c; };
      at = Math.min(at || 0, shown.length - 1);
      layGrid(at);
      if (!grid._perLine) toTop();
      heroFor(Array.prototype.filter.call(grid.children, function (c) { return c._at === at; })[0] || grid.querySelector('.card'));
      paintDots();
    }
    /* «أخبار أعمالي»: a list down the page, by what happened (on now, coming, out lately, on a break, ended within the year) */
    function drawNews() {
      var list = newsList();
      el.classList.toggle('lib-void', !list.length);
      if (!list.length) {
        var none = !newsTitles().length;
        setBg(none ? BG_DEFAULT : wideImage(newsTitles()[0].id), true);
        newsBox.appendChild(newsAsking ? h('div.news-wait', null, CS.spinner('أجيب أخبار أعمالك…'))
          : CS.emptyState(none ? { icon: 'heart', title: 'ما عندك أعمال نتابع أخبارها', text: 'أضف مسلسل أو فيلم لمكتبتك، أو علّم عليه «أكملته» من صفحته، وتطلع أخباره هنا: موسم جديد، توقف، جزء جديد.' }
            : newsFailed ? { icon: 'retry', title: 'ما قدرت أجيب الأخبار', text: 'جرّب بعد شوي.', action: { label: 'حاول مرة ثانية', icon: 'retry', run: function () { askNews(true); } } }
              : { icon: 'check', title: 'ما فيه أخبار جديدة', text: 'كل أعمالك على حالها: لا موسم جديد ولا شي تغيّر. أي خبر يطلع هنا أول بأول.' }));
        return;
      }
      var box = h('div.news.group.vlist');
      NEWS_GROUPS.forEach(function (g) {
        var part = list.filter(function (n) { return n.w.group === g[0]; }).sort(function (a, b) { return a.w.sort - b.w.sort; });
        if (!part.length) return;
        box.appendChild(h('h3.news-head.news-head-' + g[0], { text: g[1] }));
        part.forEach(function (n) {
          var t = n.t, m = { id: t.id, type: t.type, name: t.name, poster: t.poster };
          var b = h('button.news-item.f.news-' + g[0], { onclick: function () { openMeta(m, false); } }, [
            h('div.news-pic', null, t.poster ? h('img', { src: t.poster, loading: 'lazy', alt: '', onerror: function () { this.remove(); } }) : null),
            h('div.news-words', null, [
              h('div.news-name', { text: t.name || '' }),
              h('div.news-line', null, [n.w.pill === g[1] ? null : h('span.news-pill', { text: n.w.pill }), h('span.news-text', { text: n.w.text })]),
              t.done ? h('div.news-from', { html: CS.icon('check') + '<span>من «أكملته»</span>' }) : null
            ])
          ]);
          b._newsId = t.id;
          b._wide = (CS.cache.get('meta:' + t.type + ':' + t.id) || {}).background || wideImage(t.id);
          box.appendChild(b);
        });
      });
      newsBox.appendChild(box);
      if (!newsBox.contains(CS.nav.current())) setBg(box.querySelector('.f')._wide, true);
    }
    /* the news came in: the dots, the count and, when it is shown, the list (the focus stays on the same title) */
    function newsCame() {
      if (!el.isConnected) return;
      drawChips();
      if (cur !== 'news') { paintDots(); return; }
      var was = CS.nav.current(), wasId = was && was._newsId, inList = newsBox.contains(was);
      newsBox.innerHTML = '';
      drawNews();
      if (inList && CS.nav.top() === screen) {
        var again = wasId && Array.prototype.filter.call(newsBox.querySelectorAll('.news-item'), function (b) { return b._newsId === wasId; })[0];
        CS.nav.focus(again || newsBox.querySelector('.f') || chips.news, 'instant');
      }
    }
    /* asked when the library opens: the shows first (their dots are on screen), then the films and «أكملته» */
    function askNews(again) {
      if (newsAsking) { askMore = true; return; }
      var ts = newsTitles();
      var ids = ts.filter(function (t) { return t.type !== 'movie' && !t.done; }).concat(ts.filter(function (t) { return t.type === 'movie' || t.done; })).map(function (t) { return t.id; });
      newsAsking = true; newsFailed = false;
      if (cur === 'news' && (again || el.classList.contains('lib-void'))) newsCame(); /* «أجيب أخبار أعمالك» while it is asked, not «ما فيه أخبار» */
      CS.news.ask(ids, newsCame).then(function (r) {
        newsAsking = false;
        newsFailed = r.asked > 0 && r.failed === r.asked;
        newsCame();
        if (askMore) { askMore = false; askNews(); }
      });
    }
    function pick(k) {
      if (k === cur) return;
      cur = k;
      CS.settings.libKind = k;
      CS.saveSettings();
      drawChips();
      drawGrid();
      if (chips[k]) CS.nav.focus(chips[k], 'instant');
      chipInView();
    }
    /* the phone's kinds are wider than it: the chosen one is brought in whole */
    function chipInView() {
      var row = chipTrack.parentNode, b = chips[cur];
      if (!phone || !b) return;
      var r = row.getBoundingClientRect(), c = b.getBoundingClientRect();
      if (c.left < r.left + 16) row.scrollLeft += c.left - r.left - 16;
      else if (c.right > r.right - 16) row.scrollLeft += c.right - r.right + 16;
    }
    chipRow.style.display = items.length || CS.done.list().length ? '' : 'none';
    drawChips();
    drawGrid();
    var screen = { name: 'library', el: el, tab: 2, defaultFocus: function () { return (cur === 'news' ? newsBox : grid).querySelector('.f') || chips[cur] || el.querySelector('.tab.on'); },
      focusChanged: chosen,
      /* up from a line to the one over it, even while the page is still gliding: the kinds at the top are near then, and took the focus */
      keys: function (e) {
        var c = CS.nav.current();
        if (e.keyCode !== CS.KEY.UP || !c || c.parentNode !== grid || !lineOf(c)) return false;
        if (e.repeat && Date.now() - upAt < 120) return true;
        upAt = Date.now();
        var to = c._at - grid._perLine, find = function () { return Array.prototype.filter.call(grid.children, function (x) { return x._at === to; })[0]; };
        if (!find()) gridWindow(grid, c._at, true);
        if (!find()) return false;
        CS.nav.focus(find());
        return true;
      },
      /* back from a title's page: it may have been watched or marked meanwhile */
      shown: function () { if (!moved() && cur !== 'news' && grid._metas) paintDots(); },
      destroy: function () { window.removeEventListener('resize', turned); clearTimeout(heroWait); } };
    var turned = function () { if (phone && grid._metas && grid._perLine) layGrid(Math.round(box.scrollTop / grid._lineH) * grid._perLine); };
    window.addEventListener('resize', turned);
    followGrid(grid, box);
    followWheel(screen, function () { return cur === 'news' ? null : grid; });
    var calm = screen.slid;
    screen.slid = function (b, axis) { calm(b, axis); if (axis === 'y') deepen((track._sy || 0) < -8); };
    CS.nav.push(screen);
    layGrid(); /* on the page now, so its lines can be counted */
    chipInView();
    if (heroCard && !heroCard.isConnected) heroFor(grid.querySelector('.card'));
    askNews();
    /* «أكملته» from another device: the news is about those too */
    CS.done.sync().then(function (changed) { if (changed && el.isConnected) { moved(); askNews(); newsCame(); } });
    /* the Cinemeta titles not known yet: asked a few at a time; the counts (and the grid, when it would change) follow */
    var ask = items.concat(finished().filter(function (it) { return !CS.lib.inLibrary(it._id); })).filter(function (it) { return /^tt\d{5,10}$/.test(it._id) && kept[it._id] == null; });
    if (!ask.length || !CS.config.hubUrl) return;
    var changed = false;
    CS.pool(ask, 4, function (it) {
      return CS.fetchJson(CS.config.hubUrl + '/cat/kind/' + it._id + '.json', { timeout: 9000 }).then(function (r) {
        if (!r || !r.known) return;
        var was = libKind(it, kept);
        kept[it._id] = r.anime ? 1 : 0;
        if (libKind(it, kept) !== was) changed = true;
      }, function () { /* asked again next time */ });
    }).then(function () {
      try { localStorage.setItem(ANIME_KEY, JSON.stringify(kept)); } catch (e) { /* asked again next time */ }
      if (!el.isConnected) return;
      drawChips();
      if (changed && cur !== 'all' && cur !== 'news') {
        var onGrid = grid.contains(CS.nav.current());
        drawGrid();
        if (onGrid && CS.nav.top() === screen) CS.nav.focus(grid.querySelector('.f') || chips[cur], 'instant');
      }
    });
  }

  /* =============== downloads (the phone) =============== */
  function downloads() {
    var el = section('downloads');
    var room = h('div.dl-room', { 'aria-hidden': 'true' }, h('i')), said = h('p.dl-said');
    var space = h('div.dl-space', null, [said, room]);
    var list = h('div.dl-list');
    el.appendChild(topbar('downloads'));
    el.appendChild(h('div.vscroll.grid-scroll', { 'data-pad': '80' }, h('div.vtrack', null, [space, list])));
    var rows = {}, shape = null;

    function askRemove(d) {
      var running = d.state !== 'done' && d.state !== 'failed', got = d.state === 'done' ? d.total : d.done;
      var v = d.info.video, ep = d.info.type === 'series' && v.season != null ? CS.epLabel(v.season, v.episode) : '';
      var pic = d.poster || d.info.poster;
      var box = h('section.screen.confirm.dl-confirm', null, h('div.confirm-box', null, [
        pic ? h('img.dl-ask-pic', { src: pic, alt: '', onerror: function () { this.remove(); } }) : null,
        h('p', { text: running ? 'توقّف التحميل؟' : d.state === 'failed' ? 'تشيله من القائمة؟' : 'تحذفه من جوالك؟' }),
        h('div.dl-ask-name', { dir: 'auto', text: d.info.name }),
        ep ? h('div.dl-ask-ep', { text: ep }) : null,
        h('p.confirm-note', { text: running ? 'ينحذف اللي نزل منه' + (got ? ' (' + CS.downloads.size(got) + ').' : '.')
          : d.state === 'failed' ? 'تقدر تحمّله مرة ثانية من صفحته.' : (got ? 'ترجع ' + CS.downloads.size(got) + ' لجوالك' : 'ترجع مساحته لجوالك') + '، وتقدر تحمّله مرة ثانية.' }),
        h('div.confirm-btns.group', null, [
          h('button.btn.primary.f', { onclick: function () { CS.downloads.remove(d); CS.nav.pop(); } }, running ? 'وقّف واحذف' : d.state === 'failed' ? 'شيله' : 'احذف'),
          h('button.btn.f', { onclick: function () { CS.nav.pop(); } }, 'إلغاء')
        ])
      ]));
      CS.nav.push({ name: 'confirm', modal: true, el: box, defaultFocus: function () { return box.querySelectorAll('.f')[1]; } });
    }

    /* a download that failed: the links of its title are asked for again (the old one has often expired) */
    function chooseAgain(d) {
      var i = d.info;
      CS.addons.meta(i.type, i.metaId).then(function (m) {
        if (CS.nav.top() && CS.nav.top().el === el) streams(m, i.video, { download: true });
      }, function () { CS.toast('ما قدرنا نفتح المصادر — تأكد من الإنترنت', 5000, 'error'); });
    }

    /* a download on its way: the eye's iris filling up around the pupil (brand/BRAND.md), in the play button's place */
    var RING = 2 * Math.PI * 31;
    /* stopped for now (no Wi-Fi): the pupil is two bars */
    var PUPIL = { waiting: 'M-10 -14 H-3 V14 H-10 Z M3 -14 H10 V14 H3 Z' };
    function ringFor(state) {
      return h('span.dl-ring', { html: '<svg viewBox="-40 -40 80 80" aria-hidden="true"><circle class="dl-ring-track" r="31"/>' +
        '<circle class="dl-ring-fill" r="31" transform="rotate(-90)" stroke-dasharray="0 ' + RING.toFixed(1) + '"/>' +
        '<path class="dl-ring-pupil" d="' + (PUPIL[state] || 'M-9 -14 Q-9 -17 -6.4 -15.6 L13.2 -2.4 Q15.6 0 13.2 2.4 L-6.4 15.6 Q-9 17 -9 14 Z') + '"/></svg>' });
    }
    function rowFor(d) {
      var status = h('div.dl-status');
      var ring = d.state === 'done' || d.state === 'failed' ? null : ringFor(d.state);
      var v = d.info.video;
      var line = d.info.type === 'series' && v.season != null ? CS.epLabel(v.season, v.episode) : '';
      var row = h('div.dl-row.group.' + d.state, null, [
        h('button.dl-main.f', { onclick: function () {
          var now = CS.downloads.byId(d.id);
          if (!now) return;
          if (now.state === 'done') CS.player.playDownload(now);
          else if (now.state === 'failed') chooseAgain(now);
        } }, [
          ring || h('span.dl-go' + (d.state === 'done' ? '' : '.dl-again'), { html: CS.icon(d.state === 'done' ? 'play' : 'retry') }),
          h('div.dl-text', null, [
            line ? h('div.dl-ep', null, [h('span', { text: line }), v.title ? h('span.dl-ep-name', { dir: 'auto', text: v.title }) : null]) : null,
            status
          ])
        ]),
        h('button.dl-del.f', { 'aria-label': d.state === 'done' ? 'حذف' : 'وقّف واحذف', html: CS.icon('close'), onclick: function () { askRemove(CS.downloads.byId(d.id) || d); } })
      ]);
      row._paint = function (now) {
        status.textContent = CS.downloads.statusText(now).replace(/ · /g, ' \u200f· '); /* «Wi-Fi» before a dot does not turn what follows round */
        var arc = ring && ring.querySelector('.dl-ring-fill');
        if (arc) arc.setAttribute('stroke-dasharray', (CS.downloads.share(now) * RING).toFixed(1) + ' ' + RING.toFixed(1));
      };
      return row;
    }

    /* a title once, with its downloads under it */
    function groupFor(list) {
      var d = list[0], pic = d.poster || d.info.poster, n = list.length;
      var count = d.info.type !== 'series' ? '' : n === 1 ? 'حلقة واحدة' : n === 2 ? 'حلقتان' : n <= 10 ? n + ' حلقات' : n + ' حلقة';
      /* a film is one thing: its state and buttons stand under its name, beside its poster */
      if (d.info.type !== 'series' && n === 1) {
        rows[d.id] = rowFor(d);
        return h('div.dl-group.dl-film', null, [
          h('div.dl-poster', null, pic ? h('img', { src: pic, alt: '', onerror: function () { this.remove(); } }) : null),
          h('div.dl-title', null, [h('div.dl-name', { text: d.info.name }), rows[d.id]])
        ]);
      }
      return h('div.dl-group', null, [
        h('div.dl-head', null, [
          h('div.dl-poster', null, pic ? h('img', { src: pic, alt: '', onerror: function () { this.remove(); } }) : null),
          h('div.dl-title', null, [h('div.dl-name', { text: d.info.name }), count ? h('div.dl-count', { text: count }) : null])
        ])
      ].concat(list.map(function (x) { rows[x.id] = rowFor(x); return rows[x.id]; })));
    }

    function draw() {
      var all = CS.downloads.list();
      var now = all.map(function (d) { return d.id + ':' + d.state + ':' + (d.poster ? 1 : 0); }).join();
      if (now !== shape) {
        shape = now;
        rows = {};
        list.innerHTML = '';
        if (!all.length) list.appendChild(CS.emptyState({
          icon: 'down', title: 'ما عندك تحميلات',
          text: 'افتح فيلم أو مسلسل واضغط «تحميل» جنب «أضف لمكتبتي»، ويطلع هنا تشوفه حتى بدون إنترنت.',
          action: { label: 'دوّر على عنوان', run: function () { CS.views.search(); } }
        }));
        var groups = [];
        all.forEach(function (d) {
          var last = groups[groups.length - 1];
          if (last && last[0].info.metaId === d.info.metaId) last.push(d); else groups.push([d]);
        });
        groups.forEach(function (g) { list.appendChild(groupFor(g)); });
        if (CS.nav.top() && CS.nav.top().el === el) CS.nav.refocus();
      }
      all.forEach(function (d) { rows[d.id]._paint(d); });
      var free = CS.downloads.free(), used = CS.downloads.used();
      /* how much of the phone's room the downloads take; the words turn to a warning when an episode would no longer fit */
      room.firstChild.style.transform = 'scaleX(' + (used + free ? Math.max(used ? .01 : 0, used / (used + free)) : 0).toFixed(3) + ')';
      space.classList.toggle('low', free > 0 && free < 1073741824);
      room.classList.toggle('hidden', !all.length);
      said.textContent = [used ? 'التحميلات ' + CS.downloads.size(used) : '', free ? 'المتاح في جوالك ' + CS.downloads.size(free) : ''].filter(Boolean).join(' · ');
    }

    var stop = CS.downloads.onChange(draw);
    draw();
    CS.nav.push({
      name: 'downloads', el: el, tab: 3, shown: draw, destroy: stop,
      defaultFocus: function () { return list.querySelector('.f') || el.querySelector('.tab.on'); }
    });
    setBg(BG_DEFAULT, true);
  }

  /* =============== profiles: who is watching =============== */
  /* the profile's colour and first letter, or the character picture picked for it (the letter shows if it fails) */
  function avatar(p) {
    var a = h('span.pf-avatar', { style: { background: CS.profiles.color(p) }, text: Array.from(CS.profiles.name(p))[0] || '؟' });
    setFace(a, CS.profiles.image(p));
    return a;
  }
  function setFace(a, url) {
    var old = a.querySelector('img');
    if (old) old.remove();
    a.classList.toggle('pf-img', !!url);
    if (!url) return;
    var im = h('img', { src: url, alt: '', decoding: 'async' });
    im.onerror = function () { im.remove(); a.classList.remove('pf-img'); };
    a.appendChild(im);
  }

  /* ---------- character pictures for a profile ----------
     Anime characters from AniList, series characters (the actor in the role) from TVmaze. Both are free, need no key and
     answer the TV directly. Answers are kept for the session; the popular ones for a week. */
  var faceMemo = {};
  var FAMOUS_SHOWS = ['Breaking Bad', 'Game of Thrones', 'Stranger Things', 'Peaky Blinders', 'La Casa de Papel', 'The Boys'];
  function memo(key, days, make) {
    if (faceMemo[key]) return faceMemo[key];
    var kept = days ? CS.cache.get('face:' + key, days * 864e5) : null;
    if (kept) return (faceMemo[key] = Promise.resolve(kept));
    faceMemo[key] = make().then(function (v) {
      if (days && v && v.length) CS.cache.set('face:' + key, v);
      return v;
    }, function (e) { delete faceMemo[key]; CS.log('character pictures not read', key, e.message); return []; });
    return faceMemo[key];
  }
  function anilist(search) {
    var q = search ? 'query($s:String){Page(perPage:40){characters(search:$s,sort:FAVOURITES_DESC){name{full} image{large}}}}'
      : '{Page(perPage:40){characters(sort:FAVOURITES_DESC){name{full} image{large}}}}';
    return memo('al:' + (search || ''), search ? 0 : 7, function () {
      return CS.fetchJson('https://graphql.anilist.co', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ query: q, variables: search ? { s: search } : {} }), timeout: 12000 })
        .then(function (r) {
          return ((r && r.data && r.data.Page && r.data.Page.characters) || []).map(function (c) {
            return { name: c.name && c.name.full || '', img: c.image && c.image.large || '' };
          }).filter(function (c) { return CS.profiles.goodImage(c.img) && !/\/default\.(jpg|png)$/.test(c.img); });
        });
    });
  }
  function tvCast(cast) {
    var seen = {};
    return (cast || []).map(function (c) {
      var img = c.character && c.character.image && c.character.image.medium || c.person && c.person.image && c.person.image.medium || '';
      return { name: c.character && c.character.name || '', img: img };
    }).filter(function (c) { if (!CS.profiles.goodImage(c.img) || seen[c.img]) return false; seen[c.img] = 1; return true; }).slice(0, 24);
  }
  /* {name, faces} of a series found by its name, or by its IMDb id (the titles watched) */
  function tvShow(how, key) {
    return memo('tv:' + how + ':' + key, how === 'q' ? 7 : 30, function () {
      var u = how === 'q' ? 'https://api.tvmaze.com/singlesearch/shows?embed=cast&q=' + encodeURIComponent(key)
        : 'https://api.tvmaze.com/lookup/shows?imdb=' + encodeURIComponent(key);
      return CS.fetchJson(u, { timeout: 12000 }).then(function (s) {
        if (!s || !s.id) return [];
        var cast = s._embedded && s._embedded.cast;
        var got = cast ? Promise.resolve(cast) : CS.fetchJson('https://api.tvmaze.com/shows/' + s.id + '/cast', { timeout: 12000 });
        return got.then(function (c) { var f = tvCast(c); return f.length ? [{ name: s.name, faces: f }] : []; });
      });
    }).then(function (v) { return v[0] || null; });
  }
  function tvSearch(q) {
    return memo('tvs:' + q, 0, function () {
      /* TVmaze matches loosely ("gojo" finds "Sky Rojo"): only series whose name holds what was typed */
      var want = q.toLowerCase();
      return CS.fetchJson('https://api.tvmaze.com/search/shows?q=' + encodeURIComponent(q), { timeout: 12000 }).then(function (list) {
        return (list || []).filter(function (x) { return x.show && String(x.show.name || '').toLowerCase().indexOf(want) >= 0; })
          .slice(0, 3).map(function (x) { return x.show.id; });
      });
    }).then(function (ids) {
      return Promise.all(ids.map(function (id) {
        return memo('tvid:' + id, 30, function () {
          return CS.fetchJson('https://api.tvmaze.com/shows/' + id + '?embed=cast', { timeout: 12000 }).then(function (s) {
            var f = tvCast(s && s._embedded && s._embedded.cast);
            return f.length ? [{ name: s.name, faces: f }] : [];
          });
        }).then(function (v) { return v[0] || null; });
      }));
    });
  }

  /* p: the profile being edited (null: a new one); now: {color, img, name}; done({color, img}) */
  function facePicker(now, done) {
    var el = h('section.screen.face-picker');
    var input = h('input.search-input.f', { type: 'text', placeholder: 'ابحث عن شخصية أو مسلسل… مثل Levi أو Breaking Bad', autocomplete: 'off' });
    var track = h('div.vtrack');
    var rows = h('div.rows.vscroll.face-rows', { 'data-pad': '60' }, track);
    el.appendChild(h('div.face-head', null, [h('h1.pf-title', { text: 'اختر صورة' + (now.name ? ' لـ «' + now.name + '»' : '') }), h('div.face-search', null, [input])]));
    el.appendChild(rows);
    var alive = true, timer = 0, last = null;
    /* a dirty word here locks the app too */
    var guard = searchGuard({ input: input, track: track });

    function pick(o) { done(o); CS.nav.pop(); }
    function tile(f) {
      var on = now.img === f.img;
      var a = h('span.pf-avatar');
      setFace(a, f.img);
      var b = h('button.pf-tile.face-tile.f' + (on ? '.on' : ''), { onclick: function () { pick({ color: now.color, img: f.img }); } }, [
        h('span.pf-pic', null, a), h('span.pf-name', { dir: 'auto', text: f.name })
      ]);
      return b;
    }
    function row(title, kids, key) {
      return h('div.row.group.face-row', { 'data-key': key }, [
        h('h2.row-title', { dir: 'auto', text: title }),
        h('div.hscroll', { 'data-pad': '60' }, h('div.htrack', null, kids))
      ]);
    }
    function colours() {
      var letter = Array.from(now.name || '')[0] || '؟';
      return row('بدون صورة: لون وحرف', CS.profiles.COLORS.map(function (c, i) {
        return h('button.pf-tile.face-tile.f' + (!now.img && now.color === i ? '.on' : ''), { 'aria-label': 'لون ' + (i + 1), onclick: function () { pick({ color: i, img: '' }); } },
          h('span.pf-pic', null, h('span.pf-avatar', { style: { background: c }, text: letter })));
      }), 'colours');
    }
    /* a row that fills in when its answer comes; nothing at all when it brings nothing */
    function later(key, title, p) {
      /* empty places of the pictures' own size, so nothing moves when they come */
      var r = row(title || 'نجيب الصور…', [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function () { return h('div.face-tile.face-wait', { 'aria-hidden': 'true' }, h('span.pf-pic.skeleton')); }), key);
      track.appendChild(r);
      p.then(function (v) {
        if (!alive || !r.isConnected) return;
        var faces = v && (v.faces || v);
        if (!faces || !faces.length) { r.remove(); return; }
        if (title === null) r.querySelector('.row-title').textContent = v.name || '';
        var tr = r.querySelector('.htrack');
        tr.innerHTML = '';
        faces.forEach(function (f) { tr.appendChild(tile(f)); });
        CS.nav.refocus();
      });
    }
    function watched() {
      var seen = {}, out = [];
      CS.lib.continueWatching().concat(CS.lib.libraryList()).forEach(function (it) {
        if (it.type === 'series' && /^tt\d+$/.test(it._id) && !seen[it._id] && out.length < 4) { seen[it._id] = 1; out.push(it._id); }
      });
      return out;
    }
    function startingRows() {
      track.appendChild(colours());
      watched().forEach(function (id) { later('w' + id, null, tvShow('imdb', id)); });
      later('anime', 'أنمي مشهور', anilist(''));
      FAMOUS_SHOWS.forEach(function (n) { later('f' + n, null, tvShow('q', n)); });
    }
    function run(sent) {
      if (guard.stop(sent === true)) { last = null; return; }
      var q = input.value.trim();
      if (q === last) return;
      last = q;
      track.innerHTML = '';
      if (q.length < 2) { startingRows(); return; }
      var anime = anilist(q), shows = tvSearch(q).catch(function () { return []; });
      later('sa', 'أنمي', anime);
      shows.then(function (list) {
        if (!alive || last !== q) return;
        list.forEach(function (s, i) { if (s) later('ss' + i, null, Promise.resolve(s)); });
      });
      /* every answer came back empty: say it, instead of an empty screen */
      Promise.all([anime, shows]).then(function () {
        setTimeout(function () {
          if (alive && last === q && !track.querySelector('.row')) track.appendChild(CS.emptyState({ icon: 'search', title: 'ما لقينا صور باسم «' + q + '»', text: 'جرّب الاسم بالإنجليزي، مثل «Gojo» أو «Dexter».' }));
        }, 50);
      });
    }
    input.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(run, 700); });
    input.addEventListener('keydown', function (e) { if (e.keyCode === 13) { clearTimeout(timer); run(true); input.blur(); } });
    input.addEventListener('blur', function () { if (!guard.locked() && CS.guard.check(input.value)) { clearTimeout(timer); run(true); } });
    run();
    CS.nav.push({ name: 'face-picker', modal: true, el: el, destroy: function () { alive = false; clearTimeout(timer); },
      defaultFocus: function () { return el.querySelector('.face-tile.on') || el.querySelector('.face-tile'); } });
  }
  /* four digits (o.len: another count), by the remote (the pad on screen, or its number keys), the keyboard, or touch.
     o: {title, note, check(pin) -> null when done (the pad closes) | {title?, msg?, bad?} to stay and start again, forgot?} */
  function pinPad(o) {
    var digits = '', busy = false, LEN = o.len || 4, slots = [];
    for (var si = 0; si < LEN; si++) slots.push(si);
    var titleEl = h('h1.pf-title', { text: o.title });
    var secret = LEN === 4, eye = CS.doorEye(); /* a PIN, not a room's number: the eye does not look */
    var dots = h('div.pin-dots', { dir: 'ltr' }, slots.map(function () { return h('span.pin-dot'); }));
    var msg = h('p.pin-msg', { text: o.note || ' ' });
    function paint() { Array.prototype.forEach.call(dots.children, function (d, i) { d.classList.toggle('on', i < digits.length); }); }
    function press(k) {
      if (busy) return;
      if (k === 'del') { digits = digits.slice(0, -1); paint(); return; }
      if (digits.length >= LEN) return;
      digits += k;
      paint();
      if (digits.length < LEN) return;
      busy = true;
      setTimeout(function () {
        busy = false;
        var r = o.check(digits);
        if (!r) { CS.nav.pop(); return; }
        if (r.title) titleEl.textContent = r.title;
        msg.textContent = r.msg || o.note || ' ';
        msg.classList.toggle('bad', !!r.bad);
        dots.classList.toggle('bad', !!r.bad);
        digits = '';
        paint();
        if (r.bad) wrong();
      }, 150);
    }
    /* wrong: the dots shake, and the eye opens for a moment to see who it is */
    function wrong() {
      dots.classList.remove('shake');
      void dots.offsetWidth;
      dots.classList.add('shake');
      /* asked for less movement: the eye stays shut, not a sudden flash */
      if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if (!secret) return;
      eye.classList.remove('shut');
      setTimeout(function () { eye.classList.add('shut'); }, 620);
    }
    var label = { cancel: 'إلغاء',
      del: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5.5h10.5v13H9L3 12z"/><path d="M11.8 9.4l5 5.2M16.8 9.4l-5 5.2"/></svg>' };
    var pad = h('div.pin-pad', { dir: 'ltr' }, [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['cancel', '0', 'del']].map(function (row) {
      return h('div.pin-row.group', null, row.map(function (k) {
        return h('button.pin-key.f' + (label[k] ? '.pin-' + k : ''), { 'aria-label': k === 'del' ? 'امسح رقم' : null, html: k === 'del' ? label.del : null, onclick: function () { if (k === 'cancel') CS.nav.pop(); else press(k); } }, k === 'del' ? null : label[k] || k);
      }));
    }));
    var modal = doorOver('pin-door', [eye, h('div.pin-box', null, [titleEl, dots, msg, pad,
      o.extra ? h('div.door-btns.group', null, o.extra) : null,
      o.forgot ? h('div.door-btns.group', null, h('button.btn.pin-forgot.f', { onclick: function () { CS.nav.pop(); o.forgot(); } }, 'نسيت الرمز')) : null])]);
    if (secret) setTimeout(function () { eye.classList.add('shut'); }, 180);
    CS.nav.push({
      name: 'pin', modal: true, el: modal,
      keys: function (e) {
        var k = e.keyCode;
        if (k >= 48 && k <= 57) { press(String(k - 48)); return true; }
        if (k >= 96 && k <= 105) { press(String(k - 96)); return true; }
        if (k === 8) { press('del'); return true; }
        return false;
      },
      defaultFocus: function () { return pad.querySelector('.pin-key'); }
    });
  }

  /* =============== «مشاهدة مع صديق» (together.js): open a room, join one, see who is in it =============== */
  var ROOM_KIND = { tv: 'التلفزيون', pc: 'الكمبيوتر', phone: 'الجوال', web: 'المتصفح' };
  /* the top bar's button says whether this app is in a room, on every screen, as it changes */
  if (CS.together) CS.together.onChange(function () {
    var on = !!CS.together.status();
    Array.prototype.forEach.call(document.querySelectorAll('.tab-room'), function (b) {
      if (b.classList.contains('in-room') === on) return;
      b.classList.toggle('in-room', on);
      CS.setIcon(b, 'people', on ? 'في غرفة' : 'مع صديق');
    });
  });
  /* how a friend is doing, as the leader sees it */
  /* what is said small under a friend's name: how fast his ⚡ brings the video (a PC says it), and his copy of the app when it is
     older than this one (the owner, 2026-11-22: «خويي يقطع عنده»: is it his line, or an old copy without ⚡?) */
  function roomNet(r) {
    if (!r) return [];
    var bits = [];
    if (r.mbps != null) bits.push('النت عنده ' + Math.round(r.mbps) + ' ميجابت');
    if (r.ver && window.CS_NEWER && window.CS_NEWER(CS.version, r.ver)) bits.push('نسخته قديمة ' + r.ver + '، خله يحدّث');
    return bits;
  }
  var FRIEND_SAYS = { idle: 'ينتظر', loading: 'يجهّز نفس الملف…', ready: 'جاهز', playing: 'يتابع معك', stalled: 'النت عنده يحمّل…', failed: 'ما قدر يشغّل نفس الملف', off: 'طلع من الحلقة' };
  /* a friend on his own copy (together.js «مزامنة المصدر»), and one filling up after running dry */
  function friendSays(r) {
    if (!r) return 'دخل';
    if (r.phase === 'loading' && r.why === 'filling') return 'يحمّل كفاية عشان ما يقطع…';
    if (r.own && r.phase === 'loading') return 'يجهّز نسخته…';
    if (r.phase === 'failed' && r.why === 'noown') return 'ما لقى مصدر جاهز عنده';
    return FRIEND_SAYS[r.phase] || '';
  }
  var ROOM_RES = { 0: 'أي دقة', 2160: '4K', 1080: '1080p', 720: '720p' };
  /* a copy's resolution and size, left to right among Arabic words */
  function copyWords(o) { return '\u2066' + [o.res ? (o.res === 2160 ? '4K' : o.res + 'p') : '', o.gb ? o.gb + ' GB' : ''].filter(Boolean).join(' · ') + '\u2069'; }
  /* the copy a friend on his own plays, under his name: its resolution, size, and what it needs against his line */
  function ownLine(r) {
    var o = r && r.own;
    if (!o) return null;
    return h('p.room-dim', { text: 'نسخته: ' + (o.res || o.gb ? copyWords(o) : 'تناسبه') + (o.need && o.line ? '، تحتاج ' + Math.round(o.need) + ' من ' + Math.round(o.line) + ' ميجابت عنده' : '') });
  }
  /* how this friend's own player is doing */
  var ME_SAYS = { idle: 'ننتظر صاحب الغرفة يشغّل', loading: 'نجهّز نفس ملفه…', ready: 'جاهز — ننتظره', playing: 'تتابع معه', stalled: 'النت عندك يحمّل… ينتظرك', off: 'طلعت من الحلقة' };
  /* everyone in the room is an eye (the redesign, 2026-12-22): crimson while watching, its iris turning while his video loads, bone
     while he waits, shut when he is out of it or his place is empty */
  var EYE_OF = { loading: 'turn', stalled: 'turn', playing: 'live', failed: 'shut.failed', off: 'shut' };
  var EYE_SHUT = '<svg viewBox="-106 -50 212 100" aria-hidden="true"><path d="M-100 -4 Q0 54 100 -4 M-58 15 L-69 35 M0 25 L0 47 M58 15 L69 35" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/></svg>';
  function roomEye(look, moved) {
    return h('div.room-eye.' + look + (moved ? '.moved' : ''), { html: /^shut/.test(look) ? EYE_SHUT : CS.eyeSvg({ spin: look === 'turn' }) });
  }
  /* the room, a page of its own over the one it was opened from: what is on (its picture and name), everyone in the room side by
     side in front of it, and what can be done. No room yet: two eyes, one of them shut, and the two ways in */
  function together() {
    var T = CS.together, SEATS = 6; /* as many as the hub lets in (room.js) */
    var pic = h('div.room-pic'), page = h('div.room-page');
    var el = h('section.screen.room-screen', null, [pic, h('div.room-shade'), page]);
    var busy = false, err = '', off = null, seen = {};
    var typing = null;            /* the number being typed, null when it is not */
    var note = '', bad = false;   /* the words under it */
    var looks = {}, met = {}, away = []; /* each eye as last drawn; the friends met here; those who dropped off, their place kept */
    var nameFor = '', nameEl = null, picFor = '';
    addBack(el);
    /* data-k: a button's own name, so the focus finds it again when the page is drawn again */
    function btn(k, label, primary, act) { return h('button.btn' + (primary ? '.primary' : '') + '.f', { 'data-k': k, onclick: act }, label); }
    function choice(k, label, value, act) { return h('button.btn.room-choice.f', { 'data-k': k, onclick: act }, [h('span', { text: label }), h('b', { text: value })]); }
    function close() { CS.nav.pop(); }
    /* a friend whose source cannot be chosen: why, instead of nothing. He gets three seconds to say who he is first */
    function noChoice(id) {
      var t = Date.now();
      if (!seen[id]) { seen[id] = t; setTimeout(function () { if (el.isConnected) draw(); }, 3100); }
      if (t - seen[id] < 3000) return null;
      return h('p.room-dim', { text: CS.together.friendQuiet(id) === 'old'
        ? 'عشان تختار له المصدر لازم يحدّث كرمزن عنده'
        : 'اختيار المصدر يطلع أول ما يشتغل عنده الفيديو، أو إذا حدّث كرمزن' });
    }
    function adjText() {
      var a = +CS.settings.togetherAdjust || 0;
      return a ? (a > 0 ? 'قدّامه ' : 'وراه ') + (Math.abs(a) / 1000).toFixed(2) + ' ث' : 'بنفس توقيته';
    }
    function adjust(by) {
      return function () {
        CS.settings.togetherAdjust = Math.max(-1000, Math.min(1000, (+CS.settings.togetherAdjust || 0) + by));
        CS.saveSettings();
        draw();
      };
    }

    /* ---------- the number, typed on the page itself: the remote's arrows or its digits, the keyboard, or a finger ---------- */
    function askCode() { typing = ''; note = ''; bad = false; err = ''; draw('n1'); }
    function endCode() { typing = null; draw('join'); }
    function press(k) {
      if (busy || typing == null) return;
      if (k === 'del') typing = typing.slice(0, -1);
      else if (typing.length < 6) typing += k;
      note = '';
      bad = false;
      if (typing.length === 6) {
        busy = true;
        note = 'ندخل الغرفة…';
        T.join(typing).then(function () { busy = false; CS.toast('دخلت الغرفة'); }, function (e) {
          busy = false;
          typing = typing == null ? null : '';
          bad = true;
          note = e && e.noRoom ? 'ما فيه غرفة بهالرقم — تأكد منه وجرّب مرة ثانية' : 'ما قدرنا ندخل الغرفة — تأكد من الإنترنت';
          if (el.isConnected && typing != null) paintCode(); else CS.toast(note, 6000, 'error');
        });
      }
      paintCode();
    }
    function paintCode() {
      var box = page.querySelector('.room-slots'), say = page.querySelector('.room-say');
      if (!box) return;
      box.classList.toggle('bad', bad);
      Array.prototype.forEach.call(box.children, function (s, i) { s.textContent = typing.charAt(i); s.classList.toggle('on', i < typing.length); s.classList.toggle('next', i === typing.length); });
      say.textContent = note || 'الرقم اللي عند صاحبك: ستة أرقام';
      say.classList.toggle('room-bad', bad);
    }
    function codeView() {
      var LABEL = { del: '⌫', cancel: 'إلغاء' }, slots = [];
      for (var i = 0; i < 6; i++) slots.push(h('span.room-slot'));
      return [
        h('div.room-head', null, [h('h1', { text: 'اكتب رقم الغرفة' }), h('div.room-slots', { dir: 'ltr' }, slots), h('p.room-say')]),
        h('div.room-keys', { dir: 'ltr' }, [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['cancel', '0', 'del']].map(function (row) {
          return h('div.room-keyrow.group', null, row.map(function (k) {
            return h('button.room-key.f' + (LABEL[k] ? '.room-key-' + k : ''), { 'data-k': 'n' + k, 'aria-label': k === 'del' ? 'امسح آخر رقم' : null, onclick: function () { if (k === 'cancel') endCode(); else press(k); } }, LABEL[k] || k);
          }));
        }))
      ];
    }

    /* ---------- everyone in the room ---------- */
    function seat(id, look, name, says, more) {
      var was = looks[id], moved = was !== look;
      looks[id] = look;
      return h('div.room-seat', null, [roomEye(look, moved), h('div.room-name', { text: name, title: name }),
        says ? h('p.room-state' + (/failed/.test(look) ? '.room-bad' : ''), { text: says }) : null].concat(more || []));
    }
    function dim(bits) { bits = bits.filter(Boolean); return bits.length ? h('p.room-dim', { text: bits.join(' · ') }) : null; }
    function from(m) { return m && m.kind ? 'من ' + (ROOM_KIND[m.kind] || 'جهازه') : ''; }
    /* a friend whose line dropped keeps his place, his eye shut, until he is back. He comes back under a new id: known by his device
       (the leader has it from his reports), or by his name and device's kind */
    function keepPlaces(st, friends) {
      var here = {}, fresh = [];
      friends.forEach(function (m) {
        here[m.id] = 1;
        if (!met[m.id]) { met[m.id] = { m: m, dev: '' }; fresh.push(met[m.id]); }
        met[m.id].dev = (st.reports[m.id] || {}).dev || met[m.id].dev;
      });
      if (!st.open) return; /* this app's own line is down: nobody left */
      var there = Object.keys(here).map(function (id) { return met[id]; });
      Object.keys(met).forEach(function (id) { if (!here[id]) { away.push(met[id]); delete met[id]; } });
      away = away.filter(function (a) {
        return !there.some(function (b) { return a.dev && b.dev ? a.dev === b.dev : fresh.indexOf(b) >= 0 && a.m.name === b.m.name && a.m.kind === b.m.kind; });
      });
    }
    function friendSeat(st, m) {
      var r = st.reports[m.id], fm = T.friendMode(m.id);
      /* «مزامنة المصدر» for this friend: the leader's very file, or his own copy (as his line carries it, at a resolution) */
      var set = function (mode) { return function () { T.setFriendMode(m.id, mode); draw(); }; };
      var order = [0, 2160, 1080, 720];
      var ctl = !fm ? null : h('div.room-src', null, [
        choice('src' + m.id, 'المصدر', fm.same ? 'نفس ملفي' : 'نسخته هو', set(fm.same ? { fit: true, res: 0 } : { same: true })),
        fm.same ? null : choice('fit' + m.id, 'يناسب نته', fm.fit ? 'نعم' : 'لا', set({ fit: !fm.fit, res: fm.res })),
        fm.same || !fm.fit ? null : choice('res' + m.id, 'الدقة', ROOM_RES[fm.res], set({ fit: true, res: order[(order.indexOf(fm.res) + 1) % order.length] }))
      ]);
      return seat(m.id, r && EYE_OF[r.phase] || 'calm', m.name || 'صديقك', friendSays(r), [
        dim([from(m)].concat(roomNet(r))),
        fm && !fm.same ? ownLine(r) : null,
        ctl || (st.open ? noChoice(m.id) : null)
      ]);
    }
    function awaySeat(a) { return seat('away' + a.m.id, 'shut', a.m.name || 'صديقك', 'طلع، ومكانه محفوظ لين يرجع', [dim([from(a.m)])]); }
    /* the empty place beside them carries the room's number: large while nobody is in yet */
    function inviteSeat(st, alone) {
      var s = h('div.room-seat.room-invite', null, [roomEye('shut'), h('div.room-code', { text: st.code.slice(0, 3) + ' ' + st.code.slice(3) }),
        h('p.room-dim', { text: alone ? (st.open ? 'ما أحد دخل للحين' : '') : 'رقم الغرفة لصديق ثاني' })]);
      return s;
    }
    function leadSeats(st, friends) {
      var list = [seat('me', !st.open ? 'turn' : st.item ? 'live' : 'calm', 'أنت', st.open ? 'تشغّل وتوقف للكل' : 'نتصل بالغرفة…', [dim([from(st.members.filter(function (m) { return m.id === st.me; })[0])])])];
      friends.forEach(function (m) { list.push(friendSeat(st, m)); });
      away.forEach(function (a) { if (list.length < SEATS) list.push(awaySeat(a)); });
      if (list.length < SEATS) list.push(inviteSeat(st, list.length === 1));
      return list;
    }
    function friendSeats(st, leader, friends) {
      var says = !st.open ? 'نتصل بالغرفة…'
        : st.phase === 'failed' ? (st.why === 'nofile' ? 'ما لقينا نفس ملفه في مصادرك' : st.why === 'noown' ? 'ما لقينا لك مصدر جاهز' : 'ما اشتغل نفس ملفه عندك')
        : st.phase === 'loading' && st.why === 'filling' ? 'نحمّل كفاية عشان ما يقطع… الكل ينتظرك'
        : st.free && st.phase === 'loading' ? 'نجهّز نسختك…' : ME_SAYS[st.phase] || ME_SAYS.idle;
      var list = [seat('me', !st.open ? 'turn' : EYE_OF[st.phase] || 'calm', 'أنت', says, [
        /* the leader set this friend to his own copy: which one plays here */
        st.free ? h('p.room-dim', { text: st.own && (st.own.res || st.own.gb) ? 'نسختك: ' + copyWords(st.own) : 'صاحب الغرفة خلاك على نسخة تناسبك' }) : null,
        h('div.room-adjust', null, [
          btn('later', 'أخّرني', false, adjust(-50)),
          h('span.room-adjust-val', { text: adjText() }),
          btn('sooner', 'قدّمني', false, adjust(50))
        ]),
        h('p.room-dim', { text: 'لو حسيت إنك قدّامه أو وراه شوي (من تأخير شاشته مثلًا)، عدّل هنا.' })
      ])];
      list.push(seat('lead', leader ? (st.item ? 'live' : 'calm') : st.open ? 'shut' : 'calm', leader && leader.name || 'صاحب الغرفة',
        leader ? (st.item ? 'هو اللي يشغّل ويوقف' : 'ما شغّل شي للحين') : st.open ? 'مو متصل الحين — ننتظره يرجع' : '', [leader ? dim([leader.name ? 'صاحب الغرفة' : '', from(leader)]) : null]));
      friends.forEach(function (m) { if (list.length < SEATS) list.push(seat(m.id, 'calm', m.name || 'صديقك', '', [dim([from(m)])])); });
      away.forEach(function (a) { if (list.length < SEATS) list.push(awaySeat(a)); });
      return list;
    }

    /* ---------- what is on: its picture behind the page, its drawn name at the top ---------- */
    function setPic(item) {
      var m = item && item.meta, kept = m && CS.cache.get('meta:' + m.type + ':' + m.id);
      var url = m ? kept && kept.background || wideImage(m.id) : '';
      if (url === picFor) return;
      picFor = url;
      pic.classList.remove('on');
      if (!url) return;
      var img = new Image();
      img.onload = function () { if (picFor === url) { pic.style.backgroundImage = 'url("' + url + '")'; pic.classList.add('on'); } };
      img.src = url;
    }
    function nameOf(item) {
      var m = item.meta, kept = CS.cache.get('meta:' + m.type + ':' + m.id);
      if (nameFor === m.id) return nameEl;
      nameFor = m.id;
      var logo = CS.logoOf(kept || m), box = nameEl = h('h1.room-title', { 'aria-label': m.name });
      if (!logo) { box.textContent = m.name; return box; }
      var img = h('img', { alt: m.name, src: logo });
      img.onerror = function () { box.textContent = m.name; };
      box.appendChild(img);
      return box;
    }
    function head(item, title, line, text) {
      return h('div.room-head', null, [
        item ? nameOf(item) : h('h1', { text: title }),
        item && item.meta.type === 'series' && item.video.season != null ? h('p.room-line', { text: CS.epLabel(item.video.season, item.video.episode) }) : null,
        line ? h('p.room-line', { text: line }) : null,
        text ? h('p.room-text', { text: text }) : null
      ]);
    }

    function draw(to) {
      var st = T.status(), cur = CS.nav.current();
      var key = typeof to === 'string' ? to : cur && page.contains(cur) ? cur.getAttribute('data-k') : '';
      var kids, view, friends = [];
      if (st) { typing = null; err = ''; friends = st.members.filter(function (m) { return !m.lead && m.id !== st.me; }); keepPlaces(st, friends); }
      else { looks = {}; met = {}; away = []; }
      setPic(st && st.item);
      if (!st && typing != null) {
        view = 'code';
        kids = codeView();
      } else if (!st) {
        view = 'none';
        kids = [h('div.room-head', null, [
          h('h1', { text: 'مشاهدة مع صديق' }),
          h('p.room-text', { text: 'تشغّلون نفس الحلقة ونفس الملف بنفس اللحظة، كل واحد من حسابه. اللي يفتح الغرفة هو اللي يتحكم بالتشغيل والإيقاف.' }),
          h('div.room-acts.group', null, [
            btn('open', busy ? 'نفتح الغرفة…' : 'افتح غرفة', true, function () {
              if (busy) return;
              busy = true;
              err = '';
              draw();
              T.create().then(function () { busy = false; }, function (e) {
                busy = false;
                CS.log('room not opened', e && e.message);
                err = 'ما قدرنا نفتح غرفة — تأكد من الإنترنت وجرّب مرة ثانية';
                if (el.isConnected) draw(); else CS.toast(err, 6000, 'error');
              });
            }),
            btn('join', 'ادخل برمز', false, function () { if (!busy) askCode(); }),
            btn('back', 'رجوع', false, close)
          ]),
          h('p.room-say.room-bad', { text: err })
        ]), h('div.room-pair', { 'aria-hidden': 'true' }, [h('div', null, [roomEye('live'), h('p', { text: 'أنت' })]), h('div', null, [roomEye('shut'), h('p', { text: 'صديقك' })])])];
      } else if (st.lead) {
        view = friends.length || away.length ? 'full' : 'alone';
        kids = [
          head(st.item, friends.length && friends.length < 3 ? 'أنت و' + friends.map(function (m) { return m.name || 'صديقك'; }).join(' و') : 'الغرفة مفتوحة', st.item ? 'يشتغل عندكم الحين' : '', (view === 'alone' ? 'عطه هالرقم يكتبه في كرمزن عنده: «مع صديق» ثم «ادخل برمز». ' : '') +
            (st.item ? '' : (view === 'alone' ? 'بعدها ا' : 'ا') + 'ختر أي حلقة وشغّلها، وتشتغل ' + (friends.length > 1 ? 'عندهم' : 'عنده') + ' بنفس اللحظة.')),
          leadSeats(st, friends),
          h('div.room-acts.group', null, [
            btn('ok', 'تمام', true, close),
            btn('end', 'أنهِ الغرفة', false, function () { T.leave(); CS.toast('انتهت الغرفة'); })
          ])
        ];
      } else {
        var leader = st.members.filter(function (m) { return m.lead; })[0], out = st.item && (st.phase === 'off' || st.phase === 'failed');
        view = 'full';
        kids = [
          head(st.item, leader && leader.name ? 'في غرفة ' + leader.name : 'داخل غرفة صاحبك', '', 'صاحب الغرفة هو اللي يشغّل ويوقف، ويختار مصدرك من جهازه.'),
          friendSeats(st, leader, friends),
          h('div.room-acts.group', null, [
            out ? btn('rejoin', 'ارجع للحلقة', true, function () { T.rejoin(); close(); }) : null,
            btn('ok', 'تمام', !out, close),
            btn('leave', 'اطلع من الغرفة', false, function () { T.leave(); CS.toast('طلعت من الغرفة'); })
          ])
        ];
      }
      page.className = 'room-page room-' + (view === 'code' ? 'code-view' : view);
      page.innerHTML = '';
      kids.forEach(function (k) {
        /* up and down go through one friend's choices, left and right from friend to friend (nav.js .group.vlist) */
        page.appendChild(Array.isArray(k) ? h('div.room-seats.group.vlist.n' + k.length, null, k) : k);
      });
      if (view === 'code') paintCode();
      /* down from a friend lands on the safe button, never on the nearer «أنهِ الغرفة» (nav.js takes the row's last one) */
      else page.querySelector('.room-acts')._last = first();
      /* the focus stays on the same button when the page is drawn again (someone came in, a state changed): by its name, not its place,
         or a friend leaving would put it on «أنهِ الغرفة» */
      if (CS.nav.top() && CS.nav.top().el === el) {
        var go = key && page.querySelector('[data-k="' + key + '"]') || first();
        if (go) CS.nav.focus(go, 'no-scroll');
      }
    }
    function first() { return page.querySelector('.btn.primary') || page.querySelector('.f'); }
    draw();
    CS.nav.push({
      name: 'together', modal: true, el: el,
      keys: function (e) {
        if (typing == null) return false;
        var k = e.keyCode;
        if (k >= 48 && k <= 57) { press(String(k - 48)); return true; }
        if (k >= 96 && k <= 105) { press(String(k - 96)); return true; }
        if (k === 8) { press('del'); return true; }
        return false;
      },
      back: function () { if (typing == null) return false; endCode(); return true; },
      destroy: function () { if (off) off(); },
      defaultFocus: first
    });
    off = T.onChange(function () { if (el.isConnected) draw(); });
  }

  /* the main profile is locked: its four digits first, then "then".
     enter: going into the main profile (or editing it): a trusted device goes straight in, and the pad offers to trust
     this one. Turning the lock off or changing the PIN always asks */
  function askPin(then, enter) {
    if (!CS.profiles.hasPin() || (enter && CS.profiles.trusted())) { then(); return; }
    var trustOn = false, trustBtn = null;
    if (enter) {
      trustBtn = h('button.btn.pin-trust.f', { 'aria-pressed': 'false', onclick: function () {
        trustOn = !trustOn;
        trustBtn.classList.toggle('on', trustOn);
        trustBtn.setAttribute('aria-pressed', String(trustOn));
      } }, [h('span.pin-check'), h('span', { text: 'ثق بهذا الجهاز، ولا تسألني عن الرمز مرة ثانية' })]);
    }
    pinPad({
      title: 'رمز الملف الرئيسي',
      note: 'اكتب الرمز عشان تدخل',
      extra: trustBtn,
      check: function (pin) {
        var r = CS.profiles.checkPin(pin);
        if (r === 'ok') {
          if (trustOn) { CS.profiles.trust(); CS.toast('صار هذا الجهاز موثوق: ما يسألك عن الرمز إلا إذا تغيّر'); }
          setTimeout(then, 0);
          return null;
        }
        if (r === 'wait') return { msg: 'جربت كثير. انتظر نص دقيقة وجرب مرة ثانية.', bad: true };
        return { msg: 'الرمز غلط', bad: true };
      },
      forgot: function () { forgotPin(then); }
    });
  }

  /* a forgotten PIN: approving a new sign-in code from the Stremio account proves it is the owner. The PIN goes, and the
     new sign-in takes the old one's place */
  function forgotPin(then) {
    var codeBox = h('div.code', { text: '····' });
    var note = h('p.login-note', { text: 'نجهّز الرمز…' }), eye = CS.doorEye('spin');
    var poll = 0, alive = true, linkUrl = 'https://link.stremio.com';
    var modal = doorOver('login.no-code', [
      eye,
      h('div.door-head', null, [
        h('h1.pf-title', { text: 'نسيت رمز الملف الرئيسي؟' }),
        h('p.login-lead', { text: 'افتح link.stremio.com وأنت داخل حساب Stremio، واكتب هالرمز ووافق. بعدها ينشال قفل الملف الرئيسي من كل أجهزتك، وتقدر تحط رمز جديد من الإعدادات.' })
      ]),
      h('div.login-body', null, [
        h('div.login-pair', null, h('div', null, [h('div.code-label', { text: 'الرمز' }), codeBox, h('div.code-site', { text: 'link.stremio.com' })])),
        note
      ]),
      h('div.door-foot', null, h('div.door-btns.group', null, [
        window.CS_ANDROID ? h('button.btn.primary.f', { onclick: function () { CS.host({ t: 'open-link', url: linkUrl }); } }, 'افتح صفحة الربط') : null,
        h('button.btn.f', { onclick: function () { CS.nav.pop(); } }, 'رجوع')
      ]))
    ]);
    CS.nav.push({ name: 'pin-forgot', modal: true, el: modal, destroy: function () { alive = false; clearInterval(poll); } });
    CS.api.linkCreate().then(function (r) {
      if (!alive) return;
      codeBox.textContent = r.code;
      modal.classList.remove('no-code');
      eye.classList.remove('spin');
      eye.look(codeBox);
      if (r.link && /^https:\/\/link\.stremio\.com\//.test(r.link)) linkUrl = r.link;
      note.textContent = 'ننتظر موافقتك…';
      poll = setInterval(function () {
        CS.api.linkRead(r.code).then(function (key) {
          if (!key || !alive) return;
          clearInterval(poll);
          CS.settings.authKey = key;
          CS.saveSettings();
          CS.profiles.clearPin();
          CS.log('main profile PIN removed after a new sign-in');
          CS.toast('انشال القفل');
          CS.nav.pop();
          then();
        });
      }, 3000);
    }).catch(function (e) { eye.classList.remove('spin'); eye.classList.add('out'); note.textContent = 'ما قدرنا نتصل بـ Stremio (' + e.message + ')'; });
  }

  /* atStart: shown before home (more than one profile); otherwise opened from the top bar or settings.
     justSignedIn: the add-on list is read fresh once a profile is picked */
  function profiles(atStart, justSignedIn) {
    var el = section('profiles');
    var editing = false;
    var title = h('h1.pf-title');
    var tiles = h('div.pf-tiles.group');
    var editBtn = h('button.btn.f', { onclick: function () { editing = !editing; draw(); } });
    var eye = CS.doorEye();
    el.classList.add('door');
    el.appendChild(eye);
    el.appendChild(h('div.door-head', null, [title,
      h('p.pf-note', { text: 'الملفات والقفل تطلع في كل جهاز داخل حسابك. مكتبة الملف الرئيسي ومتابعته في حساب Stremio، أما الملفات الثانية فمكتبتها ومتابعتها في كل جهاز بروحه، وما تلمس حسابك، وتروح إذا انحذف التطبيق.' })]));
    el.appendChild(tiles);
    el.appendChild(h('div.door-foot', null, h('div.door-btns.group', null, [editBtn])));
    if (!atStart) addBack(el);

    function draw(focusId) {
      var was = focusId || CS.nav.current() && CS.nav.current()._pid;
      title.textContent = editing ? 'اختر الملف اللي تبي تعدّله' : 'مين يتفرّج؟';
      editBtn.textContent = editing ? 'تم' : 'تعديل الملفات';
      el.classList.toggle('editing', editing);
      tiles.innerHTML = '';
      CS.profiles.list().forEach(function (p) {
        var t = h('button.pf-tile.f' + (p.id === CS.profiles.current() ? '.on' : ''), { onclick: function () { if (editing) edit(p); else pick(p); } }, [
          h('span.pf-pic', null, [avatar(p), h('span.pf-pen', null, [h('span', { html: CS.icon('pen') }), 'تعديل'])]),
          h('span.pf-name', { dir: 'auto', text: CS.profiles.name(p) }),
          h('span.pf-kind', null, [p.id === 'main' && CS.profiles.hasPin() ? h('span.pf-lock', { html: CS.icon('lock') }) : null,
            h('span', { text: p.id === 'main' ? 'حساب Stremio' + (CS.profiles.hasPin() ? ' · مقفول' : '') : 'مكتبته في الجهاز' })])
        ]);
        t._pid = p.id;
        tiles.appendChild(t);
      });
      if (CS.profiles.list().length < CS.profiles.MAX) {
        var add = h('button.pf-tile.pf-add.f', { onclick: function () { edit(null); } }, [
          h('span.pf-pic', null, h('span.pf-avatar', { html: CS.icon('plus') })),
          h('span.pf-name', { text: 'ملف جديد' }),
          h('span.pf-kind', { text: ' ' })
        ]);
        add._pid = '+';
        tiles.appendChild(add);
      }
      var byId = function (id) { return Array.prototype.filter.call(tiles.children, function (x) { return x._pid === id; })[0]; };
      var f = byId(was) || byId(CS.profiles.current()) || tiles.firstChild;
      if (CS.nav.top() === scr) CS.nav.focus(f, 'no-scroll');
    }

    function pick(p) {
      if (p.id === CS.profiles.current() && !atStart) { CS.nav.pop(); return; }
      var go = function () {
        CS.profiles.use(p.id).then(function () {
          CS.log('profile', p.id === 'main' ? 'main' : 'on this device');
          CS.start(!!justSignedIn);
        });
      };
      if (p.id === 'main') askPin(go, true); else go();
    }

    /* a new profile (p null) or one to rename, recolour or remove; the locked main one from another profile asks its PIN */
    function edit(p) {
      if (p && p.id === 'main' && !CS.profiles.isMain() && CS.profiles.hasPin()) { askPin(function () { editNow(p); }, true); return; }
      editNow(p);
    }
    function editNow(p) {
      var color = p ? p.color || 0 : CS.profiles.freeColor(), img = p ? CS.profiles.image(p) : '';
      var input = h('input.setting-input.pf-input.f', { type: 'text', value: p ? CS.profiles.name(p) : '', placeholder: 'الاسم', maxlength: '20', autocomplete: 'off' });
      var letter = h('span'), pic = h('span.pf-avatar', null, letter);
      setFace(pic, img);
      function paint() {
        pic.style.background = CS.profiles.COLORS[color];
        letter.textContent = Array.from(input.value.trim())[0] || '؟';
      }
      function choose() {
        facePicker({ color: color, img: img, name: input.value.trim() }, function (o) {
          color = o.color; img = o.img;
          setFace(pic, img);
          paint();
          /* the picker closes right after this: then "save" is one press away */
          setTimeout(function () { var s = box.querySelector('.btn.primary'); if (s && s.isConnected) CS.nav.focus(s); }, 0);
        });
      }
      input.addEventListener('input', paint);
      input.addEventListener('keydown', function (e) { if (e.keyCode === 13) { input.blur(); save(); } });
      var box = h('div.pf-edit');
      var modal = doorOver('pf-edit-door', [box]);
      function save() {
        var name = input.value.trim();
        if (!name) { CS.toast('اكتب اسم للملف'); CS.nav.focus(input); return; }
        var made = null;
        if (p) { CS.profiles.rename(p.id, name); CS.profiles.setColor(p.id, color); CS.profiles.setImage(p.id, img); }
        else if (!(made = CS.profiles.add(name, color, img))) { CS.toast('وصلت للحد: ' + CS.profiles.MAX + ' ملفات'); }
        CS.nav.pop();
        draw(made ? made.id : p && p.id);
      }
      function form() {
        box.innerHTML = '';
        box.classList.remove('removing');
        box.appendChild(h('h1.pf-title', { text: p ? 'تعديل الملف' : 'ملف جديد' }));
        box.appendChild(h('div.pf-form', null, [
          h('div.pf-form-row.group', null, [
            h('button.pf-color.f', { 'aria-label': 'اختر صورة أو لون', onclick: choose }, [h('span.pf-pic', null, pic), h('span.pf-color-hint', { text: 'غيّر الصورة' })]),
            input
          ])
        ]));
        box.appendChild(h('p.pf-hint', { text: p && p.id === 'main' ? 'يتغير في Crimson بكل أجهزتك، واسم حسابك في Stremio ما يتغير. اضغط على الصورة تختار شخصية أو لون.' : 'اضغط على الصورة تختار شخصية أو لون.' }));
        box.appendChild(h('div.door-btns.group', null, [
          h('button.btn.primary.f', { onclick: save }, p ? 'احفظ' : 'أنشئ الملف'),
          p && p.id !== 'main' ? h('button.btn.f', { onclick: askRemove }, 'احذف الملف') : null,
          h('button.btn.f', { onclick: function () { CS.nav.pop(); } }, 'رجوع')
        ]));
        box.lastChild._last = box.querySelector('.btn.primary'); /* down from the name: «احفظ», not the button nearest under it */
        paint();
      }
      function askRemove() {
        box.innerHTML = '';
        box.classList.add('removing');
        box.appendChild(h('div.pf-form', null, h('span.pf-color', { 'aria-hidden': 'true' }, h('span.pf-pic', null, avatar(p)))));
        box.appendChild(h('h1.pf-title', { text: 'تحذف ملف «' + CS.profiles.name(p) + '»؟' }));
        box.appendChild(h('p.pf-hint', { text: 'ينحذف من كل أجهزتك، ومكتبته ومتابعة مشاهدته تنحذف معه ولا ترجع. الملف الرئيسي وحسابك في Stremio ما يتأثرون.' }));
        var no = h('button.btn.f', { onclick: function () { form(); CS.nav.focus(box.querySelector('.btn.primary')); } }, 'لا، خلّه');
        box.appendChild(h('div.door-btns.group', null, [
          h('button.btn.primary.f', { onclick: function () {
            var wasCurrent = p.id === CS.profiles.current();
            CS.profiles.remove(p.id);
            CS.nav.pop();
            /* the profile in use is gone: the main one takes over */
            if (wasCurrent) { CS.start(false); return; }
            draw();
          } }, 'احذف'),
          no
        ]));
        CS.nav.focus(no);
      }
      form();
      CS.nav.push({ name: 'profile-edit', modal: true, el: modal, defaultFocus: function () { return input; } });
      if (window.CS_ANDROID && !p) setTimeout(function () { if (input.isConnected) { input.focus(); CS.host({ t: 'show-keyboard' }); } }, 200);
    }

    var scr = { name: 'profiles', moon: true, el: el, focusChanged: function (f) { eye.look(f.querySelector('.pf-pic') || f); }, defaultFocus: function () {
      return Array.prototype.filter.call(tiles.children, function (x) { return x._pid === CS.profiles.current(); })[0] || tiles.firstChild;
    } };
    draw();
    if (atStart) CS.nav.reset(scr); else CS.nav.push(scr);
    setBg(BG_DEFAULT, true);
    /* opened while watching: profiles made, changed or removed on another device since start-up show here too */
    if (!atStart) {
      var cur = CS.profiles.current();
      CS.profiles.sync().then(function (changed) {
        if (!changed || !el.isConnected) return;
        /* the profile in use was removed elsewhere: nothing to go back to, a profile has to be picked */
        if (CS.profiles.current() !== cur) profiles(true);
        else draw();
      });
    }
  }

  /* =============== settings =============== */
  function settings() {
    /* the groups at the side, the settings of the one chosen beside them, and beside those what the setting on focus means, with all its
       choices (the redesign, 2026-12-22; it was one long list). OK still goes to the next choice; left goes in among them. The phone
       has the groups first, each opening on its own page, and a setting's choices open under it */
    var phone = !!window.CS_ANDROID;
    var el = section('settings');
    var side = h('div.set-side'), panes = h('div.set-panes'), more = h('div.set-more');
    var sample = h('div.sub-sample', null, h('div.cue', null, [h('div.line', { text: '‏هذا شكل الترجمة على الشاشة‏' })]));
    /* a frame to judge the subtitles on: what is being watched, over a plain drawn one */
    var seen = CS.lib.continueWatching().map(function (it) { return wideImage(it._id); }).filter(Boolean)[0];
    var frame = h('div.set-frame', null, [seen ? h('img', { src: seen, alt: '', onerror: function () { this.remove(); } }) : null, sample]);
    el.appendChild(topbar('settings'));
    el.appendChild(h('div.set-wrap', null, [h('h1.set-title', { text: 'الإعدادات' }), side, panes, phone ? null : more]));
    var S = CS.settings;

    /* a setting with a few values: at() the one it has, pick(i) another. Two that say yes and no are a switch (sw) */
    function choice(get, set, values, labels) {
      var at = function () { return Math.max(0, values.indexOf(get())); };
      return {
        opts: labels, at: at, pick: function (i) { set(values[i]); },
        value: function () { return labels[at()]; },
        act: function () { set(values[(values.indexOf(get()) + 1) % values.length]); }
      };
    }
    function cycle(key, values, labels) {
      return choice(function () { return S[key]; }, function (v) { S[key] = v; CS.saveSettings(); }, values, labels);
    }
    /* what the phone's own player has no use for stays off its list */
    var phoneSkips = !!window.CS_ANDROID;
    var liked = 'اللي يطابق اختيارك يطلع فوق في قائمة المصادر.';
    var items = [
      { head: 'الحساب' },
      { label: 'حساب Stremio', info: true, value: function () { return S.email || (S.authKey ? 'مربوط' : 'غير مربوط'); } },
      { label: 'الملف', note: 'اختر من يشاهد. كل ملف له مكتبته ومتابعة مشاهدته.', face: true, value: function () { var p = CS.profiles.get(CS.profiles.current()); return CS.profiles.name(p) + (p.id !== 'main' ? ' (مكتبته في الجهاز)' : p.name ? ' (الرئيسي)' : ''); }, act: function () { profiles(false); } },
      /* the lock is set from the main profile only */
      CS.profiles.isMain() ? { label: 'قفل الملف الرئيسي برمز', note: 'اللي يفتح الملف الرئيسي ينطلب منه رمز من 4 أرقام.', sw: function () { return CS.profiles.hasPin(); }, act: function () {
        if (CS.profiles.hasPin()) askPin(function () { CS.profiles.clearPin(); CS.toast('انشال القفل'); draw(); });
        else newPin();
      } } : null,
      CS.profiles.isMain() ? { label: 'تغيير الرمز', note: 'الرمز الجديد يمشي على كل أجهزتك.', hidden: function () { return !CS.profiles.hasPin(); }, act: function () { askPin(newPin); } } : null,
      /* a trusted device opens the main profile without the PIN, until the PIN changes */
      CS.profiles.isMain() ? { label: 'الثقة بهذا الجهاز', note: 'الجهاز الموثوق يفتح الملف الرئيسي بدون رمز، إلى أن يتغيّر الرمز.', sw: function () { return CS.profiles.trusted(); }, hidden: function () { return !CS.profiles.hasPin(); }, act: function () {
        if (CS.profiles.trusted()) { CS.profiles.untrust(); CS.toast('شلنا الثقة: الرمز ينطلب في هذا الجهاز من جديد'); draw(); }
        else askPin(function () { CS.profiles.trust(); CS.toast('صار هذا الجهاز موثوق: ما يسألك عن الرمز إلا إذا تغيّر'); draw(); });
      } } : null,
      { label: 'تحديث الإضافات والمكتبة', note: 'يجيب آخر إضافاتك ومكتبتك من حساب Stremio.', value: function () { return CS.addons.all().length + ' إضافة'; }, act: function () { CS.toast('لحظة، نحدّث…'); Promise.all([CS.addons.load(true), CS.lib.load()]).then(function () { CS.toast('تم التحديث'); draw(); if (homeScreen) homeScreen.redrawRows(); }); } },
      { label: 'خروج من الحساب', note: 'ترجع لشاشة الدخول في هذا الجهاز.', apart: true, act: askOut },
      { head: 'الواجهة' },
      /* the owner, 2026-11-29: the episodes inside a series or an anime, «طول» (one under the other) or «عرض» (the row across) */
      Object.assign({ label: 'ترتيب الحلقات', note: 'شكل الحلقات في صفحة المسلسل أو الأنمي.' }, choice(function () { return epTall() ? 'tall' : 'wide'; },
        function (v) { S.epLayout = v; CS.saveSettings(); }, ['wide', 'tall'], ['عرض: صف من اليمين لليسار', 'طول: قائمة من فوق لتحت'])),
      CS.desktop && !phone ? Object.assign({ label: 'حجم الواجهة', note: 'حجم كل شي في النافذة.' }, choice(function () { return [0.65, 0.75, 0.8, 0.9, 1].indexOf(S.uiSize) < 0 ? 0.8 : S.uiSize; },
        function (v) { S.uiSize = v; CS.saveSettings(); CS.fitPage(); }, [0.65, 0.75, 0.8, 0.9, 1], ['صغير جدًا', 'صغير', 'متوسط', 'كبير', 'كبير جدًا (مثل التلفزيون)'])) : null,
      { head: 'الترجمة' },
      Object.assign({ label: 'الحجم' }, cycle('subSize', ['s', 'm', 'l', 'xl'], ['صغير', 'متوسط', 'كبير', 'كبير جدًا'])),
      Object.assign({ label: 'الشكل' }, cycle('subStyle', ['shadow', 'box'], ['ظل حول الحروف', 'خلفية داكنة'])),
      Object.assign({ label: 'اللون' }, cycle('subColor', ['white', 'yellow'], ['أبيض', 'أصفر'])),
      Object.assign({ label: 'الارتفاع عن أسفل الشاشة' }, cycle('subLift', [4, 6, 8, 10, 12, 15], ['4%', '6%', '8%', '10%', '12%', '15%'])),
      Object.assign({ label: 'اختيار أدق ترجمة تلقائيًا', note: 'تشتغل لحالها الترجمة الأعلى تطابق مع نسختك.', sw: function () { return S.subAuto; } }, cycle('subAuto', [true, false], ['نعم', 'لا'])),
      /* English first for whoever watches with it (2026-11-27); the Arabic ones stay in the list. Choosing one in the player sets it too */
      Object.assign({ label: 'لغة الترجمة', note: 'مع الإنجليزي، الترجمات العربية تبقى في القائمة.' }, cycle('subLang', ['ar', 'en'], ['عربي', 'إنجليزي'])),
      phoneSkips ? null : { label: 'توقيتات محفوظة لكل عنوان', note: 'التقديم والتأخير اللي ضبطته للترجمة. الضغط هنا يرجّعها كلها لوقتها.', value: function () { return Object.keys(S.subOffsets).filter(function (k) { return S.subOffsets[k]; }).length + ' عنوان'; }, act: function () { S.subOffsets = {}; CS.saveSettings(); CS.toast('رجّعنا كل التوقيتات لوقتها'); } },
      { head: 'التشغيل' },
      Object.assign({ label: 'الحلقة التالية تلقائيًا', note: 'إذا خلصت الحلقة تبدأ اللي بعدها لحالها.', sw: function () { return S.autoNext; } }, cycle('autoNext', [true, false], ['نعم', 'لا'])),
      /* skips.js: a button by default; by itself only where the time was taken on this very file */
      Object.assign({ label: 'تخطي الملخص والمقدمة', note: 'زر يطلع وقتها، أو تنتخطى لحالها.' }, cycle('skipAuto', [false, true], ['بزر أضغطه', 'تلقائيًا إذا التوقيت مضبوط على نسختي'])),
      /* the phone: two taps on the right or the left of the video */
      Object.assign({ label: 'مقدار التقديم والتأخير', note: phoneSkips ? 'ضغطتين على يمين الفيديو أو يساره.' : 'كل ضغطة يمين أو يسار وأنت تشاهد.' }, cycle('seekStep', [5, 10, 15, 30, 60], ['5 ثوانٍ', '10 ثوانٍ', '15 ثانية', '30 ثانية', 'دقيقة'])),
      phoneSkips ? null : Object.assign({ label: 'تكبير القفزة مع الضغط المتكرر', note: 'تكبر ×3 ثم ×6. وإذا طفّيته تبقى بنفس المقدار دايمًا.', sw: function () { return S.seekSpeedup; } }, cycle('seekSpeedup', [true, false], ['نعم (×3 ثم ×6)', 'لا، نفس المقدار دايمًا'])),
      /* on every device now: the player takes the track in this language when the file has it, the title's own otherwise */
      Object.assign({ label: 'لغة الصوت', note: 'إذا الملف ما فيه اللغة اللي اخترتها، يشتغل بلغة العمل الأصلية.' }, cycle('audioLang', ['original', 'ara', 'eng'], ['لغة العمل الأصلية', 'العربية إذا فيه', 'الإنجليزية إذا فيه'])),
      /* the kind of source wanted (streams.js prefChecks; the owner, 2026-11-28): a match goes up the list, one that says otherwise
         goes down, or is hidden with the last row; one that does not say stays where it was. Matches keep their channels' order */
      { head: 'المصادر' },
      Object.assign({ label: 'الدقة المفضّلة', note: liked }, cycle('preferQuality', ['best', '1080p', '720p'], ['الأعلى (أفضل صورة وصوت، أي حجم)', '1080p', '720p'])),
      Object.assign({ label: 'الصوت المفضّل', note: liked }, cycle('srcAudio', ['any', 'atmos', 'dts', 'surround', 'stereo'], ['أي صوت', 'Atmos', 'DTS', 'محيطي (5.1 أو أكثر)', 'ستيريو'])),
      Object.assign({ label: 'HDR', note: liked }, cycle('srcHdr', ['any', 'dv', 'hdr', 'sdr'], ['أي', 'دولبي فجن أول', 'HDR أو دولبي فجن أول', 'بدون HDR'])),
      Object.assign({ label: 'نوع النسخة', note: liked }, cycle('srcKind', ['any', 'remux', 'bluray', 'web'], ['أي نسخة', 'ريمكس (أعلى جودة وأكبر حجم)', 'بلوراي', 'ويب (WEB-DL)'])),
      Object.assign({ label: 'الترميز', note: liked }, cycle('srcCodec', ['any', 'hevc', 'avc'], ['أي', 'HEVC (x265، حجم أصغر)', 'AVC (x264، يشتغل في كل جهاز)'])),
      Object.assign({ label: 'أكبر حجم للملف', note: 'الأكبر من هذا الحجم ينزل تحت القائمة أو ينخفي.' }, cycle('srcMaxGb', [0, 4, 8, 15, 30], ['بلا حد', '4 GB', '8 GB', '15 GB', '30 GB'])),
      Object.assign({ label: 'المصادر اللي ما تطابق', note: 'اللي تخالف اختياراتك في هذي الصفحة.' }, cycle('srcStrict', [false, true], ['تنزل تحت القائمة', 'تنخفي (وزر يرجّعها)'])),
      Object.assign({ label: 'تشغيل أفضل مصدر تلقائيًا', note: 'تضغط تشغيل ويبدأ على طول بأفضل مصدر.' }, cycle('autoBest', [false, true], ['لا، أختار بنفسي', 'نعم، بدون ما أختار'])),
      { head: CS.desktop && !window.CS_ANDROID ? 'الخادم' : 'كمبيوترك' },
      { label: CS.desktop && !phone ? 'عنوان خادم Stremio' : 'عنوان كمبيوترك', input: 'pc', eg: '192.168.1.10',
        get note() { return S.pc && !CS.pcAddress(S.pc) ? 'العنوان المكتوب غلط، فما نقدر نوصل لكمبيوترك. اكتبه من جديد.' : CS.desktop || phone ? 'للتورنت العادي.' : 'لمصادر ⚡ وضبط الترجمة.'; } },
      CS.config.hubUrl && !CS.desktop ? { label: 'رمز ضبط الترجمة', note: 'تاخذه من صاحب الكمبيوتر.', input: 'fitCode' } : null,
      { head: 'عن التطبيق' },
      { label: 'الإصدار', info: true, value: function () { return CS.version; } },
      { label: 'التحقق من التحديثات', note: 'لو فيه تحديث ينزل، ويطلع لك تحت «حدّث الآن».', act: function () {
        CS.toast('لحظة، نتحقق…');
        if (CS.desktop) CS.host({ t: 'check-update' }); else if (CS.update) CS.update.check();
      } },
      { head: 'متقدم' },
      Object.assign({ label: 'وضع التشخيص', note: 'يرسل سجل التطبيق لكمبيوترك، للإصلاح بس. يبدأ مع فتح التطبيق المرة الجاية.', sw: function () { return S.debug; } }, cycle('debug', [false, true], ['مطفي', 'شغّال'])),
      { label: 'سجل التشخيص', note: 'آخر اللي سوّاه التطبيق. يفيد إذا صارت مشكلة.', value: function () { return CS.logs.length + ' سطر'; }, act: showLogs }
    ];
    /* a choice's name on its row: what is said in brackets, or after the colon, is told among the choices */
    function brief(it) { return it.opts ? it.value().replace(/\s*\(.*\)$/, '').split(':')[0] : it.value ? it.value() : ''; }
    function done() { draw(); CS.subs.applyStyle(sample); }
    function rowOf(it) {
      var words = h('span.set-words', null, [h('span.set-label', { text: it.label }), phone && it.note && !(it.opts && it.opts.length > 2) ? h('span.set-note', { text: it.note }) : null]);
      var cls = 'set-row' + (it.apart ? '.apart' : '');
      if (it.info) { it.val = h('span.set-value', { dir: 'auto' }); return h('div.info.' + cls, null, [words, it.val]); }
      if (it.input) {
        var inp = it.target = h('input.set-input.f', { type: 'text', value: S[it.input] || '', placeholder: it.eg, dir: 'ltr', 'aria-label': it.label });
        inp.addEventListener('change', function () {
          var typed = inp.value.trim();
          if (it.input === 'pc' && typed) {
            if (!CS.pcAddress(typed)) { CS.toast('العنوان مو صحيح. لازم يكون مثل 192.168.1.10', 4000); return; } /* not kept: what was typed stays there to be put right */
            typed = inp.value = CS.pcAddress(typed);
          }
          S[it.input] = typed; CS.saveSettings(); CS.toast('انحفظ');
          if (it.input === 'pc') CS.addons.refresh(); /* the ⚡ of the PC now written there (addons.js withNearby) */
          if (told === it) { told = null; tell(it, true); } /* (a note about a wrong address goes) */
        });
        return h('div.' + cls, null, [words, inp]);
      }
      it.val = it.sw ? h('span.set-switch', null, h('i')) : h('span.set-value', { dir: 'auto' });
      it.target = h('button.f.' + cls, { role: it.sw ? 'switch' : null, onclick: function () {
        if (phone && it.opts && it.opts.length > 2) { it.open = !it.open; draw(); return; }
        it.act(); done();
      } }, [words, it.face ? h('span.set-face') : null, it.val]);
      if (!phone || !it.opts || it.opts.length < 3) return it.target;
      it.list = h('div.set-opts');
      return h('div.set-fold', null, [it.target, it.list]);
    }
    /* a setting's choices, one under the other, the one it has in bone */
    function optsInto(box, it) {
      var now = it.at();
      if (box._it !== it) {
        box._it = it;
        box.innerHTML = '';
        if (phone && it.note) box.appendChild(h('p.set-note', { text: it.note }));
        it.opts.forEach(function (t, i) {
          box.appendChild(h('button.set-opt.f', { role: 'radio', onclick: function () { it.pick(i); done(); if (!phone) CS.nav.focus(it.target); } },
            [h('span', { text: t }), h('span.ico-wrap', { html: CS.icon('check') })]));
        });
      }
      Array.prototype.forEach.call(box.querySelectorAll('.set-opt'), function (b, i) { b.classList.toggle('on', i === now); b.setAttribute('aria-checked', i === now ? 'true' : 'false'); });
    }
    /* what the setting on focus means, and its choices. A pointer on its way to them crosses other settings: these wait a moment */
    var told = null, tellSoon = 0;
    function tell(it, now) {
      clearTimeout(tellSoon);
      if (phone) return;
      if (!now && document.documentElement.classList.contains('by-pointer')) { tellSoon = setTimeout(function () { tell(it, true); }, 180); return; }
      if (told !== it) {
        told = it;
        [more.querySelector('.set-about')].forEach(function (x) { if (x) x.remove(); });
        if (it) more.appendChild(h('div.set-about', null, [h('h2.set-name', { text: it.label }), it.note ? h('p.set-note', { text: it.note }) : null, it.opts && !it.sw ? h('div.set-opts') : null]));
      }
      var box = it && more.querySelector('.set-opts');
      if (box) optsInto(box, it);
    }
    more.addEventListener('mouseenter', function () { clearTimeout(tellSoon); });

    var groups = [], cur = null;
    items.filter(Boolean).forEach(function (it) {
      if (it.head) {
        var g = { name: it.head, items: [], list: h('div.set-list') };
        g.pane = h('div.vscroll.set-pane.hidden', { 'data-pad': '40' }, h('div.vtrack', null, [phone ? h('h2.set-title', { text: it.head }) : null, phone && it.head === 'الترجمة' ? frame : null, g.list]));
        g.sum = h('span.set-sum', { dir: 'auto' });
        /* OK on a group goes in to its settings; a pointer's click only shows them */
        g.btn = h('button.set-group.f', { onclick: function (e) { choose(g); if (phone) el.classList.add('in-group'); else if (!e.detail) goIn(); } }, [h('span', { text: it.head }), phone ? g.sum : null]);
        g.btn._group = g;
        g.btn._onFocus = function () { tell(null); };
        groups.push(g);
        side.appendChild(g.btn);
        panes.appendChild(g.pane);
        return;
      }
      var to = groups[groups.length - 1];
      to.items.push(it);
      it.row = rowOf(it);
      if (it.target) it.target._onFocus = function () { to.last = it.target; tell(it); };
      to.list.appendChild(it.row);
    });
    function choose(g) {
      if (cur === g) return;
      cur = g;
      groups.forEach(function (x) { x.btn.classList.toggle('on', x === g); x.pane.classList.toggle('hidden', x !== g); });
      if (!phone && g.name === 'الترجمة') more.insertBefore(frame, more.firstChild); else if (!phone) frame.remove();
      tell(null, true);
    }
    /* into the group's settings: where one was last, else the first */
    function goIn() {
      var to = [cur.last].concat(cur.items.map(function (it) { return it.target; })).filter(function (x) { return x && x.offsetParent; })[0];
      if (to) CS.nav.focus(to);
      return !!to;
    }
    /* every value as it is now. The rows stay the same ones, so the focus stays where it is */
    function draw() {
      groups.forEach(function (g) {
        g.items.forEach(function (it) {
          if (it.hidden) it.row.classList.toggle('hidden', it.hidden());
          if (it.sw) { var on = !!it.sw(); it.val.classList.toggle('on', on); it.target.setAttribute('aria-checked', on ? 'true' : 'false'); }
          else if (it.val) it.val.textContent = brief(it);
          if (it.face) { var f = it.row.querySelector('.set-face'); f.innerHTML = ''; f.appendChild(avatar(CS.profiles.get(CS.profiles.current()))); }
          if (it.list) { it.row.classList.toggle('open', !!it.open); it.target.setAttribute('aria-expanded', it.open ? 'true' : 'false'); if (it.open) optsInto(it.list, it); }
        });
        /* the phone's list of groups: whose account, which version, and in the others what is inside */
        if (phone) g.sum.textContent = g.items[0].info ? (g.name === 'الحساب' ? '' : g.items[0].label + ' ') + brief(g.items[0]) : g.items.map(function (it) { return it.label; }).join('، ');
      });
      if (told) tell(told, true);
    }
    /* the remote: up and down stay in their column; left goes in (group, its settings, a setting's choices), right comes back out, and
       right of the groups is the rail */
    var column = null, movedAt = 0;
    function keys(e) {
      var k = e.keyCode, now = CS.nav.current(), tab = k === 9 && CS.desktop;
      var dir = { 37: 'left', 38: 'up', 39: 'right', 40: 'down' }[k] || (tab ? (e.shiftKey ? 'right' : 'left') : '');
      if (phone || !dir || !now || !el.contains(now)) return false;
      var col = [side, panes, more].filter(function (c) { return c.contains(now); })[0];
      var typing = document.activeElement && document.activeElement.tagName === 'INPUT';
      if (!col || (typing && !tab && (dir === 'left' || dir === 'right')) || (col === side && dir === 'right')) return false;
      if (e.repeat && Date.now() - movedAt < 120) return true;
      movedAt = Date.now();
      if (dir === 'up' || dir === 'down') {
        column = col;
        CS.nav.move(dir, e.repeat);
        column = null;
        now = CS.nav.current();
        if (now && now._group) choose(now._group);
      } else if (dir === 'left') {
        if (col === side) { choose(now._group); goIn(); }
        else if (col === panes) { var opt = more.querySelector('.set-opt.on') || more.querySelector('.set-opt'); if (opt) CS.nav.focus(opt); }
      } else CS.nav.focus(col === more && told ? told.target : cur.btn);
      return true;
    }
    /* Back: out of a setting's choices, and on the phone out of a group; from anywhere else, home */
    function back() {
      if (phone) { if (!el.classList.contains('in-group')) return false; el.classList.remove('in-group'); return true; }
      if (!told || !more.contains(CS.nav.current())) return false;
      CS.nav.focus(told.target);
      return true;
    }
    if (phone) el.appendChild(h('button.m-back.set-back', { 'aria-label': 'رجوع', html: CS.icon('back'), onclick: back }));
    /* out of the account: asked first (the owner, 2026-12-22), and the focus is on staying */
    function askOut() {
      var box = h('section.screen.confirm', null, h('div.confirm-box', null, [
        h('p', { text: 'تطلع من حسابك في هذا الجهاز؟' }),
        h('p.confirm-note', { text: 'عشان ترجع تحتاج تربط التطبيق بحسابك في Stremio من جديد.' }),
        h('div.confirm-btns.group', null, [
          h('button.btn.primary.f', { onclick: function () { CS.nav.pop(); signOut(); } }, 'اطلع'),
          h('button.btn.f', { onclick: function () { CS.nav.pop(); } }, 'لا، خلّني')
        ])
      ]));
      CS.nav.push({ name: 'confirm', modal: true, el: box, defaultFocus: function () { return box.querySelectorAll('.f')[1]; } });
    }
    function signOut() { CS.profiles.signedOut(); CS.api.logout(); S.authKey = ''; S.email = ''; CS.saveSettings(); CS.cache.drop('addons'); CS.cache.drop('lib'); login(); }
    /* a new PIN, written twice */
    function newPin() {
      var first = '';
      pinPad({
        title: 'اختر رمز من 4 أرقام',
        note: 'الرمز يمشي على كل أجهزتك، واللي داخل الملف الرئيسي فيها يطلع ويكتبه من جديد',
        check: function (pin) {
          if (!first) { first = pin; return { title: 'اكتب الرمز مرة ثانية' }; }
          if (pin !== first) { first = ''; return { title: 'اختر رمز من 4 أرقام', msg: 'الرمزين مختلفين، ابدأ من جديد', bad: true }; }
          CS.profiles.setPin(pin);
          CS.toast('انقفل الملف الرئيسي');
          draw();
          return null;
        }
      });
    }
    /* the newest lines are at the foot, where it opens; up and down (or the wheel) go through the rest */
    function showLogs() {
      var track = h('div.vtrack', null, h('pre', { dir: 'ltr', text: CS.logs.join('\n') || '…' })), box = h('div.vscroll.logs-scroll', null, track);
      var page = h('section.screen.logs', null, [h('h1.set-title', { text: 'سجل التشخيص' }), box]);
      var go = function (d) {
        if (phone) { box.scrollTop += d; return; }
        track._sy = Math.min(0, Math.max(Math.min(0, box.clientHeight - track.offsetHeight), (track._sy || 0) - d));
        track.style.transform = 'translate3d(0,' + track._sy + 'px,0)';
      };
      addBack(page);
      CS.nav.push({ name: 'logs', el: page, defaultFocus: function () { return null; }, keys: function (e) {
        if (e.keyCode !== 38 && e.keyCode !== 40) return false;
        go(e.keyCode === 40 ? 300 : -300);
        return true;
      } });
      go(1e6);
    }
    choose(groups[0]);
    done();
    CS.nav.push({ name: 'settings', el: el, tab: 4, keys: keys, back: back, focusRoot: function () { return column || el; }, defaultFocus: function () { return cur.btn; } });
    setBg(BG_DEFAULT, true);
  }

  CS.views = {
    login: login, home: home, detail: detail, streams: streams, search: search, library: library, downloads: downloads, settings: settings, profiles: profiles, roll: rollOptions, airing: airing, together: together, browse: browse, topbar: topbar,
    home_: function () { return homeScreen; }
  };
})();
