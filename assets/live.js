/* The live countdown on the homepage and /countdown/. Nothing is stored or sent.
   A shared countdown lives entirely after the # in its link, so it never reaches a server:
   #n=<name>&d=YYYY-MM-DD&p=<photo>&c=<day it was made>, or u=<epoch ms> instead of d when an exact time was set. */
(function () {
  'use strict';
  var PICS = {
    beach:   ['#0B4A4F', '#FFE3A3', 'Beach',         'Beach trip',      64, 'plane', 38],
    town:    ['#5A2A1B', '#FFD9A0', 'Old town',      'Lisbon',           41, 'plane', 55],
    wedding: ['#4A2211', '#FFC98A', 'Couple at sunset', 'Our wedding',   128, 'heart', 61],
    concert: ['#30100D', '#FFAA72', 'Concert',       'The concert',      19, 'note', 72],
    flight:  ['#2C2E3F', '#F3D9B5', 'Plane window',  'Flying home',      12, 'plane', 80],
    road:    ['#47243A', '#FFBE99', 'Open road',     'Road trip',        33, 'plane', 47],
    home:    ['#3A2110', '#FFC46B', 'Cosy window',   'First day off',     9, 'house', 66]
  };
  var ICONS = {
    plane: 'M22 12c0-.9-.7-1.5-1.6-1.5H15L9.6 2H7.4l2.8 8.500H5.300L3.500 8H2l1.100 4L2 16h1.500l1.800-2.500h4.900L7.400 22h2.200L15 13.500h5.400c.9 0 1.600-.6 1.600-1.500z',
    heart: 'M12 21C5 15.500 2 12.300 2 8.300 2 5.300 4.300 3 7.200 3c1.900 0 3.700 1 4.800 2.700C13.100 4 14.900 3 16.800 3 19.700 3 22 5.300 22 8.300c0 4-3 7.200-10 12.700z',
    note: 'M9 3.500v11.700A3.800 3.800 0 1 0 11 18.500V8l8-1.700v6.900a3.800 3.800 0 1 0 2 3.300V1z',
    house: 'M12 2.500 1.500 11.500l1.300 1.500L4.500 11.600V21h6v-6h3v6h6v-9.400l1.700 1.400 1.300-1.500z'
  };
  var $ = function (id) { return document.getElementById(id); };
  var root = document.documentElement, card = $('card'); if (!card) return;
  var name = $('f-name'), date = $('f-date'), time = $('f-time'), said = $('said');
  var state = { n: '', at: null, timed: false, p: 'beach', c: null }, touched = false;

  function pad(x) { return (x < 10 ? '0' : '') + x; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parse(s, t) {
    var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); if (!m) return null;
    var h = /^(\d\d):(\d\d)/.exec(t || '');
    var d = new Date(+m[1], +m[2] - 1, +m[3], h ? +h[1] : 0, h ? +h[2] : 0);
    return isNaN(d) || d.getDate() !== +m[3] ? null : d;
  }
  function inDays(n) { var d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function days(a, b) { // whole calendar days, safe across clock changes
    return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
  }

  // Digits roll to their new value, the way numbers change inside the app.
  function number(text) {
    var el = $('n'); if (el.getAttribute('aria-label') === text) return;
    el.setAttribute('aria-label', text); el.setAttribute('role', 'text');
    var word = !/^\d/.test(text); el.classList.toggle('word', word);
    if (word) { el.textContent = text; return; }
    var chars = text.split(''), same = el.querySelectorAll('.d').length === text.replace(/\D/g, '').length && el.children.length === chars.length;
    if (!same) {
      el.textContent = '';
      chars.forEach(function (ch) {
        var s = document.createElement('span'); s.setAttribute('aria-hidden', 'true');
        if (/\d/.test(ch)) { s.className = 'd'; var r = document.createElement('span'); for (var i = 0; i < 10; i++) { var b = document.createElement('b'); b.textContent = i; r.appendChild(b); } s.appendChild(r); }
        else s.textContent = ch;
        el.appendChild(s);
      });
      el.getBoundingClientRect(); // so the first roll starts from 0
    }
    chars.forEach(function (ch, i) { if (/\d/.test(ch)) el.children[i].firstChild.style.transform = 'translateY(-' + ch * 10 + '%)'; });
  }

  function paint() {
    var now = new Date(), at = state.at; if (!at) return;
    var d = days(now, at), n = Math.abs(d);
    number(d === 0 ? 'Today!' : d === 1 ? 'Tomorrow' : d === -1 ? 'Yesterday' : n.toLocaleString('en-US'));
    $('unit').textContent = n < 2 ? '' : d < 0 ? 'days ago' : 'days';
    $('what').textContent = state.n || 'Your day';
    var when = at.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
    if (state.timed) when += ', ' + at.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
    $('fine').textContent = when;
    var f = state.c && at > state.c ? Math.min(1, Math.max(0, (now - state.c) / (at - state.c))) : at <= now && state.c ? 1 : null;
    card.classList.toggle('nobar', f === null);
    if (f !== null) { $('fill').style.width = f * 100 + '%'; $('pct').textContent = Math.floor(f * 100) + '%'; }
    if ($('left')) {
      var left = Math.floor((at - now) / 1000);
      $('left').textContent = left > 0 ? Math.floor(left / 3600).toLocaleString() + ' hours ' + pad(Math.floor(left % 3600 / 60)) + ' min ' + pad(left % 60) + ' sec' : '';
    }
  }
  function pic(p) {
    state.p = Object.keys(PICS).indexOf(p) >= 0 ? p : 'beach'; var c = PICS[state.p];
    root.style.setProperty('--tint', c[0]); root.style.setProperty('--light', c[1]);
    var url = '/assets/bg/' + state.p + '.webp', want = state.p, img = new Image();
    img.onload = function () { // fade only once the photo is ready, and only if it is still the one wanted
      if (state.p !== want) return;
      var l = card.querySelectorAll('.ph'), next = l[0].classList.contains('on') ? l[1] : l[0];
      next.style.backgroundImage = 'url(' + url + ')'; next.classList.add('on'); (next === l[0] ? l[1] : l[0]).classList.remove('on');
    };
    img.src = url;
    $('icon').innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + ICONS[c[5]] + '"/></svg>';
    if (window.ddBar) ddBar();
    var b = document.querySelectorAll('.pics button');
    for (var i = 0; i < b.length; i++) b[i].setAttribute('aria-pressed', String(b[i].dataset.p === state.p));
  }
  function example(p) { // until the visitor types something, each photo brings its own example
    var c = PICS[p]; name.value = c[3]; date.value = iso(inDays(c[4]));
    state.c = new Date(Date.now() - c[4] * 864e5 * c[6] / (100 - c[6])); read();
  }
  function read() {
    state.n = name.value.trim(); var t = time ? time.value : '';
    var at = parse(date.value, t); if (at) { state.at = at; state.timed = !!t; }
    paint();
  }
  function link() {
    var q = new URLSearchParams(); q.set('n', state.n);
    if (state.timed) q.set('u', String(+state.at)); else q.set('d', iso(state.at));
    q.set('p', state.p); if (state.c) q.set('c', iso(state.c));
    return location.origin + '/countdown/#' + q;
  }

  function fromLink() {
    var q = new URLSearchParams(location.hash.slice(1)), at = null, timed = false;
    if (/^-?\d{1,15}$/.test(q.get('u') || '')) { at = new Date(+q.get('u')); timed = true; if (isNaN(at)) at = null; }
    else at = parse(q.get('d'));
    if (!at) return false;
    state.n = (q.get('n') || '').slice(0, 60); state.at = at; state.timed = timed; state.c = parse(q.get('c'));
    pic(q.get('p')); document.body.classList.add('shared');
    if (state.n) document.title = state.n + ' · countdown'; paint(); return true;
  }

  var wrap = $('pics');
  Object.keys(PICS).forEach(function (p) {
    var b = document.createElement('button'); b.type = 'button'; b.dataset.p = p;
    b.setAttribute('aria-label', PICS[p][2]); b.style.backgroundImage = 'url(/assets/bg/' + p + '-s.webp)';
    b.onclick = function () { pic(p); if (!touched) example(p); };
    wrap.appendChild(b);
  });
  [name, date, time].forEach(function (f) { if (f) f.addEventListener('input', function () { if (!touched) { touched = true; state.c = new Date(); } read(); }); });

  $('share').onclick = function () {
    var url = link(), text = state.n || 'A countdown';
    function shown() { said.textContent = 'Copy this link: '; var a = document.createElement('a'); a.href = url; a.textContent = url; said.appendChild(a); }
    if (navigator.share && matchMedia('(pointer:coarse)').matches) {
      navigator.share({ title: text, url: url }).catch(function (e) { if (e.name !== 'AbortError') shown(); }); return;
    }
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { said.textContent = 'Link copied. Paste it anywhere.'; }, shown); else shown();
  };

  var onMaker = location.pathname.indexOf('/countdown') === 0;
  if (!(onMaker && location.hash && fromLink())) { pic('beach'); example('beach'); }
  if (onMaker) addEventListener('hashchange', function () { location.reload(); });
  setInterval(paint, 1000);

  // Visit counting is skipped on shared countdowns, so what is in the link stays between the two people.
  if (!document.body.classList.contains('shared') && location.hostname === 'daydrop.beatroot.dev') {
    var s = document.createElement('script'); s.defer = true; s.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    s.setAttribute('data-cf-beacon', '{"token": "571adcf922b646e7af20f34c676c4c9b"}'); document.head.appendChild(s);
  }

  // The recording plays only while it is on screen. With reduced motion it waits for a tap instead.
  var demo = $('demo');
  if (demo) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) demo.controls = true;
    else new IntersectionObserver(function (e) {
      if (e[0].isIntersecting) { var p = demo.play(); if (p) p.catch(function () { demo.controls = true; }); } else demo.pause();
    }, { threshold: .35 }).observe(demo);
  }

  var bar = $('stick'), hero = document.querySelector('.get');
  if (bar && hero && 'IntersectionObserver' in window) new IntersectionObserver(function (e) {
    bar.classList.toggle('on', !e[0].isIntersecting && e[0].boundingClientRect.top < 0);
  }).observe(hero);
})();
