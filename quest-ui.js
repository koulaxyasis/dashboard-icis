// =============================================================
// ICIS — shared quest UI.
//
// Two distinct lists, rendered the same way wherever they appear:
//
//   DAILY QUESTS   the five the engine picks for you each day.
//                  Rotating, automated, not editable.
//
//                  Under them sit your Element habits: the lists from
//                  the Elements page (elements.html), ticked here too.
//
//   TODAY'S QUESTS up to five you picked in the War Room (planner.html),
//                  through planner-core.js. Unfinished ones carry over,
//                  and keeping all of them is what moves the streak.
//
// The Hub and the War Room both mount these, so the two surfaces can
// never drift apart visually or behaviourally.
// =============================================================
(function () {
  'use strict';

  var GS = window.GameState, QE = window.QuestEngine, UI = window.UI;

  // ---------------------------------------------------------------
  // CSS — one definition, both surfaces.
  // ---------------------------------------------------------------
  var CSS = `
.qsec { display:flex; align-items:baseline; justify-content:space-between; gap:8px 12px;
        margin:26px 0 12px; flex-wrap:wrap; }
.qsec-t { font-size:11px; font-weight:700; letter-spacing:.16em; text-transform:uppercase; color:var(--gold); }
.qsec-m { font-size:11px; color:var(--text-3); font-family:var(--mono); }
.qsec-note { font-size:11px; color:var(--text-3); }
.qsec-note a, .empty a { color:var(--gold); text-decoration:none; }
.qsec-note a:hover, .empty a:hover { text-decoration:underline; }

.qmode { display:inline-flex; border:1px solid var(--line); border-radius:10px; overflow:hidden; }
.qmode button { border:0; background:transparent; color:var(--text-3); font:inherit;
                font-size:11px; font-weight:700; padding:6px 10px; cursor:pointer; }
.qmode button.on { background:rgba(233,190,110,.16); color:var(--gold); }

.q { display:flex; align-items:flex-start; gap:12px; padding:13px 14px; margin-bottom:8px;
     background:var(--panel); border:1px solid var(--line); border-radius:var(--r-lg); }
.q.done { border-color:rgba(107,227,164,.28); background:rgba(107,227,164,.05); }
.q.pinned { border-color:rgba(233,190,110,.38); }
.q-box { width:23px; height:23px; flex:none; margin-top:1px; border-radius:7px; cursor:pointer; padding:0;
         border:1.5px solid var(--line-2); background:transparent; display:grid; place-items:center;
         color:transparent; }
.q-box.on { background:var(--ok); border-color:var(--ok); color:#08130E; }
.q-b { flex:1; min-width:0; }
.q-lore { font-size:9.5px; font-weight:700; letter-spacing:.12em; text-transform:uppercase; color:var(--gold); }
.q-t { font-size:13.5px; font-weight:650; color:var(--text); margin-top:2px; line-height:1.3; }
.q.done .q-t { color:var(--ok); text-decoration:line-through; }
.q-d { font-size:11.5px; color:var(--text-3); margin-top:3px; line-height:1.4; }
.q-tags { display:flex; gap:5px; margin-top:6px; flex-wrap:wrap; }
.q-r { flex:none; text-align:right; display:flex; flex-direction:column; align-items:flex-end; gap:3px; }
.q-xp { font-family:var(--mono); font-size:12px; font-weight:700; color:var(--gold); }
.q-min { font-size:9.5px; color:var(--text-3); }

/* Element habits: the Elements page's lists, inside Daily Quests */
.qel-h { display:flex; align-items:baseline; justify-content:space-between; gap:6px 12px; flex-wrap:wrap; margin:16px 0 8px; }
.qel-t { font-size:10px; font-weight:700; letter-spacing:.14em; text-transform:uppercase; color:var(--text-2); }
.qel-t a { color:inherit; text-decoration:none; }
.qel-t a:hover { color:var(--gold); }
.qel-v { font-size:11px; color:var(--text-3); }
.q.qel { padding:10px 14px; align-items:center; }
.q.qel .q-lore { display:flex; align-items:center; gap:5px; color:var(--c); }
.q.qel .q-lore svg { flex:none; }
.q.qel .q-t { font-size:13px; font-weight:600; margin-top:1px; }
.q.qel .q-box { border-color:var(--c); }
.q.qel .q-box.on { background:var(--c); border-color:var(--c); color:#0B0E1A; }
.q.qel.done { border-color:var(--line); background:var(--panel); }
.q.qel.done .q-t { color:var(--text-3); }

`;

  function injectCss() {
    if (document.getElementById('quest-ui-css')) return;
    var st = document.createElement('style');
    st.id = 'quest-ui-css';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  // ---------------------------------------------------------------
  // DAILY QUESTS — automated, five a day
  // ---------------------------------------------------------------
  function dailyHtml(opts) {
    var v = QE.todayView();
    var rows = v.list.map(function (q) {
      return '<div class="q' + (q.done ? ' done' : '') + (q.pinned ? ' pinned' : '') + '">' +
        '<button class="q-box' + (q.done ? ' on' : '') + '" data-dq="' + UI.esc(q.id) + '" ' +
          'aria-label="Toggle quest">' + UI.icon('check', 14) + '</button>' +
        '<div class="q-b">' +
          '<div class="q-lore">' + UI.esc(q.loreTitle) + '</div>' +
          '<div class="q-t">' + UI.esc(q.practicalTitle) + '</div>' +
          (opts && opts.compact ? '' : '<div class="q-d">' + UI.esc(q.description) + '</div>') +
          '<div class="q-tags">' +
            '<span class="chip' + (q.pinned ? ' on' : '') + '">' + UI.esc(q.reason || q.slot) + '</span>' +
            '<span class="chip">' + UI.esc(q.difficulty) + '</span>' +
            (q.rolledOver ? '<span class="chip on">carried over</span>' : '') +
          '</div>' +
        '</div>' +
        '<div class="q-r"><div class="q-xp">+' + q.xp + '</div>' +
          '<div class="q-min">' + q.estimatedMinutes + 'm</div></div>' +
      '</div>';
    }).join('');
    return { html: rows, view: v };
  }

  // ---------------------------------------------------------------
  // ELEMENT HABITS — your Elements lists, under the daily five.
  // Read and ticked through elements-core.js: the same items and ticks
  // as elements.html, so the radar there moves with what you tick here.
  // ---------------------------------------------------------------
  function elementsHtml() {
    var EC = window.ElementsCore;
    if (!EC) return '';
    var s = EC.read(), items = EC.ordered(s);
    if (!items.length) {
      return '<div class="qsec-note" style="margin-top:14px">' + EC.symSvg('fire', 13) + ' Add habits for Fire, Air, Water and Earth ' +
        'on the <a href="elements.html">Elements</a> page and they join your daily quests here.</div>';
    }
    var t = EC.ticks(s), done = items.filter(function (it) { return t[it.id]; }).length;
    var r = EC.verdict(s, EC.scores(s));
    return '<div class="qel-h"><span class="qel-t"><a href="elements.html">Element habits · ' + done + '/' + items.length + '</a></span>' +
        '<span class="qel-v">' + UI.esc(r.v) + '</span></div>' +
      items.map(function (it) {
        var d = EC.EL[it.el], on = !!t[it.id];
        return '<div class="q qel' + (on ? ' done' : '') + '" style="--c:' + d.hex + '">' +
          '<button class="q-box' + (on ? ' on' : '') + '" data-ek="' + UI.esc(it.id) + '" aria-pressed="' + on + '" ' +
            'aria-label="Toggle ' + UI.esc(it.text) + '">' + UI.icon('check', 14) + '</button>' +
          '<div class="q-b"><div class="q-lore">' + EC.symSvg(it.el, 13) + d.name + '</div>' +
            '<div class="q-t">' + UI.esc(it.text) + '</div></div>' +
        '</div>';
      }).join('');
  }

  function mountDaily(elOrId, opts) {
    injectCss();
    opts = opts || {};
    var el = typeof elOrId === 'string' ? document.getElementById(elOrId) : elOrId;
    if (!el) return;

    // Shell once, controls stay put; only the list and the counters redraw.
    el.innerHTML =
      '<div class="qsec">' +
        '<span class="qsec-t">Daily Quests</span>' +
        '<span class="row" style="gap:8px">' +
          '<span class="qmode" data-qmode>' +
            ['light', 'normal', 'ambitious'].map(function (m) {
              return '<button data-mode="' + m + '">' + m.charAt(0).toUpperCase() + m.slice(1) + '</button>';
            }).join('') +
          '</span>' +
          '<button class="btn sm" data-reroll></button>' +
        '</span>' +
      '</div>' +
      '<div class="qsec-note" style="margin:-6px 0 10px">Chosen for you each day. Resets at midnight.</div>' +
      '<div data-dqlist></div>' +
      '<div class="qsec-m" style="margin-top:6px" data-dqfoot></div>' +
      '<div data-eklist></div>';

    var listEl = el.querySelector('[data-dqlist]');
    var footEl = el.querySelector('[data-dqfoot]');
    var elEl = el.querySelector('[data-eklist]');
    var rerollEl = el.querySelector('[data-reroll]');
    var modeEls = el.querySelectorAll('[data-mode]');

    function draw() {
      var r = dailyHtml(opts);
      var v = r.view;
      listEl.innerHTML = r.html;
      footEl.textContent = v.done + ' of ' + v.total + ' complete' +
        (v.minutes ? ' · about ' + v.minutes + ' minutes left' : ' · board cleared');
      Array.prototype.forEach.call(modeEls, function (b) {
        b.classList.toggle('on', b.getAttribute('data-mode') === v.mode);
      });
      rerollEl.disabled = !!v.rerollUsed;
      rerollEl.innerHTML = UI.icon('dice', 14) + (v.rerollUsed ? ' Used' : ' Reroll');
      elEl.innerHTML = elementsHtml();
    }

    el.addEventListener('click', function (e) {
      var ek = e.target.closest('[data-ek]');
      if (ek && window.ElementsCore) {
        var EC = window.ElementsCore, s = EC.read(), id = ek.getAttribute('data-ek');
        var item = s.items.filter(function (x) { return x.id === id; })[0];
        if (!item) return;
        var on = EC.toggle(s, id);
        EC.write(s);
        if (on) UI.toast('check', EC.EL[item.el].name, item.text, EC.verdict(s, EC.scores(s)).v);
        draw();
        if (opts.onChange) opts.onChange();
        return;
      }
      var box = e.target.closest('[data-dq]');
      if (box) {
        var id = box.getAttribute('data-dq');
        var q = QE.todayView().list.filter(function (x) { return x.id === id; })[0];
        if (!q) return;
        if (q.done) QE.uncomplete(id);
        else {
          QE.complete(id);
          UI.toast('check', 'Quest complete', q.practicalTitle, '+' + q.xp + ' XP · ' + q.loreTitle);
        }
        draw();
        if (opts.onChange) opts.onChange();
        return;
      }
      var m = e.target.closest('[data-mode]');
      if (m) { QE.setMode(m.getAttribute('data-mode')); draw(); if (opts.onChange) opts.onChange(); return; }
      var rr = e.target.closest('[data-reroll]');
      if (rr) {
        var res = QE.reroll();
        UI.toast('dice', 'Reroll', res.ok ? 'The board has been redrawn' : res.reason,
                 res.ok ? 'One reroll per day' : '');
        draw();
        if (opts.onChange) opts.onChange();
      }
    });

    // The Elements page in another tab.
    window.addEventListener('storage', function (e) {
      if (window.ElementsCore && e.key === window.ElementsCore.KEY) elEl.innerHTML = elementsHtml();
    });

    draw();
    return { redraw: draw };
  }

  // ---------------------------------------------------------------
  // TODAY'S QUESTS — picked by you in the War Room (planner.html).
  // Read and ticked through planner-core.js, so this list is the War
  // Room's list: same items, same carry-over, same XP.
  // ---------------------------------------------------------------
  function mountPlanner(elOrId, opts) {
    injectCss();
    opts = opts || {};
    var PC = window.PlannerCore;
    var el = typeof elOrId === 'string' ? document.getElementById(elOrId) : elOrId;
    if (!el || !PC) return;

    el.innerHTML =
      '<div class="qsec">' +
        '<span class="qsec-t">Today’s Quests</span>' +
        '<span class="qsec-m" data-plmeta></span>' +
      '</div>' +
      '<div class="qsec-note" style="margin:-6px 0 10px">Picked by you in the <a href="planner.html">War Room</a>. ' +
        'Unfinished ones carry to tomorrow.</div>' +
      '<div data-pllist></div>';

    var listEl = el.querySelector('[data-pllist]');
    var metaEl = el.querySelector('[data-plmeta]');

    function row(it) {
      var t = it.task;
      var c = it.line ? UI.esc(it.line.color) : 'var(--text-3)';
      return '<div class="q' + (it.done ? ' done' : '') + (it.carried ? ' pinned' : '') + '">' +
        '<button class="q-box' + (it.done ? ' on' : '') + '" data-pl="' + UI.esc(t.id) + '" ' +
          'aria-label="Toggle quest">' + UI.icon('check', 14) + '</button>' +
        '<div class="q-b">' +
          '<div class="q-lore" style="color:' + c + '">' +
            UI.esc(it.line ? it.line.name : t.exam ? 'Exam Week' : 'War Room') + '</div>' +
          '<div class="q-t">' + UI.esc(t.title) + '</div>' +
          '<div class="q-tags">' +
            '<span class="chip">' + UI.esc(t.energy) + '</span>' +
            (it.carried ? '<span class="chip on">carried over</span>' : '') +
          '</div>' +
        '</div>' +
        '<div class="q-r"><div class="q-xp">+' + it.xp + '</div>' +
          (t.minutes ? '<div class="q-min">' + Math.round(t.minutes) + 'm</div>' : '') + '</div>' +
      '</div>';
    }

    function draw() {
      var s = PC.read();
      if (!s) {
        metaEl.textContent = '';
        listEl.innerHTML = '<div class="empty">Nothing planned yet. <a href="planner.html">Plan today in the War Room</a>.</div>';
        return;
      }
      if (PC.roll(s)) PC.write(s);
      var v = PC.view(s);
      metaEl.textContent = v.done + ' / ' + v.total + (v.exam ? ' · Exam Week' : '');
      var note = v.low && v.hidden
        ? '<div class="qsec-note" style="margin:0 0 8px">Low-energy day: ' + v.hidden + ' heavier one' +
          (v.hidden === 1 ? ' is' : 's are') + ' hidden, not dropped.</div>' : '';
      listEl.innerHTML = note + (v.items.length ? v.items.map(row).join('')
        : '<div class="empty">' + (v.total ? 'Nothing light on today’s list.'
          : 'No must-dos picked for today. <a href="planner.html">Pick up to five in the War Room</a>.') + '</div>');
    }

    el.addEventListener('click', function (e) {
      var box = e.target.closest('[data-pl]');
      if (!box) return;
      var s = PC.read();
      if (!s) return;
      PC.roll(s);
      var t = PC.toggle(s, box.getAttribute('data-pl'));
      PC.write(s);
      GS.reconcile();
      if (t) {
        var ln = PC.lineOf(s, t.line);
        UI.toast('check', 'Quest complete', t.title, '+' + (PC.XP_FOR[t.energy] || 0) + ' XP' + (ln ? ' · ' + ln.name : ''));
      }
      draw();
      if (opts.onChange) opts.onChange();
    });
    // The War Room in another tab.
    window.addEventListener('storage', function (e) { if (e.key === PC.KEY) draw(); });

    draw();
    return { redraw: draw };
  }

  window.QuestUI = {
    mountDaily: mountDaily,
    mountPlanner: mountPlanner,
    CSS: CSS
  };
})();
