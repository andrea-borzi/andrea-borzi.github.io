// Pagina di un singolo lavoro. La struttura dipende da cosa c'è da mostrare: video, foto, immagine, post o link.
import {existsSync} from 'node:fs';
import {imageSize} from './images.mjs';
import {e, head, picture, cover, compare, clock, document, lightbox} from './page.mjs';

const root = '../';
const ratio = file => {const {width, height} = imageSize(file); return width / height;};
const watch = (id, seconds) => `https://www.youtube.com/watch?v=${id}${seconds ? `&t=${Math.round(seconds)}s` : ''}`;
const post = id => `https://www.instagram.com/p/${id}/`;

function details(p, extra = []){
  const rows = [['Cosa', p.meta], ['Contesto', p.kind], ['Ruolo', p.role], ['Durata', p.duration && clock(p.duration)], ...extra, ['Anno', p.year]].filter(([, value]) => value);
  return `<dl class="details">${rows.map(([label, value]) => `<div><dt>${label}</dt><dd>${e(value)}</dd></div>`).join('')}</dl>`;
}

const intro = (p, {actions = '', extra} = {}) => `<div class="intro"><h1 translate="no">${e(p.title)}</h1>${p.description ? `<p class="lead">${e(p.description)}</p>` : ''}${details(p, extra)}${actions ? `<p class="actions">${actions}</p>` : ''}</div>`;

// Il video parte dentro la pagina; senza JavaScript il collegamento porta a YouTube.
function videoStage(p){
  const file = cover(p);
  return `<div class="stage" id="stage" data-picture style="--ratio:${Math.max(ratio(file), 16 / 9).toFixed(4)}" data-video="${p.arg}" data-title="${e(p.title)}"${p.start ? ` data-start="${p.start}"` : ''}><a class="stage-play" href="${watch(p.arg, p.start)}" target="_blank" rel="noopener">${picture(file, {root, sizes: '100vw', first: true})}<span class="stage-label">Guarda il video${p.duration ? ` <span>${clock(p.duration - (p.start || 0))}</span>` : ''}</span></a></div>`;
}

// I fotogrammi sono punti d'ingresso: un clic fa partire il video da quel momento.
function stills(p){
  const files = (p.stills || []).map((seconds, i) => ({seconds, file: `img/lavori/${p.slug}/${String(i + 1).padStart(2, '0')}.webp`})).filter(({file}) => existsSync(file));
  if(!files.length) return '';
  const large = i => files.length > 4 && (i === 0 || i === files.length - 1);
  return `<section class="stills wrap" aria-labelledby="stills-title"><h2 id="stills-title">Fotogrammi</h2><ol class="sheet sheet--${files.length}">${files.map(({seconds, file}, i) => `<li><a href="${watch(p.arg, seconds)}" target="_blank" rel="noopener" data-seek="${Math.floor(seconds)}" aria-label="Guarda da ${clock(seconds)}">${picture(file, {root, sizes: large(i) ? '(max-width:760px) 100vw, 66vw' : '(max-width:760px) 50vw, 34vw'})}<span class="still-time">${clock(seconds)}</span></a></li>`).join('')}</ol></section>`;
}

const comparisons = p => (p.compare || []).map(item => `<div class="page-compare">${compare(item, {root})}</div>`).join('');

// Foto in righe a filo dei margini: una grande, poi righe più fitte, secondo il formato di ogni scatto.
export function photoRows(photos, targets = [1.8, 4.6, 3.4]){
  const rows = [];
  let row = [], sum = 0;
  for(const photo of photos){
    const target = targets[rows.length % targets.length], shape = ratio(photo);
    if(row.length && Math.abs(sum + shape - target) > Math.abs(sum - target)){rows.push(row); row = []; sum = 0;}
    row.push({photo, shape}); sum += shape;
  }
  if(row.length) (sum < 1.5 && rows.length ? rows.at(-1) : rows[rows.push([]) - 1]).push(...row);
  return rows;
}
function gallery(p, photos){
  let index = 0;
  return `<div class="gallery wrap" id="gallery" data-title="${e(p.title)}">${photoRows(photos).map(row => {
    const sum = row.reduce((total, {shape}) => total + shape, 0);
    return `<div class="gallery-row">${row.map(({photo, shape}) => `<a href="${root}${photo}" style="--ratio:${shape.toFixed(4)}" data-photo="${index++}"${index === 1 ? ' data-picture' : ''} aria-label="Fotografia ${index} di ${photos.length}">${picture(photo, {root, sizes: `(max-width:760px) 100vw, ${Math.ceil(96 * shape / sum)}vw`, first: index === 1})}</a>`).join('')}</div>`;
  }).join('')}</div>`;
}

function posts(ids){
  return `<div class="posts"><h2>${ids.length} contenuti</h2><ol id="posts">${ids.map((id, i) => `<li><a href="${post(id)}" target="_blank" rel="noopener" data-post="${e(id)}" aria-label="Contenuto ${i + 1}">${i + 1}</a></li>`).join('')}</ol></div>`;
}
// Instagram resta spento finché chi visita non lo accende.
const consent = `<template id="consent"><div class="consent"><h2>Riproduci un contenuto esterno</h2><p>Attivando Instagram (Meta), il tuo indirizzo IP e le informazioni del browser vengono trasmessi al fornitore, che può usare cookie per misurazione e profilazione. È facoltativo: puoi aprire il contenuto su Instagram. La scelta vale solo finché resti su questa pagina.</p><p class="actions"><button type="button" class="button" data-allow>Consenti Instagram e riproduci</button><a class="button button--quiet" data-external target="_blank" rel="noopener">Apri su Instagram</a></p><p><a href="../privacy.html">Privacy e cookie</a></p></div></template>`;

const openLabel = {'cyberpunk-academy': 'Gioca', 'future-vibes-space': 'Entra nello spazio', 'html-portfolio': 'Apri il sito'};

export function around(previous, next){
  const side = (p, label, className) => `<a class="${className}" href="${p.slug}.html">${picture(cover(p), {root, sizes: '(max-width:760px) 100vw, 50vw', attrs: ratio(cover(p)) < 1 ? 'style="object-position:50% 20%"' : ''})}<span class="around-text"><span>${label}</span><strong translate="no">${e(p.title)}</strong></span></a>`;
  return `<nav class="around" aria-label="Altri lavori">${side(previous, 'Lavoro precedente', 'around-previous')}${head}${side(next, 'Lavoro successivo', 'around-next')}</nav>`;
}

export function projectPage(p, {photos, instagram, previous, next}){
  const file = cover(p), shape = ratio(file), scripts = ['project'];
  let main, extra = '';
  if(p.act === 'video') main = `${videoStage(p)}<div class="wrap">${intro(p, {actions: `<a class="link" href="${watch(p.arg, p.start)}" target="_blank" rel="noopener">Apri su YouTube</a>`})}</div>${comparisons(p)}${stills(p)}`;
  else if(p.act === 'photo'){
    const series = photos[p.arg];
    main = `<div class="wrap">${intro(p, {extra: [['Fotografie', String(series.length)]]})}</div>${gallery(p, series)}`;
    extra = lightbox;
  }
  else if(p.act === 'shorts'){
    main = `<div class="wrap beside"><div class="beside-media beside-media--tall" id="post-stage" data-picture>${picture(file, {root, sizes: '(max-width:760px) 100vw, 32vw', first: true})}</div><div class="beside-text">${intro(p)}${posts(instagram[p.arg])}</div></div>`;
    extra = consent;
  }
  else if(p.act === 'link'){
    const action = `<a class="button" href="${e(p.arg)}" target="_blank" rel="noopener">${openLabel[p.slug] || 'Apri il progetto'}</a>`;
    main = shape < 1.5
      ? `<div class="wrap beside"><a class="beside-media" data-picture href="${e(p.arg)}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">${picture(file, {root, sizes: '(max-width:760px) 100vw, 56vw', first: true})}</a><div class="beside-text">${intro(p, {actions: action})}</div></div>`
      : `<a class="stage stage--link" data-picture style="--ratio:${shape.toFixed(4)}" href="${e(p.arg)}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">${picture(file, {root, first: true})}</a><div class="wrap">${intro(p, {actions: action})}</div>`;
  }
  else{
    main = `<div class="wrap beside" id="gallery" data-title="${e(p.title)}"><a class="beside-media" data-picture href="${root}${e(p.arg)}" data-photo="0" aria-label="Ingrandisci l’immagine">${picture(file, {root, sizes: '(max-width:760px) 100vw, 56vw', first: true})}</a><div class="beside-text">${intro(p)}</div></div>`;
    extra = lightbox;
  }
  const preview = `img/lavori/${p.slug}/anteprima.jpg`;
  return document({
    title: `${p.title}, ${p.meta.charAt(0).toLowerCase()}${p.meta.slice(1)} di Andrea Borzì`, description: p.description || `${p.title}. ${p.meta} di Andrea Borzì, video editor e motion designer a Catania.`,
    page: `projects/${p.slug}.html`, image: existsSync(preview) ? preview : file, imageAlt: p.title, type: 'article', here: 'lavori', bodyClass: `project project--${p.act}`, scripts,
    main: `${main}${around(previous, next)}`, extra
  });
}
