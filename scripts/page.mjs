// Pezzi comuni a tutte le pagine: testata, menu del telefono, piè di pagina, finestre per video e foto, immagini.
import {existsSync} from 'node:fs';
import {imageSize, srcset} from './images.mjs';

export const site = {
  url: 'https://andreaborzi.com/',
  email: 'borzi.andrea98@gmail.com',
  whatsapp: 'https://api.whatsapp.com/send/?phone=393461407638',
  youtube: 'https://www.youtube.com/@iAkyy',
  instagram: 'https://www.instagram.com/andreaborzi98/',
  linkedin: 'https://www.linkedin.com/in/andreasborzi/',
  behance: 'https://www.behance.net/andreaborzi',
  artstation: 'https://www.artstation.com/andreaborzi'
};
// I profili in ordine: stanno nel piè di pagina e nei dati per i motori di ricerca.
export const profiles = [['LinkedIn', site.linkedin], ['Behance', site.behance], ['ArtStation', site.artstation], ['YouTube', site.youtube], ['Instagram', site.instagram]];
export const e = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

// La testina del logo: barra e triangolo, disegnati in CSS con le stesse proporzioni della favicon.
export const head = '<i class="head" aria-hidden="true"></i>';

const sections = [['lavori', 'Lavori'], ['canali', 'Canali'], ['servizi', 'Servizi'], ['chi-sono', 'Chi sono']];

// root: percorso verso la cartella principale. page: indirizzo della pagina. here: voce del menu da segnare come attiva.
export function header({root = '', page = 'index.html', here = ''} = {}){
  const home = page === 'index.html', base = root || './';
  const target = id => home ? `#${id}` : id === 'lavori' ? `${root}projects/` : `${base}#${id}`;
  const current = id => id === here ? ' aria-current="true"' : '';
  const english = `${root}en/${page.replace(/(^|\/)index\.html$/, '$1')}`;
  const language = `<a class="language" data-language href="${english}" hreflang="en" lang="en">English</a>`;
  const links = sections.map(([id, label]) => `<a href="${target(id)}"${current(id)}>${label}</a>`).join('');
  return `<header class="bar"><a class="mark" href="${home ? '#top' : base}" aria-label="Andrea Borzì, pagina iniziale">Andrea ${head} Borzì</a><nav class="bar-nav" aria-label="Menu principale">${links}${language}<a class="bar-cta" href="${target('contatto')}">Preventivo</a></nav><button class="bar-menu" type="button" aria-haspopup="dialog" aria-controls="menu">Menu</button></header>
<dialog class="menu" id="menu" aria-label="Menu"><div class="menu-bar"><span class="mark">Andrea ${head} Borzì</span><button class="bar-menu" type="button" data-close>Chiudi</button></div><nav class="menu-links" aria-label="Menu principale">${links}<a href="${target('contatto')}">Preventivo</a></nav><p class="menu-foot"><a href="${site.whatsapp}" target="_blank" rel="noopener">WhatsApp</a><a href="mailto:${site.email}">Email</a>${language}</p></dialog>`;
}

export function footer({root = '', page = 'index.html'} = {}){
  const home = page === 'index.html';
  const contact = home ? '' : `<div class="foot-contact"><p><a href="${root || './'}#contatto">Raccontami il tuo progetto</a></p><p class="foot-ways"><a href="${site.whatsapp}" target="_blank" rel="noopener">WhatsApp</a><a href="mailto:${site.email}">${site.email}</a></p></div>`;
  return `<footer class="foot"><div class="wrap">${contact}<ul class="foot-links"><li>Video editor e motion designer, Catania</li>${profiles.map(([name, url]) => `<li><a href="${url}" target="_blank" rel="noopener">${name}</a></li>`).join('')}<li><a href="${root}privacy.html">Privacy e cookie</a></li><li><button type="button" data-revoke data-t-done="Contenuti esterni disattivati">Disattiva contenuti esterni</button><span id="privacy-status" role="status"></span></li><li><a href="#top">Torna su</a></li></ul><p class="sign" id="sign"><span class="sr">© ${new Date().getFullYear()} Andrea Borzì</span><span class="sign-name" aria-hidden="true">Andrea ${head} Borzì</span></p></div></footer>
${player}`;
}

// Finestra unica per i video: canali e showreel si guardano qui, uno dopo l'altro.
const player = `<dialog class="screen" id="player" aria-labelledby="player-title"><div class="screen-stage" id="player-stage"></div><div class="screen-bar"><p class="screen-title" id="player-title" tabindex="-1" autofocus translate="no"></p><p class="screen-count" id="player-count" data-t-of="di"></p><button type="button" data-step="-1">Precedente</button><button type="button" data-step="1">Successivo</button><a id="player-link" target="_blank" rel="noopener">Apri su YouTube</a><button type="button" data-close>Chiudi</button></div></dialog>`;

export const lightbox = `<dialog class="screen screen--photo" id="lightbox" aria-labelledby="lightbox-title"><div class="screen-stage" id="lightbox-stage"></div><div class="screen-bar"><p class="screen-title" id="lightbox-title" tabindex="-1" autofocus translate="no"></p><p class="screen-count" id="lightbox-count" data-t-of="di"></p><button type="button" data-step="-1">Precedente</button><button type="button" data-step="1">Successiva</button><button type="button" data-close>Chiudi</button></div></dialog>`;

// Immagine con versioni leggere. sizes: quanto è larga a schermo. first: subito, senza attesa.
export function picture(file, {root = '', alt = '', sizes = '100vw', first = false, attrs = ''} = {}){
  const {width, height} = imageSize(file), set = srcset(file, root);
  return `<img src="${root}${e(file)}"${set.includes(',') ? ` srcset="${e(set)}" sizes="${e(sizes)}"` : ''} alt="${e(alt)}" width="${width}" height="${height}"${first ? ' fetchpriority="high" decoding="sync"' : ' loading="lazy" decoding="async"'}${attrs ? ' ' + attrs : ''}>`;
}

// Le clip dell'apertura hanno una versione per lo schermo grande e una per il telefono; partono solo quando servono.
export function clip(id, {root = '', attrs = ''} = {}){
  return `<video muted playsinline preload="none" tabindex="-1" data-src="${root}img/reel/${id}.mp4" data-small="${root}img/reel/${id}-s.mp4" aria-hidden="true"${attrs ? ' ' + attrs : ''}></video>`;
}
export const hasClip = p => p.act === 'video' && existsSync(`img/reel/${p.arg}.mp4`) && existsSync(`img/reel/${p.arg}.webp`);

// Copertina di un lavoro: quella scelta a mano in img/lavori, altrimenti la miniatura del catalogo.
export function cover(p){
  const chosen = `img/lavori/${p.slug}/copertina.webp`;
  return existsSync(chosen) ? chosen : p.thumb;
}

// Il punto di "Mr." non chiude la frase.
export const firstSentence = text => String(text ?? '').match(/^[\s\S]*?(?<!\b(?:Mrs?|Ms|Dr|St|Sig|Prof))[.!?](?=\s+\p{Lu}|\s*$)/u)?.[0] ?? String(text ?? '');
export const facts = (p, extra = []) => [p.kind, p.meta, ...extra, p.year].filter(Boolean).map(text => `<span>${e(text)}</span>`).join(' ');
export const clock = seconds => {const s = Math.round(seconds), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, r = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`;};
export const number = value => new Intl.NumberFormat('it-IT', {useGrouping: 'always'}).format(value);
export const longDate = value => new Intl.DateTimeFormat('it-IT', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Rome'}).format(new Date(value));
// Data con la sua preposizione: "dal 21 febbraio", "dall’8 marzo", "al 1° aprile".
export function since(preposition, value){
  const [day, ...rest] = longDate(value).split(' ');
  return `${preposition}${['8', '11'].includes(day) ? 'l’' : ' '}<time datetime="${new Date(value).toISOString().slice(0, 10)}">${day === '1' ? '1°' : day} ${rest.join(' ')}</time>`;
}
// "sui 90 video" ma "sugli 89", "sugli 11": dipende da come si legge il numero.
export const sui = n => `${/^(8\d*|11|11\d{3})$/.test(n) ? 'sugli' : 'sui'} ${n}`;
// "Tutti i 45 lavori" ma "Tutti gli 11 video", con la stessa regola.
export const tutti = n => `Tutti ${sui(n).startsWith('sugli') ? 'gli' : 'i'} ${n}`;
export const shortDate = value => new Intl.DateTimeFormat('it-IT', {day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Rome'}).format(new Date(value));

// Confronto con la testina: a sinistra la prima immagine, a destra la seconda.
export function compare({left, right, labels, alt, label}, {root = '', sizes = '100vw', className = ''} = {}){
  const {width, height} = imageSize(left);
  return `<div class="compare${className ? ' ' + className : ''}" data-compare style="--ratio:${(width / height).toFixed(4)}">${picture(right, {root, sizes, alt: alt[1], attrs: 'class="compare-right"'})}${picture(left, {root, sizes, alt: alt[0], attrs: 'class="compare-left"'})}<span class="compare-blade" aria-hidden="true"><span>${e(labels[0])}</span>${head}<span>${e(labels[1])}</span></span><input type="range" min="0" max="100" step="0.1" value="50" aria-label="${e(label)}"></div>`;
}

// Struttura di una pagina generata.
export function document({title, description, page, image = 'og-image.jpg', imageAlt = '', type = 'website', root = '../', here = '', bodyClass = '', scripts = [], main, extra = ''}){
  const path = page.replace(/(^|\/)index\.html$/, '$1'), url = site.url + path;
  return `<!doctype html>
<html lang="it"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark">
<title>${e(title)}</title>
<meta name="description" content="${e(description)}">
<meta name="theme-color" content="#0f0f0e"><link rel="canonical" href="${url}">
<meta property="og:type" content="${type}"><meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(description)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${site.url}${e(image)}">${imageAlt ? `<meta property="og:image:alt" content="${e(imageAlt)}">` : ''}<meta property="og:site_name" content="Andrea Borzì"><meta property="og:locale" content="it_IT"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${root}favicon.ico" sizes="32x32"><link rel="icon" href="${root}favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="${root}apple-touch-icon.png">
<link rel="preload" href="${root}assets/fonts/big-shoulders-display.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="${root}assets/fonts/geist.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${root}assets/fonts.css"><link rel="stylesheet" href="${root}assets/site.css">
<script src="${root}assets/site.js" type="module" blocking="render"></script>${scripts.map(name => `<script src="${root}assets/${name}.js" type="module"></script>`).join('')}
<link rel="alternate" hreflang="it" href="${url}"><link rel="alternate" hreflang="en" href="${site.url}en/${path}"><link rel="alternate" hreflang="x-default" href="${url}">
${speculation}
</head><body${bodyClass ? ` class="${bodyClass}"` : ''} id="top">
<a class="skip" href="#main">Vai al contenuto</a>
${header({root, page, here})}
<main id="main">
${main}
</main>
${footer({root, page})}
${extra}</body></html>
`;
}

// Le pagine interne si caricano in anticipo quando il puntatore si ferma su un link (Chrome ed Edge).
export const speculation = '<script type="speculationrules">{"prefetch":[{"where":{"href_matches":"/*"},"eagerness":"moderate"}]}</script>';
