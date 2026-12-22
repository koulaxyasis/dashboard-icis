// =============================================================
// ICIS — shared quest UI.
//
// TODAY'S QUESTS is one list made of two sources:
//
//   - up to five you picked in the War Room (planner.html), through
//     planner-core.js. Unfinished ones carry over, keeping all of them is
//     what moves the streak, and each shows the element it feeds.
//   - everything you listed on the Elements page (elements.html), through
//     elements-core.js: daily, ticked here or there, no XP of its own.
//
// Both feed the Elements radar; the Elements page is where the balance is
// read. The Hub draws the whole list here; the War Room draws its own
// picks and mounts only the Elements entries under them.
// (The engine-picked Daily Quests were retired on 2026-12-23.)
// =============================================================
(function () {
  'use strict';

  var GS = window.GameState, UI = window.UI;

  // ---------------------------------------------------------------
  // CSS — one definition, every surface.
  // ---------------------------------------------------------------
  var CSS = `
.qsec { display:flex; align-items:baseline; justify-content:space-between; gap:8px 12px;
        margin:26px 0 12px; flex-wrap:wrap; }
.qsec-t { font-size:11px; font-weight:700; letter-spacing:.16em; text-transform:uppercase; color:var(--gold); }
.qsec-m { font-size:11px; color:var(--text-3); font-family:var(--mono); }
.qsec-note { font-size:11px; color:var(--text-3); }
.qsec-note a, .empty a { color:var(--gold); text-decoration:none; }
.qsec-note a:hover, .empty a:hover { text-decoration:underline; }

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
.q-tags { display:flex; gap:5px; margin-top:6px; flex-wrap:wrap; }
.q-r { flex:none; text-align:right; display:flex; flex-direction:column; align-items:flex-end; gap:3px; }
.q-xp { font-family:var(--mono); font-size:12px; font-weight:700; color:var(--gold); }
.q-min { font-size:9.5px; color:var(--text-3); }
.chip.el { display:inline-flex; align-items:center; gap:4px; color:var(--c); border-color:color-mix(in srgb, var(--c) 45%, transparent); }
.chip.el svg { flex:none; }

/* Today's Quests entries that come from the Elements page */
.q.qel .q-lore { display:flex; align-items:center; gap:5px; color:var(--c); }
.q.qel .q-lore svg { flex:none; }
.q.qel .q-box { border-color:var(--c); }
`;

  function injectCss() {
    if (document.getElementById('quest-ui-css')) return;
    var st = document.createElement('style');
    st.id = 'quest-ui-css';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  // A small chip naming the element a War Room quest feeds.
  function elementChip(el) {
    var EC = window.ElementsCore;
    if (!EC || !el || !EC.EL[el]) return '';
    return '<span class="chip el" style="--c:' + EC.EL[el].hex + '">' + EC.symSvg(el, 11) + EC.EL[el].name + '</span>';
  }

  // ---------------------------------------------------------------
  // ELEMENTS ENTRIES — what you listed on the Elements page, shown as
  // Today's Quests rows. Read and ticked through elements-core.js: the
  // same items and ticks as elements.html, so its radar moves with them.
  // ---------------------------------------------------------------
  function elementRows() {
    injectCss();   // the War Room uses these rows without mounting anything
    var EC = window.ElementsCore;
    if (!EC) return { html: '', done: 0, total: 0 };
    var s = EC.read(), items = EC.ordered(s), t = EC.ticks(s);
    return {
      total: items.length,
      done: items.filter(function (it) { return t[it.id]; }).length,
      html: items.map(function (it) {
        var d = EC.EL[it.el], on = !!t[it.id];
        return '<div class="q qel' + (on ? ' done' : '') + '" style="--c:' + d.hex + '">' +
          '<button class="q-box' + (on ? ' on' : '') + '" data-ek="' + UI.esc(it.id) + '" aria-pressed="' + on + '" ' +
            'aria-label="Toggle ' + UI.esc(it.text) + '">' + UI.icon('check', 14) + '</button>' +
          '<div class="q-b"><div class="q-lore">' + EC.symSvg(it.el, 13) + d.name + '</div>' +
            '<div class="q-t">' + UI.esc(it.text) + '</div></div>' +
        '</div>';
      }).join('')
    };
  }
  // Tick an Elements entry from a click inside `root`. Returns true if handled.
  function clickElement(e, opts, redraw) {
    var ek = e.target.closest('[data-ek]'), EC = window.ElementsCore;
    if (!ek || !EC) return false;
    var s = EC.read(), id = ek.getAttribute('data-ek');
    var item = s.items.filter(function (x) { return x.id === id; })[0];
    if (!item) return true;
    if (EC.toggle(s, id)) UI.toast('check', EC.EL[item.el].name, item.text, 'Elements');
    EC.write(s);
    redraw();
    if (opts.onChange) opts.onChange();
    return true;
  }

  // The War Room draws its own picks; this adds the Elements entries under them.
  function mountElements(elOrId, opts) {
    injectCss();
    opts = opts || {};
    var el = typeof elOrId === 'string' ? document.getElementById(elOrId) : elOrId;
    if (!el || !window.ElementsCore) return;
    function draw() { el.innerHTML = elementRows().html; }
    el.addEventListener('click', function (e) { clickElement(e, opts, draw); });
    window.addEventListener('storage', function (e) { if (e.key === window.ElementsCore.KEY) draw(); });
    draw();
    return { redraw: draw };
  }

  // ---------------------------------------------------------------
  // TODAY'S QUESTS — picked by you in the War Room (planner.html).
  // Read and ticked through planner-core.js, so this list is the War
  // Room's list: same items, same carry-over, same XP, followed by the
  // Elements entries.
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
            elementChip(PC.elementOf(t)) +
            '<span class="chip">' + UI.esc(t.energy) + '</span>' +
            (it.carried ? '<span class="chip on">carried over</span>' : '') +
          '</div>' +
        '</div>' +
        '<div class="q-r"><div class="q-xp">+' + it.xp + '</div>' +
          (t.minutes ? '<div class="q-min">' + Math.round(t.minutes) + 'm</div>' : '') + '</div>' +
      '</div>';
    }

    function draw() {
      var s = PC.read(), er = elementRows();
      if (s && PC.roll(s)) PC.write(s);
      var v = s ? PC.view(s) : { items: [], done: 0, total: 0, exam: false, low: false, hidden: 0 };
      metaEl.textContent = (v.done + er.done) + ' / ' + (v.total + er.total) + (v.exam ? ' · Exam Week' : '');
      var note = v.low && v.hidden
        ? '<div class="qsec-note" style="margin:0 0 8px">Low-energy day: ' + v.hidden + ' heavier one' +
          (v.hidden === 1 ? ' is' : 's are') + ' hidden, not dropped.</div>' : '';
      var empty = '';
      if (!v.items.length && !er.total) {
        empty = '<div class="empty">' + (v.total ? 'Nothing light on today’s list.'
          : 'No must-dos picked for today. <a href="planner.html">Pick up to five in the War Room</a>' +
            ' or add some on the <a href="elements.html">Elements</a> page.') + '</div>';
      }
      listEl.innerHTML = note + v.items.map(row).join('') + er.html + empty;
    }

    el.addEventListener('click', function (e) {
      if (clickElement(e, opts, draw)) return;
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
    // The War Room or the Elements page in another tab.
    window.addEventListener('storage', function (e) {
      if (e.key === PC.KEY || (window.ElementsCore && e.key === window.ElementsCore.KEY)) draw();
    });

    draw();
    return { redraw: draw };
  }

  window.QuestUI = {
    mountPlanner: mountPlanner,
    mountElements: mountElements,
    elementRows: elementRows,
    clickElement: clickElement,
    elementChip: elementChip,
    CSS: CSS
  };
})();
