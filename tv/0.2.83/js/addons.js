/*
 * Crimson Stream — Proprietary & Confidential
 * Copyright (c) 2026 محمد. All rights reserved.
 * Unauthorized copying, sharing or use of this file, by any means, is strictly prohibited.
 */
/* Your Stremio add-ons: the list from the account, and asking them for rows, title pages, sources and subtitles. */
(function () {
  /* used only before sign-in (and in the PC preview) */
  var DEFAULT_URLS = [
    'https://v3-cinemeta.strem.io/manifest.json',
    'https://opensubtitles-v3.strem.io/manifest.json',
    CS.config.arabicSubsUrl + '/p/manifest.json'
  ];
  var SPEEDER_ID = CS.config.speederId;
  var SUBS_ID = CS.config.arabicSubsId;
  var OS_ID = 'org.stremio.opensubtitlesv3', OS_URL = 'https://opensubtitles-v3.strem.io'; /* English subtitles (subtitles, below) */
  /* add-ons that only work inside Stremio itself */
  var SKIP_IDS = { 'org.stremio.local': 1 };
  /* live kinds (sports, TV channels, events): their rows are a section of their own («رياضة», views.js), never the home page's,
     and they stay out of the general search (a film's name is not asked of every sport's list) */
  var LIVE_TYPES = { sport: 1, tv: 1, events: 1 };
  /* a live match's page, kept a little while in memory only: moving across its row asks for each card's page */
  var livePages = {};

  var list = [];

  function base(url) { return url.replace(/\/manifest\.json(\?.*)?$/, ''); }
  function wrap(a) { return { transportUrl: a.transportUrl, base: base(a.transportUrl), manifest: a.manifest, flags: a.flags || {} }; }

  /* our Arabic add-on is asked at its present address (config.js), whatever address the account holds. It moved on 2026-11-09, and an
     account that got it before that still holds the first address: every version, the newest too, went on asking it there (the owner,
     2026-12-27: Crimson is never to use that server again). It stays the same page of it (the root, /p, /u/…, /d-…), and the account
     itself is not changed. An account that has it at the present address too keeps that one only */
  function moved(addons) {
    var home = CS.config.arabicSubsUrl;
    function ours(a) { return !!a.manifest && a.manifest.id === SUBS_ID; }
    function there(a) { return String(a.transportUrl).indexOf(home + '/') === 0; }
    var has = addons.some(function (a) { return ours(a) && there(a); });
    return addons.filter(function (a) { return !has || !ours(a) || there(a); }).map(function (a) {
      if (!ours(a) || there(a)) return a;
      return { transportUrl: String(a.transportUrl).replace(/^[a-z]+:\/\/[^\/]+/i, home), manifest: a.manifest, flags: a.flags };
    });
  }

  function resourceOf(addon, name) {
    var res = addon.manifest.resources || [];
    for (var i = 0; i < res.length; i++) {
      var r = res[i];
      if (r === name) return { name: name };
      if (r && r.name === name) return r;
    }
    return null;
  }
  function supports(addon, name, type, id) {
    if (SKIP_IDS[addon.manifest.id]) return false;
    var r = resourceOf(addon, name);
    if (!r) return false;
    var types = r.types || addon.manifest.types || [];
    if (type && types.length && types.indexOf(type) < 0) return false;
    var pre = r.idPrefixes || addon.manifest.idPrefixes;
    if (id && pre && pre.length && !pre.some(function (p) { return id.indexOf(p) === 0; })) return false;
    return true;
  }

  function extraStr(extra) {
    if (!extra) return '';
    var parts = [];
    for (var k in extra) if (extra[k] !== undefined && extra[k] !== null && extra[k] !== '') parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(extra[k]));
    return parts.length ? '/' + parts.join('&') : '';
  }
  var KITSU_META = { base: 'https://anime-kitsu.strem.fun', manifest: { id: 'community.anime.kitsu', name: 'Anime Kitsu', resources: ['meta'], types: ['series', 'movie'], idPrefixes: ['kitsu', 'anilist', 'mal'] } };
  function url(addon, resource, type, id, extra) {
    return addon.base + '/' + resource + '/' + encodeURIComponent(type) + '/' + encodeURIComponent(id) + extraStr(extra) + '.json';
  }

  /* a catalog that cannot be listed without something typed or chosen first */
  function needsInput(c) {
    return (c.extraRequired || []).length > 0 || (c.extra || []).some(function (x) { return x.isRequired; });
  }

  function trimMeta(m) {
    if (!m || !m.id) return null;
    return {
      id: m.id, type: m.type, name: m.name || '', poster: m.poster || '', background: m.background || '', logo: m.logo || '',
      description: (m.description || '').slice(0, 320), releaseInfo: m.releaseInfo || m.year || '', imdbRating: m.imdbRating || '',
      genres: (m.genres || m.genre || []).slice(0, 3), runtime: m.runtime || '', posterShape: m.posterShape || 'poster'
    };
  }

  /* the lists from the hub (by language, by service, by year): always there, in the account or not. If it does not answer, last time's list stands */
  function withDiscover(addons) {
    if (!CS.config.hubUrl) return Promise.resolve(addons);
    var u = CS.config.hubUrl + '/cat/manifest.json';
    return CS.fetchJson(u).then(function (m) { CS.cache.set('discover', m); return m; }, function () { return CS.cache.get('discover'); }).then(function (m) {
      return m && m.catalogs ? addons.concat([{ transportUrl: u, manifest: m, flags: {} }]) : addons;
    });
  }

  /* the ⚡ of the PC at «عنوان كمبيوترك» (the owner, 2026-11-30: «خله يضيفه له المساعد اذا ماكان موجود في حسابه»): a friend with
     Crimson Helper on their own PC gets its faster sources as the owner does, though their Stremio account has no ⚡. It is added to
     this device's list only, never to the account (the helper knows no Stremio sign-in, and a home address is of no use to the
     account's other devices). An account that has a ⚡ already keeps its own. Not on the PC, whose own speeder plays in mpv */
  function withNearby(addons) {
    var base = CS.desktop ? '' : CS.pcUrl(CS.config.ports.speeder);
    if (!base || addons.some(function (a) { return a.manifest && a.manifest.id === SPEEDER_ID; })) return Promise.resolve(addons);
    var u = base + '/manifest.json';
    return CS.fetchJson(u, { timeout: 2500, cache: 'no-store' }).then(function (m) {
      if (!m || m.id !== SPEEDER_ID) return addons;
      CS.log('⚡ added from this home\'s PC');
      return addons.concat([{ transportUrl: u, manifest: m, flags: { nearby: true } }]);
    }, function () { return addons; });
  }

  function fromHub(addon) {
    return !!(CS.config.hubUrl && addon && String(addon.transportUrl || '').indexOf(CS.config.hubUrl) === 0);
  }

  /* No title made for its sex scenes is shown (the owner, 2026-11-29: «فيه افلام قذره جداً شيلها»). The hub's lists come without them
     (crimson-hub clean.js); another add-on's list (Cinemeta's rows, a name searched) is checked with the hub, which keeps each title's
     answer for everyone. The device keeps the answers too (one left out for good, a clean one CLEAN_DAYS), so a list seen before is
     filtered at once. The hub is waited for CLEAN_WAIT at most: a title it has not answered yet shows this time, and is asked again */
  var CLEAN_KEY = 'clean', CLEAN_WAIT = 2500, CLEAN_DAYS = 7, CLEAN_MAX = 3000, CLEAN_BATCH = 60, cleanMemo = null, cleanSave = 0;
  function cleanKept() {
    if (!cleanMemo) { var v = CS.cache.get(CLEAN_KEY); cleanMemo = v && typeof v === 'object' ? v : {}; }
    return cleanMemo;
  }
  function cleanKeep() {
    clearTimeout(cleanSave);
    cleanSave = setTimeout(function () {
      var kept = cleanKept(), now = Date.now(), ids = Object.keys(kept);
      ids.forEach(function (id) { if (!kept[id][0] && now - kept[id][1] > CLEAN_DAYS * 864e5) delete kept[id]; });
      ids = Object.keys(kept);
      /* the newest answers stay when there are too many */
      if (ids.length > CLEAN_MAX) ids.sort(function (a, b) { return kept[a][1] - kept[b][1]; }).slice(0, ids.length - CLEAN_MAX).forEach(function (id) { delete kept[id]; });
      CS.cache.set(CLEAN_KEY, kept);
    }, 1500);
  }
  function clean(metas) {
    if (!CS.config.hubUrl || !metas.length) return Promise.resolve(metas);
    var kept = cleanKept(), now = Date.now(), ask = [];
    metas.forEach(function (m) {
      var v = kept[m.id];
      if (/^tt\d+$/.test(m.id) && !(v && (v[0] || now - v[1] < CLEAN_DAYS * 864e5)) && ask.indexOf(m.id) < 0) ask.push(m.id);
    });
    function shown() {
      var out = metas.filter(function (m) { var v = kept[m.id]; return !(v && v[0]); });
      if (metas.pageSize) out.pageSize = metas.pageSize;
      return out;
    }
    if (!ask.length) return Promise.resolve(shown());
    var batches = [];
    for (var i = 0; i < ask.length; i += CLEAN_BATCH) batches.push(ask.slice(i, i + CLEAN_BATCH));
    var asked = Promise.all(batches.map(function (b) {
      return CS.fetchJson(CS.config.hubUrl + '/cat/clean?ids=' + b.join(','), { timeout: 9000 }).then(function (r) {
        var bad = {}, later = {}, at = Date.now();
        ((r && r.dirty) || []).forEach(function (id) { bad[id] = 1; });
        ((r && r.unknown) || []).forEach(function (id) { later[id] = 1; });
        b.forEach(function (id) { if (!later[id]) kept[id] = [bad[id] ? 1 : 0, at]; });
        cleanKeep();
      }, function (e) { CS.log('titles not checked', e.message); });
    }));
    var timer;
    return Promise.race([asked, new Promise(function (res) { timer = setTimeout(res, CLEAN_WAIT); })]).then(function () {
      clearTimeout(timer);
      return shown();
    });
  }

  /* long series (hundreds of episodes) are kept with short episode texts, and not at all past ~400 KB,
     so one title cannot push everything else out of the TV's small storage */
  function keepPage(key, keep) {
    var stored = keep.videos.length > 150
      ? Object.assign({}, keep, { videos: keep.videos.map(function (v) { return Object.assign({}, v, { overview: v.overview.slice(0, 120) }); }) })
      : keep;
    var size = JSON.stringify(stored).length;
    if (size < 400000) CS.cache.set(key, stored); else CS.log('title page not kept (too big)', keep.id, size);
  }

  /* A title page's words in Arabic (crimson-hub /ar-meta, its arabic.js; the owner, 2026-11-29: «اوصاف الحلقات ... مرات تكون
     انجليزي موب عربي»): the description and each episode's name and words where the add-on gave them in English, from TMDB's own
     Arabic or a translation the hub made once for everyone. The page waits a moment for it; an answer still being made (the first
     time anyone opens a title, translating takes up to a minute or two) is kept when it comes, for the next opening. arV marks a
     page the hub answered in full, so it is not asked again while kept */
  var AR = /[؀-ۿ]/, AR_V = 1, AR_WAIT = 3500, arAsking = {};
  function english(s) { return !!s && /[A-Za-z]/.test(s) && !AR.test(s); }
  function wantsArabic(m) {
    if (!CS.config.hubUrl || !m || LIVE_TYPES[m.type] || m.arV === AR_V || !/^(tt\d{5,10}|kitsu:\d{1,8})$/.test(m.id || '')) return false;
    return english(m.description) || (m.videos || []).some(function (v) { return english(v.overview) || english(v.title); });
  }
  function inArabic(m, save) {
    if (!wantsArabic(m)) return Promise.resolve(m);
    var url = CS.config.hubUrl + '/ar-meta/' + (m.type === 'movie' ? 'movie' : 'series') + '/' + m.id + '.json';
    var got = arAsking[url] || (arAsking[url] = CS.fetchJson(url, { timeout: 150000, cache: 'no-store' }).then(null, function () { return null; })
      .then(function (r) { delete arAsking[url]; return r; }));
    var done = got.then(function (r) {
      if (!r || r.error) return m;
      if (r.description && english(m.description)) m.description = r.description;
      var eps = r.eps || {};
      (m.videos || []).forEach(function (v) {
        var a = eps[v.season + ':' + v.episode];
        if (!a) return;
        if (a[0] && (!v.title || english(v.title))) v.title = a[0];
        if (a[1] && (!v.overview || english(v.overview))) v.overview = a[1].slice(0, 280);
      });
      if (!r.pending) m.arV = AR_V;
      save(m);
      return m;
    });
    return Promise.race([done, CS.sleep(AR_WAIT).then(function () { return m; })]);
  }

  /* The ⚡ (the PC's sources): its list of a title is kept 10 minutes, as the PC itself keeps it. On the owner's TV (2026-12-03,
     «ليه مصادر من جهازك طافي») the sources opened again from the player got no answer from the PC in the 4 s a home address is given:
     it answered 17 s later, still busy with the film just left, and «سريع عبر كمبيوترك» showed ✕. With a kept list for the title
     the PC gets 3 s, then the kept one stands in (its links play as long as the PC is on); a PC that answered in the last 10 minutes
     is on, so it gets 10 s; one not heard from keeps the home network's 4 s, so a PC that is off holds nothing up */
  var SPEEDER_KEEP = 10 * 60e3, SPEEDER_WAIT = 10000, SPEEDER_WAIT_KEPT = 3000, speederKept = {}, speederHeard = 0;
  function streamsAsk(a, type, id) {
    var u = url(a, 'stream', type, id);
    if (a.manifest.id !== SPEEDER_ID) return CS.fetchJson(u, { cache: 'no-store' });
    var key = (a.base || a.transportUrl) + '|' + type + '|' + id, now = Date.now(), kept = speederKept[key];
    if (kept && now - kept.at > SPEEDER_KEEP) { delete speederKept[key]; kept = null; }
    var copy = function (l) { return l.map(function (x) { return Object.assign({}, x); }); };
    var opts = { cache: 'no-store' };
    if (kept) opts.timeout = SPEEDER_WAIT_KEPT;
    else if (now - speederHeard < SPEEDER_KEEP) opts.timeout = SPEEDER_WAIT;
    return CS.fetchJson(u, opts).then(function (r) {
      speederHeard = Date.now();
      var l = (r && r.streams) || [];
      if (l.length) speederKept[key] = { at: Date.now(), streams: copy(l) };
      return r;
    }, function (e) {
      if (!kept) throw e;
      CS.log('streams', a.manifest.name, 'kept list of', Math.round((Date.now() - kept.at) / 1000) + ' s ago: the PC did not answer in ' + opts.timeout / 1000 + ' s', e.message || e.name);
      return { streams: copy(kept.streams) };
    });
  }
  CS.addons = {
    SPEEDER_ID: SPEEDER_ID,
    SUBS_ID: SUBS_ID,
    all: function () { return list; },
    supports: supports,
    url: url,
    trimMeta: trimMeta,

    /* cached list first (instant start), then the account's current list */
    load: function (fresh) {
      var cached = CS.cache.get('addons');
      if (cached && cached.length && !fresh) {
        list = moved(cached).map(wrap);
        CS.addons.refresh();
        return Promise.resolve(list);
      }
      return CS.addons.refresh();
    },
    refresh: function () {
      var p = CS.settings.authKey ? CS.api.addons() : Promise.all(DEFAULT_URLS.map(function (u) {
        return CS.fetchJson(u).then(function (m) { return { transportUrl: u, manifest: m, flags: {} }; }, function () { return null; });
      })).then(function (a) { return a.filter(Boolean); });
      return p.then(withDiscover).then(withNearby).then(function (addons) {
        var slim = moved(addons).map(function (a) { return { transportUrl: a.transportUrl, manifest: a.manifest, flags: a.flags }; });
        var changed = JSON.stringify(slim) !== JSON.stringify(CS.cache.get('addons'));
        CS.cache.set('addons', slim);
        list = slim.map(wrap);
        if (changed && CS.onAddonsChanged) CS.onAddonsChanged();
        return list;
      }).catch(function (e) {
        CS.log('add-on list not refreshed', e.message);
        /* code 1 = "Session does not exist" (checked against api.strem.io): the sign-in ended on the server */
        if (e.code === 1 && /session/i.test(e.message || 'session') && CS.onSignedOut) CS.onSignedOut();
        return list;
      });
    },

    /* the rows of the home screen: every catalog that needs nothing typed in (movies, series, your TorBox lists…) */
    homeCatalogs: function () {
      var out = [];
      list.forEach(function (a) {
        if (!resourceOf(a, 'catalog')) return;
        (a.manifest.catalogs || []).forEach(function (c) {
          if (c.type === 'channel' || LIVE_TYPES[c.type] || needsInput(c)) return; /* channels: not in version 1; live ones: «رياضة» */
          out.push({ addon: a, cat: c, key: a.manifest.id + ':' + c.type + ':' + c.id });
        });
      });
      return out;
    },
    isLive: function (type) { return !!LIVE_TYPES[type]; },
    /* the rows of «رياضة»: every live catalog of the account's add-ons that needs nothing typed in. Sports first, then events, then
       TV channels, each add-on's in its own order (Sports Streams: Live Now, Today, then each sport) */
    liveCatalogs: function () {
      var out = [], ORDER = { sport: 0, events: 1, tv: 2 };
      list.forEach(function (a) {
        if (!resourceOf(a, 'catalog')) return;
        (a.manifest.catalogs || []).forEach(function (c) {
          if (LIVE_TYPES[c.type] && !needsInput(c)) out.push({ addon: a, cat: c, key: a.manifest.id + ':' + c.type + ':' + c.id, at: out.length });
        });
      });
      return out.sort(function (x, y) { return ORDER[x.cat.type] - ORDER[y.cat.type] || x.at - y.at; });
    },
    searchCatalogs: function () {
      var out = [];
      list.forEach(function (a) {
        (a.manifest.catalogs || []).forEach(function (c) {
          if (c.type === 'channel' || LIVE_TYPES[c.type]) return;
          var names = (c.extra || []).map(function (x) { return x.name; }).concat(c.extraSupported || []);
          if (names.indexOf('search') >= 0) out.push({ addon: a, cat: c });
        });
      });
      return out;
    },
    /* a list's titles with those made for their sex scenes left out (above) */
    clean: clean,
    catalog: function (addon, cat, extra) {
      return CS.fetchJson(url(addon, 'catalog', cat.type, cat.id, extra)).then(function (r) {
        var metas = (r.metas || []).map(trimMeta).filter(Boolean);
        /* a page that left titles out says how far it really reached */
        if (r.pageSize) metas.pageSize = r.pageSize;
        /* the hub's own lists come clean already */
        return fromHub(addon) ? metas : clean(metas);
      }).then(function (metas) {
        /* an anime add-on's list: one card a show, not one a season (findbar.js CS.anilist.shows) */
        return CS.anilist && metas.some(CS.anilist.isAnime) ? CS.anilist.shows(metas) : metas;
      });
    },

    /* the full title page (episodes included) from the first add-on that knows the title */
    meta: function (type, id) {
      var key = 'meta:' + type + ':' + id, live = !!LIVE_TYPES[type];
      /* a live match's page is never kept on the device: «live now» and its times change, and every match is a new title */
      var fresh = live ? (livePages[key] && Date.now() - livePages[key].at < 120000 ? livePages[key].m : null) : CS.cache.get(key, 6 * 3600e3);
      if (fresh) return inArabic(fresh, function (m) { keepPage(key, m); });
      var cands = list.filter(function (a) { return supports(a, 'meta', type, id); });
      /* an anime listed by AniList, MyAnimeList or Kitsu («يعرض الآن», the search's season): the free Anime Kitsu add-on when the account
         has none for it. Its page answers under the title's kitsu: id, whose episodes the stream add-ons know */
      if (!cands.length && /^(kitsu|anilist|mal):\d+$/.test(id)) cands = [KITSU_META];
      var i = 0;
      function next() {
        if (i >= cands.length) {
          var stale = live ? null : CS.cache.get(key);
          return stale ? stale : Promise.reject(new Error('ما لقينا صفحة لهالعنوان'));
        }
        var a = cands[i++];
        return CS.fetchJson(url(a, 'meta', type, id)).then(function (r) {
          if (!r || !r.meta) return next();
          var m = r.meta;
          var keep = {
            id: m.id, type: m.type || type, name: m.name || '', poster: m.poster || '', background: m.background || '', logo: m.logo || '',
            description: m.description || '', releaseInfo: m.releaseInfo || m.year || '', imdbRating: m.imdbRating || '',
            genres: m.genres || m.genre || [], runtime: m.runtime || '', cast: (m.cast || []).slice(0, 6), director: m.director || [],
            behaviorHints: m.behaviorHints || {},
            /* for the title's own language (session.js): the IMDb id of a title listed under another id, and the country to guess from */
            country: typeof m.country === 'string' ? m.country.slice(0, 80) : '', imdb_id: typeof m.imdb_id === 'string' ? m.imdb_id : '',
            videos: (m.videos || []).map(function (v) {
              return { id: v.id, title: v.title || v.name || '', season: v.season, episode: v.episode != null ? v.episode : v.number, released: v.released || v.firstAired || '', thumbnail: v.thumbnail || '', overview: (v.overview || v.description || '').slice(0, 280) };
            })
          };
          if (live) { livePages[key] = { m: keep, at: Date.now() }; return keep; }
          keepPage(key, keep);
          return inArabic(keep, function (m) { keepPage(key, m); });
        }, next);
      }
      return Promise.resolve(next());
    },

    /* sources from every add-on at once; onAddon(addon, streams) as each one answers */
    streams: function (type, id, onAddon) {
      var cands = list.filter(function (a) { return supports(a, 'stream', type, id); });
      return Promise.all(cands.map(function (a) {
        var t0 = Date.now();
        return streamsAsk(a, type, id).then(function (r) {
          var s = (r.streams || []).map(function (x) { x._addon = a; return x; });
          CS.log('streams', a.manifest.name, s.length, (Date.now() - t0) + 'ms');
          if (onAddon) onAddon(a, s);
          return s;
        }, function (e) {
          CS.log('streams failed', a.manifest.name, e.message || e.name);
          if (onAddon) onAddon(a, null);
          return [];
        });
      })).then(function (all) { return [].concat.apply([], all); });
    },

    /* subtitles from every subtitle add-on; extra = {filename, videoSize, videoHash}; only: the id of the one to ask. The list's .short:
       our add-on said a site of its own had not answered in time; 'none': it did not answer itself (session.lateSubs) */
    subtitles: function (type, id, extra, only) {
      var short = false;
      /* a live match has none, and asking would send every match to our Arabic add-on (always asked, below) */
      if (LIVE_TYPES[type]) return Promise.resolve([]);
      var cands = list.filter(function (a) { return supports(a, 'subtitles', type, id); });
      if (!cands.some(function (a) { return a.manifest.id === SUBS_ID; })) {
        /* our Arabic add-on is always asked, even if it is not in the account: its keyless version (/p), so an account
           without it (a friend's) never spends the owner's SubDL and SubSource keys */
        cands.push({ base: CS.config.arabicSubsUrl + '/p', manifest: { id: SUBS_ID, name: 'ترجمة عربية ⚡' } });
      }
      /* English subtitles (the owner, 2026-11-27: a friend watches with English): Stremio's public OpenSubtitles add-on for an
         account without it, its English ones only, so the Arabic list stays exactly as the account's add-ons give it */
      if (/^tt\d/.test(id) && !cands.some(function (a) { return a.manifest.id === OS_ID; })) {
        cands.push({ base: OS_URL, manifest: { id: OS_ID, name: 'OpenSubtitles' }, englishOnly: true });
      }
      if (only) cands = cands.filter(function (a) { return a.manifest.id === only; });
      return Promise.all(cands.map(function (a) {
        return CS.fetchJson(url(a, 'subtitles', type, id, extra), { cache: 'no-store' }).then(function (r) {
          if (r.more && a.manifest.id === SUBS_ID) short = true;
          return (r.subtitles || []).filter(function (s) { return !a.englishOnly || CS.subs.isEnglish(s); }).map(function (s) { s._addon = a; return s; });
        }, function (e) { if (a.manifest.id === SUBS_ID) short = 'none'; CS.log('subtitles failed', a.manifest.name, e.message || e.name); return []; });
      })).then(function (all) { var out = [].concat.apply([], all); out.short = short; return out; });
    }
  };
})();
