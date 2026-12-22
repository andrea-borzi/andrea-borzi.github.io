// Stile e script portano la versione nell'indirizzo, per esempio site.css?v=3f9a1c2b. Quando cambiano, cambia anche
// l'indirizzo: dopo una pubblicazione il browser non mescola una pagina nuova con lo stile vecchio che ha in memoria.
import {createHash} from 'node:crypto';
import {readFile, readdir} from 'node:fs/promises';

export async function assetsVersion(dir = 'assets'){
  const hash = createHash('sha256');
  for(const file of (await readdir(dir)).filter(name => /\.(?:css|js)$/.test(name)).sort()) hash.update(await readFile(`${dir}/${file}`));
  return hash.digest('hex').slice(0, 8);
}

export const versionPage = (html, version) => html.replace(/(\s(?:href|src)="[^"]*assets\/[\w-]+\.(?:css|js))"/g, `$1?v=${version}"`);
export const versionScript = (code, version) => code.replace(/^(import .*?'\.\/[\w-]+\.js)'/gm, `$1?v=${version}'`);
