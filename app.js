const MANAGER = 'eternamanager', CHANNEL = 'eternajewellery';
const NAMES = { ring: 'Кольцо', bracelet: 'Браслет', set: 'Комплект 2 в 1' };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const grid = document.getElementById('grid');

const player = new IntersectionObserver(list => list.forEach(e => {
  if (e.isIntersecting && !still) e.target.play().catch(() => {});
  else e.target.pause();
}), { threshold: 0.4 });

// сначала ищем media/<id>.mp4, потом .jpg, иначе даём ссылку на пост
function addMedia(box, id, name) {
  const video = document.createElement('video');
  Object.assign(video, { muted: true, loop: true, playsInline: true, controls: still, preload: 'metadata' });
  video.setAttribute('aria-label', name);
  video.onloadeddata = () => video.classList.add('ready');
  video.onerror = () => {
    player.unobserve(video);
    const img = new Image();
    img.alt = name;
    img.onload = () => img.classList.add('ready');
    img.onerror = () => {
      img.remove();
      box.innerHTML = `<a href="https://t.me/${CHANNEL}/${id}" target="_blank" rel="noopener">Посмотреть в Telegram</a>`;
    };
    img.src = `media/${id}.jpg`;
    video.replaceWith(img);
  };
  video.src = `media/${id}.mp4#t=0.1`;
  box.append(video);
  player.observe(video);
}

// файлы подгружаются только когда слайд близко к экрану
const lazy = new IntersectionObserver(list => list.forEach(e => {
  if (!e.isIntersecting) return;
  lazy.unobserve(e.target);
  addMedia(e.target, e.target.dataset.id, e.target.dataset.name);
}), { rootMargin: '300px' });

const orderLink = (p, i, name) => {
  const id = (p.variants || [p.post])[i], color = p.colors?.[i];
  const url = p.post ? `https://t.me/${CHANNEL}/${id}` : new URL(`media/${id}.jpg`, location.href).href;
  const text = `Здравствуйте! Хочу заказать: ${name}${color ? ', цвет: ' + color : ''}\n${url}`;
  return `https://t.me/${MANAGER}?text=${encodeURIComponent(text)}`;
};

for (const p of PRODUCTS) {
  const name = p.name || NAMES[p.type];
  const ids = p.variants || [p.post];
  const many = ids.length > 1;
  const li = document.createElement('li');
  li.dataset.type = p.type;
  li.innerHTML = `<div class="media"><div class="track"></div>${many ? `
      <button class="arrow prev" aria-label="Предыдущий вариант" disabled>‹</button>
      <button class="arrow next" aria-label="Следующий вариант">›</button>
      <div class="dots">${ids.map((_, i) => `<i${i ? '' : ' class="on"'}></i>`).join('')}</div>` : ''}</div>
    <h3>${name}</h3>${many ? `<p class="variant" aria-live="polite"></p>` : ''}
    <a class="btn order" target="_blank" rel="noopener">Заказать</a>`;
  const track = li.querySelector('.track'), order = li.querySelector('.order'), label = li.querySelector('.variant');
  for (const id of ids) {
    const slide = document.createElement('div');
    slide.className = 'slide';
    Object.assign(slide.dataset, { id, name });
    track.append(slide);
    lazy.observe(slide);
  }
  let current = 0;
  const show = i => {
    current = i;
    order.href = orderLink(p, i, name);
    if (!many) return;
    label.textContent = p.colors?.[i] || `Вариант ${i + 1} из ${ids.length}, листайте`;
    li.querySelectorAll('.dots i').forEach((d, n) => d.classList.toggle('on', n === i));
    li.querySelector('.prev').disabled = i === 0;
    li.querySelector('.next').disabled = i === ids.length - 1;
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
