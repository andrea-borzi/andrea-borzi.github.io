// Genera il sito: riempie index.html, scrive le pagine in projects/, le versioni inglesi e la cartella _site.
import {readFile, writeFile, mkdir, cp, readdir, rm} from 'node:fs/promises';
import {loadCatalog, readJSON} from './catalog-data.mjs';
import {applyFit} from './fit.mjs';
import {header, footer, picture, compare, tutti, profiles} from './page.mjs';
import {openingHTML, clientsHTML, featuredHTML, totalHTML, channelsHTML, examplesHTML} from './home.mjs';
import {projectPage} from './project-page.mjs';
import {channelPage} from './channel-page.mjs';
import {worksPage} from './works-page.mjs';
import {notFoundPage} from './not-found-page.mjs';
import {joinShortWords} from './typography.mjs';
import {assetsVersion, versionPage, versionScript} from './version.mjs';

const catalog = await loadCatalog(), {projects, photos, instagram, archives} = catalog;
const stats = await readJSON('data/youtube-stats.json', {});
const counts = new Map((stats.videos || []).map(({id, views}) => [id, Number(views)]));
const views = {of: video => counts.get(video.id) || 0, sum: list => list.reduce((total, video) => total + (counts.get(video.id) || 0), 0), updated: stats.updatedAt};
const channels = projects.filter(p => p.act === 'channel'), works = projects.filter(p => p.act !== 'channel');

// Homepage: i testi si modificano in index.html, il contenuto tra i commenti viene riscritto qui.
let index = (await readFile('index.html', 'utf8')).replace(/\r\n/g, '\n');
function region(name, content){
  const pattern = new RegExp(`<!-- ${name} -->[\\s\\S]*?<!-- /${name} -->`);
  if(!pattern.test(index)) throw new Error(`index.html: manca <!-- ${name} -->.`);
  index = index.replace(pattern, () => `<!-- ${name} -->${content}<!-- /${name} -->`);
}
region('testata', header());
region('piede', footer());
region('showreel', `<a class="button" href="https://www.youtube.com/watch?v=${catalog.showreel}&t=${catalog.showreelFrom}s" target="_blank" rel="noopener" data-video="${catalog.showreel}" data-start="${catalog.showreelFrom}" data-end="${catalog.showreelTo}" data-title="Showreel">Guarda lo showreel <span>${Math.round(catalog.showreelTo - catalog.showreelFrom)} secondi</span></a>`);
region('apertura', openingHTML(catalog));
region('clienti', clientsHTML(catalog));
region('tutti-i-lavori', `<a href="projects/">${tutti(projects.length)} lavori</a>`);
region('lavori-scelti', featuredHTML(catalog));
region('totale', totalHTML({channels, archives, views}));
region('canali', channelsHTML({channels, archives, views}));
region('confronto-color', compare(projects.find(p => p.slug === 'color-grading').compare[0]));
region('foto-etna', picture('img/sagata/28.webp', {alt: 'Catania con l’Etna sullo sfondo, fotografia di Andrea Borzì', sizes: '(max-width:900px) 100vw, 60vw'}));
index = index.replace(/<ul class="examples" data-works="([^"]*)">[\s\S]*?<\/ul>/g, (_, slugs) => `<ul class="examples" data-works="${slugs}">${examplesHTML(slugs.split(/\s+/), catalog)}</ul>`);
index = index.replace(/"sameAs":\[[^\]]*\]/, () => `"sameAs":${JSON.stringify(profiles.map(([, url]) => url))}`);
await writeFile('index.html', applyFit(index));

// Pagine dei lavori, dei canali e indice completo.
const pages = {'projects/index.html': worksPage(projects, photos)};
works.forEach((p, i) => {pages[`projects/${p.slug}.html`] = projectPage(p, {photos, instagram, previous: works.at(i - 1), next: works[(i + 1) % works.length]});});
for(const p of channels) pages[`projects/${p.slug}.html`] = channelPage(p, {videos: archives[p.slug], views, others: channels.filter(other => other !== p)});
await mkdir('projects', {recursive: true});
for(const [path, html] of Object.entries(pages)) await writeFile(path, html);
await writeFile('404.html', notFoundPage());

// Via le pagine di lavori tolti dal catalogo (per esempio una riga cancellata da videos.txt).
for(const dir of ['projects', 'en/projects']) for(const file of await readdir(dir).catch(() => [])) if(file.endsWith('.html') && !pages[`projects/${file}`]) await rm(`${dir}/${file}`);
console.log(`Generate ${Object.keys(pages).length} pagine: ${works.length} lavori, ${channels.length} canali, indice.`);

const {localize} = await import('./localize.mjs');
await localize(['index.html', ...Object.keys(pages)], projects);

await rm('_site', {recursive: true, force: true});
await mkdir('_site', {recursive: true});
for(const item of ['index.html', '404.html', 'en', 'privacy.html', 'assets', 'data', 'img', 'projects', 'favicon.png', 'favicon.ico', 'favicon.svg', 'apple-touch-icon.png', 'robots.txt', 'sitemap.xml', 'social-preview.png', 'og-image.jpg', 'og-image-en.jpg']) await cp(item, `_site/${item}`, {recursive: true});
const version = await assetsVersion();
for(const file of await readdir('_site', {recursive: true})){
  const refine = file.endsWith('.html') ? html => versionPage(joinShortWords(html), version) : /^assets[\\/][\w-]+\.js$/.test(file) ? code => versionScript(code, version) : null;
  if(refine) await writeFile(`_site/${file}`, refine(await readFile(`_site/${file}`, 'utf8')));
}
await writeFile('_site/.nojekyll', '');
