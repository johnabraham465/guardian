(function () {
  // sticky header
  const header = document.querySelector('header.site');
  const onScroll = () => header && header.classList.toggle('scrolled', window.scrollY > 30 || !document.querySelector('.hero'));
  onScroll(); window.addEventListener('scroll', onScroll, { passive: true });

  // mobile menu
  const menu = document.getElementById('menu'), toggle = document.querySelector('.menu-toggle');
  if (toggle) toggle.addEventListener('click', () => menu.classList.toggle('open'));
  document.querySelectorAll('#menu a').forEach(a => a.addEventListener('click', () => menu.classList.remove('open')));

  // reveal on scroll
  const els = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    els.forEach(el => io.observe(el));
  } else els.forEach(el => el.classList.add('in'));

  // 3D tilt cards
  const fine = window.matchMedia('(pointer:fine)').matches;
  document.querySelectorAll('.card').forEach(card => {
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      card.style.setProperty('--mx', x * 100 + '%'); card.style.setProperty('--my', y * 100 + '%');
      if (fine) card.style.transform = `rotateY(${(x - 0.5) * 12}deg) rotateX(${(0.5 - y) * 12}deg) translateY(-4px)`;
    });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
  });

  // HUD clock
  const clock = document.querySelectorAll('[data-clock]');
  if (clock.length) {
    const tick = () => {
      const d = new Date(), p = n => String(n).padStart(2, '0');
      const s = `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
      clock.forEach(e => e.textContent = s);
    };
    tick(); setInterval(tick, 1000);
  }

  // year
  document.querySelectorAll('[data-year]').forEach(e => e.textContent = new Date().getFullYear());

  // quote form -> email
  const form = document.getElementById('quote');
  if (form) form.addEventListener('submit', e => {
    e.preventDefault();
    const v = id => (document.getElementById(id) || {}).value || '';
    const body = `Name: ${v('name')}\nCompany: ${v('company')}\nEmail: ${v('email')}\nPhone: ${v('phone')}\nBusiness type: ${v('type')}\nPlan: ${v('plan')}\n\n${v('msg')}`;
    location.href = 'mailto:guardianinfotechsolutions@gmail.com?subject=' + encodeURIComponent('Quote request – ' + v('company')) + '&body=' + encodeURIComponent(body);
  });

  // plan buttons preselect plan
  document.querySelectorAll('[data-plan]').forEach(b => b.addEventListener('click', () => {
    const sel = document.getElementById('plan'); if (sel) sel.value = b.dataset.plan;
  }));
})();
