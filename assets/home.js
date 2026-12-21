import {calm, light, mouse, copy} from './site.js';
import './opening.js';
import './compare.js';

// I vecchi collegamenti all'archivio filtrato portano alla pagina con tutti i lavori.
if(new URLSearchParams(location.search).has('filtro')) location.replace(`projects/${location.search}`);

// Lavori scelti: la clip parte sotto il puntatore; sul telefono parte quella più al centro dello schermo, una alla volta.
const small = matchMedia('(max-width: 760px)');
let playing = null;
function play(media){
  if(playing === media) return;
  if(playing) rest(playing);
  playing = media;
  const video = media.querySelector('video');
  if(!video.src) video.src = small.matches ? video.dataset.small : video.dataset.src;
  video.loop = true;
  video.play().then(() => {if(playing === media){media.classList.add('is-playing'); follow(media, video);}}).catch(() => {});
}
function rest(media){
  if(playing === media) playing = null;
  media.classList.remove('is-playing');
  const video = media.querySelector('video');
  video.pause();
  video.currentTime = 0;
}
function follow(media, video){
  if(playing !== media) return;
  media.style.setProperty('--progress', video.duration ? video.currentTime / video.duration : 0);
  requestAnimationFrame(() => follow(media, video));
}
const clips = [...document.querySelectorAll('.work-media:has(> video)')];
if(!calm && !light){
  if(mouse) clips.forEach(media => {
    const work = media.closest('.work');
    work.addEventListener('pointerenter', () => play(media));
    work.addEventListener('pointerleave', () => rest(media));
  });
  else{
    const watcher = new IntersectionObserver(entries => entries.forEach(({isIntersecting, target}) => isIntersecting ? play(target) : playing === target && rest(target)), {rootMargin: '-30% 0px -30% 0px'});
    clips.forEach(media => watcher.observe(media));
  }
}

// Canali: sotto il muro di miniature, titolo e visualizzazioni del video indicato.
const wall = document.querySelector('#wall'), line = document.querySelector('#wall-line');
if(wall && line){
  const initial = [...line.children].map(span => span.textContent);
  const write = (title, views) => {line.children[0].textContent = title; line.children[1].textContent = views;};
  const point = event => {const link = event.target.closest('a[data-video]'); if(link) write(link.dataset.title, link.dataset.views ? `${link.dataset.views} views` : ''); else write(...initial);};
  wall.addEventListener('pointerover', point);
  wall.addEventListener('focusin', point);
  wall.addEventListener('pointerleave', () => write(...initial));
  wall.addEventListener('focusout', () => write(...initial));
}

// La lettera: diventa un messaggio già scritto per WhatsApp o per l'email. Niente passa da un server.
const letter = document.querySelector('#letter');
if(letter){
  const sentence = () => {
    // Il testo si legge dalla pagina, con le risposte al posto dei campi; quelli vuoti spariscono insieme alla loro frase.
    const {nome, lavoro, quantita, quando, messaggio} = Object.fromEntries([...new FormData(letter)].map(([name, value]) => [name, String(value).trim()]));
    const [hello, need, from] = [...letter.querySelector('.letter-text').childNodes].filter(node => node.nodeType === Node.TEXT_NODE).map(node => node.textContent.trim()).filter(Boolean);
    // Senza nome la frase continua dopo la virgola: "Ciao Andrea, mi serve…".
    const greeting = nome ? `${hello} ${nome}.` : `${hello.split(',')[0]},`;
    const ask = nome ? need : need.replace(/^\p{Lu}(?=\p{Ll})/u, letter => letter.toLowerCase());
    return [greeting, `${ask} ${lavoro}${quantita ? `, ${quantita}` : ''}.`, quando && `${from} ${quando}.`].filter(Boolean).join(' ') + (messaggio ? `\n\n${messaggio}` : '');
  };
  letter.addEventListener('submit', event => {
    event.preventDefault();
    const text = sentence();
    if(event.submitter?.value === 'email'){
      const choice = letter.elements.lavoro.value;
      location.href = `${letter.action}?subject=${encodeURIComponent(choice[0].toUpperCase() + choice.slice(1))}&body=${encodeURIComponent(text)}`;
    } else open(`https://api.whatsapp.com/send/?phone=393461407638&text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  });
  const button = document.querySelector('#letter-copy');
  button.addEventListener('click', () => copy(button, sentence()).catch(() => {}));
  // Da un servizio si arriva al contatto con la richiesta già scelta.
  document.querySelectorAll('[data-ask]').forEach(link => link.addEventListener('click', () => {letter.elements.lavoro.selectedIndex = Number(link.dataset.ask);}));
}
