(function () {
'use strict';
var d = document, html = d.documentElement, w = window;
var $ = function (s, c) { return (c || d).querySelector(s); };
var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
var mqReduce = w.matchMedia('(prefers-reduced-motion: reduce)');
var motionOn = function () { return html.getAttribute('data-motion') !== 'off'; };
var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
var wordIndex;
function splitNode(node, host) {
$$('*', host);
Array.prototype.slice.call(node.childNodes).forEach(function (n) {
if (n.nodeType === 3) {
var frag = d.createDocumentFragment();
n.textContent.split(/(\s+)/).forEach(function (part) {
if (!part) return;
if (/^\s+$/.test(part)) { frag.appendChild(d.createTextNode(' ')); return; }
var o = d.createElement('span'); o.className = 'sw';
var i = d.createElement('span'); i.className = 'swi'; i.style.setProperty('--wi', wordIndex++);
i.textContent = part; o.appendChild(i); frag.appendChild(o);
});
node.replaceChild(frag, n);
} else if (n.nodeType === 1 && n.tagName !== 'BR' && !n.classList.contains('sr-only')) {
splitNode(n, host);
}
});
}
$$('[data-split]').forEach(function (el) {
if (el.getAttribute('data-split-done')) return;
wordIndex = 0;
var text = el.textContent.replace(/\s+/g, ' ').trim();
var vis = d.createElement('span'); vis.setAttribute('aria-hidden', 'true');
while (el.firstChild) vis.appendChild(el.firstChild);
splitNode(vis, vis);
var sr = d.createElement('span'); sr.className = 'sr-only'; sr.textContent = text;
el.appendChild(sr); el.appendChild(vis);
el.setAttribute('data-split-done', '1');
});
var scrubs = $$('[data-scrub]').map(function (el) {
var words = [];
(function walk(node) {
Array.prototype.slice.call(node.childNodes).forEach(function (n) {
if (n.nodeType === 3) {
var frag = d.createDocumentFragment();
n.textContent.split(/(\s+)/).forEach(function (part) {
if (!part) return;
if (/^\s+$/.test(part)) { frag.appendChild(d.createTextNode(part)); return; }
var s = d.createElement('span'); s.className = 'w'; s.textContent = part; words.push(s); frag.appendChild(s);
});
node.replaceChild(frag, n);
} else if (n.nodeType === 1) walk(n);
});
})(el);
el.classList.add('scrub');
return { el: el, words: words, last: -1 };
});
var fmt = function (n) { return Math.round(n).toLocaleString('en-US'); };
function runCounter(el) {
if (el._counted) return; el._counted = true;
var target = parseFloat(el.getAttribute('data-count'));
var pre = el.getAttribute('data-prefix') || '', suf = el.getAttribute('data-suffix') || '';
var final = el.textContent;
if (!motionOn() || isNaN(target)) return;
var t0 = null, dur = 1200;
el.setAttribute('aria-label', final.trim());
function step(t) {
if (t0 === null) t0 = t;
var p = clamp((t - t0) / dur, 0, 1), e = 1 - Math.pow(1 - p, 4);
el.textContent = pre + fmt(target * e) + suf;
if (p < 1) w.requestAnimationFrame(step); else { el.textContent = final; el.removeAttribute('aria-label'); }
}
el.textContent = pre + '0' + suf;
w.requestAnimationFrame(step);
}
$$('[data-count-in]').forEach(function (host) {
$$(host.getAttribute('data-count-in'), host).forEach(function (el) {
var tn = Array.prototype.slice.call(el.childNodes).filter(function (n) { return n.nodeType === 3 && /\d/.test(n.textContent); })[0];
if (!tn) return;
var m = tn.textContent.match(/^(\s*)([^\d]*)([\d,]+(?:\.\d+)?)(.*?)(\s*)$/);
if (!m) return;
var span = d.createElement('span');
span.setAttribute('data-count', m[3].replace(/,/g, ''));
if (m[2]) span.setAttribute('data-prefix', m[2]);
if (m[4]) span.setAttribute('data-suffix', m[4]);
span.textContent = m[2] + m[3] + m[4];
el.replaceChild(span, tn);
if (m[1]) el.insertBefore(d.createTextNode(m[1]), span);
if (m[5]) el.appendChild(d.createTextNode(m[5]));
});
});
var revealSel = '[data-reveal], [data-split], [data-gfx], [data-count]';
function reveal(el) { el.classList.add('is-in'); if (el.hasAttribute('data-count')) runCounter(el); }
function revealAll() { $$(revealSel).forEach(function (el) { el.classList.add('is-in'); el._counted = true; }); }
if ('IntersectionObserver' in w) {
var io = new IntersectionObserver(function (entries) {
entries.forEach(function (en) { if (en.isIntersecting) { reveal(en.target); io.unobserve(en.target); } });
}, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
html.classList.add('io');
if (motionOn()) $$(revealSel).forEach(function (el) { io.observe(el); }); else revealAll();
} else { revealAll(); }
var header = $('[data-header]');
var parallax = $$('[data-parallax]');
var rail = $('.rail'), railDot = rail && $('.rail__dot', rail);
var ticking = false;
function onScroll() {
ticking = false;
var y = w.scrollY || w.pageYOffset, vh = w.innerHeight;
if (header) header.classList.toggle('is-condensed', y > 80);
if (rail) {
var max = Math.max(1, d.documentElement.scrollHeight - vh);
rail.style.setProperty('--p', clamp(y / max, 0, 1).toFixed(4));
}
if (!motionOn()) return;
parallax.forEach(function (el) {
var r = el.getBoundingClientRect();
if (r.bottom < -100 || r.top > vh + 100) return;
var f = parseFloat(el.getAttribute('data-parallax')) || 0.1;
var off = clamp(((r.top + r.height / 2) - vh / 2) * -f, -48, 48);
el.style.setProperty('--py', off.toFixed(1) + 'px');
});
scrubs.forEach(function (s) {
var r = s.el.getBoundingClientRect();
var p = clamp((vh * 0.88 - r.top) / (r.height + vh * 0.38), 0, 1);
var n = Math.round(p * s.words.length);
if (n === s.last) return; s.last = n;
s.words.forEach(function (wd, i) { wd.classList.toggle('on', i < n); });
});
}
function requestTick() { if (!ticking) { ticking = true; w.requestAnimationFrame(onScroll); } }
w.addEventListener('scroll', requestTick, { passive: true });
w.addEventListener('resize', requestTick, { passive: true });
if (rail) {
var docH = d.documentElement.scrollHeight;
$$('main > section').slice(1).forEach(function (sec) {
var t = d.createElement('span'); t.className = 'rail__tick';
t.style.top = clamp(sec.offsetTop / docH * 100, 0, 100).toFixed(2) + '%'; rail.appendChild(t);
});
}
onScroll();
var toggles = $$('[data-motion-toggle]');
function syncToggles() {
var on = motionOn();
toggles.forEach(function (b) {
b.setAttribute('aria-pressed', on ? 'true' : 'false');
var l = $('[data-motion-label]', b); if (l) l.textContent = on ? 'On' : 'Off';
});
}
toggles.forEach(function (b) {
b.addEventListener('click', function () {
var on = !motionOn();
html.setAttribute('data-motion', on ? 'on' : 'off');
try { w.localStorage.setItem('aja-motion', on ? 'on' : 'off'); } catch (e) {}
if (!on) { revealAll(); parallax.forEach(function (el) { el.style.removeProperty('--py'); }); scrubs.forEach(function (s) { s.words.forEach(function (x) { x.classList.add('on'); }); }); }
syncToggles(); requestTick();
});
});
syncToggles();
if (mqReduce.addEventListener) mqReduce.addEventListener('change', function (e) {
var stored = null; try { stored = w.localStorage.getItem('aja-motion'); } catch (x) {}
if (stored === null) { if (e.matches) { html.setAttribute('data-motion', 'off'); revealAll(); } else html.setAttribute('data-motion', 'on'); syncToggles(); }
});
var menu = $('[data-menu]'), opener = $('[data-menu-open]'), closer = $('[data-menu-close]');
if (menu && opener) {
var focusables = function () { return $$('a[href], button:not([disabled])', menu).filter(function (el) { return el.offsetParent !== null; }); };
var openMenu = function () {
menu.hidden = false; html.classList.add('menu-open'); opener.setAttribute('aria-expanded', 'true');
w.requestAnimationFrame(function () { menu.classList.add('is-open'); var f = $('.menu__list a', menu); if (f) f.focus(); });
};
var closeMenu = function (returnFocus) {
menu.classList.remove('is-open'); menu.hidden = true; html.classList.remove('menu-open');
opener.setAttribute('aria-expanded', 'false'); if (returnFocus !== false) opener.focus();
};
opener.addEventListener('click', openMenu);
if (closer) closer.addEventListener('click', function () { closeMenu(); });
menu.addEventListener('keydown', function (e) {
if (e.key === 'Escape') { e.preventDefault(); closeMenu(); return; }
if (e.key !== 'Tab') return;
var f = focusables(); if (!f.length) return;
var first = f[0], last = f[f.length - 1];
if (e.shiftKey && d.activeElement === first) { e.preventDefault(); last.focus(); }
else if (!e.shiftKey && d.activeElement === last) { e.preventDefault(); first.focus(); }
});
$$('a', menu).forEach(function (a) { a.addEventListener('click', function () { closeMenu(false); }); });
w.addEventListener('resize', function () { if (!menu.hidden && w.innerWidth >= 1100) closeMenu(false); });
}
$$('[data-athletes]').forEach(function (root) {
var items = $$('[data-athlete]', root);
var track = $('[data-athletes-track]', root), list = $('.athletes__list', root);
var prev = $('[data-athletes-prev]', root), next = $('[data-athletes-next]', root), pos = $('[data-athletes-pos]', root);
var wide = w.matchMedia('(min-width: 1024px)');
var total = items.length, pad = function (n) { return (n < 10 ? '0' : '') + n; };
function setActive(i) { items.forEach(function (it, k) { it.classList.toggle('is-active', k === i); }); }
setActive(0);
items.forEach(function (it, i) {
it.addEventListener('mouseenter', function () { if (wide.matches) setActive(i); });
it.addEventListener('focusin', function () { if (wide.matches) setActive(i); });
it.addEventListener('click', function () { if (wide.matches) setActive(i); });
});
if (!list) return;
function current() {
var x = list.scrollLeft, best = 0, bd = Infinity;
items.forEach(function (it, i) { var dd = Math.abs(it.offsetLeft - list.offsetLeft - x - parseFloat(getComputedStyle(list).paddingLeft || 0)); if (dd < bd) { bd = dd; best = i; } });
return best;
}
function update() {
if (wide.matches) return;
var i = current();
if (pos) pos.innerHTML = '<b>' + pad(i + 1) + '</b> / ' + pad(total);
var maxed = list.scrollLeft >= list.scrollWidth - list.clientWidth - 4;
if (prev) prev.disabled = list.scrollLeft <= 4;
if (next) next.disabled = maxed;
}
function go(dir) {
var i = clamp(current() + dir, 0, total - 1);
var left = items[i].offsetLeft - items[0].offsetLeft;
list.scrollTo({ left: left, behavior: motionOn() ? 'smooth' : 'auto' });
}
if (prev) prev.addEventListener('click', function () { go(-1); });
if (next) next.addEventListener('click', function () { go(1); });
var st; list.addEventListener('scroll', function () { w.clearTimeout(st); st = w.setTimeout(update, 60); }, { passive: true });
if (track) track.addEventListener('keydown', function (e) {
if (wide.matches || e.target !== track) return;
if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
});
update();
if (wide.addEventListener) wide.addEventListener('change', update);
});
$$('[data-ticker]').forEach(function (t) {
var b = $('[data-ticker-toggle]', t); if (!b) return;
b.addEventListener('click', function () {
var paused = t.classList.toggle('is-paused');
b.setAttribute('aria-pressed', paused ? 'true' : 'false');
var l = $('.sr-only', b); if (l) l.textContent = paused ? 'Play sports ticker' : 'Pause sports ticker';
});
});
var torchHost = $('[data-torch]');
if (torchHost && w.matchMedia('(hover: hover) and (pointer: fine)').matches) {
var tq = false, tx = 0, ty = 0;
torchHost.addEventListener('pointermove', function (e) {
var r = torchHost.getBoundingClientRect(); tx = e.clientX - r.left; ty = e.clientY - r.top;
if (tq) return; tq = true;
w.requestAnimationFrame(function () { tq = false; torchHost.style.setProperty('--tx', tx + 'px'); torchHost.style.setProperty('--ty', ty + 'px'); });
}, { passive: true });
torchHost.classList.add('is-torch');
}
$$('form[data-placeholder-form]').forEach(function (form) {
form.setAttribute('novalidate', '');
var status = $('[data-form-status]', form);
var success = form.getAttribute('data-success') ? d.getElementById(form.getAttribute('data-success')) : null;
var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function errEl(field) { var id = field.getAttribute('aria-describedby'); if (!id) return null; return id.split(/\s+/).map(function (x) { return d.getElementById(x); }).filter(function (x) { return x && x.classList.contains('field__error'); })[0] || null; }
function check(field) {
var v = (field.value || '').trim(), msg = '';
if (field.type === 'checkbox' || field.type === 'radio') {
if (field.required) { var group = $$('[name="' + field.name + '"]', form); if (!group.some(function (g) { return g.checked; })) msg = field.getAttribute('data-error') || 'Please choose an option.'; }
} else if (field.required && !v) msg = field.getAttribute('data-error') || 'This field is required.';
else if (v && field.type === 'email' && !emailRe.test(v)) msg = 'Please enter a valid email address.';
var e = errEl(field);
if (msg) field.setAttribute('aria-invalid', 'true'); else field.removeAttribute('aria-invalid');
if (e) e.textContent = msg;
return !msg;
}
var fields = $$('input, select, textarea', form).filter(function (f) { return f.type !== 'hidden' && f.type !== 'submit'; });
fields.forEach(function (f) {
f.addEventListener('blur', function () { if (f.getAttribute('aria-invalid') || f.value) check(f); });
f.addEventListener('input', function () { if (f.getAttribute('aria-invalid')) check(f); });
});
form.addEventListener('submit', function (e) {
e.preventDefault();
var bad = fields.filter(function (f) { return !check(f); });
if (bad.length) { if (status) status.textContent = 'Please check the ' + bad.length + (bad.length === 1 ? ' highlighted field.' : ' highlighted fields.'); bad[0].focus(); return; }
if (status) status.textContent = '';
if (success) {
form.hidden = true; success.hidden = false;
$$('[data-gfx]', success).forEach(function (g) { w.requestAnimationFrame(function () { g.classList.add('is-in'); }); });
var h = $('h2, h3, [tabindex="-1"]', success) || success; if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1'); h.focus();
} else if (status) status.textContent = 'Thank you. Your message is ready.';
});
});
})();