/**
 * 《作曲家》MV 精确毫秒时间轴与动态字幕解析模块 — mv_timeline.js
 * 自动提取自 storyboard.md (77镜) + audio_analysis.json (105.00 BPM, 355 拍点)
 * 字幕在运行时通过 parseSRT 动态加载自 lyrics.srt
 */
(function (global) {
  'use strict';

  const DURATION_S = 227.553;
  const FPS = 30;
  const TOTAL_FRAMES = Math.ceil(DURATION_S * FPS);
  const BPM = 105.0;
  const BEAT_S = 60.0 / BPM;
  const FIRST_BEAT_S = 0.435;

  const SHOTS_TIMING = [
  {
    "id": "S01",
    "start": 0.0,
    "end": 2.723,
    "transIn": "NONE",
    "transDesc": "开场"
  },
  {
    "id": "S02",
    "start": 2.723,
    "end": 5.016,
    "transIn": "A",
    "transDesc": "动作/景别顺推"
  },
  {
    "id": "S03",
    "start": 5.016,
    "end": 7.297,
    "transIn": "C",
    "transDesc": "节拍摆幅顺接"
  },
  {
    "id": "S04",
    "start": 7.297,
    "end": 9.65,
    "transIn": "A",
    "transDesc": "声画视线顺接"
  },
  {
    "id": "S05",
    "start": 9.65,
    "end": 11.86,
    "transIn": "A",
    "transDesc": "180°视线正反打"
  },
  {
    "id": "S06",
    "start": 11.86,
    "end": 13.82,
    "transIn": "B",
    "transDesc": "撕纸斜缝分屏"
  },
  {
    "id": "S07",
    "start": 13.82,
    "end": 16.428,
    "transIn": "B",
    "transDesc": "撕纸分屏合拢"
  },
  {
    "id": "S08",
    "start": 16.428,
    "end": 18.727,
    "transIn": "A",
    "transDesc": "轴线内切过肩"
  },
  {
    "id": "S09",
    "start": 18.727,
    "end": 21.014,
    "transIn": "A",
    "transDesc": "垂眸视线接主观"
  },
  {
    "id": "S10",
    "start": 21.014,
    "end": 23.876,
    "transIn": "A",
    "transDesc": "动作惯性顺接"
  },
  {
    "id": "S11",
    "start": 23.876,
    "end": 25.583,
    "transIn": "A",
    "transDesc": "回身取物顺接"
  },
  {
    "id": "S12",
    "start": 25.583,
    "end": 27.66,
    "transIn": "A",
    "transDesc": "持物递进顺接"
  },
  {
    "id": "S13",
    "start": 27.66,
    "end": 30.151,
    "transIn": "A",
    "transDesc": "按键触发顺推"
  },
  {
    "id": "S14",
    "start": 30.151,
    "end": 31.85,
    "transIn": "B",
    "transDesc": "音浪牵引画中画"
  },
  {
    "id": "S15",
    "start": 31.85,
    "end": 34.725,
    "transIn": "B",
    "transDesc": "硫酸纸框收缩退场"
  },
  {
    "id": "S16",
    "start": 34.725,
    "end": 37.013,
    "transIn": "A",
    "transDesc": "空间横移对望"
  },
  {
    "id": "S17",
    "start": 37.013,
    "end": 39.874,
    "transIn": "A",
    "transDesc": "雨滴滑落切睁眼"
  },
  {
    "id": "S18",
    "start": 39.874,
    "end": 42.162,
    "transIn": "B",
    "transDesc": "暖金墙缝撕开转场"
  },
  {
    "id": "S19",
    "start": 42.162,
    "end": 44.5,
    "transIn": "A",
    "transDesc": "起身步入接 3D 转身"
  },
  {
    "id": "S20",
    "start": 44.5,
    "end": 47.305,
    "transIn": "E",
    "transDesc": "3D转身定格撞拍"
  },
  {
    "id": "S21",
    "start": 47.305,
    "end": 50.161,
    "transIn": "A",
    "transDesc": "仰吼落手接扫弦"
  },
  {
    "id": "S22",
    "start": 50.161,
    "end": 53.05,
    "transIn": "C",
    "transDesc": "暖金音浪横扫匹配"
  },
  {
    "id": "S23",
    "start": 53.05,
    "end": 56.448,
    "transIn": "D",
    "transDesc": "撑伞行人前景擦除"
  },
  {
    "id": "S24",
    "start": 56.448,
    "end": 59.304,
    "transIn": "A",
    "transDesc": "甩头侧身动作顺接"
  },
  {
    "id": "S25",
    "start": 59.304,
    "end": 62.16,
    "transIn": "C",
    "transDesc": "吉他琴颈角度匹配"
  },
  {
    "id": "S26",
    "start": 62.16,
    "end": 65.016,
    "transIn": "B",
    "transDesc": "暖金光晕撕开回舞台"
  },
  {
    "id": "S27",
    "start": 65.016,
    "end": 68.448,
    "transIn": "A",
    "transDesc": "俯冲顺势入中近景"
  },
  {
    "id": "S28",
    "start": 68.448,
    "end": 72.3,
    "transIn": "B",
    "transDesc": "撕纸斜缝切入双屏"
  },
  {
    "id": "S29",
    "start": 72.3,
    "end": 75.877,
    "transIn": "B",
    "transDesc": "撕纸右推回归孤影"
  },
  {
    "id": "S30",
    "start": 75.877,
    "end": 79.2,
    "transIn": "C",
    "transDesc": "垂眸视线接音箱→节拍器"
  },
  {
    "id": "S31",
    "start": 79.2,
    "end": 82.733,
    "transIn": "C",
    "transDesc": "节拍摆幅匹配迈步"
  },
  {
    "id": "S32",
    "start": 82.733,
    "end": 86.163,
    "transIn": "D",
    "transDesc": "砖墙门柱前景扫过"
  },
  {
    "id": "S33",
    "start": 86.163,
    "end": 86.721,
    "transIn": "E",
    "transDesc": "急推撞停全屏定格"
  },
  {
    "id": "S34",
    "start": 86.721,
    "end": 87.45,
    "transIn": "E",
    "transDesc": "双鼓点撞帧快切"
  },
  {
    "id": "S35",
    "start": 87.45,
    "end": 89.583,
    "transIn": "A",
    "transDesc": "迈步倚桌动作顺接"
  },
  {
    "id": "S36",
    "start": 89.583,
    "end": 91.7,
    "transIn": "A",
    "transDesc": "推书抄琴动作顺接"
  },
  {
    "id": "S37",
    "start": 91.7,
    "end": 93.582,
    "transIn": "D",
    "transDesc": "暖橘音浪→前景行人擦除"
  },
  {
    "id": "S38",
    "start": 93.582,
    "end": 96.444,
    "transIn": "A",
    "transDesc": "行走驻足视线顺接"
  },
  {
    "id": "S39",
    "start": 96.444,
    "end": 99.3,
    "transIn": "B",
    "transDesc": "头衔贴纸翻面切理论书"
  },
  {
    "id": "S40",
    "start": 99.3,
    "end": 102.3,
    "transIn": "A",
    "transDesc": "悬笔落叉连续动作"
  },
  {
    "id": "S41",
    "start": 102.3,
    "end": 105.36,
    "transIn": "B",
    "transDesc": "旧报纸墙面撕幕揭场"
  },
  {
    "id": "S42",
    "start": 105.36,
    "end": 107.3,
    "transIn": "A",
    "transDesc": "推镜落定颁奖台"
  },
  {
    "id": "S43",
    "start": 107.3,
    "end": 109.45,
    "transIn": "A",
    "transDesc": "举杯收手切近景致辞"
  },
  {
    "id": "S44",
    "start": 109.45,
    "end": 112.431,
    "transIn": "D",
    "transDesc": "闪光灯白光过渡"
  },
  {
    "id": "S45",
    "start": 112.431,
    "end": 114.84,
    "transIn": "A",
    "transDesc": "放下玩偶起身背跟"
  },
  {
    "id": "S46",
    "start": 114.84,
    "end": 117.587,
    "transIn": "B",
    "transDesc": "门框撕纸切今昔分屏"
  },
  {
    "id": "S47",
    "start": 117.587,
    "end": 121.96,
    "transIn": "B",
    "transDesc": "右屏推满破框登台"
  },
  {
    "id": "S48",
    "start": 121.96,
    "end": 125.018,
    "transIn": "E",
    "transDesc": "冲门鼓花撞拍硬切"
  },
  {
    "id": "S49",
    "start": 125.018,
    "end": 128.441,
    "transIn": "A",
    "transDesc": "扫弦重拍切入微距"
  },
  {
    "id": "S50",
    "start": 128.441,
    "end": 131.2,
    "transIn": "C",
    "transDesc": "音波纹牵引三格拼贴"
  },
  {
    "id": "S51",
    "start": 131.2,
    "end": 134.725,
    "transIn": "E",
    "transDesc": "三格合拢撞拍逆光"
  },
  {
    "id": "S52",
    "start": 134.725,
    "end": 137.584,
    "transIn": "A",
    "transDesc": "逆光高音拉升全景"
  },
  {
    "id": "S53",
    "start": 137.584,
    "end": 139.95,
    "transIn": "C",
    "transDesc": "荧光海光点匹配车流灯火"
  },
  {
    "id": "S54",
    "start": 139.95,
    "end": 143.301,
    "transIn": "D",
    "transDesc": "伞缘下压切入低弯吉他"
  },
  {
    "id": "S55",
    "start": 143.301,
    "end": 146.721,
    "transIn": "B",
    "transDesc": "甩头动势翻开记忆画页"
  },
  {
    "id": "S56",
    "start": 146.721,
    "end": 150.06,
    "transIn": "B",
    "transDesc": "末页合拢回归舞台特写"
  },
  {
    "id": "S57",
    "start": 150.06,
    "end": 153.01,
    "transIn": "A",
    "transDesc": "推镜稳步走出延伸台"
  },
  {
    "id": "S58",
    "start": 153.01,
    "end": 155.5,
    "transIn": "A",
    "transDesc": "步停抬麦顺切特写"
  },
  {
    "id": "S59",
    "start": 155.5,
    "end": 159.0,
    "transIn": "E",
    "transDesc": "吸气爆发撞切暖彩风暴"
  },
  {
    "id": "S60",
    "start": 159.0,
    "end": 162.158,
    "transIn": "D",
    "transDesc": "剥落报纸碎片扫屏切乐队"
  },
  {
    "id": "S61",
    "start": 162.158,
    "end": 165.0,
    "transIn": "C",
    "transDesc": "声波圆环匹配圆形主台"
  },
  {
    "id": "S62",
    "start": 165.0,
    "end": 168.5,
    "transIn": "E",
    "transDesc": "俯拍急降撞拍侧面嘶吼"
  },
  {
    "id": "S63",
    "start": 168.5,
    "end": 172.4,
    "transIn": "A",
    "transDesc": "嘶吼收气切全场熄灯"
  },
  {
    "id": "S64",
    "start": 172.4,
    "end": 176.8,
    "transIn": "F",
    "transDesc": "单光呼吸微溶（克制第1处）"
  },
  {
    "id": "S65",
    "start": 176.8,
    "end": 181.5,
    "transIn": "C",
    "transDesc": "钢蓝星光点匹配卡带红灯"
  },
  {
    "id": "S66",
    "start": 181.5,
    "end": 185.7,
    "transIn": "C",
    "transDesc": "按键弹停轻响切回单光"
  },
  {
    "id": "S67",
    "start": 185.7,
    "end": 188.4,
    "transIn": "A",
    "transDesc": "闭眼睁眸视线望向台下"
  },
  {
    "id": "S68",
    "start": 188.4,
    "end": 191.0,
    "transIn": "A",
    "transDesc": "对望蓄力切 3D 转身"
  },
  {
    "id": "S69",
    "start": 191.0,
    "end": 194.159,
    "transIn": "E",
    "transDesc": "3D转身正面定格撞拍爆闪"
  },
  {
    "id": "S70",
    "start": 194.159,
    "end": 197.59,
    "transIn": "A",
    "transDesc": "举手落弦顺切英雄仰拍"
  },
  {
    "id": "S71",
    "start": 197.59,
    "end": 200.446,
    "transIn": "A",
    "transDesc": "跨光束视线正反打"
  },
  {
    "id": "S72",
    "start": 200.446,
    "end": 203.75,
    "transIn": "A",
    "transDesc": "微笑闭目接末句缓拉"
  },
  {
    "id": "S73",
    "start": 203.75,
    "end": 207.2,
    "transIn": "A",
    "transDesc": "伴奏退潮无缝拉出全景"
  },
  {
    "id": "S74",
    "start": 207.2,
    "end": 212.4,
    "transIn": "F",
    "transDesc": "荧光灯海溶回破晓窗景（克制第2处）"
  },
  {
    "id": "S75",
    "start": 212.4,
    "end": 217.641,
    "transIn": "A",
    "transDesc": "落杯视线切桌面团圆"
  },
  {
    "id": "S76",
    "start": 217.641,
    "end": 222.5,
    "transIn": "A",
    "transDesc": "柔和拉远还原 S01 全景"
  },
  {
    "id": "S77",
    "start": 222.5,
    "end": 227.553,
    "transIn": "F",
    "transDesc": "延续缓退淡入暖炭黑（克制第3处）"
  }
];

  const BEAT_TIMES = [0.435, 1.01, 1.579, 2.159, 2.723, 3.303, 3.866, 4.441, 5.016, 5.59, 6.153, 6.728, 7.297, 7.872, 8.44, 9.015, 9.584, 10.159, 10.728, 11.302, 11.86, 12.446, 13.009, 13.589, 14.158, 14.721, 15.296, 15.877, 16.428, 17.009, 17.583, 18.158, 18.727, 19.296, 19.859, 20.445, 21.014, 21.589, 22.152, 22.732, 23.301, 23.876, 24.439, 25.014, 25.583, 26.157, 26.726, 27.301, 27.87, 28.444, 29.002, 29.588, 30.151, 30.732, 31.295, 31.869, 32.444, 33.007, 33.582, 34.162, 34.725, 35.289, 35.869, 36.444, 37.013, 37.587, 38.145, 38.731, 39.3, 39.874, 40.443, 41.018, 41.587, 42.162, 42.725, 43.299, 43.868, 44.437, 45.006, 45.587, 46.161, 46.73, 47.305, 47.874, 48.448, 49.023, 49.592, 50.161, 50.73, 51.304, 51.879, 52.448, 53.017, 53.586, 54.155, 54.729, 55.298, 55.873, 56.448, 57.017, 57.591, 58.16, 58.729, 59.304, 59.873, 60.436, 61.016, 61.591, 62.16, 62.729, 63.298, 63.872, 64.447, 65.022, 65.596, 66.165, 66.74, 67.309, 67.878, 68.447, 69.01, 69.59, 70.165, 70.734, 71.308, 71.872, 72.452, 73.021, 73.59, 74.165, 74.739, 75.308, 75.877, 76.475, 77.05, 77.589, 78.158, 78.733, 79.302, 79.871, 80.44, 81.014, 81.583, 82.158, 82.733, 83.296, 83.87, 84.439, 85.014, 85.583, 86.163, 86.727, 87.295, 87.864, 88.445, 89.02, 89.583, 90.157, 90.732, 91.301, 91.876, 92.444, 93.013, 93.588, 94.145, 94.726, 95.3, 95.869, 96.444, 97.013, 97.588, 98.157, 98.731, 99.3, 99.869, 100.444, 101.013, 101.587, 102.156, 102.731, 103.3, 103.874, 104.443, 105.012, 105.587, 106.162, 106.731, 107.299, 107.874, 108.443, 109.018, 109.587, 110.161, 110.724, 111.235, 111.874, 112.431, 113.012, 113.586, 114.161, 114.73, 115.304, 115.868, 116.442, 117.011, 117.586, 118.085, 118.729, 119.304, 119.873, 120.442, 121.017, 121.591, 122.16, 122.717, 123.304, 123.878, 124.447, 125.022, 125.591, 126.16, 126.735, 127.303, 127.872, 128.441, 129.016, 129.591, 130.165, 130.734, 131.303, 131.872, 132.452, 133.01, 133.59, 134.159, 134.734, 135.308, 135.872, 136.446, 137.015, 137.584, 138.147, 138.733, 139.308, 139.877, 140.446, 141.021, 141.589, 142.158, 142.733, 143.302, 143.877, 144.446, 145.026, 145.589, 146.164, 146.721, 147.307, 147.876, 148.451, 149.02, 149.589, 150.163, 150.732, 151.301, 151.882, 152.451, 153.025, 153.583, 154.157, 154.726, 155.312, 155.876, 156.444, 157.019, 157.582, 158.157, 158.72, 159.3, 159.864, 160.421, 161.007, 161.588, 162.151, 162.725, 163.306, 163.875, 164.444, 165.018, 165.593, 166.168, 166.737, 167.306, 167.874, 168.449, 169.024, 169.593, 170.167, 170.736, 171.305, 171.88, 172.455, 173.018, 173.598, 174.161, 174.66, 175.166, 175.676, 176.21, 176.657, 177.238, 177.882, 178.469, 179.043, 179.577, 180.187, 180.75, 181.325, 181.853, 182.439, 183.025, 183.577, 184.14, 184.709, 185.266, 185.847, 186.439, 187.019, 187.582, 188.157, 188.755, 189.243, 189.864, 190.293, 190.729, 191.303, 191.878, 192.441, 193.016, 193.591, 194.159, 194.734, 195.309, 195.878, 196.452, 197.01, 197.59, 198.165, 198.734, 199.308, 199.872, 200.446, 201.021, 201.59, 202.165];

  function parseSrtTime(ts) {
    const m = ts.trim().match(/(\d+):(\d+):(\d+)[,\.](\d+)/);
    if (!m) return 0;
    return parseInt(m[1], 10) * 3600 + parseInt(m[2], 10) * 60 + parseInt(m[3], 10) + parseInt(m[4], 10) / 1000.0;
  }

  function parseSRT(srtText) {
    const blocks = srtText.replace(/\r/g, '').trim().split(/\n\s*\n/);
    const cues = [];
    for (const blk of blocks) {
      const lines = blk.split('\n').map(l => l.trim()).filter(Boolean);
      if (lines.length < 3) continue;
      const tm = lines[1].split('-->');
      if (tm.length !== 2) continue;
      cues.push({
        index: parseInt(lines[0], 10) || (cues.length + 1),
        start: parseSrtTime(tm[0]),
        end: parseSrtTime(tm[1]),
        text: lines.slice(2).join(' ')
      });
    }
    return cues;
  }

  function getActiveLyric(cues, t) {
    for (let i = 0; i < cues.length; i++) {
      const c = cues[i];
      if (t >= c.start && t <= c.end) {
        const fadeIn = Math.min(1, (t - c.start) / 0.14);
        const fadeOut = Math.min(1, (c.end - t) / 0.14);
        return { text: c.text, alpha: Math.max(0, Math.min(fadeIn, fadeOut)), index: c.index };
      }
    }
    return null;
  }

  function findShotAt(t) {
    const tc = Math.max(0, Math.min(DURATION_S - 0.0001, t));
    for (let i = 0; i < SHOTS_TIMING.length; i++) {
      const s = SHOTS_TIMING[i];
      if (tc >= s.start && tc < s.end) {
        const dur = Math.max(0.001, s.end - s.start);
        return { idx: i, shot: s, localT: tc - s.start, tNorm: (tc - s.start) / dur, dur };
      }
    }
    const last = SHOTS_TIMING.length - 1;
    const s = SHOTS_TIMING[last];
    return { idx: last, shot: s, localT: s.end - s.start, tNorm: 1.0, dur: s.end - s.start };
  }

  // Continuous musical beat phase (0..1 per beat, aligned to 105 BPM & audio_analysis.json)
  function getBeatInfo(t) {
    const beatFloat = Math.max(0, (t - FIRST_BEAT_S) / BEAT_S);
    const beatNum = Math.floor(beatFloat);
    const beatPhase = beatFloat - beatNum;
    // Sharp decaying pulse right on each beat hit (1.0 -> 0.0)
    const pulse = Math.exp(-beatPhase * 5.2);
    // Smooth sinusoidal pendulum swing (-1..+1, one half-swing per beat!)
    const swing = Math.sin(beatFloat * Math.PI);
    return { beatNum, beatPhase, pulse, swing };
  }

  global.MVTimeline = {
    DURATION_S, FPS, TOTAL_FRAMES, BPM, BEAT_S, FIRST_BEAT_S,
    SHOTS_TIMING, BEAT_TIMES, parseSRT, getActiveLyric, findShotAt, getBeatInfo
  };
})(typeof window !== 'undefined' ? window : globalThis);
