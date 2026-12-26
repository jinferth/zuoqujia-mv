/**
 * ============================================================================
 * 《作曲家》MV 全片 30fps 剧场版日漫统一单画布渲染引擎 — mv_engine.js (v2.0 满血重构版)
 * ----------------------------------------------------------------------------
 * 混合双轨制片架构（零简笔画、零无指火腿肠手、零贴纸脱节、零双家具穿模）：
 *   - 轨道 A（52 镜）：46 张 1344×756 剧场版日漫原生一体原画 + 电影级 2.5D 运镜、
 *     精准裁切窗雨、柔和茶烟、105 BPM 拉丝金属节拍器摆杆、光尘粒子与声画卡点；
 *   - 轨道 B（25 镜）：洁净前伸主舞台宽幅底景 + 五层电影舞台合成引擎（镜面地板真倒影、
 *     双层接触阴影、像素级逆光轮廓光、受光面色温重映射、脚踝干冰薄雾遮挡），
 *     含 S19 / S68 专属深咖皮衣与钢蓝亮片真背影 3D 转身；
 *   - 统一单画布：背景 + 角色 + 道具 + 粒子同随运镜推拉摇移；
 *   - 置顶固定字幕：动态读取 lyrics.srt，锁定底部 120px 安全区不随镜头移动。
 * ============================================================================
 */
(function (global) {
  'use strict';

  const W = 1920, H = 1080, SAFE_Y = 960;

  let _bufCanvas = null;
  let _bufCtx = null;
  function getBuf() {
    if (!_bufCanvas) {
      _bufCanvas = document.createElement('canvas');
      _bufCanvas.width = W; _bufCanvas.height = H;
      _bufCtx = _bufCanvas.getContext('2d');
    }
    return { canvas: _bufCanvas, ctx: _bufCtx };
  }

  let _lyricCues = [];
  function setLyricCues(cues) { _lyricCues = cues || []; }

  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * clamp(t);
  const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
  const easeInOut = t => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function drawCoverImg(ctx, key, zoom = 1.0, panX = 0, panY = 0) {
    const im = global.MVCharacter && global.MVCharacter.getAsset(key);
    if (!im) return;
    ctx.save();
    ctx.translate(W * 0.5 + panX, H * 0.5 + panY);
    ctx.scale(zoom, zoom);
    ctx.drawImage(im, -W * 0.5, -H * 0.5, W, H);
    ctx.restore();
  }

  function drawWarmGlow(ctx, cx, cy, r, alpha = 0.35, col = '255, 206, 122') {
    const g = ctx.createRadialGradient(cx, cy, r * 0.04, cx, cy, r);
    g.addColorStop(0, `rgba(${col}, ${alpha})`);
    g.addColorStop(0.55, `rgba(${col}, ${alpha * 0.36})`);
    g.addColorStop(1, `rgba(${col}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  }

  // 细雨雨丝（严格限制在传入的窗玻璃/户外天空矩形内）
  function drawRain(ctx, x, y, w, h, t, count = 48, seed = 42, frozen = false) {
    const rnd = mulberry32(seed);
    const fallT = frozen ? 0 : t;
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.strokeStyle = 'rgba(202, 226, 246, 0.38)'; ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const speed = 760 + rnd() * 520;
      const ox = rnd() * (w + 220);
      const oy = rnd() * (h + 180);
      const rl = 34 + rnd() * 54;
      const ry = y + ((oy + fallT * speed) % (h + 120)) - 60;
      const rx = x + ((ox - fallT * speed * 0.24) % (w + 220) + (w + 220)) % (w + 220) - 50;
      ctx.lineWidth = 1.1 + rnd() * 1.1;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - rl * 0.24, ry + rl); ctx.stroke();
    }
    ctx.restore();
  }

  // 柔和电影光尘散景（静默停顿时 frozen=true 100% 悬停）
  function drawBokeh(ctx, x, y, w, h, t, count = 20, seed = 99, col = '255, 224, 152', frozen = false) {
    const rnd = mulberry32(seed);
    const mt = frozen ? 0 : t;
    ctx.save();
    for (let i = 0; i < count; i++) {
      const r = 5 + rnd() * 18;
      const bx = x + rnd() * w + Math.sin(mt * (0.35 + rnd() * 0.45) + i) * 20;
      const by = y + ((rnd() * h - mt * (12 + rnd() * 18)) % h + h) % h;
      const pulse = 0.72 + Math.sin(mt * 2.0 + i) * 0.28;
      const g = ctx.createRadialGradient(bx, by, r * 0.1, bx, by, r);
      g.addColorStop(0, `rgba(${col}, ${(0.24 + rnd() * 0.26) * pulse})`);
      g.addColorStop(1, `rgba(${col}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(bx, by, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // 剧场版日漫柔和茶烟
  function drawSoftSteam(ctx, x, y, t, s = 1) {
    ctx.save();
    ctx.filter = 'blur(4px)';
    ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i++) {
      const grad = ctx.createLinearGradient(x, y, x, y - 130 * s);
      grad.addColorStop(0.0, 'rgba(255, 248, 236, 0.22)');
      grad.addColorStop(0.45, 'rgba(255, 245, 232, 0.12)');
      grad.addColorStop(1.0, 'rgba(255, 245, 232, 0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = (12 - Math.abs(i) * 2.4) * s;
      const w1 = Math.sin(t * 1.9 + i * 2.2) * 16 * s;
      const w2 = Math.cos(t * 1.5 + i * 1.7) * 20 * s;
      ctx.beginPath();
      ctx.moveTo(x + i * 14 * s, y);
      ctx.bezierCurveTo(x + i * 16 * s + w1, y - 40 * s, x + i * 12 * s + w2, y - 84 * s, x + i * 8 * s - w1 * 0.5, y - 130 * s);
      ctx.stroke();
    }
    ctx.filter = 'none';
    ctx.restore();
  }

  // S02 / S30右 专绘：与原生红木节拍器 1px 精准咬合的拉丝钢与黄铜游锤摆杆（严格卡 105 BPM + 真实投影）
  function drawPainterlyPendulum(ctx, pivotX, pivotY, rodLen, baseTilt, swingAngle) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(510, 180); ctx.lineTo(760, 180);
    ctx.lineTo(815, 622); ctx.lineTo(520, 648);
    ctx.closePath();
    ctx.clip();

    const ang = baseTilt + swingAngle;

    ctx.save();
    ctx.translate(pivotX + 8, pivotY + 4);
    ctx.rotate(ang);
    ctx.filter = 'blur(3.5px)';
    ctx.fillStyle = 'rgba(22, 12, 6, 0.42)';
    ctx.fillRect(-3.5, -rodLen, 7, rodLen);
    ctx.beginPath();
    ctx.moveTo(-18, -rodLen * 0.64); ctx.lineTo(18, -rodLen * 0.64);
    ctx.lineTo(13, -rodLen * 0.77); ctx.lineTo(-13, -rodLen * 0.77);
    ctx.closePath(); ctx.fill();
    ctx.filter = 'none';
    ctx.restore();

    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.rotate(ang);
    const rg = ctx.createLinearGradient(-4, 0, 4, 0);
    rg.addColorStop(0.0, '#FFF1D4');
    rg.addColorStop(0.35, '#C4BCB0');
    rg.addColorStop(0.75, '#686058');
    rg.addColorStop(1.0, '#2B221D');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(-4.0, 0); ctx.lineTo(-2.6, -rodLen);
    ctx.lineTo(2.6, -rodLen); ctx.lineTo(4.0, 0);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(34, 22, 16, 0.75)'; ctx.lineWidth = 1.1; ctx.stroke();

    const wy1 = -rodLen * 0.64, wy2 = -rodLen * 0.77;
    const wg = ctx.createLinearGradient(-18, wy1, 18, wy2);
    wg.addColorStop(0.0, '#FFE4A3');
    wg.addColorStop(0.32, '#D7A348');
    wg.addColorStop(0.75, '#8F6020');
    wg.addColorStop(1.0, '#4E310E');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.moveTo(-17, wy1); ctx.lineTo(17, wy1);
    ctx.lineTo(12.5, wy2); ctx.lineTo(-12.5, wy2);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#382210'; ctx.lineWidth = 1.6; ctx.stroke();

    ctx.fillStyle = '#FFE9B5';
    ctx.beginPath(); ctx.arc(0, (wy1 + wy2) * 0.5, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#523414'; ctx.lineWidth = 1.0; ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  // 剧场版柔和金瓣与舞台光尘
  function drawFilmicPetals(ctx, t, seed = 711, count = 64, slowFactor = 0.55) {
    const rnd = mulberry32(seed);
    ctx.save();
    for (let i = 0; i < count; i++) {
      const spY = (55 + rnd() * 85) * slowFactor;
      const px = ((rnd() * W + Math.sin(t * 1.4 + i * 1.7) * 58) % W + W) % W;
      const py = ((rnd() * 980 + t * spY) % 1020) - 30;
      const rot = rnd() * 6.28 + t * (1.2 + rnd() * 1.8) * slowFactor;
      const flip = Math.cos(t * 2.8 + i);
      const sz = 4.5 + rnd() * 6.5;
      const alpha = (0.35 + rnd() * 0.45) * (0.65 + 0.35 * Math.abs(flip));
      ctx.save();
      ctx.translate(px, py); ctx.rotate(rot); ctx.scale(1, Math.max(0.28, Math.abs(flip)));
      ctx.globalAlpha = alpha;
      const pg = ctx.createLinearGradient(-sz, -sz * 0.4, sz, sz * 0.4);
      if (i % 4 === 0) {
        pg.addColorStop(0, '#E0F2FF'); pg.addColorStop(1, '#8CC4EE');
      } else {
        pg.addColorStop(0, '#FFF6D4'); pg.addColorStop(1, '#E0A842');
      }
      ctx.fillStyle = pg;
      ctx.beginPath(); ctx.ellipse(0, 0, sz, sz * 0.48, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  // 柔和电影暗角
  function drawCinematicVignette(ctx, strength = 0.28) {
    ctx.save();
    const vg = ctx.createRadialGradient(W * 0.5, H * 0.48, W * 0.30, W * 0.5, H * 0.50, W * 0.68);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, `rgba(8, 10, 16, ${strength})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  // 优雅电影级斜切分屏与转场分隔线
  function drawCinematicSeam(ctx, x1, y1, x2, y2) {
    ctx.save();
    ctx.shadowColor = 'rgba(6, 8, 12, 0.75)'; ctx.shadowBlur = 22;
    ctx.strokeStyle = '#12151B'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(255, 222, 154, 0.78)'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.restore();
  }

  function drawCinematicSplit(ctx, leftFn, rightFn, xTop, xBot) {
    ctx.save(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(xTop, 0); ctx.lineTo(xBot, H); ctx.lineTo(0, H); ctx.closePath(); ctx.clip(); leftFn(ctx); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.moveTo(xTop, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H); ctx.lineTo(xBot, H); ctx.closePath(); ctx.clip(); rightFn(ctx); ctx.restore();
    drawCinematicSeam(ctx, xTop, 0, xBot, H);
  }

  function drawStageHero(ctx, opts) {
    if (global.MVCharacter && global.MVCharacter.drawStageHeroIntegrated) {
      global.MVCharacter.drawStageHeroIntegrated(ctx, opts);
    }
  }

  // 剧场版洁净前伸主舞台底景（5大光影情绪模式 + 105 BPM 实时追光）
  function bgStageClean(ctx, t, beat, opts = {}) {
    const mode = opts.mode || 'rock_full';
    drawCoverImg(ctx, 'bg_concert_stage_clean', opts.zoom || 1.0, opts.panX || 0, opts.panY || 0);

    if (mode === 'blackout_spot') {
      const dim = opts.dimProgress !== undefined ? lerp(0.32, 0.80, easeInOut(opts.dimProgress)) : 0.78;
      ctx.fillStyle = `rgba(6, 10, 18, ${dim})`;
      ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.filter = 'blur(22px)';
      const sp = ctx.createLinearGradient(960, 0, 960, 920);
      sp.addColorStop(0.0, 'rgba(222, 242, 255, 0.44)');
      sp.addColorStop(0.65, 'rgba(182, 222, 255, 0.18)');
      sp.addColorStop(1.0, 'rgba(164, 212, 252, 0.02)');
      ctx.fillStyle = sp;
      ctx.beginPath();
      ctx.moveTo(880, -30); ctx.lineTo(1040, -30);
      ctx.lineTo(1230, 940); ctx.lineTo(690, 940);
      ctx.closePath(); ctx.fill();
      ctx.filter = 'none';
      drawWarmGlow(ctx, 960, 882, 310, 0.28 + Math.sin(t * 1.8) * 0.03, '192, 228, 255');
      ctx.restore();
      drawBokeh(ctx, 560, 120, 800, 720, t, 18, 631, '204, 234, 255');
      return;
    }

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const sweep = Math.sin(t * (mode === 'storm_peel' ? 2.1 : 1.15)) * (mode === 'storm_peel' ? 120 : 85);
    const beamA = (mode === 'climax_gold' ? 0.18 : (mode === 'storm_peel' ? 0.20 : 0.11)) + beat.pulse * 0.09;
    const colL = mode === 'storm_peel' ? '255, 118, 72' : (mode === 'cool_solo' ? '154, 212, 255' : '255, 224, 152');
    const colR = mode === 'storm_peel' ? '255, 194, 96' : '168, 218, 255';

    const gL = ctx.createLinearGradient(540, 40, 960 + sweep, 900);
    gL.addColorStop(0, `rgba(${colL}, ${beamA})`);
    gL.addColorStop(0.75, `rgba(${colL}, ${beamA * 0.35})`);
    gL.addColorStop(1, `rgba(${colL}, 0)`);
    ctx.fillStyle = gL;
    ctx.beginPath(); ctx.moveTo(490, 0); ctx.lineTo(590, 0); ctx.lineTo(1160 + sweep, 960); ctx.lineTo(740 + sweep, 960); ctx.closePath(); ctx.fill();

    const gR = ctx.createLinearGradient(1380, 40, 960 - sweep * 0.8, 900);
    gR.addColorStop(0, `rgba(${colR}, ${beamA * 0.85})`);
    gR.addColorStop(0.75, `rgba(${colR}, ${beamA * 0.25})`);
    gR.addColorStop(1, `rgba(${colR}, 0)`);
    ctx.fillStyle = gR;
    ctx.beginPath(); ctx.moveTo(1330, 0); ctx.lineTo(1430, 0); ctx.lineTo(1140 - sweep * 0.8, 960); ctx.lineTo(780 - sweep * 0.8, 960); ctx.closePath(); ctx.fill();
    ctx.restore();

    if (mode === 'cool_solo') {
      ctx.fillStyle = 'rgba(10, 26, 48, 0.48)'; ctx.fillRect(0, 0, W, H);
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      drawWarmGlow(ctx, 960, 420, 580, 0.20 + beat.pulse * 0.06, '158, 214, 255');
      ctx.restore();
    } else if (mode === 'storm_peel') {
      ctx.fillStyle = 'rgba(28, 10, 12, 0.44)'; ctx.fillRect(0, 0, W, H);
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      drawWarmGlow(ctx, 960, 460, 820, 0.28 + beat.pulse * 0.14, '235, 86, 52');
      drawWarmGlow(ctx, 960, 320, 540, 0.18 + beat.pulse * 0.10, '255, 198, 98');
      ctx.restore();
      drawBokeh(ctx, 140, 100, 1640, 760, t * 1.8, 36, 591, '255, 166, 94');
    } else if (mode === 'climax_gold') {
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      drawWarmGlow(ctx, 960, 420, 820, 0.24 + beat.pulse * 0.12, '255, 214, 128');
      ctx.restore();
      drawFilmicPetals(ctx, t, opts.confettiSeed || 711, 72, opts.slowConfetti ? 0.38 : 0.72);
    }

    if (opts.confetti && mode !== 'climax_gold') {
      drawFilmicPetals(ctx, t, opts.confettiSeed || 722, 54, opts.slowConfetti ? 0.38 : 0.65);
    }
    if (opts.pulseRing) {
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      const rBoost = beat.pulse * 34;
      [150, 235, 320].forEach((r, idx) => {
        ctx.strokeStyle = `rgba(255, 224, 152, ${(0.22 - idx * 0.05) + beat.pulse * 0.16})`;
        ctx.lineWidth = 3.5 - idx * 0.8;
        ctx.beginPath(); ctx.arc(960, 370, r + rBoost, 0, Math.PI * 2); ctx.stroke();
      });
      ctx.restore();
    }
    drawBokeh(ctx, 180, 140, 1560, 680, t, 22, 201, mode === 'cool_solo' ? '176, 224, 255' : '255, 224, 156');
  }

  function withCamera(ctx, zoom, panX, panY, rot, fn) {
    ctx.save();
    ctx.translate(W * 0.5 + panX, H * 0.5 + panY);
    if (rot) ctx.rotate(rot);
    if (zoom !== 1.0) ctx.scale(zoom, zoom);
    ctx.translate(-W * 0.5, -H * 0.5);
    fn(ctx);
    ctx.restore();
  }

  // =========================================================================
  // 全图典藏系统：
  // 1) 12 张真人实拍原图专属跨次元主镜段（6 处动漫×实拍双屏对照 + 6 处 35mm 暗房居中大画幅）
  // 2) 5 张动漫角色设定稿（S41 创作手稿展幕 + S60 原画胶片交响）
  // 3) S77 破晓尾奏 12 张真人拍立得全景双层照片墙
  // =========================================================================
  const EASTER_FEATURES = [
    { key: 'easter_5',  start: 40.300,  dur: 1.82, mode: 'split', animeFocusX: 0.50, tag: '01 / 12 · 秋千初心', label: '绿藤秋千' },       // S18
    { key: 'easter_4',  start: 45.050,  dur: 2.20, mode: 'split', animeFocusX: 0.44, tag: '02 / 12 · 皮衣摇滚', label: '深咖皮衣' },       // S20
    { key: 'easter_12', start: 73.590,  dur: 2.23, mode: 'full',  nativePolaroid: true, tag: '03 / 12 · 红绸闭目', label: '屏蔽喧嚣' },    // S29
    { key: 'easter_6',  start: 87.850,  dur: 1.70, mode: 'split', animeFocusX: 0.50, tag: '04 / 12 · 蓝纹坦诚', label: '坦诚发声' },       // S35
    { key: 'easter_8',  start: 94.250,  dur: 2.15, mode: 'full',  tag: '05 / 12 · 人海回眸', label: '绿衣回望' },                         // S38
    { key: 'easter_3',  start: 110.160, dur: 2.22, mode: 'split', animeFocusX: 0.50, tag: '06 / 12 · 后台温柔', label: '小白熊合影' },     // S44
    { key: 'easter_11', start: 122.720, dur: 2.24, mode: 'full',  tag: '07 / 12 · 白琴炽烈', label: '清亮独奏' },                         // S48
    { key: 'easter_10', start: 147.880, dur: 2.14, mode: 'full',  tag: '08 / 12 · 侧颜凝望', label: '薄荷绿调' },                         // S56
    { key: 'easter_7',  start: 166.170, dur: 2.28, mode: 'split', animeFocusX: 0.50, tag: '09 / 12 · 护甲呐喊', label: '碳纤维燃尽' },     // S62
    { key: 'easter_9',  start: 183.025, dur: 2.40, mode: 'full',  tag: '10 / 12 · 单光独白', label: '合掌低吟' },                         // S66
    { key: 'easter_1',  start: 191.880, dur: 2.22, mode: 'split', animeFocusX: 0.50, tag: '11 / 12 · 巅峰举手', label: '作曲家现场' },     // S69
    { key: 'easter_2',  start: 195.310, dur: 2.23, mode: 'full',  tag: '12 / 12 · 安可燃尽', label: '低弯电吉他' }                        // S70
  ];

  let _splitSnap = null, _splitSnapCtx = null;
  function getSplitSnap() {
    if (!_splitSnap) {
      _splitSnap = document.createElement('canvas');
      _splitSnap.width = W;
      _splitSnap.height = H;
      _splitSnapCtx = _splitSnap.getContext('2d');
    }
    return { canvas: _splitSnap, ctx: _splitSnapCtx };
  }

  function drawRealPhotoFeature(ctx, feat, localT, t) {
    const im = global.MVCharacter && global.MVCharacter.getAsset(feat.key);
    if (!im) return;
    const u = clamp(localT / feat.dur);
    const iw = im.naturalWidth || 1440, ih = im.naturalHeight || 1920;
    const aspect = iw / ih;
    const enterP = easeOut(clamp(localT / 0.24));
    const exitP = easeInOut(clamp((feat.dur - localT) / 0.22));
    const vis = Math.min(enterP, exitP);

    if (feat.mode === 'split') {
      // 【选项3：动漫原画 × 真人实拍 双次元同框对照分屏】
      const snap = getSplitSnap();
      snap.ctx.clearRect(0, 0, W, H);
      snap.ctx.drawImage(ctx.canvas, 0, 0);

      const splitW = lerp(0, W * 0.5, vis);
      const seamX = W - splitW;

      ctx.save();
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, seamX + 2, H);
      ctx.clip();
      const focusShift = (0.5 - (feat.animeFocusX || 0.5)) * 420 * vis;
      const leftShift = lerp(0, -W * 0.20, vis) + focusShift;
      ctx.drawImage(snap.canvas, leftShift, 0);
      ctx.fillStyle = `rgba(10, 11, 16, ${0.14 * vis})`;
      ctx.fillRect(0, 0, seamX, H);
      if (vis > 0.25) {
        ctx.save();
        ctx.globalAlpha = clamp((vis - 0.25) / 0.5) * 0.88;
        ctx.fillStyle = 'rgba(14, 15, 22, 0.66)';
        ctx.beginPath(); ctx.roundRect(40, 38, 212, 38, 8); ctx.fill();
        ctx.fillStyle = '#F7E7C8';
        ctx.font = 'bold 16px Consolas, "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('ANIME · 二次元原画', 56, 62);
        ctx.restore();
      }
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.rect(seamX, 0, W - seamX, H);
      ctx.clip();

      const rxCenter = seamX + (W - seamX) * 0.5;
      const bgScale = Math.max((W * 0.55) / iw, H / ih) * 1.15;
      const bw = iw * bgScale, bh = ih * bgScale;
      ctx.filter = 'blur(24px) brightness(0.38) saturate(1.12)';
      ctx.drawImage(im, rxCenter - bw * 0.5, (H - bh) * 0.5, bw, bh);
      ctx.filter = 'none';
      ctx.fillStyle = 'rgba(10, 11, 16, 0.36)';
      ctx.fillRect(seamX, 0, W - seamX, H);

      ctx.save(); ctx.globalCompositeOperation = 'screen';
      drawWarmGlow(ctx, rxCenter, 460, 480, 0.20, '255, 206, 134');
      ctx.restore();
      ctx.fillStyle = 'rgba(255, 242, 218, 0.12)';
      for (let sy = 44; sy < H - 40; sy += 92) {
        ctx.beginPath(); ctx.roundRect(W - 64, sy, 28, 48, 5); ctx.fill();
      }

      const zoom = lerp(1.00, 1.042, easeOut(u));
      const maxH = 746;
      const maxW = 720;
      let cardH = maxH;
      let cardW = Math.round(cardH * aspect);
      if (cardW > maxW) { cardW = maxW; cardH = Math.round(cardW / aspect); }
      const cx = seamX + (W - seamX) * 0.5;
      const cy = 492;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(zoom, zoom);
      ctx.shadowColor = 'rgba(4, 5, 10, 0.78)';
      ctx.shadowBlur = 36;
      ctx.shadowOffsetY = 12;
      if (!feat.nativePolaroid) {
        ctx.fillStyle = '#F7F1E4';
        ctx.fillRect(-cardW * 0.5 - 10, -cardH * 0.5 - 10, cardW + 20, cardH + 20);
      }
      ctx.shadowColor = 'transparent';
      ctx.filter = 'contrast(1.05) saturate(1.04) sepia(0.06)';
      ctx.drawImage(im, -cardW * 0.5, -cardH * 0.5, cardW, cardH);
      ctx.filter = 'none';
      ctx.strokeStyle = 'rgba(255, 240, 208, 0.34)';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(-cardW * 0.5, -cardH * 0.5, cardW, cardH);
      ctx.restore();

      if (vis > 0.25) {
        ctx.save();
        ctx.globalAlpha = clamp((vis - 0.25) / 0.5) * 0.90;
        ctx.fillStyle = 'rgba(14, 15, 22, 0.68)';
        ctx.beginPath(); ctx.roundRect(W - 310, 38, 224, 38, 8); ctx.fill();
        ctx.fillStyle = '#FFE3A8';
        ctx.font = 'bold 16px Consolas, "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(`REAL · ${feat.label}`, W - 102, 62);
        ctx.fillStyle = 'rgba(255, 228, 170, 0.72)';
        ctx.font = 'bold 16px Consolas, "Courier New", monospace';
        ctx.fillText(feat.tag, W - 102, 906);
        ctx.restore();
      }
      ctx.restore();

      if (seamX > 10 && seamX < W - 10) {
        drawCinematicSeam(ctx, seamX, 0, seamX, H);
      }
      const shIn = localT < 0.08 ? (1 - localT / 0.08) * 0.35 : 0;
      const shOut = (feat.dur - localT) < 0.08 ? (1 - (feat.dur - localT) / 0.08) * 0.25 : 0;
      const shA = Math.max(shIn, shOut);
      if (shA > 0.01) {
        ctx.fillStyle = `rgba(255, 246, 226, ${shA})`;
        ctx.fillRect(0, 0, W, H);
      }
      ctx.restore();
      return;
    }

    // 【选项1：35mm 电影暗房宽银幕单幅居中大画幅】
    ctx.save();
    ctx.globalAlpha = vis;
    const bgScale = Math.max(W / iw, H / ih) * 1.12;
    const bw = iw * bgScale, bh = ih * bgScale;
    ctx.filter = 'blur(26px) brightness(0.36) saturate(1.12)';
    ctx.drawImage(im, (W - bw) * 0.5, (H - bh) * 0.5, bw, bh);
    ctx.filter = 'none';
    ctx.fillStyle = 'rgba(10, 11, 16, 0.34)';
    ctx.fillRect(0, 0, W, H);

    ctx.save(); ctx.globalCompositeOperation = 'screen';
    drawWarmGlow(ctx, 210, 520, 560, 0.20, '255, 198, 118');
    drawWarmGlow(ctx, 1710, 480, 560, 0.18, '156, 206, 252');
    ctx.restore();

    ctx.fillStyle = 'rgba(255, 242, 218, 0.12)';
    for (let sy = 44; sy < H - 40; sy += 92) {
      ctx.beginPath(); ctx.roundRect(42, sy, 34, 52, 6); ctx.fill();
      ctx.beginPath(); ctx.roundRect(W - 76, sy, 34, 52, 6); ctx.fill();
    }

    const zoom = lerp(1.00, 1.055, easeOut(u));
    const cardH = feat.nativePolaroid ? 830 : 820;
    const cardW = Math.round(cardH * aspect);
    const cx = W * 0.5, cy = 480;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(zoom, zoom);
    ctx.shadowColor = 'rgba(4, 5, 10, 0.80)';
    ctx.shadowBlur = 44;
    ctx.shadowOffsetY = 14;
    if (!feat.nativePolaroid) {
      ctx.fillStyle = '#F7F1E4';
      ctx.fillRect(-cardW * 0.5 - 10, -cardH * 0.5 - 10, cardW + 20, cardH + 20);
    }
    ctx.shadowColor = 'transparent';
    ctx.filter = feat.nativePolaroid ? 'contrast(1.03) saturate(1.03)' : 'contrast(1.05) saturate(1.04) sepia(0.06)';
    ctx.drawImage(im, -cardW * 0.5, -cardH * 0.5, cardW, cardH);
    ctx.filter = 'none';
    if (!feat.nativePolaroid) {
      ctx.strokeStyle = 'rgba(255, 240, 208, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-cardW * 0.5, -cardH * 0.5, cardW, cardH);
    }
    ctx.restore();

    ctx.fillStyle = 'rgba(255, 224, 162, 0.72)';
    ctx.font = 'bold 20px Consolas, "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(feat.tag, cx + cardW * 0.5 + 34, cy + cardH * 0.5 - 12);

    drawBokeh(ctx, 180, 100, 1560, 740, t, 14, 901, '255, 224, 156');
    drawCinematicVignette(ctx, 0.40);

    const shutterIn = localT < 0.085 ? (1 - localT / 0.085) : 0;
    const shutterOut = (feat.dur - localT) < 0.085 ? (1 - (feat.dur - localT) / 0.085) : 0;
    const flashA = Math.max(shutterIn * 0.62, shutterOut * 0.45);
    if (flashA > 0.01) {
      ctx.fillStyle = `rgba(255, 248, 232, ${flashA})`;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }

  function drawSheetShowcaseCard(ctx, key, cx, cy, cardW, cardH, rot, alpha, caption) {
    const im = global.MVCharacter && global.MVCharacter.getAsset(key);
    if (!im || alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.shadowColor = 'rgba(4, 5, 10, 0.72)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = '#F6EFE2';
    ctx.beginPath();
    ctx.roundRect(-cardW * 0.5 - 12, -cardH * 0.5 - 12, cardW + 24, cardH + 54, 7);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.drawImage(im, -cardW * 0.5, -cardH * 0.5, cardW, cardH);
    ctx.strokeStyle = 'rgba(45, 34, 24, 0.20)';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-cardW * 0.5, -cardH * 0.5, cardW, cardH);
    if (caption) {
      ctx.fillStyle = '#4B3A2F';
      ctx.font = 'bold 19px "KaiTi", "Microsoft YaHei", serif';
      ctx.textAlign = 'center';
      ctx.fillText(caption, 0, cardH * 0.5 + 29);
    }
    ctx.restore();
  }

  function drawOutroPolaroidGallery(ctx, p, t) {
    // 12 张真人拍立得全景双层照片墙（上排 6 张 + 下排 6 张，严格留空底部片尾大字！）
    const cards = [
      { key: 'easter_5',  x: 215,  y: 218, rot: -0.065, at: 0.03, cap: '01 · 秋千初心' },
      { key: 'easter_4',  x: 513,  y: 204, rot:  0.032, at: 0.07, cap: '02 · 皮衣摇滚' },
      { key: 'easter_12', x: 811,  y: 196, rot: -0.025, at: 0.11, cap: '03 · 红绸闭目', nativePolaroid: true },
      { key: 'easter_6',  x: 1109, y: 196, rot:  0.028, at: 0.11, cap: '04 · 蓝纹坦诚' },
      { key: 'easter_8',  x: 1407, y: 204, rot: -0.034, at: 0.07, cap: '05 · 人海回眸' },
      { key: 'easter_3',  x: 1705, y: 218, rot:  0.062, at: 0.03, cap: '06 · 后台温柔' },
      { key: 'easter_11', x: 215,  y: 576, rot:  0.048, at: 0.16, cap: '07 · 白琴炽烈' },
      { key: 'easter_10', x: 513,  y: 564, rot: -0.032, at: 0.20, cap: '08 · 侧颜凝望' },
      { key: 'easter_7',  x: 811,  y: 556, rot:  0.022, at: 0.24, cap: '09 · 护甲呐喊' },
      { key: 'easter_9',  x: 1109, y: 556, rot: -0.024, at: 0.24, cap: '10 · 单光独白' },
      { key: 'easter_1',  x: 1407, y: 564, rot:  0.035, at: 0.20, cap: '11 · 巅峰举手' },
      { key: 'easter_2',  x: 1705, y: 576, rot: -0.052, at: 0.16, cap: '12 · 安可燃尽' }
    ];
    const fadeOut = 1 - easeInOut(clamp((p - 0.78) / 0.20));
    if (fadeOut <= 0.01) return;

    ctx.save();
    cards.forEach((cd) => {
      const im = global.MVCharacter && global.MVCharacter.getAsset(cd.key);
      if (!im) return;
      const enter = easeOut(clamp((p - cd.at) / 0.20));
      if (enter <= 0.01) return;

      const pw = 192;
      const ph = 246;
      const padS = 11;
      const padB = 36;
      const fw = pw + padS * 2;
      const fh = ph + padS + padB;
      const rise = lerp(34, 0, enter);
      const floatY = Math.sin(t * 1.45 + cd.x * 0.008 + cd.y * 0.005) * 3.0;

      ctx.save();
      ctx.globalAlpha = enter * fadeOut;
      ctx.translate(cd.x, cd.y + rise + floatY);
      ctx.rotate(cd.rot);

      ctx.shadowColor = 'rgba(4, 3, 2, 0.76)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 10;
      ctx.fillStyle = '#FAF4E8';
      ctx.beginPath();
      ctx.roundRect(-fw * 0.5, -fh * 0.5, fw, fh, 5);
      ctx.fill();
      ctx.shadowColor = 'transparent';

      const iw = im.naturalWidth || 1440, ih = im.naturalHeight || 1920;
      let sx = 0, sy = 0, sw = iw, sh = ih;
      if (cd.nativePolaroid) {
        sx = iw * 0.08; sy = ih * 0.08; sw = iw * 0.84; sh = ih * 0.73;
      }
      const targetR = pw / ph, srcR = sw / sh;
      if (srcR > targetR) { const nsw = sh * targetR; sx += (sw - nsw) * 0.5; sw = nsw; }
      else { const nsh = sw / targetR; sy += (sh - nsh) * 0.30; sh = nsh; }

      ctx.filter = 'contrast(1.05) saturate(1.03) sepia(0.07)';
      ctx.drawImage(im, sx, sy, sw, sh, -pw * 0.5, -fh * 0.5 + padS, pw, ph);
      ctx.filter = 'none';

      ctx.strokeStyle = 'rgba(42, 30, 22, 0.16)';
      ctx.lineWidth = 1.1;
      ctx.strokeRect(-pw * 0.5, -fh * 0.5 + padS, pw, ph);

      ctx.fillStyle = '#4B3A2F';
      ctx.font = 'bold 16px "KaiTi", "Microsoft YaHei", serif';
      ctx.textAlign = 'center';
      ctx.fillText(cd.cap, 0, fh * 0.5 - padB * 0.32);
      ctx.restore();
    });
    ctx.restore();
  }

  // =========================================================================
  // 全部 77 镜剧场版电影调度渲染表（100% 满血原生原画 + 五层舞台合成）
  // =========================================================================
  const SHOT_RENDERERS = [
    // ==================== 幕一：前奏 (S01-S04) ====================
    // S01 (00:00.0–00:02.7): 雨夜创作室定场全景（原生一体伏案写歌 + 精准窗雨）
    (ctx, p, t, b) => withCamera(ctx, lerp(1.00, 1.055, p), lerp(0, -14, p), 0, 0, () => {
      drawCoverImg(ctx, 'shot_s01', 1.0, 0, 0);
      drawRain(ctx, 118, 22, 870, 565, t, 54, 11, false);
      drawBokeh(ctx, 1080, 160, 740, 560, t, 14, 12, '255, 224, 152');
      drawCinematicVignette(ctx, 0.24);
    }),
    // S02 (00:02.7–00:05.0): 书桌微距 + 105 BPM 真实拉丝金属节拍器摆杆 + 毛绒小白熊 + 茶烟
    (ctx, p, t, b) => withCamera(ctx, lerp(1.00, 1.045, p), lerp(-6, 8, p), 0, 0, () => {
      drawCoverImg(ctx, 'shot_s02', 1.0, 0, 0);
      drawRain(ctx, 315, 0, 210, 420, t, 18, 22, false);
      drawRain(ctx, 765, 0, 215, 420, t, 20, 23, false);
      drawRain(ctx, 1100, 0, 220, 195, t, 14, 24, false);
      drawRain(ctx, 1485, 0, 235, 415, t, 18, 25, false);
      drawPainterlyPendulum(ctx, 670, 636, 412, -0.109, b.swing * 0.23);
      drawSoftSteam(ctx, 1695, 505, t, 0.92);
      drawBokeh(ctx, 180, 100, 1560, 640, t, 16, 24, '255, 222, 152');
      drawCinematicVignette(ctx, 0.24);
    }),
    // S03 (00:05.0–00:07.3): 伏案写歌原生近景（真实五指落纸 + 窗雨）
    (ctx, p, t, b) => withCamera(ctx, lerp(1.00, 1.055, p), lerp(8, -14, p), lerp(0, -6, p), 0, () => {
      drawCoverImg(ctx, 'shot_s03', 1.0, 0, 0);
      drawRain(ctx, 122, 14, 420, 620, t, 36, 33, false);
      drawSoftSteam(ctx, 1498, 505, t, 0.42);
      drawBokeh(ctx, 980, 120, 840, 680, t, 16, 34, '255, 224, 154');
      drawCinematicVignette(ctx, 0.22);
    }),
    // S04 (00:07.3–00:09.6): 故人推开实木门步入（冷暖门廊光影交汇）
    (ctx, p, t, b) => withCamera(ctx, lerp(1.05, 1.00, easeOut(p)), lerp(10, 0, easeOut(p)), 0, 0, () => {
      drawCoverImg(ctx, 'shot_s04', 1.0, 0, 0);
      drawBokeh(ctx, 240, 120, 1440, 660, t, 14, 44, '204, 226, 250');
      drawCinematicVignette(ctx, 0.26);
    }),

    // ==================== 幕二：主歌 1 (S05-S19) ====================
    // S05 (00:09.6–00:11.9): 书桌停笔抬眼回望 — 又很久没见
    (ctx, p, t, b) => withCamera(ctx, lerp(1.00, 1.055, p), lerp(-6, 8, p), 0, 0, () => {
      drawCoverImg(ctx, 'shot_s05', 1.0, 0, 0);
      drawRain(ctx, 110, 16, 420, 560, t, 32, 55, false);
      drawBokeh(ctx, 980, 120, 820, 620, t, 14, 56, '255, 224, 152');
      drawCinematicVignette(ctx, 0.24);
    }),
    // S06 (00:11.9–00:13.8): 优雅电影斜切双屏 — 你剪了长发（左现今短发居中 vs 右昔日长发夕阳老街居中）
    (ctx, p, t, b) => {
      const splitX = lerp(1080, 960, easeOut(p / 0.35));
      drawCinematicSplit(ctx,
        (c) => {
          drawCoverImg(c, 'shot_s16', lerp(1.16, 1.22, p), -810, 10);
          drawRain(c, 0, 16, 420, 620, t, 22, 61, false);
          drawCinematicVignette(c, 0.24);
        },
        (c) => {
          drawCoverImg(c, 'shot_s14', lerp(1.18, 1.24, p), 360, 10);
          drawBokeh(c, 980, 80, 880, 680, t, 18, 62, '255, 218, 138');
          drawCinematicVignette(c, 0.24);
        }, splitX + 42, splitX - 58
      );
    },
    // S07 (00:13.8–00:16.4): 双人隔桌对坐 — 谈怎么说话 谈怎么启发
    (ctx, p, t, b) => withCamera(ctx, lerp(1.00, 1.04, p), lerp(-14, 14, p), 0, 0, () => {
      drawCoverImg(ctx, 'shot_s07', 1.0, 0, 0);
      drawRain(ctx, 124, 22, 315, 620, t, 28, 77, false);
      drawRain(ctx, 735, 22, 245, 520, t, 22, 78, false);
      drawSoftSteam(ctx, 865, 625, t, 0.48);
      drawSoftSteam(ctx, 1175, 610, t + 1.3, 0.52);
      drawBokeh(ctx, 640, 110, 760, 560, t, 14, 78, '255, 222, 148');
      drawCinematicVignette(ctx, 0.24);
    }),
    // S08 (00:16.4–00:18.7): 真实风衣发丝过肩克制凝视
    (ctx, p, t, b) => withCamera(ctx, lerp(1.00, 1.05, p), lerp(8, -8, p), 0, 0, () => {
      drawCoverImg(ctx, 'shot_s08', 1.0, 0, 0);
      drawRain(ctx, 100, 16, 390, 560, t, 26, 88, false);
      drawBokeh(ctx, 560, 120, 780, 600, t, 14, 89, '255, 222, 150');
      drawCinematicVignette(ctx, 0.24);
    }),
    // S09 (00:18.7–00:21.0): 俯拍五指握铅笔划掉肉麻歌词 — 怕歌词写的肉麻 怕浮夸
    (ctx, p, t, b) => withCamera(ctx, lerp(1.00, 1.06, easeInOut(p)), lerp(-12, 16, easeInOut(p)), lerp(6, -8, p), 0, () => {
      drawCoverImg(ctx, 'shot_s09', 1.0, 0, 0);
      drawBokeh(ctx, 160, 100, 1560, 720, t, 12, 91, '255, 224, 152');
      drawCinematicVignette(ctx, 0.24);
    }),
    // S10 (00:21.0–00:23.9): 揉纸团优雅投向角落废纸篓
    (ctx, p, t, b) => withCamera(ctx, lerp(1.01, 1.05, p), lerp(14, -18, easeOut(p)), 0, 0, () => {
      drawCoverImg(ctx, 'shot_s10', 1.0, 0, 0);
      drawRain(ctx, 105, 20, 410, 560, t, 30, 101, false);
      drawBokeh(ctx, 880, 140, 880, 620, t, 14, 102, '255, 222, 152');
      drawCinematicVignette(ctx, 0.24);
    }),
    // S11 (00:23.9–00:25.6): 真五指从老木抽屉取出 1985 磁带
    (ctx, p, t, b) => withCamera(ctx, lerp(1.00, 1.06, easeOut(p)), lerp(-8, 10, p), lerp(8, -6, p), 0, () => {
      drawCoverImg(ctx, 'shot_s11', 1.0, 0, 0);
      drawBokeh(ctx, 220, 100, 1480, 680, t, 16, 111, '255, 220, 144');
      drawCinematicVignette(ctx, 0.26);
    }),
    // S12 (00:25.6–00:27.7): 真五指按下复古卡座红色 PLAY 键（中段按键微震 + 红灯微亮）
    (ctx, p, t, b) => {
      const clickKick = (p > 0.48 && p < 0.58) ? 3.5 : 0;
      withCamera(ctx, lerp(1.00, 1.055, p), 0, clickKick, 0, () => {
        drawCoverImg(ctx, 'shot_s12', 1.0, 0, 0);
        if (p > 0.48) {
          ctx.save(); ctx.globalCompositeOperation = 'screen';
          drawWarmGlow(ctx, 1190, 650, 95, 0.32, '255, 110, 82');
          ctx.restore();
        }
        drawBokeh(ctx, 180, 100, 1560, 680, t, 14, 122, '255, 222, 148');
        drawCinematicVignette(ctx, 0.26);
      });
    },
    // S13 (00:27.7–00:30.2): 复古磁带机透明视窗极微距 — 放一盘磁带 七八十年代
    (ctx, p, t, b) => withCamera(ctx, lerp(1.06, 1.00, p), lerp(10, -10, p), 0, 0, () => {
      drawCoverImg(ctx, 'shot_s13', 1.0, 0, 0);
      // Subtle animated warm inner glow pulsing with the spinning tape
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      drawWarmGlow(ctx, 960, 540, 380, 0.14 + Math.sin(t * 3.4) * 0.04, '255, 198, 114');
      ctx.restore();
      drawBokeh(ctx, 200, 120, 1520, 680, t, 18, 133, '255, 218, 138');
      drawCinematicVignette(ctx, 0.28);
    }),
    // S14 (00:30.2–00:31.9): 夕阳怀旧老街双人并肩漫步
    (ctx, p, t, b) => withCamera(ctx, lerp(1.00, 1.06, p), lerp(-14, 14, p), 0, 0, () => {
      drawCoverImg(ctx, 'shot_s14', 1.0, 0, 0);
      drawBokeh(ctx, 160, 80, 1600, 660, t, 22, 145, '255, 218, 138');
      drawCinematicVignette(ctx, 0.22);
    }),
    // S15 (00:31.9–00:34.7): 书房低垂眉眼悲伤倾听近景 — 才听了一半 就悲伤起来
    (ctx, p, t, b) => withCamera(ctx, lerp(1.00, 1.06, p), 0, lerp(0, -6, p), 0, () => {
      drawCoverImg(ctx, 'shot_s15', 1.0, 0, 0);
      drawRain(ctx, 90, 16, 400, 620, t, 30, 155, false);
      drawBokeh(ctx, 1080, 140, 760, 560, t, 14, 156, '255, 220, 148');
      drawCinematicVignette(ctx, 0.28);
    }),
    // S16 (00:34.7–00:37.0): 故人凭窗听雨侧颜
    (ctx, p, t, b) => withCamera(ctx, lerp(1.02, 1.05, p), lerp(14, -14, p), 0, 0, () => {
      drawCoverImg(ctx, 'shot_s16', 1.0, 0, 0);
      drawRain(ctx, 110, 16, 980, 640, t, 46, 166, false);
      drawSoftSteam(ctx, 1125, 610, t, 0.52);
      drawCinematicVignette(ctx, 0.24);
    }),
    // S17 (00:37.0–00:39.9): 暖金光影中深情睁眼特写 — 每一句里的感慨 都是现在
    (ctx, p, t, b) => withCamera(ctx, lerp(1.00, 1.075, p), 0, lerp(4, -6, p), 0, () => {
      drawCoverImg(ctx, 'shot_s17', 1.0, 0, 0);
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      drawWarmGlow(ctx, 1340, 260, 680, lerp(0.08, 0.24, p), '255, 218, 138');
      ctx.restore();
      drawBokeh(ctx, 260, 100, 1420, 680, t, 18, 177, '255, 224, 150');
      drawCinematicVignette(ctx, 0.26);
    }),
    // S18 (00:39.9–00:42.2): 暗夜绿藤铁艺秋千实景（柔缓 105 BPM 韵律浮推）
    (ctx, p, t, b) => withCamera(ctx, lerp(1.00, 1.06, p), Math.sin(t * 2.2) * 8, lerp(12, -10, p), 0, () => {
      drawCoverImg(ctx, 'shot_s18', 1.0, 0, 0);
      drawBokeh(ctx, 140, 80, 1640, 740, t, 24, 188, '172, 218, 252');
      drawCinematicVignette(ctx, 0.30);
    }),
    // S19 (00:42.2–00:44.5): ★电影级 3D 转身变装（全新专属深咖皮衣真背影 → 3/4 → 正面撞拍！）
    (ctx, p, t, b) => {
      const turnP = easeInOut(clamp((p - 0.04) / 0.88));
      const rip = easeOut(clamp(p / 0.68));
      const punch = p > 0.92 ? (1 - (p - 0.92) / 0.08) * 5 : 0;
      withCamera(ctx, lerp(0.98, 1.07, p), punch, -punch * 0.4, 0, () => {
        bgStageClean(ctx, t, b, { mode: 'rock_full', zoom: 1.06 });
        drawStageHero(ctx, { id: 'li_ronghao', outfit: 'brown_leather', x: 960, y: 882, scale: lerp(2.42, 2.58, p), turnProgress: turnP, turnDir: 1, stageMode: 'rock_full', motionMode: 'rock', beatPulse: b.pulse, timeS: t });
        if (rip < 0.98) {
          const leftX = lerp(940, -60, rip), rightX = lerp(980, W + 60, rip);
          ctx.fillStyle = '#12161E';
          ctx.fillRect(0, 0, Math.max(0, leftX), H);
          ctx.fillRect(Math.min(W, rightX), 0, Math.max(0, W - rightX), H);
          if (leftX > 0) drawCinematicSeam(ctx, leftX, 0, leftX - 36, H);
          if (rightX < W) drawCinematicSeam(ctx, rightX, 0, rightX + 36, H);
        }
        drawCinematicVignette(ctx, 0.30);
      });
    },

    // ==================== 幕三：副歌 1 (S20-S30) ====================
    // S20 (00:44.5–00:47.3): 轨道 B 标杆 — 三分法主台 + 五层光影倒影融合
    (ctx, p, t, b) => withCamera(ctx, lerp(1.08, 1.00, easeOut(p)), 0, lerp(-8, 0, easeOut(p)), 0, () => {
      bgStageClean(ctx, t, b, { mode: 'rock_full' });
      drawStageHero(ctx, { id: 'li_ronghao', outfit: 'brown_leather', x: 820, y: 880, scale: 2.48, facing: 'front', pose: 'sing_mic_stand', stageMode: 'rock_full', motionMode: 'rock', beatPulse: b.pulse, timeS: t });
      drawBokeh(ctx, 120, 220, 1680, 660, t, 18, 204, '255, 226, 158');
      drawCinematicVignette(ctx, 0.30);
    }),
    // S21 (00:47.3–00:50.2): 轨道 B — 皮衣摇滚吉他中近景
    (ctx, p, t, b) => withCamera(ctx, lerp(1.00, 1.05, p), lerp(-14, 14, p), 0, 0, () => {
      bgStageClean(ctx, t, b, { mode: 'rock_full', zoom: 1.48, panX: -120, panY: 70 });
      drawStageHero(ctx, { id: 'li_ronghao', outfit: 'brown_leather', x: 1020, y: 1205, scale: 4.05, facing: 'right', pose: 'play_guitar_rock', stageMode: 'rock_full', motionMode: 'rock', beatPulse: b.pulse, timeS: t, noReflection: true, noShadow: true, noMist: true });
      drawBokeh(ctx, 160, 120, 1600, 740, t, 20, 211, '255, 224, 152');
      drawCinematicVignette(ctx, 0.30);
    }),
    // S22 (00:50.2–00:53.1): 雨夜繁华都市撑伞人群实景横移
    (ctx, p, t, b) => withCamera(ctx, lerp(1.02, 1.07, p), lerp(-24, 24, p), 0, 0, () => {
      drawCoverImg(ctx, 'shot_s22', 1.0, 0, 0);
      drawRain(ctx, 0, 0, W, 920, t, 88, 222, false);
      drawBokeh(ctx, 120, 160, 1680, 560, t, 20, 223, '255, 214, 134');
      drawCinematicVignette(ctx, 0.26);
    }),
    // S23 (00:53.1–00:56.4): 轨道 B — 皮衣正脸情绪近景
    (ctx, p, t, b) => withCamera(ctx, lerp(1.00, 1.06, p), 0, -b.pulse * 3.2, 0, () => {
      bgStageClean(ctx, t, b, { mode: 'rock_full', zoom: 1.62, panY: 95 });
      drawStageHero(ctx, { id: 'li_ronghao', outfit: 'brown_leather', x: 960, y: 1335, scale: 4.55, facing: 'front', stageMode: 'rock_full', motionMode: 'rock', beatPulse: b.pulse, timeS: t, noReflection: true, noShadow: true, noMist: true });
      drawBokeh(ctx, 200, 120, 1520, 720, t, 18, 233, '255, 228, 160');
      drawCinematicVignette(ctx, 0.32);
    }),
    // S24 (00:56.4–00:59.3): 轨道 B — 右侧三分主台电吉他中景
    (ctx, p, t, b) => withCamera(ctx, 1.02, lerp(18, -18, p), 0, 0, () => {
      bgStageClean(ctx, t, b, { mode: 'rock_full', zoom: 1.06, panX: -50 });
      drawStageHero(ctx, { id: 'li_ronghao', outfit: 'brown_leather', x: 1235, y: 882, scale: 2.52, facing: 'right', pose: 'play_guitar_rock', stageMode: 'rock_full', motionMode: 'rock', beatPulse: b.pulse, timeS: t });
      drawBokeh(ctx, 120, 200, 1680, 680, t, 18, 244, '255, 224, 152');
      drawCinematicVignette(ctx, 0.30);
    }),
    // S25 (00:59.3–01:02.2): 夕阳天台肩并肩坐看晚霞实景
    (ctx, p, t, b) => withCamera(ctx, lerp(1.00, 1.055, p), lerp(16, -16, p), 0, 0, () => {
      drawCoverImg(ctx, 'shot_s25', 1.0, 0, 0);
      drawBokeh(ctx, 180, 80, 1560, 580, t, 20, 255, '255, 218, 146');
      drawCinematicVignette(ctx, 0.22);
    }),
    // S26 (01:02.2–01:05.0): 轨道 B — 万人场馆金光全景俯冲
    (ctx, p, t, b) => withCamera(ctx, lerp(0.97, 1.06, p), 0, 0, 0, () => {
      bgStageClean(ctx, t, b, { mode: 'climax_gold', zoom: 1.0, confettiSeed: 266 });
      drawStageHero(ctx, { id: 'li_ronghao', outfit: 'brown_leather', x: 845, y: 874, scale: 2.28, facing: 'front', stageMode: 'climax_gold', motionMode: 'rock', beatPulse: b.pulse, timeS: t });
      drawCinematicVignette(ctx, 0.28);
    }),
    // S27 (01:05.0–01:08.4): 轨道 B — 左三分电吉他中近景（右手正确持琴）
    (ctx, p, t, b) => withCamera(ctx, lerp(1.00, 1.05, p), lerp(10, -10, p), 0, 0, () => {
      bgStageClean(ctx, t, b, { mode: 'rock_full', zoom: 1.44, panX: 110, panY: 55 });
      drawStageHero(ctx, { id: 'li_ronghao', outfit: 'brown_leather', x: 815, y: 1245, scale: 4.18, facing: 'right', pose: 'play_guitar_rock', stageMode: 'rock_full', motionMode: 'rock', beatPulse: b.pulse, timeS: t, noReflection: true, noShadow: true, noMist: true });
      drawBokeh(ctx, 140, 120, 1640, 720, t, 18, 277, '255, 226, 156');
      drawCinematicVignette(ctx, 0.30);
    }),
    // S28 (01:08.4–01:12.3): 优雅电影斜切双屏（左屏五层暖金舞台 vs 右屏原生凭窗听雨故人）
    (ctx, p, t, b) => drawCinematicSplit(ctx,
      (c) => {
        bgStageClean(c, t, b, { mode: 'rock_full', zoom: lerp(1.32, 1.38, p), panX: -220 });
        drawStageHero(c, { id: 'li_ronghao', outfit: 'brown_leather', x: 510, y: 1105, scale: 3.62, facing: 'right', pose: 'play_guitar_rock', stageMode: 'rock_full', motionMode: 'rock', beatPulse: b.pulse, timeS: t, noReflection: true, noShadow: true, noMist: true });
        drawCinematicVignette(c, 0.26);
      },
      (c) => {
        drawCoverImg(c, 'shot_s16', lerp(1.22, 1.16, p), 140, 10);
        drawRain(c, 980, 16, 460, 620, t, 24, 288, false);
        drawCinematicVignette(c, 0.26);
      }, 1020, 920
    ),
    // S29 (01:12.3–01:15.9): 轨道 B — 冷蓝独影缓拉
    (ctx, p, t, b) => withCamera(ctx, lerp(1.06, 0.99, p), 0, 0, 0, () => {
      bgStageClean(ctx, t, b, { mode: 'cool_solo', zoom: 1.06 });
      drawStageHero(ctx, { id: 'li_ronghao', outfit: 'brown_leather', x: 960, y: 884, scale: 2.46, facing: 'front', stageMode: 'cool_solo', motionMode: 'still', timeS: t });
      drawCinematicVignette(ctx, 0.34);
    }),
    // S30 (01:15.9–01:19.2): 优雅电影双屏匹配（左：实景舞台返听音箱微距 vs 右：原生红木节拍器 105 BPM 摆动）
    (ctx, p, t, b) => drawCinematicSplit(ctx,
      (c) => {
        drawCoverImg(c, 'shot_s30', lerp(1.12, 1.18, p), -280, -b.pulse * 4);
        c.save(); c.globalCompositeOperation = 'screen';
        drawWarmGlow(c, 500, 660, 180 + b.pulse * 55, 0.16 + b.pulse * 0.16, '148, 212, 255');
        c.restore();
        drawCinematicVignette(c, 0.28);
      },
      (c) => {
        c.save();
        c.translate(820, 0);
        drawCoverImg(c, 'shot_s02', 1.04, 0, 0);
        drawPainterlyPendulum(c, 670, 636, 412, -0.109, b.swing * 0.23);
        c.restore();
        drawCinematicVignette(c, 0.26);
      }, 960, 960
    ),

    // ==================== 幕四：间奏与静默停顿 (S31-S34) ====================
    // S31 (01:19.2–01:22.7): 蓝调黄昏街头背吉他迈步独行实景跟拍
    (ctx, p, t, b) => withCamera(ctx, lerp(1.01, 1.06, p), lerp(24, -24, p), 0, 0, () => {
      drawCoverImg(ctx, 'shot_s31', 1.0, 0, 0);
      drawBokeh(ctx, 160, 100, 1600, 640, t, 18, 311, '255, 214, 134');
      drawCinematicVignette(ctx, 0.24);
    }),
    // S32 (01:22.7–01:26.2): 步入复古暖木排练室凝视节拍器（缓慢推进蓄力）
    (ctx, p, t, b) => withCamera(ctx, lerp(1.00, 1.10, easeInOut(p)), lerp(0, -34, easeInOut(p)), lerp(0, -10, p), 0, () => {
      drawCoverImg(ctx, 'shot_s32', 1.0, 0, 0);
      drawBokeh(ctx, 480, 100, 1120, 620, t, 14, 322, '255, 222, 146');
      drawCinematicVignette(ctx, 0.26);
    }),
    // S33 (01:26.163–01:26.721): ★全曲最强静默停顿 0.52s — 真实五指解剖捏停节拍器 + 100% 屏息冻结！
    (ctx, p, t, b) => {
      const lock = easeOut(clamp(p / 0.14));
      withCamera(ctx, lerp(1.045, 1.00, lock), lerp(10, 0, lock), 0, 0, () => {
        drawCoverImg(ctx, 'shot_s33', 1.0, 0, 0);
        drawBokeh(ctx, 220, 80, 1200, 620, 86.2, 14, 333, '255, 222, 148', true);
        drawCinematicVignette(ctx, 0.34);
      });
    },
    // S34 (01:26.721–01:27.450): ★双鼓花撞拍快切（鼓1暖光释能弹开 / 鼓2换装妆造②蓝条纹亮相！）
    (ctx, p, t, b) => {
      if (t < 87.295) {
        const flick = easeOut((t - 86.721) / 0.26);
        const kick = (1 - flick) * 8;
        withCamera(ctx, lerp(1.06, 1.00, flick), kick, -kick * 0.5, 0, () => {
          drawCoverImg(ctx, 'shot_s33', 1.0, 0, 0);
          ctx.save(); ctx.globalCompositeOperation = 'screen';
          drawWarmGlow(ctx, 720, 460, 580, 0.52 * (1 - flick * 0.45), '255, 222, 142');
          ctx.restore();
          drawCinematicVignette(ctx, 0.26);
        });
      } else {
        const kick2 = Math.max(0, 1 - (t - 87.295) / 0.14) * 9;
        withCamera(ctx, 1.04, -kick2, kick2 * 0.5, 0, () => {
          drawCoverImg(ctx, 'shot_s35', 1.0, 0, 0);
          ctx.save(); ctx.globalCompositeOperation = 'screen';
          drawWarmGlow(ctx, 960, 420, 620, 0.26, '255, 222, 146');
          ctx.restore();
          drawCinematicVignette(ctx, 0.24);
        });
      }
    },

    // ==================== 幕五：主歌 2 (S35-S47) ====================
    // S35 (01:27.5–01:29.6): 排练室换装蓝条纹无袖衬衫倚桌自嘲 — 音符不会写 写歌是感觉
    (ctx, p, t, b) => withCamera(ctx, lerp(1.00, 1.05, p), lerp(-8, 8, p), 0, 0, () => {
      drawCoverImg(ctx, 'shot_s35', 1.0, 0, 0);
      drawBokeh(ctx, 220, 100, 1480, 640, t, 16, 355, '255, 222, 146');
      drawCinematicVignette(ctx, 0.24);
    }),
    // S36 (01:29.6–01:31.7): 排练室推开乐理厚书潇洒抄起吉他扫弦
    (ctx, p, t, b) => withCamera(ctx, lerp(1.05, 1.00, easeOut(p)), lerp(-10, 10, p), -b.pulse * 2.5, 0, () => {
      drawCoverImg(ctx, 'shot_s36', 1.0, 0, 0);
      drawBokeh(ctx, 180, 80, 1560, 680, t, 20, 366, '255, 226, 154');
      drawCinematicVignette(ctx, 0.22);
    }),
    // S37 (01:31.7–01:33.6): 现代玻璃长廊逆向通勤人群穿行
    (ctx, p, t, b) => withCamera(ctx, lerp(1.02, 1.06, p), lerp(-22, 22, p), 0, 0, () => {
      drawCoverImg(ctx, 'shot_s37', 1.0, 0, 0);
      drawBokeh(ctx, 160, 100, 1600, 620, t, 16, 377, '178, 218, 252');
      drawCinematicVignette(ctx, 0.24);
    }),
    // S38 (01:33.6–01:36.4): 玻璃长廊推近定格 — 看几眼世界 多几个头衔
    (ctx, p, t, b) => withCamera(ctx, lerp(1.16, 1.26, easeInOut(p)), lerp(-80, -110, p), lerp(20, 32, p), 0, () => {
      drawCoverImg(ctx, 'shot_s37', 1.0, 0, 0);
      drawBokeh(ctx, 240, 80, 1440, 660, t, 20, 388, '255, 220, 146');
      drawCinematicVignette(ctx, 0.28);
    }),
    // S39 (01:36.4–01:39.3): 排练室过肩视角面对《音乐理论》厚书
    (ctx, p, t, b) => withCamera(ctx, lerp(1.00, 1.065, p), lerp(10, -12, p), 0, 0, () => {
      drawCoverImg(ctx, 'shot_s39', 1.0, 0, 0);
      drawBokeh(ctx, 180, 100, 1520, 660, t, 14, 399, '255, 222, 148');
      drawCinematicVignette(ctx, 0.26);
    }),
    // S40 (01:39.3–01:42.3): 俯拍五指红笔划叉《音乐理论》+ 1985 复古磁带 — 理论书上的观点 有缺陷
    (ctx, p, t, b) => withCamera(ctx, lerp(1.00, 1.07, easeInOut(p)), lerp(0, 38, easeInOut(p)), lerp(0, -14, easeInOut(p)), 0, () => {
      drawCoverImg(ctx, 'shot_s40', 1.0, 0, 0);
      drawWarmGlow(ctx, 380, 680, 320, lerp(0.10, 0.28, easeOut(p)), '255, 214, 132');
      drawBokeh(ctx, 140, 80, 1620, 740, t, 14, 401, '255, 224, 152');
      drawCinematicVignette(ctx, 0.26);
    }),
    // S41 (01:42.3–01:45.4): 创作原画设定稿展幕（三视图 + 妆造二三 + 故人设定）优雅揭幕颁奖舞台
    (ctx, p, t, b) => {
      const open = easeOut(clamp((p - 0.56) / 0.42));
      withCamera(ctx, lerp(0.98, 1.04, p), 0, 0, 0, () => {
        drawCoverImg(ctx, 'shot_s42', 1.0, 0, 0);
        if (open < 0.99) {
          const lx = lerp(960, -40, open), rx = lerp(960, W + 40, open);
          ctx.fillStyle = '#13161E';
          ctx.fillRect(0, 0, Math.max(0, lx), H);
          ctx.fillRect(Math.min(W, rx), 0, Math.max(0, W - rx), H);
          const sheetAlpha = (1 - open) * easeOut(clamp(p / 0.14));
          if (sheetAlpha > 0.02) {
            ctx.save(); ctx.globalCompositeOperation = 'screen';
            drawWarmGlow(ctx, 960, 460, 760, 0.22 * sheetAlpha, '255, 212, 142');
            ctx.restore();
            const drift = lerp(24, -18, p);
            drawSheetShowcaseCard(ctx, 'sheet_oldfriend', 405, 478 + drift * 0.4, 530, 298, -0.055, sheetAlpha * easeOut(clamp(p / 0.20)), '设定稿 · 故人今昔');
            drawSheetShowcaseCard(ctx, 'sheet_outfits23', 1515, 478 - drift * 0.4, 530, 298, 0.055, sheetAlpha * easeOut(clamp((p - 0.08) / 0.20)), '设定稿 · 妆造二与三');
            drawSheetShowcaseCard(ctx, 'sheet_anchor', 960, 448, 660, 372, 0.0, sheetAlpha * easeOut(clamp((p - 0.04) / 0.18)), '角色档案 · 李荣浩三视图');
          }
          if (open > 0.01 && lx > 0) drawCinematicSeam(ctx, lx, 0, lx, H);
          if (open > 0.01 && rx < W) drawCinematicSeam(ctx, rx, 0, rx, H);
        }
        drawBokeh(ctx, 240, 80, 1440, 660, t, 16, 411, '255, 224, 150');
        drawCinematicVignette(ctx, 0.28);
      });
    },
    // S42 (01:45.4–01:47.3): 聚光灯下真手持复古奖杯自嘲微笑 — 颁一个奖牌 说一段对白
    (ctx, p, t, b) => withCamera(ctx, lerp(1.06, 1.15, easeOut(p)), 0, lerp(10, 26, easeOut(p)), 0, () => {
      drawCoverImg(ctx, 'shot_s42', 1.0, 0, 0);
      drawBokeh(ctx, 260, 80, 1400, 640, t, 18, 422, '255, 226, 156');
      drawCinematicVignette(ctx, 0.28);
    }),
    // S43 (01:47.3–01:49.5): 颁奖台立麦前自嘲致辞近景
    (ctx, p, t, b) => withCamera(ctx, lerp(1.00, 1.055, p), lerp(-8, 8, p), 0, 0, () => {
      drawCoverImg(ctx, 'shot_s43', 1.0, 0, 0);
      drawBokeh(ctx, 200, 80, 1520, 680, t, 18, 433, '255, 222, 148');
      drawCinematicVignette(ctx, 0.28);
    }),
    // S44 (01:49.5–01:52.4): 暖灯化妆间坐真皮沙发抱红发小白熊微笑 — 不谈情说爱 也尽量精彩
    (ctx, p, t, b) => withCamera(ctx, lerp(1.00, 1.05, p), lerp(8, -8, p), 0, 0, () => {
      drawCoverImg(ctx, 'shot_s44', 1.0, 0, 0);
      drawBokeh(ctx, 180, 80, 1560, 660, t, 16, 444, '255, 226, 156');
      drawCinematicVignette(ctx, 0.24);
    }),
    // S45 (01:52.4–01:54.8): 深邃后台通道皮衣背影步入炽白强光舞台入口
    (ctx, p, t, b) => withCamera(ctx, lerp(1.00, 1.09, p), 0, lerp(0, -10, p), 0, () => {
      drawCoverImg(ctx, 'shot_s45', 1.0, 0, 0);
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      drawWarmGlow(ctx, 960, 440, 460, lerp(0.14, 0.34, p), '255, 228, 162');
      ctx.restore();
      drawBokeh(ctx, 420, 120, 1080, 640, t, 18, 455, '255, 226, 156');
      drawCinematicVignette(ctx, 0.32);
    }),
    // S46 (01:54.8–01:57.6): 优雅今昔分屏 — 没几个人生下来 不是天才（左童年双五指弹立式钢琴居中 vs 右成年皮衣备场）
    (ctx, p, t, b) => drawCinematicSplit(ctx,
      (c) => {
        drawCoverImg(c, 'shot_s46', lerp(1.10, 1.15, p), -470, 10);
        drawBokeh(c, 80, 80, 820, 680, t, 16, 461, '255, 224, 150');
        drawCinematicVignette(c, 0.24);
      },
      (c) => {
        bgStageClean(c, t, b, { mode: 'rock_full', zoom: lerp(1.36, 1.42, p), panX: 160 });
        drawStageHero(c, { id: 'li_ronghao', outfit: 'brown_leather', x: 1435, y: 1225, scale: 4.10, facing: 'front', stageMode: 'rock_full', motionMode: 'still', timeS: t, noReflection: true, noShadow: true, noMist: true });
        drawCinematicVignette(c, 0.26);
      }, 960, 960
    ),
    // S47 (01:57.6–02:02.0): 皮衣背吉他踏上金属舞台阶梯冲入炽烈金光海
    (ctx, p, t, b) => withCamera(ctx, lerp(1.00, 1.11, easeInOut(p)), lerp(-12, 14, p), lerp(10, -14, p), 0, () => {
      drawCoverImg(ctx, 'shot_s47', 1.0, 0, 0);
      drawBokeh(ctx, 240, 80, 1440, 640, t, 22, 477, '255, 226, 156');
      if (p > 0.78) {
        ctx.fillStyle = `rgba(255, 246, 218, ${((p - 0.78) / 0.22) * 0.62})`;
        ctx.fillRect(0, 0, W, H);
      }
      drawCinematicVignette(ctx, 0.28);
    }),

    // ==================== 幕六：副歌 2 (S48-S58) ====================
    // S48 (02:02.0–02:05.0): 轨道 B — 副歌 2 金光爆发全景
    (ctx, p, t, b) => withCamera(ctx, lerp(1.00, 1.07, p), lerp(-18, 18, p), 0, 0, () => {
      bgStageClean(ctx, t, b, { mode: 'climax_gold', confettiSeed: 488 });
      drawStageHero(ctx, { id: 'li_ronghao', outfit: 'brown_leather', x: 1215, y: 880, scale: 2.50, facing: 'right', pose: 'play_guitar_rock', stageMode: 'climax_gold', motionMode: 'rock', beatPulse: b.pulse, timeS: t });
      drawCinematicVignette(ctx, 0.28);
    }),
    // S49 (02:05.0–02:08.4): 黑金电吉他真五指红拨片扫弦微距
    (ctx, p, t, b) => withCamera(ctx, lerp(1.01, 1.06, p), Math.sin(t * 48) * b.pulse * 3.5, -b.pulse * 3.2, 0, () => {
      drawCoverImg(ctx, 'shot_s49', 1.0, 0, 0);
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      drawWarmGlow(ctx, 1020, 445, 220 + b.pulse * 85, 0.20 + b.pulse * 0.24, '255, 224, 140');
      ctx.restore();
      drawBokeh(ctx, 160, 80, 1600, 740, t, 22, 499, '255, 222, 146');
      drawCinematicVignette(ctx, 0.28);
    }),
    // S50 (02:08.4–02:11.2): 剧场版三格都市众生听歌群像（便利店 / 末班地铁 / 阁楼画桌）
    (ctx, p, t, b) => withCamera(ctx, lerp(1.00, 1.045, p), 0, lerp(6, -6, p), 0, () => {
      drawCoverImg(ctx, 'shot_s50', 1.0, 0, 0);
      drawBokeh(ctx, 120, 100, 1680, 720, t, 18, 505, '255, 220, 148');
      drawCinematicVignette(ctx, 0.24);
    }),
    // S51 (02:11.2–02:14.7): 轨道 B — 强逆光燃金情绪特写
    (ctx, p, t, b) => withCamera(ctx, lerp(1.00, 1.08, p), lerp(-8, 8, p), -b.pulse * 3.5, 0, () => {
      bgStageClean(ctx, t, b, { mode: 'climax_gold', zoom: 1.72, panY: 115, confettiSeed: 511 });
      drawStageHero(ctx, { id: 'li_ronghao', outfit: 'brown_leather', x: 940, y: 1485, scale: 5.05, facing: 'front', stageMode: 'climax_gold', motionMode: 'rock', beatPulse: b.pulse, timeS: t, noReflection: true, noShadow: true, noMist: true });
      drawCinematicVignette(ctx, 0.32);
    }),
    // S52 (02:14.7–02:17.6): 轨道 B — 大气推拉摇滚全景
    (ctx, p, t, b) => withCamera(ctx, lerp(1.04, 0.98, p), 0, lerp(18, -14, p), 0, () => {
      bgStageClean(ctx, t, b, { mode: 'rock_full' });
      drawStageHero(ctx, { id: 'li_ronghao', outfit: 'brown_leather', x: 830, y: 874, scale: 2.30, facing: 'right', pose: 'play_guitar_rock', stageMode: 'rock_full', motionMode: 'rock', beatPulse: b.pulse, timeS: t });
      drawCinematicVignette(ctx, 0.28);
    }),
    // S53 (02:17.6–02:20.0): 雨夜过街天桥故人真手撑透明伞紧握老磁带
    (ctx, p, t, b) => withCamera(ctx, lerp(1.00, 1.055, p), lerp(10, -10, p), 0, 0, () => {
      drawCoverImg(ctx, 'shot_s53', 1.0, 0, 0);
      drawRain(ctx, 0, 0, W, 900, t, 82, 533, false);
      drawBokeh(ctx, 140, 160, 1640, 620, t, 18, 534, '255, 206, 132');
      drawCinematicVignette(ctx, 0.26);
    }),
    // S54 (02:20.0–02:23.3): 轨道 B — 洁净主台电吉他扫弦动态推镜
    (ctx, p, t, b) => withCamera(ctx, lerp(1.00, 1.07, p), 0, lerp(14, -12, easeOut(p)), 0, () => {
      bgStageClean(ctx, t, b, { mode: 'rock_full', zoom: 1.12, panX: -55 });
      drawStageHero(ctx, { id: 'li_ronghao', outfit: 'brown_leather', x: 1215, y: 884, scale: 2.58, facing: 'right', pose: 'play_guitar_rock', stageMode: 'rock_full', motionMode: 'rock', beatPulse: b.pulse, timeS: t });
      drawCinematicVignette(ctx, 0.30);
    }),
    // S55 (02:23.3–02:26.7): 暖木桌面三张细腻剧场版剧情拍立得回忆
    (ctx, p, t, b) => withCamera(ctx, lerp(1.00, 1.06, p), lerp(-20, 20, p), 0, 0, () => {
      drawCoverImg(ctx, 'shot_s55', 1.0, 0, 0);
      drawBokeh(ctx, 180, 100, 1560, 680, t, 16, 555, '255, 224, 152');
      drawCinematicVignette(ctx, 0.24);
    }),
    // S56 (02:26.7–02:30.1): 轨道 B — 皮衣冷调低徊胸上近景（服装完全一致）
    (ctx, p, t, b) => withCamera(ctx, lerp(1.00, 1.05, p), 0, 0, 0, () => {
      bgStageClean(ctx, t, b, { mode: 'cool_solo', zoom: 1.78, panY: 120 });
      drawStageHero(ctx, { id: 'li_ronghao', outfit: 'brown_leather', x: 960, y: 1510, scale: 5.15, facing: 'front', stageMode: 'cool_solo', motionMode: 'still', timeS: t, noReflection: true, noShadow: true, noMist: true });
      drawCinematicVignette(ctx, 0.36);
    }),
    // S57 (02:30.1–02:33.0): 轨道 B — 冷蓝追光稳立延伸主台缓推
    (ctx, p, t, b) => withCamera(ctx, lerp(0.98, 1.07, easeOut(p)), 0, 0, 0, () => {
      bgStageClean(ctx, t, b, { mode: 'cool_solo', zoom: 1.06 });
      drawStageHero(ctx, { id: 'li_ronghao', outfit: 'brown_leather', x: 960, y: 886, scale: 2.56, facing: 'front', stageMode: 'cool_solo', motionMode: 'still', timeS: t });
      drawCinematicVignette(ctx, 0.34);
    }),
    // S58 (02:33.0–02:35.5): 轨道 B — 皮衣蓄力特写暖光渐燃直推桥段
    (ctx, p, t, b) => withCamera(ctx, lerp(1.00, 1.09, easeInOut(p)), 0, 0, 0, () => {
      bgStageClean(ctx, t, b, { mode: 'rock_full', zoom: 1.68, panX: 80, panY: 105 });
      drawStageHero(ctx, { id: 'li_ronghao', outfit: 'brown_leather', x: 960, y: 1475, scale: 5.00, facing: 'right', pose: 'play_guitar_rock', stageMode: 'rock_full', motionMode: 'rock', beatPulse: b.pulse, timeS: t, noReflection: true, noShadow: true, noMist: true });
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      drawWarmGlow(ctx, 960, 420, 620, lerp(0.08, 0.28, p), '255, 168, 92');
      ctx.restore();
      drawCinematicVignette(ctx, 0.32);
    }),

    // ==================== 幕七：桥段延展 · 碳纤维护甲摇滚风暴 (S59-S63) ====================
    // S59 (02:35.5–02:39.0): 轨道 B — 碳纤维护甲红金摇滚风暴
    (ctx, p, t, b) => {
      const shX = Math.sin(t * 48) * 3.0 * (0.4 + b.pulse * 0.6);
      const shY = Math.cos(t * 41) * 2.5 * (0.4 + b.pulse * 0.6);
      withCamera(ctx, lerp(1.00, 1.07, p), shX, shY, 0, () => {
        bgStageClean(ctx, t, b, { mode: 'storm_peel', zoom: 1.48, panY: 65 });
        drawStageHero(ctx, { id: 'li_ronghao', outfit: 'carbon_rock', x: 960, y: 1215, scale: 4.10, facing: 'front', stageMode: 'storm_peel', motionMode: 'rock', beatPulse: b.pulse, timeS: t, noReflection: true, noShadow: true, noMist: true });
        drawCinematicVignette(ctx, 0.34);
      });
    },
    // S60 (02:39.0–02:42.2): 轨道 B — 乐队逆光大景 + 声波环 + 高潮原画设定稿双联展（妆造四五 + 故事动作集）
    (ctx, p, t, b) => withCamera(ctx, lerp(1.04, 1.00, p), lerp(-14, 14, p), 0, 0, () => {
      bgStageClean(ctx, t, b, { mode: 'rock_full', zoom: 1.24, panY: 45, pulseRing: true, confetti: true, confettiSeed: 601 });
      const cardIn = easeOut(clamp(p / 0.20));
      const cardOut = 1 - easeInOut(clamp((p - 0.80) / 0.18));
      const ca = cardIn * cardOut;
      if (ca > 0.02) {
        drawSheetShowcaseCard(ctx, 'sheet_outfits45', 520, 472 + Math.sin(t * 2.2) * 5, 760, 428, -0.028, ca, '舞台高潮档案 · 亮片与碳纤维护甲');
        drawSheetShowcaseCard(ctx, 'sheet_story', 1400, 472 - Math.sin(t * 2.2) * 5, 760, 428, 0.028, ca * easeOut(clamp((p - 0.08) / 0.20)), '剧情动作档案 · 创作与旅途');
      }
      drawCinematicVignette(ctx, 0.30);
    }),
    // S61 (02:42.2–02:45.0): 震撼正俯拍万人圆形体育场如黑胶唱片缓慢旋转
    (ctx, p, t, b) => withCamera(ctx, lerp(1.09, 1.03, p), 0, 0, lerp(-0.04, 0.05, p), () => {
      drawCoverImg(ctx, 'shot_s61', 1.0, 0, 0);
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      drawWarmGlow(ctx, 960, 540, 260 + b.pulse * 55, 0.16 + b.pulse * 0.14, '255, 224, 148');
      ctx.restore();
      drawCinematicVignette(ctx, 0.28);
    }),
    // S62 (02:45.0–02:48.5): 轨道 B — 碳纤维护甲+雕花白吉他侧颜嘶吼定音
    (ctx, p, t, b) => withCamera(ctx, lerp(0.99, 1.07, p), Math.sin(t * 44) * 2.2, 0, 0, () => {
      bgStageClean(ctx, t, b, { mode: 'storm_peel', zoom: 1.52, panY: 85 });
      drawStageHero(ctx, { id: 'li_ronghao', outfit: 'carbon_rock', x: 940, y: 1245, scale: 4.28, facing: 'right', strictSide: true, stageMode: 'storm_peel', motionMode: 'rock', beatPulse: b.pulse, timeS: t, noReflection: true, noShadow: true, noMist: true });
      drawCinematicVignette(ctx, 0.34);
    }),
    // S63 (02:48.5–02:52.4): 轨道 B — 舞台灯光逐层暗灭留单束冷白追光
    (ctx, p, t, b) => withCamera(ctx, lerp(1.06, 0.98, p), 0, 0, 0, () => {
      bgStageClean(ctx, t, b, { mode: 'blackout_spot', dimProgress: p });
      drawCinematicVignette(ctx, 0.38);
    }),

    // ==================== 幕八：副歌 3 前半 Breakdown 收 (S64-S68) ====================
    // S64 (02:52.4–02:56.8): 单束冷白顶光下坐黑色高脚凳静谧低吟（自带镜面舞台倒影）
    (ctx, p, t, b) => withCamera(ctx, lerp(1.00, 1.055, p), 0, lerp(4, -6, p), 0, () => {
      drawCoverImg(ctx, 'shot_s64', 1.0, 0, 0);
      drawBokeh(ctx, 560, 120, 800, 720, t, 18, 644, '204, 234, 255');
      drawCinematicVignette(ctx, 0.30);
    }),
    // S65 (02:56.8–03:01.5): 复古磁带机片尾停转与红键弹起微距（03:01.5 咔嗒微震）
    (ctx, p, t, b) => {
      const clickKick = (p >= 0.84 && p < 0.92) ? -3.5 : 0;
      withCamera(ctx, lerp(1.00, 1.05, p), 0, clickKick, 0, () => {
        drawCoverImg(ctx, 'shot_s65', 1.0, 0, 0);
        drawBokeh(ctx, 220, 100, 1480, 680, t, 14, 655, '202, 228, 252');
        drawCinematicVignette(ctx, 0.30);
      });
    },
    // S66 (03:01.5–03:05.7): 轨道 B — 钢蓝亮片无墨镜单光特写
    (ctx, p, t, b) => withCamera(ctx, lerp(1.00, 1.07, p), 0, 0, 0, () => {
      bgStageClean(ctx, t, b, { mode: 'blackout_spot', zoom: 1.62, panY: 85 });
      drawStageHero(ctx, { id: 'li_ronghao', outfit: 'sequin_blue', x: 960, y: 1365, scale: 4.65, facing: 'front', hideShades: true, stageMode: 'blackout_spot', motionMode: 'still', timeS: t, noReflection: true, noShadow: true, noMist: true });
      drawBokeh(ctx, 520, 120, 880, 720, t, 24, 666, '206, 236, 255');
      drawCinematicVignette(ctx, 0.36);
    }),
    // S67 (03:05.7–03:08.4): 万人看台荧光海故人双手紧握「1985 · 平凡的歌」含泪微笑
    (ctx, p, t, b) => withCamera(ctx, lerp(1.00, 1.06, p), lerp(-8, 8, p), 0, 0, () => {
      drawCoverImg(ctx, 'shot_s67', 1.0, 0, 0);
      drawBokeh(ctx, 120, 80, 1680, 720, t, 24, 677, '255, 224, 152');
      drawCinematicVignette(ctx, 0.26);
    }),
    // S68 (03:08.4–03:11.0): ★终极电影级 3D 转身（全新专属钢蓝亮片真背影 → 无墨镜 → 墨镜举手撞拍 03:11.00！）
    (ctx, p, t, b) => {
      const turnP = easeInOut(clamp((p - 0.04) / 0.88));
      withCamera(ctx, lerp(0.97, 1.08, p), 0, 0, 0, () => {
        const md = p < 0.55 ? 'blackout_spot' : 'rock_full';
        bgStageClean(ctx, t, b, { mode: md, zoom: 1.06 });
        drawStageHero(ctx, { id: 'li_ronghao', outfit: 'sequin_blue', x: 960, y: 882, scale: lerp(2.45, 2.62, p), turnProgress: turnP, turnDir: -1, hideShades: turnP < 0.72, pose: 'point_up', stageMode: md, motionMode: 'rock', beatPulse: b.pulse, timeS: t });
        if (p > 0.88) {
          ctx.fillStyle = `rgba(255, 246, 218, ${((p - 0.88) / 0.12) * 0.72})`;
          ctx.fillRect(0, 0, W, H);
        }
        drawCinematicVignette(ctx, 0.30);
      });
    },

    // ==================== 幕九：副歌 3 后半 Climax 爆发 (S69-S73) ====================
    // S69 (03:11.0–03:14.2): ★全曲最高峰值 03:12.66 (100%) — 轨道 B 钢蓝亮片三分法主台史诗爆发
    (ctx, p, t, b) => {
      const kick = Math.max(0, 1 - p / 0.12) * 8;
      withCamera(ctx, lerp(1.09, 0.99, easeOut(p)), Math.sin(t * 50) * kick * 0.4, -kick * 0.5, 0, () => {
        bgStageClean(ctx, t, b, { mode: 'climax_gold', confettiSeed: 699 });
        drawStageHero(ctx, { id: 'li_ronghao', outfit: 'sequin_blue', x: 830, y: 880, scale: 2.42, facing: 'front', pose: 'point_up', stageMode: 'climax_gold', motionMode: 'rock', beatPulse: b.pulse, timeS: t });
        drawCinematicVignette(ctx, 0.28);
      });
    },
    // S70 (03:14.2–03:17.6): 轨道 B — 钢蓝亮片英雄仰拍中近景
    (ctx, p, t, b) => withCamera(ctx, lerp(1.00, 1.06, p), lerp(-8, 8, p), 0, 0, () => {
      bgStageClean(ctx, t, b, { mode: 'climax_gold', zoom: 1.46, panX: -100, panY: 65, confettiSeed: 700 });
      drawStageHero(ctx, { id: 'li_ronghao', outfit: 'sequin_blue', x: 990, y: 1250, scale: 3.98, facing: 'front', pose: 'point_up', stageMode: 'climax_gold', motionMode: 'rock', beatPulse: b.pulse, timeS: t, noReflection: true, noShadow: true, noMist: true });
      drawCinematicVignette(ctx, 0.28);
    }),
    // S71 (03:17.6–03:20.4): 优雅电影双屏隔海相望（左：看台原生紧握老磁带故人居中 vs 右：舞台暖金微笑）
    (ctx, p, t, b) => drawCinematicSplit(ctx,
      (c) => {
        drawCoverImg(c, 'shot_s67', lerp(1.12, 1.18, p), -450, 10);
        drawBokeh(c, 80, 100, 840, 720, t, 18, 710, '255, 224, 152');
        drawCinematicVignette(c, 0.26);
      },
      (c) => {
        bgStageClean(c, t, b, { mode: 'climax_gold', zoom: lerp(1.38, 1.44, p), panX: 160, confettiSeed: 712 });
        drawStageHero(c, { id: 'li_ronghao', outfit: 'sequin_blue', x: 1420, y: 1185, scale: 4.02, facing: 'front', hideShades: true, stageMode: 'climax_gold', motionMode: 'still', timeS: t, noReflection: true, noShadow: true, noMist: true });
        drawCinematicVignette(c, 0.28);
      }, 960, 960
    ),
    // S72 (03:20.4–03:23.8): 轨道 B — 末句缓拉静美舞台全景
    (ctx, p, t, b) => withCamera(ctx, lerp(1.04, 0.99, p), 0, 0, 0, () => {
      bgStageClean(ctx, t, b, { mode: 'cool_solo', confetti: true, slowConfetti: true, confettiSeed: 722 });
      drawStageHero(ctx, { id: 'li_ronghao', outfit: 'sequin_blue', x: 960, y: 882, scale: 2.48, facing: 'front', hideShades: true, stageMode: 'cool_solo', motionMode: 'still', timeS: t });
      drawCinematicVignette(ctx, 0.30);
    }),
    // S73 (03:23.8–03:27.2): 剧场版自然 35° 深深谢幕鞠躬（自带镜面舞台真倒影 + 慢速金光花瓣）
    (ctx, p, t, b) => withCamera(ctx, lerp(1.04, 0.99, p), 0, lerp(-8, 4, p), 0, () => {
      drawCoverImg(ctx, 'shot_s73', 1.0, 0, 0);
      drawFilmicPetals(ctx, t, 733, 56, 0.40);
      drawBokeh(ctx, 240, 80, 1440, 680, t, 18, 734, '255, 226, 156');
      drawCinematicVignette(ctx, 0.26);
    }),

    // ==================== 幕十：尾奏 · 破晓闭环 (S74-S77) ====================
    // S74 (03:27.2–03:32.4): 破晓金色晨光涌入书房推窗捧热茶微笑
    (ctx, p, t, b) => withCamera(ctx, lerp(1.00, 1.05, p), lerp(12, -12, p), 0, 0, () => {
      drawCoverImg(ctx, 'shot_s74', 1.0, 0, 0);
      drawSoftSteam(ctx, 1170, 610, t, 0.56);
      drawBokeh(ctx, 140, 80, 1640, 660, t, 22, 744, '255, 232, 168');
      drawCinematicVignette(ctx, 0.20);
    }),
    // S75 (03:32.4–03:37.6): 破晓书桌俯拍全家福（《作曲家》乐谱 + 1985磁带 + 节拍器 + 小白熊 + 热茶 + 真五指轻叩）
    (ctx, p, t, b) => withCamera(ctx, lerp(1.05, 1.00, p), 0, lerp(-6, 6, p), 0, () => {
      drawCoverImg(ctx, 'shot_s75', 1.0, 0, 0);
      drawSoftSteam(ctx, 565, 255, t, 0.60);
      drawBokeh(ctx, 180, 80, 1560, 720, t, 18, 755, '255, 232, 168');
      drawCinematicVignette(ctx, 0.20);
    }),
    // S76 (03:37.6–03:42.5): ★卡 03:39.77 最后钢琴重音和弦 · 与 S01 对称破晓全景闭环
    (ctx, p, t, b) => {
      const chordGlow = (t >= 219.77) ? Math.exp(-(t - 219.77) * 0.55) * 0.26 : 0;
      withCamera(ctx, lerp(1.03, 0.99, p), 0, 0, 0, () => {
        drawCoverImg(ctx, 'shot_s76', 1.0, 0, 0);
        if (chordGlow > 0.01) {
          ctx.save(); ctx.globalCompositeOperation = 'screen';
          drawWarmGlow(ctx, 1080, 440, 960, chordGlow, '255, 236, 178');
          ctx.restore();
        }
        drawBokeh(ctx, 160, 80, 1600, 680, t, 20, 766, '255, 234, 174');
        drawCinematicVignette(ctx, 0.22);
      });
    },
    // S77 (03:42.5–03:47.553): 破晓书房缓退淡入暖炭黑 + 7 张真人拍立得情怀收官 + 极简手写尾标
    (ctx, p, t, b) => {
      withCamera(ctx, lerp(0.99, 0.95, p), 0, 0, 0, () => {
        drawCoverImg(ctx, 'shot_s76', 1.0, 0, 0);
        drawBokeh(ctx, 160, 80, 1600, 680, t, 16, 777, '255, 234, 174');
      });
      // Smooth dark warm charcoal backdrop so all 7 glowing Polaroid easter eggs pop cleanly!
      const veil = lerp(0.55, 0.98, easeInOut(clamp(p / 0.85)));
      ctx.fillStyle = `rgba(18, 15, 14, ${veil})`;
      ctx.fillRect(0, 0, W, H);
      drawWarmGlow(ctx, 960, 440, 780, 0.18 * (1 - clamp((p - 0.76) / 0.22)), '255, 218, 148');
      drawOutroPolaroidGallery(ctx, p, t);
      drawBokeh(ctx, 140, 100, 1640, 660, t, 18, 778, '255, 226, 158');
      const titleA = easeOut(clamp(p / 0.22)) * (1 - clamp((p - 0.78) / 0.22));
      if (titleA > 0.01) {
        ctx.save(); ctx.globalAlpha = titleA;
        ctx.fillStyle = '#FAF2E3'; ctx.font = 'bold 46px "KaiTi", "Microsoft YaHei", serif'; ctx.textAlign = 'center';
        ctx.fillText('《作曲家》 · 孤独是个节拍 · 十二帧真实瞬间', 960, 912);
        ctx.restore();
      }
    }
  ];

  // =========================================================================
  // 置顶固定片头片尾信息、李荣浩铁粉隐藏梗 & 动态 lyrics.srt 字幕层（锁定底部 120px 安全区）
  // =========================================================================
  function drawArchivalTag(ctx, x, y, align, line1, line2, alpha, beatPulse) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = 'bold 16px Consolas, "Microsoft YaHei", sans-serif';
    const w1 = ctx.measureText(line1).width;
    ctx.font = '14px "Microsoft YaHei", Consolas, sans-serif';
    const w2 = line2 ? ctx.measureText(line2).width : 0;
    const boxW = Math.max(w1, w2) + 42;
    const boxH = line2 ? 56 : 36;
    const bx = align === 'right' ? x - boxW : x;
    ctx.fillStyle = 'rgba(14, 13, 18, 0.62)';
    ctx.strokeStyle = 'rgba(255, 218, 146, 0.38)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(bx, y, boxW, boxH, 8);
    ctx.fill();
    ctx.stroke();

    // Small 105 BPM amber indicator dot
    const dotX = align === 'right' ? bx + 16 : bx + 16;
    ctx.beginPath();
    ctx.arc(dotX, y + (line2 ? 19 : 18), 3.6 + (beatPulse || 0) * 1.8, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 212, 126, ${0.65 + (beatPulse || 0) * 0.35})`;
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#FCE8C0';
    ctx.font = 'bold 16px Consolas, "Microsoft YaHei", sans-serif';
    ctx.fillText(line1, bx + 28, y + 23);
    if (line2) {
      ctx.fillStyle = 'rgba(232, 216, 184, 0.84)';
      ctx.font = '14px "Microsoft YaHei", Consolas, sans-serif';
      ctx.fillText(line2, bx + 28, y + 44);
    }
    ctx.restore();
  }

  function drawFixedOverlays(ctx, t, beat) {
    const bp = beat ? beat.pulse : 0;

    // 1. 开场片名 + 铁粉梗彩蛋①「一个人就是一支队伍」全包演职员 + 105 BPM / 1985.07.11 胶片印记
    if (t >= 0.8 && t <= 7.8) {
      const a = Math.min(easeOut((t - 0.8) / 1.0), easeOut((7.8 - t) / 1.0));
      ctx.save(); ctx.globalAlpha = a;
      ctx.shadowColor = 'rgba(18, 12, 8, 0.68)'; ctx.shadowBlur = 18;
      ctx.fillStyle = '#FFF9EE'; ctx.font = 'bold 74px "KaiTi", "Microsoft YaHei", serif'; ctx.textAlign = 'left';
      ctx.fillText('作 曲 家', 120, 206);
      ctx.fillStyle = 'rgba(255, 224, 168, 0.94)'; ctx.font = 'bold 22px "Microsoft YaHei", sans-serif';
      ctx.fillText('词 / 曲 / 编曲 / 吉他 / 贝斯 / 和声 / 制作：李荣浩', 124, 252);
      ctx.fillStyle = 'rgba(238, 218, 182, 0.80)'; ctx.font = '16px Consolas, "Microsoft YaHei", sans-serif';
      ctx.fillText('ONE-MAN BAND · 「一个人就是一支队伍」 · 专辑《李荣浩》2014', 124, 282);
      ctx.strokeStyle = 'rgba(255, 212, 134, 0.85)'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(124, 298); ctx.lineTo(610, 298); ctx.stroke();
      ctx.restore();

      drawArchivalTag(ctx, W - 44, 40, 'right', '♩ = 105 BPM · 1985.07.11', 'ALBUM ARCHIVE · 《李荣浩》2014', a * 0.92, bp);
    }

    // 2. 铁粉梗彩蛋②：磁带特写段落（S11-S13）浮现 1985.07.11 生日与蚌埠初心磁带编码
    if (t >= 24.1 && t <= 29.9) {
      const a = Math.min(easeOut((t - 24.1) / 0.55), easeOut((29.9 - t) / 0.55));
      drawArchivalTag(ctx, W - 44, 40, 'right', 'TAPE NO. 1985.07.11 · ANHUI BENGBU', 'SIDE A · 《作曲家》 ORIGINAL DEMO', a * 0.90, bp);
    }

    // 3. 铁粉梗彩蛋③：摇滚桥段（S59）“一个人就是一支乐队”高燃演职员卡
    if (t >= 155.8 && t <= 158.8) {
      const a = Math.min(easeOut((t - 155.8) / 0.40), easeOut((158.8 - t) / 0.40));
      drawArchivalTag(ctx, 44, 40, 'left', 'ONE-MAN BAND · 一个人就是一支乐队', '主唱 / 吉他 / 贝斯 / 键盘 / 和声 / 混音：全是李荣浩', a * 0.92, bp);
    }

    // 4. 铁粉梗彩蛋④：破晓尾奏（S74-S76）经典老歌黑胶档案馆微彩蛋
    if (t >= 207.8 && t <= 222.0) {
      const a = Math.min(easeOut((t - 207.8) / 0.90), easeOut((222.0 - t) / 0.90));
      drawArchivalTag(ctx, W - 44, 40, 'right', 'VINYL ARCHIVE · 经典黑胶巡礼', '《模特》·《李白》·《老街》·《年少有为》·《乌梅子酱》·《黑马》', a * 0.88, bp);
    }

    const active = global.MVTimeline.getActiveLyric(_lyricCues, t);
    if (active && active.alpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = active.alpha;
      const sg = ctx.createLinearGradient(0, SAFE_Y, 0, H);
      sg.addColorStop(0, 'rgba(14, 12, 11, 0)');
      sg.addColorStop(0.32, 'rgba(14, 12, 11, 0.56)');
      sg.addColorStop(1, 'rgba(14, 12, 11, 0.72)');
      ctx.fillStyle = sg;
      ctx.fillRect(0, SAFE_Y, W, H - SAFE_Y);

      ctx.font = 'bold 46px "Microsoft YaHei", "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const tw = ctx.measureText(active.text).width;

      ctx.strokeStyle = 'rgba(255, 214, 134, 0.72)'; ctx.lineWidth = 2.5;
      const ly = 1026;
      const gap = tw * 0.5 + 24;
      ctx.beginPath();
      ctx.moveTo(W * 0.5 - gap - 36, ly); ctx.lineTo(W * 0.5 - gap, ly);
      ctx.moveTo(W * 0.5 + gap, ly); ctx.lineTo(W * 0.5 + gap + 36, ly);
      ctx.stroke();

      ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(18, 14, 12, 0.85)'; ctx.lineJoin = 'round';
      ctx.strokeText(active.text, W * 0.5, ly);
      ctx.fillStyle = '#FFF9EE';
      ctx.fillText(active.text, W * 0.5, ly);
      ctx.restore();
    }
  }

  // =========================================================================
  // 主帧渲染入口（支持电影级平滑转场 + 顶层固定字幕）
  // =========================================================================
  function renderShotDirect(ctx, shotIdx, tNorm, t, beat) {
    const fn = SHOT_RENDERERS[shotIdx];
    if (!fn) return;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
    fn(ctx, clamp(tNorm), t, beat);
    ctx.restore();
  }

  function renderAtTime(ctx, t, opts = {}) {
    const TL = global.MVTimeline;
    const cur = TL.findShotAt(t);
    const beat = TL.getBeatInfo(t);
    const transKind = cur.shot.transIn;

    let transDur = 0;
    if (cur.idx > 0) {
      if (transKind === 'F') transDur = (cur.shot.id === 'S74') ? 1.15 : 0.58;
      else if (transKind === 'B') transDur = 0.34;
      else if (transKind === 'D') transDur = 0.28;
    }

    if (transDur > 0 && cur.localT < transDur) {
      const tp = easeInOut(cur.localT / transDur);
      const prevIdx = cur.idx - 1;
      const { canvas: bufC, ctx: bufCtx } = getBuf();
      renderShotDirect(bufCtx, prevIdx, 1.0, t, beat);
      renderShotDirect(ctx, cur.idx, cur.tNorm, t, beat);

      if (transKind === 'F') {
        ctx.save(); ctx.globalAlpha = 1.0 - tp;
        ctx.drawImage(bufC, 0, 0);
        ctx.restore();
      } else if (transKind === 'B') {
        const wx = lerp(W + 60, -60, tp);
        ctx.save();
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(wx + 40, 0); ctx.lineTo(wx - 40, H); ctx.lineTo(0, H); ctx.closePath();
        ctx.clip(); ctx.drawImage(bufC, 0, 0); ctx.restore();
        drawCinematicSeam(ctx, wx + 40, 0, wx - 40, H);
      } else if (transKind === 'D') {
        if (cur.shot.id === 'S44') {
          if (tp < 0.5) ctx.drawImage(bufC, 0, 0);
          const fl = Math.sin(tp * Math.PI);
          ctx.fillStyle = `rgba(255, 246, 224, ${fl * 0.88})`; ctx.fillRect(0, 0, W, H);
        } else {
          const sx = lerp(-340, W + 340, tp);
          if (tp < 0.5) ctx.drawImage(bufC, 0, 0);
          ctx.fillStyle = '#141820';
          ctx.fillRect(sx - 240, 0, 480, H);
        }
      }
    } else {
      renderShotDirect(ctx, cur.idx, cur.tNorm, t, beat);
    }

    if (transKind === 'E' && cur.shot.id !== 'S33' && cur.localT < 0.16) {
      const fl = (1 - cur.localT / 0.16) * 0.28;
      ctx.fillStyle = `rgba(255, 242, 206, ${fl})`;
      ctx.fillRect(0, 0, W, H);
    }

    // 12 处真人实拍跨次元主镜段（6 处动漫×实拍双屏对照 + 6 处 35mm 暗房大画幅，置于置顶字幕下方绝不遮挡歌词！）
    for (let i = 0; i < EASTER_FEATURES.length; i++) {
      const ef = EASTER_FEATURES[i];
      if (t >= ef.start && t < ef.start + ef.dur) {
        drawRealPhotoFeature(ctx, ef, t - ef.start, t);
        break;
      }
    }

    if (!opts.hideSubtitles) drawFixedOverlays(ctx, t, beat);
  }

  function renderFrame(ctx, frameIdx, opts = {}) {
    const t = frameIdx / global.MVTimeline.FPS;
    renderAtTime(ctx, t, opts);
  }

  global.MVEngine = { renderAtTime, renderFrame, setLyricCues, W, H, SAFE_Y };
})(typeof window !== 'undefined' ? window : globalThis);
