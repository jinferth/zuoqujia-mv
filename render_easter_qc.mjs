import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';

const ROOT = path.resolve('C:/Users/董帅/.gemini/antigravity/scratch/zuoqujia-mv');
const SCRATCH = path.resolve('C:/Users/董帅/.gemini/antigravity/brain/9eb73c93-5e00-4e71-8951-a791465788c2/scratch/all_images_qc');
fs.mkdirSync(SCRATCH, { recursive: true });

const QC_LIST = [
  { id: 'FAN01_opening',  label: '铁粉彩蛋① S01 开场一人乐队+1985.07.11', t: 2.00 },
  { id: 'FAN02_cassette', label: '铁粉彩蛋② S12 磁带1985.07.11蚌埠编码', t: 26.80 },
  { id: 'FAN03_bandcard', label: '铁粉彩蛋③ S59 摇滚桥段一人乐队全包卡', t: 157.20 },
  { id: 'FAN04_vinyl',    label: '铁粉彩蛋④ S75 破晓黑胶老歌档案', t: 215.00 }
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
  if (u.pathname === '/qc-list') { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(QC_LIST)); return; }
  if (u.pathname === '/qc-frame' && req.method === 'POST') {
    const idx = Number(u.searchParams.get('i'));
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => { fs.writeFileSync(path.join(SCRATCH, `${QC_LIST[idx].id}.jpg`), Buffer.concat(chunks)); res.writeHead(200); res.end('ok'); });
    return;
  }
  if (u.pathname === '/qc-done') { res.writeHead(200); res.end('ok'); console.log('Captured all 24 QC frames!'); setTimeout(() => { server.close(); process.exit(0); }, 150); return; }
  if (u.pathname === '/err') {
    const c = []; req.on('data', d => c.push(d));
    req.on('end', () => { console.error('ERR:', Buffer.concat(c).toString()); res.writeHead(200); res.end('ok'); server.close(); process.exit(1); });
    return;
  }
  const full = path.join(ROOT, decodeURIComponent(u.pathname === '/' ? '/mv_player.html' : u.pathname));
  if (fs.existsSync(full) && fs.statSync(full).isFile()) {
    res.writeHead(200, { 'Content-Type': MIME[path.extname(full).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(full).pipe(res);
  } else { res.writeHead(404); res.end('404'); }
});

server.listen(0, '127.0.0.1', () => {
  spawn(findBrowser(), [
    '--headless=new', '--disable-gpu-sandbox', '--no-sandbox', '--window-size=1920,1080',
    `http://127.0.0.1:${server.address().port}/mv_player.html?qc=1`
  ], { stdio: 'ignore' });
});
