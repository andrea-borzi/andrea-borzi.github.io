// Apertura. Il nastro dei lavori ha una sola posizione, un numero: la parte intera è il lavoro in onda, la parte
// decimale è a che punto è il taglio verso il prossimo. Timeline, trascinamento e riproduzione muovono quel numero.
import {calm, light} from './site.js';

const cut = document.querySelector('#cut');
if(cut){
  const frame = cut.querySelector('.cut-frame'), takes = [...cut.querySelectorAll('.take')], blades = [...cut.querySelectorAll('.cut-head')];
  const [title, kind, next, time, pause, timeline] = ['cut-title', 'cut-kind', 'cut-next', 'cut-time', 'cut-pause', 'timeline'].map(id => document.getElementById(id));
  const clips = [...timeline.querySelectorAll('a')], head = timeline.querySelector('.head');
  const lengths = takes.map(take => Number(take.dataset.ms)), total = lengths.reduce((a, b) => a + b, 0);
  const starts = lengths.map((_, i) => lengths.slice(0, i).reduce((a, b) => a + b, 0));
  const TAKE = 900, still = calm || light, count = takes.length;
  const wrap = i => (i % count + count) % count;
  const ease = t => t < .5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2;
  const small = matchMedia('(max-width: 760px)');

  let clock = 0, running = !still, held = false, visible = true, last = performance.now(), shown = -1;
  let glide = null;    // {from, to, start, time}: spostamento verso un altro lavoro
  let grab = null;     // trascinamento in corso sul nastro
  let live = new Set();

  const videoOf = i => takes[wrap(i)].querySelector('video');
  // Le clip vanno insieme alla timeline: ferme in pausa, fuori dallo schermo e in una scheda in secondo piano.
  const moving = () => running && visible && !document.hidden;
  function sync(){
    if(!still) for(const k of live){const video = videoOf(k); if(video) moving() ? video.play().catch(() => {}) : video.pause();}
  }
  function prepare(i){
    const video = videoOf(i);
    takes[wrap(i)].querySelector('img').loading = 'eager';
    if(video && !still && !video.src){video.src = small.matches ? video.dataset.small : video.dataset.src; video.preload = 'auto';}
  }
  function start(i){
    const video = videoOf(i);
    if(!video || still) return;
    prepare(i);
    if(video.currentTime > .1) video.currentTime = 0;
    if(moving()) video.play().catch(() => {});
  }
  function stop(i){
    takes[wrap(i)].classList.remove('is-live');
    videoOf(i)?.pause();
  }
  takes.forEach(take => take.querySelector('video')?.addEventListener('playing', () => take.classList.add('is-live')));

  // Si muovono solo trasformazioni: il browser non deve ricalcolare la pagina a ogni fotogramma.
  let width = 0, height = 0, rest = .66, track = 0;
  const spaces = [];
  function measure(){
    width = frame.clientWidth; height = frame.clientHeight; track = timeline.clientWidth;
    rest = parseFloat(getComputedStyle(cut).getPropertyValue('--rest')) / 100;
  }
  const media = takes.map(take => {const image = take.querySelector('img'); return {layers: [...take.querySelectorAll('img, video')], ratio: image.getAttribute('width') / image.getAttribute('height'), focus: parseFloat(take.style.getPropertyValue('--focus')) / 100 || .5};});
  // Un lavoro occupa lo spazio tra left e right: l'immagine lo riempie tenendo al centro il punto importante.
  function place(k, left, right, level){
    const {layers, ratio, focus} = media[k], space = spaces[k] = right - left, scale = Math.max(1, space / (height * ratio));
    takes[k].style.transform = `translateX(${left}px)`;
    takes[k].style.zIndex = level;
    const move = `translate(${(space - height * ratio * scale) * focus}px, ${(height - height * scale) / 2}px) scale(${scale})`;
    for(const layer of layers) layer.style.transform = move;
  }

  // Disegna il nastro alla posizione p: a sinistra il lavoro in onda, al centro il prossimo, a destra quello dopo.
  function draw(p){
    const i = Math.floor(p), f = p - i, first = width * rest * (1 - f), second = width * (1 - (1 - rest) * f);
    const places = new Map([[wrap(i), [0, first, 1]], [wrap(i + 1), [first, second, 2]], [wrap(i + 2), [second, width, 3]]]);
    takes.forEach((take, k) => {
      const spot = places.get(k), seen = spot && spot[1] - spot[0] > .5;
      take.hidden = !seen;
      if(seen) place(k, ...spot);
    });
    blades[0].style.transform = `translateX(${first}px)`;
    blades[0].style.opacity = Math.min(1, (1 - f) * 12);
    blades[1].style.transform = `translateX(${second}px)`;
    blades[1].style.opacity = Math.min(1, f * 12);

    const now = new Set(f > .001 ? [wrap(i), wrap(i + 1)] : [wrap(i)]);
    for(const k of now) if(!live.has(k)) start(k);
    for(const k of live) if(!now.has(k)) stop(k);
    live = now;

    const current = wrap(f > .5 ? i + 1 : i);
    if(current !== shown){
      shown = current;
      const take = takes[current];
      title.textContent = take.dataset.title;
      title.href = take.href;
      kind.textContent = take.dataset.tKind;
      next.textContent = takes[wrap(current + 1)].dataset.title;
      clips.forEach((clip, k) => k === current ? clip.setAttribute('aria-current', 'true') : clip.removeAttribute('aria-current'));
      for(const n of [1, 2]) takes[wrap(current + n)].querySelector('img').loading = 'eager';
      // La clip dopo si scarica quando quella in onda può partire: su una rete lenta non si tolgono banda a vicenda.
      const video = videoOf(current), load = () => prepare(current + 1);
      if(video?.src && video.readyState < 3) video.addEventListener('canplay', load, {once: true}); else load();
    }
  }

  const indexAt = t => starts.findLastIndex(s => s <= t);
  const position = t => {const i = indexAt(t), out = starts[i] + lengths[i] - TAKE; return i + (t > out ? ease((t - out) / TAKE) : 0);};
  const pad = n => String(n).padStart(2, '0');
  function drawClock(){
    head.style.transform = `translateX(${clock / total * track}px)`;
    const f = Math.floor(clock / 40), s = Math.floor(f / 25);
    time.textContent = `00:${pad(Math.floor(s / 60))}:${pad(s % 60)}:${pad(f % 25)}`;
  }

  let drawn = null;
  function render(p){if(p !== drawn){drawn = p; draw(p);}}
  function loop(now){
    // Il primo fotogramma può portare un orario precedente a last: il tempo non torna mai indietro.
    const delta = Math.max(0, Math.min(now - last, 100));
    last = now;
    if(glide){
      const t = Math.min(1, (now - glide.start) / glide.time);
      render(glide.from + (glide.to - glide.from) * ease(t));
      if(t === 1){clock = starts[wrap(glide.to)]; glide = null; drawn = null; drawClock();}
    } else if(moving() && !grab){
      // Con il focus dentro l'apertura il nastro non avanza da solo, così il collegamento non cambia sotto le dita.
      const limit = held ? starts[indexAt(clock)] + lengths[indexAt(clock)] - TAKE - 1 : Infinity;
      clock = Math.min(clock + delta, Math.max(limit, clock)) % total;
      render(position(clock));
      drawClock();
    }
    requestAnimationFrame(loop);
  }
  function goTo(target, from = drawn ?? position(clock)){
    if(calm){clock = starts[wrap(target)]; drawn = null; render(wrap(target)); drawClock(); return;}
    glide = {from, to: target, start: performance.now(), time: Math.max(320, TAKE * Math.min(1, Math.abs(target - from)))};
  }
  const step = n => {const base = Math.floor(position(clock) + .5); goTo(base + n);};
  function setRunning(on){
    running = on;
    pause.textContent = on ? pause.dataset.tPause : pause.dataset.tPlay;
    sync();
  }

  // Trascinare la testina, o il nastro, porta al lavoro prima o dopo. Un clic apre il lavoro in onda o fa entrare il prossimo.
  frame.addEventListener('pointerdown', event => {
    if(event.button || glide) return;
    grab = {x: event.clientX, base: Math.round(position(clock)), moved: false, id: event.pointerId};
  });
  frame.addEventListener('pointermove', event => {
    if(!grab || event.pointerId !== grab.id) return;
    const dx = event.clientX - grab.x;
    if(!grab.moved && Math.abs(dx) < 8) return;
    if(!grab.moved){grab.moved = true; frame.setPointerCapture(grab.id); frame.classList.add('is-dragging');}
    grab.p = grab.base + Math.max(-.999, Math.min(.999, -dx / (frame.clientWidth * .66)));
    render(grab.p);
  });
  const release = event => {
    if(!grab || event.pointerId !== grab.id) return;
    const {moved, p, base} = grab;
    grab = null;
    frame.classList.remove('is-dragging');
    if(!moved) return;
    goTo(base + (Math.abs(p - base) > .18 ? Math.sign(p - base) : 0), p);
    frame.addEventListener('click', stopClick, {capture: true, once: true});
    setTimeout(() => frame.removeEventListener('click', stopClick, {capture: true}), 60);
  };
  const stopClick = event => {event.preventDefault(); event.stopPropagation();};
  frame.addEventListener('pointerup', release);
  frame.addEventListener('pointercancel', release);
  frame.addEventListener('dragstart', event => event.preventDefault());
  frame.addEventListener('click', event => {
    const take = event.target.closest('.take');
    if(!take || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if(takes.indexOf(take) !== shown){event.preventDefault(); if(!glide) step(1);}
  });
  next.addEventListener('click', () => {if(!glide) step(1);});

  // La timeline si scorre: il punto toccato è l'istante che va in onda.
  let scrub = null;
  function seek(event){
    const box = timeline.getBoundingClientRect();
    clock = Math.max(0, Math.min(total - 1, (event.clientX - box.left) / box.width * total));
    glide = null; drawn = null;
    render(position(clock));
    drawClock();
    const i = indexAt(clock), video = videoOf(i);
    if(video?.src && video.readyState){video.currentTime = Math.min((clock - starts[i]) / 1000, (video.duration || 1) - .05); takes[i].classList.add('is-live');}
  }
  timeline.addEventListener('pointerdown', event => {if(!event.button) scrub = {id: event.pointerId, x: event.clientX, moved: false};});
  timeline.addEventListener('pointermove', event => {
    if(!scrub || scrub.id !== event.pointerId) return;
    if(!scrub.moved && Math.abs(event.clientX - scrub.x) < 5) return;
    if(!scrub.moved){scrub.moved = true; scrub.resume = running; setRunning(false); timeline.setPointerCapture(scrub.id);}
    seek(event);
  });
  const endScrub = () => {if(scrub?.moved && scrub.resume) setRunning(true); setTimeout(() => {scrub = null;}, 0);};
  timeline.addEventListener('pointerup', endScrub);
  timeline.addEventListener('pointercancel', endScrub);
  timeline.addEventListener('dragstart', event => event.preventDefault());
  timeline.addEventListener('click', event => {
    // Con Invio il collegamento apre la pagina del lavoro; con il mouse o il dito si sceglie l'istante.
    if(event.ctrlKey || event.metaKey || event.shiftKey || !event.detail) return;
    event.preventDefault();
    if(!scrub?.moved) seek(event);
  });
  timeline.addEventListener('focusin', event => {const i = clips.indexOf(event.target); if(i >= 0 && i !== shown && event.target.matches(':focus-visible')) goTo(i);});

  pause.hidden = still;
  pause.addEventListener('click', () => setRunning(!running));
  cut.addEventListener('focusin', event => {held = event.target !== pause && event.target.matches(':focus-visible');});
  cut.addEventListener('focusout', () => {held = false;});
  // J, K, L come in un programma di montaggio: indietro, pausa, avanti.
  cut.addEventListener('keydown', event => {
    if(event.ctrlKey || event.metaKey || event.altKey) return;
    const key = event.key.toLowerCase();
    if(key === 'k') setRunning(!running); else if(key === 'j') step(-1); else if(key === 'l') step(1); else return;
    event.preventDefault();
  });
  // Uscendo dalla pagina la clip in onda si allarga nella pagina del lavoro: parte dallo spazio che occupa davvero.
  addEventListener('pageswap', () => takes.forEach((take, k) => {take.style.width = `${spaces[k]}px`;}));
  addEventListener('pageshow', () => takes.forEach(take => {take.style.width = '';}));
  new IntersectionObserver(([entry]) => {visible = entry.isIntersecting; sync();}).observe(frame);
  document.addEventListener('visibilitychange', sync);
  new ResizeObserver(() => {if(!width) return; measure(); drawn = null; render(position(clock)); drawClock();}).observe(frame);

  // Le clip partono a pagina caricata: prima vengono testo e immagini.
  const begin = () => {last = performance.now(); live = new Set(); drawn = null; measure(); media.forEach(({layers, ratio}) => layers.forEach(layer => {layer.style.aspectRatio = ratio;})); frame.classList.add('is-ready'); render(position(clock)); drawClock(); requestAnimationFrame(loop);};
  if(document.readyState === 'complete') begin(); else addEventListener('load', begin, {once: true});
}
