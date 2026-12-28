/* The live countdown on the homepage and /countdown/. No storage, no requests.
   A shared countdown lives entirely after the # in its link, so it never reaches a server:
   #n=<name>&d=YYYY-MM-DD&p=<photo>, or u=<epoch ms> instead of d when an exact time was set. */
(function () {
  'use strict';
  var PICS = {
    beach:   ['#0B4A4F', '#FFE3A3', 'Beach',         'Beach trip',      64],
    town:    ['#5A2A1B', '#FFD9A0', 'Old town',      'Lisbon',           41],
    wedding: ['#4A2211', '#FFC98A', 'Couple at sunset', 'Our wedding',   128],
    concert: ['#30100D', '#FFAA72', 'Concert',       'The concert',      19],
    flight:  ['#2C2E3F', '#F3D9B5', 'Plane window',  'Flying home',      12],
    road:    ['#47243A', '#FFBE99', 'Open road',     'Road trip',        33],
    home:    ['#3A2110', '#FFC46B', 'Cosy window',   'First day off',     9]
  };
  var $ = function (id) { return document.getElementById(id); };
  var root = document.documentElement, card = $('card'); if (!card) return;
  var name = $('f-name'), date = $('f-date'), time = $('f-time'), said = $('said');
  var state = { n: '', at: null, timed: false, p: 'beach' }, touched = false;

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

  function paint() {
    var now = new Date(), at = state.at; if (!at) return;
    var d = days(now, at), n = Math.abs(d), today = d === 0;
    var label = state.n || 'your day';
    $('n').textContent = today ? 'Today' : n.toLocaleString();
    $('n').className = 'big' + (today || n > 999 ? ' long' : '');
    $('what').textContent = today ? label : (n === 1 ? 'day ' : 'days ') + (d > 0 ? 'until ' : 'since ') + label;
    var opt = { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' };
    var when = at.toLocaleDateString(undefined, opt);
    if (state.timed) when += ', ' + at.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
    var left = Math.floor((at - now) / 1000), tail = '';
    if (left > 0) tail = Math.floor(left / 3600).toLocaleString() + ' hours ' + pad(Math.floor(left % 3600 / 60)) + ' min ' + pad(left % 60) + ' sec';
    $('fine').textContent = when; $('left').textContent = tail;
  }
  function pic(p) {
    state.p = Object.keys(PICS).indexOf(p) >= 0 ? p : 'beach'; var c = PICS[state.p];
    root.style.setProperty('--tint', c[0]); root.style.setProperty('--light', c[1]);
    card.style.backgroundImage = 'url(/assets/bg/' + state.p + '.webp)';
    var b = document.querySelectorAll('.pics button');
    for (var i = 0; i < b.length; i++) b[i].setAttribute('aria-pressed', String(b[i].dataset.p === state.p));
  }
  function example(p) { // until the visitor types something, each photo brings its own example
    var c = PICS[p]; name.value = c[3]; date.value = iso(inDays(c[4])); read();
  }
  function read() {
    state.n = name.value.trim(); var t = time ? time.value : '';
    var at = parse(date.value, t); if (at) { state.at = at; state.timed = !!t; }
    paint();
  }
  function link() {
    var q = new URLSearchParams(); q.set('n', state.n);
    if (state.timed) q.set('u', String(+state.at)); else q.set('d', iso(state.at));
    q.set('p', state.p);
    return location.origin + '/countdown/#' + q;
  }

  function fromLink() {
    var q = new URLSearchParams(location.hash.slice(1)), at = null, timed = false;
    if (/^-?\d{1,15}$/.test(q.get('u') || '')) { at = new Date(+q.get('u')); timed = true; if (isNaN(at)) at = null; }
    else at = parse(q.get('d'));
    if (!at) return false;
    state.n = (q.get('n') || '').slice(0, 60); state.at = at; state.timed = timed;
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
  [name, date, time].forEach(function (f) { if (f) f.addEventListener('input', function () { touched = true; read(); }); });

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

  var bar = $('stick'), hero = document.querySelector('.get');
  if (bar && hero && 'IntersectionObserver' in window) new IntersectionObserver(function (e) {
    bar.classList.toggle('on', !e[0].isIntersecting && e[0].boundingClientRect.top < 0);
  }).observe(hero);
})();
