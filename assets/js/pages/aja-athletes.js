(function () {
var nav = document.querySelector('[data-startlist]');
if (!nav || !('IntersectionObserver' in window)) return;
var links = Array.prototype.slice.call(nav.querySelectorAll('a[href^="#"]'));
var sections = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); }).filter(Boolean);
var list = nav.querySelector('ol');
function keepChipVisible(a) {
if (!list || list.scrollWidth <= list.clientWidth + 1) return;
var li = a.parentNode, pad = parseFloat(getComputedStyle(list).paddingLeft) || 0;
var left = li.offsetLeft - list.offsetLeft - pad;
if (li.offsetLeft - list.offsetLeft < list.scrollLeft + pad || li.offsetLeft - list.offsetLeft + li.offsetWidth > list.scrollLeft + list.clientWidth - pad) {
var smooth = document.documentElement.getAttribute('data-motion') !== 'off';
list.scrollTo({ left: Math.max(0, left), behavior: smooth ? 'smooth' : 'auto' });
}
}
function setCurrent(id) {
links.forEach(function (a) {
var on = a.getAttribute('href') === '#' + id;
if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
if (on) keepChipVisible(a);
});
}
var io = new IntersectionObserver(function (entries) {
entries.forEach(function (en) { if (en.isIntersecting) setCurrent(en.target.id); });
}, { rootMargin: '-45% 0px -54% 0px' });
sections.forEach(function (s) { io.observe(s); });
var hero = document.querySelector('.ath-hero');
if (hero) new IntersectionObserver(function (entries) {
entries.forEach(function (en) { if (en.isIntersecting) setCurrent(''); });
}, { rootMargin: '0px 0px -60% 0px' }).observe(hero);
})();