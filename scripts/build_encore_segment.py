import os, subprocess, json, re
from PIL import Image, ImageDraw, ImageFont, ImageFilter

home = os.environ["USERPROFILE"]
brain = os.path.join(home, ".gemini", "antigravity", "brain", "9eb73c93-5e00-4e71-8951-a791465788c2")
proj = os.path.join(home, ".gemini", "antigravity", "scratch", "zuoqujia-mv")
src_vid = os.path.join(brain, ".user_uploaded", "media_1798283410633_d3502005.mp4")
work = os.path.join(brain, "scratch", "encore_build")
os.makedirs(work, exist_ok=True)

W, H = 1920, 1080

def load_font(candidates, size):
    for c in candidates:
        p = os.path.join("C:/Windows/Fonts", c)
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()

f_serif_lg = load_font(["simkai.ttf", "STKAITI.TTF", "msyhbd.ttc"], 96)
f_serif_md = load_font(["simkai.ttf", "STKAITI.TTF", "msyhbd.ttc"], 52)
f_sans_md  = load_font(["msyhbd.ttc", "msyh.ttc"], 28)
f_sans_sm  = load_font(["msyh.ttc", "msyhbd.ttc"], 22)
f_mono_md  = load_font(["consolab.ttf", "msyhbd.ttc"], 20)
f_mono_sm  = load_font(["consola.ttf", "msyh.ttc"], 16)

# 1. Generate Encore Title Card PNG (3.5s)
def make_card(out_path, eyebrow, title, sub1, sub2):
    im = Image.new("RGB", (W, H), (16, 14, 14))
    # Subtle warm spotlight radial gradient
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    for r, a in [(540, 14), (380, 22), (220, 28)]:
        gd.ellipse((W//2 - r, H//2 - int(r*0.75), W//2 + r, H//2 + int(r*0.75)), fill=(255, 198, 118, a))
    glow = glow.filter(ImageFilter.GaussianBlur(70))
    im = Image.alpha_composite(im.convert("RGBA"), glow).convert("RGB")
    d = ImageDraw.Draw(im)

    # Subtle 35mm sprocket holes on outer margins
    for sy in range(44, H - 40, 92):
        d.rounded_rectangle((42, sy, 76, sy + 52), radius=6, fill=(46, 40, 34))
        d.rounded_rectangle((W - 76, sy, W - 42, sy + 52), radius=6, fill=(46, 40, 34))

    d.text((W//2, 340), eyebrow, font=f_mono_md, fill=(242, 206, 138), anchor="mm")
    d.line((W//2 - 220, 376, W//2 + 220, 376), fill=(210, 172, 108), width=2)
    d.text((W//2, 485), title, font=f_serif_lg, fill=(255, 248, 232), anchor="mm")
    d.text((W//2, 595), sub1, font=f_sans_md, fill=(238, 220, 188), anchor="mm")
    if sub2:
        d.text((W//2, 660), sub2, font=f_sans_sm, fill=(178, 162, 138), anchor="mm")
    im.save(out_path, "PNG")

title_png = os.path.join(work, "encore_title.png")
make_card(
    title_png,
    "POST-CREDIT ENCORE · 片尾隐藏安可彩蛋",
    "《乐  团》",
    "李荣浩「黑马」世界巡回演唱会现场 · 致敬每一支点燃青春的摇滚乐团",
    "前方 53 秒完整高燃现场原声（已智能对齐正片响度）"
)

end_png = os.path.join(work, "encore_end.png")
make_card(
    end_png,
    "DARK HORSE WORLD TOUR · 完",
    "乾坤未定 · 你我皆黑马",
    "《作曲家》 × 《乐团》 · 全图典藏终极版",
    "献给每一个把孤独写成歌的人"
)

# 2. Generate transparent 1920x1080 35mm cinema overlay PNG for the 53.3s vertical concert clip
# Foreground video will be scaled to 504x896 placed at x=(1920-504)//2=708, y=42 (bottom=938, clearing y=960..1080!)
ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
od = ImageDraw.Draw(ov)

# Dark translucent vignette & bottom subtitle bar gradient
for y in range(940, H):
    a = int(190 * (y - 940) / (H - 940))
    od.line((0, y, W, y), fill=(12, 11, 14, a))

# 35mm sprocket holes along left & right edges
for sy in range(44, H - 40, 92):
    od.rounded_rectangle((40, sy, 74, sy + 50), radius=6, fill=(255, 240, 212, 34))
    od.rounded_rectangle((W - 74, sy, W - 40, sy + 50), radius=6, fill=(255, 240, 212, 34))

# Crisp warm ivory cinema border around 504x896 portrait window (x=708..1212, y=42..938)
bx0, by0, bx1, by1 = 708, 42, 708 + 504, 42 + 896
# Outer soft shadow halo (drawn outside the transparent center!)
od.rectangle((bx0 - 12, by0 - 12, bx1 + 12, by1 + 12), outline=(247, 241, 228, 245), width=11)
od.rectangle((bx0 - 1, by0 - 1, bx1 + 1, by1 + 1), outline=(255, 236, 198, 110), width=2)

# Top-left badge
od.rounded_rectangle((116, 44, 466, 98), radius=10, fill=(14, 13, 18, 178), outline=(255, 218, 146, 115), width=2)
od.ellipse((134, 65, 146, 77), fill=(255, 110, 88, 240))
od.text((160, 71), "ENCORE LIVE · 《乐团》", font=f_sans_sm, fill=(255, 242, 212, 242), anchor="lm")

# Top-right badge
od.rounded_rectangle((W - 506, 44, W - 116, 98), radius=10, fill=(14, 13, 18, 178), outline=(255, 218, 146, 115), width=2)
od.text((W - 138, 71), "「黑马」世界巡回演唱会 · 现场实拍", font=f_sans_sm, fill=(255, 232, 182, 235), anchor="rm")

# Left darkroom margin subtle rock-legends tribute column
tribute_lines = [
    ("TRIBUTE TO ROCK LEGENDS", True),
    ("BEATLES · QUEEN", False),
    ("PINK FLOYD · RADIOHEAD", False),
    ("COLDPLAY · LED ZEPPELIN", False),
    ("LINKIN PARK · BEYOND", False),
    ("EAGLES · 黑豹 · 唐朝", False),
    ("致敬每一支点燃青春的乐团", False),
]
ty = 310
for text, is_hdr in tribute_lines:
    od.text((126, ty), text, font=(f_mono_md if is_hdr else f_sans_sm),
            fill=((255, 222, 152, 215) if is_hdr else (238, 224, 198, 155)), anchor="lm")
    ty += 48 if is_hdr else 40

# Right darkroom margin subtle live archive stamp
right_lines = [
    ("ONE-MAN BAND → FULL ARENA", True),
    ("LIVE UNCUT · 53 SEC ENCORE", False),
    ("AUDIO MASTERED · -8.9 LUFS", False),
]
ry = 740
for text, is_hdr in right_lines:
    od.text((W - 126, ry), text, font=(f_mono_md if is_hdr else f_mono_sm),
            fill=((255, 222, 152, 200) if is_hdr else (220, 208, 188, 145)), anchor="rm")
    ry += 34

overlay_png = os.path.join(work, "encore_overlay.png")
ov.save(overlay_png, "PNG")
print("Generated title/end/overlay PNGs cleanly!")

# 3. Write synced ASS subtitles for the 53.3s live 《乐团》 clip (strictly in bottom 120px safe zone!)
ass_path = os.path.join(work, "encore_subs.ass")
ass_content = """[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: LiveSub,Microsoft YaHei,44,&H00EEFAFF,&H000000FF,&H000C0E12,&H80000000,1,0,0,0,100,100,1,0,1,3.2,1.2,2,80,80,34,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 0,0:00:00.80,0:00:08.00,LiveSub,,0,0,0,,— Beatles · Queen · Pink Floyd · Radiohead · Coldplay —
Dialogue: 0,0:00:08.00,0:00:15.80,LiveSub,,0,0,0,,— Led Zeppelin · Linkin Park · Beyond · Eagles · 黑豹 —
Dialogue: 0,0:00:15.80,0:00:23.40,LiveSub,,0,0,0,,— Beatles · Queen · Pink Floyd · Radiohead · Coldplay —
Dialogue: 0,0:00:23.40,0:00:31.20,LiveSub,,0,0,0,,— Led Zeppelin · Linkin Park · Beyond · Eagles · 黑豹 —
Dialogue: 0,0:00:31.20,0:00:38.80,LiveSub,,0,0,0,,— Beatles · Queen · Pink Floyd · Radiohead · Coldplay —
Dialogue: 0,0:00:38.80,0:00:45.70,LiveSub,,0,0,0,,— Led Zeppelin · Linkin Park · Beyond · Eagles · 黑豹 —
Dialogue: 0,0:00:46.10,0:00:49.50,LiveSub,,0,0,0,,— 喔哦哦 ——
Dialogue: 0,0:00:49.50,0:00:53.20,LiveSub,,0,0,0,,— 我们的青春 都在《乐团》 —
"""
with open(ass_path, "w", encoding="utf-8") as f:
    f.write(ass_content)

# 4. Measure 2-pass loudnorm stats for src_vid audio (stereo upmixed, targeting I=-8.9 LUFS!)
print("Measuring 2-pass loudnorm on live concert clip...")
p1 = subprocess.run([
    "ffmpeg", "-nostats", "-i", src_vid,
    "-af", "pan=stereo|c0=c0|c1=c0,aresample=44100,loudnorm=I=-8.9:TP=-1.0:LRA=9:print_format=json",
    "-f", "null", "-"
], capture_output=True)
err1 = p1.stderr.decode("utf-8", errors="replace")
m = re.search(r"\{\s*\"input_i\".*?\}", err1, re.S)
stats = json.loads(m.group(0))
print("Loudnorm pass1:", stats["input_i"], "->", stats["target_offset"])

# 5. Render Part B1: Title Card (3.5s, 1920x1080 @ 30fps, stereo silence 44100Hz AAC 320k)
part_title = os.path.join(work, "part_title.mp4")
subprocess.run([
    "ffmpeg", "-y",
    "-loop", "1", "-framerate", "30", "-t", "3.5", "-i", title_png,
    "-f", "lavfi", "-t", "3.5", "-i", "anullsrc=channel_layout=stereo:sample_rate=44100",
    "-vf", "fade=t=in:st=0:d=0.65,fade=t=out:st=2.85:d=0.65,format=yuv420p",
    "-c:v", "libx264", "-profile:v", "high", "-crf", "17", "-preset", "medium", "-r", "30",
    "-c:a", "aac", "-b:a", "320k", "-ar", "44100", "-ac", "2",
    "-shortest", part_title
], check=True)

# 6. Render Part B2: 53.31s Live Concert Clip with blurred 16:9 backdrop + 504x896 centered foreground + overlay + ASS subs + loudnorm!
part_live = os.path.join(work, "part_live.mp4")
ass_escaped = ass_path.replace("\\", "/").replace(":", "\\:")
af_str = (
    f"pan=stereo|c0=c0|c1=c0,aresample=44100,"
    f"loudnorm=I=-8.9:TP=-1.0:LRA=9:measured_I={stats['input_i']}:measured_TP={stats['input_tp']}:"
    f"measured_LRA={stats['input_lra']}:measured_thresh={stats['input_thresh']}:offset={stats['target_offset']}:linear=true,"
    f"afade=t=in:st=0:d=0.35,afade=t=out:st=52.5:d=0.80"
)
vf_str = (
    f"[0:v]fps=30,scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,"
    f"gblur=sigma=32,eq=brightness=-0.22:saturation=1.18[bg];"
    f"[0:v]fps=30,scale=504:896:flags=lanczos[fg];"
    f"[bg][fg]overlay=708:42:shortest=1[comp];"
    f"[comp][1:v]overlay=0:0[ov];"
    f"[ov]ass='{ass_escaped}',fade=t=in:st=0:d=0.45,fade=t=out:st=52.55:d=0.75,format=yuv420p[vout]"
)
subprocess.run([
    "ffmpeg", "-y",
    "-i", src_vid,
    "-i", overlay_png,
    "-filter_complex", vf_str,
    "-map", "[vout]", "-map", "0:a",
    "-af", af_str,
    "-c:v", "libx264", "-profile:v", "high", "-crf", "17", "-preset", "medium", "-r", "30",
    "-c:a", "aac", "-b:a", "320k", "-ar", "44100", "-ac", "2",
    part_live
], check=True)

# 7. Render Part B3: Final Sign-off Card (2.2s)
part_end = os.path.join(work, "part_end.mp4")
subprocess.run([
    "ffmpeg", "-y",
    "-loop", "1", "-framerate", "30", "-t", "2.2", "-i", end_png,
    "-f", "lavfi", "-t", "2.2", "-i", "anullsrc=channel_layout=stereo:sample_rate=44100",
    "-vf", "fade=t=in:st=0:d=0.55,fade=t=out:st=1.55:d=0.65,format=yuv420p",
    "-c:v", "libx264", "-profile:v", "high", "-crf", "17", "-preset", "medium", "-r", "30",
    "-c:a", "aac", "-b:a", "320k", "-ar", "44100", "-ac", "2",
    "-shortest", part_end
], check=True)

# 8. Concat Encore parts into encore_full.mp4
concat_txt = os.path.join(work, "encore_concat.txt")
with open(concat_txt, "w", encoding="utf-8") as f:
    for p in [part_title, part_live, part_end]:
        f.write(f"file '{p.replace(chr(92), '/')}'\n")

encore_full = os.path.join(work, "encore_full.mp4")
subprocess.run([
    "ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", concat_txt,
    "-c", "copy", encore_full
], check=True)

# 9. Measure ebur128 of part_live and extract 4 QC frames of the Encore!
p_chk = subprocess.run(["ffmpeg", "-nostats", "-i", part_live, "-filter_complex", "ebur128", "-f", "null", "-"], capture_output=True)
err_chk = p_chk.stderr.decode("utf-8", errors="replace")
ms = re.findall(r"I:\s*(-?\d+\.\d+)\s*LUFS", err_chk)
print("Encore live ebur128 I:", ms[-1] if ms else "N/A", "LUFS")

qc_spots = [("1.6", "Title"), ("10.0", "Live_Purple"), ("36.0", "Live_Kneel"), ("54.2", "Live_Chorus_Gold"), ("57.8", "EndCard")]
tw, th, pad = 640, 360, 12
sheet = Image.new("RGB", (3 * tw + 4 * pad, 2 * th + 3 * pad), (15, 14, 18))
for idx, (ts, nm) in enumerate(qc_spots):
    fp = os.path.join(work, f"qc_{nm}.jpg")
    subprocess.run(["ffmpeg", "-y", "-ss", ts, "-i", encore_full, "-frames:v", "1", "-q:v", "2", fp],
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
    im = Image.open(fp).resize((tw, th), Image.Resampling.LANCZOS)
    r, c = divmod(idx, 3)
    sheet.paste(im, (pad + c * (tw + pad), pad + r * (th + pad)))

qc_out = os.path.join(work, "encore_qc_sheet.jpg")
sheet.save(qc_out, "JPEG", quality=92)
print("SUCCESS! Built encore_full.mp4 and", qc_out)
