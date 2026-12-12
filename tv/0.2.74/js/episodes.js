/*
 * Crimson Stream — Proprietary & Confidential
 * Copyright (c) 2026 محمد. All rights reserved.
 * Unauthorized copying, sharing or use of this file, by any means, is strictly prohibited.
 */
/* A series in the player (the owner, 2026-11-25: «مقدر اعرف كم باقي حلقة»):
   - «الحلقات»: the season's episodes, to go to any of them (from a source like the one playing, as the next episode's);
   - «الحلقة 5 من 12», only while the bar is up (the owner, the same day: it stood there all the time; «ابيه يطلع فقط اذا ... طلع
     الشريط السفلي»): the bar's own episode line, «الموسم 1 · الحلقة 4 من 7» on the TV and the phone (label), «S01E04 · 4/7» on
     the PC (desktop.js pcCount; the 'play' message's epCount, which 0.2.58's window drew over the video, now goes empty);
   - «ملخص الموسم»: what happened in each episode before the one playing, in Arabic, with nothing after it (crimson-hub /recap:
     Workers AI writes it from each episode's whole plot). At a season's first episode it is the season before.
   The TV draws the panel over its player. The PC and the phone show the page beside their own video (match-panel, as «المباراة»'s
   centre does) */
(function () {
  var h = CS.h;
  var cur = null; /* the open panel: {el, tab, meta, video, draw} */
  function desk() { return !!CS.desktop; }
  function host(m) { try { window.chrome.webview.postMessage(m); } catch (e) { CS.log('episodes message not sent', e.message); } }
  /* the window put its panel away (the video stopped, or another took its place): this one goes too */
  if (window.chrome && window.chrome.webview && window.chrome.webview.addEventListener) {
    window.chrome.webview.addEventListener('message', function (e) {
      var m = e && e.data;
      if (typeof m === 'string') { try { m = JSON.parse(m); } catch (x) { return; } }
      if (m && m.t === 'match-panel-shown' && !m.on && cur) close();
      if (m && m.t === 'episodes-key') open(m.tab === 'recap' ? 'recap' : 'list');
    });
  }

  /* ---------- the episodes ---------- */
  /* a season's episodes in the order of the story (the add-ons do not always list them that way) */
  function seasonEps(meta, season) {
    return (meta && meta.videos || []).filter(function (x) { return x.season === season; }).sort(function (a, b) { return (a.episode || 0) - (b.episode || 0); });
  }
  function seasonsOf(meta) {
    var seen = {};
    (meta && meta.videos || []).forEach(function (x) { if (x.season > 0) seen[x.season] = 1; });
    return Object.keys(seen).map(Number).sort(function (a, b) { return a - b; });
  }
  function has(meta) { return !!(meta && meta.type === 'series' && meta.videos && meta.videos.filter(function (x) { return x.season > 0; }).length > 1); }
  /* where this episode stands in its season: its place, and how many the season has */
  function placeOf(meta, video) {
    if (!has(meta) || !video || !(video.season > 0)) return null;
    var eps = seasonEps(meta, video.season), i = eps.findIndex(function (x) { return x.id === video.id; });
    if (i < 0 || eps.length < 2) return null;
    return { n: eps[i].episode === i + 1 ? eps[i].episode : i + 1, of: eps.length, first: i === 0, eps: eps };
  }
  /* «الموسم 2 · الحلقة 5 من 12» (the season only when there are more) */
  function countText(meta, video) {
    var p = placeOf(meta, video);
    if (!p) return '';
    return (seasonsOf(meta).length > 1 ? 'الموسم ' + video.season + ' · ' : '') + 'الحلقة ' + p.n + ' من ' + p.of;
  }

  /* the bar's episode line (the TV's and the phone's): «الموسم 1 · الحلقة 4 من 7», or as before when the place is not known */
  function label(meta, video) {
    var p = placeOf(meta, video);
    return CS.epLabel(video.season, video.episode) + (p && p.n === video.episode ? ' من ' + p.of : '');
  }

  /* ---------- the panel ---------- */
  function close() {
    while (CS.nav.top() && CS.nav.top().name === 'ep-panel') CS.nav.pop();
  }
  function open(tab) {
    var P = CS.player.playing();
    if (!P || !has(P.meta)) return;
    var meta = P.meta, video = P.video;
    if (cur && cur.el && cur.el.isConnected) { cur.tab = tab || cur.tab; cur.draw(true); return; }
    var el = h('section', { id: 'ep-panel', role: 'dialog', 'aria-label': meta.name });
    if (desk()) host({ t: 'match-panel', on: true });
    var place = placeOf(meta, video);
    var head = h('div.ep-p-head', null, [
      h('h2.ep-p-name', { text: meta.name }),
      h('div.ep-p-where', { text: countText(meta, video) || CS.epLabel(video.season, video.episode) })
    ]);
    var tabsEl = h('div.mp-c-tabs.group', { role: 'tablist' });
    var body = h('div.mp-c-body.vscroll', { 'data-pad': '40' }, h('div.vtrack'));
    el.appendChild(h('button.mp-c-close', { 'aria-label': 'إغلاق', html: CS.icon('close'), onclick: function () { close(); } }));
    el.appendChild(head); el.appendChild(tabsEl); el.appendChild(body);
    (desk() ? document.body : CS.$('player')).appendChild(el);
    CS.$('player').classList.add('ep-open');
    var track = body.firstChild;
    var season = video.season;
    cur = { el: el, tab: tab || 'list', meta: meta, video: video };
    [['list', 'الحلقات'], ['recap', 'ملخص الموسم']].forEach(function (t) {
      tabsEl.appendChild(h('button.mp-c-tab.f', { role: 'tab', 'data-tab': t[0], onclick: function () { if (cur.tab !== t[0]) { cur.tab = t[0]; cur.draw(false); } } }, t[1]));
    });
    cur.draw = function (focusIn) {
      Array.prototype.forEach.call(tabsEl.children, function (b) { var on = b.getAttribute('data-tab') === cur.tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
      track.innerHTML = '';
      track.style.transform = '';
      body.setAttribute('data-pad', cur.tab === 'recap' ? '88' : '40'); /* going up to an episode's first part, its name comes into sight too */
      var target = cur.tab === 'recap' ? drawRecap(track, meta, video, place) : drawList(track, meta, video, season, function (s) { season = s; cur.draw(true); });
      if (focusIn && target) CS.nav.focus(target, 'instant');
    };
    CS.nav.push({
      name: 'ep-panel', el: el, modal: true,
      defaultFocus: function () { return tabsEl.querySelector('.on'); },
      destroy: function () {
        if (cur && cur.el === el) cur = null;
        if (el.parentNode) el.parentNode.removeChild(el);
        CS.$('player').classList.remove('ep-open');
        if (desk()) host({ t: 'match-panel', on: false });
      }
    });
    cur.draw(false);
    void el.offsetWidth;
    el.classList.add('in');
    /* the list opens on the episode playing; the summary on its tab */
    var first = cur.tab === 'list' ? track.querySelector('.ep-p-row.now') || track.querySelector('.ep-p-row') : null;
    CS.nav.focus(first || tabsEl.querySelector('.on'), 'instant');
  }

  /* the season's episodes: the one playing marked, the watched ones ticked, the ones not out yet dimmed. OK plays one */
  function drawList(track, meta, video, season, toSeason) {
    var seasons = seasonsOf(meta), target = null;
    if (seasons.length > 1) {
      var bar = h('div.ep-p-seasons.group');
      seasons.forEach(function (s) {
        bar.appendChild(h('button.ep-p-season.f' + (s === season ? '.on' : ''), { onclick: function () { if (s !== season) toSeason(s); } }, 'الموسم ' + s));
      });
      track.appendChild(bar);
    }
    var list = h('div.ep-p-list');
    track.appendChild(list);
    var rows = {};
    var now = Date.now();
    seasonEps(meta, season).forEach(function (vid) {
      var future = vid.released && Date.parse(vid.released) > now;
      var isNow = vid.id === video.id;
      var note = isNow ? 'تشوفها الحين' : future ? 'تنزل ' + new Date(vid.released).toLocaleDateString('ar-SA-u-nu-latn', { day: 'numeric', month: 'long' }) : '';
      var row = h('button.ep-p-row.f' + (isNow ? '.now' : '') + (future ? '.future' : ''), {
        onclick: function () {
          if (isNow) { close(); return; }
          if (future) { CS.toast('للحين ما نزلت', 2500); return; }
          close();
          CS.player.playEpisode(vid);
        }
      }, [
        h('div.ep-p-thumb', null, vid.thumbnail ? h('img', { src: vid.thumbnail, loading: 'lazy', alt: '', onerror: function () { this.remove(); } }) : h('span', { text: String(vid.episode) })),
        h('div.ep-p-words', null, [
          h('b', { text: 'الحلقة ' + vid.episode + (vid.title || vid.name ? ' · ' + (vid.title || vid.name) : '') }),
          note ? h('small' + (isNow ? '.now' : ''), { text: note }) : null
        ]),
        h('span.ep-p-seen')
      ]);
      rows[vid.id] = row;
      if (isNow) target = row;
      list.appendChild(row);
    });
    /* ticks once the account's watched list is read */
    var it = CS.lib.get(meta.id);
    if (it && it.state && it.state.watched) CS.lib.readWatched(it.state.watched, CS.lib.videoOrder(meta)).then(function (r) {
      Object.keys(rows).forEach(function (id) { if (r.set.has(id)) { rows[id].classList.add('seen'); rows[id].querySelector('.ep-p-seen').innerHTML = CS.icon('check'); } });
    }, function () { /* no ticks */ });
    return target || list.querySelector('.ep-p-row');
  }

  /* what the summary covers: this season up to the episode playing, or (at a season's first episode) the season before */
  function recapAsk(meta, video, place) {
    if (!place) return null;
    if (place.first) {
      var prev = seasonsOf(meta).filter(function (s) { return s < video.season; }).pop();
      return prev ? { season: prev, upto: 0, title: 'ملخص الموسم ' + prev, words: 'كل أحداث الموسم ' + prev + '، قبل ما يبدأ هالموسم' } : null;
    }
    var before = place.n - 1;
    return { season: video.season, upto: video.episode, title: 'اللي صار لين الحلقة ' + place.n, words: before === 1 ? 'الحلقة الأولى من الموسم ' + video.season : 'أول ' + before + ' حلقات من الموسم ' + video.season };
  }
  var recaps = {}; /* asked already in this run: id/season/upto -> the hub's answer */
  function drawRecap(track, meta, video, place) {
    var ask = recapAsk(meta, video, place);
    var box = h('div.ep-p-recap');
    track.appendChild(box);
    if (!ask) {
      box.appendChild(h('h3.ep-p-title', { text: 'هذي أول حلقة' }));
      box.appendChild(h('p.ep-p-para.f', { text: 'ما صار شي قبلها تحتاج تعرفه. ' + (meta.description ? 'عن المسلسل: ' + meta.description : '') }));
      return box.querySelector('.f');
    }
    box.appendChild(h('h3.ep-p-title', { text: ask.title }));
    box.appendChild(h('div.ep-p-scope', { text: ask.words + ' · بدون أي شي بعدها' }));
    /* who is who, by their faces (the owner, 2026-11-29: «يحط اسامي الشخصيات بس انا ناسي من الشخصيات») */
    var faces = castBox(meta);
    box.appendChild(faces);
    var text = h('div.ep-p-text');
    box.appendChild(text);
    var id = meta.id, key = id + '/' + ask.season + '/' + ask.upto;
    var can = CS.config.hubUrl && /^(tt\d{5,10}|kitsu:\d{1,8})$/.test(id);
    var mine = function () { return cur && cur.tab === 'recap' && text.isConnected; };
    var tale = null; /* the episodes on the screen, filled as the hub writes them */
    var show = function (r) {
      if (!mine()) return;
      if (tale && r && r.list && r.list.length) tale.fill(r);
      else {
        text.innerHTML = '';
        if (r && r.list && (r.summary || r.pending)) { tale = taleOf(text, meta, ask, r); tale.fill(r); }
        else fallback(text, meta, ask, r);
      }
      var f = CS.nav.current(); /* the focus was on the waiting lines, now gone: the summary's first line */
      if (!f || !f.isConnected) CS.nav.focus(text.querySelector('.f') || cur.el.querySelector('.mp-c-tab.on'), 'no-scroll');
    };
    if (recaps[key]) { show(recaps[key]); return faces.querySelector('.f') || text.querySelector('.f'); }
    if (!can) { fallback(text, meta, ask, null); return faces.querySelector('.f') || text.querySelector('.f'); }
    text.appendChild(h('div.ep-p-wait', null, [h('span.ep-p-spin'), h('span', { text: 'نجمع أحداث كل حلقة ونكتبها… أول مرة بس تاخذ وقت' })]));
    CS.skel.lines([94, 88, 97, 72]).forEach(function (x) { text.appendChild(x); });
    var url = CS.config.hubUrl + '/recap/' + encodeURIComponent(id).replace('%3A', ':') + '/' + ask.season + '/' + ask.upto + '.json?live=1';
    /* the hub answers within 9 s with what is written so far; asked again while some is still being written */
    var rounds = 0, last = null, misses = 0;
    (function more() {
      CS.fetchJson(url, { timeout: 60000, cache: 'no-store' }).then(function (r) {
        last = r; misses = 0;
        if (r && !r.pending && (r.summary || r.reason === 'no-words')) recaps[key] = r;
        show(r);
        if (r && r.pending && ++rounds < 20) { if (mine()) setTimeout(more, 400); return; }
        if (r && r.pending) { r.pending = 0; show(r); } /* long enough: what is missing shows its own description */
        CS.log('recap', key, r && r.summary ? (r.list || []).filter(function (x) { return x.text; }).length + ' of ' + r.episodes + ' episodes' : r && (r.reason || r.error));
      }, function (e) {
        if (last && mine() && ++misses < 3) { setTimeout(more, 2000); return; }
        CS.log('recap not fetched', key, e && e.message);
        if (last) last.pending = 0;
        show(last);
      });
    })();
    return null;
  }
  /* The season's story, an episode at a time (the owner, 2026-12-12: «جمب كل نقطة رقم الحلقة و عنوانها ثم يحط الملخص حق الحلقة كامل»):
     a point on the thread with the episode's number and name, then all that happened in it. A long one is in parts of a few
     sentences, each taking the focus, so the remote reads to its end. One not written yet waits with moving lines in its place */
  var PART_MAX = 420;
  function partsOf(words) {
    var out = [], s = '';
    (String(words).match(/[^.!؟?]+[.!؟?…]*["»”]?\s*/g) || [String(words)]).forEach(function (x) {
      if (s && (s + x).length > PART_MAX) { out.push(s.trim()); s = ''; }
      s += x;
    });
    if (s.trim()) {
      if (out.length && s.length < 110) out[out.length - 1] += ' ' + s.trim(); /* no last line on its own */
      else out.push(s.trim());
    }
    return out;
  }
  function taleOf(text, meta, ask, r) {
    var own = {}, boxes = {};
    seasonEps(meta, ask.season).forEach(function (v) { own[v.episode] = v; });
    var wait = h('div.ep-p-wait', null, [h('span.ep-p-spin'), h('span')]);
    text.appendChild(wait);
    var thread = h('div.ep-p-tale');
    text.appendChild(thread);
    r.list.forEach(function (x) {
      var v = own[x.e] || {}, name = v.title || v.name || x.name || '';
      if (/^\s*(?:episode|ep\.?|الحلقة)\s*\d+\s*$/i.test(name)) name = '';
      var body = h('div.ep-p-ep-body', null, CS.skel.lines([92, 84, 60]));
      var el = h('div.ep-p-ep.waiting', null, [
        h('div.ep-p-ep-head', null, [h('span.ep-p-dot'), h('b', { text: 'الحلقة ' + x.e }), name ? h('span.ep-p-ep-name', { text: name }) : null]),
        body
      ]);
      boxes[x.e] = { el: el, body: body, said: v.overview || v.description || '', done: false };
      thread.appendChild(el);
    });
    var note = h('div.ep-p-note', { text: 'كتبه الذكاء الاصطناعي من أحداث كل حلقة، فممكن يغلط في تفصيلة' });
    text.appendChild(note);
    return {
      fill: function (now) {
        now.list.forEach(function (x) {
          var b = boxes[x.e];
          if (!b || b.done || (!x.text && now.pending)) return;
          b.done = true;
          b.body.innerHTML = '';
          b.el.classList.remove('waiting');
          var words = x.text || b.said;
          b.el.classList.toggle('brief', x.from !== 'plot');
          (words ? partsOf(words) : ['ما لقينا أحداث هالحلقة.']).forEach(function (p) { b.body.appendChild(h('p.ep-p-beat.f', { text: p })); });
          if (x.from !== 'plot' && words) b.body.appendChild(h('small.ep-p-brief', { text: 'وصف مختصر، ما لقينا أحداث الحلقة كاملة' }));
        });
        var left = now.pending || 0;
        wait.style.display = left ? '' : 'none';
        wait.lastChild.textContent = 'نكتب الباقي… ' + (now.list.length - left) + ' من ' + now.list.length;
        note.style.display = left ? 'none' : '';
      }
    };
  }

  /* ---------- the characters, by their faces ----------
     A series' cast from TVmaze (the character's picture, else the actor's), by its IMDb id; an anime's main characters from AniList, by
     its name. Both answer the TV directly with no key. Kept a month on the device, so a show is asked once */
  var castMemo = {};
  function castOf(meta) {
    var id = meta.id, key = 'recap-cast:' + id;
    if (castMemo[key]) return castMemo[key];
    var kept = CS.cache.get(key, 30 * 864e5);
    if (kept) return (castMemo[key] = Promise.resolve(kept.slice(0, 8)));
    var job;
    if (/^tt\d+$/.test(id)) {
      job = CS.fetchJson('https://api.tvmaze.com/lookup/shows?imdb=' + id, { timeout: 12000 }).then(function (s) {
        return s && s.id ? CS.fetchJson('https://api.tvmaze.com/shows/' + s.id + '/cast', { timeout: 12000 }) : [];
      }).then(function (list) {
        var seen = {};
        return (list || []).map(function (c) {
          var ch = c.character || {}, pe = c.person || {};
          return { name: ch.name || '', actor: pe.name || '', img: (ch.image && ch.image.medium) || (pe.image && pe.image.medium) || '' };
        }).filter(function (c) { if (!c.name || seen[c.name]) return false; seen[c.name] = 1; return true; });
      });
    } else if (/^kitsu:/.test(id) && meta.name) {
      var q = 'query($s:String){Media(search:$s,type:ANIME){characters(sort:[ROLE,RELEVANCE,ID],perPage:16){edges{role node{name{full} image{large}} voiceActors(language:JAPANESE){name{full}}}}}}';
      job = CS.fetchJson('https://graphql.anilist.co', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ query: q, variables: { s: meta.name } }), timeout: 12000 }).then(function (r) {
        var edges = (r && r.data && r.data.Media && r.data.Media.characters && r.data.Media.characters.edges) || [];
        return edges.map(function (e) {
          var n = e.node || {}, va = (e.voiceActors || [])[0];
          var img = n.image && n.image.large || '';
          return { name: n.name && n.name.full || '', actor: va && va.name && va.name.full || '', img: /\/default\.(jpg|png)$/.test(img) ? '' : img };
        }).filter(function (c) { return c.name; });
      });
    } else job = Promise.resolve([]);
    castMemo[key] = job.then(function (list) {
      list = list.slice(0, 8); /* the main ones: two rows, so the story stays in sight */
      if (list.length) CS.cache.set(key, list);
      return list;
    }, function (e) { delete castMemo[key]; CS.log('recap cast not read', id, e && e.message); return []; });
    return castMemo[key];
  }
  function castBox(meta) {
    var box = h('div.ep-p-cast-box');
    castOf(meta).then(function (list) {
      if (!list.length || !box.isConnected) return;
      var grid = h('div.ep-p-cast');
      list.forEach(function (c) {
        grid.appendChild(h('div.ep-p-face', null, [
          h('div.ep-p-pic', null, c.img ? h('img', { src: c.img, loading: 'lazy', alt: '', onerror: function () { this.remove(); } }) : null),
          h('b', { text: c.name }),
          c.actor ? h('small', { text: c.actor }) : null
        ]));
      });
      /* one stop for the remote: the faces are read, not picked */
      box.appendChild(h('div.ep-p-cast-wrap.f', null, [h('div.ep-p-cast-title', { text: 'الشخصيات' }), grid]));
    });
    return box;
  }

  /* no summary (the hub not reached, too busy, or no descriptions): the episodes' own descriptions, as the add-on gives them */
  function fallback(text, meta, ask, r) {
    var eps = seasonEps(meta, ask.season).filter(function (x) { return !ask.upto || x.episode < ask.upto; });
    var said = eps.filter(function (x) { return x.overview || x.description; });
    text.appendChild(h('p.ep-p-para.f.dim', { text: r && r.reason === 'no-words' ? 'الإضافة ما عندها وصف لهالحلقات، فما نقدر نلخصها.' : r && r.reason === 'busy' ? 'كتبنا ملخصات كثير اليوم. هذي الحلقات اللي فاتت بوصفها:' : 'ما قدرنا نكتب الملخص الحين. هذي الحلقات اللي فاتت بوصفها:' }));
    if (r && r.reason === 'no-words') return;
    said.forEach(function (x) {
      text.appendChild(h('div.ep-p-was.f', null, [h('b', { text: 'الحلقة ' + x.episode + (x.title || x.name ? ' · ' + (x.title || x.name) : '') }), h('p', { text: x.overview || x.description })]));
    });
  }

  CS.episodes = { has: has, countText: countText, label: label, open: open, close: close, placeOf: placeOf, recapAsk: recapAsk };
})();
