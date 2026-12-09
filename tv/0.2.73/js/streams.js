/*
 * Crimson Stream — Proprietary & Confidential
 * Copyright (c) 2026 محمد. All rights reserved.
 * Unauthorized copying, sharing or use of this file, by any means, is strictly prohibited.
 */
/* Sources: reading what each add-on says about a file (quality, Dolby Vision, size, cached), ordering them, and picking
   the one that matches the last choice for the next episode. */
(function () {
  var CACHE_TAG = /\[(TB|RD|AD|PM|DL|ED|OC|EN|PKP|TRB)\s*(\+|⚡)\]/i;
  var NOT_CACHED = /\[(TB|RD|AD|PM|DL|ED|OC)\s*(download|↓)\]/i;

  function sizeOf(text, hints) {
    if (hints && hints.videoSize) return hints.videoSize;
    var m = /💾\s*([\d.,]+)\s*(TB|GB|MB)/i.exec(text) || /\b([\d.]+)\s*(GB|MB)\b/i.exec(text);
    if (!m) return 0;
    var n = parseFloat(m[1].replace(',', '.'));
    return Math.round(n * (/TB/i.test(m[2]) ? 1099511627776 : /GB/i.test(m[2]) ? 1073741824 : 1048576));
  }

  /* The site a torrent was found on, as the add-on writes it: Torrentio after ⚙️, Comet after 🔎. A few names said as people
     know them */
  var SITE_NAMES = { nyaasi: 'Nyaa', nyaa: 'Nyaa', thepiratebay: 'The Pirate Bay', tpb: 'The Pirate Bay', kickasstorrents: 'Kickass', torrentgalaxy: 'TorrentGalaxy' };
  function siteOf(text) {
    var m = /(?:⚙️?|🔎|🔍)\s*([A-Za-z0-9][A-Za-z0-9.+_-]*(?: [A-Za-z][A-Za-z0-9.+_-]*){0,2})/.exec(text);
    if (!m) return '';
    var n = m[1].replace(/\s+$/, '');
    return SITE_NAMES[n.toLowerCase().replace(/[\s.]/g, '')] || n;
  }
  /* The team that put the release out: «[Erai-raws] Show - 01 [1080p].mkv», «Show.S01E01.1080p.x265-Arg0.mkv», «Show S01 [QxR]».
     From the file's name first, then the torrent's. Words a name ends or starts with that are not a team are left out */
  var NOT_TEAM = new RegExp('^(\\d{3,4}p|[0-9a-f]{8}|4k|uhd|hd|sd|bd|bdrip|bdremux|remux|web|webrip|web-dl|dl|rip|tv|dvd|batch|complete|v\\d|' +
    'x26[45]|h\\.?26[45]|hevc|avc|av1|aac|ac3|eac3|flac|opus|dts|hdr|sdr|dv|raws?|subs?|esubs|dub|dubbed|multi|dual|repack|proper|' +
    'uncensored|end|fin|pilot|team|free|release|magnet|torrent|' +
    'eng|english|jpn|jap|japanese|ara|arabic|rus|ita|ger|fre|spa|spanish|ingles|lat|latino|castellano|hin|hindi|' +
    'cr|amzn|nf|dsnp|hmax|atvp|hulu|s\\d+\\.?(e\\d+)?|e\\d+)$', 'i');
  /* a team's name is in Latin letters; a site's address in front of a release is not a team */
  function teamOk(t) { return /^[A-Za-z0-9][A-Za-z0-9 ._&!-]*$/.test(t) && !NOT_TEAM.test(t) && !/^www\.|\.(com|org|net|tv|me|to|re|ru|cc|io|xyz|info)$/i.test(t); }
  function teamIn(name) {
    if (!name) return '';
    var n = name.replace(/\.(mkv|mp4|avi|m4v|ts|webm)$/i, '').replace(/\s+$/, ''), m;
    if ((m = /^\s*\[([^\[\]]{2,24})\]/.exec(n)) && teamOk(m[1].replace(/^\s+|\s+$/g, ''))) return m[1].replace(/^\s+|\s+$/g, '');
    var tail = n.replace(/(\s*\[[0-9A-Fa-f]{8}\])+$/, '');
    if ((m = /-([A-Za-z][A-Za-z0-9]{1,15})$/.exec(tail)) && teamOk(m[1])) return m[1];
    if ((m = /\[([A-Za-z][A-Za-z0-9]{1,9}|YTS\.[A-Z]{2})\]$/i.exec(tail)) && teamOk(m[1])) return m[1];
    return '';
  }

  /* An add-on's message in a source's place: no video at all (Sports Streams, 2026-11-15: «No Streams Yet» to google.com while a
     match has none yet, «Tip: Use an external player» to its own /health, «Please reinstall the addon» to its settings page). The
     TV took it for a file and said it could not play it. Such a one is never picked or played, and the sources screen says what it
     means. Told by the source's name, or by a link to a search page */
  var NOTICE = { none: 'ما فيه بث للحين', relink: 'الإضافة تبي رابط جديد', tip: 'نصيحة من الإضافة' };
  function noticeOf(name, url) {
    if (/no streams?\b.*\b(yet|available|found)|not (live|started|available) yet|coming soon/i.test(name)) return NOTICE.none;
    if (/re-?install|new (add-?on )?link/i.test(name)) return NOTICE.relink;
    if (/^\W*tip\b|external player/i.test(name)) return NOTICE.tip;
    if (/^https?:\/\/(www\.)?google\.[a-z.]+(\/|$)/i.test(url || '')) return NOTICE.none;
    return '';
  }

  /* A match's source is a channel (Sports Streams, 2026-11-15: «Leaf (Strong) · US : FOX SPORTS 1», details «1920x1080 · Stereo ·
     ~9.2 Mbps · Leaf (Strong) · small delay»): the channel and its country from the name, the add-on's server before them, and
     Arabic commentary when the name tells it: the word, Arabic letters, an Arab country, or an Arab sports channel. «AR» alone
     may be Argentina, so it counts only with beIN */
  var ARAB_PLACE = /^(SA|KSA|AE|UAE|QA|EG|KW|OM|BH|JO|LB|IQ|MA|DZ|TN|LY|SY|PS|YE|SD|MENA|ARAB|ARABIC)$/;
  var ARAB_TV = /\b(ssc|ad\s?sports?|abu\s?dhabi|dubai\s?sports?|sharjah\s?sports?|al\s?kass|alkass|on\s?time\s?sports?|kuwait\s?sports?|oman\s?sports?|bahrain\s?sports?|jordan\s?sports?|ksa\s?sports?|saudi\s?sports?|thmanyah|nile\s?sports?|mbc\s?pro)\b|\bbein\s?sports?\b.*\b(ar|arabic|mena)\b/i;
  var PLACE_AR = { US: 'أمريكا', USA: 'أمريكا', UK: 'بريطانيا', GB: 'بريطانيا', CA: 'كندا', AU: 'أستراليا', IE: 'إيرلندا', NZ: 'نيوزيلندا', ZA: 'جنوب أفريقيا',
    IN: 'الهند', ES: 'إسبانيا', MX: 'المكسيك', FR: 'فرنسا', DE: 'ألمانيا', IT: 'إيطاليا', PT: 'البرتغال', BR: 'البرازيل', NL: 'هولندا', BE: 'بلجيكا',
    TR: 'تركيا', SA: 'السعودية', KSA: 'السعودية', AE: 'الإمارات', UAE: 'الإمارات', QA: 'قطر', EG: 'مصر', KW: 'الكويت', OM: 'عُمان', BH: 'البحرين',
    JO: 'الأردن', MENA: 'الشرق الأوسط' };
  function channel(o) {
    if (o._ch) return o._ch;
    /* a language or a picture size as a part of its own («Alpha 1 · Arabic · HD») is not the channel */
    var parts = String(o.name || '').split(/\s+[·•|]\s+/).filter(function (p) { return p && !/^(arabic|english|spanish|french|german|italian|portuguese|turkish|dutch|russian|عربي|عربية|f?hd|sd|uhd|4k|\d{3,4}p)$/i.test(p.trim()); });
    var last = parts[parts.length - 1] || '';
    var m = /^\(?([A-Za-z]{2,6})\)?\s*:\s*(.+)$/.exec(last);
    var place = m ? m[1].toUpperCase() : '', name = (m ? m[2] : last).trim();
    if (/^(HD|FHD|UHD|SD|4K)$/.test(place)) place = ''; /* «(HD) : TNT SPORT 1» */
    var text = (o.name || '') + ' ' + (o.lines || []).join(' ');
    var arabic = /arabic|\barab\b|عرب|[\u0600-\u06FF]/i.test(text) || ARAB_TV.test(text) || ARAB_PLACE.test(place) || (place === 'AR' && /\bbein\b/i.test(name));
    var delay = /small delay/i.test(text) ? 'تأخير بسيط' : /no delay|low latency|real-?time/i.test(text) ? 'بدون تأخير' : /(big|high|large) delay/i.test(text) ? 'تأخير' : '';
    return (o._ch = { name: name, place: place, placeName: PLACE_AR[place] || (arabic && place === 'AR' ? '' : place), server: parts.slice(0, -1).join(' · '), arabic: arabic, delay: delay });
  }

  /* a live channel's picture rate as its add-on gives it («1920x1080 · Stereo · ~6.2 Mbps», or in kbps): the same 1080p looks
     cleaner with more (the owner, 2026-11-25: «كيف اعرف وش افضل واحد في كم البيانات»). 0: not said */
  function rateOf(text) {
    var m = /(\d+(?:\.\d+)?)\s*mbps\b/i.exec(text);
    if (m) return +m[1];
    m = /(\d{3,6})\s*kbps\b/i.exec(text);
    return m ? +m[1] / 1000 : 0;
  }

  function parse(s) {
    var a = s._addon || { manifest: { name: '', id: '' } };
    var name = s.name || '', title = s.title || s.description || '';
    var text = name + '\n' + title;
    var hints = s.behaviorHints || {};
    var res = /\b(2160p|4k|uhd)\b/i.test(text) ? 2160 : /\b1080p\b/i.test(text) ? 1080 : /\b720p\b/i.test(text) ? 720 : /\b(480p|sd)\b/i.test(text) ? 480 : 0;
    /* a picture written as its size («1920x1080 · Stereo», a live channel's) */
    var wh = !res && /\b\d{3,4}\s?x\s?(\d{3,4})\b/.exec(text);
    if (wh) res = +wh[1] >= 2000 ? 2160 : +wh[1] >= 1000 ? 1080 : +wh[1] >= 700 ? 720 : 480;
    var lines = title.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
    var file = hints.filename || '';
    if (!file) { var f = lines.filter(function (l) { return /\.(mkv|mp4|avi|m4v|ts|webm)$/i.test(l); })[0]; if (f) file = f.split('/').pop(); }
    var url = s.url || '';
    var o = {
      raw: s,
      addonId: a.manifest.id,
      addonName: a.manifest.name || '',
      name: name,
      lines: lines,
      file: file,
      res: res,
      dv: /\b(dv|dovi|dolby\s*vision)\b/i.test(text),
      hdr10p: /hdr10\+|hdr10plus/i.test(text),
      hdr: /\bhdr(10)?\b/i.test(text),
      atmos: /atmos/i.test(text),
      audio: (/(truehd|dts-?hd(\s?ma)?|dts-?x|dts|ddp\s?5\.1|ddp|dd\+|eac3|ac3|aac|flac|opus)/i.exec(text) || [''])[0].toUpperCase(),
      codec: (/(x265|hevc|h\.?265|x264|h\.?264|avc|av1)/i.exec(text) || [''])[0].toUpperCase().replace('H.', 'H'),
      size: sizeOf(text, hints),
      mbps: rateOf(text),
      seeds: +((/👤\s*(\d+)/.exec(text) || [0, 0])[1]),
      cached: CACHE_TAG.test(name) ? true : NOT_CACHED.test(name) ? false : null,
      speeder: a.manifest.id === CS.config.speederId,
      cloud: a.manifest.id === CS.config.cloudId,
      bingeGroup: hints.bingeGroup || '',
      group: (/[-. (]([A-Za-z0-9]{2,12})\)?\.(mkv|mp4)$/.exec(file) || /\b(?:x265|x264|hevc)\s+([A-Za-z0-9]{2,12})\)/i.exec(file) || ['', ''])[1],
      site: siteOf(text),
      team: teamIn(file) || teamIn(lines[0]),
      url: url,
      infoHash: s.infoHash || '',
      fileIdx: s.fileIdx,
      why: ''
    };
    var notice = noticeOf(name, url);
    if (notice) o.why = notice;
    else if (s.ytId || s.externalUrl) o.why = 'رابط خارجي';
    else if (hints.proxyHeaders && hints.proxyHeaders.request) o.why = 'يحتاج ترويسات خاصة';
    else if (!url && !s.infoHash) o.why = 'بدون رابط';
    else if (!url && s.infoHash) o.needsServer = true;
    /* Dolby Vision made for Blu-ray players (profile 7, two layers): an LG TV plays such a file as its HDR base (the owner, 2026-11-21:
       «مايشتغل دولبي فجن يشتغل اتش دي ار» on a UHD Blu-ray Remux). Said by the name (P7, FEL, MEL), or by a Blu-ray Remux, which
       keeps both layers, unless the name says profile 8 or 5. A file already read says it for sure (dvSeen) */
    o.dv7 = o.dv && (/\b(p7|dv\.?p?7|profile\s*7)\b|\b(dv|dovi)[ .-]?(fel|mel)\b|\b(fel|mel)[ .-]?(dv|dovi)\b/i.test(text) ||
      /\b(bd-?)?remux\b/i.test(text) && !/\b(p[58]|dv\.?p?[58]|profile\s*[58])\b/i.test(text));
    o.langs = langsOf(o);
    var seen = knownTracks()[sameFile(o)];
    if (seen && seen.p != null && o.dv) { o.dv7 = seen.p === 7; o.dvSure = true; }
    if (seen && seen.r != null) o.fits = seen.r; /* a subtitle can be fitted to it (fitKnown) */
    if (seen && seen.a) {
      /* said: what the name says, kept for telling a dubbed-only copy when the file's own audio tracks carry no language;
         heard: the audio languages are the file's own. A file only played (heard()) has its subtitles still from the name */
      var said = o.langs;
      o.langs = { audio: seen.a.length ? seen.a : said.audio, subs: seen.s || said.subs, sure: true, anySubs: seen.s ? seen.s.length > 0 : said.anySubs,
        multiAudio: false, multiSubs: seen.s ? false : said.multiSubs, heard: seen.w === 1 && seen.a.length > 0, said: said };
    }
    return o;
  }

  /* Has this copy none of the audio languages wanted for its title (session.js, audioWanted: the original, or the viewer's own)?
     Its own tracks say so once read; before that its name and flags do: one naming languages, none of them wanted, and not
     "multi" or "dual" (those keep the original beside the dub). A copy that names no language is the original, as nearly always */
  function lacks(o, wanted) {
    if (!wanted || !wanted.length) return false;
    var L = o.langs || {};
    var has = function (list) { return wanted.some(function (c) { return list.indexOf(c) >= 0; }); };
    if (L.heard) return !has(L.audio);
    var S = L.said || L, a = S.audio || [];
    if (!a.length || S.multiAudio || S.dual || a.indexOf('orig') >= 0) return false;
    return !has(a) && !has(S.flags || []);
  }

  /* How good the picture and sound are, the file's size not held against it («الأعلى»): the resolution first, then the kind of
     copy (a Remux over a Blu-ray encode over a web copy over TV), HDR, the sound, and among copies of one kind the bigger file (more
     bitrate). A camera copy or an upscaled one comes last */
  function quality(o) {
    var t = (o.file + ' ' + o.name + ' ' + o.lines.join(' ')).toLowerCase();
    var q = o.res * 4;
    if (/remux\b/.test(t)) q += 900; /* BDRemux, BD-Remux too */
    else if (/blu-?ray|\bbd-?rip\b|\bbrrip\b/.test(t)) q += 600;
    else if (/web-?dl|\bweb\b/.test(t)) q += 450;
    else if (/web-?rip/.test(t)) q += 300;
    else if (/hdtv/.test(t)) q += 100;
    if (/\b(cam|hdcam|camrip|ts|hdts|telesync|tc|telecine|scr|screener)\b/.test(t)) q -= 6000;
    if (/upscal/.test(t)) q -= 4500; /* "4K" made from a smaller picture: below a real 1080p */
    /* on the TV, real Dolby Vision is what it is watched for: above a Remux in HDR alone (a profile 7 one too: that is what it plays) */
    if (o.dv && !o.dv7) q += CS.isTV ? 1000 : 300; else if (o.hdr10p) q += 250; else if (o.hdr || o.dv7) q += 200;
    if (/truehd|atmos/.test(t)) q += 150; else if (/dts-?hd|dts-?x/.test(t)) q += 120; else if (/\bdts\b/.test(t)) q += 80; else if (/ddp|dd\+|eac3/.test(t)) q += 60;
    if (o.size) q += Math.min(800, Math.log(o.size / 1073741824 + 1) * 220);
    return q;
  }

  /* ---------- the viewer's source preferences (the settings' «المصادر»; the owner, 2026-11-28: «نظام فلترة لنوع المصادر ... الجودة
     المفضلة ... نوع الصوت المفضل») ----------
     Each one set says, for a source: true (it is so), false (it says otherwise), or null (it does not say). A match moves it up, a
     mismatch down; one that does not say stays put. «ينخفي» hides only the mismatches. A live channel (HLS) is left as it is */
  var PREF_W = 3000;
  function textOf(o) { return ((o.file || '') + ' ' + (o.name || '') + ' ' + (o.lines || []).join(' ')).toLowerCase(); }
  function prefChecks(o) {
    var S = CS.settings, out = [];
    if (/\.m3u8?(?:[?#]|$)/i.test(o.url || '')) return out;
    var t = textOf(o);
    var hdr = !!(o.dv || o.hdr || o.hdr10p), dv = !!(o.dv && !o.dv7);
    var surround = /\b[57]\.1\b|\bddp|dd\+|\beac3\b|\bac-?3\b|\bdts|truehd|atmos/.test(t), stereo = !surround && /\b2\.0\b|stereo|\baac\b/.test(t);
    var kind = /remux\b/.test(t) ? 'remux' : /blu-?ray|\bbd-?rip\b|\bbrrip\b/.test(t) ? 'bluray' : /web-?(dl|rip)|\bweb\b/.test(t) ? 'web' : '';
    var codec = /x265|hevc|h\.?265/.test(t) ? 'hevc' : /x264|\bavc\b|h\.?264/.test(t) ? 'avc' : '';
    var q = S.preferQuality;
    if (q === '1080p' || q === '720p') out.push({ k: 'res', ok: o.res ? o.res === parseInt(q, 10) : null });
    if (S.srcAudio && S.srcAudio !== 'any') {
      var a = S.srcAudio;
      out.push({ k: 'audio', ok: a === 'atmos' ? (/atmos/.test(t) ? true : surround || stereo ? false : null)
        : a === 'dts' ? (/\bdts/.test(t) ? true : surround || stereo ? false : null)
        : a === 'surround' ? (surround ? true : stereo ? false : null)
        : (stereo ? true : surround ? false : null) });
    }
    if (S.srcHdr && S.srcHdr !== 'any') out.push({ k: 'hdr', ok: S.srcHdr === 'dv' ? dv : S.srcHdr === 'hdr' ? hdr : !hdr });
    if (S.srcKind && S.srcKind !== 'any') out.push({ k: 'kind', ok: kind ? kind === S.srcKind : null });
    if (S.srcCodec && S.srcCodec !== 'any') out.push({ k: 'codec', ok: codec ? codec === S.srcCodec : null });
    if (+S.srcMaxGb > 0) out.push({ k: 'size', ok: o.size ? o.size <= S.srcMaxGb * 1073741824 : null });
    return out;
  }
  /* within ±15,000: below a title's own language (dubOnly −20,000) and readiness (+100,000), above the copy's own quality steps */
  function prefScore(o) {
    var s = 0;
    prefChecks(o).forEach(function (c) { if (c.ok === true) s += PREF_W; else if (c.ok === false) s -= c.k === 'size' ? 4 * PREF_W : PREF_W; });
    return Math.max(-15000, Math.min(15000, s));
  }
  /* «ينخفي»: none of the set preferences said otherwise */
  function fitsPrefs(o) { return !prefChecks(o).some(function (c) { return c.ok === false; }); }

  /* Ready to play first (a file the service has not fetched would play its "please wait" clip), then the quality, whatever the
     add-on: the owner wants the best on top, through the PC (⚡), the cloud add-on or any other. Between two of the same quality,
     the one through the PC (it starts faster), then the cloud one */
  function rank(o) {
    var r = prefScore(o); /* the settings' «المصادر» */
    if (o.speeder) r += 3;
    else if (o.cloud) r += 2;
    if (o.cached === true) r += 1e5; else if (o.cached === null && o.url) r += 5e4;
    if (o.needsServer) r -= 2e5;
    if (o.dubOnly) r -= 2e4; /* dubbed only, the title's own language not in it: after every copy that has it, whatever the quality */
    var q = CS.settings.preferQuality;
    if (q === '1080p') r += o.res === 1080 ? 9e3 : o.res === 2160 ? 6e3 : o.res * 2;
    else if (q === '720p') r += o.res === 720 ? 9e3 : o.res === 1080 ? 6e3 : o.res;
    else return r + quality(o);
    if (o.dv && !o.dv7) r += 600; else if (o.hdr10p) r += 400; else if (o.hdr || o.dv7) r += 300;
    return r;
  }

  /* the same file from two add-ons has the same name and size */
  function sameFile(o) { return (o.file || o.lines[0] || '') + '|' + o.size; }

  /* ---------- languages: the audio a file has, and the subtitles inside it ----------
     Read from what the add-on writes (the release name, the file name, Torrentio's flags), so it is a good guess, not a
     promise. Once a file was opened and its own track list read (mkvindex.js), that list is kept and shown instead. */
  var LANGS = [
    /* code, name, full words (always a language), short codes (a language only next to other languages, sub/dub/audio
       words, or written in capitals), flags */
    ['ar', 'العربية', 'arabic|arab', 'ara|ar', '🇸🇦🇦🇪🇪🇬🇰🇼🇶🇦🇯🇴🇱🇧🇲🇦🇩🇿🇹🇳🇮🇶🇸🇾'],
    ['en', 'الإنجليزية', 'english', 'eng|en', '🇬🇧🇺🇸'],
    ['ja', 'اليابانية', 'japanese', 'jap|jpn|jp|ja', '🇯🇵'],
    ['ko', 'الكورية', 'korean', 'kor|ko', '🇰🇷'],
    ['zh', 'الصينية', 'chinese|mandarin|cantonese', 'chi|chs|cht|zho|zh', '🇨🇳🇹🇼🇭🇰'],
    ['fr', 'الفرنسية', 'french|truefrench', 'fre|fra|fr|vf|vff|vfq|vfi|vf2', '🇫🇷'],
    ['de', 'الألمانية', 'german', 'ger|deu|de', '🇩🇪'],
    ['es', 'الإسبانية', 'spanish|castellano|latino|espanol', 'spa|esp|es|lat', '🇪🇸🇲🇽'],
    ['it', 'الإيطالية', 'italian', 'ita|it', '🇮🇹'],
    ['pt', 'البرتغالية', 'portuguese|dublado', 'por|pt|ptbr', '🇵🇹🇧🇷'],
    ['ru', 'الروسية', 'russian', 'rus|ru', '🇷🇺'],
    ['uk', 'الأوكرانية', 'ukrainian', 'ukr|ua', '🇺🇦'],
    ['hi', 'الهندية', 'hindi', 'hin', '🇮🇳'],
    ['ta', 'التاميلية', 'tamil', 'tam', ''],
    ['te', 'التيلوغوية', 'telugu', 'tel', ''],
    ['tr', 'التركية', 'turkish', 'tur', '🇹🇷'],
    ['pl', 'البولندية', 'polish', 'pol', '🇵🇱'],
    ['nl', 'الهولندية', 'dutch', 'nld|dut', '🇳🇱'],
    ['sv', 'السويدية', 'swedish', 'swe', '🇸🇪'],
    ['da', 'الدنماركية', 'danish', 'dan', '🇩🇰'],
    ['no', 'النرويجية', 'norwegian', 'nor', '🇳🇴'],
    ['cs', 'التشيكية', 'czech', 'cze|ces', '🇨🇿'],
    ['hu', 'المجرية', 'hungarian', 'hun', '🇭🇺'],
    ['hr', 'الكرواتية', 'croatian', 'hrv', '🇭🇷'],
    ['th', 'التايلندية', 'thai', 'tha', '🇹🇭'],
    ['id', 'الإندونيسية', 'indonesian', 'ind', '🇮🇩'],
    ['fa', 'الفارسية', 'persian|farsi', 'per|fas', '🇮🇷'],
    /* named only by a file's own tracks (their short codes are words too often to be read from a name) */
    ['fi', 'الفنلندية', 'finnish', '', '🇫🇮'],
    ['el', 'اليونانية', 'greek', '', '🇬🇷'],
    ['he', 'العبرية', 'hebrew', '', ''],
    ['ro', 'الرومانية', 'romanian', '', '🇷🇴'],
    ['ms', 'الملايوية', 'malay', '', '🇲🇾'],
    ['vi', 'الفيتنامية', 'vietnamese', '', '🇻🇳'],
    ['bg', 'البلغارية', 'bulgarian', '', '🇧🇬'],
    ['sr', 'الصربية', 'serbian', '', '🇷🇸'],
    ['sk', 'السلوفاكية', 'slovak', '', '🇸🇰'],
    ['sl', 'السلوفينية', 'slovenian', '', '🇸🇮'],
    ['et', 'الإستونية', 'estonian', '', '🇪🇪'],
    ['lv', 'اللاتفية', 'latvian', '', '🇱🇻'],
    ['lt', 'الليتوانية', 'lithuanian', '', '🇱🇹'],
    ['ca', 'الكتالونية', 'catalan', '', ''],
    ['tl', 'الفلبينية', 'filipino|tagalog', '', '🇵🇭'],
    ['bn', 'البنغالية', 'bengali', '', '🇧🇩'],
    ['ur', 'الأردية', 'urdu', '', '🇵🇰']
  ];
  var LANG_NAME = { orig: 'الأصلية' }, FULL = {}, SHORT = {}, FLAG = {};
  LANGS.forEach(function (l) {
    LANG_NAME[l[0]] = l[1];
    l[2].split('|').forEach(function (w) { FULL[w] = l[0]; });
    l[3].split('|').forEach(function (w) { if (w) SHORT[w] = l[0]; });
    (l[4].match(/[\uD83C][\uDDE6-\uDDFF][\uD83C][\uDDE6-\uDDFF]/g) || []).forEach(function (f) { FLAG[f] = l[0]; });
  });
  var SUB_WORD = /^(subs?|subbed|subtitles?|subtitulado|legendado|stfr)$/;
  /* one word that holds both: "engsub", "esubs", "arsub" */
  var SUB_JOINED = /^(eng?|ara?|jap|fre|spa|ita|ger|rus|kor|chi|por)subs?$/;
  var AUDIO_WORD = /^(dub|dubbed|dubs|audio|audios|dublado|doblaje|voice)$/;

  function langsOf(o) {
    var text = [o.name].concat(o.lines).join(' ');
    var flags = (text.match(/[\uD83C][\uDDE6-\uDDFF][\uD83C][\uDDE6-\uDDFF]/g) || []);
    /* "JAP+Sub" (Japanese, with subtitles) is not Japanese subtitles */
    var plain = text.replace(/[\uD800-\uDFFF]/g, ' ').replace(/\+\s*subs?\b/gi, ' withsub ');
    var words = plain.split(/[\s._()\[\]{}|\/,;:+&-]+/).filter(Boolean);
    var lower = words.map(function (w) { return w.toLowerCase(); });
    /* a release that speaks of dubs or carries language flags: the word "Original" in it is a track, not part of a title */
    var dubbed = flags.length > 0 || lower.some(function (x) { return /^(dub|dubs|dubbed|mvo|dvo|avo|dublado|doblaje)$/.test(x); });
    var out = { audio: [], subs: [], multiAudio: false, multiSubs: false, anySubs: false, dual: false };
    var add = function (list, c) { if (c && list.indexOf(c) < 0) list.push(c); };
    function langAt(i) {
      var w = lower[i];
      if (w == null) return '';
      if (FULL[w]) return FULL[w];
      if (!SHORT[w]) return '';
      /* a short code counts in capitals (ITA, RUS), or beside another language or a sub/dub word */
      var caps = words[i].length >= 3 && words[i] === words[i].toUpperCase() && !/^(ES|IT|DE|EN|AR|JA|KO|ZH|FR|PT|RU|UA)$/.test(words[i]);
      var near = function (j) { var x = lower[j]; return x != null && (FULL[x] || SHORT[x] || SUB_WORD.test(x) || AUDIO_WORD.test(x) || x === 'sub'); };
      return caps || near(i - 1) || near(i + 1) ? SHORT[w] : '';
    }
    var subList = false; /* after "sub:" every language is a subtitle */
    for (var i = 0; i < lower.length; i++) {
      var w = lower[i], next = lower[i + 1] || '', prev = lower[i - 1] || '';
      if (w === 'dual' && next === 'audio') { out.dual = true; i++; continue; }
      if (w === 'dual') { out.dual = true; continue; }
      if ((w === 'multi' || w === 'multiple') && (next === 'audio' || next === 'audios')) { out.multiAudio = true; i++; continue; }
      /* "Multiple Subtitle [ENG][ARA]…": the languages after it are subtitles */
      if ((w === 'multi' || w === 'multiple') && SUB_WORD.test(next)) { out.multiSubs = true; subList = true; i++; continue; }
      if (w === 'multisub' || w === 'multisubs' || w === 'msub' || w === 'msubs') { out.multiSubs = true; subList = true; continue; }
      if (w === 'multi' || w === 'multidub' || w === 'multilang') { out.multiAudio = true; continue; }
      if (w === 'vostfr' || w === 'vost') { add(out.subs, 'fr'); add(out.audio, 'orig'); continue; }
      if (w === 'esub' || w === 'esubs') { add(out.subs, 'en'); continue; }
      var joined = SUB_JOINED.exec(w);
      if (joined) { add(out.subs, SHORT[joined[1]] || FULL[joined[1]] || (joined[1] === 'e' ? 'en' : '')); continue; }
      if (w === 'withsub' || w === 'subbed' || w === 'hardsub') { out.anySubs = true; subList = false; continue; }
      if (w === 'sub' || w === 'subs') { subList = !!langAt(i + 1); if (!subList) out.anySubs = true; continue; }
      /* "3xRus": three Russian tracks */
      var count = /^\d+x([a-z]{2,3})$/.exec(w);
      if (count && (SHORT[count[1]] || FULL[count[1]])) { add(out.audio, SHORT[count[1]] || FULL[count[1]]); continue; }
      /* "Dub + MVO + Original": the title's own track is there beside the dubs */
      if ((w === 'original' || w === 'orig') && dubbed) { add(out.audio, 'orig'); continue; }
      var c = langAt(i);
      /* a list of subtitles goes on over region marks (POR-BR, SPA-LA) */
      if (!c) { if (!SUB_WORD.test(w) && w.length > 2) subList = false; continue; }
      if (subList || SUB_WORD.test(next)) add(out.subs, c);
      else add(out.audio, c);
    }
    /* Torrentio's flags: the languages of the release. Ones already named as subtitles stay subtitles; with only
       "Multi Subs" said, a flag cannot be told apart, so it is left out */
    var subsOnly = /multi(ple)?[\s-]*sub/i.test(text) && !/dub|dual|multi(ple)?[\s-]*audio/i.test(text);
    flags.forEach(function (f) { var c = FLAG[f]; if (c && out.subs.indexOf(c) < 0 && !subsOnly) add(out.audio, c); });
    /* every flag's language, whatever it was taken for: a release said to have English may have it as a track though its name
       reads as "Eng Subs" (lacks() does not call such a copy dubbed only) */
    out.flags = [];
    flags.forEach(function (f) { add(out.flags, FLAG[f]); });
    if (out.dual) {
      /* two tracks: the original and a dub (English when none is named) */
      add(out.audio, 'orig');
      if (!out.audio.some(function (c) { return c !== 'orig'; })) add(out.audio, 'en');
    }
    if (out.subs.length || out.multiSubs) out.anySubs = true;
    return out;
  }

  /* a file's own tracks, once read: kept by file (name and size), the last 400 */
  var liveSpeeds = {}; /* liveSpeed: a channel's link -> {at, r} */
  var TRACKS_KEY = 'fileTracks';
  var known = null;
  function knownTracks() { if (!known) known = CS.cache.get(TRACKS_KEY) || {}; return known; }
  /* three letters (and old two-letter ones) as files write them -> ours; '' : a language we do not list */
  var ALIAS = { jpn: 'ja', zho: 'zh', fra: 'fr', deu: 'de', spa: 'es', ita: 'it', por: 'pt', rus: 'ru', ukr: 'uk', hin: 'hi', tur: 'tr', pol: 'pl', nld: 'nl', swe: 'sv', dan: 'da', nor: 'no', ces: 'cs', hun: 'hu', hrv: 'hr', tha: 'th', ind: 'id', fas: 'fa', kor: 'ko', ara: 'ar', eng: 'en',
    nob: 'no', nno: 'no', nb: 'no', nn: 'no', fin: 'fi', gre: 'el', ell: 'el', heb: 'he', iw: 'he', rum: 'ro', ron: 'ro', may: 'ms', msa: 'ms', vie: 'vi', bul: 'bg', srp: 'sr', scc: 'sr', slo: 'sk', slk: 'sk', slv: 'sl', est: 'et', lav: 'lv', lit: 'lt', cat: 'ca', fil: 'tl', tgl: 'tl', ben: 'bn', urd: 'ur', baq: '', eus: '', glg: '', fre: 'fr', ger: 'de', dut: 'nl', cze: 'cs', chi: 'zh', per: 'fa', tam: 'ta', tel: 'te' };
  function iso2(code) {
    /* "spa-419", "pt-BR", "zh-Hans": the language part */
    code = String(code || '').toLowerCase().split(/[-_]/)[0];
    if (!code || code === 'und' || code === 'mul' || code === 'zxx') return '';
    if (code.length === 2 && LANG_NAME[code]) return code;
    if (ALIAS[code] !== undefined) return ALIAS[code];
    return SHORT[code] || FULL[code] || '';
  }

  /* Two sources of one class are the same picture and sound, the size aside: resolution, kind of copy, HDR, sound */
  function klass(o) {
    var t = (o.file + ' ' + o.name + ' ' + o.lines.join(' ')).toLowerCase();
    var kind = /remux\b/.test(t) ? 'remux' : /blu-?ray|\bbd-?rip\b|\bbrrip\b/.test(t) ? 'bluray' : /web-?dl|\bweb\b/.test(t) ? 'webdl' : /web-?rip/.test(t) ? 'webrip' : /hdtv/.test(t) ? 'hdtv' : 'other';
    var hdr = o.dv && !o.dv7 ? 'dv' : o.hdr10p ? 'hdr10p' : o.hdr || o.dv7 ? 'hdr' : 'sdr';
    var sound = /truehd|atmos/.test(t) ? 'truehd' : /dts-?hd|dts-?x/.test(t) ? 'dtshd' : /\bdts\b/.test(t) ? 'dts' : /ddp|dd\+|eac3/.test(t) ? 'ddp' : 'other';
    /* the spoken languages too: an Italian copy is not the same as the original */
    return [o.res, kind, hdr, sound, ((o.langs && o.langs.audio) || []).slice().sort().join(',')].join('|');
  }

  /* Does the source answer? Two bytes asked for; resolves with the time taken, rejects on a refusal or after ms. abort() stops it */
  function probe(o, ms) {
    var url = playUrl(o), c = typeof AbortController !== 'undefined' ? new AbortController() : null, t0 = Date.now();
    var p = new Promise(function (ok, no) {
      if (!url) { no(new Error('no link')); return; }
      /* Windows and the phone: the app asks (the page may not: another origin, or plain http under https) */
      if (CS.hostProbe) { CS.hostProbe(url, ms || 12000).then(ok, no); return; }
      var timer = setTimeout(function () { if (c) c.abort(); no(new Error('timeout')); }, ms || 12000);
      fetch(url, { headers: { Range: 'bytes=0-1' }, signal: c ? c.signal : undefined, cache: 'no-store' }).then(function (r) {
        clearTimeout(timer);
        if (c) c.abort(); /* only the answer is wanted, not a whole file */
        /* a web page is not a video, whatever the source calls itself (a link to a site in a source's place) */
        if (/text\/html/i.test(r.headers.get('content-type') || '')) no(new Error('a web page, not a video'));
        else if (r.status === 206 || r.status === 200) ok(Date.now() - t0); else no(new Error('status ' + r.status));
      }, function (e) { clearTimeout(timer); no(e); });
    });
    p.abort = function () { if (c) c.abort(); };
    return p;
  }

  function playUrl(o) {
    if (o.url) return o.url;
    if (o.infoHash) {
      var srv = CS.pcUrl(CS.config.ports.stremioServer);
      if (!srv) return '';
      var which = o.fileIdx != null ? o.fileIdx : o.file ? encodeURIComponent(o.file) : -1;
      return srv + '/' + o.infoHash + '/' + which;
    }
    return '';
  }

  CS.streams = {
    parse: parse,
    quality: quality,
    klass: klass,
    probe: probe,
    NOTICE: NOTICE,
    channel: channel,
    /* «تشغيل أفضل مصدر تلقائيًا»: the best and those of its very class (only the size differs), at most n, ready to play */
    peers: function (list, n) {
      var ok = list.filter(function (o) { return o.cached !== false && playUrl(o) && !o.needsServer; });
      if (!ok.length) return [];
      var k = klass(ok[0]);
      return ok.filter(function (o) { return klass(o) === k; }).slice(0, n || 5);
    },
    langsOf: langsOf,
    langName: function (c) { return LANG_NAME[c] || c; },
    /* a played file's own track list (mkvindex.js): its audio languages and the subtitles inside it, kept for next time */
    remember: function (o, tracks) {
      if (!o || !tracks || !tracks.length || !(o.file || o.lines && o.lines[0])) return;
      var a = [], s = [], whole = true; /* whole: every audio track names its language, so "none of them is English" can be said */
      tracks.forEach(function (t) {
        var c = iso2(t.lang);
        if (t.type === 2 && !c) whole = false;
        if (t.type === 2 && c && a.indexOf(c) < 0) a.push(c);
        if (t.type === 17 && !t.forced && c && s.indexOf(c) < 0) s.push(c);
      });
      var all = knownTracks(), key = sameFile(o);
      all[key] = { a: a, s: s, t: Date.now(), w: whole ? 1 : 0, p: all[key] ? all[key].p : undefined, r: all[key] ? all[key].r : undefined };
      var keys = Object.keys(all);
      if (keys.length > 400) keys.sort(function (x, y) { return all[x].t - all[y].t; }).slice(0, keys.length - 400).forEach(function (k) { delete all[k]; });
      CS.cache.set(TRACKS_KEY, all);
      o.langs = { audio: a.length ? a : o.langs.audio, subs: s, sure: true, anySubs: s.length > 0, multiAudio: false, multiSubs: false, heard: whole && a.length > 0, said: o.langs.said || o.langs };
    },
    /* a played file's audio languages, as its player names them (eng, rus, ja…): kept like remember()'s, for the list and for
       keeping the automatic choice away from a dubbed-only copy next time. The subtitles known for the file stay as they are */
    heard: function (o, langs) {
      if (!o || !langs || !langs.length || !(o.file || o.lines && o.lines[0])) return;
      var a = [], whole = true;
      langs.forEach(function (l) { var c = iso2(l); if (!c) whole = false; else if (a.indexOf(c) < 0) a.push(c); });
      if (!a.length || !whole) return; /* a track that names no language may be the very one wanted: nothing is concluded */
      var all = knownTracks(), key = sameFile(o), was = all[key];
      all[key] = { a: a, s: was && was.s ? was.s : null, t: Date.now(), w: 1, p: was ? was.p : undefined, r: was ? was.r : undefined };
      var keys = Object.keys(all);
      if (keys.length > 400) keys.sort(function (x, y) { return all[x].t - all[y].t; }).slice(0, keys.length - 400).forEach(function (k) { delete all[k]; });
      CS.cache.set(TRACKS_KEY, all);
    },
    /* can a subtitle be fitted to this copy: its index holds a subtitle track to take times from (1), or none (0). Kept with its
       tracks, so «شغّل أفضل مصدر تلقائيًا» prefers the copies that have one (the owner, 2026-12-02: The Office S02E07 played from
       a RARBG copy with no subtitle inside, and its subtitle could not be fitted, nor its match shown) */
    fitKnown: function (o, ok) {
      if (!o || !(o.file || o.lines && o.lines[0])) return;
      var all = knownTracks(), key = sameFile(o), was = all[key] || { t: 0 };
      was.r = ok ? 1 : 0;
      was.t = Date.now();
      all[key] = was;
      var keys = Object.keys(all);
      if (keys.length > 400) keys.sort(function (x, y) { return all[x].t - all[y].t; }).slice(0, keys.length - 400).forEach(function (k) { delete all[k]; });
      CS.cache.set(TRACKS_KEY, all);
      o.fits = was.r;
    },
    /* the Dolby Vision profile read from a played file (fileindex.js dvProfile): kept with its tracks, for the list next time */
    dvSeen: function (o, p) {
      if (!o || p == null || !(o.file || o.lines && o.lines[0])) return;
      var all = knownTracks(), key = sameFile(o), was = all[key] || { t: 0 };
      was.p = p;
      was.t = Date.now();
      all[key] = was;
      CS.cache.set(TRACKS_KEY, all);
      if (o.dv) { o.dv7 = p === 7; o.dvSure = true; }
    },
    /* a live channel's speed now (the owner, 2026-11-22: the match relays answer some asks in a moment and leave others for half a
       minute): its list, then the first quarter MB of its newest whole segment (the last may still be growing). {ms, mbps} of that
       quarter MB, or null when it did not answer in time. Kept a minute, so the list drawn again does not ask again */
    liveSpeed: function (o, timeout) {
      var url = o && CS.streams.playUrl(o);
      if (!url || !/\.m3u8/i.test(url)) return Promise.resolve(null);
      var kept = liveSpeeds[url];
      if (kept && Date.now() - kept.at < 60000) return Promise.resolve(kept.r);
      var ms = timeout || 8000, ctl = window.AbortController ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctl) ctl.abort(); }, ms);
      var get = function (u, headers) { return fetch(u, { cache: 'no-store', headers: headers || {}, signal: ctl ? ctl.signal : undefined }); };
      var list = function (u) {
        return get(u).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text().then(function (t) { return { text: t, at: r.url || u }; }); });
      };
      var links = function (t) { return t.split('\n').map(function (l) { return l.trim(); }).filter(function (l) { return l && l.charAt(0) !== '#'; }); };
      return list(url).then(function (l) {
        /* a list of lists (several qualities): its first one */
        if (/#EXT-X-STREAM-INF/.test(l.text)) { var v = links(l.text)[0]; return v ? list(new URL(v, l.at).href) : null; }
        return l;
      }).then(function (l) {
        var segs = l ? links(l.text) : [], seg = segs[segs.length - 2] || segs[segs.length - 1];
        if (!seg) return null;
        /* asked twice at once, the quicker counts: one ask left waiting by the relay says little about the channel (and the PC
           asks again too, Speeder.cs) */
        var t0 = Date.now(), one = function () {
          return get(new URL(seg, l.at).href, { Range: 'bytes=0-262143' }).then(function (r) {
            if (!r.ok) throw new Error('HTTP ' + r.status);
            return r.arrayBuffer();
          }).then(function (b) {
            var took = Math.max(1, Date.now() - t0);
            return { ms: took, mbps: Math.round(b.byteLength * 8 / took / 100) / 10 };
          });
        };
        return new Promise(function (ok, bad) {
          var left = 2;
          [one(), one()].forEach(function (p) { p.then(ok, function (e) { if (--left === 0) bad(e); }); });
        });
      }).then(null, function () { return null; }).then(function (r) {
        clearTimeout(timer);
        liveSpeeds[url] = { at: Date.now(), r: r };
        return r;
      });
    },
    lacks: lacks,
    /* a track's language as a player names it -> our two letters ('' when unknown or not named) */
    langCode: iso2,
    /* a language's codes as files and players write them: "en" -> en, eng */
    langForms: function (c) {
      var out = [c];
      Object.keys(ALIAS).forEach(function (k) { if (ALIAS[k] === c && out.indexOf(k) < 0) out.push(k); });
      return out;
    },
    /* every add-on's answer -> one ordered list. Torrentio copies already offered through ⚡ are hidden, unless keepCopies
       (⚡ just failed — the PC went off — so the direct copy must be there to pick). The same for copies of what the cloud
       add-on offers, which itself gives way to ⚡ */
    order: function (raw, keepCopies, wanted) {
      var list = raw.map(parse).filter(function (o) { return !o.why; });
      /* wanted: the audio languages wanted for this title; a copy with none of them goes after the others (dubOnly) */
      list.forEach(function (o) { o.dubOnly = lacks(o, wanted); });
      if (!keepCopies) {
        var fast = {}, cloud = {};
        list.forEach(function (o) { if (o.speeder) fast[sameFile(o)] = 1; else if (o.cloud) cloud[sameFile(o)] = 1; });
        list = list.filter(function (o) {
          if (o.speeder) return true;
          if (fast[sameFile(o)]) return false;
          return o.cloud || !cloud[sameFile(o)];
        });
      }
      list.forEach(function (o, i) { o._i = i; o._rank = rank(o); });
      list.sort(function (a, b) { return b._rank - a._rank || a._i - b._i; });
      return list;
    },
    /* for a download: the direct copy of each file instead of its copy through the PC (⚡), so it goes on away from home
       and with the PC off. A file offered only through ⚡ stays, after the direct ones */
    forDownload: function (raw, wanted) {
      var all = CS.streams.order(raw, true, wanted), direct = {};
      all.forEach(function (o) { if (!o.speeder) direct[sameFile(o)] = 1; });
      var viaPc = all.filter(function (o) { return o.speeder && !direct[sameFile(o)]; });
      return all.filter(function (o) { return !o.speeder; }).concat(viaPc);
    },
    playUrl: playUrl,
    /* the settings' «المصادر»: each preference's verdict on a source, and whether none says otherwise («ينخفي») */
    prefChecks: prefChecks,
    fitsPrefs: fitsPrefs,
    strictPrefs: function () { return !!CS.settings.srcStrict; },
    /* what to remember about a choice, to pick the same kind next time */
    memo: function (o) { return { addonId: o.addonId, bingeGroup: o.bingeGroup, res: o.res, dv: o.dv, group: o.group, speeder: o.speeder }; },
    pickLike: function (list, memo) {
      if (!list.length) return null;
      if (!memo) return list[0];
      var best = null, bestScore = -1;
      /* the same release through the PC, the cloud add-on or directly */
      function release(g) { return (g || '').replace(/^(speeder|cloud)\|/, ''); }
      list.forEach(function (o) {
        var sc = 0;
        if (memo.bingeGroup && release(o.bingeGroup) === release(memo.bingeGroup)) sc += 100;
        if (memo.group && o.group && o.group.toLowerCase() === (memo.group || '').toLowerCase()) sc += 40;
        if (o.res === memo.res) sc += 20;
        if (o.dv === memo.dv) sc += 6;
        if (o.speeder) sc += 8;
        else if (o.cloud) sc += 7;
        if (o.cached === true) sc += 4;
        if (o.dubOnly) sc -= 60; /* a dubbed-only copy only as the very release chosen before (a dub taken on purpose) */
        if (sc > bestScore) { bestScore = sc; best = o; }
      });
      return best;
    },
    badges: function (o) {
      var b = [];
      if (o.res) b.push(o.res === 2160 ? '4K' : o.res + 'p');
      if (o.mbps) b.push(Math.round(o.mbps * 10) / 10 + ' ميجابت'); /* next to the size: how clean that size looks */
      if (o.dv7) b.push('دولبي 7: يطلع HDR');
      else if (o.dv) b.push('Dolby Vision');
      else if (o.hdr10p) b.push('HDR10+');
      else if (o.hdr) b.push('HDR');
      if (o.atmos) b.push('Atmos');
      else if (o.audio) b.push(o.audio);
      if (o.size) b.push(CS.fmtSize(o.size));
      return b;
    }
  };

  /* ---------- «مشاهدة مع صديق»: a friend who does not play the leader's very file (together.js; the owner, 2026-12-09: his
     friend on a weaker line stalled the room with the leader's 4K copy, and played smoothly on his own) ----------
     His own copy of the same episode: what his own automatic pick would play, of the leader's cut (an «Extended» or a PAL copy runs
     longer or faster, and the two would never meet). With «يناسب نته», the best copy his line carries, at the resolution asked */
  var EDITION = /\b(extended|director'?s cut|uncut|unrated|theatrical|imax|ultimate cut|special edition|final cut)\b/i;
  function editionOf(name) {
    var t = String(name || '').replace(/[._]+/g, ' ');
    var m = EDITION.exec(t);
    return (m ? m[1].toLowerCase().replace(/[^a-z]/g, '') : '') + (/\b(pal|25 ?fps)\b/i.test(t) ? '+pal' : '');
  }
  /* Mbit/s a copy needs, from its size and the episode's length (seconds), or what its add-on says */
  function needOf(o, dur) { return o.size && dur > 60 ? o.size * 8 / dur / 1e6 : o.mbps || null; }
  /* opts: {leaderName, fit, res (0 any), mbps (this line, 0 unknown), dur (s), skip: [sameFile keys tried]} -> {pick, why, need} */
  CS.streams.editionOf = editionOf;
  CS.streams.needOf = needOf;
  CS.streams.roomPick = function (list, opts) {
    opts = opts || {};
    var skip = opts.skip || [];
    var ok = list.filter(function (o) { return o.cached !== false && CS.streams.playUrl(o) && !o.needsServer && skip.indexOf(sameFile(o)) < 0; });
    var own = ok.filter(function (o) { return !o.dubOnly; });
    if (own.length) ok = own;
    if (CS.settings.srcStrict) { var liked = ok.filter(fitsPrefs); if (liked.length) ok = liked; }
    var ed = editionOf(opts.leaderName);
    var cut = ok.filter(function (o) { return editionOf(o.file || o.lines[0]) === ed; });
    if (cut.length) ok = cut;
    if (!ok.length) return null;
    if (!opts.fit) return { pick: ok[0], why: 'own', need: needOf(ok[0], opts.dur) };
    var c = opts.res ? ok.filter(function (o) { return o.res === opts.res; }) : ok;
    if (!c.length) c = ok;
    var dur = opts.dur || 0;
    /* three quarters of the line: the rest is for the line's own ups and downs, and the start of each jump */
    if (opts.mbps > 0) {
      var room = opts.mbps * 0.75;
      var fits = c.filter(function (o) { var n = needOf(o, dur); return n != null && n <= room; });
      if (fits.length) return { pick: fits[0], why: 'fits', need: needOf(fits[0], dur) };
    }
    /* none his line carries (or his line not known): the lightest one, so it stops as little as it can */
    var known = c.filter(function (o) { return needOf(o, dur) != null; }).sort(function (a, b) { return needOf(a, dur) - needOf(b, dur); });
    if (!known.length) return { pick: c[0], why: 'unknown', need: null };
    if (!(opts.mbps > 0)) {
      /* the line not measured: the best one that a usual line carries (25 Mbit/s), else the lightest */
      var usual = c.filter(function (o) { var n = needOf(o, dur); return n != null && n <= 25; });
      if (usual.length) return { pick: usual[0], why: 'usual', need: needOf(usual[0], dur) };
    }
    return { pick: known[0], why: 'lightest', need: needOf(known[0], dur) };
  };
  CS.streams.fileKey = sameFile;
})();
