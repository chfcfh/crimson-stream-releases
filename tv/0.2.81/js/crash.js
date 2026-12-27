/*
 * Crimson Stream — Proprietary & Confidential
 * Copyright (c) 2026 محمد. All rights reserved.
 * Unauthorized copying, sharing or use of this file, by any means, is strictly prohibited.
 */
/* Crash reports (the owner, 2026-11-28: a friend's copy crashed and nothing told why). The Windows program
   (desktop/Crashes.cs) and the phone app (MainActivity, its crash part) keep why they stopped; this sends what they
   kept to the owner's hub (crimson-hub POST /crash), which shows it on his dashboard, and then tells them to drop it.
   Asked for a while after the start (the hub keeps reports only from a device whose sign-in it has seen, which the
   subscription check does first) and again when the program writes one while the page is up. A report from a run
   before this one carries the page's last lines from that run (util.js keeps them in cs.logTail); one from this run,
   the lines now. Sent one at a time, at most five a start; one the hub does not take stays for next time. Nothing is
   sent from the TV or a browser. */
(function () {
  if (!(window.chrome && window.chrome.webview) || !CS.host) return;
  var START_MS = 20000, MAX = 5;
  var busy = false, again = false, sentNow = 0, askTimer = 0;

  function ask(ms) {
    clearTimeout(askTimer);
    askTimer = setTimeout(function () { if (busy) again = true; else CS.host({ t: 'crash-list' }); }, ms);
  }

  /* the page's own lines that belong with this report: this run's now, or those the run before left; each set once */
  function lines(r, run, used) {
    if (r.since === run) {
      if (used.now) return null;
      used.now = true;
      return CS.logs.slice(-40);
    }
    var tail = CS.lastRunLog;
    if (used.before || !tail || !tail.lines || !tail.lines.length) return null;
    /* that run's page: it started after the program did, and before the report */
    if (tail.start < r.since - 5000 || (r.at && tail.start > r.at + 1000)) return null;
    used.before = true;
    return tail.lines;
  }

  function send(list, run) {
    if (!list.length || !CS.config.hubUrl || !CS.sub || !CS.sub.device) return;
    busy = true;
    var used = {};
    CS.sub.device().then(function (d) {
      /* the newest first; one at a time: one the hub refuses ends this round */
      var todo = list.slice().sort(function (a, b) { return (b.at || 0) - (a.at || 0); }).slice(0, Math.max(0, MAX - sentNow));
      return todo.reduce(function (p, r) {
        return p.then(function (go) {
          if (!go) return false;
          var text = String(r.text || '');
          var own = lines(r, run, used);
          if (own) text += '\n\nthe page, last lines:\n' + own.join('\n');
          return CS.fetchJson(CS.config.hubUrl + '/crash', {
            method: 'POST', headers: { 'content-type': 'application/json' }, cache: 'no-store', timeout: 20000,
            body: JSON.stringify({ device: d.id, app: d.app, version: CS.version || '', reports: [{ at: r.at, kind: r.kind, head: r.head, text: text.slice(0, 12000), version: r.version || '' }] })
          }).then(function (a) {
            if (!a || !a.ok) { CS.log('crash report kept for later', a && a.why || ''); return false; }
            sentNow++;
            CS.host({ t: 'crash-sent', ids: [r.id] });
            CS.log('crash report sent', r.kind, r.id);
            return true;
          }, function (e) { CS.log('crash report not sent', String(e && e.message || e)); return false; });
        });
      }, Promise.resolve(true));
    }).then(function () { busy = false; if (again) { again = false; ask(3000); } }, function () { busy = false; });
  }

  window.chrome.webview.addEventListener('message', function (e) {
    var m = e.data || {};
    if (m.t === 'crash-list') send(Array.isArray(m.list) ? m.list : [], m.run || 0);
    else if (m.t === 'crash-new') ask(3000);
  });
  ask(START_MS);
})();
