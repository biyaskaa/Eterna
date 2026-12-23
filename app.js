const MANAGER = 'eternamanager', CHANNEL = 'eternajewellery';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const grid = document.getElementById('grid');

const player = new IntersectionObserver(list => list.forEach(e => {
  if (e.isIntersecting && !still) e.target.play().catch(() => {});
  else e.target.pause();
}), { threshold: 0.4 });

// фото или видео по пути из products.json; если файла нет, остаётся заглушка
function addMedia(box, src, name) {
  const fallback = () => {
    box.innerHTML = `<a href="https://t.me/${CHANNEL}" target="_blank" rel="noopener">Фото в Telegram</a>`;
  };
  if (!src) return fallback();
  const isVideo = src.endsWith('.mp4');
  const el = document.createElement(isVideo ? 'video' : 'img');
  if (isVideo) {
    Object.assign(el, { muted: true, loop: true, playsInline: true, controls: still, preload: 'metadata' });
    el.setAttribute('aria-label', name);
    el.onloadeddata = () => el.classList.add('ready');
    player.observe(el);
  } else {
    el.alt = name;
    el.onload = () => el.classList.add('ready');
  }
  el.onerror = fallback;
  el.src = src;
  box.append(el);
}

// файлы подгружаются только когда слайд близко к экрану
const lazy = new IntersectionObserver(list => list.forEach(e => {
  if (!e.isIntersecting) return;
  lazy.unobserve(e.target);
  addMedia(e.target, e.target.dataset.src, e.target.dataset.name);
}), { rootMargin: '300px' });

const orderLink = (p, src, i, name) => {
  const color = p.colors?.[i];
  const url = src ? '\n' + new URL(src, location.href).href : '';
  const text = `Здравствуйте! Хочу заказать: ${name}${color ? ', цвет: ' + color : ''}${url}`;
  return `https://t.me/${MANAGER}?text=${encodeURIComponent(text)}`;
};

function addCard(p) {
  const name = p.title;
  const files = p.variants?.length ? p.variants : [p.image];
  const many = files.length > 1;
  const li = document.createElement('li');
  li.dataset.type = p.category;
  li.innerHTML = `<div class="media"><div class="track"></div>${many ? `
      <button class="arrow prev" aria-label="Предыдущий вариант" disabled>‹</button>
      <button class="arrow next" aria-label="Следующий вариант">›</button>
      <div class="dots">${files.map((_, i) => `<i${i ? '' : ' class="on"'}></i>`).join('')}</div>` : ''}</div>
    <h3></h3>${many ? `<p class="variant" aria-live="polite"></p>` : ''}
    <a class="btn order" target="_blank" rel="noopener">Заказать</a>`;
  li.querySelector('h3').textContent = name;
  const track = li.querySelector('.track'), order = li.querySelector('.order'), label = li.querySelector('.variant');
  for (const src of files) {
    const slide = document.createElement('div');
    slide.className = 'slide';
    Object.assign(slide.dataset, { src, name });
    track.append(slide);
    lazy.observe(slide);
  }
  let current = 0;
  const show = i => {
    current = i;
    order.href = orderLink(p, files[i], i, name);
    if (!many) return;
    label.textContent = p.colors?.[i] || `Вариант ${i + 1} из ${files.length}, листайте`;
    li.querySelectorAll('.dots i').forEach((d, n) => d.classList.toggle('on', n === i));
    li.querySelector('.prev').disabled = i === 0;
    li.querySelector('.next').disabled = i === files.length - 1;
  };
  show(0);
  if (many) {
    track.addEventListener('scroll', () => {
      const i = Math.round(track.scrollLeft / track.clientWidth);
      if (i !== current) show(i);
    }, { passive: true });
    li.querySelectorAll('.arrow').forEach(b => b.onclick = () =>
      track.scrollBy({ left: (b.classList.contains('next') ? 1 : -1) * track.clientWidth, behavior: still ? 'auto' : 'smooth' }));
  }
  grid.append(li);
}

fetch('products.json', { cache: 'no-cache' })
  .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .then(list => list.forEach(addCard))
  .catch(() => { grid.innerHTML = '<li>Каталог не загрузился. Обновите страницу.</li>'; });

document.querySelector('.filters').addEventListener('click', e => {
  const btn = e.target.closest('button');
  if (!btn) return;
  e.currentTarget.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === btn));
  grid.querySelectorAll('li').forEach(li => li.hidden = btn.dataset.type !== 'all' && li.dataset.type !== btn.dataset.type);
});

const burger = document.querySelector('.burger'), menu = document.getElementById('menu');
const setMenu = open => { menu.classList.toggle('open', open); burger.setAttribute('aria-expanded', open); };
burger.onclick = () => setMenu(!menu.classList.contains('open'));
menu.onclick = e => { if (e.target.closest('a')) setMenu(false); };
addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
addEventListener('click', e => { if (!e.target.closest('.bar')) setMenu(false); });

// анимация в шапке стоит, пока её не видно
const hero = document.querySelector('.hero');
new IntersectionObserver(([e]) => hero.classList.toggle('paused', !e.isIntersecting)).observe(hero);
