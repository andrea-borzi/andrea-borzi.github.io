// Controlli dopo la build: ogni file citato esiste, ogni pagina ha titolo, descrizione e lingua, nessun link rotto.
import {readFile, access, readdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import path from 'node:path';
import {portfolioVideoIds} from './sync-views.mjs';
import {loadCatalog} from './catalog-data.mjs';

const {archives, ...data} = await loadCatalog();
const slugs = data.projects.map(p => p.slug);
assert.equal(new Set(slugs).size, slugs.length, 'Slug duplicati');
assert.ok(data.projects.some(p => p.featured), 'Nessun lavoro in evidenza');
for(const p of data.projects){
  await access(p.thumb);
  if(p.act === 'single') await access(p.arg);
  if(p.act === 'channel') assert.ok(Array.isArray(archives[p.slug]), `Archivio mancante: ${p.slug}`);
  if(p.act === 'photo') for(const photo of data.photos[p.arg]) await access(photo);
}

const list = async dir => (await readdir(dir)).filter(file => file.endsWith('.html')).map(file => `${dir}/${file}`);
const pages = ['index.html', 'privacy.html', '404.html', 'en/index.html', 'en/privacy.html', ...await list('projects'), ...await list('en/projects')];
const html = new Map(await Promise.all(pages.map(async page => [page, await readFile(page, 'utf8')])));
const idsOf = text => [...text.replace(/<template[\s\S]*?<\/template>/g, '').matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);
const files = new Map();
const present = file => {if(!files.has(file)) files.set(file, access(file).then(() => true, () => false)); return files.get(file);};
const problems = [];

for(const [page, text] of html){
  const fail = message => problems.push(`${page}: ${message}`);
  if(!text.includes(`<html lang="${page.startsWith('en/') ? 'en' : 'it'}">`)) fail('lingua sbagliata');
  if((text.match(/<h1[ >]/g) || []).length !== 1) fail('serve un solo h1');
  if(!/<title>[^<]{5,}<\/title>/.test(text) || !/<meta name="description" content="[^"]{20,}"/.test(text)) fail('titolo o descrizione mancanti');
  if(page !== '404.html' && !/rel="canonical"/.test(text)) fail('canonical mancante');
  if(/(?:src|href)="https:\/\/(?:fonts\.googleapis|fonts\.gstatic|img\.youtube|i\.ytimg)/.test(text)) fail('risorsa esterna caricata senza consenso');
  if(/<img(?![^>]* alt=)[^>]*>/.test(text)) fail('immagine senza alt');
  const ids = idsOf(text), repeated = ids.filter((id, i) => ids.indexOf(id) !== i);
  if(repeated.length) fail(`id ripetuti: ${repeated.join(', ')}`);

  const urls = [...text.matchAll(/\s(href|src|poster|srcset|data-(?!t-)[\w-]+)="([^"]*)"/g)].flatMap(([, name, value]) => {
    if(name === 'srcset') return value.split(/,\s*/).map(item => item.split(' ')[0]);
    if(name.startsWith('data-')) return /^[\w./-]+\.(?:webp|jpg|png|mp4)$/.test(value) ? [value] : [];
    return [value];
  });
  for(const url of urls){
    if(!url || /^(?:https?:|mailto:|data:)/.test(url)) continue;
    const [address, hash] = url.split('#'), clean = address.split('?')[0];
    let file = clean.startsWith('/') ? clean.slice(1) || '.' : path.posix.join(path.posix.dirname(page), clean || path.posix.basename(page));
    if(!path.posix.extname(file)) file = path.posix.join(file, 'index.html');
    if(!await present(file)) fail(`non esiste ${url}`);
    else if(hash && hash !== 'top' && html.has(file) && !idsOf(html.get(file)).includes(hash)) fail(`ancora inesistente ${url}`);
  }
}
assert.deepEqual(problems, [], `\n${problems.join('\n')}\n`);
console.log(`Verificati ${data.projects.length} lavori, ${pages.length} pagine, ${files.size} file collegati, ${portfolioVideoIds(data, archives).length} video YouTube unici.`);
