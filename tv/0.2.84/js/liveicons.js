/* The sections' icons, alive (the owner, 2026-12-23: «ابي الأيقونات حية وانا امر عليها تعطي تفاعل رهيب له علاقة بالقسم»).
   At rest each is a quiet line drawing like the rest of the app's (util.js ICONS). When the remote or the pointer comes to one, it plays a
   short scene of its own section: the film counts down 3 2 1, the anime head powers up, the ball flies at the glass, the arrow lands in its
   tray. On the phone, the section just opened plays it once in the bar.
   Parts marked «li-x» belong to the scenes and are unseen at rest. Everything moves by transform and opacity over the Web Animations API;
   a scene cut short is hurried to its end, never left half way */
(function () {
  var CS = window.CS = window.CS || {};
  var still = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var RED = '#ff2447', GOLD = '#ffc94d', LIGHT = '#ffe6ae', SKY = '#7cd4ff', NIGHT = '#0a0306';
  var OUT = 'cubic-bezier(.2,.9,.3,1)', BOTH = 'cubic-bezier(.65,0,.35,1)', BACK = 'cubic-bezier(.3,1.7,.5,1)', FALL = 'cubic-bezier(.5,0,.9,.6)';

  /* ---- drawing helpers ---- */
  function x(cls, inner, more) { return '<g class="li-x ' + cls + '"' + (more || '') + '>' + inner + '</g>'; }
  function n(v) { return Math.round(v * 100) / 100; }
  /* short lines all round a place: a hit, a find, a landing */
  function burst(cls, cx, cy, r1, r2, count, color, w) {
    var d = '';
    for (var i = 0; i < count; i++) {
      var a = Math.PI * 2 * i / count + .3;
      d += 'M' + n(cx + Math.cos(a) * r1) + ' ' + n(cy + Math.sin(a) * r1) + 'L' + n(cx + Math.cos(a) * r2) + ' ' + n(cy + Math.sin(a) * r2);
    }
    return x(cls, '<path d="' + d + '" stroke="' + color + '" stroke-width="' + (w || 1.5) + '"/>');
  }
  function dot(cls, cx, cy, r, color) { return x(cls, '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + color + '" stroke="none"/>'); }
  function heart(cls, cx, cy, k, color) {
    return x(cls, '<path style="transform-box:view-box;transform-origin:0 0" transform="translate(' + cx + ' ' + cy + ') scale(' + k + ')" d="M0 4C-7-2-7-9-2.5-9-.6-9 0-7.6 0-6.6 0-7.6.6-9 2.5-9 7-9 7-2 0 4z" fill="' + color + '" stroke="none"/>');
  }
  function word(cls, t, size, color) {
    return x(cls, '<text x="12" y="' + n(12 + size * .36) + '" text-anchor="middle" font-size="' + size + '" font-weight="700" fill="' + color + '" stroke="none">' + t + '</text>');
  }

  /* ---- the drawings: what shows at rest first, the scene's own parts marked ---- */
  var ART = {
    home: x('glow', '<path d="M10 20.5v-5.5h4v5.5z" fill="' + GOLD + '" stroke="none"/><path d="M10 20.5h4l5 5.5H5z" fill="' + GOLD + '" stroke="none" opacity=".6"/>') +
      '<path d="M9.5 20.5H5a1 1 0 0 1-1-1V11l8-7 8 7v8.5a1 1 0 0 1-1 1h-4.5"/><path class="door" style="transform-origin:0 50%" d="M9.5 20.5v-6h5v6"/>' +
      x('chim', '<path d="M16 7.3V3.8h2.2v5.4"/>') + heart('h1', 17, 1, .5, RED) + heart('h2', 17, 1, .38, '#ff8a9c') + heart('h3', 17, 1, .56, RED),
    search: x('eye', '<path d="M6.2 11q4.8-5.4 9.6 0q-4.8 5.4-9.6 0z" fill="#fff" stroke="none"/><circle class="iris" cx="11" cy="11" r="1.9" fill="' + RED + '" stroke="none"/>') +
      '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>' + burst('found', 11, 11, 9, 12.5, 9, GOLD) + x('shine', '<path d="M7.3 9.3a4.2 4.2 0 0 1 2.3-2.2" stroke="#fff" stroke-width="1.3"/>'),
    film: '<clipPath id="li-film"><rect x="4" y="5" width="16" height="14" rx="2"/></clipPath><g class="box" style="transform-box:view-box"><rect x="4" y="5" width="16" height="14" rx="2"/><path d="M8 5v14M16 5v14"/><path class="mid" d="M8 12h8"/>' +
      '<g clip-path="url(#li-film)"><path class="roll" style="transform-box:view-box;transform-origin:0 0" d="' + [-72, -60, -48, -36, -24, -12, 0].map(function (d) { return 'M4 ' + (12 + d) + 'h4M16 ' + (12 + d) + 'h4' + (d ? 'M4 ' + (18 + d) + 'h4M16 ' + (18 + d) + 'h4' : ''); }).join('') + '"/></g></g>' +
      word('n3', '3', 9, '#fff') + word('n2', '2', 9, '#fff') + word('n1', '1', 9, '#fff') + x('go', '<path d="M9.7 8.2v7.6l6-3.8z" fill="' + RED + '" stroke="none"/>') + burst('boom', 12, 12, 10.5, 15, 12, GOLD),
    tv: '<clipPath id="li-tv"><rect x="3.5" y="5" width="17" height="11.5" rx="2"/></clipPath>' + x('ant', '<path d="M12 5L7.5-.5M12 5l4.5-5.5"/><circle cx="7.5" cy="-.5" r="1" fill="' + RED + '" stroke="none"/><circle cx="16.5" cy="-.5" r="1" fill="' + RED + '" stroke="none"/>', ' style="transform-origin:50% 100%"') +
      '<g clip-path="url(#li-tv)">' + x('bars', ['#fff', GOLD, SKY, '#5fe08a', '#ff7ad1', RED].map(function (c, i) { return '<rect x="' + n(3.5 + i * 2.84) + '" y="5" width="2.9" height="11.5" fill="' + c + '" stroke="none"/>'; }).join('')) +
      x('line', '<rect x="3.5" y="5" width="17" height="11.5" fill="#fff" stroke="none"/>') + '</g>' +
      '<rect x="3.5" y="5" width="17" height="11.5" rx="2"/><path d="M8.5 20h7"/>' + x('face', '<path d="M7.6 10.2q1.2-1.9 2.4 0M14 10.2q1.2-1.9 2.4 0" stroke-width="1.5"/><path d="M9.8 12.3q2.2 2.7 4.4 0" stroke-width="1.5"/>'),
    /* a hero of an anime: hair in spikes, big eyes */
    anime: x('aura', '<path d="M12-7l2 5 4-3-.5 5 5-1-2.6 4.6 4.6 1.4-4 3.3 3.5 3.7-4.5.7 1.5 4.8H3l1.5-4.8-4.5-.7 3.5-3.7-4-3.3L4.1 3.6 1.5-1l5 1L6-5l4 3z" fill="' + GOLD + '" stroke="none"/>', ' style="transform-origin:50% 100%"') +
      '<g class="skull" stroke-width="1.7"><path class="chin" fill="' + NIGHT + '" d="M6.3 13.5c.2 4.3 2.7 7.3 5.7 7.3s5.5-3 5.7-7.3"/>' +
      '<path class="hair" fill="' + NIGHT + '" style="transform-origin:50% 100%" d="M6.3 14L3 12.7l2.2-1.6L2.6 7.5l3.7.4L6 3.6l3.6 2.3L12.3 2l1.9 3.8L18 3.8l-.2 4 3.6-.1-2.5 3.3 2.1 1.7-3.3 1.3-2-3.8-2.2 2-1.6-2.9-2 3-1.8-1.9z"/>' +
      '<g class="eyes"><path d="M9.6 14.7v1.9M14.4 14.7v1.9" stroke-width="2.1"/></g></g>' +
      x('rage', '<path d="M8.3 14.2l2.7 1.3v1.2H8.6zM15.7 14.2L13 15.5v1.2h2.4z" fill="' + RED + '" stroke="none"/>') +
      x('z1', '<path d="M1.5 6L-1 11h2.5L-.5 16" stroke="' + SKY + '" stroke-width="1.5"/>') + x('z2', '<path d="M23 3l2 5h-2.5l2.5 6" stroke="' + SKY + '" stroke-width="1.5"/>') +
      x('ring', '<ellipse cx="12" cy="21" rx="9" ry="2.4" stroke="' + GOLD + '" stroke-width="1.4"/>') + dot('s1', 4, 18, .9, LIGHT) + dot('s2', 20, 19, .8, LIGHT) + dot('s3', 8, 21, .7, GOLD) + dot('s4', 16.5, 21, .9, GOLD),
    live: x('w1', '<circle cx="12" cy="12" r="10" stroke="' + RED + '" stroke-width="1.6"/>') + x('w2', '<circle cx="12" cy="12" r="10" stroke="' + RED + '" stroke-width="1.6"/>') + x('w3', '<circle cx="12" cy="12" r="10" stroke="' + RED + '" stroke-width="1.6"/>') +
      '<path class="near" d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4"/><path class="far" d="M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14"/><circle class="core" cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/>' +
      x('hot', '<circle cx="12" cy="12" r="2.2" fill="' + RED + '" stroke="none"/>') + burst('zap', 12, 12, 4, 7, 8, LIGHT, 1.3),
    ball: '<g class="ball"><circle cx="12" cy="12" r="8.5" fill="none" class="skin"/><path d="M12 8.2l3.6 2.6-1.4 4.2H9.8l-1.4-4.2zM12 3.5v4.7M20 10l-4.4.8M17 19l-2.8-4M7 19l2.8-4M4 10l4.4.8"/></g>' + x('crack', '<path d="M12 12L4-3M12 12L25 1M12 12l15 6M12 12l3 16M12 12L-3 20M12 12L-4 7M5 4l6 2 5-2 4 5 1 6-5 3-6 2-4-5-1-5z" stroke="#fff" stroke-width=".9"/>') +
      burst('kick', 12, 22, 3, 8, 9, GOLD) + x('dust', '<path d="M4 22q-3-1-4 1M20 22q3-1 4 1" stroke="#fff" stroke-width="1.3"/>'),
    shelf: '<path class="b1" style="transform-origin:50% 100%" d="M5 4.5v15"/><path class="b2" style="transform-origin:50% 100%" d="M9.5 4.5v15"/><path class="b3" style="transform-origin:100% 100%" d="M14 5l4.5 14"/>' +
      x('page', '<path d="M12 9.5Q8 6.5 3 8v9q5-1.5 9 1.5 4-3 9-1.5V8q-5-1.5-9 1.5zM12 9.5v9" fill="' + NIGHT + '" stroke="' + RED + '" stroke-width="1.7"/>') +
      heart('h1', 12, 5, .6, RED) + x('st1', '<path d="M4 6l.8 1.9 1.9.8-1.9.8L4 11.4l-.8-1.9-1.9-.8 1.9-.8z" fill="' + GOLD + '" stroke="none"/>') + x('st2', '<path d="M20 4l.8 1.9 1.9.8-1.9.8-.8 1.9-.8-1.9-1.9-.8 1.9-.8z" fill="' + GOLD + '" stroke="none"/>'),
    shuffle: '<g class="up"><path d="M17 4l3 3-3 3"/><path d="M4 17h3.2c1.6 0 2.7-.9 3.5-2.2l3-5.6C14.5 7.9 15.6 7 17.2 7H20"/></g><g class="dn"><path d="M17 14l3 3-3 3"/><path d="M4 7h3.2c1.6 0 2.7.9 3.5 2.2M14.2 15.3c.8 1.1 1.7 1.7 3 1.7H20"/></g>' +
      x('die', '<rect x="4.5" y="4.5" width="15" height="15" rx="3.5" fill="' + RED + '" stroke="none"/>' + '<text x="12" y="16.4" text-anchor="middle" font-size="13" font-weight="700" fill="#fff" stroke="none">؟</text>') + burst('pop', 12, 12, 11.5, 16, 12, GOLD),
    down: '<g class="arrow"><path d="M12 4v12M6.5 11l5.5 5.5 5.5-5.5"/></g><path class="tray" d="M5 20.5h14"/>' + x('trail', '<path d="M8.5 2v5M15.5 2v5M12-3v4" stroke="' + RED + '" stroke-width="1.5"/>') +
      x('fill', '<path d="M5 20.5h14" stroke="' + RED + '" stroke-width="2.6"/>', ' style="transform-origin:0 50%"') + dot('d1', 8, 19, 1, SKY) + dot('d2', 16, 19, 1, SKY) + dot('d3', 10, 19, .8, SKY) + dot('d4', 14, 19, .8, SKY) +
      x('ok', '<circle cx="12" cy="10" r="7" fill="#22a35a" stroke="none"/><path d="M8.7 10.2l2.4 2.4 4.4-4.9" stroke="#fff" stroke-width="2"/>'),
    gear: x('cog', '<path d="' + (function () { var d = ''; for (var i = 0; i < 8; i++) { var a = Math.PI / 4 * i, p = function (r, o) { return n(12 + Math.cos(a + o) * r) + ' ' + n(12 + Math.sin(a + o) * r); }; d += (i ? 'L' : 'M') + p(10.5, -.24) + 'L' + p(13.6, -.17) + 'L' + p(13.6, .17) + 'L' + p(10.5, .24); } return d + 'z'; })() + '" stroke="' + RED + '" stroke-width="1.5"/>') +
      '<g class="mix"><path d="M4 7h16M4 17h16"/><circle class="k1" cx="15" cy="7" r="2.2" fill="' + NIGHT + '"/><circle class="k2" cx="9" cy="17" r="2.2" fill="' + NIGHT + '"/></g>' + burst('e1', 4, 7, 2.5, 5, 6, GOLD, 1.2) + burst('e2', 20, 17, 2.5, 5, 6, GOLD, 1.2),
    dice: '<g class="die"><rect x="4" y="4" width="16" height="16" rx="3.5"/><g fill="currentColor" stroke="none"><g class="p5"><circle cx="8.6" cy="8.6" r="1.35"/><circle cx="15.4" cy="15.4" r="1.35"/><circle cx="15.4" cy="8.6" r="1.35"/><circle cx="8.6" cy="15.4" r="1.35"/></g><circle class="p1" cx="12" cy="12" r="1.35"/></g></g>' +
      burst('pop', 12, 12, 12, 16, 12, GOLD) + x('dust', '<path d="M4 22.5q-3-1-4 1M20 22.5q3-1 4 1" stroke="#fff" stroke-width="1.3"/>'),
    people: '<g class="a" style="transform-origin:50% 100%"><circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19.5c.6-3.3 2.8-5 5.5-5s4.9 1.7 5.5 5"/></g><g class="b" style="transform-origin:50% 100%"><circle cx="16.6" cy="9.6" r="2.5"/><path d="M15.9 14.6c2.6-.2 4.5 1.4 5 4.6"/></g>' +
      heart('h1', 13, 3, .62, RED) + heart('h2', 13, 3, .4, '#ff8a9c') + burst('five', 13, 6, 2.5, 6, 8, GOLD, 1.3)
  };

  /* ---- the scenes. p(part, frames, ms, delay, easing); a frame's words are kept short: T moves, turns and scales ---- */
  function T(tx, ty, r, sx, sy) { return 'translate(' + (tx || 0) + 'px,' + (ty || 0) + 'px) rotate(' + (r || 0) + 'deg) scale(' + (sx === undefined ? 1 : sx) + ',' + (sy === undefined ? (sx === undefined ? 1 : sx) : sy) + ')'; }
  function f(t, o, at, ease) { var k = {}; if (t !== null) k.transform = t; if (o !== undefined && o !== null) k.opacity = o; if (at !== undefined && at !== null) k.offset = at; if (ease) k.easing = ease; return k; }
  var R = T();
  function popOut(p, name, delay, ms) { p(name, [f(T(0, 0, 0, .5), 0), f(T(0, 0, 0, .8), 1, .2), f(T(0, 0, 25, 1.35), 0)], ms || 520, delay, OUT); }
  function rise(p, name, dx, dy, delay, ms) { p(name, [f(T(0, 4, 0, .4), 0), f(T(dx * .3, dy * .25, -10, 1.15), 1, .25), f(T(dx * .8, dy * .7, 10, 1), 1, .7), f(T(dx, dy, -6, .8), 0)], ms || 1100, delay, 'ease-out'); }
  function jump(p, name, high, delay, ms) {
    p(name, [f(R, null, 0, OUT), f(T(0, 2, 0, 1.18, .8), null, .18, OUT), f(T(0, -high, 0, .9, 1.14), null, .45, FALL), f(T(0, 1.5, 0, 1.16, .84), null, .74, OUT), f(T(0, -1.5, 0, .97, 1.04), null, .88), f(R)], ms || 700, delay);
  }
  var PLAY = {
    home: function (p) {
      jump(p, 'all', 5, 0, 720);
      p('chim', [f(T(0, 4), 0), f(R, 1, .12), f(R, 1, .85), f(T(0, 4), 0)], 2000, 260, OUT);
      p('door', [f(T(0, 0, 0, 1, 1)), f(T(0, 0, 0, .22, 1), null, .2, OUT), f(T(0, 0, 0, .22, 1), null, .8, BACK), f(R)], 1700, 520, OUT);
      p('glow', [f(null, 0), f(null, 1, .2), f(null, .75, .4), f(null, 1, .6), f(null, 1, .8), f(null, 0)], 1700, 540);
      rise(p, 'h1', 3, -11, 480); rise(p, 'h2', -3, -12, 800); rise(p, 'h3', 4, -13, 1100, 1200);
      return 2300;
    },
    search: function (p) {
      p('all', [f(R, null, 0, BOTH), f(T(-7, -3, -14, 1.12), null, .16, BOTH), f(T(2, -6, 10, 1.12), null, .32, BOTH), f(T(7, 2, 18, 1.12), null, .48, BOTH), f(T(-3, 4, -8, 1.12), null, .64, BOTH), f(T(0, 0, 0, 1.3), null, .8, BACK), f(R)], 1900);
      p('eye', [f(T(0, 0, 0, 1, .05), 0), f(T(0, 0, 0, 1, .05), 1, .06), f(R, 1, .16), f(R, 1, .78), f(T(0, 0, 0, 1, .05), 1, .82), f(R, 1, .87), f(R, 1, .94), f(T(0, 0, 0, 1, .05), 0)], 2300, 0, OUT);
      p('iris', [f(R), f(T(-2, 0), null, .16), f(T(1, -1), null, .32), f(T(2, 0), null, .48), f(T(-1.5, .5), null, .64), f(T(0, 0, 0, 1.5), null, .8), f(R)], 1900, 0, 'ease-in-out');
      popOut(p, 'found', 1420, 640); p('shine', [f(null, 0), f(null, 1, .3), f(null, 0)], 700, 1400);
      return 2400;
    },
    film: function (p) {
      p('roll', [f(R), f(T(0, 72))], 1250, 0, 'cubic-bezier(.45,0,.35,1)');
      p('mid', [f(null, 1), f(null, 0, .06), f(null, 0, .9), f(null, 1)], 2300);
      ['n3', 'n2', 'n1'].forEach(function (k, i) { p(k, [f(T(0, 0, 0, 2.2), 0), f(R, 1, .3), f(R, 1, .8), f(T(0, 0, 0, .7), 0)], 400, 60 + i * 390, OUT); });
      p('box', [f(R), f(T(0, 0, -5, 1.06), null, .1), f(T(0, 0, 5, 1.06), null, .35), f(T(0, 0, 0, .86), null, .55, BACK), f(T(0, 0, 0, 1.22), null, .68), f(R)], 2100, 0, 'ease-in-out');
      p('go', [f(T(0, 0, 0, .3), 0), f(T(0, 0, 0, 1.45), 1, .25), f(R, 1, .4), f(R, 1, .82), f(T(0, 0, 0, .7), 0)], 1000, 1230, OUT);
      popOut(p, 'boom', 1260, 620);
      return 2350;
    },
    tv: function (p) {
      p('ant', [f(T(0, 4, 0, .5, .1), 0), f(T(0, 0, 0, 1, 1.25), 1, .1), f(T(0, 0, 9), 1, .2), f(T(0, 0, -9), 1, .32), f(T(0, 0, 6), 1, .44), f(R, 1, .56), f(R, 1, .88), f(T(0, 4, 0, .5, .1), 0)], 2300, 0, 'ease-out');
      p('line', [f(T(0, 0, 0, .1, .04), 1), f(T(0, 0, 0, 1, .04), 1, .35), f(T(0, 0, 0, 1, 1), 1, .7), f(R, 0)], 420, 120, OUT);
      p('bars', [f(T(-1.5, 0), 0), f(T(1.5, 0), 1, .01), f(T(-1, 0), .75, .2), f(T(1, 0), 1, .4), f(T(0, 0), .8, .7), f(R, 1, .9), f(R, 0)], 820, 440);
      p('face', [f(T(0, 1, 0, .5), 0), f(T(0, 0, 0, 1.2), 1, .2), f(R, 1, .35), f(R, 1, .9), f(R, 0)], 1050, 1240, OUT);
      p('all', [f(R), f(T(-.8, 0, -4), null, .12), f(T(.8, 0, 4), null, .2), f(T(-.6, 0, -3), null, .28), f(T(.4, 0, 2), null, .36), f(R, null, .5, OUT), f(T(0, 2, 0, 1.14, .86), null, .58, OUT), f(T(0, -5, -5, .95, 1.08), null, .68, FALL), f(T(0, 1, 0, 1.1, .9), null, .8, OUT), f(R)], 2100);
      return 2350;
    },
    anime: function (p) {
      var shake = [f(R)];
      for (var i = 1; i < 16; i++) shake.push(f(T(i % 2 ? .7 : -.7, i > 8 ? -2.5 : -i * .3), null, i / 18));
      p('skull', shake.concat([f(T(0, -3, 0, 1.14), null, .92), f(R)]), 2300);
      p('hair', [{ transform: R, stroke: 'currentColor', fill: NIGHT }, { transform: T(0, 0, 0, 1, .94), stroke: 'currentColor', fill: NIGHT, offset: .16 }, { transform: T(0, 0, 0, 1.16, 1.42), stroke: LIGHT, fill: '#ffffff', offset: .24, easing: BACK }, { transform: T(0, 0, 0, 1.12, 1.3), stroke: LIGHT, fill: GOLD, offset: .4 },
        { transform: T(0, 0, 0, 1.16, 1.4), stroke: LIGHT, fill: GOLD, offset: .56 }, { transform: T(0, 0, 0, 1.12, 1.32), stroke: LIGHT, fill: GOLD, offset: .84 }, { transform: R, stroke: 'currentColor', fill: NIGHT }], 2300);
      p('eyes', [f(null, 1), f(null, 0, .2), f(null, 0, .88), f(null, 1)], 2300); p('rage', [f(T(0, -.5), 0), f(T(0, -1, 0, 1.2), 1, .1), f(T(0, -2.5), 1, .85), f(R, 0)], 1650, 440);
      p('aura', [f(T(0, 3, 0, .5, .3), 0), f(T(0, 0, 0, 1.08, 1.15), .5, .14), f(T(0, 0, 0, .96, 1), .34, .28), f(T(0, 0, 0, 1.06, 1.2), .52, .44), f(T(0, 0, 0, .97, 1.02), .36, .6), f(T(0, 0, 0, 1.06, 1.16), .5, .78), f(T(0, -6, 0, 1.25, 1.4), 0)], 1900, 420);
      [['z1', 520], ['z2', 760]].forEach(function (z) { p(z[0], [f(R, 0), f(R, 1, .04), f(R, 0, .16), f(T(0, 2), 1, .3), f(R, 0, .42), f(T(0, -2), 1, .66), f(R, 0, .8), f(R, 0)], 1100, z[1]); });
      p('ring', [f(T(0, 0, 0, .3), 0), f(T(0, 0, 0, .8), 1, .2), f(T(0, 0, 0, 1.9), 0)], 700, 520, OUT);
      ['s1', 's2', 's3', 's4'].forEach(function (s, i) { p(s, [f(R, 0), f(T(0, -5), 1, .25), f(T(i % 2 ? 1 : -1, -24, 0, .5), 0)], 760, 500 + i * 130); p(s, [f(R, 0), f(T(0, -5), 1, .25), f(T(i % 2 ? -1 : 1, -26, 0, .5), 0)], 760, 1300 + i * 110); });
      return 2500;
    },
    live: function (p) {
      ['w1', 'w2', 'w3'].forEach(function (w, i) { for (var r = 0; r < 2; r++) p(w, [f(T(0, 0, 0, .3), 0), f(T(0, 0, 0, .7), 1, .25), f(T(0, 0, 0, 1.95), 0)], 1100, i * 330 + r * 990, 'ease-out'); });
      p('hot', [f(R, 0), f(T(0, 0, 0, 2.1), 1, .06), f(T(0, 0, 0, 1.25), 1, .18), f(T(0, 0, 0, 2.1), 1, .36), f(T(0, 0, 0, 1.25), 1, .5), f(T(0, 0, 0, 2.2), 1, .68), f(T(0, 0, 0, 1.3), 1, .86), f(R, 0)], 2300);
      [['near', 60], ['far', 150]].forEach(function (a) { p(a[0], [f(R, 1), f(T(0, 0, 0, 1.18), 1, .08), f(T(0, 0, 0, .94), .45, .24), f(T(0, 0, 0, 1.18), 1, .4), f(T(0, 0, 0, .94), .45, .56), f(T(0, 0, 0, 1.18), 1, .72), f(R, 1)], 2200, a[1], 'ease-in-out'); });
      p('all', [f(R), f(T(0, 0, -7), null, .06), f(T(0, 0, 7), null, .14), f(T(0, 0, -4), null, .22), f(R, null, .3), f(R)], 2200);
      popOut(p, 'zap', 60); popOut(p, 'zap', 1050);
      return 2450;
    },
    ball: function (p) {
      p('ball', [f(R, null, 0, OUT), f(T(0, 3, 0, 1.22, .74), null, .1, OUT), f(T(-3, -13, -200, .8), null, .28, FALL), f(T(0, -2, -420, 2.05), null, .42, OUT), f(T(0, -1, -420, 2.15, 2), null, .5, BOTH), f(T(0, 6, -540, 1), null, .68, OUT), f(T(0, -5, -640, 1), null, .8, FALL), f(T(0, 1.5, -720, 1.1, .9), null, .91, OUT), f(T(0, 0, -720))], 2100);
      popOut(p, 'kick', 190, 480);
      p('crack', [f(T(0, 0, 0, .5), 0), f(T(0, 0, 0, 1), 1, .04), f(T(0, 0, 0, 1.04), 1, .5), f(T(0, 1, 0, 1.06), 0)], 900, 860, OUT);
      p('dust', [f(T(0, 0, 0, .7), 0), f(T(0, 0, 0, 1), .8, .3), f(T(0, -1, 0, 1.2), 0)], 420, 1440, OUT); p('dust', [f(T(0, 0, 0, .7), 0), f(T(0, 0, 0, .9), .5, .3), f(T(0, -1, 0, 1.1), 0)], 380, 1900, OUT);
      return 2300;
    },
    shelf: function (p) {
      [['b1', 0], ['b2', 80], ['b3', 160]].forEach(function (b, i) {
        p(b[0], [f(R, null, 0, OUT), f(T(0, 1, 0, 1, .8), null, .12, OUT), f(T(0, -7, i === 2 ? 17 : [-14, 12][i], 1, 1.08), .999, .3, FALL), f(T(0, 0, i === 2 ? 17 : 0, 1, .86), 1, .44, OUT), f(T([-5, 0, 5][i], 0, i === 2 ? 17 : 0), 0, .56), f(T([-5, 0, 5][i], 0, i === 2 ? 17 : 0), 0, .84), f(R, 1)], 2300, b[1]);
      });
      p('page', [f(T(0, 3, 0, .1, .8), 0), f(T(0, 0, 0, .4, 1), 1, .12, BACK), f(T(0, 0, 0, 1.12), 1, .34), f(T(0, -1), 1, .6), f(T(0, 0, 0, 1.04), 1, .84), f(T(0, 2, 0, .1, .8), 0)], 1150, 1080, OUT);
      rise(p, 'h1', 0, -12, 1420, 1000); popOutStar(p, 'st1', -4, -8, 1380); popOutStar(p, 'st2', 4, -9, 1540);
      return 2550;
    },
    shuffle: function (p) {
      [['up', 0, -1], ['dn', 70, 1]].forEach(function (a) {
        p(a[0], [f(R, 1, 0, FALL), f(T(16, a[2] * 3), 0, .13), f(T(-16, -a[2] * 3), 0, .131, OUT), f(R, 1, .25, FALL), f(T(16, a[2] * 3), 0, .36), f(T(-16, -a[2] * 3), 0, .361, OUT), f(T(-4, 0, 0, .8), 0, .42), f(T(-14, 0), 0, .84, OUT), f(R, 1)], 2300, a[1]);
      });
      p('die', [f(T(0, 9, -300, .3), 0), f(T(0, -9, -60, 1), 1, .24, FALL), f(T(0, 1, 0, 1.18, .84), 1, .4, OUT), f(T(0, -2, 8, .98, 1.04), 1, .5), f(T(0, 0, -8), 1, .6), f(T(0, 0, 5), 1, .7), f(R, 1, .82), f(T(0, 0, 90, .4), 0)], 1500, 640);
      popOut(p, 'pop', 1220, 620);
      return 2450;
    },
    down: function (p) {
      p('arrow', [f(R, 1, 0, OUT), f(T(0, -7, 0, .92, 1.1), 1, .14, FALL), f(T(0, 3.5, 0, 1.18, .8), 1, .26, OUT), f(T(0, -4, 0, .96, 1.05), 1, .36, FALL), f(T(0, 2, 0, 1.08, .9), 1, .46, OUT), f(R, 1, .52), f(T(0, 3, 0, .5), 0, .58), f(T(0, -9), 0, .84, OUT), f(R, 1)], 2300);
      p('trail', [f(T(0, -4, 0, 1, .4), 0), f(T(0, 1), 1, .5), f(T(0, 8, 0, 1, .5), 0)], 300, 330);
      p('tray', [f(R), f(R, null, .24), f(T(0, 3, 0, 1.16), null, .28, OUT), f(T(0, -1.5, 0, .95), null, .36), f(T(0, 1.2, 0, 1.05), null, .46), f(R, null, .54), f(R)], 2300);
      [['d1', -10, -7], ['d2', 10, -7], ['d3', -5, -11], ['d4', 5, -11]].forEach(function (d) { p(d[0], [f(R, 0), f(T(d[1] * .6, d[2]), 1, .45, FALL), f(T(d[1], 4, 0, .6), 0)], 620, 590, OUT); });
      p('fill', [f(T(0, 0, 0, .02, 1), 1), f(T(0, 0, 0, .55, 1), 1, .4), f(T(0, 0, 0, 1, 1), 1, .8), f(R, 0)], 1050, 640, 'ease-in-out');
      p('ok', [f(T(0, 3, 0, .3), 0), f(T(0, 0, 0, 1.25), 1, .28), f(R, 1, .45), f(R, 1, .8), f(T(0, -3, 0, .7), 0)], 900, 1240, OUT);
      return 2400;
    },
    gear: function (p) {
      p('k1', [f(R, null, 0, BOTH), f(T(-11, 0), null, .2, BOTH), f(T(5, 0), null, .42, BOTH), f(T(-8, 0), null, .62, BOTH), f(T(1.5, 0), null, .84), f(R)], 2200);
      p('k2', [f(R, null, 0, BOTH), f(T(11, 0), null, .22, BOTH), f(T(-5, 0), null, .44, BOTH), f(T(7, 0), null, .64, BOTH), f(T(-1.5, 0), null, .86), f(R)], 2200);
      p('mix', [f(R, null, 0, BOTH), f(T(0, 0, 0, .86), null, .2, BOTH), f(T(0, 0, -90, .82), null, .45, BOTH), f(T(0, 0, -90, .82), null, .62, BACK), f(T(0, 0, 0, 1.06), null, .86), f(R)], 2200);
      p('cog', [f(T(0, 0, -120, .6), 0), f(T(0, 0, -40, 1), 1, .2), f(T(0, 0, 150, 1.04), 1, .75), f(T(0, 0, 220, 1.25), 0)], 2100, 60, 'ease-in-out');
      popOut(p, 'e1', 420, 420); popOut(p, 'e2', 470, 420);
      return 2400;
    },
    dice: function (p) {
      p('die', [f(R, null, 0, OUT), f(T(0, 2, 0, 1.16, .82), null, .1, OUT), f(T(-2, -15, 270), null, .36, FALL), f(T(1, 0, 540, 1.14, .86), null, .56, OUT), f(T(1, -5, 640), null, .7, FALL), f(T(0, 1, 720, 1.08, .92), null, .84, OUT), f(T(0, 0, 720))], 1700);
      p('p5', [f(null, 1), f(null, 0, .2), f(null, 1, .32), f(null, 0, .44), f(null, 1, .56), f(null, 1)], 1700); p('p1', [f(null, 1), f(null, 1, .2), f(null, 0, .32), f(null, 1, .44), f(T(0, 0, 0, 1.8), 1, .9), f(R, 1)], 1700);
      p('dust', [f(T(0, 0, 0, .7), 0), f(T(0, 0, 0, 1), .8, .3), f(T(0, -1, 0, 1.2), 0)], 420, 930, OUT); popOut(p, 'pop', 1440, 640);
      return 2200;
    },
    people: function (p) {
      p('a', [f(R, null, 0, OUT), f(T(-1, 1, -6, 1.08, .88), null, .14, OUT), f(T(0, -6, 11), null, .32, FALL), f(T(0, 1, 0, 1.08, .9), null, .48, OUT), f(T(1, -2, 7), null, .62), f(T(0, 0, -4), null, .76), f(R)], 2000);
      p('b', [f(R, null, 0, OUT), f(T(1, 1, 6, 1.08, .88), null, .14, OUT), f(T(1, -7, -11), null, .32, FALL), f(T(0, 1, 0, 1.08, .9), null, .48, OUT), f(T(-1, -2, -7), null, .62), f(T(0, 0, 4), null, .76), f(R)], 2000);
      popOut(p, 'five', 580, 520); rise(p, 'h1', 0, -11, 700, 1200); rise(p, 'h2', 5, -9, 980, 1100);
      return 2200;
    }
  };
  function popOutStar(p, name, dx, dy, delay) { p(name, [f(T(0, 3, -60, .3), 0), f(T(dx * .5, dy * .5, 30, 1.25), 1, .35), f(T(dx, dy, 120, .6), 0)], 900, delay, OUT); }

  /* the picture of one: a section's own where there is one, else the plain icon */
  function kids(name, text) {
    if (!ART[name]) return CS.iconKids(name, text);
    return [CS.h('span.ico-wrap.li-wrap', { 'data-li': name, html: '<svg class="ico li" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g class="all">' +
      ART[name].replace(/li-(film|tv)(?=["\)])/g, 'li-$1-' + (++made)) + '</g></svg>' }), text ? CS.h('span', { text: text }) : null];
  }
  var made = 0, on = null, timer = 0;
  /* one scene on one icon; what still plays elsewhere is hurried to its end */
  function play(tab) {
    var wrap = tab && tab.querySelector && tab.querySelector('.li-wrap'), face = wrap ? null : tab && tab.querySelector && tab.querySelector('.pf-avatar');
    hurry();
    if (still || !(wrap || face) || !(wrap || face).animate) return 0;
    var list = [], root = wrap || tab;
    var p = function (part, frames, ms, delay, easing) {
      var el = root.querySelector('.' + part);
      if (el) list.push(el.animate(frames, { duration: ms, delay: delay || 0, easing: easing || 'linear' }));
    };
    var len;
    if (wrap) len = PLAY[wrap.getAttribute('data-li')](p);
    else { p('pf-avatar', [f('perspective(300px) translateY(0) rotateY(0)', null, 0, OUT), f('perspective(300px) translateY(-14px) rotateY(180deg) scale(1.15)', null, .45, FALL), f('perspective(300px) translateY(3px) rotateY(360deg) scale(1.08,.92)', null, .8, OUT), f('perspective(300px) translateY(0) rotateY(360deg)')], 900); len = 900; }
    on = { tab: tab, list: list };
    return len;
  }
  function hurry() {
    if (!on) return;
    on.list.forEach(function (a) { try { if (a.playState === 'running') { if (a.updatePlaybackRate) a.updatePlaybackRate(4); else a.playbackRate = 4; } } catch (e) { /* already over */ } });
    on = null;
  }
  /* the remote or the pointer came to a tab (nav.js calls _onFocus): once it rests there a moment, so running past them costs nothing. It
     plays again after a pause while the viewer is still there, twice at most */
  function over(tab) {
    clearTimeout(timer);
    if (on && on.tab !== tab) hurry();
    if (still || !tab.closest || !tab.closest('.innav')) return;
    var times = 0;
    timer = setTimeout(function go() {
      if (!CS.nav || CS.nav.current() !== tab || !tab.isConnected || !tab.closest('.innav') || document.hidden) return;
      var len = play(tab);
      if (len && ++times < 3) timer = setTimeout(go, len + 2600);
    }, 70);
  }
  CS.liveIcon = { kids: kids, play: play, over: over, names: Object.keys(ART), scenes: Object.keys(PLAY) };
})();
