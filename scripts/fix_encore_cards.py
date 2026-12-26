import os, subprocess
from PIL import Image, ImageDraw, ImageFont, ImageFilter

home = os.environ["USERPROFILE"]
brain = os.path.join(home, ".gemini", "antigravity", "brain", "9eb73c93-5e00-4e71-8951-a791465788c2")
work = os.path.join(brain, "scratch", "encore_build")
W, H = 1920, 1080

def load_font(candidates, size):
    for c in candidates:
        p = os.path.join("C:/Windows/Fonts", c)
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()

f_serif_lg = load_font(["simkai.ttf", "STKAITI.TTF", "msyhbd.ttc"], 96)
f_eyebrow  = load_font(["msyhbd.ttc", "msyh.ttc"], 24)
f_sans_md  = load_font(["msyhbd.ttc", "msyh.ttc"], 28)
f_sans_sm  = load_font(["msyh.ttc", "msyhbd.ttc"], 22)

def make_card(out_path, eyebrow, title, sub1, sub2):
    im = Image.new("RGB", (W, H), (16, 14, 14))
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    for r, a in [(540, 14), (380, 22), (220, 28)]:
        gd.ellipse((W//2 - r, H//2 - int(r*0.75), W//2 + r, H//2 + int(r*0.75)), fill=(255, 198, 118, a))
    glow = glow.filter(ImageFilter.GaussianBlur(70))
    im = Image.alpha_composite(im.convert("RGBA"), glow).convert("RGB")
    d = ImageDraw.Draw(im)

    for sy in range(44, H - 40, 92):
        d.rounded_rectangle((42, sy, 76, sy + 52), radius=6, fill=(46, 40, 34))
        d.rounded_rectangle((W - 76, sy, W - 42, sy + 52), radius=6, fill=(46, 40, 34))

    d.text((W//2, 338), eyebrow, font=f_eyebrow, fill=(242, 206, 138), anchor="mm")
    d.line((W//2 - 260, 376, W//2 + 260, 376), fill=(210, 172, 108), width=2)
    d.text((W//2, 485), title, font=f_serif_lg, fill=(255, 248, 232), anchor="mm")
    d.text((W//2, 595), sub1, font=f_sans_md, fill=(238, 220, 188), anchor="mm")
    if sub2:
        d.text((W//2, 660), sub2, font=f_sans_sm, fill=(178, 162, 138), anchor="mm")
    im.save(out_path, "PNG")

title_png = os.path.join(work, "encore_title.png")
end_png   = os.path.join(work, "encore_end.png")
make_card(
    title_png,
    "POST-CREDIT ENCORE · 片尾隐藏安可彩蛋",
    "《乐  团》",
    "李荣浩「黑马」世界巡回演唱会现场 · 致敬每一支点燃青春的摇滚乐团",
    "前方 53 秒完整高燃现场原声（已智能对齐正片响度）"
)
make_card(
    end_png,
    "DARK HORSE WORLD TOUR · 全片完",
    "乾坤未定 · 你我皆黑马",
    "《作曲家》 × 《乐团》 · 全图典藏终极版",
    "献给每一个把孤独写成歌的人"
)

part_title = os.path.join(work, "part_title.mp4")
part_end   = os.path.join(work, "part_end.mp4")
for png, mp4_out, dur, fo in [(title_png, part_title, "3.5", "2.85"), (end_png, part_end, "2.2", "1.55")]:
    subprocess.run([
        "ffmpeg", "-y",
        "-loop", "1", "-framerate", "30", "-t", dur, "-i", png,
        "-f", "lavfi", "-t", dur, "-i", "anullsrc=channel_layout=stereo:sample_rate=44100",
        "-vf", f"fade=t=in:st=0:d=0.60,fade=t=out:st={fo}:d=0.65,format=yuv420p",
        "-c:v", "libx264", "-profile:v", "high", "-crf", "17", "-preset", "medium", "-r", "30",
        "-c:a", "aac", "-b:a", "320k", "-ar", "44100", "-ac", "2",
        "-shortest", mp4_out
    ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

# Side-by-side quick visual check of fixed title & end cards
chk = Image.new("RGB", (1920, 540), (14, 14, 18))
chk.paste(Image.open(title_png).resize((960, 540), Image.Resampling.LANCZOS), (0, 0))
chk.paste(Image.open(end_png).resize((960, 540), Image.Resampling.LANCZOS), (960, 0))
chk_path = os.path.join(work, "fixed_cards_check.jpg")
chk.save(chk_path, "JPEG", quality=92)
print("Fixed title & end cards cleanly ->", chk_path)
