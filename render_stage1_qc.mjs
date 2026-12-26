import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';

const ROOT = path.resolve('C:/Users/董帅/.gemini/antigravity/scratch/zuoqujia-mv');
const ART = path.resolve('C:/Users/董帅/.gemini/antigravity/brain/9eb73c93-5e00-4e71-8951-a791465788c2');

const QC_LIST = [
  { id: 'stage1_s02', label: 'S02 桌面微距 + 105BPM摆杆', t: 3.92 },
  { id: 'stage1_s03', label: 'S03 五指伏案写歌', t: 6.15 },
  { id: 'stage1_s07', label: 'S07 隔桌重逢对坐', t: 15.10 },
  { id: 'stage1_s20', label: 'S20 五层舞台合成标杆', t: 45.90 },
  { id: 'stage1_s33', label: 'S33 五指捏停节拍器', t: 86.50 },
  { id: 'stage1_s40', label: 'S40 五指红笔打叉', t: 100.60 },
  { id: 'stage1_s49', label: 'S49 五指拨片扫弦', t: 126.70 },
  { id: 'stage1_s73', label: 'S73 自然深鞠躬谢幕', t: 205.50 }
];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.srt': 'text/plain; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.json': 'application/json'
};

function findBrowser() {
  const candidates = [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe'
  ];
  for (const c of candidates) if (fs.existsSync(c)) return c;
  throw new Error('No Chromium browser found');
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
      const buf = Buffer.concat(chunks);
      const outPath = path.join(ART, `${QC_LIST[idx].id}.jpg`);
      fs.writeFileSync(outPath, buf);
      console.log(`Captured ${QC_LIST[idx].id}.jpg (${Math.round(buf.length / 1024)} KB)`);
      res.writeHead(200); res.end('ok');
    });
    return;
  }
  if (u.pathname === '/qc-done') {
    res.writeHead(200); res.end('ok');
    setTimeout(() => { server.close(); process.exit(0); }, 150);
    return;
  }
  if (u.pathname === '/err') {
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => {
      console.error('BROWSER ERROR:', Buffer.concat(chunks).toString());
      res.writeHead(200); res.end('ok');
      server.close(); process.exit(1);
    });
    return;
  }
  const rel = decodeURIComponent(u.pathname === '/' ? '/mv_player.html' : u.pathname);
  const full = path.join(ROOT, rel);
  if (fs.existsSync(full) && fs.statSync(full).isFile()) {
    const ext = path.extname(full).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(full).pipe(res);
  } else {
    res.writeHead(404); res.end('not found');
  }
});

server.listen(0, '127.0.0.1', () => {
  const port = server.address().port;
  const browser = findBrowser();
  const proc = spawn(browser, [
    '--headless=new',
    '--disable-gpu-sandbox',
    '--no-sandbox',
    '--window-size=1920,1080',
    '--autoplay-policy=no-user-gesture-required',
    `http://127.0.0.1:${port}/mv_player.html?qc=1`
  ], { stdio: 'ignore' });
  proc.on('exit', () => {});
});
