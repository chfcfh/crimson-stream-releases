/*
 * Crimson Stream — Proprietary & Confidential
 * Copyright (c) 2026 محمد. All rights reserved.
 * Unauthorized copying, sharing or use of this file, by any means, is strictly prohibited.
 */
/* What the TV player (player.js) and the Windows player (desktop.js) share: the next episode, its source, the Arabic
   subtitles for what is playing and their names, and when a video counts as finished. */
(function () {
  var LANG = { en: 'الإنجليزية', eng: 'الإنجليزية', ar: 'العربية', ara: 'العربية', ja: 'اليابانية', jpn: 'اليابانية', ko: 'الكورية', kor: 'الكورية',
    fr: 'الفرنسية', fre: 'الفرنسية', fra: 'الفرنسية', es: 'الإسبانية', spa: 'الإسبانية', de: 'الألمانية', ger: 'الألمانية', deu: 'الألمانية',
    it: 'الإيطالية', ita: 'الإيطالية', ru: 'الروسية', rus: 'الروسية', hi: 'الهندية', hin: 'الهندية', tr: 'التركية', tur: 'التركية',
    zh: 'الصينية', chi: 'الصينية', zho: 'الصينية', pt: 'البرتغالية', por: 'البرتغالية', ro: 'الرومانية', rum: 'الرومانية', ron: 'الرومانية' };

  /* ---------- a title's own language ----------
     The country in a title's page, for when crimson-hub gives no answer: only countries of one main language */
  var COUNTRY_LANG = {};
  [['en', 'united states|usa|us|united kingdom|uk|australia|new zealand|ireland'], ['ja', 'japan'], ['ko', 'south korea|korea'],
    ['zh', 'china|hong kong|taiwan'], ['fr', 'france'], ['de', 'germany|austria'], ['it', 'italy'], ['es', 'spain|mexico|argentina|colombia|chile|peru'],
    ['pt', 'brazil|portugal'], ['ru', 'russia'], ['tr', 'turkey|türkiye'], ['th', 'thailand'], ['sv', 'sweden'], ['da', 'denmark'], ['no', 'norway'],
    ['nl', 'netherlands'], ['pl', 'poland'], ['id', 'indonesia'], ['fa', 'iran'],
    ['ar', 'egypt|saudi arabia|syria|lebanon|kuwait|united arab emirates|jordan|iraq|morocco|tunisia|algeria|qatar']
  ].forEach(function (l) { l[1].split('|').forEach(function (c) { COUNTRY_LANG[c] = l[0]; }); });
  function guessLang(meta) {
    if (/^kitsu:/.test(meta.id || '')) return 'ja'; /* an anime listed by Kitsu with no IMDb id */
    var langs = String(meta.country || '').split(',').map(function (c) { return COUNTRY_LANG[c.trim().toLowerCase()] || ''; });
    /* the first country says it, and no other country named says otherwise */
    return langs[0] && langs.every(function (l) { return !l || l === langs[0]; }) ? langs[0] : '';
  }
  function imdbOf(meta) {
    var tt = /^tt\d{5,10}$/;
    return tt.test(meta.id || '') ? meta.id : tt.test(meta.imdb_id || '') ? meta.imdb_id : '';
  }
  var askingLang = {};
  function wantedOf(meta, o) {
    var own = (CS.settings.audioOwn || {})[meta.id] || '', list = [];
    var add = function (c) { if (c && list.indexOf(c) < 0) list.push(c); };
    add(own);
    if (!own) add(CS.settings.audioLang === 'ara' ? 'ar' : CS.settings.audioLang === 'eng' ? 'en' : '');
    add(o.lang);
    return { list: list, orig: o.lang, own: own, sure: !!(own || o.sure) };
  }

  /* The release a subtitle was made for, cut to what tells it from the others: the title's own words, its year and its episode, the same in
     all of them, go («Dune.Part.Two.2024.2160p.WEB-DL.H.265-FLUX» -> «2160p.WEB-DL.H.265-FLUX»). A known film has sixty in its list now.
     The official one of an anime (our add-on's «رسمية») says whose it is */
  var SHOPS = { CR: 'Crunchyroll', NF: 'Netflix', AMZN: 'Prime Video', DSNP: 'Disney+' };
  var MARK = '(?:(?:19|20)\\d\\d|s\\d{1,2}[ ._-]*e\\d{1,3}|s\\d{1,2})(?![a-z0-9])[\\])]*[ ._-]*(.{4,})$';
  var MARK_IN = new RegExp('^.*?(?:^|[^a-z0-9])' + MARK, 'i'), MARK_FIRST = new RegExp('^[^a-z0-9]*' + MARK, 'i');
  function releaseOf(s) {
    var t = String(s.name || s.movieReleaseName || s.subtitleFileName || s.SubFileName || '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/\s+/g, ' ').trim();
    if (/رسمية/.test(s.id || '')) { var shop = /\b(CR|NF|AMZN|DSNP)\b/.exec(t); return shop ? SHOPS[shop[1]] : ''; }
    var m = MARK_IN.exec(t), all = t;
    if (m) { t = m[1]; m = MARK_FIRST.exec(t); if (m) t = m[1]; }
    /* what is left says nothing by itself («- 01», the «Years» of «In 2000 Years»): the whole name then */
    return (t.replace(/[^a-z0-9\u0600-\u06ff]/gi, '').length < 7 ? all : t).slice(0, 60);
  }
  /* what the add-ons are told of the played file */
  function subsExtra(stream) {
    var extra = {};
    if (stream.file) extra.filename = stream.file;
    if (stream.size) extra.videoSize = stream.size;
    return extra;
  }

  CS.session = {
    CREDITS: 0.93, /* past this share of the video it counts as finished */

    /* A title's original language, two letters ('' when not known) -> {lang, sure}. Asked once of crimson-hub, which has it from
       TMDB by the IMDb id, and kept for good (a title TMDB does not know: a week). With no answer it is guessed from the country
       in the title's page, or Japanese for an anime listed by Kitsu, and the hub is asked again next time. A guess chooses the
       audio track and orders the sources, but may not turn a playing source away (sure: false) */
    originalLang: function (meta) {
      var id = imdbOf(meta), guess = { lang: guessLang(meta), sure: false };
      if (!id || !CS.config.hubUrl) return Promise.resolve(guess);
      var key = 'ol:' + id, kept = CS.cache.get(key);
      if (kept && (kept.lang || Date.now() - kept.at < 7 * 86400e3)) return Promise.resolve(kept.lang ? { lang: kept.lang, sure: true } : guess);
      if (!askingLang[id]) {
        askingLang[id] = CS.fetchJson(CS.config.hubUrl + '/cat/lang/' + id + '.json', { timeout: 4000 }).then(function (r) {
          delete askingLang[id];
          if (!r || typeof r.lang !== 'string') return guess;
          var lang = /^[a-z]{2}$/.test(r.lang) ? r.lang : '';
          CS.cache.set(key, { lang: lang, at: Date.now() });
          return lang ? { lang: lang, sure: true } : guess;
        }, function () { delete askingLang[id]; return guess; });
      }
      return askingLang[id];
    },
    /* The audio languages wanted for a title, the first wanted most -> {list, orig, own, sure}: the viewer's own choice for it
       (a track chosen in the player: the next episodes follow), else the setting's (Arabic or English when a file has it),
       then the original. An empty list: nothing is known, and nothing is done about languages */
    audioWanted: function (meta) {
      return CS.session.originalLang(meta).then(function (o) { return wantedOf(meta, o); });
    },
    /* the same at once, for a player that sets its language as the file opens: null while the hub is still to be asked */
    audioWantedNow: function (meta) {
      var id = imdbOf(meta), kept = id ? CS.cache.get('ol:' + id) : null;
      if (kept && kept.lang) return wantedOf(meta, { lang: kept.lang, sure: true });
      if (!id || !CS.config.hubUrl || (kept && Date.now() - kept.at < 7 * 86400e3)) return wantedOf(meta, { lang: guessLang(meta), sure: false });
      return null;
    },
    /* the viewer chose an audio track themselves: its language is wanted for this title from now on */
    audioChosen: function (meta, lang) {
      var c = CS.streams.langCode(lang);
      if (!meta || !meta.id || !c) return;
      var own = CS.settings.audioOwn || (CS.settings.audioOwn = {});
      if (own[meta.id] === c) return;
      delete own[meta.id];
      own[meta.id] = c;
      var keys = Object.keys(own);
      if (keys.length > 300) delete own[keys[0]]; /* the last 300 titles */
      CS.saveSettings();
      CS.log('audio language chosen for', meta.id, c);
    },
    /* Which of a file's audio tracks to play: langs as its player names them, on the one playing now -> its place in the list,
       or -1 to leave what is on (it is in the most wanted language the file has, or the file has none of them) */
    audioPick: function (wanted, langs, on) {
      var codes = (langs || []).map(CS.streams.langCode), list = (wanted && wanted.list) || [];
      for (var i = 0; i < list.length; i++) {
        var k = codes.indexOf(list[i]);
        if (k >= 0) return codes[on] === list[i] ? -1 : k;
      }
      return -1;
    },
    /* A file is open and its audio tracks are known: their languages are kept for the source list. true: it was the automatic
       choice with others waiting behind it, every track names its language, and none is a wanted one (a dubbed copy its name
       did not give away) — the caller goes on to the next source. Once per title played: when the next has none either, the
       title is likely not as believed, and none of its sources is turned away again (for a month) */
    wrongAudio: function (me, langs) {
      langs = langs || [];
      CS.streams.heard(me.stream, langs);
      var w = me.wantAudio, codes = langs.map(CS.streams.langCode);
      if (!w || !w.list.length || !w.sure || !codes.length || codes.some(function (c) { return !c; })) return false;
      if (w.list.some(function (c) { return codes.indexOf(c) >= 0; })) return false;
      var off = 'audioNetOff:' + me.meta.id;
      if (CS.cache.get(off, 30 * 86400e3)) return false;
      if (me.hopped) {
        CS.cache.set(off, 1);
        CS.log('audio: the next source has no', w.list.join('/'), 'track either (' + codes.join(',') + '): this title\'s sources are left alone from now');
        return false;
      }
      if (!me.alternates || !me.alternates.length) return false;
      CS.log('audio: no', w.list.join('/'), 'track in this file (' + codes.join(',') + '), going on to the next source');
      return true;
    },

    /* a language code (en, ara…) in Arabic; '' when unknown */
    langName: function (code) { return LANG[String(code || '').toLowerCase()] || ''; },

    isFinished: function (pos, dur) { return dur > 0 && pos / dur >= CS.session.CREDITS; },

    /* the episode after this one, if it is already out */
    nextVideo: function (meta, video) {
      if (meta.type !== 'series' || !meta.videos) return null;
      /* in the order of the story: the add-ons do not always list a season's episodes that way */
      var vids = meta.videos.filter(function (x) { return x.season > 0; }).sort(function (a, b) { return (a.season - b.season) || ((a.episode || 0) - (b.episode || 0)); });
      var i = vids.findIndex(function (x) { return x.id === video.id; });
      var n = i >= 0 ? vids[i + 1] : null;
      if (n && n.released && new Date(n.released) > new Date()) return null;
      return n || null;
    },

    /* the source for the next episode most like the one playing now -> {list, pick} */
    nextSource: function (meta, nextVideo, stream) {
      return Promise.all([CS.addons.streams(meta.type, nextVideo.id), CS.session.audioWanted(meta)]).then(function (got) {
        var list = CS.streams.order(got[0], false, got[1].list);
        /* the settings' «المصادر» on «تنخفي»: among the ones they allow, when there is any (streams.js fitsPrefs) */
        var fit = CS.streams.strictPrefs() ? list.filter(CS.streams.fitsPrefs) : list;
        var pick = CS.streams.pickLike(fit.length ? fit : list, CS.streams.memo(stream));
        CS.log('next episode source', pick ? pick.addonName + ' ' + (pick.file || '').slice(0, 60) : 'none');
        return { list: list, pick: pick };
      }).catch(function () { return { list: [], pick: null }; });
    },

    /* Arabic words for a title (crimson-hub, from Arabic Wikipedia) -> {text, name}; kept once known. null: nothing now */
    arabicInfo: function (m) {
      if (!CS.config.hubUrl || !m || !/^tt\d{5,10}$/.test(m.id || '')) return Promise.resolve(null);
      var key = 'ar:' + m.id, kept = CS.cache.get(key);
      if (kept) return Promise.resolve(kept);
      return CS.fetchJson(CS.config.hubUrl + '/ar/' + m.id, { timeout: 9000, cache: 'no-store' }).then(function (r) {
        if (r.later) return null;
        var info = { text: r.text || '', name: r.name || '' };
        CS.cache.set(key, info);
        return info;
      }, function () { return null; });
    },

    /* Arabic subtitles for what is playing -> {fitted, plain, others, list, short} */
    findSubs: function (meta, video, stream) {
      return CS.addons.subtitles(meta.type, video.id, subsExtra(stream)).then(function (all) {
        var g = CS.subs.arrange(all);
        g.short = all.short;
        return CS.session.nearbyRows(meta, video, stream, g).then(function () {
          g.list = g.fitted.concat(g.plain, g.others);
          CS.log('subtitles found', 'fitted', g.fitted.length, 'ours', g.plain.length, 'others', g.others.length, 'english', (g.english || []).length);
          return g;
        });
      });
    },

    /* The list came short (g.short: a site had spent its asks, or was slow; 'none': our add-on itself did not answer): our add-on is asked again
       after wait(ms), twice at most. more(rows): the Arabic subtitles it has now and had not then. Before, a title opened in such a moment
       kept its two or three to the end, or none (the owner, 2026-12-27) */
    lateSubs: function (meta, video, stream, g, wait, more) {
      var had = {}, tries = 0;
      (g.list || []).forEach(function (s) { had[s.url] = 1; });
      var again = function (short) {
        if (!short || tries++ >= 2) return Promise.resolve();
        return wait(short === 'none' ? 3000 : 20000).then(function (go) {
          if (!go) return;
          return CS.addons.subtitles(meta.type, video.id, subsExtra(stream), CS.addons.SUBS_ID).then(function (all) {
            var now = CS.subs.arrange(all), rows = now.plain.concat(now.others).filter(function (s) { return !had[s.url]; });
            rows.forEach(function (s) { had[s.url] = 1; });
            CS.log('subtitles asked for again', rows.length + ' more', all.short ? '(still short)' : '');
            if (rows.length) more(rows);
            return again(all.short);
          });
        });
      };
      return again(g.short).catch(function (e) { CS.log('subtitles asked for again', e.message || e.name); });
    },

    /* A TV whose «عنوان كمبيوترك» is a PC with the fitter other than the owner's (a friend's, with Crimson Helper): our add-on
       gives the two rows «مضبوطة على ملفك» only for the owner's PC, so they are made here, for the first two Arabic subtitles,
       and everything after goes as at the owner's. The PC is asked once a minute at most. */
    nearbyRows: function (meta, video, stream, g) {
      var base = CS.pcUrl(CS.config.ports.speeder), seen = CS.session.nearbySeen;
      if (CS.desktop || g.fitted.length || !stream.file || !base) return Promise.resolve();
      var check = seen && seen.base === base && Date.now() - seen.at < 60000 ? Promise.resolve(seen.ok)
        : CS.fetchJson(base + '/manifest.json', { timeout: 2500, cache: 'no-store' }).then(function (m) { return !!m && m.id === CS.config.speederId; }, function () { return false; })
          .then(function (ok) { CS.session.nearbySeen = { base: base, ok: ok, at: Date.now() }; return ok; });
      /* the link being played goes too: the PC finds the file by its name in its own Torrentio list only when the source came
         from there, and reads it from this link otherwise (another add-on, another service, a torrent) */
      var played = CS.streams.playUrl(stream);
      return check.then(function (ok) {
        if (!ok) return;
        g.fitted = g.plain.concat(g.others).slice(0, 2).map(function (s, k) {
          return { id: '⚡ ' + (k + 1) + ' مضبوطة على ملفك', lang: 'ara', _addon: s._addon,
            url: CS.subs.jobLink(base, { t: meta.type, id: video.id, f: stream.file, u: s.url, s: CS.subs.leadMs, own: true, p: played || undefined }) };
        });
      });
    },

    /* {label, note, from} for a subtitle in the list (i = its place); from: the release it was made for. An Arabic one is named by its
       translator when he is known (makers.js), or by who put it up; the site's name goes down to the release's line then */
    subLabel: function (s, i) {
      var who = !s.own && CS.makers && !CS.subs.isEnglish(s) ? CS.makers.of(s) : null;
      if (s.own) return { label: (s.own === 'en' ? 'إنجليزية' : 'عربية') + ' — من داخل الملف', note: 'الترجمة الأصلية لهالنسخة' };
      if (CS.subs.isFitted(s)) return { label: 'عربية ' + (i + 1) + ' — مضبوطة' + (who && who.by ? ' · ' + who.by : ''), note: 'تبي كمبيوترك شغّال وأنت في البيت' };
      if (CS.subs.isEnglish(s)) {
        var en = s._addon ? s._addon.manifest.name : '';
        return { label: 'إنجليزية ' + (i + 1) + (en ? ' — ' + en : ''), note: '', from: releaseOf(s) };
      }
      /* what is left of a subtitle's id once its number and its add-on's marks are gone */
      var src = String(s.id || '').replace(/^⚡\s*\d+\s*/, '').replace(/^v\d\+?\|\d+\|/, '').replace(/^\d+$/, '');
      var addon = s._addon ? s._addon.manifest.name : '';
      if (who) return { label: 'عربية ' + (i + 1) + ' — ' + (who.by || 'رفعها ' + who.up), note: addon, from: [src || addon, releaseOf(s)].filter(Boolean).join(' · ') };
      return { label: 'عربية ' + (i + 1) + (src ? ' — ' + src : addon ? ' — ' + addon : ''), note: addon, from: releaseOf(s) };
    }
  };
})();
