/**
 * ============================================================================
 * 《作曲家》MV 高颜值日系偶像/时尚立绘角色引擎 — character.js (v3.0)
 * ----------------------------------------------------------------------------
 * - 底层资产：26 组严格按 7 张参考图精绘并精准透明抠图的日系原画级立绘（PNG Alpha）
 * - 主角 5 套全收集：
 *     ① casual_polo   : 灰贴布卫衣 + 牛仔翻领 + 米白阔腿裤 + 黑框镜 (图5)
 *     ② stripe_tie    : 浅蓝条纹无袖衬衫 + 小兔胸针 + 红金领带 + 迷彩裤 (图6)
 *     ③ brown_leather : 亮面深咖双排扣机车皮衣 + 窄黑超 + 黑金 Strat (图4)
 *     ④ sequin_blue   : 钢蓝星光亮片装 + 白深V + 奶白玳瑁 Strat (图1/2)
 *     ⑤ carbon_rock   : 黑碳纤维护甲背心 + 右臂纹身 + 雕花黑白 Telecaster (图7)
 * - 故人 NPC (old_friend)：现今齐耳短发风衣(正/3/4/正侧) + 昔日披肩长发毛衣
 * - 统一绘制接口：drawCharacter / drawPortrait / preloadAssets，自动适配场景光影与
 *   105 BPM 呼吸律动、立体 3/4 侧颜优先、电影级 3D 转身（turnProgress 0→1）！
 * ============================================================================
 */
(function (global) {
  'use strict';

  const SPRITE_KEYS = [
    'lr_casual_front', 'lr_casual_34', 'lr_casual_side', 'lr_casual_back',
    'lr_expr_calm', 'lr_expr_smile', 'lr_expr_sing', 'lr_expr_sad', 'lr_expr_shout',
    'lr_stripe_front', 'lr_stripe_34',
    'lr_leather_front', 'lr_leather_34', 'lr_leather_back',
    'lr_sequin_front', 'lr_sequin_noshades', 'lr_sequin_back',
    'lr_carbon_side', 'lr_carbon_34',
    'lr_story_swing', 'lr_story_bear', 'lr_story_write', 'lr_story_walk',
    'of_present_front', 'of_present_34', 'of_present_side',
    'of_past_front', 'of_past_lookback'
  ];

  const BG_KEYS = [
    { key: 'bg_studio_rain', file: 'bg_studio_rain.jpg' },
    { key: 'bg_studio_dawn', file: 'bg_studio_dawn.jpg' },
    { key: 'bg_concert_stage_clean', file: 'bg_concert_stage_clean.jpg' },
    { key: 'shot_s01', file: 'shots/s01_studio_rain_wide.jpg' },
    { key: 'shot_s02', file: 'shots/s02_desk_ecu.jpg' },
    { key: 'shot_s03', file: 'shots/s03_desk_write.jpg' },
    { key: 'shot_s04', file: 'shots/s04_door_enter.jpg' },
    { key: 'shot_s05', file: 'shots/s05_desk_lookup.jpg' },
    { key: 'shot_s07', file: 'shots/s07_reunion_table.jpg' },
    { key: 'shot_s08', file: 'shots/s08_ots_gaze.jpg' },
    { key: 'shot_s09', file: 'shots/s09_crossout_lyrics.jpg' },
    { key: 'shot_s10', file: 'shots/s10_toss_paper.jpg' },
    { key: 'shot_s11', file: 'shots/s11_drawer_cassette.jpg' },
    { key: 'shot_s12', file: 'shots/s12_insert_play.jpg' },
    { key: 'shot_s13', file: 'shots/s13_tape_reels_ecu.jpg' },
    { key: 'shot_s14', file: 'shots/s14_old_street_walk.jpg' },
    { key: 'shot_s15', file: 'shots/s15_sad_listen_mcu.jpg' },
    { key: 'shot_s16', file: 'shots/s16_window_profile.jpg' },
    { key: 'shot_s17', file: 'shots/s17_open_eyes_cu.jpg' },
    { key: 'shot_s18', file: 'shots/s18_vine_swing.jpg' },
    { key: 'shot_s22', file: 'shots/s22_rain_street_crowd.jpg' },
    { key: 'shot_s25', file: 'shots/s25_sunset_rooftop.jpg' },
    { key: 'shot_s30', file: 'shots/s30_stage_monitor_ecu.jpg' },
    { key: 'shot_s31', file: 'shots/s31_street_walk_guitar.jpg' },
    { key: 'shot_s32', file: 'shots/s32_rehearsal_enter.jpg' },
    { key: 'shot_s33', file: 'shots/s33_b_pinch.jpg' },
    { key: 'shot_s35', file: 'shots/s35_rehearsal_stripe.jpg' },
    { key: 'shot_s36', file: 'shots/s36_grab_guitar.jpg' },
    { key: 'shot_s37', file: 'shots/s37_glass_corridor.jpg' },
    { key: 'shot_s39', file: 'shots/s39_theory_desk_ots.jpg' },
    { key: 'shot_s40', file: 'shots/s40_a_cross.jpg' },
    { key: 'shot_s42', file: 'shots/s42_award_trophy.jpg' },
    { key: 'shot_s43', file: 'shots/s43_award_speech_cu.jpg' },
    { key: 'shot_s44', file: 'shots/s44_dressing_bear.jpg' },
    { key: 'shot_s45', file: 'shots/s45_backstage_corridor.jpg' },
    { key: 'shot_s46', file: 'shots/s46_child_piano.jpg' },
    { key: 'shot_s47', file: 'shots/s47_stage_stairs.jpg' },
    { key: 'shot_s49', file: 'shots/s49_guitar_strum.jpg' },
    { key: 'shot_s50', file: 'shots/s50_city_triptych.jpg' },
    { key: 'shot_s53', file: 'shots/s53_footbridge_umbrella.jpg' },
    { key: 'shot_s55', file: 'shots/s55_polaroid_memories.jpg' },
    { key: 'shot_s61', file: 'shots/s61_arena_topdown.jpg' },
    { key: 'shot_s64', file: 'shots/s64_stool_spotlight.jpg' },
    { key: 'shot_s65', file: 'shots/s65_tape_stop_eject.jpg' },
    { key: 'shot_s67', file: 'shots/s67_audience_cassette.jpg' },
    { key: 'shot_s73', file: 'shots/s73_stage_bow.jpg' },
    { key: 'shot_s74', file: 'shots/s74_dawn_window_tea.jpg' },
    { key: 'shot_s75', file: 'shots/s75_dawn_desk_reunion.jpg' },
    { key: 'shot_s76', file: 'shots/s76_dawn_studio_wide.jpg' },
    { key: 'easter_1', file: 'easter/photo_1.jpg' },
    { key: 'easter_2', file: 'easter/photo_2.jpg' },
    { key: 'easter_3', file: 'easter/photo_3.jpg' },
    { key: 'easter_4', file: 'easter/photo_4.jpg' },
    { key: 'easter_5', file: 'easter/photo_5.jpg' },
    { key: 'easter_6', file: 'easter/photo_6.jpg' },
    { key: 'easter_7', file: 'easter/photo_7.jpg' },
    { key: 'easter_8', file: 'easter/photo_8.jpg' },
    { key: 'easter_9', file: 'easter/photo_9.jpg' },
    { key: 'easter_10', file: 'easter/photo_10.jpg' },
    { key: 'easter_11', file: 'easter/photo_11.jpg' },
    { key: 'easter_12', file: 'easter/photo_12.jpg' },
    { key: 'sheet_anchor', file: 'sheet_anchor.jpg' },
    { key: 'sheet_outfits23', file: 'sheet_outfits23.jpg' },
    { key: 'sheet_outfits45', file: 'sheet_outfits45.jpg' },
    { key: 'sheet_story', file: 'sheet_story.jpg' },
    { key: 'sheet_oldfriend', file: 'sheet_oldfriend.jpg' }
  ];

  // Reusable offscreen compositing buffers for 5-layer cinematic stage integration
  let _heroBuf = null, _heroCtx = null;
  let _rimBuf = null, _rimCtx = null;
  let _reflBuf = null, _reflCtx = null;
  function ensureStageBuffers(w, h) {
    const bw = Math.max(256, Math.ceil(w));
    const bh = Math.max(256, Math.ceil(h));
    if (!_heroBuf) {
      _heroBuf = document.createElement('canvas'); _heroCtx = _heroBuf.getContext('2d');
      _rimBuf = document.createElement('canvas'); _rimCtx = _rimBuf.getContext('2d');
      _reflBuf = document.createElement('canvas'); _reflCtx = _reflBuf.getContext('2d');
    }
    if (_heroBuf.width < bw || _heroBuf.height < bh) {
      const nw = Math.max(_heroBuf.width, bw), nh = Math.max(_heroBuf.height, bh);
      _heroBuf.width = nw; _heroBuf.height = nh;
      _rimBuf.width = nw; _rimBuf.height = nh;
      _reflBuf.width = nw; _reflBuf.height = nh;
    }
    return { _heroBuf, _heroCtx, _rimBuf, _rimCtx, _reflBuf, _reflCtx };
  }

  const _imgCache = {};
  let _loaded = false;

  function loadImage(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  async function preloadAssets(assetsBase = './assets') {
    if (_loaded) return _imgCache;
    const base = assetsBase.replace(/\/$/, '');
    const jobs = [];
    SPRITE_KEYS.forEach(k => {
      jobs.push(loadImage(`${base}/sprites/${k}.png`).then(im => { if (im) _imgCache[k] = im; }));
    });
    BG_KEYS.forEach(b => {
      jobs.push(loadImage(`${base}/${b.file}`).then(im => { if (im) _imgCache[b.key] = im; }));
    });
    await Promise.all(jobs);
    _loaded = true;
    return _imgCache;
  }

  function getAsset(key) {
    return _imgCache[key] || null;
  }

  // Character roster metadata (compatible with storyboard & scene engine)
  const CHARACTERS = {
    li_ronghao: {
      name: '李荣浩（作曲家）',
      isMale: true,
      baseHeight: 224, // logical unit height at scale=1.0 (matches mv_scenes.js 1920x1080 coords!)
      outfits: {
        casual_polo:   { label: '妆造① 日常秋千贴布卫衣(图5)' },
        stripe_tie:    { label: '妆造② 蓝条纹无袖衬衫红领带(图6)' },
        brown_leather: { label: '妆造③ 深咖双排扣机车皮衣(图4)' },
        sequin_blue:   { label: '妆造④ 钢蓝星光亮片舞台装(图1/2)' },
        carbon_rock:   { label: '妆造⑤ 黑碳纤维护甲雕花吉他(图7)' }
      }
    },
    old_friend: {
      name: '老友（剪了长发的故人）',
      isMale: false,
      baseHeight: 204,
      outfits: {
        present: { label: '现今 · 齐耳短发风衣' },
        past:    { label: '昔日 · 披肩长发毛衣' }
      }
    }
  };

  const POSE_LIST = [
    'idle','walk','walk_slow','run','jump','turn_look_back',
    'wave','hug','high_five','bow','point_up','hand_on_chest','head_down_sad','stretch_arms','hands_in_pockets','lean_wall',
    'sit_stool','sit_desk_write','sit_swing','sit_think','sit_floor','sit_listen_tape','sit_play_acoustic',
    'play_guitar_stand','play_guitar_rock','guitar_low_bend','sing_mic_stand','sing_mic_hand','sing_passion_up',
    'hold_guitar_neck','carry_guitar_back','adjust_glasses','adjust_iem','raise_token',
    'hold_cassette','hold_mug','hold_award','open_window','hold_bear'
  ];

  // Smart sprite selector: picks the exact high-glamour anime sprite & horizontal flip
  // Note on natural facing of source sprites:
  //   lr_casual_34, lr_casual_side, lr_story_walk, lr_carbon_side, lr_carbon_34, lr_leather_34 -> face RIGHT
  //   lr_story_write, lr_stripe_34, of_present_34, of_present_side -> face LEFT
  //   of_past_lookback -> body facing right-back, looking back right
  function resolveSprite(opts) {
    const id = opts.id || 'li_ronghao';
    const outfit = opts.outfit || (id === 'li_ronghao' ? 'casual_polo' : 'present');
    const pose = opts.pose || 'idle';
    const prop = opts.prop || null;
    const hideShades = !!opts.hideShades;
    const strictSide = !!opts.strictSide;

    // Resolve facing from turnProgress or explicit facing
    let view = opts.facing || 'front';
    let turnScaleX = 1.0;
    if (opts.turnProgress !== undefined && opts.turnProgress !== null) {
      const tp = Math.max(0, Math.min(1, opts.turnProgress));
      const dir = (opts.turnDir === 'left' || opts.turnDir === -1) ? 'left' : 'right';
      if (tp < 0.25) {
        view = 'back';
        turnScaleX = 1.0 - tp * 0.45;
      } else if (tp < 0.56) {
        view = dir;
        turnScaleX = 0.88 + Math.sin(((tp - 0.25) / 0.31) * Math.PI) * 0.14;
      } else if (tp < 0.84) {
        view = dir === 'left' ? '34_left' : '34_right';
        turnScaleX = 0.94 + ((tp - 0.56) / 0.28) * 0.06;
      } else {
        view = 'front';
        turnScaleX = 0.95 + ((tp - 0.84) / 0.16) * 0.05;
      }
    }

    if (id === 'old_friend') {
      if (outfit === 'past') {
        if (pose === 'turn_look_back' || view === 'right' || view === '34_right') {
          return { key: 'of_past_lookback', flipX: false, isBust: false, heightMult: 1.0, turnScaleX };
        }
        if (view === 'left' || view === '34_left') {
          return { key: 'of_past_lookback', flipX: true, isBust: false, heightMult: 1.0, turnScaleX };
        }
        if (view === 'back') {
          return { key: 'of_past_lookback', flipX: false, isBust: false, heightMult: 1.0, turnScaleX };
        }
        return { key: 'of_past_front', flipX: false, isBust: false, heightMult: 1.0, turnScaleX };
      } else {
        // Present timeline (short bob + camel trench coat)
        if (view === 'left' || view === '34_left') {
          const k = strictSide ? 'of_present_side' : (prop === 'cassette' ? 'of_present_front' : 'of_present_34');
          return { key: k, flipX: false, isBust: false, heightMult: 1.0, turnScaleX };
        }
        if (view === 'right' || view === '34_right') {
          const k = strictSide ? 'of_present_side' : 'of_present_34';
          return { key: k, flipX: true, isBust: false, heightMult: 1.0, turnScaleX };
        }
        return { key: 'of_present_front', flipX: false, isBust: false, heightMult: 1.0, turnScaleX };
      }
    }

    // Protagonist: li_ronghao (5 outfits + story poses!)
    if (pose === 'sit_swing') {
      return { key: 'lr_story_swing', flipX: false, isBust: false, heightMult: 1.18, yOffset: 16, turnScaleX };
    }
    if (pose === 'hold_bear' || prop === 'bear_plush') {
      return { key: 'lr_story_bear', flipX: false, isBust: true, heightMult: 0.72, yOffset: -92, turnScaleX };
    }
    if (pose === 'sit_desk_write' && outfit === 'casual_polo') {
      return { key: 'lr_story_write', flipX: (view === 'right'), isBust: false, heightMult: 0.88, yOffset: 4, turnScaleX };
    }
    if ((pose === 'walk' || pose === 'walk_slow' || pose === 'carry_guitar_back') && outfit === 'casual_polo') {
      return { key: 'lr_story_walk', flipX: (view === 'left'), isBust: false, heightMult: 1.03, turnScaleX };
    }

    if (outfit === 'stripe_tie') {
      if (view === 'back') return { key: 'lr_casual_back', flipX: false, isBust: false, heightMult: 1.0, turnScaleX };
      if (view === 'left' || view === '34_left') return { key: 'lr_stripe_34', flipX: false, isBust: false, heightMult: 1.02, turnScaleX };
      if (view === 'right' || view === '34_right') return { key: 'lr_stripe_34', flipX: true, isBust: false, heightMult: 1.02, turnScaleX };
      return { key: 'lr_stripe_front', flipX: false, isBust: false, heightMult: 1.02, turnScaleX };
    }

    if (outfit === 'brown_leather') {
      if (view === 'back') return { key: 'lr_leather_back', flipX: false, isBust: false, heightMult: 1.03, turnScaleX };
      if (view === 'right' || view === '34_right' || pose === 'play_guitar_rock' || pose === 'play_guitar_stand' || pose === 'guitar_low_bend') {
        return { key: 'lr_leather_34', flipX: false, isBust: false, heightMult: 1.03, turnScaleX };
      }
      if (view === 'left' || view === '34_left') {
        return { key: 'lr_leather_34', flipX: false, isBust: false, heightMult: 1.03, turnScaleX };
      }
      return { key: 'lr_leather_front', flipX: false, isBust: false, heightMult: 1.05, turnScaleX };
    }

    if (outfit === 'sequin_blue') {
      if (view === 'back') return { key: 'lr_sequin_back', flipX: false, isBust: false, heightMult: 1.03, turnScaleX };
      if (hideShades || pose === 'sit_stool' || pose === 'hand_on_chest' || pose === 'bow' || pose === 'sing_mic_hand') {
        return { key: 'lr_sequin_noshades', flipX: false, isBust: false, heightMult: 1.02, turnScaleX };
      }
      // Hero Photo 1 pose (raising arm high with cream Fender Stratocaster!)
      return { key: 'lr_sequin_front', flipX: false, isBust: false, heightMult: 1.15, turnScaleX };
    }

    if (outfit === 'carbon_rock') {
      if (view === 'right' || view === '34_right' || strictSide) {
        return { key: 'lr_carbon_side', flipX: false, isBust: false, heightMult: 1.04, turnScaleX };
      }
      if (view === 'left' || view === '34_left') {
        return { key: 'lr_carbon_side', flipX: true, isBust: false, heightMult: 1.04, turnScaleX };
      }
      return { key: 'lr_carbon_34', flipX: false, isBust: false, heightMult: 1.04, turnScaleX };
    }

    // Default: casual_polo (4-view anchor!)
    if (view === 'back') return { key: 'lr_casual_back', flipX: false, isBust: false, heightMult: 1.0, turnScaleX };
    if (view === 'right' || view === '34_right') {
      return { key: strictSide ? 'lr_casual_side' : 'lr_casual_34', flipX: false, isBust: false, heightMult: 1.0, turnScaleX };
    }
    if (view === 'left' || view === '34_left') {
      return { key: strictSide ? 'lr_casual_side' : 'lr_casual_34', flipX: true, isBust: false, heightMult: 1.0, turnScaleX };
    }
    return { key: 'lr_casual_front', flipX: false, isBust: false, heightMult: 1.0, turnScaleX };
  }

  function applyLightingShadow(ctx, lighting) {
    if (lighting === 'warm_desk') {
      ctx.shadowColor = 'rgba(255, 196, 108, 0.28)';
      ctx.shadowBlur = 18;
    } else if (lighting === 'stage_spot') {
      ctx.shadowColor = 'rgba(255, 224, 152, 0.34)';
      ctx.shadowBlur = 24;
    } else if (lighting === 'cold_city') {
      ctx.shadowColor = 'rgba(130, 186, 232, 0.26)';
      ctx.shadowBlur = 16;
    }
  }

  function drawCharacter(ctx, options = {}) {
    const id = options.id || 'li_ronghao';
    const charDef = CHARACTERS[id] || CHARACTERS.li_ronghao;
    const x = options.x || 0;
    const y = options.y || 0;
    const scale = options.scale || 1.0;
    const lighting = options.lighting || 'neutral_sheet';
    const posePhase = options.posePhase || 0;
    const pose = options.pose || 'idle';

    const spec = resolveSprite(options);
    const img = _imgCache[spec.key];
    if (!img) return;

    const targetH = charDef.baseHeight * (spec.heightMult || 1.0) * scale;
    const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
    const targetW = targetH * aspect;

    // 动静分离：安静/悲伤/发呆锁死重心仅微呼吸，走路卡步频，摇滚卡鼓点脉冲，绝不做不倒翁摇晃！
    const motionMode = options.motionMode || 'still';
    const timeS = options.timeS || 0;
    const beatPulse = options.beatPulse || 0;
    let breathScaleY = 1.0;
    let stepOffsetY = 0;
    let leanRad = 0;

    if (motionMode === 'frozen') {
      breathScaleY = 1.0;
    } else if (motionMode === 'still') {
      // Center of gravity strictly locked on feet; ultra-subtle natural breathing only
      breathScaleY = 1.0 + Math.sin(timeS * 1.65) * 0.0045;
    } else if (motionMode === 'walk') {
      // Realistic vertical stride bob tied to walk cadence (no horizontal rocking!)
      const stride = Math.abs(Math.sin(posePhase * Math.PI * 2));
      stepOffsetY = -stride * 3.8 * scale;
      breathScaleY = 1.0 + stride * 0.004;
    } else if (motionMode === 'rock') {
      // Crisp beat-locked micro-impulse on strong drum hits (no continuous pendulum sway!)
      stepOffsetY = -beatPulse * 2.6 * scale;
      breathScaleY = 1.0 + beatPulse * 0.008;
    } else if (motionMode === 'swing') {
      // Gentle physical swing arc synced to 105 BPM
      leanRad = Math.sin(timeS * Math.PI / (60 / 105) * 0.5) * 0.032;
    }

    if (options.bowProgress !== undefined) {
      // Unidirectional bow 0 -> 1 then hold
      leanRad = options.bowProgress * 0.16;
    } else if (pose === 'bow') {
      leanRad = 0.14;
    } else if (pose === 'guitar_low_bend') {
      leanRad = -0.14;
    }

    ctx.save();
    ctx.translate(x, y + (spec.yOffset || 0) * scale + stepOffsetY);

    // Grounded contact shadow right under shoes (never for bust or swing!)
    if (!spec.isBust && pose !== 'sit_swing' && pose !== 'jump') {
      ctx.fillStyle = lighting === 'stage_spot' ? 'rgba(8, 12, 18, 0.45)' : 'rgba(24, 18, 14, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, -2 - stepOffsetY * 0.5, Math.max(26, targetW * 0.26), Math.max(6, 7.5 * scale), 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (leanRad) ctx.rotate(leanRad);
    const sx = (spec.flipX ? -1 : 1) * (spec.turnScaleX || 1.0);
    ctx.scale(sx, breathScaleY);

    // Subtle atmospheric lighting integration glow behind silhouette
    ctx.save();
    applyLightingShadow(ctx, lighting);
    // Anchor bottom-center of sprite at (0, 0) so shoes ALWAYS rest solidly on groundY!
    if (spec.backTint) {
      // Color-grade back-view jacket/trousers (below head!) to match sequin_blue or brown_leather seamlessly!
      const splitY = -targetH * 0.80;
      // Top head (crimson hair untouched!)
      ctx.save();
      ctx.beginPath(); ctx.rect(-targetW, -targetH - 10, targetW * 2, targetH * 0.21 + 10); ctx.clip();
      ctx.drawImage(img, -targetW * 0.5, -targetH, targetW, targetH);
      ctx.restore();
      // Body graded to steel-blue sequin or dark-espresso leather!
      ctx.save();
      ctx.beginPath(); ctx.rect(-targetW, splitY, targetW * 2, targetH + 10); ctx.clip();
      ctx.filter = spec.backTint === 'sequin'
        ? 'brightness(0.58) contrast(1.25) sepia(1) hue-rotate(178deg) saturate(2.35)'
        : 'brightness(0.40) contrast(1.38) sepia(0.85) hue-rotate(-14deg) saturate(1.45)';
      ctx.drawImage(img, -targetW * 0.5, -targetH, targetW, targetH);
      ctx.restore();
    } else {
      ctx.drawImage(img, -targetW * 0.5, -targetH, targetW, targetH);
    }
    ctx.restore();

    // Subtle rim/ambient color wash clipped via globalCompositeOperation isn't needed on full canvas;
    // gentle brightness/warmth harmony filter via translucent top-edge rim highlight if stage_spot
    ctx.restore();
  }

  /**
   * 轨道 B 电影级五层舞台合成引擎 — drawStageHeroIntegrated
   * 1) 镜面地板真倒影（垂直翻转 + 透视衰减遮罩 + 柔和模糊）
   * 2) 脚底双层接触阴影（Ambient Occlusion 核心暗影 + 柔扩散）
   * 3) 像素级逆光轮廓光（Alpha 边缘提取暖金/冰蓝 Rim Light）
   * 4) 环境光色温重映射（压暗受背光面、融合舞台冷暖对比，消除“白棚贴纸感”）
   * 5) 脚踝低空干冰薄雾遮挡（让双脚真正置身 3D 舞台空气层中）
   */
  function drawStageHeroIntegrated(ctx, options = {}) {
    const id = options.id || 'li_ronghao';
    const charDef = CHARACTERS[id] || CHARACTERS.li_ronghao;
    const x = options.x || 960;
    const y = options.y || 885;
    const scale = options.scale || 2.65;
    const mode = options.stageMode || 'rock_full';
    const posePhase = options.posePhase || 0;
    const timeS = options.timeS || 0;
    const beatPulse = options.beatPulse || 0;
    const motionMode = options.motionMode || 'rock';

    const spec = resolveSprite(options);
    const img = _imgCache[spec.key];
    if (!img) return;

    const targetH = charDef.baseHeight * (spec.heightMult || 1.0) * scale;
    const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
    const targetW = targetH * aspect;

    let breathScaleY = 1.0, stepOffsetY = 0;
    if (motionMode === 'still') {
      breathScaleY = 1.0 + Math.sin(timeS * 1.65) * 0.004;
    } else if (motionMode === 'rock') {
      stepOffsetY = -beatPulse * 2.2 * scale;
      breathScaleY = 1.0 + beatPulse * 0.006;
    } else if (motionMode === 'walk') {
      const stride = Math.abs(Math.sin(posePhase * Math.PI * 2));
      stepOffsetY = -stride * 3.2 * scale;
    }

    const drawW = Math.ceil(targetW);
    const drawH = Math.ceil(targetH * breathScaleY);
    const pad = 40;
    const bufW = drawW + pad * 2;
    const bufH = drawH + pad * 2;
    const { _heroBuf, _heroCtx, _rimBuf, _rimCtx, _reflBuf, _reflCtx } = ensureStageBuffers(bufW, bufH);

    const flipSign = (spec.flipX ? -1 : 1) * (spec.turnScaleX || 1.0);
    const isCool = (mode === 'cool_solo' || mode === 'blackout_spot');
    const isStorm = (mode === 'storm_peel');
    const rimHex = isCool ? '#AEE0FF' : (isStorm ? '#FF9A6A' : '#FFE4A6');
    const rimRgb = isCool ? '164, 220, 255' : (isStorm ? '255, 138, 92' : '255, 218, 134');

    // --- LAYER 1: True Glossy Black-Mirror Stage Floor Reflection ---
    if (!options.noReflection) {
      const reflH = Math.min(260, Math.round(drawH * 0.56));
      _reflCtx.clearRect(0, 0, bufW, bufH);
      _reflCtx.save();
      _reflCtx.translate(bufW * 0.5, 4);
      _reflCtx.scale(flipSign, -0.78);
      _reflCtx.filter = 'brightness(0.62) contrast(1.18) saturate(0.85) blur(2.2px)';
      _reflCtx.drawImage(img, -drawW * 0.5, -drawH, drawW, drawH);
      _reflCtx.filter = 'none';
      _reflCtx.restore();

      // Smooth vertical fade mask directly downward from boot soles
      _reflCtx.save();
      _reflCtx.globalCompositeOperation = 'destination-in';
      const mg = _reflCtx.createLinearGradient(0, 0, 0, reflH);
      mg.addColorStop(0.0, 'rgba(0,0,0,0.48)');
      mg.addColorStop(0.32, 'rgba(0,0,0,0.28)');
      mg.addColorStop(0.72, 'rgba(0,0,0,0.10)');
      mg.addColorStop(1.0, 'rgba(0,0,0,0)');
      _reflCtx.fillStyle = mg;
      _reflCtx.fillRect(0, 0, bufW, reflH + 20);
      _reflCtx.restore();

      // Use source-over (dark mirror reflection!) so dark leather boots & trousers visibly reflect on the glossy floor!
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 0.78;
      ctx.drawImage(_reflBuf, 0, 0, bufW, reflH, x - bufW * 0.5, y - 5, bufW, reflH);
      ctx.restore();
    }

    // --- LAYER 2: Grounded Dual-Core Contact Shadow directly under shoes ---
    if (!options.noShadow) {
      ctx.save();
      const footY = y - 1;
      const sg = ctx.createRadialGradient(x, footY, 8, x, footY, Math.max(76, drawW * 0.46));
      sg.addColorStop(0, 'rgba(2, 4, 10, 0.85)');
      sg.addColorStop(0.45, 'rgba(5, 8, 16, 0.48)');
      sg.addColorStop(1, 'rgba(6, 10, 18, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.ellipse(x, footY, Math.max(82, drawW * 0.48), Math.max(15, 11 * scale), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // --- LAYER 3: Pixel-Accurate Backlight Rim-Light Silhouette ---
    _rimCtx.clearRect(0, 0, bufW, bufH);
    _rimCtx.save();
    _rimCtx.translate(bufW * 0.5, bufH - pad);
    _rimCtx.scale(flipSign, 1);
    _rimCtx.drawImage(img, -drawW * 0.5, -drawH, drawW, drawH);
    _rimCtx.globalCompositeOperation = 'source-in';
    // Stronger luminous rim on upper crown/shoulders, softer down legs
    const rg = _rimCtx.createLinearGradient(0, -drawH, 0, 0);
    rg.addColorStop(0.0, rimHex);
    rg.addColorStop(0.55, rimHex);
    rg.addColorStop(1.0, 'rgba(255,220,140,0.22)');
    _rimCtx.fillStyle = rg;
    _rimCtx.fillRect(-drawW, -drawH - 20, drawW * 2, drawH + 40);
    _rimCtx.restore();

    const destX = x - bufW * 0.5;
    const destY = y + stepOffsetY - (bufH - pad);

    // Draw crisp outer backlight halo wrapping behind hair, shoulders & guitar!
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.filter = 'blur(5.5px)';
    ctx.globalAlpha = 0.62 + beatPulse * 0.14;
    ctx.drawImage(_rimBuf, 0, 0, bufW, bufH, destX, destY - 4, bufW, bufH);
    ctx.filter = 'blur(1.5px)';
    ctx.globalAlpha = 0.50;
    ctx.drawImage(_rimBuf, 0, 0, bufW, bufH, destX - 3, destY - 2, bufW, bufH);
    ctx.drawImage(_rimBuf, 0, 0, bufW, bufH, destX + 3, destY - 2, bufW, bufH);
    ctx.filter = 'none';
    ctx.restore();

    // --- LAYER 4: Environmental Backlight Remapped Hero Sprite ---
    _heroCtx.clearRect(0, 0, bufW, bufH);
    _heroCtx.save();
    _heroCtx.translate(bufW * 0.5, bufH - pad);
    _heroCtx.scale(flipSign, 1);
    // Reduce white-studio exposure so character sits NATURALLY inside dark backlit stage!
    _heroCtx.filter = isCool
      ? 'brightness(0.76) contrast(1.16) saturate(0.86)'
      : 'brightness(0.84) contrast(1.12) saturate(0.96)';
    _heroCtx.drawImage(img, -drawW * 0.5, -drawH, drawW, drawH);
    _heroCtx.filter = 'none';

    // Environmental multiply shadow wash (deeper indigo-charcoal on lower body, warmer crown)
    _heroCtx.globalCompositeOperation = 'source-atop';
    const envG = _heroCtx.createLinearGradient(0, -drawH, 0, 0);
    if (isCool) {
      envG.addColorStop(0.0, 'rgba(138, 198, 255, 0.20)');
      envG.addColorStop(0.45, 'rgba(20, 38, 66, 0.24)');
      envG.addColorStop(1.0, 'rgba(10, 18, 34, 0.42)');
    } else if (isStorm) {
      envG.addColorStop(0.0, 'rgba(255, 168, 108, 0.24)');
      envG.addColorStop(0.5, 'rgba(42, 16, 22, 0.22)');
      envG.addColorStop(1.0, 'rgba(14, 12, 22, 0.42)');
    } else {
      envG.addColorStop(0.0, 'rgba(255, 214, 134, 0.22)');
      envG.addColorStop(0.42, 'rgba(26, 28, 46, 0.18)');
      envG.addColorStop(1.0, 'rgba(12, 16, 28, 0.38)');
    }
    _heroCtx.fillStyle = envG;
    _heroCtx.fillRect(-drawW, -drawH - 20, drawW * 2, drawH + 40);

    // Subtle directional backlight spill on top hair & shoulder contour
    _heroCtx.globalCompositeOperation = 'lighter';
    const crownG = _heroCtx.createRadialGradient(0, -drawH * 0.84, 10, 0, -drawH * 0.78, drawW * 0.58);
    crownG.addColorStop(0, `rgba(${rimRgb}, 0.22)`);
    crownG.addColorStop(0.6, `rgba(${rimRgb}, 0.08)`);
    crownG.addColorStop(1, `rgba(${rimRgb}, 0)`);
    _heroCtx.fillStyle = crownG;
    _heroCtx.fillRect(-drawW, -drawH - 20, drawW * 2, drawH + 40);
    _heroCtx.restore();

    ctx.drawImage(_heroBuf, 0, 0, bufW, bufH, destX, destY, bufW, bufH);

    // --- LAYER 5: Translucent Stage Dry-Ice Mist & Backlight Wrap OVER Ankles/Shoulders ---
    if (!options.noMist) {
      ctx.save();
      const mistShift = Math.sin(timeS * 0.45) * 36;
      for (let i = -1; i <= 1; i++) {
        const mx = x + i * (drawW * 0.48) + mistShift * (i === 0 ? 1 : -0.6);
        const my = y - 16 + Math.abs(i) * 14;
        const mr = Math.max(120, drawW * 0.56);
        const mg = ctx.createRadialGradient(mx, my, mr * 0.08, mx, my, mr);
        mg.addColorStop(0, isCool ? 'rgba(182, 218, 248, 0.20)' : 'rgba(235, 224, 206, 0.18)');
        mg.addColorStop(0.55, isCool ? 'rgba(140, 184, 224, 0.09)' : 'rgba(218, 204, 186, 0.08)');
        mg.addColorStop(1, 'rgba(200, 210, 225, 0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.ellipse(mx, my, mr, mr * 0.30, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle atmospheric light bloom wrapping softly across the singer's shoulders (real lens halation!)
      ctx.globalCompositeOperation = 'screen';
      const bloomG = ctx.createRadialGradient(x, y - drawH * 0.72, 20, x, y - drawH * 0.72, drawW * 0.85);
      bloomG.addColorStop(0, `rgba(${rimRgb}, ${0.14 + beatPulse * 0.05})`);
      bloomG.addColorStop(0.5, `rgba(${rimRgb}, 0.05)`);
      bloomG.addColorStop(1, `rgba(${rimRgb}, 0)`);
      ctx.fillStyle = bloomG;
      ctx.beginPath();
      ctx.arc(x, y - drawH * 0.72, drawW * 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawPortrait(ctx, options = {}) {
    const expr = options.expression || 'calm';
    let key = 'lr_expr_calm';
    if (expr === 'happy') key = 'lr_expr_smile';
    else if (expr === 'singing' || expr === 'closed_eyes') key = 'lr_expr_sing';
    else if (expr === 'sad' || expr === 'shy') key = 'lr_expr_sad';
    else if (expr === 'shout' || expr === 'cool') key = 'lr_expr_shout';
    if (options.spriteKey && _imgCache[options.spriteKey]) key = options.spriteKey;

    const img = _imgCache[key];
    if (!img) return;
    const x = options.x || 0;
    const y = options.y || 0;
    const h = (options.height || (options.scale || 1.8) * 105);
    const w = h * (img.naturalWidth / Math.max(1, img.naturalHeight));

    ctx.save();
    ctx.translate(x, y);
    if (options.flipX) ctx.scale(-1, 1);
    applyLightingShadow(ctx, options.lighting || 'warm_desk');
    ctx.drawImage(img, -w * 0.5, -h * 0.5, w, h);
    ctx.restore();
  }

  const api = { drawCharacter, drawStageHeroIntegrated, drawPortrait, preloadAssets, getAsset, CHARACTERS, POSE_LIST, SPRITE_KEYS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.MVCharacter = api;
})(typeof window !== 'undefined' ? window : globalThis);
