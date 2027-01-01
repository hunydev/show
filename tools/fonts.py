"""쓰는 글자만 남겨 글꼴을 줄인다. 사용: python tools/fonts.py <TTF 폴더>"""
import sys, pathlib, subprocess
R = pathlib.Path(__file__).resolve().parent.parent; S = pathlib.Path(sys.argv[1])
txt = ''.join(sorted(set(''.join((R/f).read_text(encoding='utf-8') for f in ('index.html','js/reel.js','js/main.js')) + ''.join(map(chr, range(32,127))) + '−–·…↗')))
(R/'fonts').mkdir(exist_ok=True)
ps = [subprocess.Popen([sys.executable,'-m','fontTools.subset',str(S/a),f'--text={txt}','--flavor=woff2','--layout-features=*',f'--output-file={R/"fonts"/b}.woff2']) for a, b in
      (('GothicA1-Black.ttf','kr-black'),('GothicA1-Bold.ttf','kr-bold'),('PlexMono.ttf','mono'),('InstrumentSerif-Italic.ttf','serif'),('Galmuri11-Bold.ttf','pixel'))]
assert not any(p.wait() for p in ps)
