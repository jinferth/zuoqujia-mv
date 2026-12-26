import os, shutil, subprocess, re
from PIL import Image, ImageDraw

home = os.environ["USERPROFILE"]
proj = os.path.join(home, ".gemini", "antigravity", "scratch", "zuoqujia-mv")
brain = os.path.join(home, ".gemini", "antigravity", "brain", "9eb73c93-5e00-4e71-8951-a791465788c2")
work = os.path.join(brain, "scratch", "encore_build")
verify_dir = os.path.join(brain, "scratch", "final_encore_verify")
os.makedirs(verify_dir, exist_ok=True)

final_mp4 = os.path.join(proj, "作曲家-李荣浩-MV.mp4")
main_backup = os.path.join(work, "main_mv_clean.mp4")
mp3 = os.path.join(proj, "作曲家-李荣浩.mp3")

part_title = os.path.join(work, "part_title.mp4")
part_live  = os.path.join(work, "part_live.mp4")
part_end   = os.path.join(work, "part_end.mp4")

# 1. Back up freshly rendered main MV (without 5 styles, with superfan eggs)
shutil.copy2(final_mp4, main_backup)
print(f"Backed up clean main MV: {os.path.getsize(main_backup)/1024/1024:.2f} MB")

# 2. Check main MV duration & audio sample rate
def probe_dur(p):
    out = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", p],
        text=True
    ).strip()
    return float(out)

d_main  = probe_dur(main_backup)
d_title = probe_dur(part_title)
d_live  = probe_dur(part_live)
d_end   = probe_dur(part_end)
print(f"Durations: main={d_main:.3f}s, title={d_title:.3f}s, live={d_live:.3f}s, end={d_end:.3f}s | total={d_main+d_title+d_live+d_end:.3f}s")

# 3. Lossless video concat (-c:v copy) into temp video-only stream
vconcat_txt = os.path.join(work, "all_vconcat.txt")
with open(vconcat_txt, "w", encoding="utf-8") as f:
    for p in [main_backup, part_title, part_live, part_end]:
        f.write(f"file '{p.replace(chr(92), '/')}'\n")

merged_v = os.path.join(work, "merged_video_only.mp4")
subprocess.run([
    "ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", vconcat_txt,
    "-an", "-c:v", "copy", merged_v
], check=True)

# 4. Clean monotonic stereo audio master:
#    Main MV original MP3 (0 dB, -8.90 LUFS) + 3.5s silence + Encore live (+2.0 dB soft-limited -> ~-9.0 LUFS) + 2.2s silence
merged_tmp = os.path.join(work, "final_merged.mp4")
af_complex = (
    "[1:a]aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo[a0];"
    "[2:a]aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo[a1];"
    "[3:a]aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo,volume=2.1dB,alimiter=limit=0.92:attack=5:release=50[a2];"
    "[4:a]aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo[a3];"
    "[a0][a1][a2][a3]concat=n=4:v=0:a=1[aout]"
)
subprocess.run([
    "ffmpeg", "-y",
    "-i", merged_v,
    "-i", main_backup,
    "-i", part_title,
    "-i", part_live,
    "-i", part_end,
    "-filter_complex", af_complex,
    "-map", "0:v:0", "-map", "[aout]",
    "-c:v", "copy",
    "-c:a", "aac", "-b:a", "320k", "-ar", "44100", "-ac", "2",
    "-movflags", "+faststart",
    merged_tmp
], check=True)

shutil.move(merged_tmp, final_mp4)
print(f"Moved final merged MP4 -> {final_mp4} ({os.path.getsize(final_mp4)/1024/1024:.2f} MB)")

# 5. Final ffprobe + ebur128 loudness measurements
probe = subprocess.check_output([
    "ffprobe", "-v", "error", "-show_entries",
    "format=duration,size,bit_rate:stream=codec_name,width,height,r_frame_rate,bit_rate,sample_rate,channels",
    "-of", "default=noprint_wrappers=1", final_mp4
], text=True)
print("=== FINAL FFPROBE ===")
print(probe.strip())

def measure_i(path, ss=None, t=None):
    cmd = ["ffmpeg", "-nostats"]
    if ss is not None: cmd += ["-ss", str(ss)]
    if t is not None:  cmd += ["-t", str(t)]
    cmd += ["-i", path, "-filter_complex", "ebur128", "-f", "null", "-"]
    p = subprocess.run(cmd, capture_output=True)
    err = p.stderr.decode("utf-8", errors="replace")
    ms = re.findall(r"I:\s*(-?\d+\.\d+)\s*LUFS", err)
    return float(ms[-1]) if ms else None

i_orig  = measure_i(mp3)
i_main  = measure_i(final_mp4, ss=0, t=d_main)
i_enc   = measure_i(final_mp4, ss=d_main + d_title, t=d_live)
i_total = measure_i(final_mp4)
print(f"=== EBUR128 === Orig MP3: {i_orig:.2f} | Main Segment: {i_main:.2f} (|dI|={abs(i_orig-i_main):.2f} LU) | Encore Live: {i_enc:.2f} | Combined Total: {i_total:.2f}")

# 6. Extract 6 baked spot frames directly from final_mp4 for visual inspection
spots = [
    ("2.0",               "01_S01_clean_superfan", "00:02.0 S01 Clean Anime + One-Man Band"),
    ("145.0",             "02_S55_clean_desk",     "02:25.0 S55 Clean Anime Desk (No 5-Styles)"),
    ("157.2",             "03_S59_band_card",      "02:37.2 S59 One-Man Band Card"),
    ("225.2",             "04_S77_12_polaroids",   "03:45.2 S77 12-Polaroid Wall"),
    (f"{d_main+1.7:.2f}", "05_encore_title",       "03:49.3 Encore Title Card (Fixed Font)"),
    (f"{d_main+d_title+50.5:.2f}", "06_encore_chorus", "04:41.6 Encore Live 《乐团》 Climax"),
]
tw, th, pad, lbl = 640, 360, 14, 28
sheet = Image.new("RGB", (3 * tw + 4 * pad, 2 * (th + lbl) + 3 * pad), (15, 14, 19))
draw = ImageDraw.Draw(sheet)
for idx, (ts, name, title) in enumerate(spots):
    fp = os.path.join(verify_dir, f"{name}.jpg")
    subprocess.run(["ffmpeg", "-y", "-ss", ts, "-i", final_mp4, "-frames:v", "1", "-q:v", "2", fp],
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
    im = Image.open(fp).resize((tw, th), Image.Resampling.LANCZOS)
    r, c = divmod(idx, 3)
    x = pad + c * (tw + pad)
    y = pad + r * (th + lbl + pad)
    sheet.paste(im, (x, y))
    draw.text((x + 6, y + th + 6), title, fill=(250, 226, 170))

out_sheet = os.path.join(verify_dir, "final_with_encore_verify.jpg")
sheet.save(out_sheet, "JPEG", quality=92)
print("Saved final verification sheet:", out_sheet)
