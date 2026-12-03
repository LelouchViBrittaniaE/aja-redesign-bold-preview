(function () {
var els = Array.prototype.slice.call(document.querySelectorAll('.page-frozen-chosen .fc-card__photo.duo'));
if (!els.length || !window.matchMedia || !window.matchMedia('(hover: none)').matches) return;
var html = document.documentElement;
var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches || html.getAttribute('data-motion') === 'off';
if (still || !('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('is-colour'); }); return; }
var io = new IntersectionObserver(function (entries) {
entries.forEach(function (en) { en.target.classList.toggle('is-colour', en.isIntersecting); });
}, { rootMargin: '-30% 0px -30% 0px' });
els.forEach(function (e) { io.observe(e); });
})();