// =============================================================
// ICIS — the Four Elements framework, shared.
//
// The Elements page (elements.html) owns `elements:v1`, but its lists
// also show under Today's Quests on the Hub and the War Room, so the
// definitions, storage and tick rules live here, used by all three.
//
// The radar counts two things per element: your own list for it, and
// today's War Room quests tagged with it (see PlannerCore.elementOf).
// The quests are only read here; they are ticked through planner-core.
//
//   items: [{ id, el, text }]               your list for each element
//   days:  { 'YYYY-MM-DD': { id: true } }   what was ticked that day
//
// Reading is pure: nothing is written until something is added,
// ticked or removed. Every page that writes this key must also sync it
// (appKey 'elements'), or a cloud copy without the change would undo it.
// =============================================================
(function () {
  'use strict';
  var GS = window.GameState;

  var KEY = 'elements:v1';
  var ORDER = ['fire', 'air', 'water', 'earth'];        // radar, clockwise from the top
  var CARD_ORDER = ['earth', 'water', 'air', 'fire'];   // ground first, then up
  var EL = {
    fire: {
      name: 'Fire', hex: '#E9825A', tag: 'Insight & willpower',
      what: 'The deep work that produces something. Finishing, shipping, pushing past your comfort level. Fire turns what you know into output.',
      starved: 'No output today. Insight without will stays a daydream: finish one thing.',
      dominant: 'All push, no stillness. This is how burnout arrives.',
      tip: 'finish or ship one thing.',
      sugs: ['Deep work: one finished output', 'Ship it: submit, publish or send one thing', 'Pushed past my comfort level']
    },
    air: {
      name: 'Air', hex: '#9FC9C2', tag: 'Intellect & clarity',
      what: 'Learning, reading and asking “why?”. Air gives you the lenses that show how things connect, so the work is not done on autopilot.',
      starved: 'No lenses. On autopilot the page looks blank: read or learn one thing.',
      dominant: 'Lots of thinking, little landing. Turn one idea into output.',
      tip: 'read or learn one thing, and ask why.',
      sugs: ['Learning block: one module, ask “why?”', 'Read 30 min', 'Wrote down one lens or connection']
    },
    water: {
      name: 'Water', hex: '#60A5FA', tag: 'Emotion & depth',
      what: 'Stillness and feeling. The quiet, phone-free gaps where ideas arrive and you notice how you actually are. The standing foot that lets the other one move.',
      starved: 'No stillness. Take 20 quiet minutes before anything else.',
      dominant: 'Stillness without action drifts. Anchor it with one deep block.',
      tip: 'take 20 quiet, phone-free minutes.',
      sugs: ['20 min meditation, before the phone', 'Phone-free walk or break', 'TikTok under 30 min today', 'Evening stillness + daily review']
    },
    earth: {
      name: 'Earth', hex: '#C9A36B', tag: 'Grounding & stability',
      what: 'Body, sleep, duties and routine. Earth is what everything else stands on: without it the other three wobble.',
      starved: 'No ground. Body, sleep and duties come first.',
      dominant: 'The routine runs, but nothing is transforming. Add some fire.',
      tip: 'look after your body, sleep or one duty.',
      sugs: ['Morning duties + breakfast', 'Workout / movement, 30–40 min', 'Lights out for 7h+ sleep']
    }
  };

  function read() {
    var s = GS.readJSON(KEY, null);
    if (!s || typeof s !== 'object' || !Array.isArray(s.items)) s = { v: 1, items: [], days: {} };
    if (!s.days || typeof s.days !== 'object') s.days = {};
    s.items = s.items.filter(function (it) { return it && EL[it.el] && it.text; });
    return s;
  }
  function write(s) {
    // Keep two months of tick history; the lists themselves are kept forever.
    var cutoff = GS.shiftKey(GS.todayKey(), -60);
    Object.keys(s.days).forEach(function (k) { if (k < cutoff) delete s.days[k]; });
    GS.writeJSON(KEY, s);
  }
  function uid() { return 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  function ticks(s, day) { return s.days[day || GS.todayKey()] || {}; }
  function itemsOf(s, e) { return s.items.filter(function (it) { return it.el === e; }); }
  // Items in card order (earth, water, air, fire), as the lists read.
  function ordered(s) {
    var out = [];
    CARD_ORDER.forEach(function (e) { out = out.concat(itemsOf(s, e)); });
    return out;
  }
  // Today's War Room quests that carry an element, as read-only units.
  function plannerUnits() {
    var PC = window.PlannerCore, ps = PC && PC.read();
    if (!ps) return [];
    var d = GS.todayKey();
    var list = PC.examOn(ps) ? PC.examTasks(ps) : PC.todayIds(ps).map(function (id) { return PC.taskOf(ps, id); });
    return list.filter(Boolean).map(function (t) {
      return { id: t.id, el: PC.elementOf(t), text: t.title, done: !!PC.doneOf(ps, t, d), src: 'planner' };
    }).filter(function (u) { return u.el; });
  }
  // Everything that feeds each element today: { fire: [{ id, text, done, src }], … }
  function units(s) {
    var t = ticks(s), out = {};
    ORDER.forEach(function (e) {
      out[e] = itemsOf(s, e).map(function (it) { return { id: it.id, el: e, text: it.text, done: !!t[it.id], src: 'list' }; });
    });
    plannerUnits().forEach(function (u) { out[u.el].push(u); });
    return out;
  }
  function scores(s) {
    var u = units(s), out = {};
    ORDER.forEach(function (e) {
      out[e] = u[e].length ? u[e].filter(function (x) { return x.done; }).length / u[e].length : 0;
    });
    return out;
  }
  function counts(s) {
    var u = units(s), done = 0, total = 0;
    ORDER.forEach(function (e) { total += u[e].length; done += u[e].filter(function (x) { return x.done; }).length; });
    return { done: done, total: total };
  }
  // Tick or untick for today. Returns true when it is now ticked.
  function toggle(s, id) {
    var k = GS.todayKey(), d = s.days[k] || (s.days[k] = {});
    if (d[id]) { delete d[id]; return false; }
    d[id] = true;
    return true;
  }

  // The day's reading of the map: { v: headline, sub: advice }.
  function verdict(s, sc) {
    var u = units(s);
    var listed = ORDER.filter(function (e) { return u[e].length; });
    var empty = ORDER.filter(function (e) { return !u[e].length; });
    if (!listed.length) {
      return { v: 'Your map is empty.',
               sub: 'Add a few things under each element, or tag today’s quests with one. Ticking them off draws today’s shape.' };
    }
    // Only elements with something listed can be weighed against each other.
    var vals = listed.map(function (e) { return sc[e]; });
    var max = Math.max.apply(null, vals), min = Math.min.apply(null, vals);
    var top = listed.filter(function (e) { return sc[e] === max; })[0];
    var low = listed.filter(function (e) { return sc[e] === min; })[0];
    var v, sub;
    if (max === 0) {
      v = 'The day is still raw material.';
      sub = 'Start with stillness, then ground yourself. Balance across all four is the goal, not the most points in one.';
    } else if (min >= 0.75) {
      v = 'Balanced: the work is transforming you.';
      sub = 'All four elements fed. Results come out as an expression of inner change.';
    } else if (top === low) {
      v = 'Balanced across what you’ve listed.';
      sub = 'Keep going: every listed element is fed equally today.';
    } else if (max - min >= 0.5) {
      v = EL[top].name + ' dominates · ' + EL[low].name + (min === 0 ? ' is starved.' : ' is lagging.');
      sub = EL[top].dominant + ' ' + (min === 0 ? EL[low].starved : 'Next: ' + EL[low].tip);
    } else {
      v = 'Leaning on ' + EL[top].name + '; feed ' + EL[low].name + ' next.';
      sub = min === 0 ? EL[low].starved : 'Next: ' + EL[low].tip;
    }
    if (empty.length) {
      sub += ' (' + empty.map(function (e) { return EL[e].name; }).join(', ') + ' ' +
        (empty.length === 1 ? 'has' : 'have') + ' nothing for today yet.)';
    }
    return { v: v, sub: sub, top: top, low: low };
  }

  // Alchemical symbols: fire ▲, air ▲ with a bar, water ▼, earth ▼ with a bar.
  function symbol(e, x, y, s) {
    var up = e === 'fire' || e === 'air', h = s * 1.7, c = EL[e].hex;
    var p = up ? [x, y - h / 2, x + s, y + h / 2, x - s, y + h / 2] : [x, y + h / 2, x + s, y - h / 2, x - s, y - h / 2];
    var out = '<polygon points="' + p[0] + ',' + p[1] + ' ' + p[2] + ',' + p[3] + ' ' + p[4] + ',' + p[5] +
      '" fill="none" stroke="' + c + '" stroke-width="1.8" stroke-linejoin="round"/>';
    var by = e === 'air' ? y + h * 0.05 : y - h * 0.05;
    if (e === 'air' || e === 'earth') {
      out += '<line x1="' + (x - s * 1.15) + '" y1="' + by + '" x2="' + (x + s * 1.15) + '" y2="' + by + '" stroke="' + c + '" stroke-width="1.8"/>';
    }
    return out;
  }
  function symSvg(e, size) {
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" aria-hidden="true">' + symbol(e, 12, 12, 7) + '</svg>';
  }

  window.ElementsCore = {
    KEY: KEY, ORDER: ORDER, CARD_ORDER: CARD_ORDER, EL: EL,
    read: read, write: write, uid: uid,
    ticks: ticks, itemsOf: itemsOf, ordered: ordered, units: units, scores: scores, counts: counts, toggle: toggle,
    verdict: verdict, symbol: symbol, symSvg: symSvg
  };
})();
