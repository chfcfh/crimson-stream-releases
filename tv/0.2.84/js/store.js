/*
 * Crimson Stream — Proprietary & Confidential
 * Copyright (c) 2026 محمد. All rights reserved.
 * Unauthorized copying, sharing or use of this file, by any means, is strictly prohibited.
 */
/* Settings and a small cache, both kept in the TV's local storage. */
(function () {
  var DESKTOP = !!(window.chrome && window.chrome.webview);
  var DEFAULTS = {
    authKey: '',
    email: '',
    fitCode: '',                /* the code from the PC's owner, for having subtitles fitted from afar (crimson-hub) */
    pc: DESKTOP ? '127.0.0.1' : '',  /* TV: a PC at home with Stremio's server or Crimson Helper, typed in Settings; Windows: this PC's */
    logUrl: '',                 /* while building: where the app sends its log lines */
    subSize: 'm',               /* s | m | l | xl */
    subStyle: 'shadow',         /* shadow | box */
    subColor: 'white',          /* white | yellow */
    subLift: 8,                 /* % of the screen height above the bottom */
    subScale: 100,              /* the Windows version's size in the subtitle panel, % */
    subAuto: true,              /* pick the best Arabic subtitle by itself */
    subLang: 'ar',              /* 'ar' the Arabic ones (fitted), 'en' English first (a friend's, 2026-11-27); the Arabic stay in the list */
    subOffsets: {},             /* title id -> ms (minus = earlier) */
    autoNext: true,             /* the next episode starts by itself */
    skipAuto: false,            /* the recap and the opening skipped by themselves, only where the time is known for this very file (skips.js) */
    seekStep: 10,               /* seconds per press of right/left */
    seekSpeedup: true,          /* holding or pressing many times makes the steps bigger (×3, then ×6) */
    uiSize: 0.8,                /* the Windows version: how big everything is (1 = as on the TV) */
    preferQuality: 'best',      /* best | 1080p | 720p */
    libKind: 'all',             /* «مكتبتي»'s filter: all | movie | series | anime | done | news (views.js library) */
    libDone: 'movie',          /* the kind shown inside «أكملتها»: movie | series | anime */
    /* the settings' «المصادر» (streams.js prefChecks; 2026-11-28): each 'any' / 0 says nothing */
    srcAudio: 'any',            /* any | atmos | dts | surround | stereo */
    srcHdr: 'any',              /* any | dv | hdr | sdr */
    srcKind: 'any',             /* any | remux | bluray | web */
    srcCodec: 'any',            /* any | hevc | avc */
    srcMaxGb: 0,                /* 0 = no limit */
    srcStrict: false,           /* false: a mismatch goes down the list; true: it is hidden (a chip shows them again) */
    epLayout: '',               /* a series' episodes on its page: 'wide' a row across (عرض), 'tall' a list down (طول); '' this device's own
                                   (the phone a list, the TV and the PC a row). The owner asked for the choice on 2026-11-29 */
    autoBest: true,             /* the best source plays by itself (views.js, maybeAuto); on unless the viewer turns it off */
    audioLang: 'original',      /* original | ara | eng */
    lastPick: {},               /* title id -> what was chosen last time (add-on, binge group, quality) */
    matchDelay: 90,             /* the match player (matchplay.js): how many seconds the stream runs behind the stadium. 90: a Sports Streams
                                   source ran 77 s behind on the owner's TV (2026-11-23); an alert a little late beats a goal told before it is seen */
    matchAlerts: true,          /* and whether it shows the moments (goals, cards, half time) as they come on screen */
    sportFavs: {},              /* «رياضة» (sportworld.js): profile id -> {list: favourite clubs, leagues, national teams, players; cur: the one on the stage} */
    audioOwn: {},               /* title id -> the audio language the viewer chose in the player (two letters): its next episodes follow */
    sourceFilter: null,         /* the source list's filter: {audio: [codes], subs: [codes], res: [2160, 1080…]} */
    sourceFrom: {},             /* title id -> {site, team, t}: where its sources are taken from (the 40 latest titles) */
    recentSearches: [],         /* the last few things searched for: typing on a remote is slow */
    cwHintSeen: false,          /* the long-press hint on continue watching is said once */
    roll: null,                 /* the random pick's choices as last left (roll.js fills in what is missing) */
    rollRecent: [],             /* the last five random picks: {id, type, name, poster} */
    rollNever: [],              /* titles the random pick must never land on again (ids, newest first) */
    room: null,                 /* «مشاهدة مع صديق»: the room this app is in {code, key (the leader's), at}, back after a restart (together.js) */
    togetherAdjust: 0,          /* ms this player keeps ahead (+) or behind (-) of the leader, set by the friend (a slow TV screen) */
    togetherLag: 0,             /* ms this device takes from «play» to the picture moving, learnt at each start together (together.js) */
    togetherLagN: 0,            /* how many starts that was learnt from */
    roomFree: {},               /* a room's leader: friend's device -> {fit, res} for a friend who plays his own copy, not the leader's file
                                   («مزامنة المصدر» off for him, together.js); a friend not here plays the leader's very file */
    lineMbps: 0,                /* this device's line (Mbit/s), learnt from its loading: what «يناسب نته» picks by in a room */
    lineAt: 0,                  /* when that was last learnt */
    debug: false                /* on: log lines go to the PC (tools/devlog.js); off for every new install */
  };
  var KEY = 'cs.settings';

  function fingerprint(t) {
    var h = 5381;
    for (var i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
    return h;
  }
  function load() {
    var s = {};
    try { s = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { s = {}; }
    var out = {};
    for (var k in DEFAULTS) out[k] = s[k] !== undefined ? s[k] : JSON.parse(JSON.stringify(DEFAULTS[k]));
    /* the owner's PC used to be every TV's address by default: it goes from every device that kept it (only its fingerprint
       is here, not the address itself), and the subtitles are fitted by the app itself */
    if (out.pc && fingerprint(out.pc) === 2162850276) { out.pc = ''; s.pc = ''; try { localStorage.setItem(KEY, JSON.stringify(out)); } catch (e) { /* kept next time */ } }
    return out;
  }
  CS.settings = load();
  CS.saveSettings = function () {
    try { localStorage.setItem(KEY, JSON.stringify(CS.settings)); } catch (e) { CS.log('settings not saved', e.message); }
  };

  /* cache: {t: time saved, v: value} under "c:<key>" */
  CS.cache = {
    get: function (key, maxAgeMs) {
      try {
        var raw = localStorage.getItem('c:' + key);
        if (!raw) return null;
        var o = JSON.parse(raw);
        if (maxAgeMs && Date.now() - o.t > maxAgeMs) return null;
        return o.v;
      } catch (e) { return null; }
    },
    age: function (key) {
      try { var o = JSON.parse(localStorage.getItem('c:' + key)); return o ? Date.now() - o.t : Infinity; } catch (e) { return Infinity; }
    },
    set: function (key, v) {
      var raw = JSON.stringify({ t: Date.now(), v: v });
      try { localStorage.setItem('c:' + key, raw); }
      catch (e) {
        /* full: drop the oldest half of the cache and try once more */
        var keys = [];
        for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.slice(0, 2) === 'c:') keys.push(k); }
        /* oldest first; each entry's age is read once (sorting used to re-read and re-parse entries many times) */
        var ages = {};
        keys.forEach(function (k) { ages[k] = CS.cache.age(k.slice(2)); });
        keys.sort(function (a, b) { return ages[b] - ages[a]; });
        keys.slice(0, Math.ceil(keys.length / 2)).forEach(function (k) { localStorage.removeItem(k); });
        try { localStorage.setItem('c:' + key, raw); } catch (e2) { /* give up quietly */ }
      }
    },
    drop: function (key) { try { localStorage.removeItem('c:' + key); } catch (e) { /* nothing */ } }
  };

  /* «عنوان كمبيوترك» as it was typed: four numbers, or a computer's name; '' when it is neither. http:// before it and a port after it go.
     (The owner's TV held «192.168.100.182008», digits typed after the old ones: nothing said so, and the TV never reached the PC) */
  CS.pcAddress = function (text) {
    var t = String(text || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/[\/?#].*$/, '').replace(/:\d+$/, '');
    if (/^[\d.]+$/.test(t)) return /^(\d{1,3}\.){3}\d{1,3}$/.test(t) && t.split('.').every(function (n) { return +n < 256; }) ? t : '';
    return /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9-]+)*$/.test(t) ? t : '';
  };
  CS.pcUrl = function (port) { var a = CS.pcAddress(CS.settings.pc); return a ? 'http://' + a + ':' + port : ''; };
})();
