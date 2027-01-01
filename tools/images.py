"""apps.huny.dev 의 화면 이미지를 쇼릴용으로 줄인다. 사용: python tools/images.py <원본 폴더>"""
import sys, pathlib
from PIL import Image
R = pathlib.Path(__file__).resolve().parent.parent; src = pathlib.Path(sys.argv[1])
BIG = 'huny.dev chimera.huny.dev tts.huny.dev sing.huny.dev hwanse.dev clock.huny.dev sejong.huny.dev anime.huny.dev 3d.huny.dev learn.huny.dev fsd.huny.dev roket.huny.dev gacha.huny.dev layers.huny.dev'.split()
for n in BIG: Image.open(src/f'{n}.webp').convert('RGB').resize((1280, 800), Image.LANCZOS).save(R/'img'/f'{n}.webp', quality=80, method=6)
files = sorted(src.glob('*.webp')); assert len(files) == 69, len(files)
w, h = 192, 160; sheet = Image.new('RGB', (w*9, h*8))
for i, f in enumerate(files):
    im = Image.open(f).convert('RGB'); W, H = im.size; c = int(H*w/h); x = (W-c)//2
    sheet.paste(im.crop((x, 0, x+c, H)).resize((w, h), Image.LANCZOS), (i % 9*w, i//9*h))
sheet.save(R/'img/wall.webp', quality=82, method=6)
