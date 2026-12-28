/* Runs in <head>, before anything is drawn, so a saved choice never flashes. Night unless the visitor chose day.
   The choice is kept in this browser only. */
(function () {
  'use strict';
  var root = document.documentElement;
  function saved() { try { return localStorage.getItem('theme'); } catch (e) { return null; } }
  function now() { return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; }
  root.setAttribute('data-theme', saved() === 'light' ? 'light' : 'dark');

  function bar() { // the browser's own top bar follows the page
    var m = document.querySelector('meta[name=theme-color]');
    if (!m) { m = document.createElement('meta'); m.name = 'theme-color'; document.head.appendChild(m); }
    // Read the finished colour, not one halfway through a fade, and as plain rgb so every browser accepts it.
    var probe = document.createElement('i'); probe.style.cssText = 'position:absolute;transition:none;background:var(' + (document.querySelector('.top') ? '--hero' : '--bg') + ')';
    document.body.appendChild(probe);
    var c = document.createElement('canvas'); c.width = c.height = 1; var x = c.getContext('2d');
    x.fillStyle = getComputedStyle(probe).backgroundColor; x.fillRect(0, 0, 1, 1); probe.remove();
    var p = x.getImageData(0, 0, 1, 1).data; m.content = 'rgb(' + p[0] + ', ' + p[1] + ', ' + p[2] + ')';
  }
  window.ddBar = bar;

  function label(b) { b.setAttribute('aria-label', now() === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'); b.title = b.getAttribute('aria-label'); }
  function flip(b) {
    var next = now() === 'dark' ? 'light' : 'dark';
    function set() { root.setAttribute('data-theme', next); label(b); bar(); }
    try { localStorage.setItem('theme', next); } catch (e) {}
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
      root.classList.add('to-' + next);
      var done = function () { root.classList.remove('to-' + next); };
      document.startViewTransition(set).finished.then(done, done);
    } else set();
  }
  function start() {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'sky';
    b.innerHTML = '<svg class="sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.700"/><path d="M11 1.500h2v3.200h-2zM11 19.300h2v3.200h-2zM1.500 11h3.200v2H1.500zM19.300 11h3.200v2h-3.200zM4.600 3.200l2.300 2.300-1.400 1.400-2.300-2.300zM18.500 17.100l2.300 2.300-1.400 1.400-2.300-2.300zM19.400 3.200l1.400 1.400-2.300 2.300-1.400-1.400zM5.500 17.100l1.400 1.400-2.300 2.300-1.400-1.400z"/></svg>' +
      '<svg class="moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.500 14.600A9 9 0 0 1 9.400 3.500a.6.6 0 0 0-.8-.7 9.700 9.700 0 1 0 12.600 12.600.6.6 0 0 0-.7-.8z"/></svg>';
    label(b); b.onclick = function () { flip(b); };
    var pill = document.querySelector('.top .pill');
    if (pill) { var g = document.createElement('div'); g.className = 'right'; pill.parentNode.insertBefore(g, pill); g.appendChild(b); g.appendChild(pill); }
    else { b.className += ' float'; document.body.style.position = 'relative'; document.body.appendChild(b); }
    bar();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
