(function () {
  'use strict';

  var RECIPES = window.RECIPES || [];
  var byId = {};
  RECIPES.forEach(function (r) { byId[r.id] = r; });

  var CATS = [
    { id: 'all', label: 'All' },
    { id: 'meals', label: 'Meals' },
    { id: 'stuff', label: 'Stuff' },
    { id: 'nommies', label: 'Nommies' },
    { id: 'salads', label: 'Salads' }
  ];
  var METHODS = [
    { id: 'stove', label: 'Stove Top' },
    { id: 'oven', label: 'Oven' },
    { id: 'airfryer', label: 'Air Fryer' },
    { id: 'ferment', label: 'Fermentation' }
  ];
  var methodLabel = {};
  METHODS.forEach(function (m) { methodLabel[m.id] = m.label; });

  var app = document.getElementById('app');
  var backBtn = document.getElementById('backBtn');
  var topTitle = document.getElementById('topTitle');
  var cartBtn = document.getElementById('cartBtn');
  var settingsBtn = document.getElementById('settingsBtn');
  var cartCount = document.getElementById('cartCount');
  var toastEl = document.getElementById('toast');

  // ---------- Storage ----------
  // Note: keys keep the old 'remmers:' prefix on purpose, so nobody's saved data is lost.
  function load(key, fallback) {
    try { var v = localStorage.getItem('remmers:' + key); return v ? JSON.parse(v) : fallback; }
    catch (e) { return fallback; }
  }
  // Returns true if it was saved. If not, a warning stays on screen until saving works again.
  var unsaved = {}, saveWarnEl = null;
  function save(key, value) {
    var k = 'remmers:' + key, text = JSON.stringify(value), ok = put(k, text);
    if (!ok) {
      // The saved Vis forecasts can always be downloaded again, so drop them to make room.
      try { localStorage.removeItem('remmers:visCache'); localStorage.removeItem('remmers:musselCache'); } catch (e) { /* ignore */ }
      if (key === 'visCache' || key === 'musselCache') return false;
      ok = put(k, text);
    }
    if (ok) delete unsaved[key]; else unsaved[key] = true;
    paintSaveWarning();
    return ok;
  }
  function put(k, text) {
    try { localStorage.setItem(k, text); return true; } catch (e) { return false; }
  }
  function paintSaveWarning() {
    var failing = Object.keys(unsaved).length > 0;
    if (failing && !saveWarnEl) {
      saveWarnEl = document.createElement('div');
      saveWarnEl.className = 'savewarn';
      saveWarnEl.setAttribute('role', 'alert');
      saveWarnEl.innerHTML = '<b>Your last change isn’t saved.</b> The phone’s storage may be full. Free up some space, or <a href="#/settings">make a backup</a> before you close the app.';
      app.parentNode.insertBefore(saveWarnEl, app);
    } else if (!failing && saveWarnEl) { saveWarnEl.remove(); saveWarnEl = null; }
  }

  var filters = load('filters', { cat: 'all', methods: [], q: '' });
  var grocery = load('grocery', []); // [{id, text, recipe, done}]
  var keepAwake = load('keepAwake', true);
  var notes = load('notes', {}); // { recipeId: "text" }
  // fasting: { plan: hours, active: {start: ms, goal: hours} | null, history: [{start, end, goal}] }
  var fasting = load('fasting', { plan: 16, active: null, history: [] });
  if (!Array.isArray(fasting.history)) fasting.history = [];
  var tickTimer = null;
  // todos: { lists: [{ id, name, items: [{ id, text, done }] }] }
  var todos = load('todos', null);
  if (!todos || !Array.isArray(todos.lists)) todos = { lists: [{ id: 'todo', name: 'To Do', items: [] }] };
  var showDone = load('todoShowDone', false);
  var hideGrocery = load('groceryHideTicked', false);
  var hideRecipe = load('recipeHideTicked', false);
  // Recipes kept open while cooking, in the order they were opened: [{ id, y: scroll position, k: size }]
  var openRecipes = load('openRecipes', []);
  openRecipes = (Array.isArray(openRecipes) ? openRecipes : []).filter(function (o) { return o && byId[o.id]; });
  var groceryCombined = load('groceryCombined', false);
  // meal plan: { days: { 'YYYY-MM-DD': { recipe: id, have: [ingredients not needed], x: 2 } | { left: recipe id } | { text: '...' } }, sat: { 'YYYY-MM-DD': 'breakfast' | 'lunch' | 'supper' } }
  // x: 2 is a double batch, and left is a day that eats its leftovers.
  // sat holds the meal time picked for any day. The name is from when only Saturday had a choice.
  var plan = load('plan', null);
  if (!plan || typeof plan.days !== 'object') plan = { days: {}, sat: {} };
  if (!plan.sat) plan.sat = {};

  // ---------- Helpers ----------
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function norm(s) {
    return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function toast(msg) {
    toastEl.textContent = msg;
    showToast(false, 2200);
  }
  // A message with an Undo button. Only this kind can be tapped; see .toast.act in styles.css.
  function undoToast(msg, undo) {
    var from = location.hash, btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'undo'; btn.textContent = 'Undo';
    btn.addEventListener('click', function () {
      hideToast(); undo();
      if (location.hash === from) return;
      route(); // moved to another page since: show that page, not the one the undo redrew
    });
    toastEl.textContent = msg + ' · ';
    toastEl.appendChild(btn);
    showToast(true, 5000);
  }
  function showToast(canTap, ms) {
    var home = floatOn();
    if (toastEl.parentNode !== home) home.appendChild(toastEl);
    toastEl.classList.toggle('act', canTap);
    toastEl.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(hideToast, ms);
  }
  function hideToast() {
    clearTimeout(toast._t);
    toastEl.classList.remove('show', 'act');
    var btn = toastEl.querySelector('.undo');
    if (btn) btn.disabled = true;
  }
  // The same Hide/Show ticked button is used on recipes, the grocery list and to-do lists.
  function tickedLabel(hidden, n) { return (hidden ? 'Show' : 'Hide') + ' ticked' + (n ? ' (' + n + ')' : ''); }
  // Hides or shows ticked rows inside root. A block whose rows are all hidden gets the class "allticked".
  function paintTicked(root, blockSel, hide) {
    var n = 0;
    root.querySelectorAll(blockSel).forEach(function (block) {
      var rows = block.querySelectorAll('.ticklist li'), left = 0;
      rows.forEach(function (li) {
        var done = li.classList.contains('done');
        if (done) n++; else left++;
        li.hidden = hide && done;
      });
      block.classList.toggle('allticked', hide && rows.length > 0 && !left);
    });
    return n;
  }
  // The round box in a ticklist row. It's a real button for keyboards and screen readers, named by
  // the row's .txt (id "x-" + id). Tapping anywhere on the row works too: the list handles the click.
  function tickHtml(id, done, text) {
    return '<button type="button" class="tick" role="checkbox" aria-checked="' + !!done + '" aria-labelledby="x-' + esc(id) + '">' + (done ? '✓' : text || '') + '</button>';
  }
  function setTick(li, done, text) {
    var b = li.querySelector('.tick');
    li.classList.toggle('done', done);
    b.setAttribute('aria-checked', done);
    b.textContent = done ? '✓' : text || '';
  }
  function titleHtml(r, tag) {
    return '<' + tag + ' class="title-block">' +
      '<span class="big-title">' + esc(r.title) + '</span>' +
      (r.sub ? ' <span class="script">' + esc(r.sub) + '</span>' : '') +
      '</' + tag + '>';
  }
  function methodIcon(m) {
    if (!m) return '';
    return '<img class="method-icon" src="icons/' + m + '.png" alt="' + esc(methodLabel[m] || '') + '" title="' + esc(methodLabel[m] || '') + '">';
  }
  function updateCartBadge() {
    var open = grocery.filter(function (g) { return !g.done; }).length;
    cartCount.textContent = open;
    cartCount.hidden = open === 0;
    cartBtn.setAttribute('aria-label', 'Grocery list' + (open ? ', ' + open + ' to buy' : ''));
  }
  function setTop(title, showBack, showCart, showSettings) {
    topTitle.textContent = title || '';
    topTitle.hidden = !title;
    topTitle.lang = title === 'Settings' ? 'en' : 'af';
    document.title = title ? title + ' · Home' : 'Home';
    backBtn.hidden = !showBack;
    cartBtn.style.visibility = showCart === false ? 'hidden' : 'visible';
    settingsBtn.style.visibility = showSettings === false ? 'hidden' : 'visible';
  }
  var noteIcon = '<svg class="note-flag" viewBox="0 0 24 24" role="img" aria-label="Has notes"><path d="M4 20h4L19 9l-4-4L4 16v4z M13.5 6.5l4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';

  // ---------- Wake lock (keep screen on) ----------
  var wakeLock = null;
  var wakeWanted = false;
  var wakeSupported = 'wakeLock' in navigator;
  function requestWake() {
    if (!wakeSupported || !wakeWanted || document.visibilityState !== 'visible') return;
    navigator.wakeLock.request('screen').then(function (lock) {
      wakeLock = lock;
      lock.addEventListener('release', function () { wakeLock = null; });
    }).catch(function () { /* not allowed right now */ });
  }
  function releaseWake() {
    wakeWanted = false;
    if (wakeLock) { wakeLock.release().catch(function () {}); wakeLock = null; }
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && wakeWanted && !wakeLock) requestWake();
  });

  // ---------- Views ----------
  function viewHub() {
    setTop('', false, true);
    app.innerHTML =
      '<h1 class="cover"><img src="img/cover-home.jpg" alt="Home"></h1>' + backupNudge() + '<div id="ahead"></div>' +
      '<div class="tiles">' +
        '<a class="tile c-meals" href="#/recipes"><div class="big-title" lang="af">Kook</div><div class="script">Recipes</div></a>' +
        '<a class="tile c-stuff" href="#/list"><div class="big-title" lang="af">Lys</div><div class="script">Grocery List</div></a>' +
        '<a class="tile c-nommies" href="#/fast" id="fastTile"></a>' +
        '<a class="tile c-meals" href="#/todo"><div class="big-title" lang="af">Doen</div><div class="script">' + todoLeftLabel() + '</div></a>' +
        '<a class="tile wide c-stuff plantile" href="#/plan"><div class="big-title" lang="af">Eet</div><div class="script">' + esc(planTileLabel()) + '</div></a>' +
        '<a class="tile wide c-nommies" href="#/vis"><div class="big-title" lang="af">Vis</div><div class="script">Best Fishing Times</div></a>' +
        '<div class="tile wide soon">More things coming later…</div>' +
      '</div>';
    var tile = document.getElementById('fastTile');
    function paintTile() {
      if (!fasting.active) {
        tile.innerHTML = '<div class="big-title" lang="af">Vas</div><div class="script">Fasting</div>';
        return;
      }
      var el = Date.now() - fasting.active.start, goal = fasting.active.goal * HOUR;
      tile.innerHTML = '<div class="mini-ring">' + ringSvg(el / goal, 64, 12) +
        '<span>' + fmtHM(el) + '</span></div><div class="script small">Fasting</div>';
    }
    var ahead = document.getElementById('ahead'), aheadShown = '';
    function paintAhead() {
      var h = aheadHtml(); if (h === aheadShown) return;
      ahead.innerHTML = aheadShown = h;
    }
    ahead.addEventListener('click', function (e) {
      if (!e.target.closest('button')) return;
      var was = load('aheadDone', '');
      save('aheadDone', aheadKey()); paintAhead();
      undoToast('Reminder done', function () { save('aheadDone', was); viewHub(); });
    });
    paintTile(); paintAhead();
    startTick(function () { paintTile(); paintAhead(); });
  }

  function matches(r) {
    if (filters.cat !== 'all' && r.cat !== filters.cat) return false;
    if (filters.methods.length && filters.methods.indexOf(r.method) === -1) return false;
    if (filters.q) {
      var q = norm(filters.q);
      var hay = norm([r.title, r.sub].concat.apply([], r.sections.map(function (s) { return s.items; })).join(' '));
      var words = q.split(/\s+/).filter(Boolean);
      for (var i = 0; i < words.length; i++) if (hay.indexOf(words[i]) === -1) return false;
    }
    return true;
  }

  function viewRecipes() {
    setTop('Kook', true, true);
    app.innerHTML =
      '<input class="search" id="q" type="search" aria-label="Search recipes or ingredients" placeholder="Search recipes or ingredients…" autocomplete="off" value="' + esc(filters.q) + '">' +
      '<div class="pills" id="cats">' + CATS.map(function (c) {
        return '<button class="pill p-' + c.id + (filters.cat === c.id ? ' on' : '') + '" data-cat="' + c.id + '" aria-pressed="' + (filters.cat === c.id) + '">' + c.label + '</button>';
      }).join('') + '</div>' +
      '<div class="pills methods" id="methods">' + METHODS.map(function (m) {
        return '<button class="pill mchip' + (filters.methods.indexOf(m.id) > -1 ? ' on' : '') + '" data-m="' + m.id + '" aria-pressed="' + (filters.methods.indexOf(m.id) > -1) + '"><img src="icons/' + m.id + '.png" alt="">' + m.label + '</button>';
      }).join('') + '</div>' +
      '<a class="btn wide makebtn" href="#/make">What can I make?</a>' +
      '<div class="count" id="count"></div>' +
      '<div class="rlist" id="rlist"></div>';

    var q = document.getElementById('q');
    q.addEventListener('input', function () { filters.q = q.value; save('filters', filters); renderList(); });
    document.getElementById('cats').addEventListener('click', function (e) {
      var b = e.target.closest('[data-cat]'); if (!b) return;
      filters.cat = b.dataset.cat; save('filters', filters);
      this.querySelectorAll('.pill').forEach(function (p) { p.classList.toggle('on', p === b); p.setAttribute('aria-pressed', p === b); });
      renderList();
    });
    document.getElementById('methods').addEventListener('click', function (e) {
      var b = e.target.closest('[data-m]'); if (!b) return;
      var m = b.dataset.m, i = filters.methods.indexOf(m);
      if (i > -1) filters.methods.splice(i, 1); else filters.methods.push(m);
      b.classList.toggle('on', i === -1); b.setAttribute('aria-pressed', i === -1); save('filters', filters);
      renderList();
    });
    renderList();
  }

  function renderList() {
    var list = RECIPES.filter(matches).sort(function (a, b) {
      return (a.title + a.sub).localeCompare(b.title + b.sub);
    });
    document.getElementById('count').textContent = list.length + (list.length === 1 ? ' recipe' : ' recipes');
    document.getElementById('rlist').innerHTML = list.length ? list.map(function (r) {
      return '<a class="card rcard c-' + r.cat + '" href="#/r/' + r.id + '">' + (notes[r.id] ? noteIcon : '') + methodIcon(r.method) + titleHtml(r, 'h2') + '</a>';
    }).join('') : '<div class="empty">No recipes match. Try another search or filter.</div>';
  }

  // ---------- Recipe scaling (½× 1× 2× 3×) ----------
  // Finds amounts in an ingredient line ("2", "1.5", "4,5", "1/2", "1 1/2", "½", "1½") and multiplies them.
  // A number right after "x" (as in "4 x 250 ml") is a pack size, so it is left alone.
  var UNI = { '½': [1, 2], '¼': [1, 4], '¾': [3, 4], '⅓': [1, 3], '⅔': [2, 3], '⅛': [1, 8] };
  var UNI_OUT = { '1/2': '½', '1/4': '¼', '3/4': '¾', '1/3': '⅓', '2/3': '⅔', '1/8': '⅛' };
  var QTY_RE = /(\d+\s+\d+\/\d+|\d+\/\d+|\d*[½¼¾⅓⅔⅛]|\d+(?:[.,]\d+)?)/g;

  function parseQty(s) {
    var m;
    if ((m = s.match(/^(\d+)\s+(\d+)\/(\d+)$/))) return { v: +m[1] + m[2] / m[3], style: 'slash' };
    if ((m = s.match(/^(\d+)\/(\d+)$/))) return { v: m[1] / m[2], style: 'slash' };
    if ((m = s.match(/^(\d*)([½¼¾⅓⅔⅛])$/))) { var f = UNI[m[2]]; return { v: (+m[1] || 0) + f[0] / f[1], style: 'uni' }; }
    if (/[.,]/.test(s)) return { v: parseFloat(s.replace(',', '.')), style: 'dec', comma: s.indexOf(',') >= 0 };
    return { v: +s, style: 'int' };
  }

  function fmtDec(v, comma) {
    var s = String(Math.round(v * 100) / 100);
    return comma ? s.replace('.', ',') : s;
  }

  function fmtQty(v, q, metric) {
    if (Math.abs(v - Math.round(v)) < 0.01) return String(Math.round(v));
    if (q.style === 'int' && (metric || v >= 10)) {
      // Kitchen-friendly rounding for ml/g: 187.5 → 188, 18.75 → 19, 2.75 → 2.8
      v = v >= 100 ? Math.round(v) : v >= 10 ? Math.round(v * 2) / 2 : Math.round(v * 10) / 10;
      return fmtDec(v, q.comma);
    }
    if (q.style === 'dec') return fmtDec(v, q.comma);
    var whole = Math.floor(v), frac = v - whole, best = null;
    [2, 3, 4, 6, 8].forEach(function (d) {
      var n = Math.round(frac * d);
      if (n > 0 && n < d && Math.abs(frac - n / d) < 0.02 && !best) best = [n, d];
    });
    if (!best) return fmtDec(v);
    var fs = best[0] + '/' + best[1];
    if (q.style === 'slash') return (whole ? whole + ' ' : '') + fs;
    return UNI_OUT[fs] ? (whole || '') + UNI_OUT[fs] : (whole ? whole + ' ' : '') + fs;
  }

  // Returns safe HTML for the line, with changed amounts in <b class="amt">.
  function scaleLine(t, k) {
    if (k === 1) return esc(t);
    var src = t.replace(/^half\s+/i, '½ '), out = '', last = 0;
    if (src === t && !/\d|[½¼¾⅓⅔⅛]/.test(t)) return esc(t);
    src.replace(QTY_RE, function (m, _g, at) {
      var before = src.slice(0, at), after = src.slice(at + m.length);
      out += esc(src.slice(last, at)); last = at + m.length;
      if (/\bx\s*$|×\s*$/i.test(before) || /^\d/.test(after)) { out += esc(m); return m; }
      var q = parseQty(m), metric = /^\s*(m?l|g|kg|litre|liter)\b/i.test(after);
      out += '<b class="amt">' + esc(fmtQty(q.v * k, q, metric)) + '</b>';
      return m;
    });
    return out + esc(src.slice(last));
  }
  function scaleText(t, k) {
    var d = document.createElement('div'); d.innerHTML = scaleLine(t, k); return d.textContent;
  }

  function viewRecipe(id) {
    var r = byId[id];
    if (!r) { location.hash = '#/recipes'; return; }
    setTop('', true, true);
    document.title = recipeLabel(r) + ' · Home';
    var ticks = load('ticks:' + id, {});

    var html = '<article class="card rdetail c-' + r.cat + '">' + methodIcon(r.method) + titleHtml(r, 'h1') +
      '<div class="actions">' +
        '<button class="btn primary" id="addList"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>Add to grocery list</button>' +
        '<button class="btn" id="toggleTicked"></button>' +
        '<button class="btn" id="clearDone">Clear ticked</button>' +
        WAKE_BTN +
        '<button class="btn" id="keepOpen"></button>' +
      '</div>';
    var hasIng = r.sections.some(function (s) { return s.type === 'ing'; });
    var scale = (openEntry(id) || {}).k || 1; // starts at 1×, unless the recipe was kept open at another size
    if (hasIng) html += '<div class="scale" id="scaleBar" role="group" aria-label="Recipe size">' +
      '<span class="scale-lbl">Make</span>' +
      [[0.5, '½×'], [1, '1×'], [2, '2×'], [3, '3×']].map(function (o) {
        return '<button class="pill' + (o[0] === scale ? ' on' : '') + '" data-k="' + o[0] + '" aria-pressed="' + (o[0] === scale) + '">' + o[1] + '</button>';
      }).join('') + '</div>';

    r.sections.forEach(function (s, si) {
      html += '<section class="section"><h2>' + esc(s.h) + ':</h2>';
      if (s.type === 'note') {
        html += '<ul class="notes">' + s.items.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>';
      } else {
        var isStep = s.type === 'step';
        html += '<ul class="ticklist' + (isStep ? ' steps' : '') + '">' + s.items.map(function (t, ii) {
          var key = si + '.' + ii, done = !!ticks[key];
          return '<li data-k="' + key + '" class="' + (done ? 'done' : '') + '">' +
            tickHtml(key, done, isStep ? ii + 1 : '') + '<span class="txt" id="x-' + key + '"' + (s.type === 'ing' ? ' data-t="' + esc(t) + '"' : '') + '>' + esc(t) + '</span></li>';
        }).join('') + '</ul>';
      }
      html += '</section>';
    });
    html += '<section class="section"><h2>My Notes:</h2>' +
      '<textarea class="notes-box" id="noteBox" aria-label="My notes" placeholder="Your own tips, changes or reminders for this recipe…">' + esc(notes[id] || '') + '</textarea>' +
      '<div class="saved" id="savedMsg"></div></section>';
    html += '<div class="hint">Tap an ingredient or step to tick it off.</div></article>';
    app.innerHTML = html;

    var noteBox = document.getElementById('noteBox'), savedMsg = document.getElementById('savedMsg'), noteT;
    noteBox.addEventListener('input', function () {
      var v = noteBox.value;
      if (v.trim()) notes[id] = v; else delete notes[id];
      save('notes', notes);
      savedMsg.textContent = 'Saved';
      clearTimeout(noteT); noteT = setTimeout(function () { savedMsg.textContent = ''; }, 1500);
    });

    var recipeEl = app.querySelector('.rdetail'), tickedBtn = document.getElementById('toggleTicked');
    function paintRecipe() { tickedBtn.textContent = tickedLabel(hideRecipe, paintTicked(recipeEl, '.section', hideRecipe)); }
    paintRecipe();
    tickedBtn.addEventListener('click', function () {
      hideRecipe = !hideRecipe; save('recipeHideTicked', hideRecipe); paintRecipe();
    });
    app.querySelectorAll('.ticklist').forEach(function (ul) {
      var isStep = ul.classList.contains('steps');
      ul.addEventListener('click', function (e) {
        var li = e.target.closest('li[data-k]'); if (!li) return;
        var k = li.dataset.k, done = !ticks[k];
        if (done) ticks[k] = 1; else delete ticks[k];
        save('ticks:' + id, ticks);
        setTick(li, done, isStep ? +k.split('.')[1] + 1 : '');
        setTimeout(paintRecipe, 250); // a moment to see the tick before it hides
      });
    });
    // Only removes the ticks; the ingredients and steps always stay.
    document.getElementById('clearDone').addEventListener('click', function () {
      if (!Object.keys(ticks).length) { toast('Nothing is ticked'); return; }
      save('ticks:' + id, {}); viewRecipe(id);
      undoToast('Ticks cleared', function () { save('ticks:' + id, ticks); viewRecipe(id); });
    });
    function paintScale() {
      app.querySelectorAll('.txt[data-t]').forEach(function (el) { el.innerHTML = scaleLine(el.dataset.t, scale); });
    }
    if (scale !== 1) paintScale();
    var scaleBar = document.getElementById('scaleBar');
    if (scaleBar) scaleBar.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-k]'); if (!b) return;
      scale = +b.dataset.k;
      scaleBar.querySelectorAll('button').forEach(function (x) {
        x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b);
      });
      paintScale();
      var o = openEntry(id);
      if (o) { o.k = scale; save('openRecipes', openRecipes); }
    });
    document.getElementById('addList').addEventListener('click', function () { openAddSheet(r, scale); });

    var keepBtn = document.getElementById('keepOpen');
    function paintKeep() {
      var on = !!openEntry(id);
      keepBtn.classList.toggle('on', on);
      keepBtn.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18"><path d="M7 3h10v18l-5-4-5 4z" fill="' + (on ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>' +
        (on ? 'Recipe stays open' : 'Keep recipe open');
    }
    paintKeep();
    keepBtn.addEventListener('click', function () {
      if (openEntry(id)) openRecipes = openRecipes.filter(function (o) { return o.id !== id; });
      else {
        openRecipes.push({ id: id, y: window.scrollY, k: scale });
        if (openRecipes.length === 1) toast('Now keep another recipe open to page between them');
      }
      save('openRecipes', openRecipes); paintKeep(); paintOpenBar();
    });

    wireWakeBtn();
  }

  // ---------- Paging between open recipes ----------
  // Recipes marked "Keep recipe open" get a tab at the bottom. Each keeps its place and size.
  var openBar = document.getElementById('openBar'), openBarKey = '', shownRecipe = null, lastY = 0;
  function openEntry(id) { return openRecipes.filter(function (o) { return o.id === id; })[0]; }
  function paintOpenBar() {
    var show = openRecipes.length > 0 && /^(#\/?|#\/(recipes|r\/.+))?$/.test(location.hash);
    var cur = (currentRecipe() || {}).id, key = openRecipes.map(function (o) { return o.id; }).join('|');
    openBar.hidden = !show;
    document.body.classList.toggle('hasopen', show);
    if (key !== openBarKey) {
      openBarKey = key;
      openBar.innerHTML = openRecipes.map(function (o) {
        var r = byId[o.id];
        return '<a class="otab c-' + r.cat + '" href="#/r/' + r.id + '" data-id="' + r.id + '"><b>' + esc(r.title) + '</b>' + (r.sub ? ' <span>' + esc(r.sub) + '</span>' : '') + '</a>';
      }).join('');
    }
    openBar.querySelectorAll('.otab').forEach(function (a) {
      if (a.dataset.id !== cur) { a.removeAttribute('aria-current'); return; }
      a.setAttribute('aria-current', 'page');
      if (show) openBar.scrollLeft = a.offsetLeft - (openBar.clientWidth - a.offsetWidth) / 2;
    });
  }
  // Remembers how far down the recipe on screen is, also for when the phone closes the app.
  function rememberPlace() {
    var o = shownRecipe && openEntry(shownRecipe);
    if (o && o.y !== lastY) { o.y = lastY; save('openRecipes', openRecipes); }
  }
  // From one recipe to another the page is replaced, so Back doesn't step through every switch.
  function showOpen(id) { location.replace('#/r/' + id); }
  openBar.addEventListener('click', function (e) {
    var a = e.target.closest('.otab');
    if (!a || !currentRecipe() || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    if (a.dataset.id !== currentRecipe().id) showOpen(a.dataset.id);
  });
  window.addEventListener('scroll', function () { lastY = window.scrollY; }, { passive: true });
  window.addEventListener('pagehide', rememberPlace);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') rememberPlace(); });
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; // route() sets the position itself

  // Swipe left or right on an open recipe for the next or previous one. The screen edges are left
  // alone (that is the iPhone's own Back swipe), and so are typing, zooming and scrolling.
  var swipe = null;
  app.addEventListener('touchstart', function (e) {
    var t = e.touches[0], zoomed = window.visualViewport && window.visualViewport.scale > 1.05;
    swipe = null;
    if (e.touches.length > 1 || zoomed || openRecipes.length < 2 || !openEntry(shownRecipe)) return;
    if (t.clientX < 30 || t.clientX > window.innerWidth - 30 || e.target.closest('textarea')) return;
    swipe = { x: t.clientX, y: t.clientY, at: Date.now() };
  }, { passive: true });
  app.addEventListener('touchcancel', function () { swipe = null; });
  app.addEventListener('touchend', function (e) {
    var s = swipe; swipe = null;
    if (!s || e.touches.length) return;
    var t = e.changedTouches[0], dx = t.clientX - s.x, dy = t.clientY - s.y;
    if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 2 || Date.now() - s.at > 700) return;
    var n = openRecipes.length, i = openRecipes.indexOf(openEntry(shownRecipe));
    showOpen(openRecipes[(i + (dx < 0 ? 1 : n - 1)) % n].id);
  });

  // Keep-screen-on button: used on recipes, the grocery list and To Do lists.
  var WAKE_BTN = wakeSupported ? '<button class="btn" id="wakeBtn"></button>' : '';
  function wireWakeBtn() {
    var wakeBtn = document.getElementById('wakeBtn');
    if (!wakeBtn) return;
    var paint = function () {
      wakeBtn.classList.toggle('on', keepAwake);
      wakeBtn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18"><circle cx="12" cy="12" r="4" fill="currentColor"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' +
        (keepAwake ? 'Screen stays on' : 'Keep screen on');
    };
    paint();
    wakeBtn.addEventListener('click', function () {
      keepAwake = !keepAwake; save('keepAwake', keepAwake); paint();
      if (keepAwake) { wakeWanted = true; requestWake(); } else releaseWake();
    });
    if (keepAwake) { wakeWanted = true; if (!wakeLock) requestWake(); }
  }

  function openAddSheet(r, k) {
    var items = [];
    r.sections.forEach(function (s) {
      if (s.type === 'ing') s.items.forEach(function (t) { items.push(k && k !== 1 ? scaleText(t, k) : t); });
    });
    var bg = openSheet('Add to grocery list',
      '<h2>Add to grocery list</h2><p>Untick anything you already have.</p>' +
      '<ul class="ticklist">' + items.map(function (t, i) {
        return '<li data-i="' + i + '" class="chosen">' + tickHtml('add' + i, true) + '<span class="txt" id="x-add' + i + '">' + esc(t) + '</span></li>';
      }).join('') + '</ul>' +
      '<div class="row"><button class="btn" id="sCancel">Cancel</button><button class="btn primary" id="sAdd"></button></div>');

    var chosen = items.map(function () { return true; });
    var addBtn = bg.querySelector('#sAdd');
    function paint() {
      var n = chosen.filter(Boolean).length;
      addBtn.textContent = 'Add ' + n + (n === 1 ? ' item' : ' items');
      addBtn.disabled = n === 0;
    }
    bg.querySelectorAll('li').forEach(function (li) {
      li.addEventListener('click', function () {
        var i = +li.dataset.i; chosen[i] = !chosen[i];
        li.classList.toggle('chosen', chosen[i]);
        var tick = li.querySelector('.tick');
        tick.textContent = chosen[i] ? '✓' : '';
        tick.setAttribute('aria-checked', chosen[i]);
        paint();
      });
    });
    paint();
    function close() { bg.close(); }
    bg.querySelector('#sCancel').addEventListener('click', close);
    addBtn.addEventListener('click', function () {
      var label = r.title + (r.sub ? ' ' + r.sub : '');
      var existing = {};
      grocery.forEach(function (g) { if (!g.done) existing[g.recipe + '|' + g.text] = 1; });
      var added = 0;
      items.forEach(function (t, i) {
        if (chosen[i] && !existing[label + '|' + t]) {
          grocery.push({ id: uid(), text: t, recipe: label, done: false }); added++;
        }
      });
      save('grocery', grocery); updateCartBadge(); close();
      toast(added ? added + ' added to grocery list' : 'Already on your list');
    });
  }

  function groceryText() {
    var groups = {}, order = [];
    grocery.forEach(function (g) {
      if (g.done) return;
      var k = g.recipe || 'Other';
      if (!groups[k]) { groups[k] = []; order.push(k); }
      groups[k].push(g.text);
    });
    if (!order.length) return '';
    return '🛒 Grocery list\n' + order.map(function (k) {
      var rr = RECIPES.filter(function (x) { return recipeLabel(x) === k; })[0];
      var n = rr ? plannedTimes(rr.id) : 0;
      return '\n*' + k + (n > 1 ? ' ×' + n : '') + '*\n' + groups[k].map(function (t) { return '• ' + t; }).join('\n');
    }).join('\n');
  }

  // Undo for the grocery list: restores the old list in its old order, plus anything added since.
  function putBack(prev) {
    var had = {};
    prev.forEach(function (g) { had[g.id] = 1; });
    grocery = prev.concat(grocery.filter(function (g) { return !had[g.id]; }));
    save('grocery', grocery); updateCartBadge(); viewList();
  }

  function viewList() {
    setTop('Lys', true, false);
    var groups = {}, order = [];
    grocery.forEach(function (g) {
      var k = g.recipe || 'Other';
      if (!groups[k]) { groups[k] = []; order.push(k); }
      groups[k].push(g);
    });
    var canShare = !!navigator.share;
    var html =
      '<form class="addrow" id="addForm"><input id="newItem" aria-label="Add an item" placeholder="Add an item…" autocomplete="off"><button class="btn primary" type="submit">Add</button></form>' +
      '<div class="gactions">' +
        '<button class="btn wa" id="waBtn"><svg viewBox="0 0 24 24" width="18" height="18"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.3.8 3.2.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.5-.3z"/></svg>Send on WhatsApp</button>' +
        (canShare ? '<button class="btn" id="shareBtn">Share…</button>' : '') +
        '<button class="btn" id="copyBtn">Copy</button>' +
        '<button class="btn" id="toggleTicked"></button>' +
        '<button class="btn" id="clearDone">Clear ticked</button>' +
        '<button class="btn" id="clearAll">Clear all</button>' +
        WAKE_BTN +
      '</div>';
    if (grocery.length) html += '<div class="viewtoggle"><span class="slottoggle">' +
      '<button data-view="0" aria-pressed="' + !groceryCombined + '" class="' + (groceryCombined ? '' : 'on') + '">By meal</button>' +
      '<button data-view="1" aria-pressed="' + !!groceryCombined + '" class="' + (groceryCombined ? 'on' : '') + '">Combine A–Z</button></span></div>';
    if (!grocery.length) {
      html += '<div class="empty">Your list is empty.<br>Open a recipe and tap “Add to grocery list”.</div>';
    } else if (groceryCombined) {
      var all = grocery.slice().sort(function (a, b) {
        return (a.done - b.done) || itemSortKey(a.text).localeCompare(itemSortKey(b.text)) || a.text.localeCompare(b.text);
      });
      html += '<div class="glist"><div class="card group c-stuff"><ul class="ticklist">' + all.map(function (g) {
        return '<li data-id="' + g.id + '" class="' + (g.done ? 'done' : '') + '">' + tickHtml(g.id, g.done) +
          '<span class="txt" id="x-' + g.id + '">' + esc(g.text) + (g.todo ? ' <span class="shopmark">📋</span>' : '') + ' <small class="from">· ' + esc(g.recipe || 'Other') + '</small></span>' +
          '<button class="listbtn" data-tolist="' + g.id + '" aria-label="Send ' + esc(g.text) + ' to a to-do list">' + LIST_SVG + '</button>' +
          '<button class="del" data-del="' + g.id + '" aria-label="Remove ' + esc(g.text) + '">×</button></li>';
      }).join('') + '</ul></div></div>';
    } else {
      html += '<div class="glist">' + order.map(function (k) {
        var r = RECIPES.filter(function (x) { return (x.title + (x.sub ? ' ' + x.sub : '')) === k; })[0];
        var times = r ? plannedTimes(r.id) : 0;
        return '<div class="card group c-' + (r ? r.cat : 'stuff') + '"><div class="ghead"><h2>' + esc(k) +
          (times > 1 ? ' <span class="times">×' + times + '</span>' : '') + '</h2>' +
          '<button class="del gdel" data-group="' + esc(k) + '" aria-label="Remove all items for ' + esc(k) + '">×</button></div><ul class="ticklist">' +
          groups[k].map(function (g) {
            return '<li data-id="' + g.id + '" class="' + (g.done ? 'done' : '') + '">' + tickHtml(g.id, g.done) + '<span class="txt" id="x-' + g.id + '">' + esc(g.text) + (g.todo ? ' <span class="shopmark">📋</span>' : '') + '</span>' +
              '<button class="listbtn" data-tolist="' + g.id + '" aria-label="Send ' + esc(g.text) + ' to a to-do list">' + LIST_SVG + '</button>' +
              '<button class="del" data-del="' + g.id + '" aria-label="Remove ' + esc(g.text) + '">×</button></li>';
          }).join('') + '</ul></div>';
      }).join('') + '</div>';
    }
    if (grocery.length) html += '<div class="empty" id="allTicked" hidden>Everything is ticked! 🎉</div>';
    app.innerHTML = html;
    wireWakeBtn();

    var tickedBtn = document.getElementById('toggleTicked'), allTicked = document.getElementById('allTicked');
    var listEl = app.querySelector('.glist') || app;
    function paintGrocery() {
      var n = paintTicked(listEl, '.group', hideGrocery);
      tickedBtn.textContent = tickedLabel(hideGrocery, n);
      if (allTicked) allTicked.hidden = !(hideGrocery && !listEl.querySelector('.group:not(.allticked)'));
    }
    paintGrocery();
    tickedBtn.addEventListener('click', function () {
      hideGrocery = !hideGrocery; save('groceryHideTicked', hideGrocery); paintGrocery();
    });

    onMultiPaste(document.getElementById('newItem'), function (items) {
      items.forEach(function (t) { grocery.push({ id: uid(), text: t, recipe: 'Other', done: false }); });
      save('grocery', grocery); updateCartBadge(); viewList();
      toast(items.length + ' items added');
    });
    document.getElementById('addForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var inp = document.getElementById('newItem'), t = inp.value.trim();
      if (!t) return;
      grocery.push({ id: uid(), text: t, recipe: 'Other', done: false });
      save('grocery', grocery); updateCartBadge(); viewList();
      document.getElementById('newItem').focus();
    });
    var vt = app.querySelector('.viewtoggle');
    if (vt) vt.addEventListener('click', function (e) {
      var b = e.target.closest('[data-view]'); if (!b) return;
      groceryCombined = b.dataset.view === '1'; save('groceryCombined', groceryCombined); viewList();
    });
    var gl = app.querySelector('.glist');
    if (gl) gl.addEventListener('click', function (e) {
      var tl = e.target.closest('[data-tolist]');
      if (tl) {
        var gi = grocery.filter(function (x) { return x.id === tl.dataset.tolist; })[0];
        if (gi) openToListMenu(gi, viewList);
        return;
      }
      var gdel = e.target.closest('[data-group]');
      if (gdel) {
        var key = gdel.dataset.group, prev = grocery.slice();
        grocery = grocery.filter(function (g) { return (g.recipe || 'Other') !== key; });
        save('grocery', grocery); updateCartBadge(); viewList();
        undoToast('“' + key + '” removed', function () { putBack(prev); });
        return;
      }
      var del = e.target.closest('[data-del]');
      if (del) {
        var before = grocery.slice();
        grocery = grocery.filter(function (g) { return g.id !== del.dataset.del; });
        save('grocery', grocery); updateCartBadge(); viewList();
        undoToast('Item removed', function () { putBack(before); });
        return;
      }
      var li = e.target.closest('li[data-id]'); if (!li) return;
      var g = grocery.filter(function (x) { return x.id === li.dataset.id; })[0]; if (!g) return;
      g.done = !g.done; save('grocery', grocery); updateCartBadge();
      setTick(li, g.done);
      setTimeout(paintGrocery, 250); // a moment to see the tick before it hides
    });
    document.getElementById('waBtn').addEventListener('click', function () {
      var t = groceryText(); if (!t) { toast('Nothing left to buy'); return; }
      window.location.href = 'https://wa.me/?text=' + encodeURIComponent(t);
    });
    if (canShare) document.getElementById('shareBtn').addEventListener('click', function () {
      var t = groceryText(); if (!t) { toast('Nothing left to buy'); return; }
      navigator.share({ text: t }).catch(function () {});
    });
    document.getElementById('copyBtn').addEventListener('click', function () {
      var t = groceryText(); if (!t) { toast('Nothing left to buy'); return; }
      copyText(t).then(function () { toast('List copied'); }, function () { toast('Could not copy'); });
    });
    document.getElementById('clearDone').addEventListener('click', function () {
      if (!grocery.some(function (g) { return g.done; })) { toast('Nothing is ticked'); return; }
      var prev = grocery.slice();
      grocery = grocery.filter(function (g) { return !g.done; });
      save('grocery', grocery); updateCartBadge(); viewList();
      undoToast('Ticked items cleared', function () { putBack(prev); });
    });
    document.getElementById('clearAll').addEventListener('click', function () {
      if (!grocery.length) return;
      var prev = grocery.slice();
      grocery = []; save('grocery', grocery); updateCartBadge(); viewList();
      // Undo instead of a confirm dialog
      undoToast('List cleared', function () { putBack(prev); });
    });
  }

  function copyText(t) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t);
    return new Promise(function (res, rej) {
      var ta = document.createElement('textarea');
      ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy') ? res() : rej(); } catch (e) { rej(e); }
      ta.remove();
    });
  }

  // ---------- Fasting ----------
  var HOUR = 3600000;
  var PLANS = [
    { h: 13, label: '13:11' }, { h: 16, label: '16:8' }, { h: 18, label: '18:6' },
    { h: 20, label: '20:4' }, { h: 24, label: '24h' }
  ];
  function planLabel(h) {
    for (var i = 0; i < PLANS.length; i++) if (PLANS[i].h === h) return PLANS[i].label;
    var m = Math.round(h * 60);
    return Math.floor(m / 60) + 'h' + (m % 60 ? ' ' + pad2(m % 60) + 'm' : '');
  }
  function fromLocalInput(v) { var t = v ? new Date(v).getTime() : NaN; return isNaN(t) ? null : t; }
  function startTick(fn) {
    stopTick();
    tickTimer = setInterval(fn, 1000);
  }
  function stopTick() { if (tickTimer) { clearInterval(tickTimer); tickTimer = null; } }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function fmtHM(ms) {
    ms = Math.max(0, ms);
    var m = Math.floor(ms / 60000);
    return Math.floor(m / 60) + ':' + pad2(m % 60);
  }
  function fmtHMS(ms) {
    ms = Math.max(0, ms);
    var s = Math.floor(ms / 1000);
    return Math.floor(s / 3600) + ':' + pad2(Math.floor(s / 60) % 60) + ':' + pad2(s % 60);
  }
  function fmtDur(ms) {
    var m = Math.round(Math.max(0, ms) / 60000), h = Math.floor(m / 60);
    return h + 'h ' + pad2(m % 60) + 'm';
  }
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function fmtTime(ms) { var d = new Date(ms); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }
  function fmtWhen(ms) {
    var d = new Date(ms), today = new Date(), y = new Date(Date.now() - 86400000);
    var day = d.toDateString() === today.toDateString() ? 'Today' :
      d.toDateString() === y.toDateString() ? 'Yesterday' :
      DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()];
    return day + ' ' + fmtTime(ms);
  }
  function toLocalInput(ms) {
    var d = new Date(ms);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + 'T' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function ringSvg(frac, size, stroke) {
    var r = (size - stroke) / 2, c = 2 * Math.PI * r;
    var f = Math.max(0, Math.min(1, frac || 0));
    var done = frac >= 1;
    return '<svg class="ring" viewBox="0 0 ' + size + ' ' + size + '" width="' + size + '" height="' + size + '">' +
      '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="rgba(0,0,0,0.09)" stroke-width="' + stroke + '"/>' +
      '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="' + (done ? 'var(--teal)' : 'var(--slate)') + '" stroke-width="' + stroke + '"' +
      ' stroke-linecap="' + (f > 0.94 ? 'butt' : 'round') + '" stroke-dasharray="' + c.toFixed(2) + '" stroke-dashoffset="' + (c * (1 - f)).toFixed(2) + '"' +
      ' transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')"/></svg>';
  }
  function saveFasting() { save('fasting', fasting); }
  function fastStats() {
    var h = fasting.history.slice().sort(function (a, b) { return b.end - a.end; });
    var recent = h.slice(0, 7);
    var avg = recent.length ? recent.reduce(function (t, x) { return t + (x.end - x.start); }, 0) / recent.length : 0;
    var met = {};
    h.forEach(function (x) { if (x.end - x.start >= x.goal * HOUR) met[new Date(x.end).toDateString()] = 1; });
    var streak = 0, d = new Date();
    if (!met[d.toDateString()]) d.setDate(d.getDate() - 1);
    while (met[d.toDateString()]) { streak++; d.setDate(d.getDate() - 1); }
    var reached = h.filter(function (x) { return x.end - x.start >= x.goal * HOUR; }).length;
    return { list: h, avg: avg, nAvg: recent.length, streak: streak, reached: reached };
  }

  function viewFast() {
    if (!hasRunning()) releaseWake();
    setTop('Vas', true, true);
    var a = fasting.active;
    var st = fastStats();
    var html = '<div class="card panel c-nommies fastcard">';
    if (!a) {
      html += '<h2>Choose your plan</h2><p>Hours fasting : hours eating</p>' +
        '<div class="plans">' + PLANS.map(function (p) {
          return '<button class="pill' + (fasting.plan === p.h ? ' on' : '') + '" aria-pressed="' + (fasting.plan === p.h) + '" data-plan="' + p.h + '">' + p.label + '</button>';
        }).join('') + '</div>' +
        '<div class="bigring">' + ringSvg(0, 200, 28) + '<div class="ringtxt"><b>0:00:00</b><span>Goal ' + fasting.plan + 'h</span></div></div>' +
        '<button class="btn primary bigbtn" id="startFast">Start fast</button>';
    } else {
      var goalEnd = a.start + a.goal * HOUR;
      html += '<h2>' + planLabel(a.goal) + ' fast</h2>' +
        '<div class="plans" id="activePlans">' + PLANS.map(function (p) {
          return '<button class="pill' + (a.goal === p.h ? ' on' : '') + '" aria-pressed="' + (a.goal === p.h) + '" data-plan="' + p.h + '">' + p.label + '</button>';
        }).join('') + '</div>' +
        '<div class="bigring" id="bigRing"></div>' +
        '<div class="fastmeta">' +
          '<button id="editStartBtn"><span>Started ✎</span><b>' + fmtWhen(a.start) + '</b></button>' +
          '<button id="editGoalBtn"><span>Goal ✎</span><b>' + fmtWhen(goalEnd) + '</b></button>' +
        '</div>' +
        '<div class="editstart" id="editRow" hidden><label id="editLabel" for="timeInput"></label><input type="datetime-local" id="timeInput">' +
        '<button class="btn" id="saveTime">Save</button></div>' +
        '<button class="btn primary bigbtn" id="stopFast">End fast</button>' +
        '<div class="fastlinks"><span></span><button class="linkbtn" id="cancelFast">Cancel without saving</button></div>';
    }
    html += '</div>';

    html += '<div class="card panel c-meals"><h2>History</h2>';
    if (!st.list.length) {
      html += '<p>Your finished fasts will show here.</p>';
    } else {
      html += '<div class="fstats">' +
        '<div><b>' + st.streak + '</b><span>day streak</span></div>' +
        '<div><b>' + fmtDur(st.avg) + '</b><span>average (last ' + st.nAvg + ')</span></div>' +
        '<div><b>' + st.reached + '/' + st.list.length + '</b><span>goals reached</span></div>' +
        '</div><ul class="flog">' + st.list.slice(0, 30).map(function (x) {
          var dur = x.end - x.start, ok = dur >= x.goal * HOUR;
          return '<li><div class="frow"><span class="fok' + (ok ? ' yes' : '') + '">' + (ok ? '✓' : '') + '</span>' +
            '<button class="fwhen" data-edit="' + x.start + '">' + fmtWhen(x.start) + ' ✎<small>' + planLabel(x.goal) + ' · ended ' + fmtWhen(x.end) + '</small></button>' +
            '<b>' + fmtDur(dur) + '</b><button class="del" data-start="' + x.start + '" aria-label="Delete the fast of ' + fmtWhen(x.start) + '">×</button></div>' +
            '<div class="hedit" hidden><label>Started<input type="datetime-local" class="hs" value="' + toLocalInput(x.start) + '"></label>' +
            '<label>Ended<input type="datetime-local" class="he" value="' + toLocalInput(x.end) + '"></label>' +
            '<button class="btn" data-save="' + x.start + '">Save</button></div></li>';
        }).join('') + '</ul>';
    }
    html += '</div>';
    app.innerHTML = html;

    if (!a) {
      app.querySelector('.plans').addEventListener('click', function (e) {
        var b = e.target.closest('[data-plan]'); if (!b) return;
        fasting.plan = +b.dataset.plan; saveFasting(); viewFast();
      });
      document.getElementById('startFast').addEventListener('click', function () {
        fasting.active = { start: Date.now(), goal: fasting.plan }; saveFasting(); viewFast();
        toast('Fast started. You can close the app.');
      });
      stopTick();
    } else {
      var ringEl = document.getElementById('bigRing');
      var paint = function () {
        var el = Date.now() - a.start, goal = a.goal * HOUR, left = goal - el;
        ringEl.innerHTML = ringSvg(el / goal, 200, 28) + '<div class="ringtxt"><b>' + fmtHMS(el) + '</b><span>' +
          (left > 0 ? fmtHM(left) + ' to go' : 'Goal reached! +' + fmtHM(-left)) + '</span></div>';
      };
      paint(); startTick(paint);
      document.getElementById('stopFast').addEventListener('click', function () {
        var end = Date.now();
        if (end - a.start >= 60000) fasting.history.push({ start: a.start, end: end, goal: a.goal });
        fasting.active = null; saveFasting();
        toast(end - a.start >= a.goal * HOUR ? 'Well done! Fast saved.' : 'Fast saved.');
        viewFast();
      });
      document.getElementById('cancelFast').addEventListener('click', function () {
        var prev = fasting.active;
        fasting.active = null; saveFasting(); viewFast();
        undoToast('Fast cancelled', function () { fasting.active = prev; saveFasting(); viewFast(); });
      });
      document.getElementById('activePlans').addEventListener('click', function (e) {
        var b = e.target.closest('[data-plan]'); if (!b) return;
        var h = +b.dataset.plan;
        if (h === fasting.active.goal) return;
        fasting.active.goal = h; saveFasting(); viewFast();
        toast('Goal changed to ' + planLabel(h) + ' · ends ' + fmtWhen(fasting.active.start + h * HOUR));
      });
      var editing = null, row = document.getElementById('editRow'), inp = document.getElementById('timeInput');
      var openEdit = function (which) {
        if (editing === which && !row.hidden) { row.hidden = true; editing = null; return; }
        editing = which; row.hidden = false;
        document.getElementById('editLabel').textContent = which === 'start' ? 'Started at' : 'Goal at';
        inp.value = toLocalInput(which === 'start' ? a.start : a.start + a.goal * HOUR);
        inp.removeAttribute('max');
        if (which === 'start') inp.max = toLocalInput(Date.now());
      };
      document.getElementById('editStartBtn').addEventListener('click', function () { openEdit('start'); });
      document.getElementById('editGoalBtn').addEventListener('click', function () { openEdit('goal'); });
      document.getElementById('saveTime').addEventListener('click', function () {
        var t = fromLocalInput(inp.value);
        if (t === null) { toast('Pick a date and time'); return; }
        if (editing === 'start') {
          if (t > Date.now()) { toast('Start time can’t be in the future'); return; }
          fasting.active.start = t;
          toast('Start time updated · ends ' + fmtWhen(t + a.goal * HOUR));
        } else {
          if (t - a.start < 60000) { toast('Goal must be after the start time'); return; }
          fasting.active.goal = Math.round((t - a.start) / 60000) / 60;
          toast('Goal time updated');
        }
        saveFasting(); viewFast();
      });
    }
    var log = app.querySelector('.flog');
    if (log) log.addEventListener('click', function (e) {
      var ed = e.target.closest('[data-edit]');
      if (ed) { var box = ed.closest('li').querySelector('.hedit'); box.hidden = !box.hidden; return; }
      var sv = e.target.closest('[data-save]');
      if (sv) {
        var li = sv.closest('li');
        var ns = fromLocalInput(li.querySelector('.hs').value), ne = fromLocalInput(li.querySelector('.he').value);
        if (ns === null || ne === null) { toast('Pick both dates and times'); return; }
        if (ne - ns < 60000) { toast('End must be after the start'); return; }
        if (ne > Date.now()) { toast('End time can’t be in the future'); return; }
        var key = +sv.dataset.save;
        fasting.history.forEach(function (x) { if (x.start === key) { x.start = ns; x.end = ne; } });
        saveFasting(); viewFast(); toast('Fast updated');
        return;
      }
      var b = e.target.closest('[data-start]'); if (!b) return;
      var s0 = +b.dataset.start;
      var removed = fasting.history.filter(function (x) { return x.start === s0; });
      fasting.history = fasting.history.filter(function (x) { return x.start !== s0; });
      saveFasting(); viewFast();
      undoToast('Fast deleted', function () {
        fasting.history = fasting.history.concat(removed); saveFasting(); viewFast();
      });
    });
  }

  // Turn pasted multi-line text (e.g. a list copied from WhatsApp) into separate items.
  function splitPasted(text) {
    var lines = String(text).replace(/\r/g, '').split('\n');
    // Skip a header line like "🛒 Grocery list" or "✅ Huis" followed by a blank line
    if (lines.length > 2 && /^\s*(🛒|✅)/.test(lines[0]) && !lines[1].trim()) lines = lines.slice(2);
    return lines.map(function (l) {
      l = l.trim();
      if (/^\*[^*]+\*$/.test(l)) return '';               // a *bold* line on its own is a heading
      l = l.replace(/^(?:[-*•·◦▪▫‣⁃–—>]|\[[ xX✓]?\]|[☐☑☒✅✔✓□■▢⬜]|\d{1,3}[.)]|\(\d{1,3}\))\s*/, '');
      l = l.replace(/^[*_~]+(.*?)[*_~]+$/, '$1').trim();   // WhatsApp *bold* / _italic_
      return l;
    }).filter(function (l) { return l.length > 0; });
  }
  function onMultiPaste(input, addMany) {
    input.addEventListener('paste', function (e) {
      var t = (e.clipboardData || window.clipboardData);
      t = t && t.getData('text');
      if (!t || !/\n/.test(t.trim())) return;   // single line: normal paste
      e.preventDefault();
      var items = splitPasted(t);
      if (items.length) addMany(items);
    });
  }

  // ---------- To Do lists ----------
  function saveTodos() { save('todos', todos); }
  function todoLeft(list) {
    var lists = list ? [list] : todos.lists, n = 0;
    lists.forEach(function (l) { l.items.forEach(function (i) { if (!i.done) n++; }); });
    return n;
  }
  function todoLeftLabel() { var n = todoLeft(); return n ? n + ' to do' : 'To Do'; }
  function findList(id) { return todos.lists.filter(function (l) { return l.id === id; })[0]; }
  function todoText(l) {
    var open = l.items.filter(function (i) { return !i.done; });
    if (!open.length) return '';
    return '✅ ' + l.name + '\n\n' + open.map(function (i) { return '• ' + i.text; }).join('\n');
  }

  var CART_SVG = '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M3 4h2l2.2 10.2a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 2-1.5L20.5 8H6.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9.5" cy="19.5" r="1.4" fill="currentColor"/><circle cx="17" cy="19.5" r="1.4" fill="currentColor"/></svg>';

  // Copy or move a to-do item to the grocery list, under "From <list name>".
  function openShopMenu(l, it, done) {
    var bg = openSheet('Send to grocery list',
      '<h2>' + esc(it.text) + '</h2><p>Send to your grocery list:</p>' +
      '<div class="shopopts">' +
        '<button class="btn" id="shCopy"><b>Copy to shopping</b><small>Stays on “' + esc(l.name) + '” with a 🛒 mark, so you can still pack it.</small></button>' +
        '<button class="btn" id="shMove"><b>Move to shopping</b><small>Taken off “' + esc(l.name) + '”, so you can buy it later.</small></button>' +
      '</div><div class="row"><button class="btn" id="shCancel">Cancel</button></div>');
    function close() { bg.close(); }
    bg.querySelector('#shCancel').addEventListener('click', close);
    var group = 'From ' + l.name;
    function addToGrocery() {
      var exists = grocery.some(function (g) { return !g.done && g.recipe === group && g.text === it.text; });
      if (exists) return null;
      var g = { id: uid(), text: it.text, recipe: group, done: false };
      grocery.push(g); save('grocery', grocery); updateCartBadge();
      return g;
    }
    function removeGrocery(g) {
      if (!g) return;
      grocery = grocery.filter(function (x) { return x.id !== g.id; }); save('grocery', grocery); updateCartBadge();
    }
    bg.querySelector('#shCopy').addEventListener('click', function () {
      close();
      var hadMark = !!it.shop, g = addToGrocery();
      it.shop = true; saveTodos(); done();
      undoToast(g ? 'Copied to grocery list' : 'Already on grocery list', function () {
        removeGrocery(g); it.shop = hadMark; saveTodos(); done();
      });
    });
    bg.querySelector('#shMove').addEventListener('click', function () {
      close();
      var idx = l.items.indexOf(it), g = addToGrocery();
      if (idx > -1) l.items.splice(idx, 1);
      saveTodos(); done();
      undoToast('Moved to grocery list', function () {
        removeGrocery(g); if (idx > -1) l.items.splice(idx, 0, it); saveTodos(); done();
      });
    });
  }

  var LIST_SVG = '<svg viewBox="0 0 24 24" width="18" height="18"><rect x="5" y="4" width="14" height="17" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M9 4.5V3h6v1.5M8.5 10h7M8.5 14h7M8.5 18h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';

  // Copy or move a grocery item to a To Do list of your choice.
  function openToListMenu(g, done) {
    var lastList = load('lastToList', null);
    var chosen = findList(lastList) ? lastList : (todos.lists[0] && todos.lists[0].id);
    var bg = openSheet('Send to a to-do list',
      '<h2>' + esc(g.text) + '</h2><p>Which list?</p>' +
      '<div class="pickl" id="pickL">' + todos.lists.map(function (l) {
        return '<button class="pill' + (l.id === chosen ? ' on' : '') + '" aria-pressed="' + (l.id === chosen) + '" data-l="' + esc(l.id) + '">' + esc(l.name) + '</button>';
      }).join('') + '<button class="pill" data-new="1" aria-pressed="' + !chosen + '">+ New list</button></div>' +
      '<div class="editstart" id="newLRow" hidden><input id="newLName" aria-label="New list name" placeholder="New list name…"></div>' +
      '<div class="shopopts">' +
        '<button class="btn" id="tlCopy"><b>Copy to list</b><small>Stays on the grocery list with a 📋 mark.</small></button>' +
        '<button class="btn" id="tlMove"><b>Move to list</b><small>Taken off the grocery list.</small></button>' +
      '</div><div class="row"><button class="btn" id="tlCancel">Cancel</button></div>');
    var newMode = !chosen;
    if (newMode) { bg.querySelector('#newLRow').hidden = false; bg.querySelector('[data-new]').classList.add('on'); }
    function close() { bg.close(); }
    bg.querySelector('#tlCancel').addEventListener('click', close);
    bg.querySelector('#pickL').addEventListener('click', function (e) {
      var b = e.target.closest('.pill'); if (!b) return;
      bg.querySelectorAll('#pickL .pill').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
      newMode = !!b.dataset.new; chosen = b.dataset.l || null;
      bg.querySelector('#newLRow').hidden = !newMode;
      if (newMode) bg.querySelector('#newLName').focus();
    });
    function target() {
      if (!newMode) return { list: findList(chosen), created: false };
      var name = bg.querySelector('#newLName').value.trim();
      if (!name) { toast('Type a name for the new list'); return null; }
      var l = { id: uid(), name: name, items: [] };
      todos.lists.push(l);
      return { list: l, created: true };
    }
    function go(move) {
      var t = target(); if (!t || !t.list) return;
      close();
      var l = t.list;
      save('lastToList', l.id);
      var it = l.items.filter(function (x) { return !x.done && x.text === g.text; })[0];
      var added = null;
      if (!it) { added = { id: uid(), text: g.text, done: false }; l.items.push(added); }
      saveTodos();
      var gIdx = grocery.indexOf(g), hadMark = !!g.todo;
      if (move) { if (gIdx > -1) grocery.splice(gIdx, 1); }
      else g.todo = true;
      save('grocery', grocery); updateCartBadge(); done();
      undoToast((move ? 'Moved to “' : 'Copied to “') + l.name + '”', function () {
        if (added) l.items = l.items.filter(function (x) { return x !== added; });
        if (t.created) todos.lists = todos.lists.filter(function (x) { return x !== l; });
        saveTodos();
        if (move) { if (gIdx > -1) grocery.splice(gIdx, 0, g); } else g.todo = hadMark;
        save('grocery', grocery); updateCartBadge(); done();
      });
    }
    bg.querySelector('#tlCopy').addEventListener('click', function () { go(false); });
    bg.querySelector('#tlMove').addEventListener('click', function () { go(true); });
  }

  function viewTodoLists() {
    setTop('Doen', true, true);
    var html = '<div class="tlists">' + todos.lists.map(function (l) {
      var n = todoLeft(l);
      return '<a class="card tlist c-meals" href="#/todo/' + encodeURIComponent(l.id) + '"><span class="tname">' + esc(l.name) + '</span>' +
        '<span class="tcount">' + (n ? n + ' to do' : (l.items.length ? 'All done ✓' : 'Empty')) + '</span></a>';
    }).join('') + '</div>' +
      '<form class="addrow" id="newListForm"><input id="newListName" aria-label="New list name" placeholder="New list name…" autocomplete="off"><button class="btn primary" type="submit">Add list</button></form>';
    app.innerHTML = html;
    document.getElementById('newListForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var name = document.getElementById('newListName').value.trim();
      if (!name) return;
      var l = { id: uid(), name: name, items: [] };
      todos.lists.push(l); saveTodos();
      location.hash = '#/todo/' + encodeURIComponent(l.id);
    });
  }

  function viewTodo(id) {
    var l = findList(id);
    if (!l) { location.hash = '#/todo'; return; }
    setTop('Doen', true, true);
    var open = l.items.filter(function (i) { return !i.done; });
    var done = l.items.filter(function (i) { return i.done; });
    function itemHtml(i) {
      return '<li data-id="' + i.id + '" class="' + (i.done ? 'done' : '') + '">' + tickHtml(i.id, i.done) +
        '<span class="txt" id="x-' + i.id + '">' + esc(i.text) + (i.shop ? ' <span class="shopmark" title="On the grocery list">🛒</span>' : '') + '</span>' +
        '<button class="shopbtn" data-shop="' + i.id + '" aria-label="Send ' + esc(i.text) + ' to grocery list">' + CART_SVG + '</button>' +
        '<button class="del" data-del="' + i.id + '" aria-label="Remove ' + esc(i.text) + '">×</button></li>';
    }
    // Same order as the grocery list: add row, buttons, then the items.
    var html = '<form class="addrow" id="addItem"><input id="itemText" aria-label="Add something to do" placeholder="Add something to do…" autocomplete="off"><button class="btn primary" type="submit">Add</button></form>' +
      '<div class="gactions">' +
        '<button class="btn wa" id="waBtn"><svg viewBox="0 0 24 24" width="18" height="18"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2z"/></svg>Send on WhatsApp</button>' +
        '<button class="btn" id="copyBtn">Copy</button>' +
        '<button class="btn" id="toggleTicked">' + tickedLabel(!showDone, done.length) + '</button>' +
        '<button class="btn" id="clearDone">Clear ticked</button>' +
        '<button class="btn" id="deleteList">Delete list</button>' +
        WAKE_BTN +
      '</div>' +
      '<div class="card panel c-meals todocard">' +
      '<div class="thead"><h2 class="ttitle" id="ttitle">' + esc(l.name) + '</h2><button class="linkbtn" id="renameBtn">Rename</button></div>' +
      '<div class="editstart" id="renameRow" hidden><input id="renameInput" aria-label="List name" value="' + esc(l.name) + '"><button class="btn" id="renameSave">Save</button></div>' +
      (open.length ? '<ul class="ticklist" id="openList">' + open.map(itemHtml).join('') + '</ul>' :
        '<div class="empty small">' + (l.items.length ? 'All done! 🎉' : 'Nothing here yet.') + '</div>') +
      (done.length && showDone ? '<ul class="ticklist" id="doneList">' + done.map(itemHtml).join('') + '</ul>' : '') +
      '</div>';
    app.innerHTML = html;
    wireWakeBtn();

    onMultiPaste(document.getElementById('itemText'), function (items) {
      items.forEach(function (t) { l.items.push({ id: uid(), text: t, done: false }); });
      saveTodos(); viewTodo(id);
      toast(items.length + ' items added');
    });
    document.getElementById('addItem').addEventListener('submit', function (e) {
      e.preventDefault();
      var t = document.getElementById('itemText').value.trim(); if (!t) return;
      l.items.push({ id: uid(), text: t, done: false }); saveTodos(); viewTodo(id);
      document.getElementById('itemText').focus();
    });
    app.querySelector('.todocard').addEventListener('click', function (e) {
      var sb = e.target.closest('[data-shop]');
      if (sb) {
        var it0 = l.items.filter(function (x) { return x.id === sb.dataset.shop; })[0];
        if (it0) openShopMenu(l, it0, function () { viewTodo(id); });
        return;
      }
      var del = e.target.closest('[data-del]');
      if (del) {
        var idx = -1;
        l.items.forEach(function (x, k) { if (x.id === del.dataset.del) idx = k; });
        if (idx < 0) return;
        var removed = l.items.splice(idx, 1)[0]; saveTodos(); viewTodo(id);
        undoToast('Item removed', function () { l.items.splice(idx, 0, removed); saveTodos(); viewTodo(id); });
        return;
      }
      var li = e.target.closest('li[data-id]'); if (!li) return;
      var it = l.items.filter(function (x) { return x.id === li.dataset.id; })[0]; if (!it) return;
      it.done = !it.done; saveTodos();
      setTick(li, it.done);
      setTimeout(function () { viewTodo(id); }, 250);
    });
    document.getElementById('toggleTicked').addEventListener('click', function () { showDone = !showDone; save('todoShowDone', showDone); viewTodo(id); });
    document.getElementById('clearDone').addEventListener('click', function () {
      if (!l.items.some(function (x) { return x.done; })) { toast('Nothing is ticked'); return; }
      var prev = l.items.slice();
      l.items = l.items.filter(function (x) { return !x.done; }); saveTodos(); viewTodo(id);
      undoToast('Ticked items cleared', function () { l.items = prev; saveTodos(); viewTodo(id); });
    });
    document.getElementById('renameBtn').addEventListener('click', function () {
      var r = document.getElementById('renameRow'); r.hidden = !r.hidden;
      if (!r.hidden) document.getElementById('renameInput').focus();
    });
    document.getElementById('renameSave').addEventListener('click', function () {
      var v = document.getElementById('renameInput').value.trim(); if (!v) return;
      l.name = v; saveTodos(); viewTodo(id); toast('List renamed');
    });
    document.getElementById('waBtn').addEventListener('click', function () {
      var t = todoText(l); if (!t) { toast('Nothing left to do'); return; }
      window.location.href = 'https://wa.me/?text=' + encodeURIComponent(t);
    });
    document.getElementById('copyBtn').addEventListener('click', function () {
      var t = todoText(l); if (!t) { toast('Nothing left to do'); return; }
      copyText(t).then(function () { toast('List copied'); }, function () { toast('Could not copy'); });
    });
    document.getElementById('deleteList').addEventListener('click', function () {
      var idx = todos.lists.indexOf(l);
      todos.lists.splice(idx, 1); saveTodos();
      location.hash = '#/todo';
      setTimeout(function () {
        undoToast('“' + l.name + '” deleted', function () {
          todos.lists.splice(idx, 0, l); saveTodos(); location.hash = '#/todo/' + encodeURIComponent(l.id);
        });
      }, 50);
    });
  }

  // ---------- Meal planner ----------
  var WEEKDAY = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  function ymd(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function parseYmd(k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function mondayOf(d) {
    var m = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    m.setDate(m.getDate() - ((m.getDay() + 6) % 7));
    return m;
  }
  function addDays(d, n) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; }
  function recipeLabel(r) { return r.title + (r.sub ? ' ' + r.sub : ''); }
  function mealName(m) {
    if (!m) return '';
    if (m.recipe && byId[m.recipe]) return recipeLabel(byId[m.recipe]);
    if (m.left && byId[m.left]) return byId[m.left].title + ' leftovers';
    return m.text || '';
  }
  var SLOTS = { breakfast: 'Breakfast', lunch: 'Lunch', supper: 'Supper' };
  function slotOf(date) {
    var wd = (date.getDay() + 6) % 7; // 0 = Monday
    return plan.sat[ymd(date)] || (wd === 6 ? 'lunch' : 'supper');
  }
  function savePlan() { save('plan', plan); }
  // How many times a recipe is planned from the start of this week onwards (for the ×2 label).
  function plannedTimes(rid) {
    var from = ymd(mondayOf(new Date())), n = 0;
    Object.keys(plan.days).forEach(function (k) { if (k >= from && dishesOf(plan.days[k]).indexOf(rid) > -1) n++; });
    return n;
  }
  // Sort key for "Combine A–Z": ignore leading amounts and units so "2 eggs" sits next to "3 eggs".
  var UNIT_RE = /^(?:[\d\s.,/½¼¾⅓⅔+±~\-–x()]+|(?:ml|l|litres?|g|grams?|kg|cups?|koppies?|k|e|t|tlp|etlp|tbsp|tbspn|tsp|tablespoons?|teaspoons?|eetlepels?|teelepels?|pakkies?|packets?|blik|cans?|snye|slices?|blokkies?|knippie|pinch(?: of)?|handful|bietjie|n|'n|a|large|small|groot|klein)\b\.?\s*)+/i;
  function itemSortKey(t) { return norm(String(t).replace(UNIT_RE, '')).trim() || norm(t); }
  function prunePlan() {
    var cutoff = ymd(addDays(mondayOf(new Date()), -28));
    var changed = false;
    Object.keys(plan.days).forEach(function (k) { if (k < cutoff) { delete plan.days[k]; changed = true; } });
    Object.keys(plan.sat).forEach(function (k) { if (k < cutoff) { delete plan.sat[k]; changed = true; } });
    if (changed) savePlan();
  }
  prunePlan();
  function planTileLabel() {
    var today = new Date(), m = plan.days[ymd(today)];
    if (!m) return 'Meal Plan';
    // Only the recipe's title, not its subtitle ("Lamb, Gammon & Sides"), so it fits on one line.
    var name = m.recipe && byId[m.recipe] ? byId[m.recipe].title : mealName(m);
    if (m.name) name = m.name; // a saved plan, like Christmas Lunch
    return ({ breakfast: 'Breakfast: ', lunch: 'Lunch: ' }[slotOf(today)] || 'Tonight: ') + name;
  }
  function ingredientsOf(r) {
    var items = [];
    r.sections.forEach(function (s) { if (s.type === 'ing') s.items.forEach(function (t) { items.push(t); }); });
    return items;
  }
  // An ingredient for a double batch. Lines without an amount ("Pasta") get a (×2) instead.
  function doubleText(t) { var d = scaleText(t, 2); return d === t ? t + ' (×2)' : d; }
  // skip: ingredients to leave out because they were unticked when the meal was planned.
  // batch: 2 for a double batch. Items on the list for a single batch are changed to double.
  // fresh: ticked items were bought for an earlier meal, so they don't count as on the list.
  function addRecipeToGrocery(r, skip, batch, fresh) {
    var label = recipeLabel(r), n = 0;
    function find(t, done) {
      return grocery.filter(function (g) { return g.recipe === label && g.text === t && !!g.done === done; })[0];
    }
    function has(t) { return find(t, false) || (!fresh && find(t, true)); }
    ingredientsOf(r).forEach(function (t) {
      if (skip && skip.indexOf(t) > -1) return;
      var dbl = doubleText(t), single;
      if (has(dbl)) return;
      if (batch === 2) {
        if (!fresh && find(t, true)) return;
        single = find(t, false);
        if (single) { single.text = dbl; n++; return; }
      } else if (has(t)) return;
      grocery.push({ id: uid(), text: batch === 2 ? dbl : t, recipe: label, done: false }); n++;
    });
    return n;
  }
  function removeRecipeFromGrocery(r) {
    // Removes the meal's items that are not ticked yet. Ticked (already bought) items stay.
    var label = recipeLabel(r), before = grocery.length;
    grocery = grocery.filter(function (g) { return !(g.recipe === label && !g.done); });
    return before - grocery.length;
  }
  function recipeOnGrocery(r) {
    var label = recipeLabel(r);
    return grocery.some(function (g) { return g.recipe === label; });
  }

  // ---------- What can I make? ----------
  // Shows the app what's in the fridge: tick the ingredients you have, and it lists the recipes
  // you can make now, or with only 1 or 2 things missing.
  // Each ingredient line is matched to the ingredients below, first match first, so the more
  // specific names ("sesame oil", "coconut milk") must come before the general ones ("oil", "milk").
  // A line that matches nothing becomes its own ingredient under Other.
  var AISLES = [
    { id: 'meat', label: 'Meat & fish' },
    { id: 'veg', label: 'Veg & fruit' },
    { id: 'dairy', label: 'Dairy & eggs' },
    { id: 'baking', label: 'Baking' },
    { id: 'pantry', label: 'Tins, jars & dry goods' },
    { id: 'spice', label: 'Spices & herbs' },
    { id: 'other', label: 'Other' }
  ];
  // [id, name, aisle, pattern]. Aisle 'always' means always there, so it never needs a tick.
  var FOODS = [
    ['stock', 'Stock cubes', 'pantry', /((chicken|beef|vegetable) )?stock( cubes?)?/],
    ['onion-soup', 'Brown onion soup powder', 'pantry', /onion soup/],
    ['coconut-milk', 'Coconut milk', 'pantry', /coconut (milk|cream)(\/cream)?/],
    ['coconut-oil', 'Coconut oil', 'pantry', /coconut oil/],
    ['sesame-oil', 'Sesame oil', 'pantry', /sesame oil/],
    ['sesame-seeds', 'Sesame seeds', 'pantry', /sesame seeds?/],
    ['chili-oil', 'Chili oil', 'pantry', /chil+i oil/],
    ['chili-paste', 'Chili paste', 'pantry', /chil+i paste/],
    ['chili-flakes', 'Chili flakes', 'spice', /chil+i flakes/],
    ['rice-vinegar', 'Rice vinegar', 'pantry', /rice (wine )?vinegar/],
    ['vinegar', 'Vinegar', 'pantry', /vinegar|asyn/],
    ['garlic-powder', 'Garlic powder', 'spice', /garlic powder|knoffelpoeier/],
    ['garlic', 'Garlic', 'veg', /(garlic|knoffel\w*)( cloves?)?|cloves (of )?garlic/],
    ['seasoning', 'Lemon & herb seasoning', 'spice', /zesty lemon[\w &]*seasoning|\bseasoning\b/],
    ['green-onion', 'Spring onions', 'veg', /(green|spring) onions?/],
    ['red-pepper', 'Red pepper', 'veg', /(red|green|yellow|bell) pepper|soetrissie/],
    ['brown-sugar', 'Brown sugar', 'baking', /brown sugar|bruinsuiker/],
    ['sour-cream', 'Sour cream', 'dairy', /sour cream|suurroom/],
    ['parmesan', 'Parmesan', 'dairy', /parmesan( cheese)?/],
    ['chicken', 'Chicken', 'meat', /\bchicken\b|\bhoender\b/],
    ['ham', 'Ham', 'meat', /\bham\b/],
    ['mince', 'Mince', 'meat', /\bmince\b|maalvleis/],
    ['bangers', 'Pork bangers', 'meat', /bangers?|sausages?|wors\b/],
    ['bacon', 'Bacon', 'meat', /\bspek\b|\bbacon\b/],
    ['gammon', 'Gammon', 'meat', /gammon/],
    ['lamb', 'Leg of lamb', 'meat', /leg of lamb|\blamb\b/],
    ['liver', 'Liver', 'meat', /\bliver\b|\blewer\b/],
    ['kob', 'Kob or white fish', 'meat', /\bkob\b|fish fillets?/],
    ['mussels', 'Mussels', 'meat', /mussels?|mossels?/],
    ['onion', 'Onions', 'veg', /\bonions?\b|\buie?\b|\bshallots?\b/],
    ['celery', 'Celery', 'veg', /celery|seldery/],
    ['carrot', 'Carrots', 'veg', /carrots?|wortels?/],
    ['potato', 'Potatoes', 'veg', /potato(es)?|aartappels?/],
    ['cabbage', 'Cabbage', 'veg', /cabbage|\bkool\b/],
    ['butternut', 'Butternut', 'veg', /butternut/],
    ['broccoli', 'Broccoli', 'veg', /broccoli/],
    ['cauliflower', 'Cauliflower', 'veg', /cauliflower|blomkool\w*/],
    ['spinach', 'Spinach', 'veg', /spinach|spinasie/],
    ['green-beans', 'Green beans', 'veg', /green beans|groenbone/],
    ['ginger', 'Ginger', 'veg', /ginger|gemmer/],
    ['lemon', 'Lemons', 'veg', /lemons?|suurlemoen\w*/],
    ['apple', 'Apples', 'veg', /\bapples?\b|\bappels?\b/],
    ['banana', 'Bananas', 'veg', /piesang\w*|bananas?/],
    ['blueberries', 'Blueberries', 'veg', /blueberr(y|ies)/],
    ['parsley', 'Parsley', 'spice', /parsley|pietersielie/],
    ['cilantro', 'Coriander leaves', 'spice', /cilantro|dhania/],
    ['thyme', 'Thyme', 'spice', /thyme|tiemie/],
    ['rosemary', 'Rosemary', 'spice', /rosemary|roosmaryn/],
    ['cloves', 'Ground cloves', 'spice', /cloves|naeltjies/],
    ['coriander', 'Ground coriander', 'spice', /coriander( seeds?)?/],
    ['cinnamon', 'Cinnamon', 'spice', /cinnamon|kaneel/],
    ['nutmeg', 'Nutmeg', 'spice', /nutmeg|neutmuskaat/],
    ['cumin', 'Cumin', 'spice', /cumin|komyn/],
    ['paprika', 'Paprika', 'spice', /paprika/],
    ['aromat', 'Aromat', 'spice', /aromat/],
    ['egg', 'Eggs', 'dairy', /\beggs?\b|\beiers?\b/],
    ['milk', 'Milk', 'dairy', /\bmilk\b|\bmelk\b/],
    ['margarine', 'Margarine', 'dairy', /margarien|margarine/],
    ['butter', 'Butter', 'dairy', /butter|botter/],
    ['cream', 'Cream', 'dairy', /\bcream\b|\broom\b/],
    ['yoghurt', 'Yoghurt', 'dairy', /yogh?urt|jogurt/],
    ['cheese', 'Cheese', 'dairy', /cheese|kaas/],
    ['maizena', 'Maizena', 'baking', /maizena|corn ?flour|cornstarch/],
    ['flour', 'Flour', 'baking', /flour|meelblom|koekmeel|\bmeel\b/],
    ['baking-powder', 'Baking powder', 'baking', /baking powder|bakpoeier/],
    ['bicarb', 'Bicarb (koeksoda)', 'baking', /koeksoda|bicarb\w*|baking soda/],
    ['yeast', 'Yeast', 'baking', /yeast|\bgis\b/],
    ['vanilla', 'Vanilla', 'baking', /vanilla/],
    ['cocoa', 'Cocoa', 'baking', /cacao|cocoa|kakao/],
    ['choc-chips', 'Chocolate chips', 'baking', /chocolate chips/],
    ['poppy-seeds', 'Poppy seeds', 'baking', /poppy seeds?/],
    ['oats', 'Oats', 'baking', /hawermout|\boats\b/],
    ['syrup', 'Golden syrup', 'baking', /stroop|syrup/],
    ['tennis', 'Tennis biscuits', 'baking', /biscuits/],
    ['sugar', 'Sugar', 'baking', /sugar|suiker/],
    ['kombucha', 'Kombucha starter', 'other', /kombucha|scoby/],
    ['tea', 'Black tea', 'pantry', /\btea\b|teabags/],
    ['white-wine', 'White wine', 'pantry', /white wine|witwyn/],
    ['red-wine', 'Red wine', 'pantry', /red wine|rooiwyn/],
    ['chutney', 'Chutney or redcurrant jelly', 'pantry', /chutney|redcurrant jelly/],
    ['soy-sauce', 'Soy sauce', 'pantry', /soya? sauce|sojasous/],
    ['mustard', 'Mustard', 'pantry', /mustard|mosterd/],
    ['mayo', 'Mayonnaise', 'pantry', /mayonnaise|\bmayo\b/],
    ['pesto', 'Basil pesto', 'pantry', /pesto/],
    ['cranberries', 'Dried cranberries', 'pantry', /cranberr(y|ies)/],
    ['seeds', 'Seeds or nuts', 'pantry', /\bsade\b|\bseeds\b|\bnuts\b|neute/],
    ['rice', 'Rice', 'pantry', /\brice\b|\brys\b/],
    ['pasta', 'Pasta', 'pantry', /pasta/],
    ['bread', 'Bread', 'pantry', /bread|\w*brood\b/],
    ['salt', 'Salt', 'always', /\bsalt\b|\bsout\b/],
    ['pepper', 'Pepper', 'always', /\bpep+er(corns)?\b/],
    ['oil', 'Oil', 'always', /olive oil|olyfolie|\boil\b|\bolie\b/],
    ['water', 'Water', 'always', /\bwater\b/]
  ].map(function (f) { return { id: f[0], name: f[1], aisle: f[2], re: new RegExp(f[3].source, 'g') }; });
  var foodById = {};
  FOODS.forEach(function (f) { foodById[f.id] = f; });

  // The ingredients one line needs: a list of needs, and each need is a list of foods where any one will do.
  // "sour cream (OR Greek yoghurt) or milk" is one need with three choices; "Salt & black pepper" is two needs.
  // Optional lines need nothing. So does a line that is left over from another dish ("juices left in the tin").
  function lineNeeds(t) {
    var s = norm(t).replace(/\([^)]*\b(unless|nie|not)\b[^)]*\)/g, ' '); // "(NIE MARGARIEN NIE)" isn't an ingredient
    if (/\boptional\b|\bopsioneel\b|left in the/.test(s)) return [];
    var found = [];
    FOODS.forEach(function (f) {
      s = s.replace(f.re, function () { if (found.indexOf(f.id) < 0) found.push(f.id); return ' '; });
    });
    if (!found.length) {
      var name = String(t).replace(/\([^)]*\)/g, '').split(',')[0].replace(UNIT_RE, '').trim() || String(t);
      var id = 'x:' + norm(name);
      if (!foodById[id]) foodById[id] = { id: id, name: name.charAt(0).toUpperCase() + name.slice(1), aisle: 'other' };
      found.push(id);
    }
    if (/\bor\b|\bof\b|\//.test(norm(t)) && found.length > 1) return [found];
    return found.map(function (id) { return [id]; });
  }
  // For each recipe: its needs, each with the line it came from (that line goes on the grocery list).
  var makeNeeds = {};
  RECIPES.forEach(function (r) {
    var needs = [];
    ingredientsOf(r).forEach(function (t) {
      lineNeeds(t).forEach(function (opts) {
        if (opts.some(function (id) { return foodById[id].aisle === 'always'; })) return;
        var key = opts.slice().sort().join('|');
        if (!needs.some(function (n) { return n.key === key; })) needs.push({ key: key, opts: opts, line: t });
      });
    });
    makeNeeds[r.id] = needs;
  });
  var makeHave = load('makeHave', []);
  makeHave = (Array.isArray(makeHave) ? makeHave : []).filter(function (id) { return foodById[id]; });
  var MAKE_MISS = 2; // recipes missing more than this many things are left out

  // Recipes in order: ready to make first, then by fewest missing, then by most ingredients.
  function makeResults() {
    var have = {};
    makeHave.forEach(function (id) { have[id] = 1; });
    return RECIPES.map(function (r) {
      var miss = makeNeeds[r.id].filter(function (n) { return !n.opts.some(function (id) { return have[id]; }); });
      return { r: r, miss: miss, n: makeNeeds[r.id].length };
    }).filter(function (x) { return x.n && x.miss.length <= MAKE_MISS; }).sort(function (a, b) {
      return (a.miss.length - b.miss.length) || (b.n - a.n) || recipeLabel(a.r).localeCompare(recipeLabel(b.r));
    });
  }
  function makeFoods() {
    var used = {};
    RECIPES.forEach(function (r) { makeNeeds[r.id].forEach(function (n) { n.opts.forEach(function (id) { used[id] = 1; }); }); });
    return Object.keys(used).map(function (id) { return foodById[id]; })
      .sort(function (a, b) { return a.name.localeCompare(b.name); });
  }
  function missText(miss) {
    return miss.map(function (n) {
      return n.opts.map(function (id) { return foodById[id].name; }).join(' or ');
    }).join(', ');
  }

  var makeTab = makeHave.length ? 'make' : 'have'; // coming back later opens on the results
  function viewMake() {
    setTop('Kook', true, true);
    if (!makeHave.length) makeTab = 'have';
    var foods = makeFoods();
    app.innerHTML =
      '<h2 class="make-h">What can I make?</h2>' +
      '<div class="viewtoggle"><span class="slottoggle" id="makeTabs">' +
        '<button data-tab="have"></button><button data-tab="make"></button></span></div>' +
      '<div id="makeHave">' +
        '<input class="search" id="makeQ" type="search" aria-label="Search ingredients" placeholder="Search ingredients…" autocomplete="off">' +
        '<div class="gactions"><button class="btn" id="makeClear">Clear</button></div>' +
        '<p class="hint make-hint">Salt, pepper, oil and water are always there, so they aren’t listed.</p>' +
        '<div class="glist" id="makeFoods">' + AISLES.map(function (a) {
          var list = foods.filter(function (f) { return f.aisle === a.id; });
          if (!list.length) return '';
          return '<div class="card group c-stuff" data-aisle="' + a.id + '"><h2>' + esc(a.label) + '</h2><ul class="ticklist">' +
            list.map(function (f) {
              var on = makeHave.indexOf(f.id) > -1, fid = 'f-' + f.id.replace(/[^a-z0-9-]/g, '_');
              return '<li data-food="' + esc(f.id) + '" data-name="' + esc(norm(f.name)) + '" class="' + (on ? 'done' : '') + '">' +
                tickHtml(fid, on) + '<span class="txt" id="x-' + fid + '">' + esc(f.name) + '</span></li>';
            }).join('') + '</ul></div>';
        }).join('') + '</div>' +
        '<div class="empty" id="makeNone" hidden>No ingredient matches.</div>' +
      '</div>' +
      '<div id="makeList"></div>';

    var tabs = document.getElementById('makeTabs');
    function paint() {
      var res = makeResults(), ready = res.filter(function (x) { return !x.miss.length; }), almost = res.filter(function (x) { return x.miss.length; });
      tabs.children[0].textContent = 'What I have' + (makeHave.length ? ' (' + makeHave.length + ')' : '');
      tabs.children[1].textContent = 'What I can make' + (res.length ? ' (' + res.length + ')' : '');
      [].forEach.call(tabs.children, function (b) {
        var on = b.dataset.tab === makeTab; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
      });
      document.getElementById('makeHave').hidden = makeTab !== 'have';
      var out = document.getElementById('makeList');
      out.hidden = makeTab !== 'make';
      if (makeTab !== 'make') return;
      function card(x) {
        return '<div class="card rcard makecard c-' + x.r.cat + '"><a class="makelink" href="#/r/' + x.r.id + '">' + methodIcon(x.r.method) + titleHtml(x.r, 'h3') +
          (x.miss.length ? '<span class="missing">Missing: ' + esc(missText(x.miss)) + '</span>' : '') + '</a>' +
          (x.miss.length ? '<button class="btn" data-addmiss="' + x.r.id + '">Add missing to shopping</button>' : '') + '</div>';
      }
      out.innerHTML = !makeHave.length ? '<div class="empty">Tick what you have first.</div>' :
        (ready.length ? '<h2 class="make-sec">Ready to make</h2><div class="rlist">' + ready.map(card).join('') + '</div>' : '') +
        (almost.length ? '<h2 class="make-sec">Almost</h2><div class="rlist">' + almost.map(card).join('') + '</div>' : '') +
        (res.length ? '' : '<div class="empty">Nothing yet. Every recipe needs 3 or more things you didn’t tick.</div>');
    }
    tabs.addEventListener('click', function (e) {
      var b = e.target.closest('[data-tab]'); if (!b) return;
      makeTab = b.dataset.tab; paint(); window.scrollTo(0, 0);
    });
    var q = document.getElementById('makeQ'), listEl = document.getElementById('makeFoods');
    q.addEventListener('input', function () {
      var words = norm(q.value).split(/\s+/).filter(Boolean), any = false;
      listEl.querySelectorAll('.group').forEach(function (g) {
        var left = 0;
        g.querySelectorAll('li').forEach(function (li) {
          var ok = words.every(function (w) { return li.dataset.name.indexOf(w) > -1; });
          li.hidden = !ok; if (ok) left++;
        });
        g.hidden = !left; if (left) any = true;
      });
      document.getElementById('makeNone').hidden = any;
    });
    listEl.addEventListener('click', function (e) {
      var li = e.target.closest('li[data-food]'); if (!li) return;
      var id = li.dataset.food, i = makeHave.indexOf(id);
      if (i > -1) makeHave.splice(i, 1); else makeHave.push(id);
      save('makeHave', makeHave); setTick(li, i < 0); paint();
    });
    document.getElementById('makeClear').addEventListener('click', function () {
      if (!makeHave.length) { toast('Nothing is ticked'); return; }
      var prev = makeHave.slice();
      makeHave = []; save('makeHave', makeHave); viewMake();
      undoToast('Ticks cleared', function () { makeHave = prev; save('makeHave', makeHave); viewMake(); });
    });
    document.getElementById('makeList').addEventListener('click', function (e) {
      var b = e.target.closest('[data-addmiss]'); if (!b) return;
      var r = byId[b.dataset.addmiss], label = recipeLabel(r), x = makeResults().filter(function (y) { return y.r === r; })[0], added = 0;
      if (!x) return;
      x.miss.forEach(function (n) {
        if (grocery.some(function (g) { return !g.done && g.recipe === label && g.text === n.line; })) return;
        grocery.push({ id: uid(), text: n.line, recipe: label, done: false }); added++; // also stops a line going on twice
      });
      save('grocery', grocery); updateCartBadge();
      toast(added ? added + ' added to grocery list' : 'Already on your list');
    });
    paint();
  }

  // ---------- Eet: fasting and mussel tides ----------
  // On the day the running fast ends, show when, and when to start cooking a recipe planned for then.
  var COOK_MIN = 30; // for recipes without a cooking time
  function fastLine(k, date, m) {
    if (!fasting.active) return '';
    var end = fasting.active.start + fasting.active.goal * HOUR;
    if (ymd(new Date(end)) !== k) return '';
    var h = new Date(end).getHours(), slot = slotOf(date), extra = '';
    var hours = { breakfast: [5, 10], lunch: [10, 15], supper: [16, 24] }[slot];
    if (m && m.recipe && byId[m.recipe] && h >= hours[0] && h < hours[1]) {
      var cook = end - (byId[m.recipe].mins || COOK_MIN) * 60000;
      extra = Date.now() >= cook ? '<b>Time to start cooking</b>' : 'Start cooking <b>' + fmtTime(cook) + '</b>';
    } else if (h >= hours[1]) extra = 'After ' + slot;
    return '<a class="fastline" href="#/fast"><span>' + (Date.now() < end ? 'Fast ends' : 'Fast goal reached') + ' <b>' + fmtTime(end) + '</b></span><span>' + extra + '</span></a>';
  }

  // Mussel ideas are part of Holiday mode, so they stop after the last day of the holiday.
  // mussels: { on: true, no: { 'YYYY-MM-DD': 1 } }
  var MUSSELS = 'mussels-white-wine';
  var mussels = load('musselIdeas', null);
  if (!mussels || typeof mussels !== 'object') mussels = { on: true, no: {} };
  if (!mussels.no) mussels.no = {};
  var tides = null;       // { at, spot, lows, place } or { at, spot, error }
  var tidesLoading = false;
  var planShown = '';     // Monday of the week on screen
  // Work week or Holiday. holiday: { from: 'YYYY-MM-DD', until: 'YYYY-MM-DD' }, or empty for Work week.
  var holiday = load('holiday', null);
  if (!holiday || typeof holiday !== 'object') {
    // Mussel ideas used to have their own last day at the coast. That becomes the holiday.
    holiday = mussels.on && mussels.until >= ymd(new Date()) ? { from: ymd(new Date()), until: mussels.until } : {};
    save('holiday', holiday);
  }
  function isHoliday(k) { return !!holiday.until && k >= holiday.from && k <= holiday.until; }
  function onHoliday() { return isHoliday(ymd(new Date())); }
  function saveMussels() { save('musselIdeas', mussels); }
  function musselsOn() { return !!mussels.on && onHoliday(); }
  function spotName() { var s = load('visSpot', null); return s ? s.name : ''; }
  function loadMusselTides() {
    if (!musselsOn() || tidesLoading) return;
    var spot = spotName(), age = tides ? Date.now() - tides.at : 0;
    if (tides && tides.spot === spot && age < (tides.error ? 60000 : 3 * HOUR)) return;
    tidesLoading = true;
    function finish(t) {
      t.at = Date.now(); t.spot = spot; tides = t; tidesLoading = false;
      if (app.dataset.view === 'plan' && !mealDrag) viewPlan(planShown);
    }
    loadVis().then(function () { return window.HomeMussels({ load: load, save: save }); }).then(finish, function (why) {
      finish({ error: typeof why === 'string' ? why : 'forecast' });
    });
  }
  // The lowest tide of the week that isn't marked unsafe, is over in time for the meal, and falls on an open day.
  function musselIdea(mon) {
    if (!musselsOn() || !tides || !tides.lows) return null;
    var best = null, i, k;
    for (i = 0; i < 7; i++) {
      k = plan.days[ymd(addDays(mon, i))];
      if (k && k.recipe === MUSSELS) return null; // one mussel meal a week is enough
    }
    var from = ymd(mon), to = ymd(addDays(mon, 6));
    tides.lows.forEach(function (low) {
      var d = new Date(low.at), day = ymd(d), end = new Date(low.to);
      if (day < from || day > to || day > holiday.until || plan.days[day] || mussels.no[day]) return;
      if (low.at < Date.now() || low.unsafe || low.guess || low.wave == null || low.wind == null || low.gust == null) return;
      if (end.getHours() + end.getMinutes() / 60 > { breakfast: 8, lunch: 12, supper: 18 }[slotOf(d)]) return;
      if (!best || low.h < best.low.h) best = { day: day, low: low };
    });
    return best;
  }
  function ideaHtml(low) {
    return '<div class="ideabox"><b>🦪 Mussels?</b><p>Low tide ' + fmtTime(low.at) + ' at ' + esc(tides.place.name) + ' · swell ' + low.wave.toFixed(1) + ' m</p>' +
      '<div class="idearow"><button class="btn primary" data-idea="yes">Plan it</button><button class="btn" data-idea="no">No thanks</button></div></div>';
  }
  // A planned mussel day keeps showing its picking time, and says so if the forecast turns bad.
  function tideLine(k, m) {
    if (!m || m.recipe !== MUSSELS || !musselsOn() || !tides || !tides.lows) return '';
    var lows = tides.lows.filter(function (l) { return ymd(new Date(l.at)) === k; }).sort(function (a, b) { return a.h - b.h; });
    if (!lows.length) return '';
    var ok = lows.filter(function (l) { return !l.unsafe; })[0];
    if (!ok) return '<div class="tideline bad">The forecast now looks unsafe for picking. Rather choose another day.</div>';
    return '<div class="tideline">Pick <b>' + fmtTime(ok.from) + '–' + fmtTime(ok.to) + '</b> at ' + esc(tides.place.name) + (ok.guess ? ' (swell not known yet)' : '') + '</div>';
  }
  function musselFooter() {
    var on = musselsOn(), note = '';
    if (on) {
      var why = tides && tides.error;
      note = tidesLoading ? 'Checking the tides…' :
        why === 'far' ? 'You’re too far from the coast for mussel ideas right now.' :
        why === 'location' ? 'Couldn’t find where you are. Allow location, or pick a spot in <a href="#/vis">Vis</a>.' :
        why ? 'Couldn’t get the tides. Check your internet and open this page again.' :
        tides && tides.place ? 'Tides for ' + esc(tides.place.name) + (tides.place.manual ? ', picked in Vis' : ', the spot nearest to you') + '.' : '';
    }
    if (!onHoliday()) return '';
    return '<div class="musfoot"><button class="linkbtn" id="musselBtn">' + (on ? '🦪 Mussel ideas are on' : '🦪 At the coast? Get mussel ideas') + '</button>' +
      (note ? '<p>' + note + '</p>' : '') + '</div>';
  }

  // ---------- Pop-ups ----------
  // Pop-ups use the browser's own <dialog>, so focus, Esc and the page behind are handled.
  // openSheet: a full-screen backdrop with a sheet inside that stays above the keyboard.
  // Close it with .close(); route() closes any that are open when the page changes.
  function openSheet(label, html, onClose) {
    var bg = document.createElement('dialog'), pressed = false;
    bg.className = 'sheet-bg';
    bg.setAttribute('aria-label', label);
    bg.innerHTML = '<div class="sheet" tabindex="-1">' + html + '</div>';
    document.body.appendChild(bg);
    // Close on a tap beside the sheet. The press must start there too.
    bg.addEventListener('pointerdown', function (e) { pressed = e.target === bg; });
    bg.addEventListener('click', function (e) { if (pressed && e.target === bg) bg.close(); });
    bg.showModal();
    bg.firstElementChild.focus(); // not a text box, so the keyboard stays away until it's wanted
    var unfit = keepAboveKeyboard(bg);
    bg.addEventListener('close', function () {
      unfit(); freeFloating(bg); bg.remove();
      if (onClose) onClose();
    });
    return bg;
  }
  // The page behind an open pop-up can't be tapped, so messages with buttons move into the pop-up.
  function floatOn() {
    var open = document.querySelectorAll('dialog.sheet-bg[open], dialog.sheetdlg[open]');
    return open[open.length - 1] || document.body;
  }
  function freeFloating(dlg) {
    [toastEl, backupEl].forEach(function (el) { if (el && dlg.contains(el)) floatOn().appendChild(el); });
  }
  // openDialog: a small form where the chosen button's value is passed to onChoice.
  function openDialog(id, html, onChoice) {
    var dlg = document.createElement('dialog');
    dlg.className = 'sheet sheetdlg';
    dlg.setAttribute('aria-labelledby', id);
    dlg.setAttribute('closedby', 'any');
    dlg.innerHTML = '<form method="dialog">' + html + '</form>';
    document.body.appendChild(dlg);
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      // Safari: close on a tap outside. Both press and release must be outside.
      var pressed = false, outside = function (e) {
        var r = dlg.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      dlg.addEventListener('pointerdown', function (e) { pressed = outside(e); });
      dlg.addEventListener('pointerup', function (e) { if (pressed && outside(e)) dlg.close(); });
    }
    // Plain buttons, so Enter in a field always means the main button.
    dlg.addEventListener('click', function (e) {
      var b = e.target.closest('[data-close]'); if (b) dlg.close(b.dataset.close);
    });
    dlg.addEventListener('close', function () {
      var v = dlg.returnValue;
      freeFloating(dlg); dlg.remove();
      if (v) onChoice(v, dlg);
    });
    dlg.showModal();
    return dlg;
  }
  function closeDialogs() {
    document.querySelectorAll('dialog.sheet-bg[open], dialog.sheetdlg[open]').forEach(function (d) { d.close(); });
  }

  // ---------- Eet: Work week and Holiday ----------
  var QUICK_MIN = 40; // the longest supper that still counts as quick
  var LEFT_DAYS = 3;  // leftovers keep this many days in the fridge
  var AHEAD_HOUR = 16;
  function dayName(k) { return WEEKDAY[(parseYmd(k).getDay() + 6) % 7]; }
  function minsText(n) {
    if (n < 60) return 'about ' + n + ' min';
    var q = Math.round(n / 15), h = Math.floor(q / 4);
    return 'about ' + h + ['', '¼', '½', '¾'][q % 4] + (q === 4 ? ' hour' : ' hours');
  }
  function quickSuppers() {
    return RECIPES.filter(function (r) { return r.supper && r.mins <= QUICK_MIN; }).sort(function (a, b) { return a.mins - b.mins; });
  }
  function isWorkNight(d) { var wd = d.getDay(); return wd >= 1 && wd <= 4 && !isHoliday(ymd(d)); }
  function redrawPlan() { if (app.dataset.view === 'plan') viewPlan(planShown); }

  function modeHtml() {
    var on = onHoliday(), u = on ? parseYmd(holiday.until) : null;
    return '<div class="modes" role="group" aria-label="Kind of week">' +
      '<button data-mode="work" aria-pressed="' + !on + '">💼 Work week</button>' +
      '<button data-mode="holiday" aria-pressed="' + on + '">🌴 Holiday</button></div>' +
      '<p class="modenote">' + (on ? 'Until ' + dayName(holiday.until) + ' ' + u.getDate() + ' ' + MONTHS[u.getMonth()] + ', then back to Work week' : 'Quick suppers Monday to Thursday') + '</p>';
  }
  function openHoliday() {
    var on = onHoliday(), today = ymd(new Date()), spot = spotName();
    openDialog('holTitle', '<h1 id="holTitle">Holiday</h1>' +
      '<p>Eet stops looking for quick suppers until your holiday is over, then goes back to Work week by itself.</p>' +
      '<label class="musdate">Last day of your holiday<input type="date" name="until" required min="' + today + '" value="' + (on ? holiday.until : ymd(addDays(new Date(), 7))) + '"></label>' +
      '<label class="check"><input type="checkbox" name="mussels"' + (mussels.on ? ' checked' : '') + '><span>🦪 I’m at the coast, suggest mussels</span></label>' +
      '<p>Suggested when a low tide falls on a day with no meal, and the wind and swell aren’t marked unsafe. ' +
      (spot ? 'Using <b>' + esc(spot) + '</b>, the spot you picked in Vis. To follow your phone instead, tap 📍 Me in <a href="#/vis">Vis</a>.' :
        'Uses your phone’s location to find the nearest spot. You can also pick one in <a href="#/vis">Vis</a>.') + '</p>' +
      '<div class="row"><button type="button" class="btn" data-close="">Cancel</button><button class="btn primary" value="on">' + (on ? 'Save' : 'Start holiday') + '</button></div>',
      function (choice, dlg) {
        holiday = { from: on ? holiday.from : today, until: dlg.querySelector('[name=until]').value };
        save('holiday', holiday);
        mussels.on = dlg.querySelector('[name=mussels]').checked; saveMussels();
        if (tides && tides.error) tides = null; // try again straight away
        redrawPlan();
        toast(on ? 'Holiday saved' : 'Enjoy your holiday!');
      });
  }
  function endHoliday() {
    var was = holiday;
    holiday = {}; save('holiday', holiday); redrawPlan();
    undoToast('Back to Work week', function () { holiday = was; save('holiday', holiday); redrawPlan(); });
  }

  // Undo for a change to both the plan and the grocery list. Call before the change; the function
  // it returns is called after the change and gives the undo. Anything changed since is kept.
  function planChange() {
    var days = JSON.parse(JSON.stringify(plan.days)), had = {};
    grocery.forEach(function (g) { had[g.id] = g.text; });
    return function () {
      var keys = Object.keys(Object.assign({}, days, plan.days)).filter(function (k) { return JSON.stringify(days[k]) !== JSON.stringify(plan.days[k]); });
      var added = {}, texts = {};
      grocery.forEach(function (g) { if (!(g.id in had)) added[g.id] = 1; else if (had[g.id] !== g.text) texts[g.id] = had[g.id]; });
      savePlan(); save('grocery', grocery); updateCartBadge();
      return function () {
        keys.forEach(function (k) { if (days[k]) plan.days[k] = days[k]; else delete plan.days[k]; });
        grocery = grocery.filter(function (g) { return !added[g.id]; });
        grocery.forEach(function (g) { if (texts[g.id]) g.text = texts[g.id]; });
        savePlan(); save('grocery', grocery); updateCartBadge(); redrawPlan();
      };
    };
  }

  // The double batch that a day can eat leftovers from: { day, recipe }, or null.
  function batchBefore(k, rid) {
    for (var i = 1; i <= LEFT_DAYS; i++) {
      var b = ymd(addDays(parseYmd(k), -i)), m = plan.days[b];
      if (m && m.x === 2 && byId[m.recipe] && (!rid || m.recipe === rid)) return { day: b, recipe: m.recipe };
    }
    return null;
  }
  // The days that eat the leftovers of the double batch cooked on day k.
  function leftoverDays(k) {
    var out = [];
    for (var i = 1; i <= LEFT_DAYS; i++) {
      var d = ymd(addDays(parseYmd(k), i)), m = plan.days[d], src = m && m.left && batchBefore(d, m.left);
      if (src && src.day === k) out.push(d);
    }
    return out;
  }
  function cookLine(k, d, m) {
    if (!m) return '';
    if (m.left && byId[m.left]) {
      var src = batchBefore(k, m.left);
      return src ? '<div class="cookline"><span>🍲 From ' + dayName(src.day) + '</span><span>Just warm up</span></div>' :
        '<div class="cookline bad"><span>No double batch in the ' + LEFT_DAYS + ' days before this. Pick another meal or day.</span></div>';
    }
    var r = m.recipe && byId[m.recipe];
    if (!r || !r.mins) return '';
    var quick = r.mins <= QUICK_MIN, btn = '';
    if (m.x === 2) {
      var days = leftoverDays(k);
      btn = days.length ? 'Leftovers ' + days.map(dayName).join(', ') : 'Pick a leftovers day';
    } else if (r.batch && k >= ymd(new Date()) && (d.getDay() === 0 || d.getDay() === 6) &&
      [1, 2, 3].some(function (i) { return isWorkNight(addDays(d, i)); })) btn = 'Cook double?';
    return '<div class="cookline"><span>' + (m.x === 2 ? '🍲 Double, ' : quick ? '⚡ ' : '🐢 ') + minsText(r.mins) +
      (!quick && isWorkNight(d) ? ', long for a work night' : '') + '</span>' +
      (btn ? '<button data-batch="' + k + '">' + btn + '</button>' : '') + '</div>';
  }
  function openBatch(k) {
    var m = plan.days[k], r = byId[m.recipe], now = leftoverDays(k), html = '';
    for (var i = 1; i <= LEFT_DAYS; i++) {
      var d = ymd(addDays(parseYmd(k), i)), there = plan.days[d], mine = now.indexOf(d) > -1;
      html += '<button class="mopt' + (mine ? ' on' : '') + '" value="' + d + '"' + (there && !mine ? ' disabled' : '') + '><span>' + dayName(d) + '</span>' +
        '<small>' + (mine ? 'Leftovers now' : there ? esc(mealName(there)) : 'Open') + '</small></button>';
    }
    openDialog('batTitle', '<h1 id="batTitle">Cook once, eat twice</h1>' +
      '<p>Cook ' + esc(recipeLabel(r)) + ' double on ' + dayName(k) + '. Which day gets the leftovers? When you cook, set the recipe to <b>2×</b>.</p>' +
      '<div class="mvlist">' + html + '</div><div class="row">' + (m.x === 2 ? '<button type="button" class="btn" data-close="single">Cook a single batch</button>' : '') +
      '<button type="button" class="btn" data-close="">Cancel</button></div>', function (to) {
      var finish = planChange(), label = recipeLabel(r), wasDouble = m.x === 2;
      now.forEach(function (x) { delete plan.days[x]; });
      plan.days[k] = Object.assign({}, m);
      if (to === 'single') delete plan.days[k].x;
      else { plan.days[k].x = 2; plan.days[to] = { left: r.id }; }
      // Keep the grocery list in step, if this meal is already on it.
      if (recipeOnGrocery(r) && wasDouble !== (to !== 'single')) ingredientsOf(r).forEach(function (t) {
        if (m.have && m.have.indexOf(t) > -1) return;
        var dbl = doubleText(t);
        function on(text) { return grocery.filter(function (g) { return g.recipe === label && g.text === text; }); }
        function open(g) { return !g.done; }
        if (to === 'single') on(dbl).filter(open).forEach(function (g) { g.text = t; });
        else if (on(t).some(open)) on(t).filter(open)[0].text = dbl;
        // One batch is already bought, so buy one more.
        else if (on(t).length && !on(dbl).length) grocery.push({ id: uid(), text: t, recipe: label, done: false });
      });
      var undo = finish(); redrawPlan();
      undoToast(to === 'single' ? 'Single batch' : 'Leftovers on ' + dayName(to), undo);
    });
  }

  // "Plan it for me": Sunday's double batch and the work nights, from the week on screen.
  // Returns { mon, days, label } or null when there is nothing to plan.
  function planTarget(mon) {
    var today = new Date(), todayKey = ymd(today), thisMon = mondayOf(today), t = mon, label = 'Plan this week for me';
    function nights(m) {
      return [0, 1, 2, 3].map(function (i) { return addDays(m, i); }).filter(function (d) { return ymd(d) >= todayKey && isWorkNight(d); }).map(ymd);
    }
    function open(m) { return nights(m).filter(function (k) { return !plan.days[k]; }).length; }
    if (ymd(mon) < ymd(thisMon)) return null;
    if (ymd(mon) === ymd(thisMon)) {
      if (onHoliday()) return null;
      if (open(mon) >= 2) label = today.getDay() === 1 ? label : 'Plan the rest of this week for me';
      else { t = addDays(mon, 7); label = 'Plan next week for me'; }
    }
    if (!open(t)) return null;
    var sun = addDays(t, -1), sunKey = ymd(sun);
    return { mon: t, label: label, nights: nights(t), sun: sunKey >= todayKey && !isHoliday(sunKey) ? sunKey : '' };
  }
  function openPlanWeek(target) {
    var last = {}, picks = {}, days = (target.sun ? [target.sun] : []).concat(target.nights);
    Object.keys(plan.days).forEach(function (k) {
      var id = plan.days[k].recipe;
      if (id && (!last[id] || k > last[id])) last[id] = k;
    });
    // Longest ago first, so the same suppers don't come up every week.
    function rested(list) {
      return list.slice().sort(function (a, b) { var x = last[a.id] || '', y = last[b.id] || ''; return x < y ? -1 : x > y ? 1 : 0; }).map(function (r) { return r.id; });
    }
    var quick = rested(quickSuppers());
    var batches = rested(RECIPES.filter(function (r) { return r.batch && r.mins > QUICK_MIN; }))
      .concat(rested(RECIPES.filter(function (r) { return r.batch && r.mins <= QUICK_MIN; })));
    function used(id, not) {
      return days.some(function (k) { return k !== not && (plan.days[k] ? plan.days[k].recipe === id : picks[k] === id); });
    }
    function firstFree(pool, k) { return pool.filter(function (id) { return !used(id, k); })[0] || ''; }
    // Tuesday is the usual leftovers day, otherwise Wednesday or Monday.
    var leftDay = '', sunMeal = target.sun && plan.days[target.sun];
    if (target.sun && (!sunMeal || (sunMeal.x === 2 && !leftoverDays(target.sun).length))) {
      leftDay = [1, 2, 0].map(function (i) { return ymd(addDays(target.mon, i)); })
        .filter(function (k) { return target.nights.indexOf(k) > -1 && !plan.days[k]; })[0] || '';
    }
    if (leftDay && !sunMeal) picks[target.sun] = firstFree(batches, target.sun);
    if (!leftDay && !sunMeal) days = target.nights;
    function leftId() { return leftDay && (sunMeal ? sunMeal.recipe : picks[target.sun]); }
    target.nights.forEach(function (k) {
      if (!plan.days[k] && !(k === leftDay && leftId())) picks[k] = firstFree(quick, k);
    });
    // What each open day gets, as plan entries.
    function chosen() {
      var out = {};
      days.forEach(function (k) {
        if (plan.days[k]) return;
        if (k === leftDay && leftId()) out[k] = { left: leftId() };
        else if (picks[k]) out[k] = k === target.sun ? { recipe: picks[k], x: 2 } : { recipe: picks[k] };
      });
      return out;
    }
    // Groceries for these days, and for anything else already planned up to Saturday.
    function addAll(add) {
      var n = 0, end = ymd(addDays(target.mon, 5));
      Object.keys(plan.days).filter(function (k) { return k >= days[0] && k <= end && !add[k]; }).forEach(function (k) {
        var m = plan.days[k]; if (byId[m.recipe]) n += addRecipeToGrocery(byId[m.recipe], m.have, m.x);
        dishesOf(m).slice(1).forEach(function (id) { n += addRecipeToGrocery(byId[id]); });
      });
      Object.keys(add).forEach(function (k) { if (add[k].recipe) n += addRecipeToGrocery(byId[add[k].recipe], null, add[k].x, true); });
      return n;
    }
    function countItems() {
      var real = grocery;
      grocery = real.map(function (g) { return Object.assign({}, g); });
      var n = addAll(chosen()); grocery = real;
      return n;
    }
    var dlg = openDialog('pwTitle', '<h1 id="pwTitle">' + (target.label.indexOf('next') > -1 ? 'Next week’s suppers' : 'This week’s suppers') + '</h1>' +
      '<p>One shop covers all of it. Tap Swap for another idea.</p><div id="pwRows" aria-live="polite"></div>' +
      '<div class="row"><button type="button" class="btn" data-close="">Cancel</button><button class="btn primary" value="use" id="pwUse"></button></div>',
      function () {
        var add = chosen(), finish = planChange(), n = addAll(add);
        Object.keys(add).forEach(function (k) { plan.days[k] = add[k]; });
        var undo = finish(), to = ymd(target.mon);
        if (planShown === to) redrawPlan(); else location.hash = '#/plan/' + to;
        setTimeout(function () { undoToast('Planned, ' + n + ' added to grocery list', undo); }, 50);
      });
    function paint() {
      var add = chosen();
      dlg.querySelector('#pwRows').innerHTML = days.map(function (k) {
        var kept = plan.days[k], m = kept || add[k], r = m && byId[m.recipe], name = dayName(k), note;
        if (kept) note = 'Already planned';
        else if (!m) note = 'Pick something later';
        else if (m.left) note = '🍲 Just warm up';
        else note = (m.x === 2 ? '🍲 Double batch, ' : '⚡ ') + minsText(r.mins);
        return '<div class="wrow"><span>' + name.slice(0, 3) + '</span><div>' + (m ? esc(mealName(m)) : 'Open') + '<small>' + note + '</small></div>' +
          (kept || (m && m.left) ? '' : '<button type="button" class="btn" data-swap="' + k + '" aria-label="Swap ' + name + '">Swap</button>') + '</div>';
      }).join('');
      var n = countItems(), use = dlg.querySelector('#pwUse');
      use.textContent = n ? 'Use it, add ' + n + (n === 1 ? ' item' : ' items') : 'Use it';
      use.disabled = !Object.keys(add).length;
    }
    // Swap goes round the suppers that aren't on another day, and then to an open day.
    dlg.addEventListener('click', function (e) {
      var b = e.target.closest('[data-swap]'); if (!b) return;
      var k = b.dataset.swap, pool = (k === target.sun ? batches : quick).concat(['']), at = pool.indexOf(picks[k]);
      do { at = (at + 1) % pool.length; } while (pool[at] && used(pool[at], k));
      picks[k] = pool[at];
      if (k === target.sun && leftDay) picks[leftDay] = picks[k] ? '' : firstFree(quick, leftDay);
      paint();
      dlg.querySelector('[data-swap="' + k + '"]').focus();
    });
    paint();
  }

  // The evening before a work-week meal: what to take out of the freezer or start tonight.
  function aheadMeal() {
    var now = new Date(), k = ymd(addDays(now, 1)), m = plan.days[k], r = m && byId[m.recipe];
    return now.getHours() >= AHEAD_HOUR && !isHoliday(k) && r && (r.thaw || r.prep) ? { key: k + '|' + r.id, r: r } : null;
  }
  function aheadKey() { var a = aheadMeal(); return a ? a.key : ''; }
  function aheadHtml() {
    var a = aheadMeal();
    if (!a || load('aheadDone', '') === a.key) return '';
    return '<div class="ahead"><span aria-hidden="true">' + (a.r.thaw ? '🧊' : '🥣') + '</span><div>' +
      (a.r.thaw ? 'Move the ' + a.r.thaw + ' from the freezer to the fridge' : esc(a.r.prep)) +
      '<small>For ' + esc(recipeLabel(a.r)) + ' tomorrow</small></div><button class="btn">Done</button></div>';
  }

  function openMusselSheet(idea) {
    var r = byId[MUSSELS], low = idea.low, items = ingredientsOf(r), day = parseYmd(idea.day);
    var dlg = openDialog('planMusTitle', '<h1 id="planMusTitle">Mussels on ' + WEEKDAY[(day.getDay() + 6) % 7] + '</h1>' +
      '<p>Pick ' + fmtTime(low.from) + '–' + fmtTime(low.to) + ' at ' + esc(tides.place.name) + ', lowest at ' + fmtTime(low.at) + '. Always watch the sea first.</p>' +
      '<div class="muscheck"><b>Check for red tide before you eat any.</b> The app can’t tell if mussels are safe, and cooking doesn’t help. Call <a href="tel:+27861112468">086 111 2468</a>. You also need a permit.</div>' +
      '<p>Untick what you already have:</p><div class="mustick">' + items.map(function (t, i) {
        return '<label><input type="checkbox" data-i="' + i + '"' + (t === r.pick ? '' : ' checked') + '><span>' + esc(t) + (t === r.pick ? ' <small>(you’re picking these)</small>' : '') + '</span></label>';
      }).join('') + '</div>' +
      '<div class="row"><button type="button" class="btn" data-close="">Cancel</button><button class="btn primary" value="plan" id="musPlan"></button></div>',
      function () {
        var have = [], ids = {};
        dlg.querySelectorAll('[data-i]').forEach(function (c) { if (!c.checked) have.push(items[+c.dataset.i]); });
        grocery.forEach(function (g) { ids[g.id] = 1; });
        plan.days[idea.day] = { recipe: r.id, have: have }; savePlan();
        var n = addRecipeToGrocery(r, have);
        var added = {};
        grocery.forEach(function (g) { if (!ids[g.id]) added[g.id] = 1; });
        save('grocery', grocery); updateCartBadge();
        if (app.dataset.view === 'plan') viewPlan(planShown);
        undoToast('Mussels planned, ' + n + ' added to grocery list', function () {
          delete plan.days[idea.day]; savePlan();
          grocery = grocery.filter(function (g) { return !added[g.id]; });
          save('grocery', grocery); updateCartBadge();
          viewPlan(planShown);
        });
      });
    function paint() {
      var n = dlg.querySelectorAll('[data-i]:checked').length;
      dlg.querySelector('#musPlan').textContent = n ? 'Plan it, add ' + n + (n === 1 ? ' item' : ' items') : 'Plan it';
    }
    dlg.addEventListener('change', paint); paint();
  }

  // ---------- Eet: moving a meal to another day ----------
  var GRIP_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 8h14M5 12h14M5 16h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  var mealDrag = null; // the drag in progress, so a late tide forecast doesn't redraw the page under it
  // A day that already has a meal swaps with it, so nothing is lost. A meal time that was picked
  // for a meal travels with it; otherwise the meal takes the usual time of its new day.
  function moveMeal(from, to) {
    if (from === to || !plan.days[from]) return;
    var a = plan.days[from], b = plan.days[to], sa = plan.sat[from], sb = plan.sat[to], name = mealName(a);
    function put(k, meal, slot) {
      if (meal) plan.days[k] = meal; else delete plan.days[k];
      if (slot) plan.sat[k] = slot; else delete plan.sat[k];
    }
    put(to, a, sa || (b ? '' : sb));
    put(from, b, b ? sb : '');
    savePlan(); viewPlan(planShown);
    var d = parseYmd(to);
    undoToast((b ? 'Swapped ' + name + ' and ' + mealName(b) : name + ' moved to ' + WEEKDAY[(d.getDay() + 6) % 7] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()]), function () {
      put(from, a, sa); put(to, b, sb); savePlan(); viewPlan(planShown);
    });
  }
  function openMoveSheet(from) {
    var start = parseYmd(planShown), html = '';
    for (var i = 0; i < 14; i++) {
      var d = addDays(start, i), k = ymd(d), m = plan.days[k];
      if (i === 7) html += '<p class="mvweek">The week after</p>';
      html += '<button class="mopt' + (k === from ? ' on' : '') + '" value="' + k + '"' + (k === from ? ' disabled' : '') + '><span>' + DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + '</span>' +
        '<small>' + (k === from ? 'Now here' : m ? 'Swap with ' + esc(mealName(m)) : 'Open') + '</small></button>';
    }
    openDialog('mvTitle', '<h1 id="mvTitle">Move ' + esc(mealName(plan.days[from])) + '</h1><div class="mvlist">' + html + '</div>' +
      '<div class="row"><button type="button" class="btn" data-close="">Cancel</button></div>', function (to) { moveMeal(from, to); });
  }
  function wireMealMove(days) {
    function cardAt(y) {
      var best = null, gap = Infinity;
      days.querySelectorAll('[data-day]').forEach(function (c) {
        var r = c.getBoundingClientRect(), g = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0;
        if (g < gap) { gap = g; best = c; }
      });
      return gap < 40 ? best : null;
    }
    function mark(d) {
      var c = cardAt(d.y), k = c && c.dataset.day;
      d.to = k && k !== d.from ? k : null;
      days.querySelectorAll('.drop').forEach(function (x) { if (x !== c) x.classList.remove('drop'); });
      if (d.to) c.classList.add('drop');
      d.ghost.style.transform = 'translateY(' + (d.y - d.half) + 'px)';
    }
    function begin(d) {
      var row = d.grip.closest('.mealrow'), r = row.getBoundingClientRect();
      d.ghost = document.createElement('div');
      d.ghost.className = 'mealghost'; d.ghost.textContent = mealName(plan.days[d.from]);
      d.ghost.style.left = r.left + 'px'; d.ghost.style.width = r.width + 'px';
      document.body.appendChild(d.ghost);
      d.half = d.ghost.offsetHeight / 2;
      d.grip.closest('.day').classList.add('lifted');
      // Near the top or bottom of the screen, scroll so every day can be reached.
      d.scroll = setInterval(function () {
        var step = d.y < 120 ? -8 : d.y > window.innerHeight - 80 ? 8 : 0;
        if (step) { window.scrollBy(0, step); mark(d); }
      }, 16);
    }
    function end(drop) {
      var d = mealDrag; if (!d) return;
      mealDrag = null; clearInterval(d.scroll);
      document.removeEventListener('keydown', esckey);
      if (!d.ghost) return;
      d.ghost.remove();
      d.grip.dataset.dragged = '1'; // the click that follows a drag must not open the day list
      setTimeout(function () { delete d.grip.dataset.dragged; }, 50);
      if (!days.isConnected) return;
      if (drop && d.to) moveMeal(d.from, d.to); else viewPlan(planShown);
    }
    function esckey(e) { if (e.key === 'Escape') end(false); }
    days.addEventListener('pointerdown', function (e) {
      var g = e.target.closest('[data-grip]');
      if (!g || e.button !== 0 || mealDrag) return;
      mealDrag = { grip: g, from: g.dataset.grip, y0: e.clientY, y: e.clientY, id: e.pointerId };
      g.setPointerCapture(e.pointerId);
      document.addEventListener('keydown', esckey);
    });
    days.addEventListener('pointermove', function (e) {
      var d = mealDrag; if (!d || e.pointerId !== d.id) return;
      d.y = e.clientY;
      if (!d.ghost) { if (Math.abs(d.y - d.y0) < 5) return; begin(d); }
      mark(d);
    });
    days.addEventListener('pointerup', function (e) { if (mealDrag && e.pointerId === mealDrag.id) end(true); });
    ['pointercancel', 'lostpointercapture'].forEach(function (ev) {
      days.addEventListener(ev, function (e) { if (mealDrag && e.pointerId === mealDrag.id) end(false); });
    });
    days.addEventListener('click', function (e) {
      var g = e.target.closest('[data-grip]');
      if (g && !g.dataset.dragged) openMoveSheet(g.dataset.grip);
    });
    days.addEventListener('keydown', function (e) {
      var g = e.target.closest('[data-grip]');
      if (!g || mealDrag || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
      e.preventDefault();
      var to = ymd(addDays(parseYmd(g.dataset.grip), e.key === 'ArrowUp' ? -1 : 1));
      if (!days.querySelector('[data-day="' + to + '"]')) return;
      moveMeal(g.dataset.grip, to);
      var next = app.querySelector('[data-grip="' + to + '"]'); if (next) next.focus();
    });
  }

  function viewPlan(weekKey) {
    setTop('Eet', true, true);
    app.dataset.view = 'plan';
    var thisMon = mondayOf(new Date());
    var minMon = addDays(thisMon, -28);
    var mon = weekKey ? mondayOf(parseYmd(weekKey)) : thisMon;
    if (mon < minMon) mon = minMon;
    var todayKey = ymd(new Date());
    planShown = ymd(mon);
    loadMusselTides();
    var idea = musselIdea(mon);
    var target = planTarget(mon);
    var html = modeHtml() + '<div class="weeknav">' +
      '<button class="iconbtn" id="prevWeek" aria-label="Previous week"' + (mon <= minMon ? ' disabled' : '') + '>‹</button>' +
      '<div class="weektitle"><b>' + (ymd(mon) === ymd(thisMon) ? 'This week' : ymd(mon) === ymd(addDays(thisMon, 7)) ? 'Next week' :
        ymd(mon) === ymd(addDays(thisMon, -7)) ? 'Last week' : 'Week of') + '</b><span>' +
        mon.getDate() + ' ' + MONTHS[mon.getMonth()] + ' – ' + addDays(mon, 6).getDate() + ' ' + MONTHS[addDays(mon, 6).getMonth()] + '</span></div>' +
      '<button class="iconbtn" id="nextWeek" aria-label="Next week">›</button></div>' +
      (ymd(mon) !== ymd(thisMon) ? '<div class="center"><button class="linkbtn" id="thisWeek">Back to this week</button></div>' : '') +
      (target ? '<button class="btn primary bigbtn wide planweek" id="planWeek">' + target.label + '</button>' : '') +
      '<div class="days">';
    for (var i = 0; i < 7; i++) {
      var d = addDays(mon, i), k = ymd(d), m = plan.days[k], slot = slotOf(d);
      var r = m && m.recipe && byId[m.recipe];
      html += '<div class="card day c-' + (r ? r.cat : 'meals') + (k === todayKey ? ' today' : '') + (idea && idea.day === k ? ' idea' : '') + (m && m.left ? ' left' : '') + '" data-day="' + k + '">' +
        '<div class="dayhead"><span class="dname">' + WEEKDAY[i] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + (k === todayKey ? ' · Today' : '') + '</span>' +
        '<select class="slotpick" data-slot="' + k + '" aria-label="Meal time for ' + WEEKDAY[i] + '">' + Object.keys(SLOTS).map(function (x) {
          return '<option value="' + x + '"' + (x === slot ? ' selected' : '') + '>' + SLOTS[x] + '</option>';
        }).join('') + '</select></div>' +
        '<div class="mealrow"><button class="meal" data-pick="' + k + '">' + (m ? esc(mealName(m)) : '<span class="placeholder">+ Choose a meal</span>') + '</button>' +
        (m ? '<button class="grip" data-grip="' + k + '" aria-label="Move ' + esc(mealName(m)) + ' to another day. Tap to pick a day, drag, or use the up and down arrow keys.">' + GRIP_SVG + '</button>' : '') + '</div>' +
        dishHtml(k, m) + (idea && idea.day === k ? ideaHtml(idea.low) : '') + cookLine(k, d, m) + tideLine(k, m) + fastLine(k, d, m) + '</div>';
    }
    html += '</div><button class="btn primary bigbtn wide" id="weekToList">Add this week to grocery list</button>' +
      '<p class="hint">Free-text meals (like “Braai”) and leftovers are skipped.</p>' + savedPlansHtml() + musselFooter();
    app.innerHTML = html;
    wireSavedPlans();

    app.querySelector('.days').addEventListener('change', function (e) {
      var sl = e.target.closest('[data-slot]'); if (!sl) return;
      var key = sl.dataset.slot;
      plan.sat[key] = sl.value; savePlan(); viewPlan(ymd(mon));
      var again = app.querySelector('[data-slot="' + key + '"]'); if (again) again.focus({ preventScroll: true });
    });
    wireMealMove(app.querySelector('.days'));
    app.querySelector('.modes').addEventListener('click', function (e) {
      var b = e.target.closest('[data-mode]'); if (!b) return;
      if (b.dataset.mode === 'holiday') openHoliday(); else if (onHoliday()) endHoliday();
    });
    if (target) document.getElementById('planWeek').addEventListener('click', function () { openPlanWeek(target); });
    document.getElementById('prevWeek').addEventListener('click', function () { location.hash = '#/plan/' + ymd(addDays(mon, -7)); });
    document.getElementById('nextWeek').addEventListener('click', function () { location.hash = '#/plan/' + ymd(addDays(mon, 7)); });
    var tw = document.getElementById('thisWeek');
    if (tw) tw.addEventListener('click', function () { location.hash = '#/plan'; });
    app.querySelector('.days').addEventListener('click', function (e) {
      var ib = e.target.closest('[data-idea]');
      if (ib && ib.dataset.idea === 'yes') { openMusselSheet(idea); return; }
      if (ib) {
        var no = idea.day;
        mussels.no[no] = 1; saveMussels(); viewPlan(ymd(mon));
        undoToast('Mussel idea hidden', function () { delete mussels.no[no]; saveMussels(); viewPlan(ymd(mon)); });
        return;
      }
      var bt = e.target.closest('[data-batch]');
      if (bt) { openBatch(bt.dataset.batch); return; }
      var ad = e.target.closest('[data-adddish]');
      if (ad) { openDishPicker(ad.dataset.adddish); return; }
      var ud = e.target.closest('[data-undish]');
      if (ud) { removeDish(ud.dataset.undish, ud.dataset.id); return; }
      var ck = e.target.closest('[data-cook]');
      if (ck) { openServe(ck.dataset.cook, true); return; }
      var pk = e.target.closest('[data-pick]');
      if (pk) openMealPicker(pk.dataset.pick, function () { viewPlan(ymd(mon)); });
    });
    var mb = document.getElementById('musselBtn');
    if (mb) mb.addEventListener('click', openHoliday);
    document.getElementById('weekToList').addEventListener('click', function () {
      var meals = 0, items = 0, week = {};
      for (var i = 0; i < 7; i++) {
        var m = plan.days[ymd(addDays(mon, i))];
        if (m && m.recipe && byId[m.recipe] && (!week[m.recipe] || m.x === 2)) week[m.recipe] = m;
        dishesOf(m).slice(1).forEach(function (id) { if (!week[id]) week[id] = {}; });
      }
      Object.keys(week).forEach(function (id) { meals++; items += addRecipeToGrocery(byId[id], week[id].have, week[id].x); });
      save('grocery', grocery); updateCartBadge();
      toast(!meals ? 'No recipes planned this week' : !items ? 'Already on your list' :
        'Added ' + items + ' items from ' + meals + (meals === 1 ? ' meal' : ' meals'));
    });
  }

  function openMealPicker(dayKey, done) {
    var cur = plan.days[dayKey];
    var d = parseYmd(dayKey);
    var bg = openSheet('Choose a meal',
      '<h2>' + WEEKDAY[(d.getDay() + 6) % 7] + ' ' + slotOf(d) + '</h2>' +
      '<p>Pick a recipe, or type anything (like “Braai” or “Eat out”).</p>' +
      '<input class="search" id="mealQ" aria-label="Search or type a meal" placeholder="Search or type a meal…" autocomplete="off" value="' + esc(cur && cur.text ? cur.text : '') + '">' +
      '<div id="mealOpts" class="mealopts"></div>' +
      '<div class="row">' + (cur ? '<button class="btn" id="mClear">Clear day</button>' : '') + '<button class="btn" id="mCancel">Cancel</button></div>');
    var q = bg.querySelector('#mealQ'), opts = bg.querySelector('#mealOpts');
    var sorted = RECIPES.slice().sort(function (a, b) {
      var ca = a.cat === 'meals' || a.cat === 'salads' ? 0 : 1, cb = b.cat === 'meals' || b.cat === 'salads' ? 0 : 1;
      return ca - cb || recipeLabel(a).localeCompare(recipeLabel(b));
    });
    function paint() {
      var v = q.value.trim(), nv = norm(v);
      var list = sorted.filter(function (r) { return !nv || norm(recipeLabel(r)).indexOf(nv) > -1; });
      function opt(r) {
        return '<button class="mopt c-' + r.cat + (cur && cur.recipe === r.id ? ' on' : '') + '" data-r="' + r.id + '">' +
          (r.method ? '<img src="icons/' + r.method + '.png" alt="">' : '') + '<span>' + esc(recipeLabel(r)) + '</span>' +
          (r.mins ? '<small>' + minsText(r.mins) + '</small>' : '') + '</button>';
      }
      if (v) {
        opts.innerHTML = '<button class="mopt free" data-text="1">Use “' + esc(v) + '”</button>' + list.map(opt).join('');
        return;
      }
      // Suppers come first: the quick ones on a work night, the slow ones when there's time.
      var work = isWorkNight(d), quick = ['⚡ ' + (work ? 'Quick for a work night' : 'Quick'), quickSuppers()];
      var slow = [work ? 'Better for the weekend' : '🐢 Time to cook slowly', RECIPES.filter(function (r) { return r.supper && r.mins > QUICK_MIN; })];
      var left = batchBefore(dayKey);
      opts.innerHTML = (left ? '<button class="mopt left" data-left="' + left.recipe + '"><span>🍲 ' + esc(byId[left.recipe].title) + ' leftovers</span><small>from ' + dayName(left.day) + '</small></button>' : '') +
        (work ? [quick, slow] : [slow, quick]).concat([['Everything else', list.filter(function (r) { return !r.supper; })]]).map(function (g) {
          return g[1].length ? '<h3 class="mopth">' + g[0] + '</h3>' + g[1].map(opt).join('') : '';
        }).join('');
    }
    paint();
    q.addEventListener('input', paint);
    function close() { bg.close(); }
    bg.querySelector('#mCancel').addEventListener('click', close);
    var clr = bg.querySelector('#mClear');
    if (clr) clr.addEventListener('click', function () { close(); setMeal(dayKey, null, done); });
    opts.addEventListener('click', function (e) {
      var b = e.target.closest('.mopt'); if (!b) return;
      close();
      if (b.dataset.r) setMeal(dayKey, { recipe: b.dataset.r }, done);
      else if (b.dataset.left) setMeal(dayKey, { left: b.dataset.left }, done);
      else setMeal(dayKey, { text: q.value.trim() }, done);
    });
    setTimeout(function () { if (!cur) q.focus(); }, 50);
  }

  function setMeal(dayKey, meal, done) {
    var old = plan.days[dayKey];
    var oldR = old && old.recipe && byId[old.recipe];
    var newR = meal && meal.recipe && byId[meal.recipe];
    if (oldR && newR && newR.id === oldR.id) meal = old; // same meal picked again: keep its double batch
    else if (newR && old && (old.extra || old.serve)) {
      // A new main dish keeps the other dishes and the serve time.
      var extra = (old.extra || []).filter(function (id) { return id !== newR.id; });
      if (extra.length) meal.extra = extra;
      if (old.serve) meal.serve = old.serve;
    }
    if (meal) plan.days[dayKey] = meal; else delete plan.days[dayKey];
    savePlan(); done();
    if (!oldR || (newR && newR.id === oldR.id) || !recipeOnGrocery(oldR)) return;
    // Is the old recipe still planned on another day? Then keep its groceries.
    var stillPlanned = Object.keys(plan.days).some(function (k) { return dishesOf(plan.days[k]).indexOf(oldR.id) > -1; });
    if (stillPlanned) return;
    hideToast();
    var bg = openSheet('Update grocery list',
      '<h2>Update grocery list?</h2>' +
      '<p>' + esc(recipeLabel(oldR)) + ' is on your grocery list. Remove its items' +
      (newR ? ' and add ' + esc(recipeLabel(newR)) + ' instead' : '') + '? Items you already ticked as bought stay.</p>' +
      '<div class="row"><button class="btn" id="uNo">Not now</button><button class="btn primary" id="uYes">Update list</button></div>');
    function close() { bg.close(); }
    bg.querySelector('#uNo').addEventListener('click', close);
    bg.querySelector('#uYes').addEventListener('click', function () {
      var removed = removeRecipeFromGrocery(oldR), added = newR ? addRecipeToGrocery(newR) : 0;
      save('grocery', grocery); updateCartBadge(); close();
      toast('Removed ' + removed + ', added ' + added + ' items');
    });
  }

  // ---------- Eet: Cook Plan (several dishes for one meal) ----------
  // A planned meal can hold more dishes: plan.days[k].extra = [recipe ids], serve = 'HH:MM', name = saved plan name.
  // Cook Plan works back from the serve time using each recipe's cook data (see recipes.js).
  var SERVE_AT = { breakfast: '08:00', lunch: '13:00', supper: '18:30' };
  var SIT_GAP = 20; // a quiet spell of this many minutes gets a "go sit down" line
  var XMAS = { id: 'xmas', name: 'Christmas Lunch', slot: 'lunch', serve: '13:00', dishes: ['roast-leg-of-lamb', 'mustard-gammon', 'lamb-gravy', 'green-beans', 'coconut-rice'] };
  var cookPlans = load('cookPlans', null);
  if (!Array.isArray(cookPlans)) cookPlans = [XMAS]; // a starter, saved once anything changes
  function saveCookPlans() { save('cookPlans', cookPlans); }
  var cookTicks = load('cookTicks', {});
  (function () {
    var cutoff = ymd(addDays(mondayOf(new Date()), -28)), old = Object.keys(cookTicks).filter(function (k) { return k < cutoff; });
    old.forEach(function (k) { delete cookTicks[k]; });
    if (old.length) save('cookTicks', cookTicks);
  })();
  function dishesOf(m) {
    if (!m || !m.recipe || !byId[m.recipe]) return [];
    return [m.recipe].concat((m.extra || []).filter(function (id) { return byId[id] && id !== m.recipe; }));
  }
  function serveOf(k, m) { return (m && m.serve) || SERVE_AT[slotOf(parseYmd(k))]; }
  function hm(min) { min = ((Math.round(min) % 1440) + 1440) % 1440; return pad2(Math.floor(min / 60)) + ':' + pad2(min % 60); }
  function toMin(s) { var p = String(s).split(':'); return +p[0] * 60 + +p[1]; }
  function durText(n) { var h = Math.floor(n / 60), m = n % 60; return h ? h + 'h' + (m ? ' ' + m + 'm' : '') : m + ' min'; }

  // The plan for these dishes, served at serve ('HH:MM'):
  // { ahead: [...], steps: [...] sorted by time, notes: [{ text, bad }], start, serve, hands, wait, aheadMins }
  function cookPlan(ids, serve) {
    var at = toMin(serve), shift = {}, why = {}, notes = [];
    ids.forEach(function (id) { shift[id] = 0; });
    function when(id, s) { return at - s.t - (s.last ? 0 : shift[id]); }
    function ovenUse(id) {
      var c = byId[id].cook;
      return !c ? [] : c.steps.filter(function (s) { return s.oven; }).map(function (s) {
        return { id: id, temp: s.oven[0], from: when(id, s), to: when(id, s) + s.oven[1] };
      });
    }
    // Two dishes that need the oven at different heats at the same time: the one that comes out
    // first is made ready earlier, if it can wait (resting meat, say). Otherwise it's a warning.
    for (var round = 0; round < 10; round++) {
      var uses = [].concat.apply([], ids.map(ovenUse)), clash = null;
      uses.forEach(function (a) {
        uses.forEach(function (b) {
          if (!clash && a.id !== b.id && a.temp !== b.temp && a.from < b.to && b.from < a.to && a.to <= b.to) clash = [a, b];
        });
      });
      if (!clash) break;
      var a = clash[0], b = clash[1], need = a.to - b.from;
      if (shift[a.id] + need <= (byId[a.id].cook.hold || 0)) { shift[a.id] += need; why[a.id] = b; continue; }
      notes.push({ bad: true, text: 'Oven clash: ' + byId[a.id].title + ' needs ' + a.temp + '°C and ' + byId[b.id].title + ' needs ' + b.temp +
        '°C from ' + hm(Math.max(a.from, b.from)) + ' to ' + hm(a.to) + '. Use another oven or the air fryer for one of them.' });
      break;
    }
    ids.forEach(function (id) {
      if (shift[id]) notes.push({ text: 'Oven sorted: ' + byId[id].title + ' comes out ' + shift[id] + ' minutes early to rest, so the oven can go to ' +
        why[id].temp + '°C for the ' + byId[why[id].id].title.toLowerCase() + '.' });
    });
    var ahead = [], steps = [];
    ids.forEach(function (id) {
      var r = byId[id], c = r.cook, name = recipeLabel(r), dish = r.title;
      if (!c) {
        var mins = r.mins || COOK_MIN;
        notes.push({ text: name + ' has no cooking times yet, so it just starts ' + mins + ' minutes before serving' + (r.method === 'oven' ? ' and its oven heat isn’t checked.' : '.') });
        steps.push({ key: id + '.0', at: at - mins, text: 'Start ' + name + '. Follow the recipe from here.', id: id, dish: name, hands: 10, link: true });
        return;
      }
      (c.ahead || []).forEach(function (s, i) { ahead.push({ key: id + '.a' + i, text: s.do, id: id, dish: dish, mins: s.mins || 5 }); });
      c.steps.forEach(function (s, i) {
        steps.push({ key: id + '.' + i, at: when(id, s), text: s.do, id: id, dish: dish, hands: s.hands || 2, timer: s.timer });
      });
    });
    steps.sort(function (x, y) { return x.at - y.at; });
    var start = steps.length ? steps[0].at : at, hands = 0, aheadMins = 0;
    steps.forEach(function (s) { hands += s.hands; });
    ahead.forEach(function (s) { aheadMins += s.mins; });
    hands = Math.min(hands, at - start);
    return { ahead: ahead, steps: steps, notes: notes, start: start, serve: at, hands: hands, wait: at - start - hands, aheadMins: aheadMins };
  }

  // The extra dishes on a planned day, and the buttons to add one or plan the cook.
  function dishHtml(k, m) {
    var ids = dishesOf(m);
    if (!ids.length) return '';
    return (ids.length > 1 ? '<ul class="dishes">' + ids.slice(1).map(function (id) {
      var n = recipeLabel(byId[id]);
      return '<li><span>+ ' + esc(n) + '</span><button class="dishx" data-undish="' + k + '" data-id="' + id + '" aria-label="Take ' + esc(n) + ' off this meal">×</button></li>';
    }).join('') + '</ul>' : '') +
      '<div class="dishrow"><button class="linkbtn" data-adddish="' + k + '">+ Add a dish</button>' +
      (ids.length > 1 ? '<button class="btn primary" data-cook="' + k + '">⏱ Plan the cook' + (m.serve ? ' · ' + m.serve : '') + '</button>' : '') + '</div>';
  }
  function openDishPicker(k) {
    var m = plan.days[k], have = dishesOf(m);
    var bg = openSheet('Add a dish',
      '<h2>Add a dish</h2><p>To go with ' + esc(mealName(m)) + '.</p>' +
      '<input class="search" id="dishQ" aria-label="Search recipes" placeholder="Search recipes…" autocomplete="off">' +
      '<div id="dishOpts" class="mealopts"></div><div class="row"><button class="btn" id="dCancel">Cancel</button></div>');
    var q = bg.querySelector('#dishQ'), opts = bg.querySelector('#dishOpts');
    var list = RECIPES.filter(function (r) { return have.indexOf(r.id) < 0; }).sort(function (a, b) {
      var ca = a.cat === 'meals' || a.cat === 'salads' ? 0 : 1, cb = b.cat === 'meals' || b.cat === 'salads' ? 0 : 1;
      return ca - cb || recipeLabel(a).localeCompare(recipeLabel(b));
    });
    function paint() {
      var nv = norm(q.value.trim());
      opts.innerHTML = list.filter(function (r) { return !nv || norm(recipeLabel(r)).indexOf(nv) > -1; }).map(function (r) {
        return '<button class="mopt c-' + r.cat + '" data-r="' + r.id + '">' + (r.method ? '<img src="icons/' + r.method + '.png" alt="">' : '') +
          '<span>' + esc(recipeLabel(r)) + '</span>' + (r.cook ? '<small>⏱ timed</small>' : r.mins ? '<small>' + minsText(r.mins) + '</small>' : '') + '</button>';
      }).join('') || '<p>No recipes found.</p>';
    }
    paint();
    q.addEventListener('input', paint);
    bg.querySelector('#dCancel').addEventListener('click', function () { bg.close(); });
    opts.addEventListener('click', function (e) {
      var b = e.target.closest('[data-r]'); if (!b) return;
      bg.close();
      m.extra = (m.extra || []).concat([b.dataset.r]); savePlan(); redrawPlan();
      toast(byId[b.dataset.r].title + ' added');
    });
  }
  function removeDish(k, id) {
    var m = plan.days[k], was = (m.extra || []).slice();
    m.extra = was.filter(function (x) { return x !== id; });
    if (!m.extra.length) delete m.extra;
    savePlan(); redrawPlan();
    undoToast(byId[id].title + ' taken off', function () { if (plan.days[k] === m) { m.extra = was; savePlan(); redrawPlan(); } });
  }
  // Asks when the meal is served. go: open the Cook Plan after.
  function openServe(k, go) {
    var m = plan.days[k], d = parseYmd(k), slot = slotOf(d), ids = dishesOf(m);
    var dlg = openDialog('serveTitle', '<h1 id="serveTitle">When is ' + SLOTS[slot].toLowerCase() + '?</h1>' +
      '<p>Cook Plan works back from this time.</p>' +
      '<div class="servebox"><input type="time" id="serveAt" aria-label="Serve at" value="' + serveOf(k, m) + '"><span id="serveInfo"></span></div>' +
      '<ul class="servelist">' + ids.map(function (id) {
        var r = byId[id];
        return '<li><span>' + esc(recipeLabel(r)) + '</span><small>' + (r.cook ? '⏱ timed' : r.mins ? minsText(r.mins) : '') + '</small></li>';
      }).join('') + '</ul><div id="serveNotes"></div>' +
      '<div class="row"><button type="button" class="btn" data-close="">Cancel</button><button class="btn primary" value="go">' + (go ? 'Make my plan' : 'Change time') + '</button></div>',
    function () {
      var v = dlg.querySelector('#serveAt').value;
      if (!/^\d\d:\d\d$/.test(v)) return;
      m.serve = v; savePlan();
      if (go) location.hash = '#/cook/' + k; else route();
    });
    var input = dlg.querySelector('#serveAt');
    function paint() {
      if (!/^\d\d:\d\d$/.test(input.value)) return;
      var p = cookPlan(ids, input.value);
      dlg.querySelector('#serveInfo').innerHTML = 'Start at <b>' + hm(p.start) + '</b><br>about ' + durText(p.hands) + ' hands-on';
      dlg.querySelector('#serveNotes').innerHTML = p.notes.map(function (n) { return '<p class="cooknote' + (n.bad ? ' bad' : '') + '">' + esc(n.text) + '</p>'; }).join('');
    }
    paint();
    input.addEventListener('input', paint);
  }

  function viewCook(k) {
    var m = plan.days[k], ids = dishesOf(m);
    setTop('', true, true);
    document.title = 'Cook Plan · Home';
    app.dataset.view = 'cook';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !ids.length) {
      app.innerHTML = '<h1 class="center">Nothing to cook</h1><p class="empty">This meal isn’t planned any more. <a href="#/plan">Back to Eet</a></p>';
      return;
    }
    var d = parseYmd(k), slot = slotOf(d), serve = serveOf(k, m), p = cookPlan(ids, serve);
    var ticks = cookTicks[k] || {}, today = k === ymd(new Date()), next = today && p.steps.filter(function (s) { return !ticks[s.key]; })[0];
    function row(s, time, extra) {
      var done = !!ticks[s.key];
      return '<li data-k="' + esc(s.key) + '" class="' + (done ? 'done' : '') + (next === s ? ' next' : '') + '">' + tickHtml(s.key, done) +
        (time ? '<span class="ctime">' + time + '</span>' : '') +
        '<span class="txt" id="x-' + esc(s.key) + '">' + esc(s.text) + '<small>' + esc(s.dish) + extra + '</small></span>' +
        (s.timer ? '<button class="ctimer" data-timer="' + s.timer + '" data-name="' + esc(byId[s.id].title) + '" aria-label="' + s.timer + 'm timer for ' + esc(byId[s.id].title) + '"><span aria-hidden="true">▶&nbsp;</span>' + s.timer + 'm</button>' : '') +
        (s.link ? '<a class="ctimer" href="#/r/' + s.id + '">Recipe</a>' : '') + '</li>';
    }
    var html = '<article class="card rdetail c-meals cookplan"><h1 class="title-block"><span class="big-title">' + esc(m.name || SLOTS[slot]) + '</span> ' +
      '<span class="script">' + WEEKDAY[(d.getDay() + 6) % 7] + ' at ' + serve + '</span></h1>' +
      '<div class="actions"><button class="btn" id="cookTime">Change time</button><button class="btn" id="cookSave">Save this plan</button><button class="btn" id="wakeBtn"></button></div>' +
      '<div class="chips"><span class="chip hands">Hands-on ' + durText(p.hands) + '</span><span class="chip wait">Waiting ' + durText(p.wait) + '</span></div>' +
      p.notes.map(function (n) { return '<p class="cooknote' + (n.bad ? ' bad' : '') + '">' + esc(n.text) + '</p>'; }).join('');
    if (p.ahead.length) {
      html += '<section class="section"><h2>Get ahead:</h2><p class="cookhint">Any time before ' + hm(p.start) + ', even the night before. About ' + durText(p.aheadMins) + '.</p>' +
        '<ul class="ticklist cooklist">' + p.ahead.map(function (s) { return row(s, '', ' · ' + s.mins + ' min'); }).join('') + '</ul></section>';
    }
    html += '<section class="section"><h2>On the day:</h2><ul class="ticklist cooklist">';
    p.steps.forEach(function (s, i) {
      html += row(s, hm(s.at), '');
      var free = s.at + s.hands, then = i + 1 < p.steps.length ? p.steps[i + 1].at : p.serve;
      p.steps.slice(0, i).forEach(function (x) { free = Math.max(free, x.at + x.hands); });
      if (then - free >= SIT_GAP) html += '<li class="sit">☕ Nothing to do until ' + hm(then) + '. Go sit down.</li>';
    });
    html += '<li class="serve"><span class="ctime">' + serve + '</span><span>Serve. Enjoy!</span></li></ul></section>' +
      '<p class="hint">Tap a step to tick it off. ▶ starts a kitchen timer.</p></article>';
    app.innerHTML = html;
    wireWakeBtn();
    document.getElementById('cookTime').addEventListener('click', function () { openServe(k, false); });
    document.getElementById('cookSave').addEventListener('click', function () { openSavePlan(k); });
    app.querySelectorAll('.cooklist').forEach(function (ul) {
      ul.addEventListener('click', function (e) {
        var t = e.target.closest('[data-timer]');
        if (t) { startTimer(+t.dataset.timer * 60, t.dataset.name + ' · ' + t.dataset.timer + 'm'); return; }
        if (e.target.closest('a')) return;
        var li = e.target.closest('li[data-k]'); if (!li) return;
        var key = li.dataset.k, now = !(cookTicks[k] && cookTicks[k][key]);
        if (!cookTicks[k]) cookTicks[k] = {};
        if (now) cookTicks[k][key] = 1; else delete cookTicks[k][key];
        save('cookTicks', cookTicks);
        setTick(li, now);
        if (today) {
          var was = app.querySelector('.cooklist li.next'); if (was) was.classList.remove('next');
          var first = Array.prototype.filter.call(app.querySelectorAll('.cooklist li[data-k]'), function (x) {
            return !x.classList.contains('done') && x.querySelector('.ctime');
          })[0];
          if (first) first.classList.add('next');
        }
      });
    });
  }

  // ---------- Eet: Saved plans ----------
  function savedPlansHtml() {
    return '<section class="savedplans" aria-labelledby="spTitle"><h2 class="sech" id="spTitle">Saved plans</h2>' + cookPlans.map(function (sp) {
      var n = sp.dishes.filter(function (id) { return byId[id]; }).length;
      return '<div class="card savedplan"><div class="sptxt"><b>' + esc(sp.name) + '</b><small>' + n + (n === 1 ? ' dish' : ' dishes') + ' · ' + SLOTS[sp.slot] + ' at ' + sp.serve + '</small></div>' +
        '<button class="btn primary" data-useplan="' + esc(sp.id) + '">Put on a day</button>' +
        '<button class="dishx" data-delplan="' + esc(sp.id) + '" aria-label="Delete ' + esc(sp.name) + '">×</button></div>';
    }).join('') + '<p class="hint">' + (cookPlans.length ? '' : 'Nothing saved yet. ') + 'Save a meal with several dishes from its Cook Plan, then put it on any day in one tap.</p></section>';
  }
  function wireSavedPlans() {
    var box = app.querySelector('.savedplans'); if (!box) return;
    box.addEventListener('click', function (e) {
      var u = e.target.closest('[data-useplan]'), x = e.target.closest('[data-delplan]');
      var id = u ? u.dataset.useplan : x ? x.dataset.delplan : null;
      var sp = cookPlans.filter(function (p) { return p.id === id; })[0];
      if (!sp) return;
      if (u) { openUsePlan(sp); return; }
      var at = cookPlans.indexOf(sp);
      cookPlans.splice(at, 1); saveCookPlans(); redrawPlan();
      undoToast(sp.name + ' deleted', function () { cookPlans.splice(Math.min(at, cookPlans.length), 0, sp); saveCookPlans(); redrawPlan(); });
    });
  }
  function openUsePlan(sp) {
    var ids = sp.dishes.filter(function (id) { return byId[id]; }), today = new Date(), rows = '';
    if (!ids.length) { toast('Those recipes aren’t in Kook any more'); return; }
    for (var i = 0; i < 14; i++) {
      var d = addDays(today, i), k = ymd(d), m = plan.days[k];
      rows += '<button class="mopt" value="' + k + '"><span>' + WEEKDAY[(d.getDay() + 6) % 7].slice(0, 3) + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()] +
        '</span><small>' + (m ? 'Replaces ' + esc(mealName(m)) : 'Free') + '</small></button>';
    }
    openDialog('upTitle', '<h1 id="upTitle">' + esc(sp.name) + ' on…</h1><p>' + SLOTS[sp.slot] + ' at ' + sp.serve + ', ' + ids.length + ' dishes. Use “Add this week to grocery list” for the shopping.</p>' +
      '<div class="mvlist">' + rows + '</div><div class="row"><button type="button" class="btn" data-close="">Cancel</button></div>',
    function (k) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(k)) return;
      var finish = planChange(), slotWas = plan.sat[k];
      plan.days[k] = { recipe: ids[0], serve: sp.serve, name: sp.name };
      if (ids.length > 1) plan.days[k].extra = ids.slice(1);
      plan.sat[k] = sp.slot;
      var undo = finish(), to = ymd(mondayOf(parseYmd(k)));
      if (planShown === to) redrawPlan(); else location.hash = '#/plan/' + to;
      setTimeout(function () {
        undoToast(sp.name + ' planned for ' + dayName(k), function () {
          if (slotWas) plan.sat[k] = slotWas; else delete plan.sat[k];
          undo();
        });
      }, 50);
    });
  }
  function openSavePlan(k) {
    var m = plan.days[k], d = parseYmd(k), slot = slotOf(d), ids = dishesOf(m);
    var dlg = openDialog('spSave', '<h1 id="spSave">Save this plan</h1><p>It goes under Saved plans in Eet. Your recipes stay as they are.</p>' +
      '<input class="search" id="spName" aria-label="Name" maxlength="40" value="' + esc(m.name || dayName(k) + ' ' + SLOTS[slot].toLowerCase()) + '">' +
      '<div class="row"><button type="button" class="btn" data-close="">Cancel</button><button class="btn primary" value="save">Save</button></div>',
    function () {
      var name = dlg.querySelector('#spName').value.trim();
      if (!name) return;
      var sp = cookPlans.filter(function (p) { return norm(p.name) === norm(name); })[0];
      if (!sp) { sp = { id: uid() }; cookPlans.push(sp); }
      sp.name = name; sp.slot = slot; sp.serve = serveOf(k, m); sp.dishes = ids;
      m.name = name; savePlan(); saveCookPlans();
      route();
      toast(name + ' saved');
    });
  }

  // ---------- Settings: backup & restore ----------
  // Backup nudge: remind on the home screen when the last backup is old.
  var BACKUP_NUDGE_DAYS = 14;
  function daysSinceBackup() {
    var t = load('lastBackup', 0);
    return t ? Math.floor((Date.now() - t) / 86400000) : null;
  }
  function lastBackupLabel() {
    var d = daysSinceBackup();
    if (d === null) return 'No backup made on this phone yet.';
    return 'Last backup: ' + (d === 0 ? 'today' : d === 1 ? 'yesterday' : d + ' days ago') + '.';
  }
  function hasData() {
    return Object.keys(notes).length || grocery.length || fasting.history.length || plan && Object.keys(plan.days).length ||
      todos.lists.some(function (l) { return l.items.length; });
  }
  function backupNudge() {
    var d = daysSinceBackup();
    if (!hasData() || (d !== null && d < BACKUP_NUDGE_DAYS)) return '';
    return '<a class="nudge" href="#/settings">💾 ' + (d === null ? 'No backup yet.' : 'Last backup ' + d + ' days ago.') + ' <u>Back up now</u></a>';
  }

  function backupData() {
    return {
      app: 'home', version: 1, exported: new Date().toISOString(),
      notes: notes, grocery: grocery, fasting: fasting, todos: todos, plan: plan, cookPlans: cookPlans,
      timerPresets: presets, visSpot: load('visSpot', null), visRecent: load('visRecent', [])
    };
  }
  function backupFileName() {
    var d = new Date();
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    return 'home-backup-' + d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + '.json';
  }
  function doBackup() {
    downloadFile(JSON.stringify(backupData(), null, 2), backupFileName());
    // The browser can't tell us whether the file was really saved, so ask.
    document.getElementById('backupAsk').hidden = false;
  }
  function downloadFile(text, name) {
    var url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    var a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    var where = document.getElementById('backupWhere');
    if (where) where.hidden = false;
  }
  function doRestore(file) {
    var reader = new FileReader();
    reader.onload = function () {
      var data;
      try { data = JSON.parse(reader.result); } catch (e) { data = null; }
      if (!data || (data.app !== 'home' && data.app !== 'remmers') || typeof data.notes !== 'object' || !Array.isArray(data.grocery)) {
        toast('That file is not a Home backup'); return;
      }
      var n = 0, g = 0;
      Object.keys(data.notes || {}).forEach(function (k) {
        if (byId[k] && typeof data.notes[k] === 'string' && data.notes[k].trim()) {
          if (notes[k] !== data.notes[k]) n++;
          notes[k] = data.notes[k];
        }
      });
      var have = {};
      grocery.forEach(function (x) { have[x.recipe + '|' + x.text] = 1; });
      data.grocery.forEach(function (x) {
        if (!x || typeof x.text !== 'string') return;
        var key = (x.recipe || 'Other') + '|' + x.text;
        if (have[key]) return;
        have[key] = 1; g++;
        grocery.push({ id: uid(), text: x.text, recipe: x.recipe || 'Other', done: !!x.done });
      });
      var f = 0, bf = data.fasting;
      if (bf && typeof bf === 'object') {
        var seen = {};
        fasting.history.forEach(function (x) { seen[x.start] = 1; });
        (Array.isArray(bf.history) ? bf.history : []).forEach(function (x) {
          if (!x || typeof x.start !== 'number' || typeof x.end !== 'number' || typeof x.goal !== 'number' || seen[x.start]) return;
          seen[x.start] = 1; f++;
          fasting.history.push({ start: x.start, end: x.end, goal: x.goal });
        });
        if (!fasting.active && bf.active && typeof bf.active.start === 'number' && typeof bf.active.goal === 'number') {
          fasting.active = { start: bf.active.start, goal: bf.active.goal };
        }
        saveFasting();
      }
      var tAdded = 0;
      if (data.todos && Array.isArray(data.todos.lists)) {
        data.todos.lists.forEach(function (bl) {
          if (!bl || typeof bl.name !== 'string' || !Array.isArray(bl.items)) return;
          var mine = findList(bl.id) || todos.lists.filter(function (x) { return x.name === bl.name; })[0];
          if (!mine) { mine = { id: typeof bl.id === 'string' ? bl.id : uid(), name: bl.name, items: [] }; todos.lists.push(mine); }
          else if (!mine.items.length) mine.name = bl.name;
          var have = {};
          mine.items.forEach(function (i) { have[i.id] = 1; have['t|' + i.text] = 1; });
          bl.items.forEach(function (i) {
            if (!i || typeof i.text !== 'string' || have[i.id] || have['t|' + i.text]) return;
            mine.items.push({ id: typeof i.id === 'string' ? i.id : uid(), text: i.text, done: !!i.done }); tAdded++;
          });
        });
        saveTodos();
      }
      var pAdded = 0;
      if (data.plan && data.plan.days && typeof data.plan.days === 'object') {
        Object.keys(data.plan.days).forEach(function (k) {
          var m = data.plan.days[k];
          if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || plan.days[k] || !m) return;
          if (typeof m.recipe === 'string' && byId[m.recipe]) {
            plan.days[k] = { recipe: m.recipe };
            if (Array.isArray(m.have)) plan.days[k].have = m.have.filter(function (t) { return typeof t === 'string'; });
            if (m.x === 2) plan.days[k].x = 2;
            if (Array.isArray(m.extra)) {
              var extra = m.extra.filter(function (id) { return typeof id === 'string' && byId[id] && id !== m.recipe; });
              if (extra.length) plan.days[k].extra = extra;
            }
            if (/^\d\d:\d\d$/.test(m.serve)) plan.days[k].serve = m.serve;
            if (typeof m.name === 'string' && m.name.trim()) plan.days[k].name = m.name.slice(0, 40);
          }
          else if (typeof m.left === 'string' && byId[m.left]) plan.days[k] = { left: m.left };
          else if (typeof m.text === 'string' && m.text.trim()) plan.days[k] = { text: m.text };
          else return;
          pAdded++;
          if (data.plan.sat && Object.prototype.hasOwnProperty.call(SLOTS, data.plan.sat[k])) plan.sat[k] = data.plan.sat[k];
        });
        prunePlan(); savePlan();
      }
      if (Array.isArray(data.cookPlans)) {
        var cpAdded = 0;
        data.cookPlans.forEach(function (sp) {
          if (!sp || typeof sp.name !== 'string' || !sp.name.trim() || !Array.isArray(sp.dishes)) return;
          var ids = sp.dishes.filter(function (id) { return typeof id === 'string' && byId[id]; });
          if (!ids.length || cookPlans.some(function (p) { return norm(p.name) === norm(sp.name); })) return;
          cookPlans.push({ id: typeof sp.id === 'string' ? sp.id : uid(), name: sp.name.slice(0, 40), dishes: ids,
            slot: Object.prototype.hasOwnProperty.call(SLOTS, sp.slot) ? sp.slot : 'supper', serve: /^\d\d:\d\d$/.test(sp.serve) ? sp.serve : '18:30' });
          cpAdded++;
        });
        if (cpAdded) saveCookPlans();
      }
      var tpAdded = 0;
      if (Array.isArray(data.timerPresets)) {
        // Phone still has the starter presets? Take the backup's list as it is.
        if (load('timerPresets', null) === null && data.timerPresets.length) presets = [];
        var nFav = presets.filter(function (x) { return x.fav; }).length;
        data.timerPresets.forEach(function (bp) {
          if (!bp || typeof bp.secs !== 'number' || bp.secs < 1) return;
          var nm = typeof bp.name === 'string' ? bp.name : '';
          if (presets.some(function (x) { return x.id === bp.id || (x.name === nm && x.secs === bp.secs); })) return;
          var fav = !!bp.fav && nFav < MAX_FAVS; if (fav) nFav++;
          presets.push({ id: typeof bp.id === 'string' ? bp.id : uid(), name: nm, secs: Math.round(bp.secs), fav: fav });
          tpAdded++;
        });
        if (tpAdded) { savePresets(); tbarKey = ''; paintTimerBar(); }
      }
      if (data.visSpot && typeof data.visSpot.name === 'string' && !load('visSpot', null)) save('visSpot', data.visSpot);
      if (Array.isArray(data.visRecent) && !load('visRecent', []).length) save('visRecent', data.visRecent.filter(function (n) { return typeof n === 'string'; }).slice(0, 3));
      save('notes', notes); save('grocery', grocery); updateCartBadge();
      viewSettings();
      toast('Restored ' + n + (n === 1 ? ' note' : ' notes') + ', ' + g + (g === 1 ? ' grocery item' : ' grocery items') + ', ' + f + (f === 1 ? ' fast' : ' fasts') + ', ' + tAdded + (tAdded === 1 ? ' to-do' : ' to-dos') + ', ' + pAdded + (pAdded === 1 ? ' planned meal' : ' planned meals') + ' and ' + tpAdded + (tpAdded === 1 ? ' timer preset' : ' timer presets'));
    };
    reader.onerror = function () { toast('Could not read that file'); };
    reader.readAsText(file);
  }
  function viewSettings() {
    if (!hasRunning()) releaseWake();
    setTop('Settings', true, true, false);
    var nNotes = Object.keys(notes).length;
    var nGroc = grocery.length, nFast = fasting.history.length, nTodo = todoLeft();
    app.innerHTML =
      '<div class="stats">On this phone: ' + nNotes + (nNotes === 1 ? ' recipe note' : ' recipe notes') + ' · ' + nGroc + (nGroc === 1 ? ' grocery item' : ' grocery items') + ' · ' + nFast + (nFast === 1 ? ' fast' : ' fasts') + ' · ' + nTodo + ' to-dos</div>' +
      '<div class="card panel c-meals"><h2>Backup</h2>' +
        '<p>Saves your recipe notes, grocery list, fasting history, to-do lists, meal plan, timer presets and fishing spots as a small file in your Downloads.</p>' +
        '<p class="where">' + esc(lastBackupLabel()) + '</p>' +
        '<button class="btn primary" id="backupBtn">Make a backup</button>' +
        '<p class="where" id="backupWhere" hidden>If Chrome asks, tap <b>Download</b>. The file is saved in the <b>Files</b> app under <b>On My iPhone › Chrome</b>, named like <i>' + backupFileName() + '</i>.</p>' +
        '<div id="backupAsk" hidden><p class="where"><b>Did the file save?</b> The backup reminder only resets if you tap Yes.</p>' +
          '<div class="askrow"><button class="btn" id="backupNo">No</button><button class="btn primary" id="backupYes">Yes, it saved</button></div></div></div>' +
      '<div class="card panel c-stuff"><h2>Restore</h2>' +
        '<p>Tap the button and pick your backup file from <b>On My iPhone › Chrome</b> in Files. Loads it back in. Notes from the file replace notes for the same recipe. Grocery items, fasts, to-dos, planned meals and timer presets are added. Nothing else is deleted.</p>' +
        '<button class="btn" id="restoreBtn">Choose backup file</button>' +
        '<input type="file" id="restoreFile" accept="application/json,.json" hidden></div>' +
      '<div class="card panel c-meals"><h2>iPhone backup timer</h2>' +
        '<p>This app can only ring while it\'s open. Turn this on and, when you start a timer, you get a <b>Set</b> button that also starts the same timer in the iPhone Clock app, which rings even when the phone is locked.</p>' +
        '<label class="pbtoggle"><input type="checkbox" id="pbOn"' + (load('phoneBackup', false) ? ' checked' : '') + '> Offer an iPhone timer when I start one</label>' +
        '<p class="where"><b>One-time setup</b> in the Shortcuts app: tap <b>+</b>, name it <b>' + PHONE_SHORTCUT + '</b>, add the action <b>Start Timer</b>, tap the time and pick <b>Shortcut Input</b>, then set the unit to <b>seconds</b>.</p>' +
        '<a class="btn" href="' + phoneTimerUrl(10) + '">Test with a 10-second timer</a></div>';
    document.getElementById('backupBtn').addEventListener('click', doBackup);
    document.getElementById('backupYes').addEventListener('click', function () {
      if (save('lastBackup', Date.now())) { viewSettings(); toast('Backup noted'); }
    });
    document.getElementById('backupNo').addEventListener('click', function () {
      viewSettings(); toast('No problem. Try the backup again.');
    });
    document.getElementById('pbOn').addEventListener('change', function (e) { save('phoneBackup', e.target.checked); });
    var fileInput = document.getElementById('restoreFile');
    document.getElementById('restoreBtn').addEventListener('click', function () { fileInput.click(); });
    fileInput.addEventListener('change', function () {
      if (fileInput.files && fileInput.files[0]) doRestore(fileInput.files[0]);
      fileInput.value = '';
    });
  }

  // ---------- Vis (fishing) ----------
  // vis.js is saved for offline use with the rest of the app, but only runs when this page opens.
  var visLoading = null;
  function loadVis() {
    if (!visLoading) {
      visLoading = new Promise(function (resolve, reject) {
        var sc = document.createElement('script');
        sc.src = 'vis.js';
        sc.onload = resolve;
        sc.onerror = function () { visLoading = null; reject(); };
        document.body.appendChild(sc);
      });
    }
    return visLoading;
  }
  function viewVis() {
    setTop('Vis', true, true);
    app.dataset.view = 'vis';
    app.innerHTML = '<div class="empty">Loading…</div>';
    loadVis().then(function () {
      if (app.dataset.view === 'vis') window.HomeVis(app, { esc: esc, load: load, save: save });
    }, function () {
      if (app.dataset.view === 'vis') app.innerHTML = '<div class="empty">Couldn\'t load. Check your internet and try again.</div>';
    });
  }

  // ---------- Kitchen timers ----------
  // presets: [{ id, name, secs, fav }]  (name '' = just a time, e.g. "5m")
  // timers:  [{ id, name, secs, end: ms | null, left: ms (while paused) }]
  var presets = load('timerPresets', null);
  if (!Array.isArray(presets)) presets = [
    { id: 'p5', name: '', secs: 300, fav: true },
    { id: 'p30', name: '', secs: 1800, fav: true },
    { id: 'p60', name: '', secs: 3600, fav: true },
    { id: 'peggs', name: 'Soft eggs', secs: 360, fav: false },
    { id: 'ppasta', name: 'Pasta', secs: 600, fav: false },
    { id: 'prest', name: 'Rest the meat', secs: 600, fav: false }
  ];
  var timers = load('timers', []);
  if (!Array.isArray(timers)) timers = [];
  var MAX_FAVS = 3;
  var tbar = document.getElementById('tbar');
  var tline = document.getElementById('tline');
  var tlineFill = tline.firstElementChild;
  var timerLoop = null, tbarKey = '', tsheet = null, audioCtx = null, alarmEl = null, alarmStop = null;
  var clockIcon = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="13" r="8" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M12 9v4l2.5 2M9.5 2.5h5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>';

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function shortDur(secs) {
    var h = Math.floor(secs / 3600), m = Math.floor(secs % 3600 / 60), s = secs % 60;
    if (h) return h + 'h' + (m ? pad2(m) : '');
    if (m) return m + 'm' + (s ? pad2(s) + 's' : '');
    return s + 's';
  }
  function clockText(ms) {
    var t = Math.max(0, Math.ceil(ms / 1000));
    var h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60;
    return h ? h + ':' + pad2(m) + ':' + pad2(s) : m + ':' + pad2(s);
  }
  function leftMs(t) { return t.end ? t.end - Date.now() : t.left; }
  function fraction(t) { return Math.max(0, Math.min(1, leftMs(t) / (t.secs * 1000))); }
  function presetLabel(p) { return p.name || shortDur(p.secs); }
  function hasRunning() { return timers.some(function (t) { return t.end; }); }
  function saveTimers() { save('timers', timers); }
  function savePresets() { save('timerPresets', presets); }
  function currentRecipe() {
    var m = location.hash.match(/^#\/r\/([^/]+)/);
    return m ? byId[decodeURIComponent(m[1])] : null;
  }
  function sortedTimers() {
    return timers.slice().sort(function (a, b) {
      return (a.end ? 0 : 1) - (b.end ? 0 : 1) || leftMs(a) - leftMs(b);
    });
  }

  // Sound: phones only allow it after a tap, so we warm it up when a timer is started.
  function unlockAudio() {
    try {
      // Safari 17+: play like a media app, so the ring/silent switch doesn't mute the alarm.
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      var g = audioCtx.createGain(); g.gain.value = 0; g.connect(audioCtx.destination);
      var o = audioCtx.createOscillator(); o.connect(g); o.start(); o.stop(audioCtx.currentTime + 0.01);
    } catch (e) { /* no sound available */ }
  }
  function beepOnce() {
    if (!audioCtx) return;
    try {
      if (audioCtx.state === 'suspended') audioCtx.resume();
      var now = audioCtx.currentTime;
      // Two-tone alarm-clock pattern: hi-lo-hi-lo, short pause.
      [0, 0.18, 0.36, 0.54, 0.72, 0.9].forEach(function (d, i) {
        var o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = 'square'; o.frequency.value = i % 2 ? 1046 : 1568;
        g.gain.setValueAtTime(0.0001, now + d);
        g.gain.exponentialRampToValueAtTime(0.6, now + d + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, now + d + 0.16);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(now + d); o.stop(now + d + 0.17);
      });
    } catch (e) { /* ignore */ }
  }

  function startTimer(secs, name) {
    if (!(secs > 0)) return;
    unlockAudio();
    if (!name) {
      var r = currentRecipe();
      name = r ? r.title + ' · ' + shortDur(secs) : shortDur(secs);
    }
    timers.push({ id: uid(), name: name, secs: secs, end: Date.now() + secs * 1000, left: null });
    saveTimers();
    wakeWanted = true; requestWake();
    toast(name + ' started');
    timersChanged();
    if (load('phoneBackup', false)) offerPhoneTimer(secs, name);
  }

  // Backup: hand the timer to the iPhone Clock app via a one-time Shortcut ("Home Timer").
  // The Clock app rings loudly even when this app is closed or the phone is locked.
  var PHONE_SHORTCUT = 'Home Timer';
  function phoneTimerUrl(secs) {
    return 'shortcuts://run-shortcut?name=' + encodeURIComponent(PHONE_SHORTCUT) + '&input=text&text=' + secs;
  }
  var backupEl = null;
  function offerPhoneTimer(secs, name) {
    if (backupEl) backupEl.remove();
    var el = backupEl = document.createElement('div');
    el.className = 'pbackup';
    el.innerHTML = '<span>Back up <b>' + esc(name) + '</b> on iPhone Clock?</span>' +
      '<a class="btn primary" href="' + phoneTimerUrl(secs) + '">Set</a>' +
      '<button class="iconbtn" aria-label="No thanks">✕</button>';
    function close() { clearTimeout(t); el.remove(); if (backupEl === el) backupEl = null; }
    var t = setTimeout(close, 10000);
    el.querySelector('a').addEventListener('click', function () { setTimeout(close, 300); });
    el.querySelector('button').addEventListener('click', close);
    floatOn().appendChild(el);
  }
  function pauseTimer(id) {
    timers.forEach(function (t) {
      if (t.id !== id) return;
      if (t.end) { t.left = Math.max(0, t.end - Date.now()); t.end = null; }
      else { t.end = Date.now() + t.left; t.left = null; unlockAudio(); }
    });
    saveTimers(); timersChanged();
  }
  function adjustTimer(id, secs) {
    timers.forEach(function (t) {
      if (t.id !== id) return;
      var left = Math.max(1000, leftMs(t) + secs * 1000);
      if (t.end) t.end = Date.now() + left; else t.left = left;
      t.secs = Math.max(t.secs + secs, Math.ceil(left / 1000));
    });
    saveTimers(); timersChanged();
  }
  function cancelTimer(id) {
    timers = timers.filter(function (t) { return t.id !== id; });
    saveTimers(); timersChanged();
  }

  function timersChanged() {
    paintTimerBar();
    if (tsheet) tsheet.refresh();
    if (hasRunning() && !timerLoop) timerLoop = setInterval(timerTick, 500);
    if (!hasRunning() && timerLoop) { clearInterval(timerLoop); timerLoop = null; }
  }
  function timerTick() {
    var now = Date.now(), done = [];
    timers = timers.filter(function (t) {
      if (t.end && t.end <= now) { done.push(t); return false; }
      return true;
    });
    if (done.length) { saveTimers(); ringAlarm(done); timersChanged(); return; }
    paintTimerBar();
    if (tsheet) tsheet.tick();
  }

  function paintTimerBar() {
    var list = sortedTimers(), first = list[0];
    var onRecipes = /^#\/(recipes|r\/)/.test(location.hash);
    var favs = presets.filter(function (p) { return p.fav; }).slice(0, MAX_FAVS);
    var key = first ? 'run|' + first.id + '|' + !!first.end + '|' + list.length + '|' + first.name
      : onRecipes ? 'fav|' + favs.map(presetLabel).join(',') : 'none';
    if (key !== tbarKey) {
      tbarKey = key;
      if (first) {
        tbar.innerHTML = '<button class="trun' + (first.end ? '' : ' paused') + '" id="tOpen" title="Timers">' + clockIcon +
          '<span class="tclock"></span><span class="trname">' + esc(first.end ? first.name : 'Paused') + '</span>' +
          (list.length > 1 ? '<span class="tmore">+' + (list.length - 1) + '</span>' : '') + '</button>';
      } else if (onRecipes) {
        tbar.innerHTML = favs.map(function (p) {
          return '<button class="tchip" data-p="' + p.id + '">' + esc(presetLabel(p)) + '</button>';
        }).join('') + '<button class="tchip ticon" id="tOpen" aria-label="Timers and presets">' + clockIcon + '</button>';
      } else tbar.innerHTML = '';
      tbar.hidden = !first && !onRecipes;
      topTitle.style.opacity = tbar.hidden ? '' : 0; // no room beside the timers, but screen readers still find it
    }
    tline.hidden = !first;
    if (first) {
      tbar.querySelector('.tclock').textContent = clockText(leftMs(first));
      tlineFill.style.width = (fraction(first) * 100).toFixed(2) + '%';
      tline.className = 'tline' + (!first.end ? ' paused' : leftMs(first) <= 60000 ? ' late' : '');
    }
  }
  tbar.addEventListener('click', function (e) {
    var chip = e.target.closest('[data-p]');
    if (chip) {
      var p = presets.filter(function (x) { return x.id === chip.dataset.p; })[0];
      if (p) startTimer(p.secs, p.name || null);
      return;
    }
    if (e.target.closest('#tOpen')) openTimerSheet();
  });

  // Keep a sheet above the on-screen keyboard (any keyboard): size it to the
  // part of the screen that is actually visible, and scroll the focused box into view.
  function keepAboveKeyboard(bg) {
    var vv = window.visualViewport, sheet = bg.firstElementChild;
    function fit() {
      if (!vv) return;
      bg.style.top = vv.offsetTop + 'px';
      bg.style.height = vv.height + 'px';
      bg.style.bottom = 'auto';
      sheet.style.maxHeight = Math.round(vv.height * 0.92) + 'px';
    }
    function reveal() {
      var el = document.activeElement;
      if (!el || !bg.contains(el) || el.tagName !== 'INPUT') return;
      var r = el.getBoundingClientRect(), s = sheet.getBoundingClientRect();
      var visibleBottom = Math.min(s.bottom, vv ? vv.offsetTop + vv.height : window.innerHeight);
      if (r.bottom > visibleBottom - 12 || r.top < s.top + 12) {
        sheet.scrollTop += r.top - s.top - (visibleBottom - s.top) / 3;
      }
    }
    function onResize() { fit(); setTimeout(reveal, 50); }
    if (vv) { vv.addEventListener('resize', onResize); vv.addEventListener('scroll', fit); }
    bg.addEventListener('focusin', function () { setTimeout(reveal, 300); setTimeout(reveal, 700); });
    fit();
    return function () { if (vv) { vv.removeEventListener('resize', onResize); vv.removeEventListener('scroll', fit); } };
  }

  function openTimerSheet() {
    if (tsheet) return;
    unlockAudio();
    var bg = openSheet('Timers',
      '<div id="tsRun"></div>' +
      '<h2>Presets</h2><p>Tap to start. ★ puts it in the top bar (up to ' + MAX_FAVS + ').</p><ul class="tmlist" id="tsPre"></ul>' +
      '<h2 id="tfTitle">Custom timer</h2>' +
      '<div class="tform"><input id="tfName" aria-label="Timer name (optional)" placeholder="Name (optional)" autocomplete="off">' +
        '<div class="tnums"><label><input id="tfH" type="number" inputmode="numeric" min="0" max="99" placeholder="0"><span>h</span></label>' +
        '<label><input id="tfM" type="number" inputmode="numeric" min="0" max="59" placeholder="0"><span>min</span></label>' +
        '<label><input id="tfS" type="number" inputmode="numeric" min="0" max="59" placeholder="0"><span>sec</span></label></div></div>' +
      '<div class="row"><button class="btn" id="tfCancelEdit" hidden>Cancel</button><button class="btn" id="tfSave">Save as preset</button><button class="btn primary" id="tfStart">Start</button></div>' +
      '<div class="row"><button class="btn" id="tsClose">Close</button></div>', function () { tsheet = null; });
    bg.firstElementChild.classList.add('tsheet');
    var runEl = bg.querySelector('#tsRun'), preEl = bg.querySelector('#tsPre');

    function renderRun() {
      var list = sortedTimers();
      runEl.innerHTML = list.length ? '<h2>Running</h2><ul class="tmlist">' + list.map(function (t) {
        return '<li class="trow' + (t.end ? '' : ' paused') + '" data-id="' + t.id + '">' +
          '<input class="tnm" value="' + esc(t.name) + '" aria-label="Timer name">' +
          '<span class="tclock"></span>' +
          '<button class="tbtn" data-act="pause" aria-label="' + (t.end ? 'Pause ' : 'Resume ') + esc(t.name) + '">' + (t.end ? '❚❚' : '▶') + '</button>' +
          '<button class="tbtn" data-act="cancel" aria-label="Cancel ' + esc(t.name) + '">✕</button>' +
          '<span class="tadj"><button class="tchip" data-act="minus">−1m</button><button class="tchip" data-act="plus">+1m</button></span>' +
          '<span class="tline"><span></span></span></li>';
      }).join('') + '</ul>' : '';
      tickRun();
    }
    function tickRun() {
      runEl.querySelectorAll('.trow').forEach(function (li) {
        var t = timers.filter(function (x) { return x.id === li.dataset.id; })[0]; if (!t) return;
        li.querySelector('.tclock').textContent = clockText(leftMs(t));
        var line = li.querySelector('.tline');
        line.className = 'tline' + (!t.end ? ' paused' : leftMs(t) <= 60000 ? ' late' : '');
        line.firstElementChild.style.width = (fraction(t) * 100).toFixed(2) + '%';
      });
    }
    function renderPre() {
      preEl.innerHTML = presets.length ? presets.map(function (p) {
        return '<li class="prow" data-id="' + p.id + '">' +
          '<button class="tstar' + (p.fav ? ' on' : '') + '" data-act="fav" aria-pressed="' + !!p.fav + '" aria-label="Show ' + esc(presetLabel(p)) + ' in top bar">' + (p.fav ? '★' : '☆') + '</button>' +
          '<button class="pstart" data-act="start"><span>' + esc(presetLabel(p)) + '</span>' + (p.name ? '<small>' + shortDur(p.secs) + '</small>' : '') + '</button>' +
          '<button class="tbtn" data-act="edit" aria-label="Edit ' + esc(presetLabel(p)) + '">✎</button>' +
          '<button class="tbtn" data-act="del" aria-label="Delete ' + esc(presetLabel(p)) + '">✕</button></li>';
      }).join('') : '<li class="empty">No presets yet. Make one below.</li>';
    }
    renderRun(); renderPre();

    runEl.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]'); if (!b) return;
      var id = b.closest('[data-id]').dataset.id;
      var act = b.dataset.act;
      if (act === 'pause') pauseTimer(id);
      else if (act === 'minus') adjustTimer(id, -60);
      else if (act === 'plus') adjustTimer(id, 60);
      else cancelTimer(id);
    });
    runEl.addEventListener('change', function (e) {
      if (!e.target.classList.contains('tnm')) return;
      var id = e.target.closest('[data-id]').dataset.id, v = e.target.value.trim();
      timers.forEach(function (t) { if (t.id === id && v) t.name = v; });
      saveTimers(); tbarKey = ''; paintTimerBar();
    });
    preEl.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]'); if (!b) return;
      var id = b.closest('[data-id]').dataset.id;
      var p = presets.filter(function (x) { return x.id === id; })[0]; if (!p) return;
      if (b.dataset.act === 'start') { startTimer(p.secs, p.name || null); return; }
      if (b.dataset.act === 'edit') { editPreset(p); return; }
      if (b.dataset.act === 'fav') {
        if (!p.fav && presets.filter(function (x) { return x.fav; }).length >= MAX_FAVS) { toast('Top bar is full. Unstar one first.'); return; }
        p.fav = !p.fav;
      } else if (b.dataset.act === 'del') {
        var at = presets.indexOf(p);
        presets = presets.filter(function (x) { return x !== p; });
        if (editing === p) stopEditing();
        undoToast(presetLabel(p) + ' deleted', function () {
          // Another preset may have taken its place in the top bar meanwhile.
          if (p.fav && presets.filter(function (x) { return x.fav; }).length >= MAX_FAVS) p.fav = false;
          presets.splice(at, 0, p);
          savePresets(); renderPre(); paintTimerBar();
        });
      }
      savePresets(); renderPre(); paintTimerBar();
    });

    function formSecs() {
      var n = function (id) { return Math.max(0, parseInt(bg.querySelector(id).value, 10) || 0); };
      return n('#tfH') * 3600 + n('#tfM') * 60 + n('#tfS');
    }
    function clearForm() { ['#tfName', '#tfH', '#tfM', '#tfS'].forEach(function (id) { bg.querySelector(id).value = ''; }); }
    var editing = null;
    var saveBtn = bg.querySelector('#tfSave'), cancelEditBtn = bg.querySelector('#tfCancelEdit');
    function editPreset(p) {
      editing = p;
      bg.querySelector('#tfName').value = p.name;
      bg.querySelector('#tfH').value = Math.floor(p.secs / 3600) || '';
      bg.querySelector('#tfM').value = Math.floor(p.secs % 3600 / 60) || '';
      bg.querySelector('#tfS').value = p.secs % 60 || '';
      bg.querySelector('#tfTitle').textContent = 'Edit ' + presetLabel(p);
      saveBtn.textContent = 'Save'; cancelEditBtn.hidden = false;
      var sheetEl = bg.firstElementChild, title = bg.querySelector('#tfTitle');
      sheetEl.scrollTop += title.getBoundingClientRect().top - sheetEl.getBoundingClientRect().top - 8;
    }
    function stopEditing() {
      editing = null; clearForm();
      bg.querySelector('#tfTitle').textContent = 'Custom timer';
      saveBtn.textContent = 'Save as preset'; cancelEditBtn.hidden = true;
    }
    cancelEditBtn.addEventListener('click', stopEditing);
    bg.querySelector('#tfStart').addEventListener('click', function () {
      var s = formSecs(); if (!s) { toast('Set a time first'); return; }
      startTimer(s, bg.querySelector('#tfName').value.trim() || null);
      if (editing) stopEditing(); else clearForm();
    });
    bg.querySelector('#tfSave').addEventListener('click', function () {
      var s = formSecs(); if (!s) { toast('Set a time first'); return; }
      var name = bg.querySelector('#tfName').value.trim();
      if (editing) {
        editing.name = name; editing.secs = s;
        savePresets(); renderPre(); paintTimerBar();
        toast(presetLabel(editing) + ' updated'); stopEditing();
        return;
      }
      var p = { id: uid(), name: name, secs: s, fav: false };
      presets.push(p); savePresets(); renderPre(); clearForm();
      toast(presetLabel(p) + ' saved');
    });

    bg.querySelector('#tsClose').addEventListener('click', function () { bg.close(); });
    tsheet = { refresh: renderRun, tick: tickRun };
  }

  function ringAlarm(done) {
    if (backupEl) { backupEl.remove(); backupEl = null; }
    if (navigator.vibrate) navigator.vibrate([400, 200, 400, 200, 400]);
    if (!alarmEl) {
      alarmEl = document.createElement('dialog'); // opened last, so it sits on top of any pop-up
      alarmEl.className = 'alarm-full';
      alarmEl.setAttribute('role', 'alertdialog');
      alarmEl.setAttribute('aria-label', 'Timer done');
      alarmEl.innerHTML = '<div class="abell">⏰</div><h2>Time\'s up!</h2><ul class="anames"></ul>' +
        '<button class="astop" id="aOk">Stop</button><button class="asnooze" id="aSnooze">+1 min</button>';
      document.body.appendChild(alarmEl);
      alarmEl.addEventListener('close', function () { if (this === alarmEl) alarmStop(); });
      alarmEl.showModal();
      alarmEl.done = [];
      alarmEl.paint = function () {
        alarmEl.querySelector('.anames').innerHTML = alarmEl.done.map(function (t) {
          return '<li><b>' + esc(t.name) + '</b><span>done ' + clockText(Date.now() - t.end) + ' ago</span></li>';
        }).join('');
      };
      var beeps = 0;
      beepOnce();
      // Keeps ringing until Stop is tapped.
      var loop = setInterval(function () {
        beeps++;
        beepOnce();
        alarmEl.paint();
        if (navigator.vibrate && beeps % 2 === 0) navigator.vibrate([400, 200, 400]);
      }, 1400);
      alarmStop = function () {
        clearInterval(loop);
        if (navigator.vibrate) navigator.vibrate(0);
        alarmEl.remove(); alarmEl = null;
      };
      alarmEl.querySelector('#aOk').addEventListener('click', function () { alarmStop(); });
      alarmEl.querySelector('#aSnooze').addEventListener('click', function () {
        var again = alarmEl.done;
        alarmStop();
        again.forEach(function (t) {
          timers.push({ id: uid(), name: t.name, secs: 60, end: Date.now() + 60000, left: null });
        });
        saveTimers(); timersChanged();
      });
    }
    alarmEl.done = alarmEl.done.concat(done.map(function (t) { return { name: t.name, end: t.end || Date.now() }; }));
    alarmEl.paint();
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && timers.length) timerTick();
  });

  // ---------- Router ----------
  var recipeBack = '#/recipes'; // Back on a recipe goes to the list it was opened from
  function route() {
    var h = location.hash.replace(/^#\/?/, '');
    var parts = h.split('/');
    rememberPlace();
    stopTick();
    closeDialogs();
    app.dataset.view = '';
    var keepsAwake = parts[0] === 'r' || parts[0] === 'list' || parts[0] === 'cook' || (parts[0] === 'todo' && parts[1]);
    if (!keepsAwake && !hasRunning()) releaseWake();
    if (parts[0] === 'recipes' || parts[0] === 'make') recipeBack = '#/' + parts[0];
    if (parts[0] === 'recipes') viewRecipes();
    else if (parts[0] === 'make') viewMake();
    else if (parts[0] === 'r' && parts[1]) viewRecipe(decodeURIComponent(parts[1]));
    else if (parts[0] === 'list') viewList();
    else if (parts[0] === 'settings') viewSettings();
    else if (parts[0] === 'fast') viewFast();
    else if (parts[0] === 'todo' && parts[1]) viewTodo(decodeURIComponent(parts[1]));
    else if (parts[0] === 'todo') viewTodoLists();
    else if (parts[0] === 'plan') viewPlan(parts[1] || null);
    else if (parts[0] === 'cook' && parts[1]) viewCook(parts[1]);
    else if (parts[0] === 'vis') viewVis();
    else viewHub();
    tbarKey = ''; paintTimerBar();
    shownRecipe = parts[0] === 'r' && currentRecipe() ? currentRecipe().id : null;
    paintOpenBar();
    lastY = (openEntry(shownRecipe) || { y: 0 }).y || 0;
    window.scrollTo(0, lastY);
  }
  backBtn.addEventListener('click', function () {
    var h = location.hash;
    if (h.indexOf('#/r/') === 0) location.hash = recipeBack;
    else if (h === '#/make') location.hash = '#/recipes';
    else if (h.indexOf('#/todo/') === 0) location.hash = '#/todo';
    else if (h.indexOf('#/cook/') === 0) location.hash = '#/plan/' + h.slice(7);
    else location.hash = '#/';
  });
  window.addEventListener('hashchange', route);
  updateCartBadge();
  route();
  if (openEntry(shownRecipe) && lastY) keepStartPlace(shownRecipe, lastY);
  if (timers.length) { timerTick(); timersChanged(); }
  // When the app opens on a kept recipe, the fonts arrive after the first draw and change its height.
  // Go to the saved place again then, unless the page has been touched already.
  function keepStartPlace(id, y) {
    var moved = false;
    ['pointerdown', 'touchstart', 'wheel', 'keydown'].forEach(function (ev) {
      window.addEventListener(ev, function () { moved = true; }, { capture: true, once: true, passive: true });
    });
    function again() { if (!moved && shownRecipe === id) window.scrollTo(0, y); }
    if (document.fonts) document.fonts.ready.then(again);
    window.addEventListener('load', function () {
      again();
      if (document.fonts) document.fonts.ready.then(again);
    });
  }

  // ---------- Offline support ----------
  // Ask the browser to keep Home's data and not clear it when the phone is low on space.
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    // When an update has just been saved, show it straight away, but only if nothing has been
    // touched yet and no alarm is ringing. Otherwise it shows the next time the app opens.
    var touched = false, updating = !!navigator.serviceWorker.controller;
    ['pointerdown', 'keydown'].forEach(function (ev) {
      document.addEventListener(ev, function () { touched = true; }, { capture: true, once: true });
    });
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (updating && !touched && !alarmEl) { updating = false; location.reload(); }
    });
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
})();
