import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';

const ROOT = path.resolve('C:/Users/董帅/.gemini/antigravity/scratch/zuoqujia-mv');
const SCRATCH = path.resolve('C:/Users/董帅/.gemini/antigravity/brain/9eb73c93-5e00-4e71-8951-a791465788c2/scratch/full77');
fs.mkdirSync(SCRATCH, { recursive: true });

// Dynamically load SHOTS_TIMING from mv_timeline.js
const tlSrc = fs.readFileSync(path.join(ROOT, 'mv_timeline.js'), 'utf-8');
const sandbox = {};
new Function('window', tlSrc)(sandbox);
const shots = sandbox.MVTimeline.SHOTS_TIMING;

const QC_LIST = shots.map(s => {
  // For S19 & S68 capture early-turnaround (16%) so we visually verify the NEW true leather/sequin back sprites!
  const ratio = (s.id === 'S19' || s.id === 'S68') ? 0.16 : 0.55;
  return { id: s.id, t: s.start + (s.end - s.start) * ratio };
});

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
    console.log(`Captured all ${QC_LIST.length} shots`);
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
