// Comune a tutte le pagine: menu, testina sulla voce attiva, finestra dei video, passaggi tra le pagine, piè di pagina.
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const light = Boolean(navigator.connection?.saveData);
export const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
const root = document.documentElement;
root.classList.add('js');
// Lo scorrimento è morbido solo dentro la pagina: arrivando da un'altra si è subito nella sezione richiesta.
addEventListener('load', () => setTimeout(() => root.classList.add('is-smooth'), 200));

// Finestre a tutto schermo: chiusura dal pulsante o con Esc, la pagina sotto resta ferma.
export function openDialog(dialog){
  if(dialog.open) return;
  document.body.style.paddingRight = `${innerWidth - root.clientWidth}px`;
  root.style.overflow = 'hidden';
  dialog.showModal();
}
for(const dialog of document.querySelectorAll('dialog')){
  dialog.addEventListener('close', () => {root.style.overflow = document.body.style.paddingRight = '';});
  dialog.addEventListener('click', event => {if(event.target.closest('[data-close]')) dialog.close();});
}

// Menu del telefono
const menu = document.querySelector('#menu');
document.querySelector('.bar .bar-menu')?.addEventListener('click', () => openDialog(menu));
menu?.addEventListener('click', event => {if(event.target.closest('a')) menu.close();});

// La lingua cambia restando nella stessa sezione.
document.querySelectorAll('[data-language]').forEach(link => link.addEventListener('click', () => {link.hash = location.hash;}));

// Il triangolo della testina si sposta sulla sezione che si sta guardando.
const nav = document.querySelector('.bar-nav');
if(nav){
  const marker = nav.appendChild(Object.assign(document.createElement('i'), {className: 'nav-head'}));
  const links = [...nav.querySelectorAll('a:not(.bar-cta):not(.language)')];
  let active = links.find(link => link.hasAttribute('aria-current'));
  const place = () => {
    links.forEach(link => link === active ? link.setAttribute('aria-current', 'true') : link.removeAttribute('aria-current'));
    if(active) marker.style.transform = `translateX(${active.offsetLeft + active.offsetWidth / 2}px)`;
    marker.style.opacity = active ? 1 : 0;
  };
  nav.classList.add('has-head');
  // Al caricamento è già al suo posto: scivola solo quando si cambia sezione.
  marker.style.transition = 'none';
  place();
  setTimeout(() => {marker.style.transition = '';}, 400);
  addEventListener('resize', place);
  document.fonts?.ready.then(place);
  const targets = new Map(links.filter(link => link.getAttribute('href').startsWith('#')).map(link => [document.querySelector(link.hash), link]));
  if(targets.size){
    const line = () => {
      const middle = innerHeight * .4;
      let current;
      for(const [section, link] of targets) if(section.getBoundingClientRect().top <= middle && section.getBoundingClientRect().bottom > middle) current = link;
      if(current !== active){active = current; place();}
    };
    let queued = false;
    addEventListener('scroll', () => {if(!queued){queued = true; requestAnimationFrame(() => {queued = false; line();});}}, {passive: true});
    line();
  }
}

// Video di YouTube: parte solo dopo un clic, nel lettore senza cookie di profilazione.
export function youtube(id, title, start = 0, end = 0){
  const frame = document.createElement('iframe');
  frame.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0${start ? `&start=${Math.floor(start)}` : ''}${end ? `&end=${Math.ceil(end)}` : ''}`;
  frame.title = title;
  frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  frame.allowFullscreen = true;
  return frame;
}

const player = document.querySelector('#player');
if(player){
  const [stage, title, count, external] = ['stage', 'title', 'count', 'link'].map(name => player.querySelector(`#player-${name}`));
  const steps = player.querySelectorAll('[data-step]');
  let list = [], at = 0;
  const show = i => {
    at = (i + list.length) % list.length;
    const {video, title: name, start, end} = list[at].dataset;
    stage.replaceChildren(youtube(video, name, start, end));
    title.textContent = name;
    count.textContent = list.length > 1 ? `${at + 1} ${count.dataset.tOf} ${list.length}` : '';
    external.href = `https://www.youtube.com/watch?v=${video}`;
    steps.forEach(button => {button.hidden = list.length < 2;});
  };
  document.addEventListener('click', event => {
    const link = event.target.closest('a[data-video]');
    if(!link || event.ctrlKey || event.metaKey || event.shiftKey || event.button) return;
    event.preventDefault();
    const playlist = link.closest('[data-playlist]');
    list = playlist ? [...playlist.querySelectorAll('a[data-video]')].filter(item => !item.closest('[hidden]')) : [link];
    openDialog(player);
    show(list.indexOf(link));
  });
  steps.forEach(button => button.addEventListener('click', () => show(at + Number(button.dataset.step))));
  player.addEventListener('keydown', event => {if(list.length > 1 && ['ArrowLeft', 'ArrowRight'].includes(event.key)) show(at + (event.key === 'ArrowLeft' ? -1 : 1));});
  player.addEventListener('close', () => stage.replaceChildren());
}

// "Disattiva contenuti esterni" toglie i lettori aperti; la pagina del lavoro ascolta lo stesso evento.
document.querySelector('[data-revoke]')?.addEventListener('click', event => {
  document.dispatchEvent(new Event('revoke-external'));
  if(player?.open) player.close();
  document.querySelector('#privacy-status').textContent = ` ${event.currentTarget.dataset.tDone}`;
});

// Copia negli appunti, con conferma sul pulsante stesso.
export async function copy(button, text){
  await navigator.clipboard.writeText(text);
  const label = button.dataset.label ??= button.textContent;
  button.textContent = button.dataset.tDone;
  clearTimeout(button.timer);
  button.timer = setTimeout(() => {button.textContent = label;}, 2500);
}
document.querySelectorAll('[data-copy]').forEach(button => button.addEventListener('click', () => copy(button, button.dataset.copy).catch(() => {})));

// Le immagini grandi si scoprono con un taglio, la testina davanti. Prima si caricano: la lama non passa mai sul vuoto.
// Tornando indietro la pagina si ritrova com'era, senza rifare i tagli.
const returning = performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
if(!calm && !returning && 'IntersectionObserver' in window){
  const ready = element => Promise.race([
    Promise.all([...element.querySelectorAll('img')].map(image => image.decode().catch(() => {}))),
    new Promise(resolve => setTimeout(resolve, 1500))
  ]);
  const early = new IntersectionObserver(entries => entries.forEach(({isIntersecting, target}) => {
    if(!isIntersecting) return;
    early.unobserve(target);
    target.querySelectorAll('img').forEach(image => {image.loading = 'eager';});
  }), {rootMargin: '1200px 0px'});
  const watcher = new IntersectionObserver(entries => entries.forEach(async ({isIntersecting, target}) => {
    if(!isIntersecting) return;
    watcher.unobserve(target);
    await ready(target);
    target.classList.add('is-cut');
    setTimeout(() => target.dispatchEvent(new Event('cut')), 850);
  }), {threshold: .15, rootMargin: '99999px 0px 0px'});
  document.querySelectorAll('[data-wipe]').forEach(element => {
    if(element.getBoundingClientRect().top < innerHeight) return;
    element.classList.add('will-cut');
    early.observe(element);
    watcher.observe(element);
  });
}

// I titoli larghi quanto la pagina si basano sulle misure del font. Se il sistema arrotonda le lettere, o usa il font
// di riserva, la misura si corregge sul testo reale e il titolo resta a filo dei margini.
const titles = [...document.querySelectorAll('[data-fit], [data-fit-number]')].map(title => ({title, ratio: Number(title.style.getPropertyValue('--r')), advance: Number(title.style.getPropertyValue('--w'))}));
if(titles.length){
  const range = document.createRange();
  const apply = (title, value) => {if(Number(title.style.getPropertyValue('--r')) !== value) title.style.setProperty('--r', value);};
  const refit = () => {for(const {title, ratio, advance} of titles){
    let value = ratio, best = ratio, least = 1;
    for(let pass = 0; pass < 5 && least > .001; pass++){
      apply(title, value);
      range.selectNodeContents(title);
      const scale = range.getBoundingClientRect().width / parseFloat(getComputedStyle(title).fontSize) / advance;
      if(Math.abs(scale - 1) > .3) break;
      const gap = Math.abs(ratio * scale / value - 1);
      if(gap < least){least = gap; best = value;}
      value = ratio * scale;
    }
    apply(title, best);
  }};
  document.fonts.ready.then(refit);
  addEventListener('resize', refit);
}

// Da una pagina all'altra passa la testina. L'immagine toccata diventa quella principale della pagina del lavoro, e al
// ritorno riprende il suo posto. Se dall'altra parte non c'è, la testina taglia anche lei.
const pathOf = url => new URL(url, location).pathname;
const inView = element => {const box = element?.getBoundingClientRect(); return Boolean(box?.width) && box.bottom > 0 && box.top < innerHeight;};
const pictureOf = link => [link.matches('.take') ? link : link.querySelector('img'), link.closest('.work')?.querySelector('.work-media'), 'on' in link.dataset ? document.querySelector('.monitor-screen') : null].find(inView);
const cardOf = (url, links = 'main a[href$=".html"]') => [clicked, ...document.querySelectorAll(links)].filter(link => link && pathOf(link.href) === pathOf(url)).map(pictureOf).find(Boolean);
let clicked = null, cover = null;
const nameCover = element => {if(cover) cover.style.viewTransitionName = ''; cover = element ?? null; if(cover) cover.style.viewTransitionName = 'cover';};
// Tra una pagina e l'altra si ricorda solo quale immagine è partita: vale per questa scheda e si cancella all'arrivo.
const note = value => {try{
  const saved = JSON.parse(sessionStorage.getItem('cover'));
  value ? sessionStorage.setItem('cover', JSON.stringify(value)) : sessionStorage.removeItem('cover');
  return saved;
}catch{return null;}};
addEventListener('click', event => {clicked = event.target.closest?.('a[href]');}, {capture: true});
addEventListener('pageswap', event => {
  const to = event.viewTransition && event.activation?.entry?.url, card = to ? cardOf(to) : null;
  const element = card ?? (to ? [document.querySelector('[data-picture]')].find(inView) : null);
  nameCover(element);
  note(element ? {card: Boolean(card), left: element.getBoundingClientRect().left, from: location.href, to} : null);
});
// Una pagina ripresa dalla memoria del browser può avere un appunto vecchio: vale solo se parla di questo arrivo.
const arrival = () => {
  const saved = note(null), {from, navigationType} = window.navigation?.activation ?? {};
  return saved?.to === location.href ? saved : from?.url ? {card: navigationType !== 'traverse', left: 0, from: from.url} : null;
};
addEventListener('pagereveal', event => {
  nameCover(null);
  clicked = null;
  delete root.dataset.cover;
  const start = arrival();
  if(!event.viewTransition || !start) return;
  root.style.setProperty('--from', `${start.left}px`);
  // Tornando all'apertura l'immagine rientra nella timeline, non nella clip in onda, che riparte per conto suo.
  const element = start.card ? document.querySelector('[data-picture]') : cardOf(start.from, 'main a[href$=".html"]:not(.take)');
  if(!inView(element)) return;
  const image = element.matches('img') ? element : element.querySelector('img');
  nameCover(element);
  root.style.setProperty('--to', `${element.getBoundingClientRect().left}px`);
  root.dataset.cover = image?.complete && image.naturalWidth ? 'new' : 'old';
  event.viewTransition.finished.finally(() => {nameCover(null); delete root.dataset.cover;});
});
// Con il mouse la pagina si prepara mentre il puntatore è sul collegamento: al clic è pronta, immagini comprese.
if(mouse && !light && HTMLScriptElement.supports?.('speculationrules')) document.head.append(Object.assign(document.createElement('script'), {type: 'speculationrules', textContent: '{"prerender":[{"where":{"href_matches":"/*"},"eagerness":"moderate"}]}'}));

// Nel piè di pagina la testina segue il puntatore e taglia il nome in due.
const sign = document.querySelector('.sign-name');
if(sign && mouse && !calm){
  const blade = sign.querySelector('.head');
  let home = 0, x = 0, target = 0, frame;
  const measure = () => {blade.style.transform = ''; home = blade.getBoundingClientRect().left + blade.offsetWidth / 2 - sign.getBoundingClientRect().left; x = target = home;};
  const step = () => {
    x += (target - x) * .16;
    if(Math.abs(target - x) < .3) x = target;
    blade.style.transform = `translateX(${x - home}px)`;
    sign.style.setProperty('--blade', `${x}px`);
    frame = x === target ? null : requestAnimationFrame(step);
  };
  const go = to => {target = to; frame ??= requestAnimationFrame(step);};
  sign.addEventListener('pointerenter', () => {if(!frame && target === home) measure();});
  sign.addEventListener('pointermove', event => go(event.clientX - sign.getBoundingClientRect().left));
  sign.addEventListener('pointerleave', () => go(home));
  measure();
  document.fonts?.ready.then(measure);
  addEventListener('resize', measure);
}
