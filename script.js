/* =====================================================================
   The Product Wrap-Up — interaction script
   - Per-chapter Quick/Deep mode toggle
   - Global mode toggle (sets all chapters)
   - Search (filters topics + highlights matches)
   - Interview Q&A reveal
   - Sidebar active link on scroll
   - "/" keyboard shortcut for search
   ===================================================================== */

(function () {
  'use strict';

  /* ---------- Per-chapter mode toggle ---------- */
  document.querySelectorAll('[data-chapter-mode]').forEach(function (group) {
    var chapter = group.closest('.chapter');
    if (!chapter) return;
    group.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-mode]');
      if (!btn) return;
      var mode = btn.dataset.mode;
      chapter.dataset.mode = mode;
      group.querySelectorAll('button').forEach(function (b) {
        b.classList.toggle('is-active', b === btn);
      });
    });
  });

  /* ---------- Global mode toggle (top bar) ---------- */
  var globalBtns = document.querySelectorAll('[data-global-mode]');
  globalBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var mode = btn.dataset.globalMode;
      globalBtns.forEach(function (b) {
        b.classList.toggle('is-active', b === btn);
      });
      document.querySelectorAll('.chapter').forEach(function (ch) {
        ch.dataset.mode = mode;
        ch.querySelectorAll('[data-chapter-mode] button').forEach(function (b) {
          b.classList.toggle('is-active', b.dataset.mode === mode);
        });
      });
    });
  });

  /* ---------- Interview Q reveal ---------- */
  document.querySelectorAll('.interview-q .interview-reveal').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var q = btn.closest('.interview-q');
      var open = q.classList.toggle('is-open');
      btn.firstElementChild.textContent = '▸';
      btn.lastChild.textContent = open ? ' Hide framework hint' : ' Show framework hint';
    });
  });

  /* ---------- Search ---------- */
  var input = document.getElementById('search');
  if (input) {
    var clearHighlights = function () {
      document.querySelectorAll('mark.search-match').forEach(function (m) {
        var parent = m.parentNode;
        parent.replaceChild(document.createTextNode(m.textContent), m);
        parent.normalize();
      });
    };

    var highlightIn = function (root, term) {
      var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode: function (n) {
          if (!n.nodeValue || !n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
          if (n.parentNode.closest('script, style, .topbar, .sidebar')) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      });
      var nodes = [];
      var node;
      while ((node = walker.nextNode())) nodes.push(node);
      var rx = new RegExp('(' + term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi');
      nodes.forEach(function (n) {
        var v = n.nodeValue;
        if (!rx.test(v)) return;
        rx.lastIndex = 0;
        var frag = document.createDocumentFragment();
        var last = 0;
        var m;
        while ((m = rx.exec(v)) !== null) {
          if (m.index > last) frag.appendChild(document.createTextNode(v.slice(last, m.index)));
          var mark = document.createElement('mark');
          mark.className = 'search-match';
          mark.textContent = m[0];
          frag.appendChild(mark);
          last = m.index + m[0].length;
        }
        if (last < v.length) frag.appendChild(document.createTextNode(v.slice(last)));
        n.parentNode.replaceChild(frag, n);
      });
    };

    var run = function () {
      var term = (input.value || '').trim();
      clearHighlights();
      // unhide everything first
      document.querySelectorAll('.topic, .page, .chapter-opener').forEach(function (el) {
        el.classList.remove('search-hidden');
      });
      if (term.length < 2) return;
      // Filter topics + pages: hide ones without the term
      var candidates = document.querySelectorAll('.topic, .page, .chapter-opener');
      var firstHit = null;
      candidates.forEach(function (el) {
        var txt = el.textContent.toLowerCase();
        if (txt.indexOf(term.toLowerCase()) === -1) {
          el.classList.add('search-hidden');
        } else {
          highlightIn(el, term);
          if (!firstHit) firstHit = el;
        }
      });
      if (firstHit) {
        var y = firstHit.getBoundingClientRect().top + window.scrollY - 90;
        window.scrollTo({ top: y, behavior: 'smooth' });
      }
    };

    var t;
    input.addEventListener('input', function () {
      clearTimeout(t);
      t = setTimeout(run, 160);
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        input.value = '';
        run();
        input.blur();
      }
    });
  }

  /* ---------- Keyboard shortcut: "/" focuses search ---------- */
  document.addEventListener('keydown', function (e) {
    if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
    var tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    e.preventDefault();
    if (input) input.focus();
  });

  /* ---------- Sidebar active link on scroll ---------- */
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll('.sidebar a[href^="#"]'));
  if (tocLinks.length && 'IntersectionObserver' in window) {
    var byId = {};
    tocLinks.forEach(function (a) {
      var id = a.getAttribute('href').slice(1);
      byId[id] = a;
    });
    var setActive = function (id) {
      tocLinks.forEach(function (a) { a.classList.remove('is-active'); });
      if (byId[id]) byId[id].classList.add('is-active');
    };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting && entry.intersectionRatio > 0.2) {
          setActive(entry.target.id);
        }
      });
    }, { rootMargin: '-30% 0px -55% 0px', threshold: [0, 0.2, 0.5, 1] });
    Object.keys(byId).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) io.observe(el);
    });
  }
})();
