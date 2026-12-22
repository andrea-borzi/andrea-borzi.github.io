// Pagina di un canale YouTube: numeri, ricerca, ordine per data o per visualizzazioni, tutti i video.
import {existsSync} from 'node:fs';
import {fitStyle} from './fit.mjs';
import {videoLink} from './home.mjs';
import {e, head, document, number, shortDate} from './page.mjs';

const root = '../';
export function channelPage(p, {videos, views, others}){
  const link = p.handle ? `https://www.youtube.com/${p.handle}` : `https://www.youtube.com/channel/${p.channelId}`;
  const best = videos.reduce((top, v) => views.of(v) > views.of(top) ? v : top, videos[0]);
  const stats = videos.length ? [['Video montati', number(videos.length)], ['Views', number(views.sum(videos))], ['Il più visto', number(views.of(best))], ['Dal', shortDate(videos.at(-1).published)]] : [];
  const tiles = videos.map((v, i) => `<li data-date="${i}" data-count="${views.of(v)}" data-name="${e(v.title.toLowerCase())}">${videoLink(v, {root, views: views.of(v), sizes: '(max-width:760px) 50vw, 25vw', content: `<span class="tile-title" translate="no">${e(v.title)}</span>`})}<p class="tile-facts">${v.published ? `<time datetime="${e(v.published.slice(0, 10))}">${shortDate(v.published)}</time>` : ''}${views.of(v) ? ` <span>${number(views.of(v))} views</span>` : ''}</p></li>`).join('');
  const main = `<div class="channel-top"><div class="wrap"><h1 class="channel-name${/[gjpqy]/.test(p.title) ? ' has-tail' : ''}" data-fit translate="no" style="${fitStyle(p.title)}">${e(p.title)}</h1><div class="channel-intro"><p class="lead">${e(p.description)}</p><dl class="stats">${stats.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl><p class="actions"><a class="button" href="${link}" target="_blank" rel="noopener">Apri il canale</a></p></div></div></div>
<section class="channel-videos wrap" aria-labelledby="videos-title"><div class="channel-tools"><h2 id="videos-title">Tutti i video</h2>${videos.length ? `<div class="tools"><label class="search"><span>Cerca</span><input type="search" id="video-search" autocomplete="off"></label><div class="filters" role="group" aria-label="Ordina i video"><button type="button" data-sort="date" aria-pressed="true">I più recenti</button><button type="button" data-sort="count" aria-pressed="false">I più visti</button></div></div>` : ''}</div>
<p class="search-status" id="search-status" role="status" data-t-one="1 video" data-t-many="video" data-t-none="Nessun video con queste parole.">${videos.length ? `${videos.length} video` : 'I video compaiono qui dopo il prossimo aggiornamento.'}</p>
<ol class="tiles" id="tiles" data-playlist>${tiles}</ol></section>
${others.length === 2 ? `<nav class="other-channels" aria-label="Altri canali"><a href="${others[0].slug}.html"><span>Un altro canale</span> <strong translate="no">${e(others[0].title)}</strong></a>${head}<a href="${others[1].slug}.html"><span>Un altro canale</span> <strong translate="no">${e(others[1].title)}</strong></a></nav>` : ''}`;
  const preview = `img/lavori/${p.slug}/anteprima.jpg`;
  return document({
    title: `${p.title}, canale YouTube montato da Andrea Borzì`, description: p.description, page: `projects/${p.slug}.html`,
    image: existsSync(preview) ? preview : 'og-image.jpg', imageAlt: p.title, type: 'article', here: 'canali', bodyClass: 'channel-page', scripts: ['channel'], main
  });
}
