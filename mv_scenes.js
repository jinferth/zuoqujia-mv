/**
 * ============================================================================
 * 《作曲家》MV 77 镜剧场版日系动漫分镜渲染引擎 — mv_scenes.js (v3.0)
 * ----------------------------------------------------------------------------
 * - 角色：100% 调用 character.js (v3.0) 的 26 组高颜值日系偶像立绘（5 套主角全收集 + 故人双时间线）
 * - 场景：融合剧场版日系动漫底图（雨夜创作室 / 破晓创作室 / 万人体育馆实景舞台）+
 *         电影级通透光影景深背景 + 混合画风⑤撕纸分屏与油画棒暖光层
 * - 逻辑画布：1920 × 1080（严格预留底部 120px 字幕安全区 y=960..1080）
 * ============================================================================
 */
(function (global) {
  'use strict';

  const W = 1920, H = 1080, SAFE_Y = 960;
  const INK = '#2B201B';

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const _pats = {};
  function getPattern(ctx, kind) {
    if (_pats[kind]) return _pats[kind];
    const c = document.createElement('canvas');
    c.width = 200; c.height = 200;
    const g = c.getContext('2d');
    const rnd = mulberry32(kind === 'news' ? 1051 : 2052);
    if (kind === 'news') {
      g.fillStyle = '#C9D2D9'; g.fillRect(0, 0, 200, 200);
      g.fillStyle = 'rgba(42, 56, 72, 0.11)';
      for (let y = 10; y < 196; y += 9) {
        g.fillRect(10, y, 76 - rnd() * 18, 2.2);
        g.fillRect(108, y, 72 - rnd() * 20, 2.2);
      }
    } else {
      g.clearRect(0, 0, 200, 200);
      g.fillStyle = 'rgba(28, 44, 62, 0.14)';
      for (let y = 4; y < 200; y += 8) {
        for (let x = 4; x < 200; x += 8) {
          g.beginPath(); g.arc(x + ((y / 8) % 2) * 4, y, 1.3, 0, Math.PI * 2); g.fill();
        }
      }
    }
    _pats[kind] = ctx.createPattern(c, 'repeat');
    return _pats[kind];
  }

  function drawCoverImg(ctx, key, zoom = 1.0, panX = 0, panY = 0) {
    const im = global.MVCharacter && global.MVCharacter.getAsset(key);
    if (!im) return false;
    ctx.save();
    ctx.translate(W * 0.5 + panX, H * 0.5 + panY);
    ctx.scale(zoom, zoom);
    ctx.drawImage(im, -W * 0.5, -H * 0.5, W, H);
    ctx.restore();
    return true;
  }

  function drawTornSeam(ctx, x1, y1, x2, y2, seed = 7, width = 24) {
    const rnd = mulberry32(seed);
    const steps = 28;
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    ctx.save();
    ctx.shadowColor = 'rgba(18, 14, 12, 0.36)'; ctx.shadowBlur = 16; ctx.shadowOffsetX = 4;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, jit = (rnd() - 0.5) * width;
      const px = x1 + dx * t + nx * (jit - width * 0.35);
      const py = y1 + dy * t + ny * (jit - width * 0.35);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    for (let i = steps; i >= 0; i--) {
      const t = i / steps, jit = (rnd() - 0.5) * width;
      ctx.lineTo(x1 + dx * t + nx * (jit + width * 0.55), y1 + dy * t + ny * (jit + width * 0.55));
    }
    ctx.closePath();
    ctx.fillStyle = '#FAF6EE'; ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(48, 36, 28, 0.35)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  }

  function drawWarmGlow(ctx, cx, cy, r, alpha = 0.45, col = '255, 206, 122') {
    const g = ctx.createRadialGradient(cx, cy, r * 0.04, cx, cy, r);
    g.addColorStop(0, `rgba(${col}, ${alpha})`);
    g.addColorStop(0.55, `rgba(${col}, ${alpha * 0.36})`);
    g.addColorStop(1, `rgba(${col}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  }

  function drawCrayonWaves(ctx, x0, y0, count, spread, seed = 11, color = 'rgba(255, 198, 102, 0.72)') {
    const rnd = mulberry32(seed);
    ctx.save();
    ctx.strokeStyle = color; ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      ctx.lineWidth = 4 + rnd() * 8;
      ctx.globalAlpha = 0.42 + rnd() * 0.45;
      const sy = y0 + (rnd() - 0.5) * spread * 0.65;
      const ex = x0 + spread * (0.45 + rnd() * 0.75);
      const ey = sy - 30 - rnd() * 140;
      ctx.beginPath();
      ctx.moveTo(x0, sy);
      ctx.bezierCurveTo(x0 + (ex - x0) * 0.35, sy - 55 + rnd() * 35, x0 + (ex - x0) * 0.7, ey + 45, ex, ey);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawRain(ctx, x, y, w, h, count = 90, seed = 42, color = 'rgba(198, 224, 245, 0.46)') {
    const rnd = mulberry32(seed);
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.strokeStyle = color; ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const rx = x + rnd() * (w + 120), ry = y + rnd() * h, rl = 38 + rnd() * 64;
      ctx.lineWidth = 1.4 + rnd() * 1.4;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - rl * 0.25, ry + rl); ctx.stroke();
    }
    ctx.restore();
  }

  function drawBokeh(ctx, x, y, w, h, count = 42, seed = 99, col = '255, 224, 152') {
    const rnd = mulberry32(seed);
    ctx.save();
    for (let i = 0; i < count; i++) {
      const r = 6 + rnd() * 26;
      const cx = x + rnd() * w, cy = y + rnd() * h;
      const g = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
      g.addColorStop(0, `rgba(${col}, ${0.35 + rnd() * 0.35})`);
      g.addColorStop(1, `rgba(${col}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawConfetti(ctx, seed = 711, count = 110) {
    const rnd = mulberry32(seed);
    for (let i = 0; i < count; i++) {
      ctx.save();
      ctx.translate(rnd() * W, rnd() * 940);
      ctx.rotate(rnd() * 6.28);
      ctx.fillStyle = i % 3 === 0 ? '#FFF0BA' : (i % 3 === 1 ? '#F2B84B' : '#BCE2FF');
      ctx.globalAlpha = 0.72 + rnd() * 0.28;
      ctx.fillRect(-8, -4, 16, 8);
      ctx.restore();
    }
  }

  // Refined close-up props (ECU shots)
  function drawMetronomeProp(ctx, x, y, s = 1, angle = 0.34, showWave = true) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(24, 16, 10, 0.28)';
    ctx.beginPath(); ctx.ellipse(0, 6, 46, 11, 0, 0, Math.PI * 2); ctx.fill();
    const wg = ctx.createLinearGradient(-40, 0, 40, 0);
    wg.addColorStop(0, '#62381E'); wg.addColorStop(0.5, '#8F5733'); wg.addColorStop(1, '#58311A');
    ctx.fillStyle = wg; ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(-16, -126); ctx.lineTo(16, -126); ctx.lineTo(40, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#EFE1C6';
    ctx.beginPath(); ctx.moveTo(-21, -16); ctx.lineTo(-10, -110); ctx.lineTo(10, -110); ctx.lineTo(21, -16); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#735741'; ctx.lineWidth = 1.4;
    for (let ty = -98; ty <= -28; ty += 12) { ctx.beginPath(); ctx.moveTo(-7, ty); ctx.lineTo(7, ty); ctx.stroke(); }
    ctx.fillStyle = '#4B2A16'; ctx.fillRect(-44, -14, 88, 14); ctx.strokeRect(-44, -14, 88, 14);
    ctx.save(); ctx.translate(0, -18); ctx.rotate(angle);
    ctx.strokeStyle = '#363A40'; ctx.lineWidth = 4.0;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -104); ctx.stroke();
    ctx.fillStyle = '#E0AE54'; ctx.strokeStyle = INK; ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.moveTo(-10, -68); ctx.lineTo(10, -68); ctx.lineTo(7, -86); ctx.lineTo(-7, -86); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (showWave) {
      ctx.strokeStyle = 'rgba(255, 206, 112, 0.78)'; ctx.lineWidth = 3.0;
      ctx.beginPath(); ctx.arc(0, -82, 24, -Math.PI * 0.85, -Math.PI * 0.15); ctx.stroke();
    }
    ctx.restore(); ctx.restore();
  }

  function drawCassetteProp(ctx, x, y, s = 1, rot = 0, label = '1985 · 平凡的歌') {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
    ctx.shadowColor = 'rgba(18, 12, 8, 0.35)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#352F2C'; ctx.strokeStyle = INK; ctx.lineWidth = 3.0;
    ctx.beginPath(); ctx.roundRect(-78, -48, 156, 96, 6); ctx.fill(); ctx.stroke();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#F7E7C8'; ctx.fillRect(-66, -36, 132, 54);
    ctx.fillStyle = '#D95D34'; ctx.fillRect(-66, -36, 132, 14);
    ctx.fillStyle = '#2A1D17'; ctx.font = 'bold 14px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(label, 0, -9);
    ctx.fillStyle = '#201C1B'; ctx.fillRect(-44, -2, 88, 22);
    [-24, 24].forEach(rx => {
      ctx.fillStyle = '#F0EAE0'; ctx.beginPath(); ctx.arc(rx, 9, 8.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#201C1B'; ctx.beginPath(); ctx.arc(rx, 9, 3.2, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = '#26211F';
    ctx.beginPath(); ctx.moveTo(-48, 48); ctx.lineTo(-38, 28); ctx.lineTo(38, 28); ctx.lineTo(48, 48); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawMugProp(ctx, x, y, s = 1, hot = true) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(24, 16, 10, 0.25)'; ctx.beginPath(); ctx.ellipse(0, 4, 24, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.arc(20, -20, 11, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke();
    ctx.fillStyle = '#D19366'; ctx.fillRect(-19, -40, 38, 40); ctx.strokeRect(-19, -40, 38, 40);
    ctx.fillStyle = '#4B2F22'; ctx.beginPath(); ctx.ellipse(0, -40, 19, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (hot) {
      ctx.strokeStyle = 'rgba(255, 246, 230, 0.55)'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
      [-9, 0, 9].forEach(ox => {
        ctx.beginPath(); ctx.moveTo(ox, -48); ctx.bezierCurveTo(ox - 10, -76, ox + 10, -104, ox, -132); ctx.stroke();
      });
    }
    ctx.restore();
  }

  function drawMiniBear(ctx, x, y, s = 1) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(24,16,10,0.22)'; ctx.beginPath(); ctx.ellipse(0, 4, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4B6A94'; ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(0, -24, 21, 25, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#F9F6F0';
    ctx.beginPath(); ctx.arc(0, -56, 21, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(-17, -72, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(17, -72, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#DF2922';
    ctx.beginPath(); ctx.moveTo(-19, -66); ctx.quadraticCurveTo(0, -84, 19, -66); ctx.quadraticCurveTo(0, -58, -19, -66); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(-7, -54, 2.2, 0, Math.PI * 2); ctx.arc(7, -54, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -48, 4.0, 2.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // =========================================================================
  // 1. 剧场版日系动漫背景引擎（3 张原画底图 + 电影级光影调色 + 精致二次元辅助场景）
  // =========================================================================
  function bgStudio(ctx, opts = {}) {
    const key = opts.dawn ? 'bg_studio_dawn' : 'bg_studio_rain';
    drawCoverImg(ctx, key, opts.zoom || 1.0, opts.panX || 0, opts.panY || 0);
    if (!opts.dawn && !opts.noRain) drawRain(ctx, 80, 40, 860, 740, 75, opts.rainSeed || 17);
    if (opts.tornSeam) drawTornSeam(ctx, W * 0.54, 0, W * 0.51, H, 19, 18);
    drawBokeh(ctx, 960, 120, 880, 680, 24, opts.dawn ? 77 : 21);
  }

  function bgStage(ctx, opts = {}) {
    const mode = opts.mode || 'rock_full';
    drawCoverImg(ctx, 'bg_concert_stage', opts.zoom || 1.0, opts.panX || 0, opts.panY || 0);

    if (mode === 'blackout_spot') {
      // Dramatic dark piano breakdown with single cool-white center pin-spot + warm grand piano glow
      ctx.fillStyle = 'rgba(8, 12, 18, 0.78)';
      ctx.fillRect(0, 0, W, H);
      const sp = ctx.createLinearGradient(960, 80, 960, 880);
      sp.addColorStop(0, 'rgba(225, 242, 255, 0.44)');
      sp.addColorStop(1, 'rgba(210, 232, 252, 0.03)');
      ctx.fillStyle = sp;
      ctx.beginPath(); ctx.moveTo(910, 80); ctx.lineTo(1010, 80); ctx.lineTo(1190, 900); ctx.lineTo(730, 900); ctx.closePath(); ctx.fill();
      drawWarmGlow(ctx, 1300, 610, 240, 0.35, '255, 214, 142'); // faint grand piano glow
    } else if (mode === 'cool_solo') {
      ctx.fillStyle = 'rgba(18, 42, 68, 0.48)';
      ctx.fillRect(0, 0, W, H);
      drawWarmGlow(ctx, 960, 460, 480, 0.22, '168, 214, 250');
    } else if (mode === 'storm_peel') {
      // Bridge rock climax: crimson/gold oil-pastel storm + peeling newspaper collage shards!
      ctx.fillStyle = 'rgba(24, 14, 16, 0.38)'; ctx.fillRect(0, 0, W, H);
      drawCrayonWaves(ctx, 220, 520, 20, 1480, 88, 'rgba(235, 72, 54, 0.62)');
      drawCrayonWaves(ctx, 320, 440, 14, 1280, 91, 'rgba(255, 198, 92, 0.56)');
      const rnd = mulberry32(59);
      for (let i = 0; i < 24; i++) {
        ctx.save();
        ctx.translate(160 + rnd() * 1600, 120 + rnd() * 620);
        ctx.rotate((rnd() - 0.5) * 1.5);
        ctx.fillStyle = i % 2 === 0 ? '#F2E7D3' : '#C6D2DC';
        ctx.globalAlpha = 0.82;
        ctx.fillRect(-38, -22, 76, 44);
        ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.strokeRect(-38, -22, 76, 44);
        ctx.restore();
      }
    } else if (mode === 'climax_gold') {
      drawWarmGlow(ctx, 960, 420, 760, 0.32, '255, 214, 122');
      drawConfetti(ctx, opts.confettiSeed || 711, 115);
    }

    if (opts.ledMetronome) {
      drawMetronomeProp(ctx, 960, 595, 2.75, 0.34, true);
      ctx.strokeStyle = 'rgba(255, 222, 140, 0.62)'; ctx.lineWidth = 5;
      [180, 270, 360].forEach(r => { ctx.beginPath(); ctx.arc(960, 390, r, 0, Math.PI * 2); ctx.stroke(); });
    }
    if (opts.confetti && mode !== 'climax_gold') drawConfetti(ctx, 722, 75);
  }

  function bgRehearsal(ctx, opts = {}) {
    // Atmospheric anime rehearsal room (soft gradients + framed vintage clippings + warm overhead pool)
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#B9C4CE'); bg.addColorStop(0.7, '#D4C9B8'); bg.addColorStop(1, '#6C5341');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalAlpha = 0.32; ctx.fillStyle = getPattern(ctx, 'news'); ctx.fillRect(0, 0, W, 760); ctx.restore();
    drawWarmGlow(ctx, 960, 240, 760, opts.warm ? 0.52 : 0.25, '255, 212, 134');
    // Subtle anime wall frames
    [[160, 140, 190, 240], [400, 175, 160, 200], [1340, 130, 200, 245], [1590, 180, 165, 205]].forEach(([x, y, w, h], i) => {
      ctx.save();
      ctx.shadowColor = 'rgba(30,22,16,0.18)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5;
      ctx.fillStyle = i % 2 === 0 ? '#F6ECD8' : '#E2E8EE'; ctx.fillRect(x, y, w, h);
      ctx.restore();
      ctx.strokeStyle = '#534338'; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, h);
    });
    // Floor
    const fg = ctx.createLinearGradient(0, 760, 0, H);
    fg.addColorStop(0, '#785B46'); fg.addColorStop(1, '#4C3729');
    ctx.fillStyle = fg; ctx.fillRect(0, 760, W, H - 760);
    if (!opts.hideTable) {
      ctx.save();
      ctx.shadowColor = 'rgba(20,14,10,0.3)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 8;
      ctx.fillStyle = '#73482D'; ctx.fillRect(460, 680, 1000, 30);
      ctx.restore();
      ctx.fillStyle = '#5A3620'; ctx.fillRect(510, 710, 24, 210); ctx.fillRect(1386, 710, 24, 210);
      [['#3A5470', '和声规范'], ['#6D3E37', '音乐理论'], ['#486250', '五线谱']].forEach(([c, t], idx) => {
        const by = 646 - idx * 34;
        ctx.fillStyle = c; ctx.fillRect(540 + idx * 8, by, 190, 34);
        ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(540 + idx * 8, by, 190, 34);
        ctx.fillStyle = '#F7EFE0'; ctx.font = 'bold 17px "Microsoft YaHei"'; ctx.textAlign = 'center';
        ctx.fillText(t, 635 + idx * 8, by + 23);
      });
      drawMetronomeProp(ctx, 1340, 680, 0.85, 0.28, false);
    }
  }

  function bgCity(ctx, opts = {}) {
    const mode = opts.mode || 'street';
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#1D2F42'); g.addColorStop(0.58, '#3B5670'); g.addColorStop(1, '#1C2733');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalAlpha = 0.25; ctx.fillStyle = getPattern(ctx, 'halftone'); ctx.fillRect(0, 0, W, H); ctx.restore();
    // Luminous anime distant city bokeh & window lights
    drawBokeh(ctx, 60, 120, 1800, 560, 36, 317, '255, 206, 122');
    drawBokeh(ctx, 100, 80, 1720, 480, 26, 319, '142, 198, 242');

    if (mode === 'corridor') {
      ctx.strokeStyle = 'rgba(218, 236, 250, 0.32)'; ctx.lineWidth = 3;
      for (let x = 140; x < W; x += 240) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 790); ctx.stroke(); }
      const fg = ctx.createLinearGradient(0, 790, 0, H);
      fg.addColorStop(0, '#2B3E50'); fg.addColorStop(1, '#18222C');
      ctx.fillStyle = fg; ctx.fillRect(0, 790, W, H - 790);
    } else if (mode === 'footbridge') {
      for (let i = 0; i < 6; i++) {
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 198, 102, 0.52)' : 'rgba(242, 118, 82, 0.42)';
        ctx.lineWidth = 10 + (i % 3) * 4;
        ctx.beginPath(); ctx.moveTo(0, 700 + i * 38); ctx.lineTo(W, 660 + i * 38); ctx.stroke();
      }
      ctx.fillStyle = '#2B3846'; ctx.fillRect(0, 620, W, 22);
      for (let rx = 80; rx < W; rx += 130) ctx.fillRect(rx, 642, 12, 230);
      ctx.fillStyle = '#202A34'; ctx.fillRect(0, 860, W, 220);
      drawRain(ctx, 0, 0, W, 940, 120, 53);
    } else {
      // Wet city sidewalk + warm amber streetlamps
      ctx.fillStyle = 'rgba(22, 32, 44, 0.55)'; ctx.fillRect(0, 200, W, 590);
      [200, 580, 1020, 1440].forEach((px, i) => {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(240, 226, 202, 0.85)' : 'rgba(208, 222, 234, 0.82)';
        ctx.fillRect(px, 280 + (i % 2) * 30, 175, 230);
      });
      const fg = ctx.createLinearGradient(0, 790, 0, H);
      fg.addColorStop(0, '#2A3644'); fg.addColorStop(1, '#161D26');
      ctx.fillStyle = fg; ctx.fillRect(0, 790, W, H - 790);
      drawWarmGlow(ctx, 1520, 240, 480, 0.48, '255, 206, 118');
      if (opts.rain) drawRain(ctx, 0, 0, W, 940, 100, 22);
    }
  }

  function bgBackstage(ctx, opts = {}) {
    if (opts.mode === 'dressing') {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#3C2D25'); g.addColorStop(1, '#241A15');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      drawWarmGlow(ctx, 960, 420, 680, 0.48, '255, 206, 126');
      drawBokeh(ctx, 140, 80, 1640, 680, 34, 441, '255, 222, 146');
      // Soft leather sofa silhouette behind protagonist
      ctx.fillStyle = '#5C3A2B'; ctx.fillRect(580, 620, 960, 320);
    } else {
      ctx.fillStyle = '#1B222A'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(130, 152, 176, 0.35)'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(740, 220); ctx.moveTo(W, 0); ctx.lineTo(1180, 220);
      ctx.moveTo(0, 960); ctx.lineTo(740, 780); ctx.moveTo(W, 960); ctx.lineTo(1180, 780);
      ctx.stroke();
      drawWarmGlow(ctx, 960, 480, 620, 0.85, '255, 226, 154');
      ctx.fillStyle = '#FFF7DE'; ctx.fillRect(740, 220, 440, 560);
    }
  }

  function drawPasserby(ctx, yBack, yFront, count = 5, seed = 44, umbrella = false) {
    const rnd = mulberry32(seed);
    for (let row = 0; row < 2; row++) {
      const y = row === 0 ? yBack : yFront;
      const sc = row === 0 ? 0.72 : 1.02;
      ctx.fillStyle = row === 0 ? 'rgba(26, 38, 52, 0.56)' : 'rgba(18, 26, 36, 0.82)';
      for (let i = 0; i < count; i++) {
        const px = 160 + i * (1620 / count) + (row * 140) + (rnd() - 0.5) * 80;
        ctx.save(); ctx.translate(px, y); ctx.scale(sc, sc);
        ctx.fillRect(-18, -140, 14, 140); ctx.fillRect(6, -140, 14, 140);
        ctx.beginPath(); ctx.roundRect(-32, -295, 64, 168, 16); ctx.fill();
        ctx.beginPath(); ctx.arc(0, -324, 22, 0, Math.PI * 2); ctx.fill();
        if (umbrella && (i + row) % 2 === 0) {
          ctx.fillStyle = row === 0 ? '#395066' : '#243546';
          ctx.beginPath(); ctx.arc(14, -368, 72, Math.PI, 0); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      }
    }
  }

  function drawChar(ctx, opts) { if (global.MVCharacter) global.MVCharacter.drawCharacter(ctx, opts); }
  function drawHeadShot(ctx, opts) { if (global.MVCharacter) global.MVCharacter.drawPortrait(ctx, opts); }

  function drawSplitScreen(ctx, leftFn, rightFn, xTop = 980, xBot = 900, seed = 13) {
    ctx.save(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(xTop, 0); ctx.lineTo(xBot, H); ctx.lineTo(0, H); ctx.closePath(); ctx.clip(); leftFn(ctx); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.moveTo(xTop, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H); ctx.lineTo(xBot, H); ctx.closePath(); ctx.clip(); rightFn(ctx); ctx.restore();
    drawTornSeam(ctx, xTop, 0, xBot, H, seed, 26);
  }

  // =========================================================================
  // 2. 全片 77 镜分镜渲染（全面启用 26 组日系原画立绘 + 5 套主角全收集！）
  // =========================================================================
  const SHOTS = [
    // ==================== 幕一：前奏 (S01-S04) ====================
    {
      id: 'S01', start: '00:00.0', end: '00:02.7', act: '幕一·前奏', shotType: 'WS 全景', trans: '开场定场',
      singer: '器乐前奏', lyric: '（雨夜蓝调创作室定场 · 剧场版日系动漫+混合媒介）',
      render(ctx) {
        bgStudio(ctx, { rainSeed: 11, tornSeam: true });
        drawChar(ctx, { id: 'li_ronghao', outfit: 'casual_polo', x: 1210, y: 940, scale: 2.38, facing: 'right', pose: 'sit_desk_write', lighting: 'warm_desk' });
      }
    },
    {
      id: 'S02', start: '00:02.7', end: '00:05.0', act: '幕一·前奏', shotType: 'ECU 极微距', trans: 'A·顺推',
      singer: '器乐前奏', lyric: '（彩蛋①木质节拍器105BPM摆动 + 彩蛋⑤小白熊）',
      render(ctx) {
        bgStudio(ctx, { zoom: 2.3, panX: -520, panY: -220, noRain: true });
        ctx.fillStyle = 'rgba(42, 26, 16, 0.35)'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#6B4229'; ctx.fillRect(0, 745, W, 335);
        drawWarmGlow(ctx, 1180, 320, 680, 0.55, '255, 206, 116');
        drawMiniBear(ctx, 1460, 780, 2.35);
        drawMugProp(ctx, 1690, 800, 2.05, true);
        drawMetronomeProp(ctx, 880, 865, 4.15, 0.34, true);
        drawBokeh(ctx, 260, 120, 1400, 620, 32, 22);
      }
    },
    {
      id: 'S03', start: '00:05.0', end: '00:07.3', act: '幕一·前奏', shotType: 'MCU 伏案写歌', trans: 'C·节拍顺接',
      singer: '器乐前奏', lyric: '（伏案写歌特写 · 铅笔尖物理贴纸）',
      render(ctx) {
        bgStudio(ctx, { zoom: 1.45, panX: -220, panY: -80, rainSeed: 33 });
        drawChar(ctx, { id: 'li_ronghao', outfit: 'casual_polo', x: 1080, y: 970, scale: 3.35, facing: 'left', pose: 'sit_desk_write', lighting: 'warm_desk' });
      }
    },
    {
      id: 'S04', start: '00:07.3', end: '00:09.6', act: '幕一·前奏', shotType: 'MS 门廊', trans: 'A·门铃视线',
      singer: '器乐前奏', lyric: '（右后玻璃门推开 · 剪了长发的故人登场）',
      render(ctx) {
        bgStudio(ctx, { zoom: 1.2, panX: 280, panY: 20, rainSeed: 44 });
        ctx.fillStyle = 'rgba(26, 36, 48, 0.32)'; ctx.fillRect(0, 0, W, H);
        drawChar(ctx, { id: 'old_friend', outfit: 'present', x: 960, y: 940, scale: 3.3, facing: 'front', lighting: 'cold_city' });
      }
    },

    // ==================== 幕二：主歌 1 (S05-S19) ====================
    {
      id: 'S05', start: '00:09.6', end: '00:11.9', act: '幕二·主歌1', shotType: 'MCU 3/4抬眼', trans: 'A·180°正反打',
      singer: '李荣浩(独唱)', lyric: '又很久没见',
      render(ctx) {
        bgStudio(ctx, { zoom: 1.35, panX: -120, panY: -40, rainSeed: 55 });
        drawChar(ctx, { id: 'li_ronghao', outfit: 'casual_polo', x: 920, y: 1290, scale: 4.5, facing: 'right', lighting: 'warm_desk' });
      }
    },
    {
      id: 'S06', start: '00:11.9', end: '00:13.8', act: '幕二·主歌1', shotType: 'Split 撕纸分屏', trans: 'B·撕纸斜缝',
      singer: '李荣浩(独唱)', lyric: '你剪了长发',
      render(ctx) {
        drawSplitScreen(ctx,
          (c) => {
            bgStudio(c, { zoom: 1.3, panX: 300, rainSeed: 61 });
            c.fillStyle = 'rgba(34, 52, 72, 0.36)'; c.fillRect(0, 0, 1080, H);
            drawChar(c, { id: 'old_friend', outfit: 'present', x: 510, y: 1180, scale: 4.15, facing: 'left', lighting: 'cold_city' });
          },
          (c) => {
            bgStudio(c, { dawn: true, zoom: 1.25, panX: -240, noRain: true });
            drawWarmGlow(c, 1420, 380, 560, 0.45, '255, 212, 132');
            drawChar(c, { id: 'old_friend', outfit: 'past', x: 1420, y: 1180, scale: 4.15, facing: 'right', pose: 'turn_look_back', lighting: 'warm_desk' });
          }, 1020, 900, 66
        );
      }
    },
    {
      id: 'S07', start: '00:13.8', end: '00:16.4', act: '幕二·主歌1', shotType: 'MS 双人对坐', trans: 'B·分屏合拢',
      singer: '李荣浩(独唱)', lyric: '谈怎么说话 谈怎么启发',
      render(ctx) {
        bgStudio(ctx, { rainSeed: 77 });
        drawChar(ctx, { id: 'li_ronghao', outfit: 'casual_polo', x: 640, y: 935, scale: 3.1, facing: 'right', lighting: 'warm_desk' });
        drawChar(ctx, { id: 'old_friend', outfit: 'present', x: 1280, y: 935, scale: 3.1, facing: 'left', lighting: 'cold_city' });
      }
    },
    {
      id: 'S08', start: '00:16.4', end: '00:18.7', act: '幕二·主歌1', shotType: 'CU 克制凝视', trans: 'A·轴线切过肩',
      singer: '李荣浩(独唱)', lyric: '（克制沉默 · 垂眸欲言又止）',
      render(ctx) {
        bgStudio(ctx, { zoom: 1.6, panX: -160, rainSeed: 88 });
        drawChar(ctx, { id: 'li_ronghao', outfit: 'casual_polo', x: 760, y: 1510, scale: 5.4, facing: 'right', lighting: 'warm_desk' });
        // Soft OTS foreground silhouette of old_friend's camel coat on right
        ctx.fillStyle = 'rgba(148, 120, 90, 0.85)';
        ctx.beginPath(); ctx.ellipse(1760, 880, 320, 420, -0.15, 0, Math.PI * 2); ctx.fill();
      }
    },
    {
      id: 'S09', start: '00:18.7', end: '00:21.0', act: '幕二·主歌1', shotType: 'ECU 俯拍涂改', trans: 'A·视线主观',
      singer: '李荣浩(独唱)', lyric: '怕歌词写的肉麻',
      render(ctx) {
        ctx.fillStyle = '#5C3A24'; ctx.fillRect(0, 0, W, H);
        drawWarmGlow(ctx, 1300, 220, 680, 0.48, '255, 206, 118');
        ctx.fillStyle = '#FAF3E4'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
        ctx.fillRect(420, 110, 1080, 790); ctx.strokeRect(420, 110, 1080, 790);
        ctx.strokeStyle = 'rgba(72, 92, 118, 0.25)'; ctx.lineWidth = 2;
        for (let y = 210; y < 860; y += 64) { ctx.beginPath(); ctx.moveTo(470, y); ctx.lineTo(1450, y); ctx.stroke(); }
        ctx.fillStyle = '#3B302A'; ctx.font = '46px "KaiTi", serif'; ctx.textAlign = 'left';
        ctx.fillText('最深情的告白写给...', 530, 390);
        ctx.fillText('永远不会改变的誓言', 530, 495);
        ctx.strokeStyle = '#2B201B'; ctx.lineWidth = 10; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(510, 380); ctx.lineTo(1160, 372); ctx.moveTo(510, 488); ctx.lineTo(1110, 478); ctx.stroke();
        ctx.save(); ctx.translate(1150, 478);
        ctx.fillStyle = '#A3AAAF'; ctx.strokeStyle = '#3C4249'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(220, 180); ctx.lineTo(680, 520); ctx.lineTo(520, 660); ctx.lineTo(110, 280); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#F3D2BA'; ctx.strokeStyle = '#5C3429';
        ctx.beginPath(); ctx.ellipse(150, 175, 92, 58, 0.55, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#D9A441'; ctx.lineWidth = 20;
        ctx.beginPath(); ctx.moveTo(18, 12); ctx.lineTo(290, 220); ctx.stroke();
        ctx.fillStyle = '#241B17'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(28, 8); ctx.lineTo(16, 26); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    },
    {
      id: 'S10', start: '00:21.0', end: '00:23.9', act: '幕二·主歌1', shotType: 'MS 揉稿投篓', trans: 'A·动作惯性',
      singer: '李荣浩(独唱)', lyric: '怕浮夸',
      render(ctx) {
        bgStudio(ctx, { rainSeed: 101 });
        drawChar(ctx, { id: 'li_ronghao', outfit: 'casual_polo', x: 980, y: 930, scale: 2.95, facing: 'right', pose: 'sit_desk_write', lighting: 'warm_desk' });
        ctx.strokeStyle = 'rgba(255, 232, 182, 0.65)'; ctx.lineWidth = 4; ctx.setLineDash([12, 12]);
        ctx.beginPath(); ctx.moveTo(1120, 530); ctx.quadraticCurveTo(1380, 320, 1615, 795); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = '#FAF3E4'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(1380, 440, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    },
    {
      id: 'S11', start: '00:23.9', end: '00:25.6', act: '幕二·主歌1', shotType: 'ECU 信物', trans: 'A·回身取物',
      singer: '器乐过渡', lyric: '（取出手写“1985·平凡的歌”老磁带 · 彩蛋②）',
      render(ctx) {
        ctx.fillStyle = '#5E3B24'; ctx.fillRect(0, 0, W, H);
        drawWarmGlow(ctx, 960, 440, 620, 0.58, '255, 206, 118');
        ctx.fillStyle = '#402617'; ctx.fillRect(360, 560, 1200, 340);
        ctx.fillStyle = '#A3AAAF'; ctx.strokeStyle = '#3C4249'; ctx.lineWidth = 4;
        ctx.fillRect(0, 460, 540, 150); ctx.strokeRect(0, 460, 540, 150);
        ctx.fillStyle = '#F3D2BA'; ctx.strokeStyle = '#5C3429';
        ctx.beginPath(); ctx.ellipse(575, 535, 74, 50, -0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        drawCassetteProp(ctx, 960, 455, 3.35, -0.06, '1985 · 平凡的歌');
        drawBokeh(ctx, 420, 120, 1080, 620, 28, 111);
      }
    },
    {
      id: 'S12', start: '00:25.6', end: '00:27.7', act: '幕二·主歌1', shotType: 'ECU 装带', trans: 'A·持物递进',
      singer: '器乐过渡', lyric: '（装入80年代卡带机 · 按下PLAY红灯亮）',
      render(ctx) {
        ctx.fillStyle = '#5E3B24'; ctx.fillRect(0, 0, W, H);
        drawWarmGlow(ctx, 1340, 260, 600, 0.52, '255, 204, 112');
        ctx.fillStyle = '#383B40'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.roundRect(280, 210, 1360, 620, 24); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#22252A'; ctx.beginPath(); ctx.arc(1340, 520, 210, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillRect(380, 310, 540, 340); ctx.strokeRect(380, 310, 540, 340);
        drawCassetteProp(ctx, 650, 480, 2.8, 0, '1985 · 平凡的歌');
        [420, 520, 620, 720, 820].forEach((bx, i) => {
          ctx.fillStyle = i === 1 ? '#D63E32' : '#7E848C';
          ctx.fillRect(bx, i === 1 ? 185 : 165, 84, 48); ctx.strokeRect(bx, i === 1 ? 185 : 165, 84, 48);
        });
        drawWarmGlow(ctx, 985, 360, 72, 0.85, '255, 92, 68');
        ctx.fillStyle = '#FF5240'; ctx.beginPath(); ctx.arc(985, 360, 14, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#A3AAAF'; ctx.fillRect(210, 0, 210, 140);
        ctx.fillStyle = '#F3D2BA'; ctx.beginPath(); ctx.ellipse(475, 138, 90, 54, 0.35, 0, Math.PI * 2); ctx.fill();
      }
    },
    {
      id: 'S13', start: '00:27.7', end: '00:30.2', act: '幕二·主歌1', shotType: 'ECU 齿轮', trans: 'A·按键触发',
      singer: '李荣浩(独唱)', lyric: '放一盘磁带 七八十年代',
      render(ctx) {
        ctx.fillStyle = '#26282D'; ctx.fillRect(0, 0, W, H);
        drawCassetteProp(ctx, 840, 500, 6.2, 0, '1985 · 平凡的歌');
        ctx.strokeStyle = '#FFD27A'; ctx.lineWidth = 8;
        [692, 988].forEach(rx => {
          ctx.beginPath(); ctx.arc(rx, 556, 78, 0.4, 2.2); ctx.stroke();
          ctx.beginPath(); ctx.arc(rx, 556, 78, 3.5, 5.3); ctx.stroke();
        });
        drawCrayonWaves(ctx, 1180, 560, 14, 720, 133, 'rgba(255, 194, 92, 0.78)');
      }
    },
    {
      id: 'S14', start: '00:30.2', end: '00:31.9', act: '幕二·主歌1', shotType: 'PiP 窗画中画', trans: 'B·音浪牵引',
      singer: '李荣浩(独唱)', lyric: '（七八十年代尾韵 · 旧街漫步回忆）',
      render(ctx) {
        bgStudio(ctx, { zoom: 1.65, panX: 380, panY: 80, rainSeed: 144 });
        ctx.fillStyle = 'rgba(26, 42, 58, 0.35)'; ctx.fillRect(0, 0, W, H);
        ctx.save(); ctx.shadowColor = 'rgba(18,14,12,0.45)'; ctx.shadowBlur = 24;
        ctx.fillStyle = '#FAF4E8'; ctx.fillRect(360, 110, 1200, 748); ctx.restore();
        ctx.save(); ctx.beginPath(); ctx.rect(386, 136, 1148, 696); ctx.clip();
        const sg = ctx.createLinearGradient(0, 136, 0, 832);
        sg.addColorStop(0, '#E8B67A'); sg.addColorStop(1, '#BD8456');
        ctx.fillStyle = sg; ctx.fillRect(386, 136, 1148, 696);
        drawBokeh(ctx, 420, 160, 1080, 520, 28, 145);
        ctx.fillStyle = '#876449'; ctx.fillRect(386, 715, 1148, 120);
        drawChar(ctx, { id: 'li_ronghao', outfit: 'casual_polo', x: 820, y: 805, scale: 2.55, facing: 'right', pose: 'walk', lighting: 'warm_desk' });
        drawChar(ctx, { id: 'old_friend', outfit: 'past', x: 1110, y: 805, scale: 2.55, facing: 'right', pose: 'turn_look_back', lighting: 'warm_desk' });
        ctx.restore();
      }
    },
    {
      id: 'S15', start: '00:31.9', end: '00:34.7', act: '幕二·主歌1', shotType: 'MCU 悲伤倾听', trans: 'B·画中画收拢',
      singer: '李荣浩(独唱)', lyric: '才听了一半 就悲伤起来',
      render(ctx) {
        bgStudio(ctx, { zoom: 1.5, panX: -140, rainSeed: 155 });
        ctx.fillStyle = 'rgba(24, 34, 46, 0.25)'; ctx.fillRect(0, 0, W, H);
        drawHeadShot(ctx, { expression: 'sad', x: 960, y: 605, height: 860, lighting: 'warm_desk' });
      }
    },
    {
      id: 'S16', start: '00:34.7', end: '00:37.0', act: '幕二·主歌1', shotType: 'MS 侧颜望窗', trans: 'A·横移对望',
      singer: '李荣浩(独唱)', lyric: '（悲伤余韵 · 雕塑侧颜隔窗怅惘）',
      render(ctx) {
        bgStudio(ctx, { zoom: 1.25, panX: 180, rainSeed: 166 });
        drawChar(ctx, { id: 'old_friend', outfit: 'present', x: 1220, y: 945, scale: 3.25, facing: 'left', strictSide: true, lighting: 'cold_city' });
      }
    },
    {
      id: 'S17', start: '00:37.0', end: '00:39.9', act: '幕二·主歌1', shotType: 'CU 深情睁眼', trans: 'A·雨滴切睁眼',
      singer: '李荣浩(独唱)', lyric: '每一句里的感慨',
      render(ctx) {
        bgStudio(ctx, { zoom: 1.8, panX: -60, noRain: true });
        drawCrayonWaves(ctx, 420, 560, 10, 1020, 177, 'rgba(255, 206, 110, 0.65)');
        drawHeadShot(ctx, { expression: 'singing', x: 960, y: 605, height: 860, lighting: 'warm_desk' });
      }
    },
    {
      id: 'S18', start: '00:39.9', end: '00:42.2', act: '幕二·主歌1', shotType: 'MLS 秋千', trans: 'B·暖缝撕开',
      singer: '李荣浩(独唱)', lyric: '都是现在（彩蛋④图5藤蔓木秋千！）',
      render(ctx) {
        ctx.fillStyle = '#1E2C3A'; ctx.fillRect(0, 0, W, H);
        drawBokeh(ctx, 140, 80, 1640, 780, 42, 188, '158, 208, 245');
        drawWarmGlow(ctx, 960, 460, 540, 0.58, '255, 212, 126');
        // Dark steel truss frame behind swing (exact Photo 5 atmosphere)
        ctx.strokeStyle = 'rgba(18, 24, 30, 0.82)'; ctx.lineWidth = 14;
        ctx.strokeRect(560, 0, 800, 880);
        for (let y = 70; y < 780; y += 110) {
          ctx.beginPath(); ctx.moveTo(560, y); ctx.lineTo(1360, y + 110); ctx.moveTo(1360, y); ctx.lineTo(560, y + 110); ctx.stroke();
        }
        // High-glamour Photo 5 swing sprite!
        drawChar(ctx, { id: 'li_ronghao', outfit: 'casual_polo', x: 960, y: 890, scale: 3.15, facing: 'front', pose: 'sit_swing', lighting: 'cold_city' });
      }
    },
    {
      id: 'S19', start: '00:42.2', end: '00:44.5', act: '幕二·主歌1', shotType: 'MS 3D转身', trans: 'A·3D转身变装',
      singer: '鼓花爬升', lyric: '（撕纸破壁 · 背影→侧颜→正面变装皮衣!）',
      render(ctx) {
        bgStage(ctx, { mode: 'rock_full', zoom: 1.15 });
        drawTornSeam(ctx, 290, 0, 210, H, 191, 30);
        drawTornSeam(ctx, 1630, 0, 1710, H, 192, 30);
        ctx.save(); ctx.globalAlpha = 0.30;
        drawChar(ctx, { id: 'li_ronghao', outfit: 'casual_polo', x: 640, y: 925, scale: 2.95, turnProgress: 0.08, turnDir: 1, lighting: 'stage_spot' });
        ctx.globalAlpha = 0.55;
        drawChar(ctx, { id: 'li_ronghao', outfit: 'brown_leather', x: 800, y: 925, scale: 3.1, turnProgress: 0.52, turnDir: 1, lighting: 'stage_spot' });
        ctx.restore();
        drawChar(ctx, { id: 'li_ronghao', outfit: 'brown_leather', x: 970, y: 925, scale: 3.3, turnProgress: 0.96, turnDir: 1, lighting: 'stage_spot' });
      }
    },

    // ==================== 幕三：副歌 1 (S20-S30) ====================
    {
      id: 'S20', start: '00:44.5', end: '00:47.3', act: '幕三·副歌1', shotType: 'WS 舞台大景', trans: 'E·3D转身撞拍',
      singer: '李荣浩(独唱+叠录)', lyric: '作曲家——',
      render(ctx) {
        bgStage(ctx, { mode: 'rock_full' });
        drawChar(ctx, { id: 'li_ronghao', outfit: 'brown_leather', x: 960, y: 885, scale: 2.55, facing: 'front', pose: 'sing_mic_stand', lighting: 'stage_spot' });
      }
    },
    {
      id: 'S21', start: '00:47.3', end: '00:50.2', act: '幕三·副歌1', shotType: 'MCU 弹唱', trans: 'A·落手扫弦',
      singer: '李荣浩(独唱+叠录)', lyric: '写一首我们一生',
      render(ctx) {
        bgStage(ctx, { mode: 'rock_full', zoom: 1.45, panY: 60 });
        drawChar(ctx, { id: 'li_ronghao', outfit: 'brown_leather', x: 960, y: 1210, scale: 4.15, facing: 'right', pose: 'play_guitar_rock', lighting: 'stage_spot' });
        drawCrayonWaves(ctx, 840, 720, 8, 560, 211, 'rgba(255, 206, 110, 0.65)');
      }
    },
    {
      id: 'S22', start: '00:50.2', end: '00:53.1', act: '幕三·副歌1', shotType: 'MS 街头众生', trans: 'C·音浪横扫',
      singer: '李荣浩(独唱+叠录)', lyric: '最平凡的歌',
      render(ctx) {
        bgCity(ctx, { mode: 'street', rain: true });
        drawPasserby(ctx, 815, 920, 5, 222, true);
        drawCrayonWaves(ctx, 80, 340, 14, 1740, 223, 'rgba(255, 208, 114, 0.72)');
      }
    },
    {
      id: 'S23', start: '00:53.1', end: '00:56.4', act: '幕三·副歌1', shotType: 'CU 仰拍舞台', trans: 'D·雨伞擦除',
      singer: '李荣浩(独唱+叠录)', lyric: '作曲家——',
      render(ctx) {
        bgStage(ctx, { mode: 'rock_full', zoom: 1.6, panY: 90 });
        drawChar(ctx, { id: 'li_ronghao', outfit: 'brown_leather', x: 960, y: 1360, scale: 4.75, facing: 'front', lighting: 'stage_spot' });
      }
    },
    {
      id: 'S24', start: '00:56.4', end: '00:59.3', act: '幕三·副歌1', shotType: 'MS 3/4摇滚弹', trans: 'A·甩头侧身',
      singer: '李荣浩(独唱+叠录)', lyric: '告诉你爱的人',
      render(ctx) {
        bgStage(ctx, { mode: 'rock_full', zoom: 1.25 });
        drawChar(ctx, { id: 'li_ronghao', outfit: 'brown_leather', x: 960, y: 925, scale: 3.15, facing: 'right', pose: 'play_guitar_rock', lighting: 'stage_spot' });
      }
    },
    {
      id: 'S25', start: '00:59.3', end: '01:02.2', act: '幕三·副歌1', shotType: 'MS 暖调露台', trans: 'C·琴颈匹配',
      singer: '李荣浩(独唱+叠录)', lyric: '你多真多深刻（昔日阳台弹唱回忆）',
      render(ctx) {
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#4E627C'); g.addColorStop(0.55, '#DFAB7A'); g.addColorStop(1, '#9E6E4C');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        drawWarmGlow(ctx, 960, 420, 660, 0.58, '255, 218, 140');
        drawBokeh(ctx, 180, 120, 1560, 560, 36, 255);
        ctx.fillStyle = '#875740'; ctx.fillRect(0, 680, W, 280);
        ctx.fillStyle = '#B58866'; ctx.fillRect(0, 662, W, 24);
        drawChar(ctx, { id: 'li_ronghao', outfit: 'casual_polo', x: 670, y: 940, scale: 2.95, facing: 'right', pose: 'walk', lighting: 'warm_desk' });
        drawChar(ctx, { id: 'old_friend', outfit: 'past', x: 1280, y: 940, scale: 2.95, facing: 'left', pose: 'turn_look_back', lighting: 'warm_desk' });
      }
    },
    {
      id: 'S26', start: '01:02.2', end: '01:05.0', act: '幕三·副歌1', shotType: 'EWS 高空俯冲', trans: 'B·暖缝回舞台',
      singer: '李荣浩(独唱+叠录)', lyric: '作曲家——（副歌1能量峰 01:04.62!）',
      render(ctx) {
        bgStage(ctx, { mode: 'climax_gold', zoom: 1.0, confettiSeed: 266 });
        drawChar(ctx, { id: 'li_ronghao', outfit: 'brown_leather', x: 960, y: 855, scale: 2.15, facing: 'front', lighting: 'stage_spot' });
      }
    },
    {
      id: 'S27', start: '01:05.0', end: '01:08.4', act: '幕三·副歌1', shotType: 'MCU 指天宣言', trans: 'A·俯冲落定',
      singer: '李荣浩(独唱+叠录)', lyric: '我还是你多年未见的老友啊（图4经典造型）',
      render(ctx) {
        bgStage(ctx, { mode: 'rock_full', zoom: 1.4, panY: 50 });
        drawChar(ctx, { id: 'li_ronghao', outfit: 'brown_leather', x: 960, y: 1245, scale: 4.35, facing: 'front', lighting: 'stage_spot' });
      }
    },
    {
      id: 'S28', start: '01:08.4', end: '01:12.3', act: '幕三·副歌1', shotType: 'Split 双时空', trans: 'B·撕纸斜分',
      singer: '李荣浩(独唱+叠录)', lyric: '（老友啊长音延展 · 舞台 vs 窗边）',
      render(ctx) {
        drawSplitScreen(ctx,
          (c) => {
            bgStage(c, { mode: 'rock_full', zoom: 1.35, panX: -220 });
            drawChar(c, { id: 'li_ronghao', outfit: 'brown_leather', x: 500, y: 1090, scale: 3.65, facing: 'right', lighting: 'stage_spot' });
          },
          (c) => {
            bgStudio(c, { zoom: 1.25, panX: 200, rainSeed: 288 });
            drawChar(c, { id: 'old_friend', outfit: 'present', x: 1440, y: 1030, scale: 3.55, facing: 'left', lighting: 'cold_city' });
          }, 1020, 920, 28
        );
      }
    },
    {
      id: 'S29', start: '01:12.3', end: '01:15.9', act: '幕三·副歌1', shotType: 'MS 冰蓝顶光', trans: 'B·撕纸右退',
      singer: '李荣浩(独唱)', lyric: '而你还是不太明白',
      render(ctx) {
        bgStage(ctx, { mode: 'cool_solo', zoom: 1.12 });
        drawChar(ctx, { id: 'li_ronghao', outfit: 'brown_leather', x: 960, y: 900, scale: 2.75, facing: 'front', lighting: 'cold_city' });
      }
    },
    {
      id: 'S30', start: '01:15.9', end: '01:19.2', act: '幕三·副歌1', shotType: 'ECU 节拍匹配', trans: 'C·音箱→节拍器',
      singer: '李荣浩(独唱)', lyric: '孤独是个节拍',
      render(ctx) {
        drawSplitScreen(ctx,
          (c) => {
            c.fillStyle = '#182430'; c.fillRect(0, 0, 1000, H);
            c.fillStyle = '#14191F'; c.strokeStyle = '#536270'; c.lineWidth = 4;
            c.fillRect(140, 280, 560, 460); c.strokeRect(140, 280, 560, 460);
            [90, 150, 210].forEach(r => { c.strokeStyle = 'rgba(155, 210, 248, 0.58)'; c.lineWidth = 5; c.beginPath(); c.arc(420, 510, r, 0, Math.PI * 2); c.stroke(); });
          },
          (c) => {
            bgStudio(c, { zoom: 1.8, panX: -360, noRain: true });
            c.fillStyle = '#6B4229'; c.fillRect(920, 760, 1000, 320);
            drawMetronomeProp(c, 1420, 815, 3.35, -0.34, true);
          }, 960, 960, 303
        );
      }
    },

    // ==================== 幕四：间奏与静默停顿 (S31-S34) ====================
    {
      id: 'S31', start: '01:19.2', end: '01:22.7', act: '幕四·间奏', shotType: 'MS 街头漫步', trans: 'C·摆幅接迈步',
      singer: '间奏器乐', lyric: '（凌晨冷街怀抱木吉他独行 · 双排路人纵深）',
      render(ctx) {
        bgCity(ctx, { mode: 'street', rain: false });
        drawPasserby(ctx, 810, 905, 3, 311, false);
        drawChar(ctx, { id: 'li_ronghao', outfit: 'casual_polo', x: 920, y: 925, scale: 3.1, facing: 'right', pose: 'walk', lighting: 'cold_city' });
      }
    },
    {
      id: 'S32', start: '01:22.7', end: '01:26.2', act: '幕四·间奏', shotType: 'MLS 推门入室', trans: 'D·门柱擦除',
      singer: '间奏推进', lyric: '（背影步入排练室 · 理论书堆与节拍器）',
      render(ctx) {
        bgRehearsal(ctx, { warm: false });
        drawChar(ctx, { id: 'li_ronghao', outfit: 'casual_polo', x: 860, y: 925, scale: 2.95, facing: 'back', lighting: 'cold_city' });
      }
    },
    {
      id: 'S33', start: '01:26.2', end: '01:26.7', act: '幕四·静默停顿', shotType: 'ECU 静止冻结', trans: 'E·骤停全冻结!',
      singer: '★静默-35.8dB', lyric: '★全曲最强静默0.52s：手捏停节拍器全画静止!',
      render(ctx) {
        bgRehearsal(ctx, { warm: false, hideTable: true });
        ctx.fillStyle = '#6B4229'; ctx.fillRect(0, 770, W, 310);
        drawMetronomeProp(ctx, 840, 865, 4.15, 0.0, false);
        ctx.save(); ctx.translate(840, 445);
        ctx.fillStyle = '#F3D2BA'; ctx.strokeStyle = '#5C3429'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(35, -24); ctx.lineTo(780, 120); ctx.lineTo(750, 255); ctx.lineTo(25, 42); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#E4EBF2'; ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
        ctx.save(); ctx.translate(230, 56); ctx.rotate(0.18); ctx.fillRect(-18, -58, 36, 118); ctx.strokeRect(-18, -58, 36, 118); ctx.restore();
        ctx.fillStyle = '#F3D2BA'; ctx.beginPath(); ctx.ellipse(20, 8, 50, 32, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
        ctx.strokeStyle = '#DF2922'; ctx.lineWidth = 6; ctx.setLineDash([14, 10]);
        ctx.beginPath(); ctx.arc(840, 445, 72, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      }
    },
    {
      id: 'S34', start: '01:26.7', end: '01:27.5', act: '幕四·双鼓花', shotType: 'Quick-Cut 换装', trans: 'E·双鼓花快切!',
      singer: '★双鼓花重击', lyric: '★鼓1弹开节拍器 / 鼓2换装②蓝条纹红领带!',
      render(ctx) {
        bgRehearsal(ctx, { warm: true, hideTable: true });
        drawWarmGlow(ctx, 960, 420, 580, 0.52, '255, 206, 116');
        ctx.strokeStyle = 'rgba(255, 212, 118, 0.62)'; ctx.lineWidth = 5;
        for (let a = 0; a < 16; a++) {
          const ang = (a / 16) * Math.PI * 2;
          ctx.beginPath(); ctx.moveTo(960 + Math.cos(ang) * 320, 460 + Math.sin(ang) * 240); ctx.lineTo(960 + Math.cos(ang) * 840, 460 + Math.sin(ang) * 520); ctx.stroke();
        }
        drawChar(ctx, { id: 'li_ronghao', outfit: 'stripe_tie', x: 960, y: 925, scale: 3.35, facing: 'front', lighting: 'warm_desk' });
      }
    },

    // ==================== 幕五：主歌 2 (S35-S47) ====================
    {
      id: 'S35', start: '01:27.5', end: '01:29.6', act: '幕五·主歌2', shotType: 'MCU 排练室', trans: 'A·迈步倚桌',
      singer: '李荣浩(独唱)', lyric: '音符不会写',
      render(ctx) {
        bgRehearsal(ctx, { warm: true });
        drawChar(ctx, { id: 'li_ronghao', outfit: 'stripe_tie', x: 980, y: 1180, scale: 4.15, facing: 'front', lighting: 'warm_desk' });
      }
    },
    {
      id: 'S36', start: '01:29.6', end: '01:31.7', act: '幕五·主歌2', shotType: 'MS 感觉音浪', trans: 'A·推书抄琴',
      singer: '李荣浩(独唱)', lyric: '写歌是感觉',
      render(ctx) {
        bgRehearsal(ctx, { warm: true, hideTable: true });
        drawCrayonWaves(ctx, 680, 540, 16, 1080, 366, 'rgba(255, 174, 72, 0.78)');
        drawChar(ctx, { id: 'li_ronghao', outfit: 'stripe_tie', x: 960, y: 925, scale: 3.25, facing: 'right', lighting: 'warm_desk' });
      }
    },
    {
      id: 'S37', start: '01:31.7', end: '01:33.6', act: '幕五·主歌2', shotType: 'MS 纵深穿行', trans: 'D·音浪→行人',
      singer: '李荣浩(独唱)', lyric: '看几眼世界',
      render(ctx) {
        bgCity(ctx, { mode: 'corridor' });
        drawPasserby(ctx, 805, 925, 5, 377, false);
        drawChar(ctx, { id: 'li_ronghao', outfit: 'stripe_tie', x: 960, y: 925, scale: 3.15, facing: 'left', lighting: 'cold_city' });
      }
    },
    {
      id: 'S38', start: '01:33.6', end: '01:36.4', act: '幕五·主歌2', shotType: 'MCU 头衔贴纸', trans: 'A·驻足视线',
      singer: '李荣浩(独唱)', lyric: '多几个头衔',
      render(ctx) {
        bgCity(ctx, { mode: 'corridor' });
        drawChar(ctx, { id: 'li_ronghao', outfit: 'stripe_tie', x: 700, y: 1220, scale: 4.2, facing: 'right', lighting: 'cold_city' });
        [{ x: 1200, y: 240, t: '制作人', r: -0.09 }, { x: 1380, y: 425, t: '金牌编曲', r: 0.07 }, { x: 1220, y: 610, t: '全能评委', r: -0.05 }].forEach(s => {
          ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.r);
          ctx.shadowColor = 'rgba(18,14,12,0.3)'; ctx.shadowBlur = 14;
          ctx.fillStyle = '#F5ECD8'; ctx.fillRect(-135, -46, 270, 92);
          ctx.shadowColor = 'transparent'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(-135, -46, 270, 92);
          ctx.fillStyle = '#2B3642'; ctx.font = 'bold 42px "Microsoft YaHei"'; ctx.textAlign = 'center'; ctx.fillText(s.t, 0, 15);
          ctx.restore();
        });
      }
    },
    {
      id: 'S39', start: '01:36.4', end: '01:39.3', act: '幕五·主歌2', shotType: 'OTS 理论书', trans: 'B·贴纸翻面',
      singer: '李荣浩(独唱)', lyric: '理论书上的观点（书本朝向角色）',
      render(ctx) {
        bgRehearsal(ctx, { warm: false, hideTable: true });
        drawChar(ctx, { id: 'li_ronghao', outfit: 'stripe_tie', x: 865, y: 1120, scale: 3.75, facing: 'right', lighting: 'cold_city' });
        ctx.fillStyle = '#6B4229'; ctx.fillRect(880, 740, 1040, 340);
        ctx.fillStyle = '#F0EAE0'; ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(1060, 755); ctx.lineTo(1560, 755); ctx.lineTo(1610, 915); ctx.lineTo(1010, 915); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#36495C'; ctx.font = 'bold 34px "Microsoft YaHei"'; ctx.textAlign = 'center'; ctx.fillText('《音乐理论》规则', 1310, 850);
      }
    },
    {
      id: 'S40', start: '01:39.3', end: '01:42.3', act: '幕五·主歌2', shotType: 'ECU 打叉露带', trans: 'A·悬笔落叉',
      singer: '李荣浩(独唱)', lyric: '有缺陷（红笔打叉 · 书底露出1985老磁带!）',
      render(ctx) {
        ctx.fillStyle = '#623D26'; ctx.fillRect(0, 0, W, H);
        drawWarmGlow(ctx, 500, 680, 300, 0.62, '255, 206, 112');
        drawCassetteProp(ctx, 510, 690, 2.25, -0.18, '1985 · 平凡的歌');
        ctx.save(); ctx.translate(1060, 480); ctx.rotate(0.05);
        ctx.shadowColor = 'rgba(18,12,8,0.35)'; ctx.shadowBlur = 18;
        ctx.fillStyle = '#F2ECE0'; ctx.fillRect(-430, -310, 860, 620); ctx.shadowColor = 'transparent';
        ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.strokeRect(-430, -310, 860, 620);
        ctx.fillStyle = '#415060'; ctx.font = 'bold 48px "Microsoft YaHei"'; ctx.textAlign = 'center';
        ctx.fillText('标 准 和 声 范 式', 0, -80); ctx.fillText('理 论 教 条 规 范', 0, 50);
        ctx.strokeStyle = '#DF2922'; ctx.lineWidth = 22; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-250, -180); ctx.lineTo(250, 170); ctx.moveTo(250, -180); ctx.lineTo(-250, 170); ctx.stroke();
        ctx.restore();
        ctx.fillStyle = '#F3D2BA'; ctx.strokeStyle = '#5C3429'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(1360, 680); ctx.lineTo(1920, 880); ctx.lineTo(1920, 1020); ctx.lineTo(1280, 780); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#DF2922'; ctx.lineWidth = 18; ctx.beginPath(); ctx.moveTo(1310, 650); ctx.lineTo(1560, 770); ctx.stroke();
      }
    },
    {
      id: 'S41', start: '01:42.3', end: '01:45.4', act: '幕五·主歌2', shotType: 'MLS 撕幕颁奖台', trans: 'B·报纸撕幕',
      singer: '器乐过渡', lyric: '（旧报纸墙撕开如剧场幕布 · 荒诞颁奖台现）',
      render(ctx) {
        ctx.fillStyle = '#19222C'; ctx.fillRect(0, 0, W, H);
        const sp = ctx.createLinearGradient(960, 60, 960, 860);
        sp.addColorStop(0, 'rgba(255, 224, 146, 0.52)'); sp.addColorStop(1, 'rgba(255, 224, 146, 0.04)');
        ctx.fillStyle = sp; ctx.beginPath(); ctx.moveTo(860, 0); ctx.lineTo(1060, 0); ctx.lineTo(1360, 920); ctx.lineTo(560, 920); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#50372A'; ctx.fillRect(620, 820, 680, 110);
        ctx.fillStyle = getPattern(ctx, 'news'); ctx.fillRect(0, 0, 420, H); ctx.fillRect(1500, 0, 420, H);
        drawTornSeam(ctx, 420, 0, 360, H, 411, 32); drawTornSeam(ctx, 1500, 0, 1560, H, 412, 32);
      }
    },
    {
      id: 'S42', start: '01:45.4', end: '01:47.3', act: '幕五·主歌2', shotType: 'MS 荒诞领奖', trans: 'A·推镜落定',
      singer: '李荣浩(独唱)', lyric: '颁一个奖牌',
      render(ctx) {
        ctx.fillStyle = '#1B2530'; ctx.fillRect(0, 0, W, H);
        drawWarmGlow(ctx, 960, 380, 520, 0.48, '255, 214, 128');
        ctx.fillStyle = '#50372A'; ctx.fillRect(580, 820, 760, 120);
        drawChar(ctx, { id: 'li_ronghao', outfit: 'stripe_tie', x: 960, y: 830, scale: 2.95, facing: 'front', lighting: 'stage_spot' });
        [895, 950].forEach((ry, row) => {
          ctx.fillStyle = row === 0 ? '#8E9CA9' : '#C4CFD9';
          for (let cx = 140 + row * 70; cx < 1820; cx += 155) {
            ctx.beginPath(); ctx.arc(cx, ry - 48, 26, 0, Math.PI * 2); ctx.fill();
            ctx.fillRect(cx - 40, ry - 18, 80, 52);
          }
        });
      }
    },
    {
      id: 'S43', start: '01:47.3', end: '01:49.5', act: '幕五·主歌2', shotType: 'CU 挑眉致辞', trans: 'A·举杯切近景',
      singer: '李荣浩(独唱)', lyric: '说一段对白（参考图6神态）',
      render(ctx) {
        ctx.fillStyle = '#18212C'; ctx.fillRect(0, 0, W, H);
        drawWarmGlow(ctx, 960, 420, 540, 0.45, '255, 214, 132');
        drawBokeh(ctx, 200, 100, 1520, 680, 28, 433);
        drawChar(ctx, { id: 'li_ronghao', outfit: 'stripe_tie', x: 960, y: 1460, scale: 5.1, facing: 'front', lighting: 'stage_spot' });
      }
    },
    {
      id: 'S44', start: '01:49.5', end: '01:52.4', act: '幕五·主歌2', shotType: 'MCU 小白熊', trans: 'D·闪光灯过渡',
      singer: '李荣浩(独唱)', lyric: '不谈情说爱（彩蛋⑤图3红发小白熊贴脸微笑!）',
      render(ctx) {
        bgBackstage(ctx, { mode: 'dressing' });
        drawChar(ctx, { id: 'li_ronghao', outfit: 'stripe_tie', x: 960, y: 1435, scale: 4.95, facing: 'front', pose: 'hold_bear', prop: 'bear_plush', lighting: 'warm_desk' });
      }
    },
    {
      id: 'S45', start: '01:52.4', end: '01:54.8', act: '幕五·主歌2', shotType: 'MS 走廊背跟', trans: 'A·起身背跟',
      singer: '李荣浩(独唱)', lyric: '也尽量精彩',
      render(ctx) {
        bgBackstage(ctx, { mode: 'tunnel' });
        drawChar(ctx, { id: 'li_ronghao', outfit: 'casual_polo', x: 960, y: 925, scale: 3.05, facing: 'back', lighting: 'warm_desk' });
      }
    },
    {
      id: 'S46', start: '01:54.8', end: '01:57.6', act: '幕五·主歌2', shotType: 'Split 今昔天才', trans: 'B·门框撕分',
      singer: '李荣浩(独唱)', lyric: '没几个人生下来',
      render(ctx) {
        drawSplitScreen(ctx,
          (c) => {
            c.fillStyle = '#ECD4B2'; c.fillRect(0, 0, 1020, H);
            drawWarmGlow(c, 500, 560, 440, 0.65, '255, 212, 118');
            c.fillStyle = '#3B281E'; c.fillRect(60, 520, 880, 320);
            for (let kx = 90; kx < 900; kx += 74) {
              c.fillStyle = '#FAF5EA'; c.strokeStyle = INK; c.lineWidth = 2.5;
              c.fillRect(kx, 540, 70, 250); c.strokeRect(kx, 540, 70, 250);
              if (kx % 222 !== 0) { c.fillStyle = '#241D1A'; c.fillRect(kx + 46, 540, 44, 148); }
            }
            [330, 620].forEach(hx => {
              c.fillStyle = '#F3D2BA'; c.strokeStyle = '#5C3429'; c.lineWidth = 3.5;
              c.beginPath(); c.ellipse(hx, 740, 60, 44, 0, 0, Math.PI * 2); c.fill(); c.stroke();
              c.fillStyle = '#8FA382'; c.fillRect(hx - 46, 780, 92, 220);
            });
          },
          (c) => {
            bgBackstage(c, { mode: 'tunnel' });
            drawChar(c, { id: 'li_ronghao', outfit: 'brown_leather', x: 1430, y: 1270, scale: 4.3, facing: 'front', lighting: 'stage_spot' });
          }, 960, 960, 46
        );
      }
    },
    {
      id: 'S47', start: '01:57.6', end: '02:02.0', act: '幕五·主歌2', shotType: 'MLS 登台阶梯', trans: 'B·右屏推满',
      singer: '李荣浩(独唱)', lyric: '不是天才（跨步登台鼓花炸响!）',
      render(ctx) {
        bgBackstage(ctx, { mode: 'tunnel' });
        ctx.fillStyle = '#323D49';
        for (let s = 0; s < 4; s++) ctx.fillRect(620 + s * 40, 880 - s * 46, 680 - s * 80, 46);
        drawChar(ctx, { id: 'li_ronghao', outfit: 'brown_leather', x: 960, y: 845, scale: 2.85, facing: 'right', pose: 'play_guitar_rock', lighting: 'stage_spot' });
      }
    },

    // ==================== 幕六：副歌 2 (S48-S58) ====================
    {
      id: 'S48', start: '02:02.0', end: '02:05.0', act: '幕六·副歌2', shotType: 'WS 巨幕星河', trans: 'E·冲门撞拍!',
      singer: '李荣浩(独唱+和声)', lyric: '作曲家——（峰 02:04.06!）',
      render(ctx) {
        bgStage(ctx, { mode: 'climax_gold', confettiSeed: 488 });
        drawChar(ctx, { id: 'li_ronghao', outfit: 'brown_leather', x: 960, y: 885, scale: 2.65, facing: 'right', pose: 'play_guitar_rock', lighting: 'stage_spot' });
      }
    },
    {
      id: 'S49', start: '02:05.0', end: '02:08.4', act: '幕六·副歌2', shotType: 'ECU 拨片扫弦', trans: 'A·扫弦切微距',
      singer: '李荣浩(独唱+和声)', lyric: '写一首我们一生',
      render(ctx) {
        bgStage(ctx, { mode: 'rock_full', zoom: 1.8 });
        ctx.fillStyle = 'rgba(14, 18, 24, 0.55)'; ctx.fillRect(0, 0, W, H);
        ctx.save(); ctx.translate(960, 520); ctx.rotate(-0.24);
        ctx.fillStyle = '#151416'; ctx.strokeStyle = '#6E5A4B'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.ellipse(-180, 40, 520, 350, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#E0AE52'; ctx.fillRect(-330, -90, 88, 220); ctx.fillRect(-130, -82, 68, 200);
        ctx.strokeStyle = '#F2EAD8'; ctx.lineWidth = 3.2;
        for (let i = 0; i < 6; i++) { const sy = -60 + i * 32; ctx.beginPath(); ctx.moveTo(-310, sy); ctx.lineTo(860, sy); ctx.stroke(); }
        ctx.fillStyle = '#483025'; ctx.strokeStyle = '#22140F'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(-640, -480); ctx.lineTo(-420, -520); ctx.lineTo(-220, -140); ctx.lineTo(-355, -80); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#F3D2BA'; ctx.strokeStyle = '#5C3429';
        ctx.beginPath(); ctx.ellipse(-210, -80, 108, 70, 0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#DF2922'; ctx.beginPath(); ctx.moveTo(-140, -18); ctx.lineTo(-98, -28); ctx.lineTo(-112, 24); ctx.closePath(); ctx.fill();
        drawCrayonWaves(ctx, -80, 20, 10, 620, 499, 'rgba(255, 222, 134, 0.82)');
        ctx.restore();
      }
    },
    {
      id: 'S50', start: '02:08.4', end: '02:11.2', act: '幕六·副歌2', shotType: 'MS 三格众生', trans: 'C·音波滑卡',
      singer: '李荣浩(独唱+和声)', lyric: '最平凡的歌（三格都市平凡人拼贴）',
      render(ctx) {
        ctx.fillStyle = '#1E2A36'; ctx.fillRect(0, 0, W, H);
        [
          { x: 70, bg: '#314960', glow: '255,212,130', label: '深夜便利店 · 耳机微光' },
          { x: 680, bg: '#2B3E52', glow: '255,196,112', label: '末班地铁 · 指尖合拍' },
          { x: 1290, bg: '#3A4A5C', glow: '255,218,142', label: '阁楼画桌 · 抬头望月' }
        ].forEach((p, idx) => {
          ctx.fillStyle = '#FAF4E8'; ctx.fillRect(p.x - 12, 98, 584, 794);
          ctx.save(); ctx.beginPath(); ctx.rect(p.x, 110, 560, 770); ctx.clip();
          ctx.fillStyle = p.bg; ctx.fillRect(p.x, 110, 560, 770);
          drawWarmGlow(ctx, p.x + 280, 410, 320, 0.58, p.glow);
          drawBokeh(ctx, p.x + 20, 140, 520, 540, 20, 500 + idx);
          ctx.fillStyle = '#1C242E'; ctx.fillRect(p.x, 660, 560, 220);
          ctx.beginPath(); ctx.arc(p.x + 280, 420, 66, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.roundRect(p.x + 195, 495, 170, 200, 40); ctx.fill();
          ctx.strokeStyle = '#FFD479'; ctx.lineWidth = 8;
          ctx.beginPath(); ctx.arc(p.x + 280, 415, 74, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
          ctx.fillStyle = '#FFF2D2'; ctx.font = 'bold 26px "Microsoft YaHei"'; ctx.textAlign = 'center';
          ctx.fillText(p.label, p.x + 280, 845);
          ctx.restore();
        });
      }
    },
    {
      id: 'S51', start: '02:11.2', end: '02:14.7', act: '幕六·副歌2', shotType: 'CU 红发烈焰', trans: 'E·三格合拢撞拍',
      singer: '李荣浩(独唱+和声)', lyric: '作曲家——（全曲第2高峰 02:14.05!）',
      render(ctx) {
        bgStage(ctx, { mode: 'climax_gold', zoom: 1.75, panY: 120 });
        drawWarmGlow(ctx, 960, 440, 480, 0.65, '255, 202, 102');
        drawChar(ctx, { id: 'li_ronghao', outfit: 'brown_leather', x: 960, y: 1580, scale: 5.55, facing: 'front', lighting: 'stage_spot' });
      }
    },
    {
      id: 'S52', start: '02:14.7', end: '02:17.6', act: '幕六·副歌2', shotType: 'WS 荧光海升格', trans: 'A·逆光拉升',
      singer: '李荣浩(独唱+和声)', lyric: '告诉你爱的人',
      render(ctx) {
        bgStage(ctx, { mode: 'rock_full' });
        drawChar(ctx, { id: 'li_ronghao', outfit: 'brown_leather', x: 960, y: 865, scale: 2.3, facing: 'right', pose: 'play_guitar_rock', lighting: 'stage_spot' });
      }
    },
    {
      id: 'S53', start: '02:17.6', end: '02:20.0', act: '幕六·副歌2', shotType: 'MCU 天桥故人', trans: 'C·荧光→车灯',
      singer: '李荣浩(独唱+和声)', lyric: '你多真多深刻',
      render(ctx) {
        bgCity(ctx, { mode: 'footbridge' });
        drawChar(ctx, { id: 'old_friend', outfit: 'present', x: 1020, y: 950, scale: 3.35, facing: 'front', prop: 'cassette', lighting: 'cold_city' });
        ctx.fillStyle = 'rgba(218, 236, 250, 0.28)'; ctx.strokeStyle = 'rgba(225, 240, 252, 0.78)'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(1035, 295, 230, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    },
    {
      id: 'S54', start: '02:20.0', end: '02:23.3', act: '幕六·副歌2', shotType: 'MLS 摇滚爆发', trans: 'D·伞缘切低弯',
      singer: '李荣浩(独唱+和声)', lyric: '作曲家 我还是你（峰02:22.38!）',
      render(ctx) {
        bgStage(ctx, { mode: 'rock_full', zoom: 1.25 });
        drawChar(ctx, { id: 'li_ronghao', outfit: 'brown_leather', x: 980, y: 925, scale: 3.2, facing: 'left', pose: 'guitar_low_bend', lighting: 'stage_spot' });
      }
    },
    {
      id: 'S55', start: '02:23.3', end: '02:26.7', act: '幕六·副歌2', shotType: 'MS 记忆快翻', trans: 'B·甩头翻画页',
      singer: '李荣浩(独唱+和声)', lyric: '多年未见的老友啊（三页手撕记忆胶片）',
      render(ctx) {
        ctx.fillStyle = '#241E1A'; ctx.fillRect(0, 0, W, H);
        drawWarmGlow(ctx, 960, 480, 740, 0.45, '255, 200, 118');
        [
          { x: 240, y: 170, r: -0.08, t: '① 共享一副耳机', bg: '#E8CFA7' },
          { x: 690, y: 140, r: 0.03, t: '② 街角大笑', bg: '#DFC098' },
          { x: 1140, y: 175, r: 0.09, t: '③ 车站挥手远去', bg: '#BFCBD6' }
        ].forEach((p, idx) => {
          ctx.save(); ctx.translate(p.x + 270, p.y + 320); ctx.rotate(p.r);
          ctx.shadowColor = 'rgba(12,10,8,0.45)'; ctx.shadowBlur = 22;
          ctx.fillStyle = '#FAF4E8'; ctx.fillRect(-275, -325, 550, 650); ctx.shadowColor = 'transparent';
          ctx.fillStyle = p.bg; ctx.fillRect(-250, -300, 500, 520);
          ctx.save(); ctx.beginPath(); ctx.rect(-250, -300, 500, 520); ctx.clip();
          if (idx < 2) {
            drawChar(ctx, { id: 'li_ronghao', outfit: 'casual_polo', x: -85, y: 245, scale: 1.95, facing: 'right', lighting: 'warm_desk' });
            drawChar(ctx, { id: 'old_friend', outfit: 'past', x: 95, y: 245, scale: 1.95, facing: 'front', lighting: 'warm_desk' });
          } else {
            drawChar(ctx, { id: 'old_friend', outfit: 'past', x: 0, y: 245, scale: 2.0, facing: 'right', pose: 'turn_look_back', lighting: 'cold_city' });
          }
          ctx.restore();
          ctx.fillStyle = '#3A2B22'; ctx.font = 'bold 30px "Microsoft YaHei"'; ctx.textAlign = 'center';
          ctx.fillText(p.t, 0, 275);
          ctx.restore();
        });
      }
    },
    {
      id: 'S56', start: '02:26.7', end: '02:30.1', act: '幕六·副歌2', shotType: 'CU 真挚眼神', trans: 'B·末页合拢',
      singer: '李荣浩(独唱+和声)', lyric: '（褪去防备 · 露出冷静深情单眼皮）',
      render(ctx) {
        bgStage(ctx, { mode: 'rock_full', zoom: 1.85, panY: 130 });
        ctx.fillStyle = 'rgba(16, 22, 30, 0.35)'; ctx.fillRect(0, 0, W, H);
        drawHeadShot(ctx, { expression: 'sad', x: 960, y: 605, height: 860, lighting: 'stage_spot' });
      }
    },
    {
      id: 'S57', start: '02:30.1', end: '02:33.0', act: '幕六·副歌2', shotType: 'MS 光柱雨幕', trans: 'A·稳步前移',
      singer: '李荣浩(独唱+延展)', lyric: '而你还是不太明白',
      render(ctx) {
        bgStage(ctx, { mode: 'cool_solo', zoom: 1.15 });
        for (let lx = 380; lx <= 1540; lx += 290) {
          const lg = ctx.createLinearGradient(lx, 80, lx - 140, 900);
          lg.addColorStop(0, 'rgba(218, 238, 255, 0.38)'); lg.addColorStop(1, 'rgba(218, 238, 255, 0)');
          ctx.fillStyle = lg;
          ctx.beginPath(); ctx.moveTo(lx - 26, 80); ctx.lineTo(lx + 26, 80); ctx.lineTo(lx - 70, 920); ctx.lineTo(lx - 210, 920); ctx.closePath(); ctx.fill();
        }
        drawChar(ctx, { id: 'li_ronghao', outfit: 'brown_leather', x: 960, y: 920, scale: 3.1, facing: 'front', lighting: 'stage_spot' });
      }
    },
    {
      id: 'S58', start: '02:33.0', end: '02:35.5', act: '幕六·副歌2', shotType: 'CU 蓄力起势', trans: 'A·步停抬麦',
      singer: '李荣浩(独唱+延展)', lyric: '孤独是个节拍——',
      render(ctx) {
        bgStage(ctx, { mode: 'rock_full', zoom: 1.75, panY: 110 });
        drawHeadShot(ctx, { expression: 'singing', x: 960, y: 605, height: 860, lighting: 'stage_spot' });
      }
    },

    // ==================== 幕七：桥段延展 · 妆造⑤碳纤维护甲摇滚高潮! (S59-S63) ====================
    {
      id: 'S59', start: '02:35.5', end: '02:39.0', act: '幕七·桥段', shotType: 'MCU 碳甲风暴', trans: 'E·同机位炸裂!',
      singer: '李荣浩(强混响吟唱)', lyric: '（拍——呀—— 妆造⑤黑碳纤维护甲+雕花白吉他首爆!）',
      render(ctx) {
        bgStage(ctx, { mode: 'storm_peel', zoom: 1.45, panY: 60 });
        drawChar(ctx, { id: 'li_ronghao', outfit: 'carbon_rock', x: 960, y: 1220, scale: 4.15, facing: 'front', lighting: 'stage_spot' });
      }
    },
    {
      id: 'S60', start: '02:39.0', end: '02:42.2', act: '幕七·桥段', shotType: 'MLS 乐队巨幕', trans: 'D·纸屑扫屏',
      singer: '李荣浩(延展吟唱)', lyric: '（逆光乐队齐鸣 + 巨幕巨型木质节拍器 · 彩蛋①）',
      render(ctx) {
        bgStage(ctx, { mode: 'rock_full', zoom: 1.32, panY: 60, ledMetronome: true });
      }
    },
    {
      id: 'S61', start: '02:42.2', end: '02:45.0', act: '幕七·桥段', shotType: 'WS 顶拍黑胶', trans: 'C·声波→圆台',
      singer: '李荣浩(延展吟唱)', lyric: '（正上方俯拍反光圆台如旋转黑胶轴心）',
      render(ctx) {
        ctx.fillStyle = '#10161F'; ctx.fillRect(0, 0, W, H);
        const rnd = mulberry32(611);
        for (let i = 0; i < 180; i++) {
          const a = rnd() * Math.PI * 2, r = 410 + rnd() * 480;
          ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 214, 118, 0.80)' : 'rgba(130, 204, 250, 0.74)';
          ctx.beginPath(); ctx.arc(960 + Math.cos(a) * r, 480 + Math.sin(a) * r * 0.85, 5 + rnd() * 5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#1B2430'; ctx.strokeStyle = '#FFD479'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(960, 480, 360, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        [140, 220, 295].forEach(r => { ctx.strokeStyle = 'rgba(255, 224, 152, 0.25)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(960, 480, r, 0, Math.PI * 2); ctx.stroke(); });
        drawWarmGlow(ctx, 960, 480, 240, 0.58, '255, 206, 118');
        ctx.fillStyle = '#1E1E22'; ctx.beginPath(); ctx.ellipse(960, 480, 62, 34, -0.3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#DF2922'; ctx.beginPath(); ctx.arc(960, 480, 32, 0, Math.PI * 2); ctx.fill();
      }
    },
    {
      id: 'S62', start: '02:45.0', end: '02:48.5', act: '幕七·桥段', shotType: 'MCU 雕塑侧颜', trans: 'E·俯拍急降撞拍',
      singer: '李荣浩(独唱+叠录)', lyric: '是个节拍——（图7碳甲纹身雕花白吉他侧颜高光!）',
      render(ctx) {
        bgStage(ctx, { mode: 'storm_peel', zoom: 1.5, panY: 80 });
        drawChar(ctx, { id: 'li_ronghao', outfit: 'carbon_rock', x: 940, y: 1250, scale: 4.35, facing: 'right', strictSide: true, lighting: 'stage_spot' });
      }
    },
    {
      id: 'S63', start: '02:48.5', end: '02:52.4', act: '幕七·桥段', shotType: 'MS 全场熄灯', trans: 'A·收气拉远',
      singer: '李荣浩(延展落音)', lyric: '（呀—— 灯光逐排熄灭唯留单点追光与钢琴）',
      render(ctx) {
        bgStage(ctx, { mode: 'blackout_spot' });
      }
    },

    // ==================== 幕八：副歌 3 前半 Breakdown 收 (S64-S68) ====================
    {
      id: 'S64', start: '02:52.4', end: '02:56.8', act: '幕八·副歌3(收)', shotType: 'MS 单光摘镜', trans: 'F·单光微溶①',
      singer: '李荣浩(男声独唱)', lyric: '作曲家 写一首我们一生（妆造④亮片装摘镜清唱）',
      render(ctx) {
        bgStage(ctx, { mode: 'blackout_spot', zoom: 1.15 });
        drawChar(ctx, { id: 'li_ronghao', outfit: 'sequin_blue', x: 960, y: 905, scale: 2.95, facing: 'front', hideShades: true, lighting: 'stage_spot' });
      }
    },
    {
      id: 'S65', start: '02:56.8', end: '03:01.5', act: '幕八·副歌3(收)', shotType: 'ECU 磁带弹停', trans: 'C·星光→红灯',
      singer: '李荣浩(男声独唱)', lyric: '最平凡的歌（03:01.50呼吸点磁带转完弹停）',
      render(ctx) {
        ctx.fillStyle = '#2F241E'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#33363C'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.roundRect(320, 220, 1280, 600, 24); ctx.fill(); ctx.stroke();
        drawCassetteProp(ctx, 720, 500, 3.0, 0, '1985 · 完');
        ctx.fillStyle = '#D63E32'; ctx.fillRect(520, 148, 92, 72); ctx.strokeRect(520, 148, 92, 72);
        ctx.strokeStyle = '#FFD27A'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(566, 132); ctx.lineTo(566, 92); ctx.moveTo(525, 138); ctx.lineTo(498, 108); ctx.moveTo(607, 138); ctx.lineTo(634, 108); ctx.stroke();
      }
    },
    {
      id: 'S66', start: '03:01.5', end: '03:05.7', act: '幕八·副歌3(收)', shotType: 'CU 真挚告白', trans: 'C·弹停切单光',
      singer: '李荣浩(男声独唱)', lyric: '作曲家 告诉你爱的人你多真多深刻',
      render(ctx) {
        bgStage(ctx, { mode: 'blackout_spot', zoom: 1.65, panY: 90 });
        drawChar(ctx, { id: 'li_ronghao', outfit: 'sequin_blue', x: 960, y: 1410, scale: 4.85, facing: 'front', hideShades: true, lighting: 'stage_spot' });
        drawBokeh(ctx, 560, 140, 800, 680, 28, 666, '210, 236, 255');
      }
    },
    {
      id: 'S67', start: '03:05.7', end: '03:08.4', act: '幕八·副歌3(收)', shotType: 'MS 人海故人', trans: 'A·望向台下',
      singer: '李荣浩(男声独唱)', lyric: '（彩蛋③回收：老友现身观众席手握老磁带微笑!）',
      render(ctx) {
        ctx.fillStyle = '#14202E'; ctx.fillRect(0, 0, W, H);
        drawWarmGlow(ctx, 1820, 360, 780, 0.56, '255, 214, 134');
        drawBokeh(ctx, 80, 120, 1760, 720, 48, 677, '255, 214, 122');
        drawBokeh(ctx, 80, 120, 1760, 720, 28, 678, '132, 204, 252');
        drawChar(ctx, { id: 'old_friend', outfit: 'present', x: 920, y: 955, scale: 3.45, facing: 'front', prop: 'cassette', lighting: 'warm_desk' });
      }
    },
    {
      id: 'S68', start: '03:08.4', end: '03:11.0', act: '幕八·副歌3(蓄)', shotType: 'MLS 终极3D转身', trans: 'A·对望蓄力转身',
      singer: '李荣浩(起拍)', lyric: '作曲家——（终极3D转身：背→侧→正面举手撞拍!）',
      render(ctx) {
        bgStage(ctx, { mode: 'rock_full', zoom: 1.15 });
        ctx.save(); ctx.globalAlpha = 0.28;
        drawChar(ctx, { id: 'li_ronghao', outfit: 'sequin_blue', x: 640, y: 915, scale: 2.8, turnProgress: 0.05, turnDir: -1, lighting: 'stage_spot' });
        ctx.globalAlpha = 0.54;
        drawChar(ctx, { id: 'li_ronghao', outfit: 'sequin_blue', x: 800, y: 915, scale: 2.95, turnProgress: 0.52, turnDir: -1, hideShades: true, lighting: 'stage_spot' });
        ctx.restore();
        drawChar(ctx, { id: 'li_ronghao', outfit: 'sequin_blue', x: 960, y: 915, scale: 3.15, turnProgress: 0.98, turnDir: -1, pose: 'point_up', lighting: 'stage_spot' });
      }
    },

    // ==================== 幕九：副歌 3 后半 Climax 爆发 (S69-S73) ====================
    {
      id: 'S69', start: '03:11.0', end: '03:14.2', act: '幕九·总爆发', shotType: 'EWS 万人史诗', trans: 'E·3D转身总爆发!',
      singer: '李荣浩(全员齐奏)', lyric: '★全曲峰值 03:12.66 (100%): 作曲家——',
      render(ctx) {
        bgStage(ctx, { mode: 'climax_gold', confettiSeed: 699 });
        drawChar(ctx, { id: 'li_ronghao', outfit: 'sequin_blue', x: 960, y: 890, scale: 2.65, facing: 'front', pose: 'point_up', lighting: 'stage_spot' });
      }
    },
    {
      id: 'S70', start: '03:14.2', end: '03:17.6', act: '幕九·总爆发', shotType: 'MCU 英雄仰拍', trans: 'A·举手落弦',
      singer: '李荣浩(全员齐奏)', lyric: '我还是你多年未见的老友啊（图1星光亮片装!）',
      render(ctx) {
        bgStage(ctx, { mode: 'climax_gold', zoom: 1.45, panY: 60, confettiSeed: 700 });
        drawChar(ctx, { id: 'li_ronghao', outfit: 'sequin_blue', x: 960, y: 1275, scale: 4.25, facing: 'front', pose: 'point_up', lighting: 'stage_spot' });
      }
    },
    {
      id: 'S71', start: '03:17.6', end: '03:20.4', act: '幕九·总爆发', shotType: '正反打 跨光对望', trans: 'A·跨光束正反打',
      singer: '李荣浩(全员齐奏)', lyric: '（台下老友高举老磁带 ↔ 台上主角释怀微笑）',
      render(ctx) {
        drawSplitScreen(ctx,
          (c) => {
            c.fillStyle = '#152333'; c.fillRect(0, 0, 1020, H);
            drawWarmGlow(c, 880, 300, 560, 0.55, '255, 214, 128');
            drawBokeh(c, 60, 100, 880, 720, 28, 710);
            drawChar(c, { id: 'old_friend', outfit: 'present', x: 500, y: 1050, scale: 3.6, facing: 'front', prop: 'cassette', lighting: 'stage_spot' });
          },
          (c) => {
            bgStage(c, { mode: 'climax_gold', zoom: 1.4, panX: 200, confettiSeed: 712 });
            drawChar(c, { id: 'li_ronghao', outfit: 'sequin_blue', x: 1420, y: 1180, scale: 4.05, facing: 'front', hideShades: true, lighting: 'stage_spot' });
          }, 960, 960, 71
        );
      }
    },
    {
      id: 'S72', start: '03:20.4', end: '03:23.8', act: '幕九·总爆发', shotType: 'MS 末鼓收息', trans: 'A·闭目缓拉',
      singer: '李荣浩(男声独唱)', lyric: '而你还是不太明白 孤独是个（03:23.75末鼓!）',
      render(ctx) {
        bgStage(ctx, { mode: 'rock_full', confetti: true });
        drawChar(ctx, { id: 'li_ronghao', outfit: 'sequin_blue', x: 960, y: 895, scale: 2.85, facing: 'front', hideShades: true, lighting: 'stage_spot' });
      }
    },
    {
      id: 'S73', start: '03:23.8', end: '03:27.2', act: '幕九·落幕', shotType: 'WS 谢幕鞠躬', trans: 'A·伴奏退潮',
      singer: '李荣浩(男声独唱)', lyric: '节拍（纯净人声余韵 · 深深鞠躬致意）',
      render(ctx) {
        bgStage(ctx, { mode: 'cool_solo' });
        drawWarmGlow(ctx, 960, 620, 480, 0.36, '255, 212, 134');
        drawChar(ctx, { id: 'li_ronghao', outfit: 'sequin_blue', x: 960, y: 895, scale: 2.5, facing: 'front', pose: 'bow', hideShades: true, lighting: 'stage_spot' });
      }
    },

    // ==================== 幕十：尾奏 (S74-S77) ====================
    {
      id: 'S74', start: '03:27.2', end: '03:32.4', act: '幕十·尾奏', shotType: 'MS 雨停破晓', trans: 'F·灯海溶清晨②',
      singer: '尾奏吉他钢琴', lyric: '（雨歇破晓回归创作室 · 换回日常装微笑释然）',
      render(ctx) {
        bgStudio(ctx, { dawn: true, zoom: 1.2, panX: -120, noRain: true });
        drawChar(ctx, { id: 'li_ronghao', outfit: 'casual_polo', x: 1020, y: 950, scale: 3.1, facing: 'right', pose: 'sit_desk_write', lighting: 'warm_desk' });
      }
    },
    {
      id: 'S75', start: '03:32.4', end: '03:37.6', act: '幕十·尾奏', shotType: 'MCU 彩蛋团圆', trans: 'A·落杯切桌面',
      singer: '尾奏钢琴对话', lyric: '（终稿《作曲家》+老磁带+小白熊+节拍器同框）',
      render(ctx) {
        ctx.fillStyle = '#6E452C'; ctx.fillRect(0, 0, W, H);
        drawWarmGlow(ctx, 960, 420, 820, 0.62, '255, 224, 152');
        ctx.shadowColor = 'rgba(20,12,8,0.28)'; ctx.shadowBlur = 18;
        ctx.fillStyle = '#FAF3E4'; ctx.fillRect(620, 150, 680, 680); ctx.shadowColor = 'transparent';
        ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.strokeRect(620, 150, 680, 680);
        ctx.fillStyle = '#2B1F19'; ctx.font = 'bold 64px "KaiTi", serif'; ctx.textAlign = 'center';
        ctx.fillText('《 作 曲 家 》', 960, 270);
        ctx.strokeStyle = 'rgba(72, 60, 50, 0.35)'; ctx.lineWidth = 2.5;
        for (let y = 340; y < 740; y += 52) { ctx.beginPath(); ctx.moveTo(680, y); ctx.lineTo(1240, y); ctx.stroke(); }
        drawCassetteProp(ctx, 310, 610, 1.85, -0.14, '1985 · 平凡的歌');
        drawMetronomeProp(ctx, 1545, 760, 2.35, 0.24, true);
        drawMiniBear(ctx, 1660, 460, 1.95);
        drawMugProp(ctx, 300, 310, 1.65, true);
        ctx.fillStyle = '#A3AAAF'; ctx.strokeStyle = '#3C4249'; ctx.lineWidth = 4;
        ctx.fillRect(520, 835, 240, 125); ctx.strokeRect(520, 835, 240, 125);
        ctx.fillStyle = '#F3D2BA'; ctx.strokeStyle = '#5C3429';
        ctx.beginPath(); ctx.ellipse(795, 890, 70, 44, -0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    },
    {
      id: 'S76', start: '03:37.6', end: '03:42.5', act: '幕十·尾奏', shotType: 'WS 呼应开场', trans: 'A·缓拉还原S01',
      singer: '★最后钢琴和弦', lyric: '★03:39.77最后重音：撕纸边消融·冷暖和解闭环',
      render(ctx) {
        bgStudio(ctx, { dawn: true, noRain: true });
        drawChar(ctx, { id: 'li_ronghao', outfit: 'casual_polo', x: 1210, y: 940, scale: 2.38, facing: 'right', pose: 'sit_desk_write', lighting: 'warm_desk' });
      }
    },
    {
      id: 'S77', start: '03:42.5', end: '03:47.6', act: '幕十·尾奏', shotType: 'EWS 留白淡出', trans: 'F·缓退淡出③',
      singer: '余韵淡出静默', lyric: '《作曲家》 · 孤独是个节拍（零消失缓退全片完）',
      render(ctx) {
        ctx.save();
        ctx.translate(W * 0.5, H * 0.5); ctx.scale(0.95, 0.95); ctx.translate(-W * 0.5, -H * 0.5);
        SHOTS[75].render(ctx);
        ctx.restore();
        ctx.fillStyle = 'rgba(26, 20, 18, 0.42)'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#FAF2E3'; ctx.font = 'bold 44px "KaiTi", serif'; ctx.textAlign = 'right';
        ctx.fillText('《作曲家》 · 孤独是个节拍', 1820, 910);
      }
    }
  ];

  function renderShot(ctx, index, opts = {}) {
    const shot = SHOTS[index];
    if (!shot) return;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
    shot.render(ctx, opts.tNorm ?? 0.5);
    if (opts.showSafeZone) {
      ctx.fillStyle = 'rgba(16, 14, 13, 0.44)';
      ctx.fillRect(0, SAFE_Y, W, H - SAFE_Y);
      ctx.strokeStyle = 'rgba(255, 224, 146, 0.85)';
      ctx.lineWidth = 4; ctx.setLineDash([18, 14]);
      ctx.beginPath(); ctx.moveTo(0, SAFE_Y); ctx.lineTo(W, SAFE_Y); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#FFF9ED';
      ctx.font = 'bold 46px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      const sub = shot.lyric.length > 26 ? shot.lyric.slice(0, 26) + '…' : shot.lyric;
      ctx.fillText(sub, W * 0.5, 1036);
    }
    ctx.restore();
  }

  global.MVScenes = { SHOTS, renderShot, W, H, SAFE_Y };
})(typeof window !== 'undefined' ? window : globalThis);
