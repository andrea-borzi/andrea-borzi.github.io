// Dimensioni e varianti leggere delle immagini. Accanto a img/cartella/foto.webp possono esserci
// img/cartella/w320, w480 e w960 con lo stesso nome: se ci sono, il browser sceglie la più adatta.
import {openSync, readSync, closeSync, existsSync} from 'node:fs';
import path from 'node:path';

const cache = new Map();
export function imageSize(file){
  if(cache.has(file)) return cache.get(file);
  const buffer = Buffer.alloc(65536), handle = openSync(file, 'r');
  const length = readSync(handle, buffer, 0, buffer.length, 0);
  closeSync(handle);
  const size = parseSize(buffer.subarray(0, length));
  if(!size) throw new Error(`Dimensioni non leggibili: ${file}`);
  cache.set(file, size);
  return size;
}

export function parseSize(b){
  if(b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP'){
    const chunk = b.toString('latin1', 12, 16);
    if(chunk === 'VP8X') return {width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3)};
    if(chunk === 'VP8L'){const bits = b.readUInt32LE(21); return {width: 1 + (bits & 0x3fff), height: 1 + ((bits >> 14) & 0x3fff)};}
    return {width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff};
  }
  if(b.toString('latin1', 1, 4) === 'PNG') return {width: b.readUInt32BE(16), height: b.readUInt32BE(20)};
  if(b[0] === 0xff && b[1] === 0xd8){
    for(let i = 2; i < b.length - 9;){
      if(b[i] !== 0xff){i++; continue;}
      const marker = b[i + 1];
      if(marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return {width: b.readUInt16BE(i + 7), height: b.readUInt16BE(i + 5)};
      i += 2 + b.readUInt16BE(i + 2);
    }
  }
  return null;
}

// Tutte le versioni di un'immagine, dalla più piccola all'originale.
export function variants(file){
  const {dir, base, name} = path.posix.parse(file);
  const candidates = [`${dir}/w320/${name}.webp`, `${dir}/w480/${name}.webp`, `${dir}/w960/${name}.webp`];
  if(dir === 'img/youtube') candidates.unshift(`${dir}/thumbs/${base}`);
  return [...candidates.filter(existsSync), file].map(src => ({src, width: imageSize(src).width})).filter((item, i, all) => all.findIndex(other => other.width === item.width) === i);
}
export const srcset = (file, root = '') => variants(file).map(({src, width}) => `${root}${src} ${width}w`).join(', ');
