/**
 * 《作曲家》MV 多进程 Headless Chrome + image2pipe 直推 FFmpeg 流式渲染控制器
 * 用法：
 *   node render_mv.mjs --qc    # 第一步：抽取 10 个核心镜头的 头/中/尾 30 帧生成 QC 接触表
 *   node render_mv.mjs --full  # 第二步：4 进程并行流式直推 FFmpeg 导出 1920x1080@30fps MP4
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJ = __dirname;
const MODE = process.argv.includes('--full') ? 'full' : 'qc';
const WORKERS = 4;
const FPS = 30;
const DURATION_S = 227.553;
const TOTAL_FRAMES = Math.ceil(DURATION_S * FPS); // 6827

const CHROME_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
];
const BROWSER = CHROME_CANDIDATES.find(p => fs.existsSync(p));
if (!BROWSER) throw new Error('Neither Chrome nor Edge found!');

const TEMP_ROOT = path.join(os.tmpdir(), 'zuoqujia_mv_pipe');
fs.mkdirSync(TEMP_ROOT, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.srt': 'text/plain; charset=utf-8',
  '.json': 'application/json; charset=utf-8'
};

// 10 Critical Shots × 3 Keyframes (Start / Mid / End) = 30 QC Frames
const QC_LIST = [
  { shot: 'S03 桌面三层写字', t: 5.20 }, { shot: 'S03 桌面三层写字', t: 6.15 }, { shot: 'S03 桌面三层写字', t: 7.10 },
  { shot: 'S06 撕纸分屏故人', t: 11.95 }, { shot: 'S06 撕纸分屏故人', t: 12.80 }, { shot: 'S06 撕纸分屏故人', t: 13.65 },
  { shot: 'S09 俯拍单向划稿', t: 19.00 }, { shot: 'S09 俯拍单向划稿', t: 19.95 }, { shot: 'S09 俯拍单向划稿', t: 20.85 },
  { shot: 'S19 3D转身换装皮衣', t: 42.35 }, { shot: 'S19 3D转身换装皮衣', t: 43.35 }, { shot: 'S19 3D转身换装皮衣', t: 44.35 },
  { shot: 'S24 侧面摇滚弹吉他', t: 56.60 }, { shot: 'S24 侧面摇滚弹吉他', t: 57.85 }, { shot: 'S24 侧面摇滚弹吉他', t: 59.10 },
  { shot: 'S31 街头真实位移走路', t: 79.40 }, { shot: 'S31 街头真实位移走路', t: 81.00 }, { shot: 'S31 街头真实位移走路', t: 82.50 },
  { shot: 'S33→S34 静默捏停/双鼓花', t: 86.45 }, { shot: 'S33→S34 静默捏停/双鼓花', t: 86.90 }, { shot: 'S33→S34 静默捏停/双鼓花', t: 87.38 },
  { shot: 'S40 红笔打叉露老磁带', t: 99.70 }, { shot: 'S40 红笔打叉露老磁带', t: 100.85 }, { shot: 'S40 红笔打叉露老磁带', t: 102.05 },
  { shot: 'S62 碳甲雕花白吉他侧颜', t: 165.30 }, { shot: 'S62 碳甲雕花白吉他侧颜', t: 166.80 }, { shot: 'S62 碳甲雕花白吉他侧颜', t: 168.20 },
  { shot: 'S68→S69 终极3D转身爆发', t: 188.80 }, { shot: 'S68→S69 终极3D转身爆发', t: 190.10 }, { shot: 'S68→S69 终极3D转身爆发', t: 192.65 },
];

function collectBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function launchBrowser(url, profileName) {
  const prof = path.join(TEMP_ROOT, `prof_${profileName}`);
  fs.mkdirSync(prof, { recursive: true });
  return spawn(BROWSER, [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu-vsync',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
    '--disable-ipc-flooding-protection',
    '--autoplay-policy=no-user-gesture-required',
    `--user-data-dir=${prof}`,
    '--window-size=1920,1080',
    '--force-device-scale-factor=1',
    url
  ], { stdio: 'ignore' });
}

function spawnFfmpegSegment(segPath) {
  return spawn('ffmpeg', [
    '-y',
    '-loglevel', 'error',
    '-f', 'image2pipe',
    '-vcodec', 'mjpeg',
    '-framerate', String(FPS),
    '-i', 'pipe:0',
    '-c:v', 'libx264',
    '-profile:v', 'high',
    '-pix_fmt', 'yuv420p',
    '-crf', '17',
    '-preset', 'fast',
    '-movflags', '+faststart',
    segPath
  ], { stdio: ['pipe', 'inherit', 'inherit'] });
}

async function run() {
  const tStart = Date.now();
  const qcFrames = new Array(QC_LIST.length);
  const ffmpegs = [];
  const segPaths = [];
  const workerDone = new Array(WORKERS).fill(false);
  const workerCounts = new Array(WORKERS).fill(0);
  const browsers = [];

  let resolveRun, rejectRun;
  const runPromise = new Promise((res, rej) => { resolveRun = res; rejectRun = rej; });

  const server = http.createServer(async (req, res) => {
    try {
      const u = new URL(req.url, 'http://127.0.0.1');
      if (req.method === 'GET' && u.pathname === '/qc-list') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(QC_LIST));
        return;
      }
      if (req.method === 'POST' && u.pathname === '/qc-frame') {
        const idx = Number(u.searchParams.get('i'));
        const buf = await collectBody(req);
        const fpath = path.join(TEMP_ROOT, `qc_${String(idx).padStart(2, '0')}.jpg`);
        fs.writeFileSync(fpath, buf);
        qcFrames[idx] = fpath;
        res.writeHead(200); res.end('ok');
        return;
      }
      if (req.method === 'POST' && u.pathname === '/qc-done') {
        res.writeHead(200); res.end('ok');
        resolveRun('qc_done');
        return;
      }
      if (req.method === 'POST' && u.pathname === '/frame') {
        const w = Number(u.searchParams.get('w'));
        const buf = await collectBody(req);
        const ff = ffmpegs[w];
        if (!ff || !ff.stdin.writable) {
          res.writeHead(500); res.end('pipe closed'); return;
        }
        const ok = ff.stdin.write(buf);
        workerCounts[w]++;
        if (workerCounts.reduce((a, b) => a + b, 0) % 300 === 0) {
          const totalDone = workerCounts.reduce((a, b) => a + b, 0);
          const pct = ((totalDone / TOTAL_FRAMES) * 100).toFixed(1);
          const el = ((Date.now() - tStart) / 1000).toFixed(1);
          console.log(`[RENDER] ${totalDone}/${TOTAL_FRAMES} (${pct}%) | ${el}s elapsed | per-worker: [${workerCounts.join(', ')}]`);
        }
        if (!ok) {
          ff.stdin.once('drain', () => { res.writeHead(200); res.end('ok'); });
        } else {
          res.writeHead(200); res.end('ok');
        }
        return;
      }
      if (req.method === 'POST' && u.pathname === '/done') {
        const w = Number(u.searchParams.get('w'));
        workerDone[w] = true;
        console.log(`[WORKER ${w}] Finished ${workerCounts[w]} frames, closing FFmpeg pipe...`);
        ffmpegs[w].stdin.end();
        res.writeHead(200); res.end('ok');
        if (workerDone.every(Boolean)) resolveRun('all_workers_sent');
        return;
      }
      if (req.method === 'POST' && u.pathname === '/err') {
        const body = (await collectBody(req)).toString('utf8');
        res.writeHead(200); res.end('ok');
        rejectRun(new Error(`Browser worker error: ${body}`));
        return;
      }

      // Static project files (html, js, srt, assets/sprites, assets/bg_*)
      const rel = decodeURIComponent(u.pathname).replace(/^\/+/, '');
      const fullPath = path.join(PROJ, rel);
      if (!fullPath.startsWith(PROJ) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
        res.writeHead(404); res.end('Not found'); return;
      }
      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(fullPath).pipe(res);
    } catch (err) {
      res.writeHead(500); res.end(String(err));
    }
  });

  await new Promise(res => server.listen(0, '127.0.0.1', res));
  const port = server.address().port;
  console.log(`Server listening on http://127.0.0.1:${port} | Mode=${MODE} | Browser=${path.basename(BROWSER)}`);

  if (MODE === 'qc') {
    browsers.push(launchBrowser(`http://127.0.0.1:${port}/mv_player.html?qc=1`, 'qc'));
    await runPromise;
    browsers.forEach(b => b.kill());
    server.close();
    console.log(`QC captured ${QC_LIST.length} frames in ${((Date.now() - tStart) / 1000).toFixed(1)}s!`);
    return;
  }

  // FULL STREAMING RENDER MODE (4 parallel Chrome workers -> 4 FFmpeg pipes -> lossless concat + AAC 320k mux!)
  const chunkSize = Math.ceil(TOTAL_FRAMES / WORKERS);
  const ffExits = [];
  for (let w = 0; w < WORKERS; w++) {
    const s = w * chunkSize;
    const e = Math.min(TOTAL_FRAMES, (w + 1) * chunkSize);
    const seg = path.join(TEMP_ROOT, `seg_${w}.mp4`);
    segPaths.push(seg);
    const ff = spawnFfmpegSegment(seg);
    ffmpegs.push(ff);
    ffExits.push(new Promise((res, rej) => ff.on('close', code => code === 0 ? res() : rej(new Error(`ffmpeg seg ${w} exit ${code}`)))));
    console.log(`[SPAWN] Worker ${w}: frames [${s}..${e}) (${e - s} frames)`);
    browsers.push(launchBrowser(`http://127.0.0.1:${port}/mv_player.html?worker=${w}&start=${s}&end=${e}`, `w${w}`));
  }

  await runPromise;
  await Promise.all(ffExits);
  browsers.forEach(b => b.kill());
  server.close();

  // Losslessly concat the 4 H.264 High CRF 17 segments + mux original audio at AAC 320k (ZERO loudness gain change!)
  const concatFile = path.join(TEMP_ROOT, 'concat.txt');
  fs.writeFileSync(concatFile, segPaths.map(p => `file '${p.replace(/\\/g, '/')}'`).join('\n'), 'utf8');
  const audioPath = path.join(PROJ, '作曲家-李荣浩.mp3');
  const outMp4 = path.join(PROJ, '作曲家-李荣浩-MV.mp4');

  console.log('[MUX] Losslessly concatenating 4 segments + muxing AAC 320k audio ->', outMp4);
  await new Promise((res, rej) => {
    const mux = spawn('ffmpeg', [
      '-y', '-loglevel', 'warning',
      '-f', 'concat', '-safe', '0', '-i', concatFile,
      '-i', audioPath,
      '-map', '0:v:0', '-map', '1:a:0',
      '-c:v', 'copy',
      '-c:a', 'aac', '-b:a', '320k', '-ar', '44100',
      '-shortest',
      '-movflags', '+faststart',
      outMp4
    ], { stdio: 'inherit' });
    mux.on('close', code => code === 0 ? res() : rej(new Error(`FFmpeg mux exit ${code}`)));
  });

  // Clean up temporary segment MP4s
  segPaths.forEach(p => { try { fs.unlinkSync(p); } catch {} });
  const mb = (fs.statSync(outMp4).size / (1024 * 1024)).toFixed(2);
  console.log(`SUCCESS! Exported ${outMp4} (${mb} MB) in ${((Date.now() - tStart) / 1000).toFixed(1)}s!`);
  process.exit(0);
}

run().catch(err => { console.error(err); process.exit(1); });
