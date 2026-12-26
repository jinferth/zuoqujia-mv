import os
import shutil
from PIL import Image, ImageFilter, ImageDraw, ImageFont

home = os.environ["USERPROFILE"]
brain = os.path.join(home, ".gemini", "antigravity", "brain", "9eb73c93-5e00-4e71-8951-a791465788c2")
proj = os.path.join(home, ".gemini", "antigravity", "scratch", "zuoqujia-mv")
uploads = os.path.join(brain, ".user_uploaded")
easter_dir = os.path.join(proj, "assets", "easter")
styles_dir = os.path.join(proj, "assets", "styles")
scratch_dir = os.path.join(brain, "scratch")

os.makedirs(easter_dir, exist_ok=True)
os.makedirs(styles_dir, exist_ok=True)
os.makedirs(scratch_dir, exist_ok=True)

def save_clean_jpg(im, out_path):
    if im.mode != "RGB":
        im = im.convert("RGB")
    # Cap huge resolution slightly while keeping crystal-clear 1080p+ sharpness
    max_dim = 1920
    if max(im.size) > max_dim:
        im.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
    im.save(out_path, "JPEG", quality=95)
    print(f"Saved {os.path.basename(out_path)}: {im.size}")

def feathered_patch(im, dst_box, src_box, blur_radius=6, feather=14):
    """Copy a slightly blurred clean texture patch from src_box into dst_box with smooth feathered alpha."""
    x0, y0, x1, y1 = dst_box
    sx0, sy0, sx1, sy1 = src_box
    patch = im.crop((sx0, sy0, sx1, sy1)).resize((x1 - x0, y1 - y0), Image.Resampling.BICUBIC)
    patch = patch.filter(ImageFilter.GaussianBlur(blur_radius))
    w, h = x1 - x0, y1 - y0
    mask = Image.new("L", (w, h), 0)
    draw = ImageDraw.Draw(mask)
    f = min(feather, w // 4, h // 4)
    draw.rectangle((f, f, w - f, h - f), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(f))
    im.paste(patch, (x0, y0), mask)
    return im

# 1. Photo 8: Olive croc leather coat looking back (clean)
p8 = Image.open(os.path.join(uploads, "media_1798280314350_2ed6f096.jpg"))
save_clean_jpg(p8, os.path.join(easter_dir, "photo_8.jpg"))

# 2. Photo 9: White shirt praying hands mic — clean faint watermark at bottom-center of white shirt
p9 = Image.open(os.path.join(uploads, "media_1798280316319_bb4221e0.jpg")).convert("RGB")
w9, h9 = p9.size
# Watermark sits roughly x: 34%..61%, y: 81.5%..87.5% on the pink-lit lower white shirt
dst9 = (int(w9 * 0.34), int(h9 * 0.812), int(w9 * 0.61), int(h9 * 0.876))
src9 = (int(w9 * 0.34), int(h9 * 0.745), int(w9 * 0.61), int(h9 * 0.809))
p9 = feathered_patch(p9, dst9, src9, blur_radius=7, feather=18)
save_clean_jpg(p9, os.path.join(easter_dir, "photo_9.jpg"))

# 3. Photo 10: Mint shirt dark green leather tie profile (clean)
p10 = Image.open(os.path.join(uploads, "media_1798280318988_27350b1c.jpg"))
save_clean_jpg(p10, os.path.join(easter_dir, "photo_10.jpg"))

# 4. Photo 11: White shirt burgundy tie red pants white PRS guitar — clean tiny bottom-left "Flower" watermark
p11 = Image.open(os.path.join(uploads, "media_1798280320894_a04b4974.jpg")).convert("RGB")
w11, h11 = p11.size
# Small dark script "Flower" at bottom-left red pocket (x: 2%..14%, y: 90%..97%)
dst11 = (int(w11 * 0.025), int(h11 * 0.905), int(w11 * 0.135), int(h11 * 0.968))
src11 = (int(w11 * 0.025), int(h11 * 0.840), int(w11 * 0.135), int(h11 * 0.903))
p11 = feathered_patch(p11, dst11, src11, blur_radius=5, feather=12)
save_clean_jpg(p11, os.path.join(easter_dir, "photo_11.jpg"))

# 5. Photo 12: Red blindfold vintage Polaroid — keep authentic white Polaroid border, trim 3px outer scan edge
p12 = Image.open(os.path.join(uploads, "media_1798280323526_485c0240.jpg")).convert("RGB")
w12, h12 = p12.size
p12 = p12.crop((4, 4, w12 - 4, h12 - 4))
save_clean_jpg(p12, os.path.join(easter_dir, "photo_12.jpg"))

# 6. Copy the 5 art-style opening paintings into assets/styles/
style_map = [
    ("01_pixel_art.png", "style_1_pixel.png"),
    ("02_paper_collage.png", "style_2_paper.png"),
    ("03_crayon_picturebook.png", "style_3_crayon.png"),
    ("04_cel_animation.png", "style_4_cel.png"),
    ("05_mixed_media.png", "style_5_mixed.png"),
]
for src_name, dst_name in style_map:
    src = os.path.join(brain, src_name)
    dst = os.path.join(styles_dir, dst_name)
    shutil.copy2(src, dst)
    im = Image.open(dst)
    print(f"Copied {dst_name}: {im.size}")

# 7. Verify the 5 character sheets in assets/
for sname in ["sheet_anchor.jpg", "sheet_outfits23.jpg", "sheet_outfits45.jpg", "sheet_story.jpg", "sheet_oldfriend.jpg"]:
    p = os.path.join(proj, "assets", sname)
    im = Image.open(p)
    print(f"Verified {sname}: {im.size}")

# 8. Build visual check contact sheet for the 5 newly cleaned photos (photo_8..photo_12)
cell_w, cell_h = 360, 480
sheet = Image.new("RGB", (cell_w * 5 + 60, cell_h + 70), (20, 18, 22))
draw = ImageDraw.Draw(sheet)
for idx, num in enumerate([8, 9, 10, 11, 12]):
    im = Image.open(os.path.join(easter_dir, f"photo_{num}.jpg"))
    im.thumbnail((cell_w - 16, cell_h - 16), Image.Resampling.LANCZOS)
    x = 10 + idx * (cell_w + 10) + (cell_w - im.width) // 2
    y = 10 + (cell_h - im.height) // 2
    sheet.paste(im, (x, y))
    draw.text((14 + idx * (cell_w + 10), cell_h + 20), f"photo_{num}.jpg (cleaned)", fill=(245, 220, 170))

check_path = os.path.join(scratch_dir, "new5_clean_check.jpg")
sheet.save(check_path, "JPEG", quality=92)
print("Wrote check sheet:", check_path)
