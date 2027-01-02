/*
 * Crimson Stream — Proprietary & Confidential
 * Copyright (c) 2026 محمد. All rights reserved.
 * Unauthorized copying, sharing or use of this file, by any means, is strictly prohibited.
 */
/* Who made a subtitle (the owner, 2027-01-02: «مترجمين أنا أعرفهم بالاسم زي دكتور علي طلال»). Most translators sign inside the file,
   at its start or end («ترجمة وتعديل الدكتور علي طلال»); SubSource and SubDL also hold what the uploader wrote and his name, which our
   add-on hands on (words, up). The signature counts first, then the words; the uploader is told as the uploader and never as the
   translator, for many only moved the times. */
(function () {
  var SHOPS = [[/net ?flix|نت?ي?ت?فل[يئ]?كس|نيتفل[يئ]?كس/i, 'نتفليكس'], [/\bosn\b/i, 'OSN'], [/s-?h-?a-?h-?i-?d\b|شاهد vip|منصة شاهد/i, 'شاهد'], [/crunchy ?roll|كر[ا]?نشي ?رول/i, 'كرانشي رول'],
    [/\bdisney|ديزني/i, 'ديزني'], [/\bamazon|prime video|[اأ]مازون/i, 'أمازون'], [/\bitunes\b/i, 'iTunes'], [/\bhbo\b/i, 'HBO'], [/blu-?ray|بلو ?-?ر[اي]/i, 'البلوراي']];
  var OFFICIAL = /[اأ]صلي[ةه]|رسمي[ةه]|مستخرج|مسحوب|منص[ةه]|official|retail/i;
  var MACHINE = /ترجم[ةه] [اآ]لي[ةه]|بالذكاء الاصطناعي|الذكاء الاصطناعي|\bAI\b.{0,12}(?:sub|translat)|subdl ai|(?:google|machine) translat/i;
  /* words that are about the subtitle and never a name */
  var NOT = new RegExp('(?:^|\\s)(?:' + ('و?(?:ال)?(?:اصليه|رسميه|احترافيه|كامله|كاملا|جديده|ممتازه|ممتاز|دقيقه|صحيحه|منقحه|معدله|مستخرجه|مسحوبه|ماخوذه|مقدمه|محفوظه|متوافقه|خاصه|اليه|حرفيه|نصيه|مدمجه|ملونه|عربيه|انجليزيه|مشاهده|ممتعه|توقيت|الوقت|تعديل|ضبط|تدقيق|نسخه|نسخ|فيلم|فلم|مسلسل|انمي|حلقه|حلقات|موسم|ملف|موقع|مدونه|رابط|منصه|لهجه|خط|حقوق|نظام|تحويل|تعليق|تعليقات|معلومات|حقائق|بيانات|نص|كلمات|لغه|شفره|مترجم|مترجمه|ترجمه|ترجمات|ترجمتي|ترجمت|تريلر|اعلان|جميع|واحده|واحد|بعض|كروت|اولي|نهائيه|متقنه|رائعه|قديمه|سابقه)|' +
    'للنسخه|للنسخ|للفيلم|للفلم|للحلقه|للانمي|للمترجم|للعربيه|للغه|تعديلها|وتم|يرجي|باللهجه|باللغه|محترم|لهذه|لهذا|لهذي|لاصحابها|لصاحبها|بالوان|بالالوان|هذا|هذه|الي|الى|من|في|على|علي ان|عن|مع|لكم|انا|كل|قمت|تم|تمت|لست|ليست|ليس|بدون|افضل|اقوى|حسب|بصيغه|بجوده|ارجو|اتمني|شكرا|لا|ما|ان|التي|الذي|الذين|كان|بها|بلوراي|original|official|professional|bluray|blu-ray|the|this|and|for|from|sync|synced|resynced?|edit(?:ed)?|subtitles?|translat\\w*|arabic|download|only|version|web|x26[45]|720p|1080p|2160p|srt|ass|sub|idx|dvdscr|netflix|osn|itunes|anonymous|insta|instagram|telegram|twitter|facebook|fb|snap|tiktok|انستا|انستقرام|تويتر|تيليجرام|تلجرام|تليجرام|فيسبوك') + ')(?=\\s|$)', 'i');
  var MARK = /(?:^|[^\u0621-\u064a])(?:(?:تمت? |قام ب|هذه )?(?:ال)?ترجم[ةه]|(?:صر[ّ]?فها|نقلها) (?:لل|[إا]لى ال)عربي[ةه]|عر[ّ]?بها|تعريب|مقدم[ةه]? لكم(?= من))(?![\u0621-\u064a])((?: ?[,،&+\/] ?| )?و ?(?:ال)?(?:تعديل|ضبط|تدقيق|توقيت|مزامن[ةه]|[اإ]عداد|تنقيح|تصحيح|رفع|[اإ]نتاج|تنسيق|مراجع[ةه])(?: (?:و ?)?(?:ال)?(?:توقيت|وقت|ضبط|تدقيق))?)*/;
  var ENGLISH = /(?:^|[^a-z])(?:arabic )?(?:translat(?:ed|ion)|sub(?:title[sd]?|bed|s)?)(?: (?:and|&) \w+)? ?(?:by\b ?:?|:) ?/i;

  /* plain letters: the fancy ones (𝑵𝒆𝒕𝒇𝒍𝒊𝒙, 🅽🅴🆃), the sites' &#127357;, the marks that turn a line, the vowels and the stretched ـ */
  function plain(t) {
    t = String(t || '').replace(/&#(\d{2,7});/g, function (all, n) { try { return String.fromCodePoint(+n); } catch (e) { return ' '; } })
      .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/<[^>]*>|\{[^}]*\}/g, '')
      .replace(/\ud83c[\udd30-\udd49\udd50-\udd69\udd70-\udd89]/g, function (c) { return String.fromCharCode(65 + (c.charCodeAt(1) - 0xdd30) % 32); });
    if (t.normalize) t = t.normalize('NFKC');
    return t.replace(/[\u064b-\u065f\u0670\u0640\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff\ufe0e\ufe0f]/g, '').replace(/[\ud800-\udfff]/g, ' ');
  }
  function flat(t) { return t.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase(); }
  /* a line in its parts: what brackets, bars and drawn signs hold apart */
  function parts(line) { return line.replace(/شركة ?\( ?ترجمة ?\) ?المتحدة/, 'شركة~المتحدة').split(/[()\[\]{}|"«»“”]|\/\/|[^\u0000-\u024f\u0600-\u06ff]+|\*+|=+|_{2,}|-{2,}|~{2,}|<+|>+/).map(function (x) { return x.replace(/\s+/g, ' ').trim(); }).filter(Boolean); }

  function shopIs(n) { var c = n.replace(/[+\s.]/g, ''); return SHOPS.some(function (x) { var m = x[0].exec(n) || x[0].exec(c); return m && m[0].length > c.length - 3; }); }
  /* the names in a piece of text, put in one way («الدكتور علي», «د/ علي», «Dr. Ali» as «د. علي», «Dr. Ali»); [] when it is not names */
  function names(t) {
    t = t.replace(/[\w.+-]+@[\w.-]+|(?:https?:\/\/|www\.|fb\.com)\S*|\b[\w-]+\.(?:com|net|org|team|me|tv)\b\S*/gi, ' ').replace(/(?:^|[\s\-,،])(?:و ?)?(?:ال)?(?:تعديل|ضبط|تدقيق|توقيت|مزامن[ةه])(?![\u0621-\u064a]).*$/, '');
    t = t.replace(/^[\s:.\-\/!~_#•*'،]+/, '').replace(/^(?:(?:بواسطة|من طرف|من قبل|من عمل|بقلم|by)(?= |:|$)[\s:]*)?(?:(?:للمترجم|المترجم|المحترم|المبدع|الأستاذ|الاستاذ|الأخ|الاخ|فريق العمل|فريق|موقع)(?= |:|$)[\s:]*)*/i, '').replace(/(^|[\s,،&-])(?:ال)?دكتور ?[\/.:]? ?/g, '$1د. ').replace(/(^|[\s,،&-])د ?[\/.] ?\/? ?/g, '$1د. ').replace(/(^|[\s,،&-])د (?=[\u0621-\u064a]{2})/g, '$1د. ').replace(/(^|\s)dr ?[.\/]? ?(?=[a-z])/gi, '$1Dr. ');
    var out = [];
    var all = t.split(/\s*[&،,+]\s*|\s+-+\s*|\s*-+\s+|\s+\/\s+|\s+و\s+/);
    for (var i = 0; i < all.length; i++) {
      var n = all[i].replace(/^[\s:.\-\/!~_#@•*'،]+|[\s:\-\/!~_#•*'،]+$/g, '').replace(/([^.])\.$/, '$1').replace(/\s+/g, ' ');
      if (!n) continue;
      var words = n.replace(/^(?:د|Dr)\. /, '').split(' ');
      if (n.length > 34 || words.length > 4 || (n.match(/[a-z\u0621-\u064a]/gi) || []).length < 3 || shopIs(n) || /(?:^| )\d+(?: |$)/.test(n) || /[:؟?!…]|\.\.|\d{5}/.test(n) || NOT.test(flat(n))) { if (out.length) break; return []; }
      if (out.indexOf(n) < 0) out.push(n);
    }
    return out;
  }

  /* one signature in some lines: {names, sure: a colon or «بواسطة» says so}, or null */
  function signed(lines) {
    for (var i = 0; i < lines.length; i++) {
      var ps = parts(lines[i]);
      for (var k = 0; k < ps.length; k++) {
        var p = ps[k].replace(/شركة~المتحدة/, 'شركة ترجمة المتحدة'), company = /^(.*) (?:في|بواسطة) شركة ترجمة المتحدة/.test(p);
        if (company) return { names: ['شركة ترجمة المتحدة'], sure: true };
        var m = ENGLISH.exec(p), en = !!m;
        if (!m) m = MARK.exec(p);
        if (!m) continue;
        var before = p.slice(0, m.index).trim(), after = p.slice(m.index + m[0].length).trim();
        var sure = en || /^(?::|بواسطة|من طرف|من قبل|بقلم)/.test(after) || /:$/.test(before);
        var got = names(after), by = got.length ? null : /^(?:(?!تعديل|توقيت|ضبط).)*?(?:^| )(?:بواسطة|من طرف|من قبل|من عمل) ?:? ?(.+)$/.exec(after);
        if (by) { got = names(by[1]); sure = true; }
        if (!got.length && !/[\u0621-\u064aa-z]/i.test(after.replace(/^[\s:]*(?:بواسطة|من طرف|من قبل|by)?[\s:]*(?:المبدع|فريق|المترجم)?/i, ''))) {
          /* Arabic written on a screen that turned it round: «SORA - CAPA :ترجمة وتدقيق», «Lord47 ترجمة» */
          got = names(before);
          /* or the name has a part or a line of its own after the word */
          for (var j = k + 1; j < ps.length && !got.length; j++) got = names(ps[j]);
          if (!got.length && i + 1 < lines.length) { got = names(parts(lines[i + 1]).join(' ')); if (got.length) i++; }
        }
        if (!got.length) continue;
        /* «… & محمد» goes on in the next line */
        if (i + 1 < lines.length && (/&/.test(lines[i + 1]) || /[&،]\s*["']?$/.test(lines[i])) && !MARK.test(lines[i + 1]) && !/@/.test(lines[i + 1])) {
          names(parts(lines[i + 1]).join(' ')).forEach(function (n) { if (got.indexOf(n) < 0) got.push(n); });
        }
        return { names: got, sure: sure };
      }
    }
    return null;
  }
  function shopOf(t) {
    if (!/ترجم|translat|sub/i.test(t) && !OFFICIAL.test(t)) return '';
    for (var i = 0; i < SHOPS.length; i++) if (SHOPS[i][0].test(t) && (i < SHOPS.length - 1 ? OFFICIAL.test(t) || /ترجم[ةه]/.test(t) : /ترجم[ةه].{0,30}(?:[اأ]صلي|رسمي|مستخرج|مسحوب)/.test(t))) return SHOPS[i][1];
    return '';
  }
  function told(list, shop) {
    /* as many names as the row has room for */
    var t = '', n = 0;
    list.forEach(function (x) { if (!t || (n < 3 && (t + '، ' + x).length <= 44)) { t += (t ? '، ' : '') + x; n++; } });
    return [t, shop].filter(Boolean).join(' · ');
  }

  /* the maker as the file itself tells it, '' when it does not. A name after a colon counts wherever it stands (some sign after the
     opening scene); a bare «ترجمة فلان» only near the two ends, or when it comes twice or with an address: in the film somebody may
     say «ترجمة الحقائق» */
  function inFile(cues) {
    var n = cues.length, shop = '', found = null, weak = {}, machine = false;
    for (var i = 0; i < n; i++) {
      var raw = cues[i].lines.join('\n');
      if (!/ترجم|عرب|مقدم|ت.?ـ|[\u064b-\u0652]|translat|sub|by|[\ud800-\udfff]|osn|netflix/i.test(raw)) continue;
      var edge = i < 4 || i >= n - 4, near = i < 90 || i >= n - 12, t = plain(raw);
      if (!/ترجم[ةه]|translat|subtitle|\bsubs? by|subbed|للعربي[ةه]|[إا]لى العربي[ةه]|عربها|تعريب|مقدم[ةه]? لكم/i.test(t) && !(near && shopOf(t))) continue;
      if (near && !shop) shop = shopOf(t);
      if (near && MACHINE.test(t)) machine = true;
      if (found) continue;
      var s = signed(t.split('\n'));
      if (!s) continue;
      var key = s.names.join();
      weak[key] = (weak[key] || 0) + 1;
      if (s.sure || edge || weak[key] > 1 || (near && /@|\.com|\.net|fb\./i.test(t))) found = s.names;
    }
    if (found || shop) return told(found || [], shop);
    return machine ? 'ترجمة آلية' : '';
  }
  /* the maker as the uploader wrote it on the site */
  function inWords(words, up) {
    var t = plain(words);
    if (!t) return '';
    if (MACHINE.test(t)) return 'ترجمة آلية';
    var s = signed(t.split(/\r?\n/)), shop = shopOf(t);
    if (s) return told(s.names, shop);
    /* «By: Ali Talal», «by Tarafa Alkaddah good timing» */
    var by = /(?:^|\n)\s*[Bb][Yy] ?:? ?((?:[Dd]r ?[.\/]? ?)?[\w.']+(?: [A-Z][\w']+(?![\w.']*\.\w)){0,2})/.exec(t), one = by ? names(by[1]) : [];
    if (one.length) return told(one, shop);
    if (up && /(?:^|\s)(?:من )?ترجمتي(?=\s|$)/.test(t) && !/(?:ليس|ليست|مو) (?:من )?ترجمتي/.test(t)) return up;
    return shop;
  }

  var known = {}, order = []; /* by the subtitle's link */
  CS.makers = {
    inFile: inFile, inWords: inWords,
    /* a subtitle's text has come: its signature is kept for the lists */
    read: function (url, cues) {
      if (!url || known[url] != null) return;
      var who = '';
      try { who = inFile(cues); } catch (e) { CS.log('maker not read', e.message || e.name); }
      known[url] = who;
      order.push(url);
      if (order.length > 400) delete known[order.shift()];
    },
    /* The rows nobody is named for (OpenSubtitles tells nothing of its files) are read quietly, one at a time and a dozen at most, for the
       signature inside. Never SubDL's: its downloads are counted by the day. each(): one more is known */
    fill: function (list, alive, each) {
      var todo = list.filter(function (s) { return !s.own && !s.costly && known[s.url] == null && !/^https:\/\/dl\.subdl\./.test(s.url) && !CS.isLan(s.url) && !CS.subs.isFitted(s) && !CS.subs.isEnglish(s) && !CS.makers.of(s); }).slice(0, 12), bad = 0;
      var next = function () {
        var s = todo.shift();
        if (!s || bad > 2 || !alive()) return;
        CS.subs.load(s.url).then(function () { if (known[s.url] && alive()) each(s); }, function () { bad++; }).then(function () { setTimeout(next, 1200); });
      };
      next();
    },
    /* {by} the translator, {up} who put it up when nobody is named, or null */
    of: function (s) {
      var up = plain(s.up).replace(/\s+/g, ' ').trim().slice(0, 30);
      if (/^(?:anonymous|unknown|admin|n\/a)?$/i.test(up)) up = '';
      var by = known[s.url] || (/subdl ai/i.test(up) ? 'ترجمة آلية' : inWords(s.words, up));
      return by ? { by: by } : up ? { up: up } : null;
    }
  };
})();
