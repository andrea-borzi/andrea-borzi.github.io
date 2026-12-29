// Parti della homepage che dipendono dai dati: apertura, lavori scelti, canali, esempi dei servizi.
// In index.html ognuna sta tra due commenti, per esempio <!-- apertura --> e <!-- /apertura -->.
import {existsSync} from 'node:fs';
import {imageSize} from './images.mjs';
import {fitStyle} from './fit.mjs';
import {e, head, picture, clip, hasClip, cover, firstSentence, facts, compare, number, since, sui, tutti} from './page.mjs';

const ratio = file => {const {width, height} = imageSize(file); return width / height;};
const page = p => `projects/${p.slug}.html`;

// Apertura: un lavoro a sinistra della testina, il prossimo a destra. Sotto, la timeline.
export function openingHTML({reel, projects}){
  const items = reel.map(item => {
    const work = projects.find(p => p.slug === item.work);
    if(!work) throw new Error(`Apertura: il lavoro "${item.work}" non esiste in data/portfolio.json.`);
    return {...item, work, file: item.photo ?? `img/reel/${work.arg}.webp`};
  });
  const takes = items.map(({work, file, photo, ms, focus}, i) => `<a class="take" href="${page(work)}" tabindex="-1" style="--focus:${focus}%" data-ms="${ms}" data-title="${e(work.title)}" data-t-kind="${e(work.meta)}"${i > 1 ? ' hidden' : ''}>${picture(file, {sizes: '(max-width:760px) 80vw, 66vw', first: i === 0})}${photo ? '' : clip(work.arg)}</a>`).join('');
  const strip = items.map(({work, file, ms}) => `<li style="flex-grow:${ms}"><a href="${page(work)}">${picture(file, {sizes: '12vw', alt: work.title})}</a></li>`).join('');
  const [first, second] = items;
  return `<div class="cut-frame" aria-hidden="true">${takes}<span class="cut-head">${head}</span><span class="cut-head">${head}</span></div>
<div class="cut-caption"><div class="cut-on"><p class="cut-now"><a id="cut-title" href="${page(first.work)}" translate="no">${e(first.work.title)}</a> <span id="cut-kind">${e(first.work.meta)}</span></p><p class="cut-time" id="cut-time" aria-hidden="true">00:00:00:00</p><button class="cut-pause" id="cut-pause" type="button" aria-keyshortcuts="K" data-t-play="Riprendi" data-t-pause="Ferma" hidden>Ferma</button></div><p class="cut-next" aria-hidden="true">Poi <button type="button" id="cut-next" tabindex="-1" translate="no">${e(second.work.title)}</button></p></div>
<div class="wrap"><div class="timeline" id="timeline"><ol aria-label="Lavori nell’apertura">${strip}</ol>${head}</div></div>`;
}

// Per chi ha montato, subito sotto l'apertura: ogni nome porta al lavoro.
export function clientsHTML({clients, projects}){
  const names = clients.map(({name, work}) => {
    const p = projects.find(item => item.slug === work);
    if(!p) throw new Error(`Clienti: il lavoro "${work}" non esiste.`);
    return `<li><a href="${page(p)}" translate="no">${e(name)}</a></li>`;
  });
  return `<p>Ho montato per</p>${head}<ul>${names.join('')}</ul>`;
}

// Una scheda: l'immagine resta nel suo formato (16:9, 2,4:1, 9:16) e il titolo porta alla pagina del lavoro.
function workHTML(p, {file, shape = ratio(file), sizes, media, className = ''}){
  return `<article class="work${className ? ' ' + className : ''}" style="--ratio:${shape.toFixed(4)}"><div class="work-media" data-wipe>${media ?? `${picture(file, {sizes})}${hasClip(p) ? clip(p.arg) : ''}`}</div><div class="work-text"><h3><a href="${page(p)}" translate="no">${e(p.title)}</a></h3><p>${e(p.home ?? firstSentence(p.description))}</p><p class="facts">${facts({...p, kind: ''})}</p></div></article>`;
}

// Il primo lavoro a tutta larghezza, gli altri a coppie alte uguali, le serie fotografiche in una striscia.
// Un formato panoramico rimasto senza coppia chiude a tutta larghezza.
export function featuredHTML({projects, photos}){
  const featured = projects.filter(p => p.featured && p.act !== 'channel').sort((a, b) => a.featured - b.featured);
  const [first, ...others] = featured, rows = [];
  const file = p => hasClip(p) ? `img/reel/${p.arg}.webp` : cover(p);
  rows.push(`<div class="works works--full">${workHTML(first, {file: first.compare?.[0].left ?? file(first), sizes: '100vw', media: first.compare && compare(first.compare[0])})}</div>`);
  let pair = [];
  const flush = () => {if(pair.length === 1 && ratio(file(pair[0])) > 2) rows.push(`<div class="works works--full">${workHTML(pair[0], {file: file(pair[0]), sizes: '100vw'})}</div>`); else if(pair.length) rows.push(`<div class="works">${pair.map(p => workHTML(p, {file: file(p), sizes: ratio(file(p)) < 1 ? '(max-width:760px) 46vw, 24vw' : '(max-width:760px) 100vw, 62vw', className: ratio(file(p)) < 1 ? 'work--tall' : ''})).join('')}</div>`); pair = [];};
  for(const p of others){
    if(p.act !== 'photo'){pair.push(p); if(pair.length === 2) flush(); continue;}
    flush();
    const strip = []; let width = 0;
    for(const photo of photos[p.arg]){if(width >= 5) break; strip.push(photo); width += ratio(photo);}
    rows.push(`<div class="works">${workHTML(p, {file: strip[0], shape: width, className: 'work--series', media: strip.map(photo => `<span style="--ratio:${ratio(photo).toFixed(4)}">${picture(photo, {sizes: `(max-width:760px) 60vw, ${Math.round(96 * ratio(photo) / width)}vw`})}</span>`).join('')})}</div>`);
  }
  flush();
  return rows.join('\n');
}

const watch = id => `https://www.youtube.com/watch?v=${id}`;
const thumb = id => [`img/youtube/thumbs/${id}.jpg`, `img/youtube/${id}.jpg`].find(existsSync);

// Un video di un canale: si apre nella finestra del sito, con titolo e visualizzazioni.
export function videoLink(video, {root = '', views, sizes = '320px', content = ''} = {}){
  const file = existsSync(`img/youtube/${video.id}.jpg`) ? `img/youtube/${video.id}.jpg` : thumb(video.id);
  return `<a href="${watch(video.id)}" target="_blank" rel="noopener" data-video="${e(video.id)}" data-title="${e(video.title)}"${views ? ` data-views="${number(views)}"` : ''}>${file ? picture(file, {root, sizes, alt: content ? '' : video.title, attrs: 'translate="no"'}) : `<span class="no-thumb" translate="no">${e(video.title)}</span>`}${content}</a>`;
}

export function totalHTML({channels, archives, views}){
  const all = channels.flatMap(channel => archives[channel.slug]);
  const total = number(views.sum(all)), first = all.map(v => v.published).filter(Boolean).sort()[0];
  return `<div class="wrap total-box"><p class="total" data-fit-number style="${fitStyle(total, 0)}">${total}</p><p class="total-note">views ${sui(all.length)} video che ho montato per questi canali${first ? ` ${since('dal', first)}` : ''}. ${views.updated ? `Dati di YouTube, aggiornati ${since('al', views.updated)}.` : ''}</p></div>`;
}

export function channelsHTML({channels, archives, views}){
  const [main, ...twins] = channels, videos = archives[main.slug];
  const onHome = channel => archives[channel.slug].filter(v => !channel.notOnHome.includes(v.id)), wall = onHome(main);
  const top = list => list.reduce((a, b) => views.of(b) > views.of(a) ? b : a, list[0]), best = top(wall);
  const stat = (label, value) => `<div><dt>${label}</dt><dd>${value}</dd></div>`;
  const stats = list => `<dl class="stats">${stat('Video montati', number(list.length))}${stat('Views', number(views.sum(list)))}${stat('Il più visto', number(views.of(top(list))))}</dl>`;
  // L'ultima casella del muro riempie la riga: il telefono mostra 23 video su cinque colonne, il computer tutti su dieci.
  const last = `--from:${wall.length % 10 + 1};--from-small:${Math.min(23, wall.length) % 5 + 1}`;
  return `<article class="channel channel--main"><div class="wrap channel-head"><h3><a href="${page(main)}" translate="no">${e(main.title)}</a></h3><p>${e(main.description)}</p>${stats(videos)}</div>
<a class="skip-wall" href="#canali-gemelli">Salta i ${wall.length} video</a>
<ul class="wall" id="wall" data-playlist>${wall.map(v => `<li>${videoLink(v, {views: views.of(v), sizes: '(max-width:760px) 20vw, 10vw'})}</li>`).join('')}<li class="wall-all" style="${last}"><a href="${page(main)}">Tutti i video</a></li></ul>
<p class="wrap wall-line" id="wall-line" aria-hidden="true"><span translate="no">${e(best.title)}</span> <span>${number(views.of(best))} views</span></p></article>
<div class="twins" id="canali-gemelli">${twins.map(channel => {const list = archives[channel.slug]; return `<article class="channel"><h3><a href="${page(channel)}" translate="no">${e(channel.title)}</a></h3><p>${e(channel.topic)}</p>${stats(list)}<ul class="twin-videos" data-playlist>${onHome(channel).slice(0, 4).map(v => `<li>${videoLink(v, {views: views.of(v), sizes: '(max-width:760px) 46vw, 24vw'})}</li>`).join('')}</ul><p class="channel-all"><a href="${page(channel)}">${tutti(list.length)} video</a></p></article>`;}).join('')}${head}</div>`;
}

// Esempi accanto a ogni servizio: i lavori elencati in index.html, alti uguali e larghi secondo il loro formato.
export function examplesHTML(slugs, {projects, archives}){
  return slugs.map(slug => {
    const p = projects.find(item => item.slug === slug);
    if(!p) throw new Error(`Servizi: il lavoro "${slug}" non esiste.`);
    const file = p.act === 'channel' ? thumb(archives[p.slug][0].id) : cover(p);
    return `<li style="--ratio:${ratio(file).toFixed(4)}"><a href="${page(p)}">${picture(file, {sizes: '(max-width:760px) 60vw, 26vw'})}<span translate="no">${e(p.title)}</span></a></li>`;
  }).join('');
}

