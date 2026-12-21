// Anteprima locale: node scripts/serve.mjs dalla cartella da mostrare, poi http://127.0.0.1:4173
import http from 'node:http';
import {readFile, stat} from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const types = {'.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8'};

// Il pezzo di file chiesto dal browser. Le clip si leggono a pezzi, come su GitHub Pages: senza, Safari non le riproduce.
function slice(header, size){
  const [, first, last] = /^bytes=(\d*)-(\d*)$/.exec(header || '') || [];
  if(!first && !last) return null;
  const from = first ? Number(first) : Math.max(0, size - Number(last));
  return [from, first && last ? Math.min(Number(last), size - 1) : size - 1];
}

http.createServer(async (req, res) => {
  try{
    const name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    let file = path.resolve(root, '.' + name);
    if(!file.startsWith(root + path.sep) && file !== root){res.writeHead(403).end(); return;}
    if((await stat(file)).isDirectory()) file = path.join(file, 'index.html');
    const bytes = await readFile(file), part = slice(req.headers.range, bytes.length);
    const headers = {'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store', 'Accept-Ranges': 'bytes'};
    if(!part) res.writeHead(200, {...headers, 'Content-Length': bytes.length}).end(bytes);
    else if(part[0] > part[1]) res.writeHead(416, {'Content-Range': `bytes */${bytes.length}`}).end();
    else res.writeHead(206, {...headers, 'Content-Range': `bytes ${part[0]}-${part[1]}/${bytes.length}`, 'Content-Length': part[1] - part[0] + 1}).end(bytes.subarray(part[0], part[1] + 1));
  } catch{
    res.writeHead(404).end('Not found');
  }
}).listen(4173, '127.0.0.1', () => console.log('Preview: http://127.0.0.1:4173'));
