// Indice di tutti i lavori (projects/index.html): elenco per genere e, sul computer, un monitor che scorre il video.
import {existsSync} from 'node:fs';
import {imageSize} from './images.mjs';
import {e, head, picture, cover, firstSentence, document} from './page.mjs';

const root = '../';
export const groups = [['motion', 'Video'], ['dimension', '3D e AR'], ['systems', 'Giochi e web'], ['light', 'Fotografia']];
export const COLUMNS = 5, ROWS = 4;

function rowHTML(p, photos){
  const file = cover(p), sheet = `img/lavori/${p.slug}/scorri.webp`, small = file.replace(/^(.*)\/([^/]+)\.\w+$/, '$1/w960/$2.webp');
  const frames = p.act === 'photo' ? Math.min(COLUMNS * ROWS, photos[p.arg].length) : COLUMNS * ROWS;
  const film = existsSync(sheet) ? ` data-film="${root}${sheet}" data-frames="${frames}" data-shape="${(imageSize(sheet).width / COLUMNS / (imageSize(sheet).height / ROWS)).toFixed(4)}"${p.duration ? ` data-seconds="${p.duration}"` : ''}` : '';
  return `<li class="row"><a href="${p.slug}.html" data-cover="${root}${existsSync(small) ? small : file}"${film} data-t-text="${e(firstSentence(p.description))}"><span class="row-thumb">${picture(file, {root, sizes: '140px'})}</span><span class="row-title" translate="no">${e(p.title)}</span><span class="row-kind">${e(p.meta)}</span><span class="row-year">${p.year || ''}</span></a></li>`;
}

export function worksPage(projects, photos){
  const byYear = (a, b) => (b.year || 0) - (a.year || 0);
  const lists = groups.map(([id, label]) => ({id, label, items: projects.filter(p => p.disc === id).sort((a, b) => (b.act === 'channel') - (a.act === 'channel') || byYear(a, b))})).filter(group => group.items.length);
  const main = `<div class="wrap index-head"><h1>Tutti i lavori</h1><div class="filters" id="filters" role="group" aria-label="Filtra i lavori"><button type="button" data-filter="" aria-pressed="true">Tutti <span>${projects.length}</span></button>${lists.map(({id, label, items}) => `<button type="button" data-filter="${id}" aria-pressed="false">${label} <span>${items.length}</span></button>`).join('')}</div></div>
<div class="wrap index"><div class="index-list" id="index">${lists.map(({id, label, items}) => `<section data-group="${id}" aria-labelledby="group-${id}"><h2 id="group-${id}">${label}</h2><ol>${items.map(p => rowHTML(p, photos)).join('')}</ol></section>`).join('')}</div>
<div class="monitor" id="monitor" aria-hidden="true"><div class="monitor-screen"><img alt="" src="${root}${cover(lists[0].items.find(p => p.act !== 'channel'))}" width="960" height="540"><div class="monitor-film"></div></div><div class="monitor-track">${head}</div><p class="monitor-text"></p><p class="monitor-time"></p></div></div>`;
  return document({
    title: 'Tutti i lavori di Andrea Borzì, video editor e motion designer', description: `${projects.length} lavori: canali YouTube, spot, corti, montaggi, videogiochi, 3D, realtà aumentata e fotografia.`,
    page: 'projects/index.html', here: 'lavori', bodyClass: 'works-page', scripts: ['works'], main
  });
}
