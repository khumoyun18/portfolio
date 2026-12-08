// Uch o‘lchamli tugun sirtini halqalardan quramiz.
function drawKnot() {
  const canvas = document.querySelector('#knot');
  const context = canvas.getContext('2d');
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  context.scale(ratio, ratio);
  const tau = Math.PI * 2;
  const path = t => {
    const radius = 1.7 + .7 * Math.cos(3*t);
    return [radius*Math.cos(2*t), radius*Math.sin(2*t), .95*Math.sin(3*t)];
  };
  const unit = v => v.map(n => n / Math.hypot(...v));
  const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const rings = 112, sides = 20;
  const mesh = Array.from({length:rings}, (_,i) => {
    const t = tau*i/rings;
    const center = path(t);
    const tangent = unit(path(t+.001).map((n,k) => n-center[k]));
    const normal = unit(cross(tangent,[0,0,1]));
    const binormal = cross(tangent,normal);
    return Array.from({length:sides}, (_,j) => {
      const a = tau*j/sides;
      const [x,y,z] = center.map((n,k) => n+.45*(Math.cos(a)*normal[k]+Math.sin(a)*binormal[k]));
      return [x*.966-y*.259, (x*.259+y*.966)*.88-z*.475, (x*.259+y*.966)*.475+z*.88];
    });
  });
  const faces = [];
  for(let i=0;i<rings;i++) {
    for(let j=0;j<sides;j++) {
      const next = mesh[(i+1)%rings], ring = mesh[i], k = (j+1)%sides;
      const points = [ring[j],next[j],next[k],ring[k]];
      faces.push({points,depth:points.reduce((sum,p)=>sum+p[2],0)});
    }
  }
  const scale = Math.min(width/6.6,height/5.6);
  faces.sort((a,b)=>a.depth-b.depth);
  for(const {points:p} of faces) {
    const n = unit(cross(p[1].map((v,k)=>v-p[0][k]),p[3].map((v,k)=>v-p[0][k])));
    const light = Math.min(1,Math.abs(n[2]*.75-n[1]*.52-n[0]*.35));
    context.fillStyle = 'hsl(163 71% '+(36+light*28)+'%)';
    context.strokeStyle = '#154c44';
    context.lineWidth = .65;
    context.beginPath();
    p.forEach(([x,y],i)=>context[i?'lineTo':'moveTo'](width/2+x*scale,height/2+y*scale));
    context.closePath();
    context.fill();
    context.stroke();
  }
}
const data = window.portfolioContent;
const routes = ['projects', 'achievements', 'about'];
const initialUrl = new URL(location.href);
const reloading = performance.getEntriesByType('navigation')[0]?.type === 'reload';
if (reloading) {
  initialUrl.hash = '';
  initialUrl.searchParams.delete('page');
  history.replaceState(null, '', initialUrl);
}
history.scrollRestoration = 'manual';

const canvasObserver = new ResizeObserver(() => {
  if (!document.querySelector('#home').hidden) drawKnot();
});
canvasObserver.observe(document.querySelector('.art'));

function currentRoute() {
  const hash = location.hash.slice(2);
  if (location.hash.startsWith('#/')) return routes.includes(hash) ? hash : 'home';
  const legacy = new URL(location.href).searchParams.get('page');
  return routes.includes(legacy) ? legacy : 'home';
}
document.querySelector('.to-top').onclick = () => window.scrollTo(0, 0);

function create(tag, text, className) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function imageSource(value) {
  return /^(?:assets\/[\w.-]+\.(?:png|jpe?g|webp)|data:image\/(?:jpeg|png|webp);base64,[a-z\d+/=]+)$/i.test(value) ? value : '';
}

function appendLink(parent, address, label) {
  if (!address) return;
  let url;
  try { url = new URL(address); } catch { return; }
  if (url.protocol !== 'https:') return;
  const link = create('a', label);
  link.href = url.href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  parent.append(link);
}

function projectCard(item, lang, copy) {
  const card = create('article', null, 'project');
  const cover = create('div', null, 'project-cover');
  if (imageSource(item.image)) {
    const img = create('img');
    img.src = item.image;
    img.alt = '';
    cover.append(img);
  } else {
    cover.append(create('span', '</>'));
  }
  const details = create('div', null, 'project-details');
  const tags = create('ul', null, 'tags');
  tags.setAttribute('aria-label', copy.tools);
  for (const tag of item.tags) tags.append(create('li', tag));
  const links = create('div', null, 'project-links');
  appendLink(links, item.demo, copy.demo);
  appendLink(links, item.repository, copy.code);
  details.append(tags, create('h3', item.title[lang]), create('p', item.description[lang]), links);
  card.append(cover, details);
  return card;
}

function milestone(item, lang, copy) {
  const article = create('article', null, 'milestone');
  const info = create('div');
  info.append(create('h3', item.title[lang]), create('p', item.description[lang]));
  article.append(create('time', item.year), info);
  if (imageSource(item.image)) {
    const button = create('button', null, 'document-thumb');
    const thumb = create('img');
    thumb.src = item.image;
    thumb.alt = '';
    thumb.loading = 'lazy';
    button.append(thumb, create('span', copy.certificate));
    button.onclick = () => {
      const dialog = document.querySelector('#document-view');
      const image = dialog.querySelector('img');
      image.src = item.image;
      image.alt = item.title[lang];
      dialog.setAttribute('aria-label', item.title[lang]);
      dialog.showModal();
    };
    article.append(button);
  }
  return article;
}

function render(lang) {
  const copy = translations[lang];
  const currentPage = currentRoute();
  for (const section of document.querySelectorAll('main > section')) {
    section.hidden = currentPage !== 'home' && section.id !== currentPage;
  }
  document.body.classList.toggle('detail', currentPage !== 'home');
  document.documentElement.lang = lang;
  document.title = (currentPage === 'home' ? 'Portfolio' : copy[currentPage]) + ' · Xumoyun Sharipjanov';
  document.querySelector('meta[name="description"]').content = copy.desc;
  document.querySelectorAll('[data-t]').forEach(el => el.textContent = copy[el.dataset.t]);
  document.querySelectorAll('[data-label]').forEach(el => el.setAttribute('aria-label', copy[el.dataset.label]));
  document.querySelectorAll('[data-profile]').forEach(el => el.textContent = data.profile[el.dataset.profile][lang]);
  for (const link of document.querySelectorAll('[data-page]')) {
    const url = new URL(location.href);
    url.searchParams.delete('page');
    url.hash = '/' + (link.dataset.page === 'home' ? '' : link.dataset.page);
    link.href = url.href;
    if (currentPage === link.dataset.page) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  document.querySelectorAll('[data-lang]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.lang === lang));
  });
  document.querySelector('.projects').replaceChildren(...data.projects.map(item => projectCard(item, lang, copy)));
  document.querySelector('#achievements .timeline').replaceChildren(
    ...data.achievements.map(item => milestone(item, lang, copy))
  );
}

function loadLanguage() {
  const value = new URL(location.href).searchParams.get('lang');
  render(['en', 'fr'].includes(value) ? value : 'uz');
}

for (const link of document.querySelectorAll('[data-page]')) {
  link.addEventListener('click', event => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (link.href !== location.href) history.pushState(null, '', link.href);
    loadLanguage();
    window.scrollTo(0, 0);
  });
}

for (const button of document.querySelectorAll('[data-lang]')) {
  button.onclick = () => {
    const lang = button.dataset.lang;
    if (document.documentElement.lang === lang) return;
    const url = new URL(location.href);
    url.searchParams.set('lang', lang);
    try { history.pushState(null, '', url); } catch { /* Local files may restrict history. */ }
    render(lang);
  };
}
window.addEventListener('hashchange', () => { loadLanguage(); window.scrollTo(0, 0); });
window.addEventListener('popstate', () => { loadLanguage(); window.scrollTo(0, 0); });
loadLanguage();
if (reloading) window.scrollTo(0, 0);
