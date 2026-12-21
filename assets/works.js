// Tutti i lavori: filtri per genere e, con il mouse, un monitor che scorre ogni video sotto il puntatore.
import {calm, mouse} from './site.js';

// Il filtro resta nell'indirizzo, così un elenco già filtrato si può condividere.
const buttons = [...document.querySelectorAll('[data-filter]')], sections = [...document.querySelectorAll('[data-group]')];
function filter(id, write){
  if(!buttons.some(button => button.dataset.filter === id)) id = '';
  buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === id)));
  sections.forEach(section => {section.hidden = Boolean(id) && section.dataset.group !== id;});
  document.body.classList.toggle('is-filtered', Boolean(id));
  document.dispatchEvent(new Event('filtered'));
  if(!write) return;
  const url = new URL(location);
  if(id) url.searchParams.set('filtro', id); else url.searchParams.delete('filtro');
  history.replaceState(null, '', url);
}
buttons.forEach(button => button.addEventListener('click', () => {
  const change = () => filter(button.dataset.filter, true);
  if(calm || !document.startViewTransition) change(); else document.startViewTransition(change);
}));
filter(new URLSearchParams(location.search).get('filtro') ?? '');

const monitor = document.querySelector('#monitor'), index = document.querySelector('#index');
if(monitor && index && mouse){
  const COLUMNS = 5, ROWS = 4;
  const still = monitor.querySelector('.monitor-screen img'), film = monitor.querySelector('.monitor-film');
  const track = monitor.querySelector('.monitor-track'), time = monitor.querySelector('.monitor-time'), text = monitor.querySelector('.monitor-text');
  const clock = seconds => {const s = Math.round(seconds); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;};
  let current = null;

  function open(link){
    if(link === current) return;
    current?.removeAttribute('data-on');
    current = link;
    link.dataset.on = '';
    index.classList.add('has-current');
    show(link);
  }
  function show(link){
    still.src = link.dataset.cover;
    text.textContent = link.dataset.tText;
    film.style.backgroundImage = link.dataset.film ? `url("${link.dataset.film}")` : '';
    film.style.setProperty('--shape', link.dataset.shape || '');
    rest(link);
  }
  // Fermo: copertina e testina all'inizio.
  function rest(link){
    monitor.classList.remove('is-scrubbing');
    track.style.setProperty('--x', 0);
    time.textContent = link.dataset.seconds ? clock(link.dataset.seconds) : '';
  }
  function scrub(link, x){
    if(!link.dataset.film) return;
    const frames = Number(link.dataset.frames), frame = Math.min(frames - 1, Math.floor(x * frames));
    film.style.backgroundPosition = `${frame % COLUMNS / (COLUMNS - 1) * 100}% ${Math.floor(frame / COLUMNS) / (ROWS - 1) * 100}%`;
    track.style.setProperty('--x', x);
    time.textContent = link.dataset.seconds ? `${clock(x * link.dataset.seconds)} / ${clock(link.dataset.seconds)}` : '';
    monitor.classList.add('is-scrubbing');
  }
  index.addEventListener('pointermove', event => {
    const link = event.target.closest('a[data-cover]');
    if(!link) return;
    open(link);
    const {left, width} = link.getBoundingClientRect();
    scrub(link, Math.min(.9999, Math.max(0, (event.clientX - left) / width)));
  });
  index.addEventListener('pointerleave', () => {if(current){rest(current); current.removeAttribute('data-on'); current = null; index.classList.remove('has-current');}});
  index.addEventListener('focusin', event => {const link = event.target.closest('a[data-cover]'); if(link?.matches(':focus-visible')) open(link);});
  // Da fermo il monitor mostra il primo lavoro dell'elenco.
  const first = () => {if(!current) show(sections.find(section => !section.hidden).querySelector('a[data-seconds], a[data-film]') ?? sections.find(section => !section.hidden).querySelector('a[data-cover]'));};
  document.addEventListener('filtered', first);
  first();
  // I fogli dei fotogrammi si scaricano in anticipo per le righe visibili.
  const ahead = new IntersectionObserver(entries => entries.forEach(({isIntersecting, target}) => {
    if(!isIntersecting) return;
    ahead.unobserve(target);
    if(!navigator.connection?.saveData) for(const src of [target.dataset.cover, target.dataset.film]) if(src) new Image().src = src;
  }), {rootMargin: '100px'});
  addEventListener('load', () => index.querySelectorAll('a[data-cover]').forEach(link => ahead.observe(link)));
}
