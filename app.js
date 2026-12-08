(function () {
  'use strict';

  var RECIPES = window.RECIPES || [];
  var byId = {};
  RECIPES.forEach(function (r) { byId[r.id] = r; });

  var CATS = [
    { id: 'all', label: 'All' },
    { id: 'meals', label: 'Meals' },
    { id: 'stuff', label: 'Stuff' },
    { id: 'nommies', label: 'Nommies' }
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
  var cartCount = document.getElementById('cartCount');
  var toastEl = document.getElementById('toast');

  // ---------- Storage ----------
  function load(key, fallback) {
    try { var v = localStorage.getItem('remmers:' + key); return v ? JSON.parse(v) : fallback; }
    catch (e) { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem('remmers:' + key, JSON.stringify(value)); } catch (e) { /* ignore */ }
  }

  var filters = load('filters', { cat: 'all', methods: [], q: '' });
  var grocery = load('grocery', []); // [{id, text, recipe, done}]
  var keepAwake = load('keepAwake', true);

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
    toastEl.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
  }
  function titleHtml(r, cls) {
    return '<div class="title-block ' + (cls || '') + '">' +
      '<div class="big-title">' + esc(r.title) + '</div>' +
      (r.sub ? '<div class="script">' + esc(r.sub) + '</div>' : '') +
      '</div>';
  }
  function methodIcon(m) {
    return '<img class="method-icon" src="icons/' + m + '.png" alt="' + esc(methodLabel[m] || '') + '" title="' + esc(methodLabel[m] || '') + '">';
  }
  function updateCartBadge() {
    var open = grocery.filter(function (g) { return !g.done; }).length;
    cartCount.textContent = open;
    cartCount.hidden = open === 0;
  }
  function setTop(title, showBack, showCart) {
    topTitle.textContent = title || '';
    backBtn.hidden = !showBack;
    cartBtn.style.visibility = showCart === false ? 'hidden' : 'visible';
  }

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
      '<img class="cover" src="img/cover.jpg" alt="Remmers Kook">' +
      '<div class="tiles">' +
        '<a class="tile c-meals" href="#/recipes"><div class="big-title">Kook</div><div class="script">Recipes</div></a>' +
        '<a class="tile c-stuff" href="#/list"><div class="big-title">Lys</div><div class="script">Grocery List</div></a>' +
        '<div class="tile wide soon">More things coming later…</div>' +
      '</div>';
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
      '<input class="search" id="q" type="search" placeholder="Search recipes or ingredients…" autocomplete="off" value="' + esc(filters.q) + '">' +
      '<div class="pills" id="cats">' + CATS.map(function (c) {
        return '<button class="pill p-' + c.id + (filters.cat === c.id ? ' on' : '') + '" data-cat="' + c.id + '">' + c.label + '</button>';
      }).join('') + '</div>' +
      '<div class="pills methods" id="methods">' + METHODS.map(function (m) {
        return '<button class="pill mchip' + (filters.methods.indexOf(m.id) > -1 ? ' on' : '') + '" data-m="' + m.id + '"><img src="icons/' + m.id + '.png" alt="">' + m.label + '</button>';
      }).join('') + '</div>' +
      '<div class="count" id="count"></div>' +
      '<div class="rlist" id="rlist"></div>';

    var q = document.getElementById('q');
    q.addEventListener('input', function () { filters.q = q.value; save('filters', filters); renderList(); });
    document.getElementById('cats').addEventListener('click', function (e) {
      var b = e.target.closest('[data-cat]'); if (!b) return;
      filters.cat = b.dataset.cat; save('filters', filters);
      this.querySelectorAll('.pill').forEach(function (p) { p.classList.toggle('on', p === b); });
      renderList();
    });
    document.getElementById('methods').addEventListener('click', function (e) {
      var b = e.target.closest('[data-m]'); if (!b) return;
      var m = b.dataset.m, i = filters.methods.indexOf(m);
      if (i > -1) filters.methods.splice(i, 1); else filters.methods.push(m);
      b.classList.toggle('on', i === -1); save('filters', filters);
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
      return '<a class="card rcard c-' + r.cat + '" href="#/r/' + r.id + '">' + methodIcon(r.method) + titleHtml(r) + '</a>';
    }).join('') : '<div class="empty">No recipes match. Try another search or filter.</div>';
  }

  function viewRecipe(id) {
    var r = byId[id];
    if (!r) { location.hash = '#/recipes'; return; }
    setTop('', true, true);
    var ticks = load('ticks:' + id, {});

    var html = '<article class="card rdetail c-' + r.cat + '">' + methodIcon(r.method) + titleHtml(r) +
      '<div class="actions">' +
        '<button class="btn primary" id="addList"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>Add to grocery list</button>' +
        (wakeSupported ? '<button class="btn" id="wakeBtn"></button>' : '') +
        '<button class="btn" id="resetTicks">Reset ticks</button>' +
      '</div>';

    r.sections.forEach(function (s, si) {
      html += '<section class="section"><h3>' + esc(s.h) + ':</h3>';
      if (s.type === 'note') {
        html += '<ul class="notes">' + s.items.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>';
      } else {
        var isStep = s.type === 'step';
        html += '<ul class="ticklist' + (isStep ? ' steps' : '') + '">' + s.items.map(function (t, ii) {
          var key = si + '.' + ii, done = !!ticks[key];
          return '<li data-k="' + key + '" class="' + (done ? 'done' : '') + '" role="checkbox" aria-checked="' + done + '" tabindex="0">' +
            '<span class="tick">' + (done ? '✓' : (isStep ? (ii + 1) : '')) + '</span><span class="txt">' + esc(t) + '</span></li>';
        }).join('') + '</ul>';
      }
      html += '</section>';
    });
    html += '<div class="hint">Tap an ingredient or step to tick it off.</div></article>';
    app.innerHTML = html;

    app.querySelectorAll('.ticklist').forEach(function (ul) {
      var isStep = ul.classList.contains('steps');
      ul.addEventListener('click', function (e) {
        var li = e.target.closest('li[data-k]'); if (!li) return;
        var k = li.dataset.k, done = !ticks[k];
        if (done) ticks[k] = 1; else delete ticks[k];
        save('ticks:' + id, ticks);
        li.classList.toggle('done', done);
        li.setAttribute('aria-checked', done);
        li.querySelector('.tick').textContent = done ? '✓' : (isStep ? (+k.split('.')[1] + 1) : '');
      });
    });
    document.getElementById('resetTicks').addEventListener('click', function () {
      save('ticks:' + id, {}); viewRecipe(id); toast('Ticks cleared');
    });
    document.getElementById('addList').addEventListener('click', function () { openAddSheet(r); });

    var wakeBtn = document.getElementById('wakeBtn');
    if (wakeBtn) {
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
      if (keepAwake) { wakeWanted = true; requestWake(); }
    }
  }

  function openAddSheet(r) {
    var items = [];
    r.sections.forEach(function (s) {
      if (s.type === 'ing') s.items.forEach(function (t) { items.push(t); });
    });
    var bg = document.createElement('div');
    bg.className = 'sheet-bg';
    bg.innerHTML = '<div class="sheet" role="dialog" aria-label="Add to grocery list">' +
      '<h2>Add to grocery list</h2><p>Untick anything you already have.</p>' +
      '<ul class="ticklist">' + items.map(function (t, i) {
        return '<li data-i="' + i + '" class="done-in"><span class="tick">✓</span><span class="txt">' + esc(t) + '</span></li>';
      }).join('') + '</ul>' +
      '<div class="row"><button class="btn" id="sCancel">Cancel</button><button class="btn primary" id="sAdd"></button></div></div>';
    document.body.appendChild(bg);

    var chosen = items.map(function () { return true; });
    var addBtn = bg.querySelector('#sAdd');
    function paint() {
      var n = chosen.filter(Boolean).length;
      addBtn.textContent = 'Add ' + n + (n === 1 ? ' item' : ' items');
      addBtn.disabled = n === 0;
    }
    bg.querySelectorAll('li').forEach(function (li) {
      var tick = li.querySelector('.tick');
      tick.style.background = 'var(--ink)'; tick.style.color = '#fff';
      li.addEventListener('click', function () {
        var i = +li.dataset.i; chosen[i] = !chosen[i];
        tick.textContent = chosen[i] ? '✓' : '';
        tick.style.background = chosen[i] ? 'var(--ink)' : '';
        tick.style.color = chosen[i] ? '#fff' : '';
        li.style.color = chosen[i] ? '' : 'var(--muted)';
        paint();
      });
    });
    paint();
    function close() { bg.remove(); }
    bg.addEventListener('click', function (e) { if (e.target === bg) close(); });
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
      return '\n*' + k + '*\n' + groups[k].map(function (t) { return '• ' + t; }).join('\n');
    }).join('\n');
  }

  function viewList() {
    releaseWake();
    setTop('Grocery List', true, false);
    var groups = {}, order = [];
    grocery.forEach(function (g) {
      var k = g.recipe || 'Other';
      if (!groups[k]) { groups[k] = []; order.push(k); }
      groups[k].push(g);
    });
    var canShare = !!navigator.share;
    var html =
      '<form class="addrow" id="addForm"><input id="newItem" placeholder="Add an item…" autocomplete="off"><button class="btn primary" type="submit">Add</button></form>' +
      '<div class="gactions">' +
        '<button class="btn wa" id="waBtn"><svg viewBox="0 0 24 24" width="18" height="18"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.3.8 3.2.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.5-.3z"/></svg>Send on WhatsApp</button>' +
        (canShare ? '<button class="btn" id="shareBtn">Share…</button>' : '') +
        '<button class="btn" id="copyBtn">Copy</button>' +
        '<button class="btn" id="clearDone">Clear ticked</button>' +
        '<button class="btn" id="clearAll">Clear all</button>' +
      '</div>';
    if (!grocery.length) {
      html += '<div class="empty">Your list is empty.<br>Open a recipe and tap “Add to grocery list”.</div>';
    } else {
      html += '<div class="glist">' + order.map(function (k) {
        var r = RECIPES.filter(function (x) { return (x.title + (x.sub ? ' ' + x.sub : '')) === k; })[0];
        return '<div class="card group c-' + (r ? r.cat : 'stuff') + '"><h3>' + esc(k) + '</h3><ul class="ticklist">' +
          groups[k].map(function (g) {
            return '<li data-id="' + g.id + '" class="' + (g.done ? 'done' : '') + '"><span class="tick">' + (g.done ? '✓' : '') + '</span><span class="txt">' + esc(g.text) + '</span><button class="del" data-del="' + g.id + '" aria-label="Remove">×</button></li>';
          }).join('') + '</ul></div>';
      }).join('') + '</div>';
    }
    app.innerHTML = html;

    document.getElementById('addForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var inp = document.getElementById('newItem'), t = inp.value.trim();
      if (!t) return;
      grocery.push({ id: uid(), text: t, recipe: 'Other', done: false });
      save('grocery', grocery); updateCartBadge(); viewList();
      document.getElementById('newItem').focus();
    });
    var gl = app.querySelector('.glist');
    if (gl) gl.addEventListener('click', function (e) {
      var del = e.target.closest('[data-del]');
      if (del) {
        grocery = grocery.filter(function (g) { return g.id !== del.dataset.del; });
        save('grocery', grocery); updateCartBadge(); viewList(); return;
      }
      var li = e.target.closest('li[data-id]'); if (!li) return;
      var g = grocery.filter(function (x) { return x.id === li.dataset.id; })[0]; if (!g) return;
      g.done = !g.done; save('grocery', grocery); updateCartBadge();
      li.classList.toggle('done', g.done); li.querySelector('.tick').textContent = g.done ? '✓' : '';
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
      grocery = grocery.filter(function (g) { return !g.done; });
      save('grocery', grocery); updateCartBadge(); viewList(); toast('Ticked items cleared');
    });
    document.getElementById('clearAll').addEventListener('click', function () {
      if (!grocery.length) return;
      var prev = grocery.slice();
      grocery = []; save('grocery', grocery); updateCartBadge(); viewList();
      // Undo instead of a confirm dialog
      toastEl.innerHTML = 'List cleared · <u id="undo" style="cursor:pointer">Undo</u>';
      toastEl.style.pointerEvents = 'auto';
      toastEl.classList.add('show');
      clearTimeout(toast._t);
      toast._t = setTimeout(function () { toastEl.classList.remove('show'); toastEl.style.pointerEvents = ''; }, 5000);
      document.getElementById('undo').addEventListener('click', function () {
        grocery = prev; save('grocery', grocery); updateCartBadge(); viewList();
        toastEl.classList.remove('show'); toastEl.style.pointerEvents = '';
      });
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

  // ---------- Router ----------
  function route() {
    var h = location.hash.replace(/^#\/?/, '');
    var parts = h.split('/');
    if (parts[0] !== 'r') releaseWake();
    if (parts[0] === 'recipes') viewRecipes();
    else if (parts[0] === 'r' && parts[1]) viewRecipe(decodeURIComponent(parts[1]));
    else if (parts[0] === 'list') viewList();
    else viewHub();
    window.scrollTo(0, 0);
  }
  backBtn.addEventListener('click', function () {
    var h = location.hash;
    if (h.indexOf('#/r/') === 0) location.hash = '#/recipes';
    else location.hash = '#/';
  });
  window.addEventListener('hashchange', route);
  updateCartBadge();
  route();

  // ---------- Offline support ----------
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
})();
