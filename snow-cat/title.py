import sys
from PIL import Image, ImageDraw, ImageFont
im = Image.new('L', (1920, 1080), 0)
font = next(f for f in (ImageFont.truetype('/System/Library/Fonts/Supplemental/Charter.ttc', 176, index=i) for i in range(8)) if f.getname()[1] == 'Bold')
ImageDraw.Draw(im).text((112, 118), sys.argv[1], fill=255, font=font)
sys.stdout.buffer.write(im.tobytes())
