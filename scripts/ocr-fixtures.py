"""Produce only original synthetic images for the optional offline OCR lab."""
import argparse
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, features

parser = argparse.ArgumentParser()
parser.add_argument("output", type=Path)
parser.add_argument("--fonts", type=Path, required=True,
                    help="Directory containing NotoSans-Regular.ttf and NotoSansKhmer-Regular.ttf")
args = parser.parse_args()
if not features.check("raqm"):
    raise SystemExit("Pillow must support libraqm for Khmer shaping")
args.output.mkdir(parents=True, exist_ok=True)
for lang, font, lines in [
    ("eng", "NotoSans-Regular.ttf", ["Synthetic document review", "12 schools in March", "June review planned"]),
    ("khm", "NotoSansKhmer-Regular.ttf", ["សាលារៀនកម្ពុជា", "សូមអរគុណ", "ខ្ញុំស្រឡាញ់ភាសាខ្មែរ"]),
]:
    image = Image.new("RGB", (1000, 340), "white")
    draw = ImageDraw.Draw(image)
    face = ImageFont.truetype(str(args.fonts / font), 48)
    for index, line in enumerate(lines):
        draw.text((40, 25 + index * 95), line, font=face, fill="black", language="km" if lang == "khm" else "en")
    image.save(args.output / (lang + ".png"))
