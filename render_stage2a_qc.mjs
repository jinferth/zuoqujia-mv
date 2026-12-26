import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';

const ROOT = path.resolve('C:/Users/董帅/.gemini/antigravity/scratch/zuoqujia-mv');
const SCRATCH = path.resolve('C:/Users/董帅/.gemini/antigravity/brain/9eb73c93-5e00-4e71-8951-a791465788c2/scratch/stage2a');
fs.mkdirSync(SCRATCH, { recursive: true });

const QC_LIST = [
  { id: 'S20', t: 45.90 }, { id: 'S21', t: 48.70 }, { id: 'S23', t: 54.70 }, { id: 'S24', t: 57.80 },
  { id: 'S26', t: 63.50 }, { id: 'S27', t: 66.70 }, { id: 'S28', t: 70.30 }, { id: 'S29', t: 74.10 },
  { id: 'S48', t: 123.50 }, { id: 'S51', t: 133.00 }, { id: 'S52', t: 136.10 }, { id: 'S54', t: 141.60 },
  { id: 'S56', t: 148.40 }, { id: 'S57', t: 151.50 }, { id: 'S58', t: 154.30 }, { id: 'S59', t: 157.20 },
  { id: 'S60', t: 160.60 }, { id: 'S62', t: 166.70 }, { id: 'S63', t: 170.80 }, { id: 'S64', t: 174.60 },
  { id: 'S66', t: 183.60 }, { id: 'S69', t: 192.60 }, { id: 'S70', t: 195.80 }, { id: 'S72', t: 202.10 }
];

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.srt': 'text/plain; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.json': 'application/json'
};

function findBrowser() {
  for (const c of [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe'
  ]) if (fs.existsSync(c)) return c;
  throw new Error('No browser');
}

const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://127.0.0.1');
  if (u.pathname === '/qc-list') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(QC_LIST));
    return;
  }
  if (u.pathname === '/qc-frame' && req.method === 'POST') {
    const idx = Number(u.searchParams.get('i'));
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => {
      fs.writeFileSync(path.join(SCRATCH, `${QC_LIST[idx].id}.jpg`), Buffer.concat(chunks));
      res.writeHead(200); res.end('ok');
    });
    return;
  }
  if (u.pathname === '/qc-done') {
    res.writeHead(200); res.end('ok');
    console.log(`Captured all ${QC_LIST.length} Track B stage shots`);
    setTimeout(() => { server.close(); process.exit(0); }, 150);
    return;
  }
  if (u.pathname === '/err') {
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => { console.error('ERR:', Buffer.concat(chunks).toString()); res.writeHead(200); res.end('ok'); server.close(); process.exit(1); });
    return;
  }
  const full = path.join(ROOT, decodeURIComponent(u.pathname === '/' ? '/mv_player.html' : u.pathname));
  if (fs.existsSync(full) && fs.statSync(full).isFile()) {
    res.writeHead(200, { 'Content-Type': MIME[path.extname(full).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(full).pipe(res);
  } else { res.writeHead(404); res.end('404'); }
});

server.listen(0, '127.0.0.1', () => {
  const port = server.address().port;
  spawn(findBrowser(), [
    '--headless=new', '--disable-gpu-sandbox', '--no-sandbox', '--window-size=1920,1080',
    `http://127.0.0.1:${port}/mv_player.html?qc=1`
  ], { stdio: 'ignore' });
});
