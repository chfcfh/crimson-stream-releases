/*
 * Crimson Stream — Proprietary & Confidential
 * Copyright (c) 2026 محمد. All rights reserved.
 * Unauthorized copying, sharing or use of this file, by any means, is strictly prohibited.
 */
/* Dirty words in the search boxes (the owner, 2026-12-07: «اي شخص يفتح البحث ويكتب كلمات زي sex ... يمنع من ظهور اي عمل يطلع له
   ممنوعه الكلمة هذي و انتبه لفكرة انه بعض الناس راح يتحايلون ... و ايضاً ابي اذا كتب كلمة مفتاحية محظوره يجيه باند مؤقت 10د»).
   A search with such a word is not sent anywhere, and the whole app locks on this device for 10 minutes (the owner, the same day:
   «مابيك تقفل البحث ابيك تقفل البرنامج كامل»): a cover over every screen, no key or touch reaching what is under it, the time left
   counted down. Every profile, so switching does not lift it, and a restart neither: the app opens locked.
   Tricks seen through: capitals; accents, struck-through letters and Arabic marks (séx, سَكس); look-alike letters of other alphabets (Cyrillic ѕех, Greek ο,
   ｆｕｌｌ ｗｉｄｔｈ, 𝐛𝐨𝐥𝐝, ⓒⓘⓡⓒⓛⓔⓓ, ꜱᴍᴀʟʟ ᴄᴀᴘꜱ); digits and signs for letters (s3x, $ex, p0rn, m1lf); letters said again (seeexxx);
   letters set apart (s e x, s.e.x, s-e-x, s_e_x, se x, hen tai, س ك س); hidden characters and tatweel between them (سـكـس); a digit put
   in (se1x, س1كس); a letter put in (seax, stripxper); words run together (hotsex, sexvideo); * for a letter (s*x, p**n).
   Not dirty when it is part of a normal word: Essex, Sussex, Thorny, Petits, Neurotic, Georgy… (ALLOW). */
(function () {
  var CS = window.CS;
  var BAN_KEY = 'cs.searchBan', BAN_MS = 10 * 60e3;

  /* in: anywhere, also across short pieces (hen tai, por no); word: anywhere in one word (hotsex, sexy, 1sex), unless it is part of a
     normal word below; tok: the whole word only, and it locks only when it is sent (Enter, or leaving the box), because it starts
     normal words too (نيك → نيكولاس, كس → كسر, زب → زبدة: typed slowly on a remote, the box is read at each pause); tok!: the whole
     word, at once. Arabic is written without hamza, ة as ه and ى as ي (the box's words are read the same way) */
  var WORDS = [
    'in:porn', 'in:xvideos', 'in:xnxx', 'in:xhamster', 'in:brazzers', 'in:onlyfans', 'in:chaturbate', 'in:redtube', 'in:hentai', 'in:nsfw',
    'in:blowjob', 'in:handjob', 'in:gangbang', 'in:bukkake', 'in:creampie', 'in:cumshot', 'in:bdsm', 'in:xxx',
    'word:sex', 'word:nude', 'word:nudity', 'word:nudist', 'word:erotic', 'word:ecchi', 'word:milf', 'word:orgy', 'word:orgies',
    'word:orgasm', 'word:horny', 'word:pussy', 'word:boobs', 'word:boobies', 'word:tits', 'word:titty', 'word:titties', 'word:fetish',
    'word:striptease', 'word:stripper', 'word:camgirl', 'word:masturbat', 'word:dildo', 'word:vagina', 'word:penis', 'word:fuck',
    'word:slut', 'word:whore', 'word:incest', 'word:softcore', 'word:yaoi', 'word:futanari', 'word:ahegao', 'word:oppai', 'word:doujin',
    'word:eroge', 'word:lewd',
    'tok!:seks', 'tok!:jav', 'tok!:r18', 'tok:anal',
    'word:سكس', 'word:سيكس', 'word:اباحي', 'word:بورنو', 'word:هنتاي', 'word:شرموط', 'word:قحبه', 'word:قحاب', 'word:عاهره', 'word:دعاره',
    'word:منيوك', 'word:نياكه', 'word:ممحونه', 'word:ميلف', 'word:ايروتيك',
    'tok:نيك', 'tok:ينيك', 'tok:انيك', 'tok:نيكني', 'tok:زب', 'tok:زبي', 'tok:كس', 'tok:كسها', 'tok:كسك', 'tok:طيز', 'tok:طيزها',
    'tok:جنس', 'tok:الجنس', 'tok:جنسي', 'tok:سحاق', 'tok:لواط', 'tok:عاري', 'tok:عاريه', 'tok:عراه', 'tok:نودز', 'tok:بزاز', 'tok:ايتشي'
  ];
  /* normal words that have one of them inside: taken out of a word before it is read */
  var ALLOW = ['essex', 'sussex', 'wessex', 'middlesex', 'sextant', 'sextet', 'sexton', 'sextuplet', 'thorny', 'petits', 'neurotic',
    'georgy', 'porgy', 'milford', 'pussycat', 'octopussy', 'winchester', 'seeks', 'xxxholic'];

  /* ---------- the box's words, read plainly ---------- */
  /* characters that show nothing, and apostrophes: between two letters they join them (it's: one word, not «it s») */
  var HIDDEN = /['`\u00b4\u02b9-\u02bc\u2018\u2019\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180e\u200b-\u200f\u202a-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff\uffa0]/g;
  /* accents, strokes over letters, Arabic marks and tatweel */
  var MARKS = /[\u0300-\u036f\u0483-\u0489\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed\u1ab0-\u1aff\u1dc0-\u1dff\u20d0-\u20ff\ufe20-\ufe2f]/g;
  /* letters that look like Latin ones (NFKC has already folded the wide, bold and circled ones), and Arabic letters written two ways */
  var LOOK = {};
  function looks(from, to) { for (var i = 0; i < from.length; i++) LOOK[from.charAt(i)] = to.charAt(i); }
  looks('авекмнорстухѕіїјԁһԛԝпигьё', 'abekmhopctyxsiijdhqwnurbe');           /* Cyrillic */
  looks('αβεηικνορτυχωσςμγ', 'abenikvoptuxwssuy');                          /* Greek */
  looks('ᴀʙᴄᴅᴇғɢʜɪᴊᴋʟᴍɴᴏᴘʀꜱᴛᴜᴠᴡʏᴢ', 'abcdefghijklmnoprstuvwyz');             /* small capitals */
  looks('øđłıðþ×✕✖⨯', 'odlidpxxxx');
  looks('٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789');                     /* Arabic and Persian digits */
  looks('ٱٲٳةۀەىیېکڪھہ', 'اااهههيييككهه');
  LOOK['ß'] = 'ss'; LOOK['æ'] = 'ae'; LOOK['œ'] = 'oe';
  /* what a word is made of: Latin letters and digits, the signs used for letters, Arabic letters; anything else parts words */
  var SIGNS = '@$!|*€';
  function inWord(c) {
    return (c >= 'a' && c <= 'z') || (c >= '0' && c <= '9') || SIGNS.indexOf(c) >= 0 ||
      (c >= 'ء' && c <= 'ي') || (c >= 'ٮ' && c <= 'ۓ') || (c >= 'ۺ' && c <= 'ۿ');
  }
  function plain(text) {
    var s = String(text || '');
    if (s.normalize) s = s.normalize('NFKC');
    s = s.toLowerCase();
    if (s.normalize) s = s.normalize('NFD');
    s = s.replace(HIDDEN, '').replace(MARKS, '');
    var out = '';
    for (var i = 0; i < s.length; i++) { var c = s.charAt(i); out += LOOK.hasOwnProperty(c) ? LOOK[c] : c; }
    return out;
  }
  function pieces(s) {
    var out = [], w = '';
    for (var i = 0; i < s.length; i++) {
      var c = s.charAt(i);
      if (inWord(c)) w += c;
      else if (w) { out.push(w); w = ''; }
    }
    if (w) out.push(w);
    return out;
  }
  /* letters set apart are put back together: single letters with each other and with a short neighbour (s e x, s ex, sex y), and two
     two-letter pieces (se xy). Not two real words (his ex stays apart). wide: also two pieces of three (hen tai), for the «in» words */
  function joined(list, wide) {
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var a = out.length ? list[i - 1] : '', b = list[i];
      var lo = Math.min(a.length, b.length), hi = Math.max(a.length, b.length);
      if (out.length && ((lo === 1 && hi <= 3) || hi <= 2 || (wide && hi <= 3))) out[out.length - 1] += b;
      else out.push(b);
    }
    return out;
  }

  /* ---------- the words, each as a pattern ---------- */
  /* a letter may come as a digit or a sign that looks like it, and more than once; inside a word, * stands for any letter */
  var LIKE = { a: 'a4@', b: 'b8', e: 'e3€', g: 'g9', i: 'i1!|l', l: 'l1!|i', o: 'o0', s: 's5$', t: 't7', z: 'z2' };
  function esc(s) { return s.replace(/[\\\]\[^\-]/g, '\\$&'); }
  function letter(c, inside) { return '[' + esc((LIKE[c] || c) + (inside ? '*' : '')) + ']+'; }
  function pattern(w, whole) {
    var parts = [];
    for (var i = 0; i < w.length; i++) parts.push(letter(w.charAt(i), i > 0 && i < w.length - 1));
    /* a letter put in: in long words anywhere (stripxper); not in shorter ones, as normal words have them so (peninsula: penis,
       winchester: incest); in a three-letter one only when that is the whole word (seax, not «titus») */
    var gap = w.length >= 7 ? '.?' : '';
    if (whole) return new RegExp('^' + parts.join('') + '$');
    return new RegExp(parts.join(gap));
  }
  var LIST = WORDS.map(function (x) {
    var k = x.indexOf(':'), mode = x.slice(0, k), w = x.slice(k + 1);
    return {
      w: w, mode: mode, soft: mode === 'tok',
      re: pattern(w, mode === 'tok' || mode === 'tok!'),
      put: w.length === 3 && mode === 'word' ? new RegExp('^' + w.split('').map(function (c, i) { return letter(c, i === 1); }).join('.?') + '$') : null
    };
  });
  function cleared(p) {
    for (var i = 0; i < ALLOW.length; i++) if (p.indexOf(ALLOW[i]) >= 0) p = p.split(ALLOW[i]).join(' ');
    return p;
  }

  /* null, or {word, soft}: soft = it locks only when sent */
  function check(text) {
    var s = plain(text);
    if (!s.trim()) return null;
    /* «+18», «18+» */
    if (/(^|[^0-9])(\+ ?18|18 ?\+)/.test(s)) return { word: '18+', soft: false };
    var raw = pieces(s);
    var forms = [raw, raw.map(function (p) { return p.replace(/[0-9]/g, ''); }).filter(Boolean)];
    var soft = null;
    for (var f = 0; f < forms.length; f++) {
      var near = joined(forms[f]), wide = joined(forms[f], true);
      var whole = forms[f].concat(near);
      for (var i = 0; i < LIST.length; i++) {
        var it = LIST[i], hit = false, j;
        if (it.mode === 'in') {
          for (j = 0; j < wide.length && !hit; j++) hit = it.re.test(cleared(wide[j]));
        } else if (it.mode === 'word') {
          for (j = 0; j < near.length && !hit; j++) {
            var p = cleared(near[j]);
            hit = it.re.test(p) || (!!it.put && p.length <= 5 && it.put.test(p));
          }
        } else {
          for (j = 0; j < whole.length && !hit; j++) hit = it.re.test(cleared(whole[j]));
        }
        if (hit && !it.soft) return { word: it.w, soft: false };
        if (hit && !soft) soft = { word: it.w, soft: true };
      }
    }
    return soft;
  }

  /* ---------- the 10 minutes ---------- */
  /* kept on the device. Wall-clock time: a TV in standby for an hour comes back open */
  function read() { try { var v = JSON.parse(localStorage.getItem(BAN_KEY) || 'null'); return v && v.until ? v : null; } catch (e) { return null; } }
  function left() {
    var now = Date.now(), b = read(), ms = b ? b.until - now : 0;
    /* the clock was put back: the 10 minutes count again from now, no more */
    if (ms > BAN_MS) { ms = BAN_MS; try { localStorage.setItem(BAN_KEY, JSON.stringify({ until: now + ms })); } catch (e) {} }
    if (ms <= 0) { if (b) try { localStorage.removeItem(BAN_KEY); } catch (e) {} return 0; }
    return ms;
  }
  function ban() {
    try { localStorage.setItem(BAN_KEY, JSON.stringify({ until: Date.now() + BAN_MS })); } catch (e) {}
    if (CS.log) CS.log('guard', 'app locked 10 min');
    whenBody(lockApp);
  }
  /* 9:05 */
  function clock(ms) {
    var s = Math.ceil(ms / 1000), m = Math.floor(s / 60);
    s -= m * 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  /* ---------- the whole app locked ---------- */
  /* the cover: over everything (above the match centre and the angry eye's tantrum), the screens under it hidden. Every key is held
     before the screens hear it: the remote, the PC's keyboard and the phone's back gesture (MainActivity sends it as Esc); the mouse
     wheel too. Touches and clicks land on the cover */
  var cover = null, tick = 0;
  function hold(e) {
    if (!cover) return;
    if (e.cancelable) e.preventDefault();
    e.stopPropagation();
    if (e.stopImmediatePropagation) e.stopImmediatePropagation();
  }
  ['keydown', 'keyup', 'keypress', 'wheel'].forEach(function (t) { window.addEventListener(t, hold, true); });
  function whenBody(fn) {
    if (document.body) fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }
  function lockApp() {
    if (cover || !document.body || !CS.emptyState || left() <= 0) return;
    var rest = CS.h('b.lock-time');
    /* the eye closes on the app: its upper lid comes down once, and it stays shut until the time is over */
    var card = CS.h('div.lock-card', null, [
      CS.h('div.lock-eye', { html: '<svg viewBox="-106 -50 212 100" aria-hidden="true"><g class="lock-iris"><circle r="31" fill="none" stroke="#ED0B18" stroke-width="10"/><circle r="9" fill="#ED0B18"/></g>' +
        '<g fill="none" stroke="#F5F3F3" stroke-width="7" stroke-linecap="round"><path d="M-100 0 Q0 86 100 0"/><path class="lock-lid" d="M-100 0 Q0 -86 100 0"/>' +
        '<path class="lock-lash" d="M-58 33 L-70 51 M0 44 L0 66 M58 33 L70 51"/></g></svg>' }),
      CS.h('h2.lock-title', { text: 'ممنوعة الكلمة هذي' }),
      CS.h('p.lock-text', { text: 'قفلنا البرنامج 10 دقايق.' }),
      CS.h('p.lock-left', null, [CS.h('span', { text: 'يفتح بعد' }), rest])
    ]);
    cover = CS.h('div.app-lock', { role: 'alertdialog', 'aria-label': 'ممنوعة الكلمة هذي' }, card);
    document.body.appendChild(cover);
    /* a box being typed in lets go (the phone's keyboard goes down with it) */
    var a = document.activeElement;
    if (a && a !== document.body && a.blur) a.blur();
    (function count() {
      var ms = left();
      if (ms <= 0) { openApp(); return; }
      rest.textContent = clock(ms);
      tick = setTimeout(count, (ms % 1000) || 1000);
    })();
  }
  function openApp() {
    clearTimeout(tick);
    var c = cover;
    cover = null;
    if (!c) return;
    c.classList.add('going');
    setTimeout(function () { if (c.parentNode) c.parentNode.removeChild(c); }, 220);
    if (CS.nav && CS.nav.refocus) CS.nav.refocus();
  }
  /* opened while the 10 minutes still run: locked from the start */
  whenBody(function () { if (left() > 0) lockApp(); });

  CS.guard = { check: check, ban: ban, left: left, clock: clock, locked: function () { return !!cover; }, BAN_MS: BAN_MS, _plain: plain,
    _lift: function () { try { localStorage.removeItem(BAN_KEY); } catch (e) {} if (cover) openApp(); } };
})();
