/*
 * Crimson Stream — Proprietary & Confidential
 * Copyright (c) 2026 محمد. All rights reserved.
 * Unauthorized copying, sharing or use of this file, by any means, is strictly prohibited.
 */
/* Search with the random pick's choices (owner's request): the kind, country or form, genres, rating, time, length and "seen", plus
   «الأكثر مشاهدة», which puts first what the most people watched under whatever is chosen. The choices are buttons in one line; each
   opens a small list, as the source filter does. Asked of crimson-hub (/cat/find). The search screen itself is in views.js. */
/* Anime from AniList (the owner's wish, 2026-11-15: «فيه انميات تعرض ما تطلع»). TMDB missed much of a season: a title there needs an IMDb id,
   and a new season seldom has one. AniList keeps MyAnimeList's lists, each season a title of its own, with no key and pages that hold. It is
   asked by the device itself: AniList refuses the hub's Cloudflare addresses. Its titles open through the Anime Kitsu add-on (anilist:, see
   addons.js), whose episodes are kitsu: ones the stream add-ons play. Left out: adults' titles, the children's (its «Kids» tag) and clips under
   ten minutes an episode. Used for anime in «يعرض الآن» (views.js) and for a season in the search */
(function () {
  var URL = 'https://graphql.anilist.co';
  var GENRES = { action: 'Action', romance: 'Romance', comedy: 'Comedy', drama: 'Drama', mystery: 'Mystery', thriller: 'Thriller', horror: 'Horror',
    scifi: 'Sci-Fi', fantasy: 'Fantasy', adventure: 'Adventure' };
  /* what each title brings back */
  var FIELDS = 'id format title { english romaji } description(asHtml: false) coverImage { extraLarge large } bannerImage startDate { year } averageScore popularity status episodes nextAiringEpisode { airingAt episode } genres tags { name rank isAdult }';
  /* Anime made for sex are left out (the owner, 2026-11-29: «فيه افلام قذره جداً شيلها», then «لا تشيل انميات او افلام معروفة بس عشان
     عليها تصنيف ابيك تشيل الجنسية فعلا الي فيها قذارة معروفة»). AniList's isAdult is only for hentai (left out in the question). Its genre
     "Ecchi" is a label well-known shows carry too (Food Wars, My Dress-Up Darling, Mushoku Tensei), so it does not count by itself. What
     counts is what is in a show, by AniList's own tags and how strongly they fit (rank, 0–100): a sex act shown, ranked 40 or more (Redo of
     Healer, Interspecies Reviewers, Overflow), or ecchi with nudity ranked 85 or more (High School DxD, Prison School, Kill la Kill) */
  var SEX_ACTS = ['Fellatio', 'Cunnilingus', 'Handjob', 'Boobjob', 'Nakadashi', 'Defloration', 'Anal Sex', 'Group Sex', 'Threesome', 'Squirting',
    'Ahegao', 'Irrumatio', 'Facial', 'Fingering', 'Lactation', 'Futanari', 'Sex Toys', 'Public Sex'];
  function lewd(m) {
    var tags = m.tags || [], ecchi = (m.genres || []).indexOf('Ecchi') >= 0;
    return tags.some(function (t) {
      return t && ((t.isAdult && SEX_ACTS.indexOf(t.name) >= 0 && t.rank >= 40) || (ecchi && t.name === 'Nudity' && t.rank >= 85));
    });
  }
  /* the season a day falls in: winter is January to March */
  function seasonOf(d) {
    var m = d.getMonth() + 1;
    return { season: m <= 3 ? 'winter' : m <= 6 ? 'spring' : m <= 9 ? 'summer' : 'fall', year: d.getFullYear() };
  }
  /* one AniList title as a poster: its English name when it has one, the day of its next episode */
  /* which episode, of how many (util.js airingSay): the next one, or a season all out. No total: AniList does not know it (a long run) */
  function epOf(m) {
    var n = m.nextAiringEpisode && m.nextAiringEpisode.episode, of = m.episodes || 0;
    if (n) return { e: n, of: of >= n ? of : 0, end: of === n, out: false };
    return m.status === 'FINISHED' && of > 1 ? { e: of, of: of, end: true, out: true } : null;
  }
  function meta(m) {
    var t = m.title || {}, img = m.coverImage || {}, at = m.nextAiringEpisode && m.nextAiringEpisode.airingAt;
    return {
      id: 'anilist:' + m.id, type: m.format === 'MOVIE' ? 'movie' : 'series', name: t.english || t.romaji || '',
      poster: img.extraLarge || img.large || '', background: m.bannerImage || '', description: String(m.description || '').replace(/<[^>]+>/g, '').trim(),
      releaseInfo: m.startDate && m.startDate.year ? String(m.startDate.year) : '', imdbRating: m.averageScore ? (m.averageScore / 10).toFixed(1) : '',
      genres: [], kinds: m.genres || [], ep: epOf(m), nextAir: at ? new Date(at * 1000).toISOString().slice(0, 10) : '', pop: m.popularity || 0
    };
  }
  /* a page of 20; f holds status (RELEASING), season {season, year}, formats, genre, score (0–100), least popularity, sort, page.
     The list says whether more pages follow (more) */
  function page(f) {
    /* only the filters chosen go in the question (AniList refuses an empty one) */
    var defs = ['$page: Int', '$sort: [MediaSort]', '$formats: [MediaFormat]'];
    var args = ['type: ANIME', 'isAdult: false', 'tag_not_in: ["Kids"]', 'duration_greater: 9', 'sort: $sort', 'format_in: $formats'];
    var vars = { page: f.page || 1, sort: [f.sort || 'POPULARITY_DESC'], formats: f.formats || ['TV', 'ONA'] };
    function add(def, arg, name, v) { defs.push(def); args.push(arg); vars[name] = v; }
    if (f.status) add('$status: MediaStatus', 'status: $status', 'status', f.status);
    if (f.season) { add('$season: MediaSeason', 'season: $season', 'season', f.season.season.toUpperCase()); add('$year: Int', 'seasonYear: $year', 'year', f.season.year); }
    if (f.genre) add('$genre: String', 'genre: $genre', 'genre', f.genre);
    if (f.score) add('$score: Int', 'averageScore_greater: $score', 'score', f.score);
    if (f.pop) add('$pop: Int', 'popularity_greater: $pop', 'pop', f.pop);
    if (f.startAfter) add('$sa: FuzzyDateInt', 'startDate_greater: $sa', 'sa', f.startAfter);
    if (f.startBefore) add('$sb: FuzzyDateInt', 'startDate_lesser: $sb', 'sb', f.startBefore);
    var Q = 'query (' + defs.join(', ') + ') { Page(page: $page, perPage: 20) { pageInfo { hasNextPage } media(' + args.join(', ') + ') { ' + FIELDS + ' } } }';
    var ask = fetch(URL, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ query: Q, variables: vars }) })
      .then(function (r) { if (!r.ok) throw new Error('AniList ' + r.status); return r.json(); })
      .then(function (j) {
        var pg = j && j.data && j.data.Page;
        if (!pg) throw new Error('AniList');
        var out = (pg.media || []).filter(function (m) { return !lewd(m); }).map(meta).filter(function (m) { return m.poster && m.name; });
        out.more = !!(pg.pageInfo && pg.pageInfo.hasNextPage);
        return out;
      });
    var late = new Promise(function (ok, bad) { setTimeout(function () { bad(new Error('AniList: no answer')); }, 20000); });
    return Promise.race([ask, late]).then(asShows);
  }

  /* One card a show (the owner, 2026-11-16: «بلاك كلوفر الموسم الاول و الموسم الثاني منفصلين كل واحد في بطاقه»). AniList, Kitsu and
     MyAnimeList keep each season of a show as a title of its own, so their lists (here, and the anime add-ons' rows and search: addons.js
     catalog) showed one card a season. arm.haglund.dev knows each one's IMDb id, the one all the show's seasons share. A series' numbered
     season is shown by it: its card opens the whole show, every season on one page as Cinemeta has it (the stream and subtitle add-ons know these
     ids best), the seasons of one show make one card, and a later season's name loses the season's words. Its season goes along
     (openSeason), so the page opens on it. A title not found there keeps its own id. What it says is kept a month; a title it does not
     know yet is asked again after two days */
  var ARM = 'https://arm.haglund.dev/api/v2/ids', ARM_SITE = { anilist: 'anilist', kitsu: 'kitsu', mal: 'myanimelist' };
  var ANIME_ID = /^(anilist|kitsu|mal):(\d+)$/;
  function known(id) {
    var k = CS.cache.get('arm:' + id, 30 * 864e5);
    return k && !k.i && CS.cache.age('arm:' + id) > 2 * 864e5 ? null : k;
  }
  /* «Black Clover Season 2», «Oshi no Ko 3rd Season», «My Hero Academia: FINAL SEASON» → the show's own name */
  function showName(n) {
    var s = String(n).replace(/(?:\s*[:,]|\s+-)?\s*\b(?:(?:the\s+)?final\s+season|season\s*\d+|\d+(?:st|nd|rd|th)\s+season|part\s*\d+|cour\s*\d+)\b[\s\S]*$/i, '')
      .replace(/\s+(?:II|III|IV|V|VI|VII)$/, '').trim();
    return s.length >= 2 ? s : n;
  }
  function isAnime(m) { return !!m && m.type === 'series' && ANIME_ID.test(m.id || ''); }
  /* a list of titles with each anime series under its show's IMDb id, each show once; other titles as they were */
  function asShows(list) {
    var ask = [], asking = {};
    list.forEach(function (m) {
      if (!isAnime(m) || known(m.id) || asking[m.id]) return;
      var p = ANIME_ID.exec(m.id), o = {};
      o[ARM_SITE[p[1]]] = +p[2];
      asking[m.id] = 1;
      ask.push({ id: m.id, q: o });
    });
    ask = ask.slice(0, 100);
    var got = !ask.length ? Promise.resolve() : CS.fetchJson(ARM, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(ask.map(function (a) { return a.q; })), timeout: 8000 })
      .then(function (r) {
        ask.forEach(function (a, i) {
          var x = r && r[i];
          CS.cache.set('arm:' + a.id, x && /^tt\d+$/.test(x.imdb || '') ? { i: x.imdb, s: +(x['thetvdb-season'] || x['themoviedb-season']) || 0 } : { i: '' });
        });
      }, function (e) { CS.log('IMDb ids of the anime not read', e.message); });
    return got.then(function () {
      var seen = {}, out = [], card = {};
      list.forEach(function (m) {
        var k = isAnime(m) && known(m.id);
        /* a season of the show (a special or a recap, season 0 there, stays a card of its own). The card keeps the first season's place,
           picture and season; its name is the earliest season's, the show's own («Kimetsu no Yaiba», not one arc's «…: Yuukaku-hen») */
        if (k && k.i && k.s >= 1) {
          var c = card[k.i];
          if (c) { if (k.s < c.s) { c.s = k.s; c.m.name = k.s > 1 ? showName(m.name) : m.name; } return; }
          card[k.i] = { s: k.s, m: m };
          m.id = k.i;
          if (k.s > 1) m.name = showName(m.name);
          m.openSeason = k.s;
        }
        if (m.id && seen[m.id]) return;
        if (m.id) seen[m.id] = 1;
        out.push(m);
      });
      /* how far the list reached is as it was, so the next page starts after it */
      out.pageSize = list.pageSize || list.length;
      if ('more' in list) out.more = list.more;
      if ('total' in list) out.total = list.total;
      return out;
    });
  }
  /* The home page's anime row (the owner, 2026-11-18: «ابي الاشهر هذا الموسم … يتحدث من نفسه اذا دخلنا في موسم جديد … فيه اعمال تكون على
     موسمين … مابيه يختفي وهو لازال يعرض»): this season's anime, the most popular first, going on to the season's last, and with them the
     shows that began in the year before and are still airing (a second cour, a long run), so one does not drop out half-way. Two AniList lists
     merged by popularity, a page at a time. The season is today's, so a new one starts its own list by itself. A show airing for longer than a
     year (One Piece) is left out: it would head every season's list */
  var SEASON_START = { winter: '0101', spring: '0401', summer: '0701', fall: '1001' };
  var SEASON_NAME = { winter: 'الشتاء', spring: 'الربيع', summer: 'الصيف', fall: 'الخريف' };
  function seasonList(day) {
    var s = seasonOf(day || new Date()), from = +(s.year + SEASON_START[s.season]), yearBefore = +((s.year - 1) + SEASON_START[s.season]);
    var parts = [
      { f: { season: s }, items: [], page: 0, more: true },
      { f: { status: 'RELEASING', startAfter: yearBefore, startBefore: from }, items: [], page: 0, more: true }
    ];
    var out = [], seen = {}, queue = Promise.resolve();
    function refill(p) {
      p.page++;
      return page(Object.assign({ page: p.page, sort: 'POPULARITY_DESC' }, p.f)).then(function (list) {
        p.items = p.items.concat(list);
        p.more = !!list.more;
      }, function (e) { p.more = false; p.failed = e; });
    }
    /* the merged list up to `need` titles: the more popular of the two lists' next ones each time */
    function fill(need) {
      while (out.length < need) {
        var empty = parts.filter(function (p) { return !p.items.length && p.more; });
        if (empty.length) return Promise.all(empty.map(refill)).then(function () { return fill(need); });
        var have = parts.filter(function (p) { return p.items.length; });
        if (!have.length) break;
        var best = have.reduce(function (a, b) { return (b.items[0].pop || 0) > (a.items[0].pop || 0) ? b : a; });
        var m = best.items.shift();
        if (!seen[m.id]) { seen[m.id] = 1; out.push(m); }
      }
      if (!out.length && parts.every(function (p) { return p.failed; })) return Promise.reject(parts[0].failed);
      return Promise.resolve();
    }
    return {
      id: s.year + '-' + s.season, label: SEASON_NAME[s.season],
      /* a page of 20 from `skip` (one ask at a time: the pages follow on from each other); empty when the season is all shown */
      ask: function (skip) {
        skip = skip || 0;
        var got = queue.then(function () { return fill(skip + 20); }).then(function () {
          var pg = out.slice(skip, skip + 20);
          pg.pageSize = pg.length;
          return pg;
        });
        queue = got.then(null, function () { /* a failed ask does not hold up the next */ });
        return got;
      }
    };
  }
  /* «أعمال الاستديو» (the owner, 2026-12-09: «ابي ميزة جديدة داخل كل عمل انمي اذا دخلت بطاقة اي عمل انمي يطلع زر اعمال الاستديو»), and
     «أعمال الكاتب» (the same day: «اضف ايضاً خيار اعمال من نفس الكاتب»): the studios that animated an anime and the writer of its story,
     by AniList, and what each one made, the best known first. The writer is the author of what it was made from (the manga's: Isayama,
     Gotouge), AniList's «Original Creator» or «Original Story»; an anime made for the screen with none has the writer of its scripts
     («Series Composition»). A title opened from Cinemeta (an IMDb id)
     is found on AniList through arm.haglund.dev, every season of it, so a show two studios made (Attack on Titan: WIT, then MAPPA) has both,
     the earlier first. Only the studio that made the animation counts (AniList's isMain), not the companies that paid for it. An IMDb title
     is looked up only when it is animated; arm then tells an anime from a cartoon (Arcane: none there). Kept: a title's AniList ids a month
     (two days when arm has none yet), its studios and writers a week */
  var ANIME_GENRE = /^(animation|anime|رسوم متحركة|أنمي|انمي)$/i;
  function mightBeAnime(m) {
    if (!m || !m.id) return false;
    if (ANIME_ID.test(m.id)) return true;
    return /^tt\d+$/.test(m.id) && (m.genres || []).some(function (g) { return ANIME_GENRE.test(String(g).trim()); });
  }
  function ask(Q, vars) {
    var got = fetch(URL, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ query: Q, variables: vars }) })
      .then(function (r) { if (!r.ok) throw new Error('AniList ' + r.status); return r.json(); })
      .then(function (j) { if (!j || !j.data) throw new Error('AniList'); return j.data; });
    var late = new Promise(function (ok, bad) { setTimeout(function () { bad(new Error('AniList: no answer')); }, 20000); });
    return Promise.race([got, late]);
  }
  function aniIds(m) {
    var p = ANIME_ID.exec(m.id);
    if (p && p[1] === 'anilist') return Promise.resolve([+p[2]]);
    var key = 'arm-ani:' + m.id, kept = CS.cache.get(key, 30 * 864e5);
    if (kept && (kept.length || CS.cache.age(key) < 2 * 864e5)) return Promise.resolve(kept);
    var url = p ? ARM + '?source=' + ARM_SITE[p[1]] + '&id=' + p[2] : 'https://arm.haglund.dev/api/v2/imdb?id=' + m.id + '&include=anilist';
    return CS.fetchJson(url, { timeout: 8000 }).then(function (r) {
      var ids = (Array.isArray(r) ? r : [r]).map(function (x) { return x && +x.anilist; }).filter(Boolean);
      CS.cache.set(key, ids);
      return ids;
    });
  }
  /* {studios: [{id, name}], writers: [{id, name}]}, those of the earliest season first; none for a title that is not an anime, or when it
     cannot be told now */
  var ORIGINAL = /^original (creator|story)\b/i, SCRIPTS = /^series composition\b/i;
  function makersOf(m) {
    var none = { studios: [], writers: [] };
    if (!mightBeAnime(m)) return Promise.resolve(none);
    var key = 'makers:' + m.id, kept = CS.cache.get(key, 7 * 864e5);
    if (kept) return Promise.resolve(kept);
    return aniIds(m).then(function (ids) {
      if (!ids.length) return none;
      return ask('query ($ids: [Int]) { Page(perPage: 50) { media(id_in: $ids, type: ANIME) { id startDate { year month day } studios(isMain: true) { nodes { id name } } ' +
        'staff(perPage: 8, sort: [RELEVANCE]) { edges { role node { id name { full } } } } } } }', { ids: ids.slice(0, 50) }).then(function (d) {
        var day = function (x) { var s = x.startDate || {}; return s.year ? s.year * 1e4 + (s.month || 12) * 100 + (s.day || 31) : 1e9; };
        var media = ((d.Page && d.Page.media) || []).slice().sort(function (a, b) { return day(a) - day(b); });
        var out = { studios: [], writers: [] }, seen = {};
        function put(list, kind, id, name) {
          if (!id || !name || seen[kind + id]) return;
          seen[kind + id] = 1;
          list.push({ id: id, name: name });
        }
        function writers(rx) {
          media.forEach(function (x) {
            ((x.staff && x.staff.edges) || []).forEach(function (e) { if (e && e.node && rx.test(e.role || '')) put(out.writers, 'w', e.node.id, e.node.name && e.node.name.full); });
          });
        }
        media.forEach(function (x) { ((x.studios && x.studios.nodes) || []).forEach(function (st) { if (st) put(out.studios, 's', st.id, st.name); }); });
        writers(ORIGINAL);
        if (!out.writers.length) writers(SCRIPTS);
        out.studios = out.studios.slice(0, 4);
        out.writers = out.writers.slice(0, 2);
        CS.cache.set(key, out);
        return out;
      });
    }).then(null, function (e) { CS.log('studio and writer not read', m.id, e && e.message); return none; });
  }
  /* what a studio or a writer made, a page at a time (fn() -> a list, [] at the end), the best known first, each show once (asShows). A
     writer's are those they wrote: the story it was made from, or its scripts (not those they only drew or directed). Left out as in the
     other anime lists: adults' titles, those made for sex, the children's, clips under ten minutes; and what has not come out yet, and
     the specials and OVAs (seldom found by the stream add-ons) */
  var WORK_FORMATS = ['TV', 'ONA', 'MOVIE'];
  var WROTE = /^(original creator|original story|story|script|screenplay|series composition)(\s*\((?![^)]*\bep)[^)]*\))?$/i;
  function watchable(x) {
    return !!x && x.type === 'ANIME' && !x.isAdult && WORK_FORMATS.indexOf(x.format) >= 0 && !(x.duration && x.duration < 10) &&
      x.status !== 'NOT_YET_RELEASED' && x.status !== 'CANCELLED' && !(x.tags || []).some(function (t) { return t && t.name === 'Kids'; }) && !lewd(x);
  }
  function worksOf(kind, id) {
    var at = 1, over = false, NODE = FIELDS + ' type isAdult duration status';
    var Q = kind === 'writer'
      ? 'query ($id: Int, $page: Int) { Staff(id: $id) { staffMedia(sort: [POPULARITY_DESC], type: ANIME, page: $page, perPage: 50) { pageInfo { hasNextPage } edges { staffRole node { ' + NODE + ' } } } } }'
      : 'query ($id: Int, $page: Int) { Studio(id: $id) { media(sort: [POPULARITY_DESC], isMain: true, page: $page, perPage: 25) { pageInfo { hasNextPage } nodes { ' + NODE + ' } } } }';
    function one(left) {
      if (over) return Promise.resolve([]);
      return ask(Q, { id: id, page: at++ }).then(function (d) {
        var c = kind === 'writer' ? d.Staff && d.Staff.staffMedia : d.Studio && d.Studio.media, nodes;
        if (!c || !c.pageInfo || !c.pageInfo.hasNextPage) over = true;
        if (kind === 'writer') {
          var had = {};
          nodes = ((c && c.edges) || []).filter(function (e) { return e && e.node && WROTE.test(String(e.staffRole || '').trim()) && !had[e.node.id] && (had[e.node.id] = 1); })
            .map(function (e) { return e.node; });
        } else nodes = (c && c.nodes) || [];
        var out = nodes.filter(watchable).map(meta).filter(function (x) { return x.poster && x.name; });
        /* a page all left out goes on to the next: an empty one would end the list */
        return out.length || over || left <= 1 ? out : one(left - 1);
      });
    }
    return function () { return one(4).then(asShows); };
  }
  /* «ذات صلة» (the owner, 2026-12-09: «في اعمال زي كيميتسو اعماله منفصلة لازم ابحث في كل بطاقه وكل فلم و موسم»): the rest of an
     anime's story, at the foot of its page: its seasons, arcs, films, OVAs and specials, in the order they came out. AniList links each
     one to the next (sequel, prequel, side story, parent), so the chain is walked from the title's own entries (every season of an IMDb
     title, through arm), a link at a time, at most CHAIN_ROUNDS asks and CHAIN_MAX entries; another version of the story (alternative)
     and a spin-off are listed but not walked from, or a big franchise would bring everything. Left out: the title itself, what has not
     come out, adults' titles and those made for sex, the children's, clips under ten minutes, music videos. Kept a week */
  var WALK = { SEQUEL: 1, PREQUEL: 1, SIDE_STORY: 1, PARENT: 1 }, LEAF = { ALTERNATIVE: 1, SPIN_OFF: 1, SUMMARY: 1 };
  var CHAIN_ROUNDS = 12, CHAIN_MAX = 60, RELATED_FORMATS = ['TV', 'ONA', 'MOVIE', 'OVA', 'SPECIAL'];
  function relatedFits(x) {
    return !!x && x.type === 'ANIME' && !x.isAdult && RELATED_FORMATS.indexOf(x.format) >= 0 && !(x.duration && x.duration < 10) &&
      x.status !== 'NOT_YET_RELEASED' && x.status !== 'CANCELLED' && !(x.tags || []).some(function (t) { return t && t.name === 'Kids'; }) && !lewd(x);
  }
  function chain(ids, ask1) {
    var got = {}, leaf = {}, front = ids.slice(), rounds = 0;
    function round() {
      if (!front.length || rounds >= CHAIN_ROUNDS || Object.keys(got).length >= CHAIN_MAX) return Promise.resolve(got);
      rounds++;
      var now = front.slice(0, 50);
      front = [];
      return ask1(now).then(function (media) {
        media.forEach(function (x) { if (x && x.id) got[x.id] = x; });
        media.forEach(function (x) {
          if (!x || leaf[x.id]) return;
          ((x.relations && x.relations.edges) || []).forEach(function (e) {
            var n = e && e.node, t = e && e.relationType;
            if (!n || n.type !== 'ANIME' || got[n.id] || front.indexOf(n.id) >= 0 || !(WALK[t] || LEAF[t])) return;
            if (LEAF[t]) leaf[n.id] = 1; else delete leaf[n.id];
            front.push(n.id);
          });
        });
        return round();
      });
    }
    return round();
  }
  var FORM_WORDS = { MOVIE: 'فلم', OVA: 'أوفا', SPECIAL: 'حلقة خاصة', ONA: 'مسلسل', TV: 'مسلسل' };
  function relatedOf(m) {
    if (!mightBeAnime(m)) return Promise.resolve([]);
    var key = 'related:' + m.id, kept = CS.cache.get(key, 7 * 864e5);
    var list = kept ? Promise.resolve(kept) : aniIds(m).then(function (ids) {
      if (!ids.length) return [];
      var self = {};
      ids.forEach(function (id) { self[id] = 1; });
      return chain(ids, function (now) {
        return ask('query ($ids: [Int]) { Page(perPage: 50) { media(id_in: $ids, type: ANIME) { ' + FIELDS + ' type isAdult duration status startDate { year month day } ' +
          'relations { edges { relationType node { id type } } } } } }', { ids: now }).then(function (d) { return (d.Page && d.Page.media) || []; });
      }).then(function (got) {
        var day = function (x) { var s = x.startDate || {}; return s.year ? s.year * 1e4 + (s.month || 12) * 100 + (s.day || 31) : 1e9; };
        var out = Object.keys(got).map(function (k) { return got[k]; })
          /* the title's own entry is left out; an IMDb title's seasons are the show itself, left out below by its id */
          .filter(function (x) { return !(self[x.id] && !/^tt/.test(m.id)) && relatedFits(x); })
          .sort(function (a, b) { return day(a) - day(b); })
          .map(function (x) {
            var o = meta(x);
            o.description = o.description.slice(0, 200);
            o.form = FORM_WORDS[x.format] || '';
            return o;
          })
          .filter(function (x) { return x.poster && x.name; });
        CS.cache.set(key, out);
        return out;
      });
    });
    /* each show once, as on every list (a season with an IMDb id opens the whole show); the title itself is not listed */
    return list.then(function (l) { return asShows(l.map(function (x) { return Object.assign({}, x); })); })
      .then(function (l) { return l.filter(function (x) { return x.id !== m.id; }); })
      .then(null, function (e) { CS.log('related titles not read', m.id, e && e.message); return []; });
  }
  /* the names of one story's works without the words they all begin with: «Demon Slayer -Kimetsu no Yaiba- The Movie: Mugen Train» and
     «Demon Slayer: Kimetsu no Yaiba Infinity Castle» → «The Movie: Mugen Train», «Infinity Castle». Words are compared without their
     marks; a name that is all shared words (the show's own) stays whole. At least two shared words, or nothing is cut */
  function shortNames(names) {
    var words = function (s) { return String(s || '').split(/\s+/).filter(Boolean); };
    var bare = function (w) { return w.toLowerCase().replace(/[^\w؀-ۿ]+/g, ''); };
    var lists = names.map(function (s) { return words(s).map(bare).filter(Boolean); });
    var k = 0;
    while (lists.length && lists.every(function (l) { return k < l.length && l[k] === lists[0][k]; })) k++;
    return names.map(function (s) {
      if (k < 2) return s;
      var w = words(s), n = 0, i = 0;
      while (i < w.length && n < k) { if (bare(w[i])) n++; i++; }
      var rest = w.slice(i).join(' ').replace(/^[\s\-–:·,|]+/, '').trim();
      return rest.length >= 2 ? rest : s;
    });
  }
  CS.anilist = { page: page, seasonOf: seasonOf, seasonList: seasonList, GENRES: GENRES, showName: showName, shows: asShows, isAnime: isAnime, lewd: lewd,
    makersOf: makersOf, worksOf: worksOf, mightBeAnime: mightBeAnime, watchable: watchable, WROTE: WROTE, relatedOf: relatedOf, chain: chain, shortNames: shortNames };
})();

(function () {
  var h = CS.h;
  var DEFAULTS = { kind: 'all', form: 'any', country: '', genres: [], min: 0, era: '', season: '', short: false, sort: 'popular', hideSeen: false };
  var KINDS = [['all', 'الكل'], ['movie', 'أفلام'], ['series', 'مسلسلات'], ['anime', 'أنمي']];
  var FORMS = [['any', 'أي واحد'], ['series', 'مسلسل'], ['movie', 'فيلم']];
  var COUNTRIES = [['', 'أي بلد'], ['KR', 'كوري'], ['JP', 'ياباني'], ['US', 'أمريكي'], ['GB', 'بريطاني'], ['TR', 'تركي'], ['IN', 'هندي'], ['ES', 'إسباني'], ['TH', 'تايلندي'], ['CN', 'صيني'], ['FR', 'فرنسي']];
  var GENRES = [['', 'الكل'], ['action', 'أكشن'], ['romance', 'رومانسي'], ['comedy', 'كوميديا'], ['drama', 'دراما'], ['crime', 'جريمة'], ['mystery', 'غموض'], ['thriller', 'إثارة'],
    ['horror', 'رعب'], ['scifi', 'خيال علمي'], ['fantasy', 'فانتازيا'], ['adventure', 'مغامرة'], ['family', 'عائلي'], ['history', 'تاريخي'], ['war', 'حرب'], ['documentary', 'وثائقي']];
  var MINS = [[0, 'أي تقييم'], [6, '★ 6 وفوق'], [7, '★ 7 وفوق'], [7.5, '★ 7.5 وفوق'], [8, '★ 8 وفوق']];
  var ERAS = [['', 'أي وقت'], ['new', 'آخر 3 سنين'], ['2010', 'العشرية الماضية'], ['2000', 'الألفينات'], ['old', 'قبل 2000']];
  var LENGTHS = [[false, 'أي مدة'], [true, 'أقل من ساعة ونص']];
  var SEEN = [[false, 'يطلع'], [true, 'لا تطلعه']];
  /* an anime season (the owner's wish): the next one, this one, and the two years before. Winter is January to March */
  var SEASON_NAMES = { winter: 'شتاء', spring: 'ربيع', summer: 'صيف', fall: 'خريف' }, SEASON_ORDER = ['winter', 'spring', 'summer', 'fall'];
  function seasons() {
    var d = new Date(), y = d.getFullYear(), i = Math.floor(d.getMonth() / 3), out = [['', 'أي موسم']];
    for (var k = 1; k >= -8; k--) {
      var n = y * 4 + i + k, sy = Math.floor(n / 4), s = SEASON_ORDER[n - sy * 4];
      out.push([sy + '-' + s, SEASON_NAMES[s] + ' ' + sy + (k === 1 ? ' (الجاي)' : k === 0 ? ' (الحين)' : '')]);
    }
    return out;
  }
  function seasonWords(v) { var m = /^(\d{4})-(\w+)$/.exec(v || ''); return m ? SEASON_NAMES[m[2]] + ' ' + m[1] : ''; }

  function words(list, v) { var x = list.filter(function (o) { return o[0] === v; })[0]; return x ? x[1] : ''; }

  /* the choices as last left, anything missing filled in */
  function choices() {
    var c = Object.assign({}, DEFAULTS, CS.settings.searchFind || {});
    c.genres = Array.isArray(c.genres) ? c.genres.slice() : [];
    return c;
  }
  function save(c) { CS.settings.searchFind = c; CS.saveSettings(); }
  /* the length is about films only */
  function shortApplies(c) { return c.kind === 'movie' || (c.kind === 'anime' && c.form === 'movie'); }
  /* anything chosen at all: then the hub answers instead of the add-ons' search */
  function active(c) {
    return c.kind !== 'all' || !!c.country || c.genres.length > 0 || !!c.min || !!c.era || (c.kind === 'anime' && !!c.season) || (c.short && shortApplies(c)) || c.sort === 'watched' || !!c.hideSeen;
  }

  /* the hub's address for these choices, a name if one is typed, and a page */
  function query(c, text, page) {
    var p = ['kind=' + c.kind, 'sort=' + c.sort, 'page=' + (page || 1)];
    if (text) p.push('q=' + encodeURIComponent(text));
    if (c.kind === 'anime') { p.push('form=' + (c.form || 'any')); if (c.season) p.push('season=' + c.season); }
    else if (c.country) p.push('country=' + c.country);
    if (c.genres.length) p.push('genres=' + c.genres.join(','));
    if (c.min) p.push('min=' + c.min);
    if (c.era && !(c.kind === 'anime' && c.season)) p.push('era=' + c.era);
    if (c.short && shortApplies(c) && !text) p.push('short=1');
    return '/cat/find?' + p.join('&');
  }

  /* a page of titles, skip counted the way the app's lists count it; the seen ones left out when that is asked */
  function page(c, text, skip) {
    var first = Math.floor((skip || 0) / 20) + 1, got = [], n = 0;
    /* an anime season with no name typed: AniList's whole list of it (above) */
    if (c.kind === 'anime' && c.season && !text) {
      var sm = /^(\d{4})-(\w+)$/.exec(c.season);
      return CS.anilist.page({ season: { season: sm[2], year: +sm[1] }, page: first, sort: 'POPULARITY_DESC',
        formats: c.form === 'movie' ? ['MOVIE'] : c.form === 'series' ? ['TV', 'ONA'] : ['TV', 'ONA', 'MOVIE'], genre: CS.anilist.GENRES[c.genres[0]] || null, score: c.min ? c.min * 10 : null
      }).then(function (metas) {
        var out = c.hideSeen ? metas.filter(function (m) { return !CS.roll.seen(m.id); }) : metas;
        out.pageSize = 20;
        return out;
      });
    }
    /* an anime season: a page of TMDB's holds few of it (the long-running shows airing then are left out), so the next pages are taken
       until a dozen came, four at most; pageSize says how many were used, so the next ask starts after them */
    var many = c.kind === 'anime' && !!c.season && !text;
    function one() {
      return CS.fetchJson(CS.config.hubUrl + query(c, text, first + n), { timeout: 20000 }).then(function (r) {
        n++;
        Array.prototype.push.apply(got, (r && r.metas) || []);
        if (many && got.length < 12 && n < 4 && r && r.pages >= first + n) return one();
        return r;
      });
    }
    return one().then(function (r) {
      var metas = got;
      if (c.hideSeen) metas = metas.filter(function (m) { return !CS.roll.seen(m.id); });
      metas.pageSize = 20 * n;
      metas.total = r && r.total;
      return metas;
    });
  }

  /* the row's name: what is shown, in one line */
  function title(c, text) {
    var what = c.kind === 'anime' ? (c.form === 'movie' ? 'أفلام أنمي' : c.form === 'series' ? 'مسلسلات أنمي' : 'أنمي') : (c.kind === 'all' ? 'أفلام ومسلسلات' : words(KINDS, c.kind));
    if (c.kind !== 'anime' && c.country) what += ' — ' + words(COUNTRIES, c.country);
    var bits = [c.sort === 'watched' ? 'الأكثر مشاهدة' : text ? 'نتائج «' + text + '»' : 'الأشهر الحين', what];
    if (c.sort === 'watched' && text) bits.splice(1, 0, '«' + text + '»');
    if (c.genres.length) bits.push(c.genres.map(function (g) { return words(GENRES, g); }).join(' أو '));
    if (c.min) bits.push(words(MINS, c.min));
    if (c.kind === 'anime' && c.season) bits.push('موسم ' + seasonWords(c.season));
    else if (c.era) bits.push(words(ERAS, c.era));
    if (c.short && shortApplies(c) && !text) bits.push('أقل من ساعة ونص');
    return bits.join(' · ');
  }

  /* a box of one choice's values; several = genres, chosen and let go in place, Back or «تم» closes */
  function pick(name, list, isOn, choose, several) {
    /* all of them seen at once, side by side: nothing to slide through */
    var cols = list.length > 6 ? 4 : list.length > 4 ? 3 : list.length;
    var track = h('div.find-picks.cols-' + cols);
    function draw() {
      var keep = CS.nav.current(), at = keep && keep._v;
      track.innerHTML = '';
      list.forEach(function (o) {
        var on = isOn(o[0]);
        var b = h('button.find-pick.f' + (on ? '.on' : ''), { 'aria-pressed': on ? 'true' : 'false', onclick: function () {
          choose(o[0]);
          if (several && o[0]) { draw(); return; }
          CS.nav.pop();
        } }, on ? CS.iconKids('check', o[1]) : o[1]);
        b._on = on;
        b._v = o[0];
        track.appendChild(b);
      });
      var back = at != null ? Array.prototype.filter.call(track.children, function (x) { return x._v === at; })[0] : null;
      if (back) CS.nav.focus(back, 'no-scroll');
    }
    draw();
    var modal = h('section.screen.confirm', null, h('div.confirm-box.find-box', null, [
      h('div.find-head', null, [h('h2.find-name', { text: name }), several ? h('span.find-hint', { text: 'اختر أكثر من واحد' }) : null]),
      track,
      several ? h('button.btn.primary.f.find-done', { onclick: function () { CS.nav.pop(); } }, 'تم') : null
    ]));
    CS.nav.push({ name: 'filter-pick', modal: true, el: modal, defaultFocus: function () {
      return Array.prototype.filter.call(track.children, function (x) { return x._on; })[0] || track.firstChild;
    } });
  }

  /* the line of buttons. changed(c) runs after every change, with the choices as saved */
  function bar(changed) {
    var c = choices(), opened = null;
    var el = h('div.row.group.find-bar', { 'data-key': 'find' });
    function set(f) { return function (v) { f(v); save(c); draw(); changed(c); }; }
    /* not chosen: its name alone; chosen: what was chosen, in bone */
    function btn(key, name, value, on, onclick) {
      return h('button.chip.f.filter-btn' + (on ? '.on' : ''), { 'data-key': key, 'aria-label': name + ': ' + value, onclick: function () { opened = key; onclick(); } }, [
        h('span', { text: !on ? name : key === 'seen' ? 'بدون اللي شفته' : value }), h('span.ico-wrap', { html: CS.icon('chevron') })
      ]);
    }
    function draw() {
      var cur = CS.nav.current(), key = cur && cur.dataset && el.contains(cur) ? cur.dataset.key : null;
      var kids = [];
      /* the switch the owner asked for comes first: it works with any of the others */
      kids.push(h('button.chip.f.filter-btn.find-watched' + (c.sort === 'watched' ? '.on' : ''), { 'data-key': 'sort', 'aria-pressed': c.sort === 'watched' ? 'true' : 'false',
        onclick: set(function () { c.sort = c.sort === 'watched' ? 'popular' : 'watched'; }) }, c.sort === 'watched' ? CS.iconKids('check', 'الأكثر مشاهدة') : 'الأكثر مشاهدة'));
      kids.push(btn('kind', 'النوع', words(KINDS, c.kind), c.kind !== 'all', function () { pick('النوع', KINDS, function (v) { return v === c.kind; }, set(function (v) { c.kind = v; })); }));
      if (c.kind === 'anime') kids.push(btn('form', 'الشكل', words(FORMS, c.form), c.form !== 'any', function () { pick('الشكل', FORMS, function (v) { return v === c.form; }, set(function (v) { c.form = v; })); }));
      else kids.push(btn('country', 'البلد', words(COUNTRIES, c.country), !!c.country, function () { pick('البلد', COUNTRIES, function (v) { return v === c.country; }, set(function (v) { c.country = v; })); }));
      kids.push(btn('genres', 'التصنيف', c.genres.length ? (c.genres.length > 2 ? c.genres.length + ' تصنيفات' : c.genres.map(function (g) { return words(GENRES, g); }).join('، ')) : 'الكل', c.genres.length > 0, function () {
        pick('التصنيف', GENRES, function (v) { return v ? c.genres.indexOf(v) >= 0 : !c.genres.length; }, set(function (v) { c.genres = CS.roll.toggleGenre(c.genres, v); }), true);
      }));
      kids.push(btn('min', 'التقييم', words(MINS, c.min), !!c.min, function () { pick('أقل تقييم', MINS, function (v) { return v === c.min; }, set(function (v) { c.min = v; })); }));
      /* anime: its season in place of the period (one or the other) */
      if (c.kind === 'anime') kids.push(btn('season', 'الموسم', c.season ? seasonWords(c.season) : 'أي موسم', !!c.season, function () {
        pick('الموسم', seasons(), function (v) { return v === (c.season || ''); }, set(function (v) { c.season = v; }));
      }));
      if (!(c.kind === 'anime' && c.season)) kids.push(btn('era', 'الفترة', words(ERAS, c.era), !!c.era, function () { pick('الفترة', ERAS, function (v) { return v === c.era; }, set(function (v) { c.era = v; })); }));
      if (shortApplies(c)) kids.push(btn('short', 'المدة', words(LENGTHS, !!c.short), !!c.short, function () { pick('المدة', LENGTHS, function (v) { return v === !!c.short; }, set(function (v) { c.short = v; })); }));
      kids.push(btn('seen', 'اللي شفته', words(SEEN, !!c.hideSeen), !!c.hideSeen, function () { pick('اللي شفته', SEEN, function (v) { return v === !!c.hideSeen; }, set(function (v) { c.hideSeen = v; })); }));
      if (active(c)) kids.push(h('button.chip.f.filter-clear', { 'data-key': 'clear', onclick: set(function () {
        Object.keys(DEFAULTS).forEach(function (k) { c[k] = k === 'genres' ? [] : DEFAULTS[k]; });
      }) }, 'امسح الفلاتر'));
      el.innerHTML = '';
      el.appendChild(h('div.filter-btns', null, kids));
      var back = key ? el.querySelector('.f[data-key="' + key + '"]') || el.querySelector('.f') : null;
      if (back) CS.nav.focus(back, 'no-scroll');
      /* a choice made in a box over the page: closing it comes back to its own button, drawn anew meanwhile */
      else if (opened) {
        var own = el.querySelector('.f[data-key="' + opened + '"]');
        CS.nav.stack.forEach(function (s) { if (own && s.el && s.el.contains(el)) s.lastFocus = own; });
      }
    }
    draw();
    return el;
  }

  CS.find = { DEFAULTS: DEFAULTS, choices: choices, active: active, query: query, page: page, title: title, bar: bar, shortApplies: shortApplies };
})();
