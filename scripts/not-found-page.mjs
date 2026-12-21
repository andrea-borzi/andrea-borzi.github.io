// 404.html: GitHub Pages la mostra per ogni indirizzo che non esiste, quindi i collegamenti partono dalla radice.
import {document, head, picture} from './page.mjs';

const frame = id => `<span>${picture(`img/reel/${id}.webp`, {root: '/', sizes: '20vw'})}</span>`;

export const notFoundPage = () => document({
  title: 'Pagina non trovata, Andrea Borzì', description: 'La pagina che cerchi non c’è.', page: '404.html', root: '/', bodyClass: 'missing-page',
  main: `<div class="missing"><h1 class="wrap">Qui manca un fotogramma</h1><div class="missing-strip" aria-hidden="true">${['Z4kQzDodir4', 'nVuFhhDlVjc'].map(frame).join('')}<span class="is-missing"></span>${head}${['jZCNAaDzrM0', '7b-JryexLc4'].map(frame).join('')}</div><div class="wrap"><p class="lead">La pagina che cerchi non c’è più, o l’indirizzo è sbagliato. <span lang="en">This page doesn’t exist any more, or the address is wrong.</span></p><p class="actions"><a class="button" href="/projects/">Tutti i lavori</a><a class="button button--quiet" href="/en/" lang="en" hreflang="en">English version</a></p></div></div>`
}).replace('<meta name="theme-color"', '<meta name="robots" content="noindex"><meta name="theme-color"').replace(/<link rel="(?:canonical|alternate)"[^>]*>/g, '').replace('data-language href="/en/404.html"', 'data-language href="/en/"').replace('data-language href="/en/404.html"', 'data-language href="/en/"');
