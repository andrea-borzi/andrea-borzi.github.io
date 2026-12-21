// Pagina di un lavoro: video dentro la pagina, fotogrammi come punti d'ingresso, foto a tutto schermo, post di Instagram.
import {calm, openDialog, youtube} from './site.js';
import './compare.js';

const plain = event => !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && !event.button;

// Il video prende il posto della copertina; un fotogramma lo fa partire da quel momento.
const stage = document.querySelector('#stage[data-video]');
if(stage){
  const poster = [...stage.childNodes], {video, title, start = 0} = stage.dataset;
  const play = (seconds, scroll) => {
    const frame = youtube(video, title, seconds);
    stage.classList.add('is-on');
    stage.replaceChildren(frame);
    frame.focus({preventScroll: true});
    if(scroll) stage.scrollIntoView({behavior: calm ? 'auto' : 'smooth', block: 'start'});
  };
  document.addEventListener('click', event => {
    const link = event.target.closest('.stage-play, [data-seek]');
    if(!link || !plain(event)) return;
    event.preventDefault();
    play(Number(link.dataset.seek ?? start), 'seek' in link.dataset);
  });
  document.addEventListener('revoke-external', () => {stage.classList.remove('is-on'); stage.replaceChildren(...poster);});
}

// Fotografie: frecce, tastiera, dito. La foto nuova entra con un taglio, dal lato in cui si sta andando.
const gallery = document.querySelector('#gallery'), box = document.querySelector('#lightbox');
if(gallery && box){
  const links = [...gallery.querySelectorAll('[data-photo]')];
  const [view, name, count] = ['stage', 'title', 'count'].map(id => box.querySelector(`#lightbox-${id}`));
  const steps = box.querySelectorAll('[data-step]');
  let at = 0;
  const load = i => Object.assign(new Image(), {src: links[(i + links.length) % links.length].href});
  const show = (i, direction = 0) => {
    at = (i + links.length) % links.length;
    const image = load(at), photo = document.createElement('div');
    image.alt = links[at].querySelector('img').alt || links[at].getAttribute('aria-label');
    photo.className = `photo ${{1: 'from-right', '-1': 'from-left'}[direction] ?? ''}`;
    photo.append(image);
    view.replaceChildren(...[...view.children].slice(-1), photo);
    const clean = () => {while(view.firstChild && view.firstChild !== photo) view.firstChild.remove();};
    if(direction && !calm) photo.addEventListener('animationend', clean, {once: true}); else clean();
    name.textContent = gallery.dataset.title;
    count.textContent = links.length > 1 ? `${at + 1} ${count.dataset.tOf} ${links.length}` : '';
    if(links.length > 1){load(at + 1); load(at - 1);}
  };
  steps.forEach(button => {button.hidden = links.length < 2; button.addEventListener('click', () => show(at + Number(button.dataset.step), Number(button.dataset.step)));});
  gallery.addEventListener('click', event => {
    const link = event.target.closest('[data-photo]');
    if(!link || !plain(event)) return;
    event.preventDefault();
    show(links.indexOf(link));
    openDialog(box);
  });
  box.addEventListener('keydown', event => {
    const step = {ArrowRight: 1, ArrowLeft: -1}[event.key];
    if(step && links.length > 1){event.preventDefault(); show(at + step, step);}
  });
  let from = null;
  view.addEventListener('pointerdown', event => {from = event.clientX;});
  view.addEventListener('pointerup', event => {
    const moved = event.clientX - from;
    from = null;
    if(links.length < 2) return;
    if(Math.abs(moved) > 40) show(at + (moved < 0 ? 1 : -1), moved < 0 ? 1 : -1);
    else if(event.pointerType === 'mouse'){const {left, width} = view.getBoundingClientRect(), side = event.clientX > left + width / 2 ? 1 : -1; show(at + side, side);}
  });
  view.addEventListener('dragstart', event => event.preventDefault());
  box.addEventListener('close', () => {view.replaceChildren(); links[at].focus({preventScroll: true}); links[at].scrollIntoView({block: 'nearest'});});
}

// Instagram parte solo dopo il consenso, che vale finché la pagina resta aperta.
const posts = document.querySelector('#posts'), postStage = document.querySelector('#post-stage');
if(posts && postStage){
  const cover = [...postStage.childNodes], links = [...posts.querySelectorAll('[data-post]')];
  let allowed = false;
  const mark = link => links.forEach(item => item === link ? item.setAttribute('aria-current', 'true') : item.removeAttribute('aria-current'));
  const embed = link => {
    const frame = Object.assign(document.createElement('iframe'), {src: `${link.href}embed/`, title: link.getAttribute('aria-label'), allow: 'autoplay; encrypted-media; picture-in-picture', allowFullscreen: true});
    postStage.classList.add('is-on');
    postStage.replaceChildren(frame);
  };
  const ask = link => {
    const question = document.querySelector('#consent').content.cloneNode(true);
    question.querySelector('[data-external]').href = link.href;
    question.querySelector('[data-allow]').addEventListener('click', () => {allowed = true; embed(link);});
    postStage.classList.remove('is-on');
    postStage.replaceChildren(question);
    postStage.querySelector('[data-allow]').focus({preventScroll: true});
  };
  posts.addEventListener('click', event => {
    const link = event.target.closest('[data-post]');
    if(!link || !plain(event)) return;
    event.preventDefault();
    mark(link);
    (allowed ? embed : ask)(link);
    postStage.scrollIntoView({behavior: calm ? 'auto' : 'smooth', block: 'nearest'});
  });
  document.addEventListener('revoke-external', () => {allowed = false; mark(null); postStage.classList.remove('is-on'); postStage.replaceChildren(...cover);});
}
