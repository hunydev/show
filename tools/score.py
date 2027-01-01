"""쇼릴 음악과 효과음을 합성한다. 막대로 치는 악기(마림바)가 주인공이다.
사용: python tools/score.py   →  audio/score.mp3, js/voice.js"""
import json, subprocess, pathlib, numpy as np
R = pathlib.Path(__file__).resolve().parent.parent
SR, DUR, BEAT = 44100, 78.0, .5
N = int(SR * DUR); rng = np.random.default_rng(3)
music, fx = np.zeros((N, 2)), np.zeros((N, 2))
NOTE = {n: i for i, n in enumerate(['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'])}
def hz(n): return 440 * 2 ** ((NOTE[n[:-1]] + 12 * (int(n[-1]) + 1) - 69) / 12)
def put(bus, t, s, v=1., pan=0.):
    i = int(t * SR)
    if i >= N: return
    s = s[:N - i]; bus[i:i+len(s), 0] += s * v * np.cos((pan+1)*np.pi/4); bus[i:i+len(s), 1] += s * v * np.sin((pan+1)*np.pi/4)
def tt(d): return np.arange(int(d * SR)) / SR
cache = {}
def marimba(n):
    if n not in cache:
        f = hz(n); t = tt(1.6); k = (f / 262) ** .6
        s = np.sin(2*np.pi*f*t)*np.exp(-t*4.2*k) + .28*np.sin(2*np.pi*f*3.93*t)*np.exp(-t*15*k) + .1*np.sin(2*np.pi*f*9.5*t)*np.exp(-t*42)
        s += .12 * rng.standard_normal(len(t)) * np.exp(-t*420)
        s[:40] *= np.linspace(0, 1, 40); cache[n] = s * .5
    return cache[n]
def M(t, n, v=.5, pan=0): put(music, t, marimba(n), v, pan)
def kick(t, v=.7):
    x = tt(.32); put(music, t, np.sin(2*np.pi*(46*x + 5.2*(1-np.exp(-x*30)))) * np.exp(-x*11), v)
def bass(t, n, d=.42, v=.34):
    x = tt(d + .08); f = hz(n); e = np.minimum(1, x/.008) * np.clip((d+.08-x)/.08, 0, 1)
    put(music, t, (np.sin(2*np.pi*f*x) + .25*np.sin(4*np.pi*f*x)) * e * np.exp(-x*1.8), v)
def stick(t, f=1900, v=.3, pan=0, bus=None):
    x = tt(.07); put(music if bus is None else bus, t, np.sin(2*np.pi*f*x)*np.exp(-x*75) + .2*rng.standard_normal(len(x))*np.exp(-x*260), v, pan)
def shaker(t, v=.05, pan=.3):
    x = tt(.06); n = np.diff(rng.standard_normal(len(x)+1)); put(music, t, n*np.exp(-x*70), v, pan)
def pad(t, ns, d, v=.05):
    x = tt(d); e = np.minimum(1, x/.5)*np.minimum(1, (d-x)/.6)
    for i, n in enumerate(ns):
        f = hz(n); put(music, t, (np.sin(2*np.pi*f*x)+.4*np.sin(2*np.pi*f*1.003*x+.5))*e, v, (-.6, .6, 0, .3)[i % 4])
def chip(t, n, d=.11, v=.1, duty=.25, pan=0):
    x = tt(d); p = (hz(n)*x) % 1; put(music, t, np.where(p < duty, 1., -1.)*np.clip((d-x)/d, 0, 1)**.6, v, pan)
def whoosh(t, d=.5, v=.16, up=True):
    x = tt(d); n = rng.standard_normal(len(x)); a = np.linspace(.02, .35, len(x)) if up else np.linspace(.35, .02, len(x))
    o = np.empty(len(x)); y = 0.
    for i in range(len(x)): y += a[i]*(n[i]-y); o[i] = y
    put(fx, t - d*.7, o*np.sin(np.pi*x/d)**2, v)
def hit(t, v=.5):
    x = tt(.5); put(fx, t, np.sin(2*np.pi*(70*x+6*(1-np.exp(-x*25))))*np.exp(-x*8) + .25*rng.standard_normal(len(x))*np.exp(-x*40), v)
def crush(t, v=.22):
    x = tt(.28); n = np.repeat(rng.choice([-1., 1.], len(x)//24+1), 24)[:len(x)]; put(fx, t, n*np.exp(-x*13), v)

CH = {'C':['C4','E4','G4','C5'],'Am':['A3','E4','G4','C5'],'F':['F3','C4','A4','C5'],'G':['G3','D4','B4','D5'],'Em':['E3','B3','G4','E5'],'Dm':['D3','A3','F4','D5']}
ROOT = {'C':'C2','Am':'A1','F':'F1','G':'G1','Em':'E1','Dm':'D2'}
PAT = [0,2,1,3,2,1,3,2, 0,2,1,3,2,3,1,2]
def groove(t0, chords, v=.34, drums=True, step=.125, each=2.):
    for b, c in enumerate(chords):
        t = t0 + b*each
        for i in range(int(each/step)): M(t+i*step, CH[c][PAT[i % 16]], v*(1 if i % 4 == 0 else .62), (-.35, .35)[i % 2])
        for k in range(int(each/BEAT)):
            bass(t+k*BEAT, ROOT[c], .2 if k % 2 else .42, .36 if k % 2 == 0 else .22)
            if drums:
                if k % 2 == 0: kick(t+k*BEAT)
                else: stick(t+k*BEAT, 1750, .26, .2)
                shaker(t+k*BEAT+.25); shaker(t+k*BEAT+.125, .025); shaker(t+k*BEAT+.375, .025)

# 0  막대 세 개
for t, n in ((0,'C3'),(1,'G3'),(2,'E4')): M(t, n, 1.); M(t, n[:-1]+str(int(n[-1])+1), .5); hit(t, .42)
for n in ('C4','G4','C5','E5'): M(2, n, .5)
whoosh(2.2, .5); pad(2, ['C3','G3','E4'], 4.2)
for i, n in enumerate(['C4','G4','E5','C5','G4','E4','G4','C5']): M(3.5+i*.25, n, .32, (-.3,.3)[i%2])
# 1  huny.dev
whoosh(6); groove(6, ['C','Am','F','G'])
for i in range(8): stick(6.8+i*.25, 2600+rng.integers(0,500), .16, -.5, fx)
for i in range(8): stick(7.2+i*.125, 3200+rng.integers(0,600), .1, .3, fx)
hit(10, .3)
# 2  목소리
whoosh(14); pad(14, ['F3','C4','A4'], 4); pad(18, ['G3','D4'], 3.4, .03); hit(14.2, .25)
for i, n in enumerate(['A4','C5','F4','A4','C5','A4']): M(14.5+i*.25, n, .32)
for t, n in ((16,'E5'),(16.5,'A5')): M(t, n, .6); stick(t, 2300, .3, 0, fx)
M(17.5,'G4',.5); M(17.75,'B4',.5); M(18-.02,'D5',.35)
voice = np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',str(R/'tools/voice.mp3'),'-f','f32le','-ac','1','-ar',str(SR),'-'], capture_output=True, check=True).stdout, '<f4').astype(float)
voice /= np.abs(voice).max()
groove(21.5, ['F'], each=.5); groove(22, ['F','G'])
# 3  riano.app — 1.5초마다 함수가 바뀐다
whoosh(26); pad(26, ['F3','A3','E4'], 2.2); M(26.5,'F4',.5); M(27,'A4',.5); M(27.5,'E5',.5)
for b, c in enumerate(['F','G','Am','Em','F','G']):
    t = 28 + b*1.5; pad(t, CH[c][:3], 1.7, .035); bass(t, ROOT[c], 1.1, .34); M(t, CH[c][3][:-1]+'6', .3)
    for i in range(12): M(t+i*.125, (CH[c]+[n[:-1]+str(int(n[-1])+1) for n in CH[c]])[[0,1,2,3,4,5,6,7,6,5,3,2][i]], .26, np.sin(i)*.5)
pad(37, ['G3','D4'], 1.2)
# 4  youself.app
whoosh(38); pad(38, ['C3','G3','E4'], 8, .035)
for t, c in ((38.5,'C'),(40,'Am'),(41.5,'F')):
    for i, n in enumerate(CH[c]): M(t+i*.03, n, .55)
    bass(t, ROOT[c], 1.2, .4); kick(t, .6)
for t, n in ((39,'G4'),(39.25,'E4'),(39.5,'G4'),(40.5,'E4'),(41,'C4'),(42,'A4'),(42.25,'C5'),(42.5,'F5'),(43,'G5')): M(t, n, .34)
groove(43.5, ['G'], each=.5, drums=False); groove(44, ['G'], .3, drums=False)
# 5  hwanse.dev
whoosh(46)
LEAD = ['A4','C5','E5','A5','G5','E5','D5','E5']
for b in range(6):
    for i in range(8): chip(46.5+b+i*.125, LEAD[(i*(1+b%2)) % 8], v=.055, pan=(-.4,.4)[i%2])
    for k in range(4): chip(46.5+b+k*.25, ('A2','A2','F2','G2')[k], .2, .1, .5)
    kick(46.5+b, .6)
for t in (48.5, 49.5, 50, 50.5, 51): crush(t); hit(t, .4)
crush(52, .34); hit(52, .7)
for i, n in enumerate(['C5','E5','G5','C6','G5','C6']): chip(52.5+(0,.125,.25,.5,.75,.875)[i], n, .22 if i < 5 else .6, .1)
for b, c in enumerate(['F','G']): groove(53.5+b, [c], .26, each=1.)
pad(53, ['C4','G4'], 3, .04)
# 6  apps.huny.dev
whoosh(56); groove(56, ['C','Am','F','G','C','F'], .36)
for i in range(69): stick(60.2+1.9*i/69, 1100+i*24, .1, np.sin(i*2.1)*.7, fx)
for i, n in enumerate(['C4','D4','E4','G4','A4','C5','D5','E5','G5','A5','C6','E6']): M(60.5+i*.125, n, .34)
for i in range(24): stick(66.4+i*.04, 2700-i*60, .1, np.sin(i)*.6, fx)
# 7  후니데브
whoosh(68); hit(68, .55)
for t, n in ((68,'C3'),(68.5,'G3'),(69,'E4')): M(t, n, .9); M(t, n[:-1]+str(int(n[-1])+1), .5)
for t in (69.25, 69.42):
    x = tt(.1); put(fx, t, np.sin(2*np.pi*(2400*x+7000*x*x*(1 if t < 69.3 else 1.6)))*np.sin(np.pi*x/.1), .13, .2)
for i, n in enumerate(['C3','G3','C4','E4','G4','C5','E5']): M(70+i*.035, n, .6)
bass(70, 'C2', 1.8, .45); pad(70, ['C3','G3','E4','C5'], 6.5, .05); hit(70, .35)
for i, n in enumerate(['G4','A4','C5','E5']): M(71.5+i*.25, n, .32)
for i, n in enumerate(['C2','C3','G3','E4','C5','G5']): M(73+i*.04, n, .6)

VT = 18.0
duck = np.ones(N); a, b = int((VT-.15)*SR), int((VT+len(voice)/SR+.1)*SR); duck[a:b] = .35
k = int(.12*SR); duck = np.convolve(duck, np.ones(k)/k, 'same')[:, None]
mix = music*duck
wet = np.zeros_like(mix)                                    # 작은 나무 방 울림
for d, g in ((.019,.3),(.031,.24),(.047,.18),(.071,.13),(.103,.09)):
    i = int(d*SR); wet[i:] += mix[:-i, ::-1]*g
mix = mix + wet*.6 + fx
mix *= .8/np.percentile(np.abs(mix), 99.9); mix = np.tanh(mix*1.05)
put(mix, VT, voice, .95)
mix[-SR:] *= np.linspace(1, 0, SR)[:, None]; mix *= .92/np.abs(mix).max()
(R/'audio').mkdir(exist_ok=True)
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','2','-ar',str(SR),'-i','-','-b:a','160k',str(R/'audio/score.mp3')], input=mix.astype('<f4').tobytes(), check=True)
B = 57; env = np.array([np.sqrt((s**2).mean()) for s in np.array_split(voice, B)]); env = (env/env.max())**.75
(R/'js/voice.js').write_text('// tools/score.py 가 만든 파일: 실제 음성의 크기를 막대 57개로 줄인 값\nexport const VOICE = '+json.dumps({'at':VT,'dur':round(len(voice)/SR,3),'env':[round(float(e),3) for e in env]})+';\n', encoding='utf-8')
print('ok', len(voice)/SR)
