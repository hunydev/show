// 후니데브 쇼릴 — 막대 세 개(A 왼쪽 기둥, B 오른쪽 기둥, C 가로대)가 모든 장면을 만든다.
// render(ctx, W, H, t) 는 시각 t 만으로 그림이 정해지는 순수한 함수다.
import { VOICE } from './voice.js';

export const PRE = -0.9, END = 76;
export const SCENES = [
  { id: 'start',  t: 0,  name: '막대 세 개', site: 'huny.dev' },
  { id: 'home',   t: 6,  name: '집',        site: 'huny.dev' },
  { id: 'voice',  t: 14, name: '목소리',    site: 'tts.huny.dev' },
  { id: 'riano',  t: 26, name: '탐구',      site: 'riano.app' },
  { id: 'self',   t: 38, name: '기억',      site: 'youself.app' },
  { id: 'hwanse', t: 46, name: '게임',      site: 'hwanse.dev' },
  { id: 'apps',   t: 56, name: '예순아홉 개', site: 'apps.huny.dev' },
  { id: 'logo',   t: 68, name: '후니데브',  site: 'huny.dev' },
];

const ORANGE = '#D95A37', INK = '#171714', PAPER = '#EDECE4', WHITE = '#FFFFFF';
const PINK = '#F2C4BD', WINE = '#3A0F14', RED = '#C94235';
const NIGHT = '#09090B', INDIGO = '#7C7FFF', VIOLET = '#5B3FE0', DUSK = '#100E23', GOLD = '#FFD36B';
const BG = [INK, '#1E1E1E', PINK, NIGHT, VIOLET, DUSK, PAPER, ORANGE];
const WIPE = 0.55;

const KR = '"Show KR"', MONO = '"Show Mono","Show KR Text"', SERIF = '"Show Serif"', PX = '"Show Pixel"', TX = '"Show KR Text"';

/* ── 도구 ─────────────────────────────── */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, p) => a + (b - a) * p;
const out = p => 1 - (1 - p) ** 4;
const inOut = p => p < .5 ? 8 * p ** 4 : 1 - (-2 * p + 2) ** 4 / 2;
const back = p => 1 + 2.4 * (p - 1) ** 3 + 1.4 * (p - 1) ** 2;
const fall = p => p < .7 ? (p / .7) ** 2.4 : 1 - Math.sin((p - .7) / .3 * Math.PI) * .035;
const seg = (t, a, d, e = out) => e(clamp((t - a) / d));
const hash = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, p) => { if (a === b || p <= 0) return a; if (p >= 1) return b; const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(lerp(v, y[i], p)).toString(16).padStart(2, '0')).join(''); };

/* ── 그림 불러오기 ─────────────────────── */
const SHOTS = ['huny.dev', 'chimera.huny.dev', 'tts.huny.dev', 'sing.huny.dev', 'hwanse.dev', 'clock.huny.dev', 'sejong.huny.dev', 'anime.huny.dev', '3d.huny.dev', 'learn.huny.dev', 'fsd.huny.dev', 'roket.huny.dev', 'gacha.huny.dev', 'layers.huny.dev', 'huny.dev.m', 'hwanse.dev.m'];
const img = {};
const pause = ms => new Promise(ok => setTimeout(ok, ms));
async function retry(job) { for (let i = 0; i < 3; i++) { try { return await job(); } catch { await pause(300 * (i + 1)); } } } // 끝내 실패해도 재생은 한다
const pull = (key, src) => retry(async () => {
  const i = new Image(); await new Promise((ok, no) => { i.onload = ok; i.onerror = no; i.src = src; });
  await Promise.race([i.decode().catch(() => {}), pause(1200)]); img[key] = i; // 뒤에 열린 탭에서는 디코딩이 미뤄지므로 오래 기다리지 않는다
});
const FACES = { 'Show KR': 'kr-black', 'Show KR Text': 'kr-bold', 'Show Mono': 'mono', 'Show Serif': 'serif', 'Show Pixel': 'pixel' };
const face = ([name, file]) => retry(async () => { document.fonts.add(await new FontFace(name, `url(fonts/${file}.woff2)`).load()); });
// 첫 화면의 대표 장면에 필요한 것부터 받고, 나머지를 이어서 받는다
export async function loadFirst() { await Promise.all([pull('wall', 'img/wall.webp'), ...Object.entries(FACES).map(face)]); L = null; }
export async function loadRest() { await Promise.all(SHOTS.map(n => pull(n, `img/${n}.webp`))); }
export async function load() { await loadFirst(); await loadRest(); }

/* ── 글자 ─────────────────────────────── */
let c; // 현재 그리는 컨텍스트
const width = (s, font, size, ls = 0) => { c.font = `${size}px ${font}`; c.letterSpacing = `${ls * size}px`; const w = c.measureText(s).width; c.letterSpacing = '0px'; return w; };
const fit = (s, font, size, max, ls = 0) => Math.min(size, size * max / width(s, font, size, ls));
function text(s, x, y, size, { font = KR, color = WHITE, align = 'left', p = 1, q = 0, ls = -.03, alpha = 1 } = {}) {
  // p: 아래에서 올라와 보임(0→1), q: 위로 빠져나감(0→1)
  if (p <= 0 || q >= 1 || alpha <= 0) return;
  c.save();
  c.globalAlpha *= alpha;
  c.font = `${size}px ${font}`; c.letterSpacing = `${ls * size}px`; c.textBaseline = 'alphabetic'; c.fillStyle = color;
  const w = c.measureText(s).width, x0 = align === 'left' ? x : align === 'right' ? x - w : x - w / 2;
  if (p < 1 || q > 0) { c.beginPath(); c.rect(x0 - size * .2, y - size * .98, w + size * .4, size * 1.28); c.clip(); }
  c.fillText(s, x0, y + (1 - p) * size * 1.3 - q * size * 1.3);
  c.restore();
}
const box = (x, y, w, h, r = 0) => { c.beginPath(); r > 0 ? c.roundRect(x, y, w, h, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2)) : c.rect(x, y, w, h); };
function cover(im, r, { fx = .5, fy = .5, zoom = 1, alpha = 1 } = {}) { // r: {x,y,w,h} 가운데 기준
  if (!im || r.w < 1 || r.h < 1) return;
  const k = Math.max(r.w / im.width, r.h / im.height) * zoom, sw = r.w / k, sh = r.h / k;
  c.save(); c.globalAlpha *= alpha; box(r.x - r.w / 2, r.y - r.h / 2, r.w, r.h, r.r); c.clip();
  c.drawImage(im, (im.width - sw) * fx, (im.height - sh) * fy, sw, sh, r.x - r.w / 2, r.y - r.h / 2, r.w, r.h);
  c.restore();
}

/* ── 배치 ─────────────────────────────── */
const MARK = { A: [267, 522, 226, 714], B: [747, 522, 226, 714], C: [507, 565, 254, 226] }; // 로고 좌표(1024) 안의 막대
const markBars = (cx, cy, k) => Object.fromEntries(Object.entries(MARK).map(([n, [x, y, w, h]]) => [n, { x: cx + (x - 507) * k, y: cy + (y - 522) * k, w: n === 'C' ? w + 2 : w, h, r: n === 'C' ? 0 : 70 * k }])
  .map(([n, r]) => [n, { ...r, w: r.w * k, h: r.h * k }]));

let L = null;
function layout(W, H) {
  if (L && L.W === W && L.H === H && L.fonts === document.fonts.status) return L;
  const P = H > W * 1.05, u = P ? Math.min(W / 1080, H / 1920) : Math.min(W / 1920, H / 1080), m = P ? W * .07 : W * .06;
  L = { W, H, P, u, m, cx: W / 2, cy: H / 2, fonts: document.fonts.status };
  // 여는 장면과 닫는 장면의 로고
  const k0 = P ? Math.min(W * .62, H * .36) / 714 : Math.min(H * .5, W * .3) / 714;
  L.hMid = markBars(L.cx, L.cy * .96, k0);
  L.hSide = P ? markBars(L.cx, H * .34, k0) : markBars(W * .27, L.cy * .98, k0);
  L.k = P ? Math.min(W * .5, H * .3) / 714 : Math.min(H * .42, W * .2) / 714;
  // 로고 + 이름
  L.nameSize = P ? W * .2 : Math.min(L.k * 560, W * .145);
  const nw = width('후니데브', KR, L.nameSize, -.05), gap = L.k * 200;
  const ly = H * .3 - Math.max(0, W * 1.95 - H) * .6;
  L.logoC = P ? [L.cx, ly] : [L.cx - (nw + gap) / 2, L.cy * .96];
  L.nameX = P ? L.cx : L.logoC[0] + L.k * 353 + gap; L.nameY = P ? ly + L.k * 357 + W * .25 : L.cy * .96 + L.nameSize * .2; L.nameW = nw;
  L.logo0 = [L.cx, P ? H * .42 : L.cy * .96]; L.logo = markBars(...L.logo0, L.k);
  // 편집기
  L.side = P ? W * .33 : W * .2; L.rail = P ? W * .12 : L.side; L.tab = P ? H * .06 : H * .09;
  // 읽는 문장
  const big = '앱 예순아홉 개를'; L.vs = fit(big, KR, P ? W * .2 : H * .19, W - 2 * m, -.03);
  const vw = width(big, KR, L.vs, -.03); L.vx = (W - vw) / 2; L.vy = i => L.cy * .97 + (i - 1) * L.vs * 1.32 + L.vs * .36;
  const W3 = s => width(s, KR, L.vs, -.03);
  L.tok = [['막대 ', '3개로', '세 개로', 0], ['앱 ', '69개를', '예순아홉 개를', 1]].map(([pre, a, b, i]) => ({ a, b, i, x: L.vx + W3(pre), wa: W3(a), wb: W3(b) }));
  // 세 창
  const top = P ? H * .2 : H * .25, bot = H * (P ? .86 : .86), g = 18 * u;
  L.win = [0, 1, 2].map(i => P ? { x: L.cx, y: top + (bot - top) * (i + .5) / 3, w: W - 2 * m, h: (bot - top) / 3 - g } : { x: m + (W - 2 * m) * (i + .5) / 3, y: (top + bot) / 2, w: (W - 2 * m) / 3 - g, h: bot - top });
  // 그래프
  L.g = { x: P ? W * .12 : W * .12, y: P ? H * .64 : H * .66, w: P ? W * .8 : W * .78, h: P ? H * .15 : H * .2 };
  // 저장 줄
  L.rowH = P ? Math.min(H * .14, W * .23) : H * .165; L.row = i => ({ x: L.cx, y: (P ? H * .42 : H * .43) + i * L.rowH * 1.14, w: W - 2 * m, h: L.rowH, r: 20 * u });
  // 픽셀
  L.px = Math.max(2, Math.round(6 * u)); const S = v => Math.round(v / L.px) * L.px;
  L.snap = S; L.hpW = S(P ? W * .6 : W * .52); L.hp = i => ({ x: S(P ? W * .07 + W * .24 : W * .17) + L.hpW / 2, y: S((P ? H * .62 : H * .64) + i * (P ? H * .055 : H * .085)), w: L.hpW, h: S(P ? H * .025 : H * .042) });
  // 69칸 벽
  const cell = P ? Math.min(W * .88 / 11, H * .5 / 9 / .83) : Math.min(W * .5 / 11, H * .74 / 9 / .83), ch = cell * .83;
  const wx = P ? L.cx : m + cell * 5.5, wy = P ? H * .4 : L.cy * .97;
  L.wall = { cell, ch, x: wx - cell * 5.5, y: wy - ch * 4.5, right: wx + cell * 5.5, bottom: wy + ch * 4.5 };
  const wr = (a, n, b, k) => ({ x: L.wall.x + (a + n / 2) * cell, y: L.wall.y + (b + k / 2) * ch, w: n * cell, h: k * ch });
  L.wallBar = { A: wr(0, 3, 0, 9), C: wr(3, 5, 3, 3), B: wr(8, 3, 0, 9) };
  const kw = P ? Math.min(W * .86 / 706, H * .6 / 714) : H * .74 / 714; L.hBig = markBars(L.cx, L.cy * .95, kw);
  return L;
}
const TILES = []; for (const [g, c0, n, r0, k] of [['A', 0, 3, 0, 9], ['C', 3, 5, 3, 3], ['B', 8, 3, 0, 9]]) for (let y = 0; y < k; y++) for (let x = 0; x < n; x++) TILES.push({ g, c: c0 + x, r: r0 + y, u: x / n, v: y / k, du: 1 / n, dv: 1 / k });
TILES.forEach((a, i) => { a.at = 60.2 + 1.9 * (((a.c * 7 + a.r * 13 + i * 31) % 69) / 69); a.img = (i * 29) % 69; a.off = 66.3 + (a.c + a.r) / 18 * .7; });

/* ── 막대의 일생: [시작, 걸리는 시간, 움직임, 목표] ── */
const s = (r, col, a = 1, rot = 0) => ({ r: 0, ...r, col, a, rot });
const KEYS = {
  A: [
    [-9, 0, out, L => s({ x: L.cx, y: L.cy * .96, w: 10 * L.u, h: 120 * L.u }, WHITE)],
    [-.15, .5, out, L => s(L.hMid.A, WHITE)],
    [3, .8, inOut, L => s(L.hSide.A, WHITE)],
    [6.15, .7, inOut, L => s({ x: L.side / 2, y: L.cy, w: L.side, h: L.H + 2 }, ORANGE)],
    [9.8, .6, inOut, L => s({ x: L.rail / 2, y: L.cy, w: L.rail, h: L.H + 2 }, ORANGE)],
    [14.05, .6, inOut, L => s({ x: L.tok[0].x + L.tok[0].wa / 2, y: L.vy(0) - L.vs * .36, w: L.tok[0].wa + L.vs * .16, h: L.vs * 1.14, r: L.vs * .12 }, RED)],
    [16, .4, back, L => s({ x: L.tok[0].x + L.tok[0].wb / 2, y: L.vy(0) - L.vs * .36, w: L.tok[0].wb + L.vs * .16, h: L.vs * 1.14, r: L.vs * .12 }, RED)],
    [17.3, .5, inOut, L => s({ x: L.cx - L.W * .28, y: L.cy * .92, w: L.W * .1, h: L.H * .34 }, WINE)],
    [17.8, 0, out, L => s({ x: L.cx - L.W * .28, y: L.cy * .92, w: L.W * .1, h: L.H * .34 }, WINE, 0)],
    [21.1, .1, out, L => s(L.win[0], WINE, 0)],
    [21.7, 0, out, L => s(L.win[0], WINE)],
    [26.1, .7, inOut, L => s({ x: L.g.x, y: L.g.y, w: 4 * L.u, h: L.g.h * 2.15 }, '#52525B')],
    [37.9, .6, inOut, L => s(L.row(0), WHITE)],
    [46.05, .5, inOut, L => s(L.hp(0), '#4ADE80')],
    [52.9, .4, inOut, L => s({ ...L.hp(0), x: -L.W }, '#4ADE80')],
    [56.05, .6, inOut, L => s(L.hBig.A, ORANGE)],
    [59.5, .6, inOut, L => s(L.wallBar.A, INK)], [60.15, 0, out, L => s(L.wallBar.A, INK, 0)],
    [67.6, 0, out, L => s(L.wallBar.A, ORANGE)], [67.9, .7, inOut, L => s(L.logo.A, WHITE)],
  ],
  B: [
    [-9, 0, out, L => s({ ...L.hMid.B, y: -L.H * .5 }, WHITE)],
    [.55, .6, fall, L => s(L.hMid.B, WHITE)],
    [3, .8, inOut, L => s(L.hSide.B, WHITE)],
    [6.15, .7, inOut, L => s({ x: L.side + L.tab * 1.6, y: 3 * L.u, w: L.tab * 3.2, h: 7 * L.u }, '#6B8CFF')],
    [9.8, .6, inOut, L => s({ x: L.rail + L.tab * 1.6, y: 3 * L.u, w: L.tab * 3.2, h: 7 * L.u }, '#6B8CFF')],
    [14.05, .6, inOut, L => s({ x: L.tok[1].x + L.tok[1].wa / 2, y: L.vy(1) - L.vs * .36, w: L.tok[1].wa + L.vs * .16, h: L.vs * 1.14, r: L.vs * .12 }, RED)],
    [16.5, .4, back, L => s({ x: L.tok[1].x + L.tok[1].wb / 2, y: L.vy(1) - L.vs * .36, w: L.tok[1].wb + L.vs * .16, h: L.vs * 1.14, r: L.vs * .12 }, RED)],
    [17.3, .5, inOut, L => s({ x: L.cx + L.W * .28, y: L.cy * .92, w: L.W * .1, h: L.H * .34 }, WINE)],
    [17.8, 0, out, L => s({ x: L.cx + L.W * .28, y: L.cy * .92, w: L.W * .1, h: L.H * .34 }, WINE, 0)],
    [21.1, .1, out, L => s(L.win[2], WINE, 0)],
    [21.7, 0, out, L => s(L.win[2], WINE)],
    [26.1, .9, inOut, L => s({ x: L.g.x + 30 * L.u, y: L.g.y, w: L.g.h * 1.5, h: 8 * L.u }, INDIGO)],
    [37.9, .6, inOut, L => s({ ...L.row(2), x: -L.W }, WHITE)], [41.3, .5, out, L => s(L.row(2), WHITE)],
    [46.05, .5, inOut, L => s(L.hp(2), '#4ADE80')],
    [52.9, .4, inOut, L => s({ ...L.hp(2), x: -L.W }, '#4ADE80')],
    [56.05, .6, inOut, L => s(L.hBig.B, ORANGE)],
    [59.5, .6, inOut, L => s(L.wallBar.B, INK)], [60.15, 0, out, L => s(L.wallBar.B, INK, 0)],
    [67.6, 0, out, L => s(L.wallBar.B, ORANGE)], [67.9, .7, inOut, L => s(L.logo.B, WHITE)],
  ],
  C: [
    [-9, 0, out, L => s({ ...L.hMid.C, x: L.hMid.A.x, w: 0 }, WHITE, 0)],
    [1.8, 0, out, L => s({ ...L.hMid.C, x: L.hMid.A.x, w: 20 * L.u }, WHITE)],
    [1.8, .22, out, L => s(L.hMid.C, WHITE)],
    [3, .8, inOut, L => s(L.hSide.C, WHITE)],
    [6.15, .7, inOut, L => s({ x: L.side + (L.W - L.side) / 2, y: L.tab / 2, w: L.W - L.side, h: L.tab }, '#333338')],
    [9.8, .6, inOut, L => s({ x: L.rail + (L.W - L.rail) / 2, y: L.tab / 2, w: L.W - L.rail, h: L.tab }, '#333338')],
    [14.05, .6, inOut, L => s({ x: L.cx, y: L.vy(2) + L.vs * .24, w: L.W - 2 * L.vx, h: 12 * L.u }, WINE)],
    [17.3, .5, inOut, L => s({ x: L.cx, y: L.cy * .92, w: L.W * .1, h: L.H * .34 }, WINE)],
    [17.8, 0, out, L => s({ x: L.cx, y: L.cy * .92, w: L.W * .1, h: L.H * .34 }, WINE, 0)],
    [21.1, .1, out, L => s(L.win[1], WINE, 0)],
    [21.7, 0, out, L => s(L.win[1], WINE)],
    [26.1, .7, inOut, L => s({ x: L.g.x + L.g.w / 2, y: L.g.y, w: L.g.w, h: 4 * L.u }, '#52525B')],
    [37.9, .6, inOut, L => s({ ...L.row(1), x: L.W * 2 }, WHITE)], [39.8, .5, out, L => s(L.row(1), WHITE)], [40.6, .9, inOut, L => s(L.row(1), WHITE, .16)],
    [46.05, .5, inOut, L => s(L.hp(1), '#4ADE80')],
    [52.9, .4, inOut, L => s({ ...L.hp(1), x: -L.W }, '#4ADE80')],
    [56.05, .6, inOut, L => s(L.hBig.C, ORANGE)],
    [59.5, .6, inOut, L => s(L.wallBar.C, INK)], [60.15, 0, out, L => s(L.wallBar.C, INK, 0)],
    [67.6, 0, out, L => s(L.wallBar.C, ORANGE)], [67.9, .7, inOut, L => s(L.logo.C, WHITE)],
  ],
};
function bar(n, t) {
  const K = KEYS[n]; let i = K.length - 1; while (i > 0 && K[i][0] > t) i--;
  const at = (i, t) => {
    const [k, d, e, f] = K[i], b = f(L); if (i === 0 || d === 0 || t >= k + d) return b;
    const a = at(i - 1, k), p = e(clamp((t - k) / d)), o = { col: mix(a.col, b.col, clamp(p)) };
    for (const q of ['x', 'y', 'w', 'h', 'r', 'a', 'rot']) o[q] = lerp(a[q], b[q], p); return o;
  };
  return at(i, t);
}
function drawBar(b) {
  if (b.a <= 0 || b.w <= 0 || b.h <= 0) return;
  c.save(); c.globalAlpha = b.a; c.fillStyle = b.col; c.translate(b.x, b.y); c.rotate(b.rot); box(-b.w / 2, -b.h / 2, b.w, b.h, Math.max(0, b.r)); c.fill(); c.restore();
}

/* ── 리아노: 여섯 과목의 곡선 ───────────── */
const F = [
  ['미적분', x => Math.sin(x * 6.283 * 1.25) * .9],
  ['선형대수', x => (x - .5) * 1.7],
  ['확률·통계', x => Math.exp(-(((x - .5) / .15) ** 2)) * 1.5 - .6],
  ['물리', x => Math.cos(x * 6.283 * 3) * Math.exp(-x * 2.6)],
  ['컴퓨터 과학', x => { const s = x * 6, f = Math.floor(s), r = clamp((s - f - .78) / .22); return ((f + r * r * (3 - 2 * r)) / 6 - .5) * 1.8; }],
  ['머신러닝', x => 2 / (1 + Math.exp(-(x - .5) * 16)) - 1],
];
const fIdx = t => clamp((t - 28) / 1.5, 0, 5.999);
function curve(x, t) { const q = fIdx(t), i = Math.floor(q), p = i ? inOut(clamp((q - i) / .3)) : 1; return lerp(F[Math.max(0, i - 1)][1](x), F[i][1](x), p); }
function tangent(t, ptr) {
  let x = lerp(.06, .94, .5 - .5 * Math.cos((t - 27) / 10.9 * Math.PI * 3)); if (t < 27) x = .06;
  if (ptr && ptr.x != null) x = lerp(x, clamp((ptr.x - L.g.x) / L.g.w, .02, .98), ptr.p);
  const e = .004, d = (curve(x + e, t) - curve(x - e, t)) / (2 * e), y = curve(x, t);
  return { x, y, d, X: L.g.x + x * L.g.w, Y: L.g.y - y * L.g.h, rot: Math.atan2(-d * L.g.h, L.g.w) };
}

/* ── 장면 ─────────────────────────────── */
const HITS = [[48.5, 980], [49.5, 730], [50, 410], [50.5, 260], [51, 90], [52, 0]];
const CUTS = {
  A: ['3d.huny.dev', 'sejong.huny.dev', 'roket.huny.dev', 'chimera.huny.dev'], C: ['learn.huny.dev', 'gacha.huny.dev', 'clock.huny.dev', 'hwanse.dev'], B: ['anime.huny.dev', 'fsd.huny.dev', 'layers.huny.dev', 'clock.huny.dev'],
};
const FOCUS = { '3d.huny.dev': .36, 'anime.huny.dev': .5, 'roket.huny.dev': .86, 'chimera.huny.dev': .74, 'learn.huny.dev': .78, 'clock.huny.dev': .5, 'fsd.huny.dev': .5, 'sing.huny.dev': .9, 'tts.huny.dev': .0 };
const cutOf = (g, t) => { const n = { A: 0, C: 1, B: 2 }[g], q = clamp((t - 56.9 - n * .25) / .75, 0, 3.999); return [CUTS[g][Math.floor(q)], q % 1]; };

const draw = {
  start(t) {
    const { W, H, P, u, cx, m } = L;
    if (t < 3) return;
    const y = P ? H * .68 : H * .5, x = P ? cx : W * .47, al = P ? 'center' : 'left', z = fit('만들었습니다.', KR, P ? W * .15 : H * .15, P ? W - 2 * m : W * .47);
    text('막대 세 개로', x, y - z * .12, z, { align: al, p: seg(t, 3.4, .7) });
    text('만들었습니다.', x, y + z * 1.1, z, { align: al, p: seg(t, 3.55, .7) });
  },
  home(t) {
    const { W, H, P, u, side, tab } = L;
    const files = ['Welcome', 'works.md', 'about.json', 'resume.pdf', 'tts-history.md', 'mascot.gallery', 'design-system.json', 'project.js'];
    const ex = side + (W - side) * .08, ew = (W - side) * .84;
    const type = '코드 에디터처럼 생긴 홈페이지', n = Math.floor(clamp((t - 7) / 1.1) * 8), k = Math.floor(clamp((t - 8.1) / 1.1) * type.length);
    const z = fit('huny.dev', KR, P ? W * .2 : H * .24, ew), y = H * .5, q = seg(t, 9.8, .5, inOut);
    c.save(); c.translate(0, -q * H * .12);
    text('huny.dev'.slice(0, n), ex, y, z, { ls: -.04, alpha: 1 - q });
    const z2 = fit(type, TX, P ? W * .06 : H * .05, ew); text(type.slice(0, k), ex, y + z2 * 2.1, z2, { font: TX, color: '#9CDCFE', alpha: 1 - q });
    if (q < 1 && t > 6.8) { const one = t < 8.1, w = one ? width('huny.dev'.slice(0, n), KR, z, -.04) : width(type.slice(0, k), TX, z2, -.03); c.globalAlpha = (1 - q) * (Math.floor(t * 4) % 2 && (k >= type.length) ? 0 : 1); c.fillStyle = ORANGE; one ? c.fillRect(ex + w + 8 * u, y - z * .78, 12 * u, z * .92) : c.fillRect(ex + w + 6 * u, y + z2 * 1.25, 5 * u, z2 * 1.1); }
    c.restore();
    draw.homeFiles = files;
  },
  homeOver(t) {
    const { W, H, P, side, tab, rail } = L, files = draw.homeFiles || [], nar = P ? seg(t, 9.8, .25) : 0, sx = lerp(side, rail, P ? seg(t, 9.8, .6, inOut) : 0);
    const fz = P ? W * .031 : H * .027, gap = P ? H * .038 : H * .062, x = P ? W * .035 : W * .022;
    text('HUNYDEV', x, tab * .5 + fz * .36, fz * .86, { font: MONO, color: INK, ls: .06, p: seg(t, 6.7, .4), alpha: 1 - nar });
    files.forEach((f, i) => {
      const y = tab + gap * (i + .9), on = !P && i === 0 && t > 9.8, p = seg(t, 6.8 + i * .125, .35);
      if (on) { c.save(); c.globalAlpha = seg(t, 9.8, .2); c.fillStyle = INK; c.fillRect(0, y - gap * .58, side, gap * .86); c.restore(); }
      text(f, x, y, fit('design-system.json', MONO, fz, side - x * 1.5), { font: MONO, color: on ? WHITE : INK, ls: -.02, p, alpha: 1 - nar });
    });
    text('Welcome', sx + tab * .5, tab * .5 + fz * .36, fz, { font: MONO, color: WHITE, ls: -.02, p: seg(t, 6.9, .4) });
    const p = seg(t, 9.9, .7), h = H - tab, r = { x: rail + (W - rail) / 2, y: tab + h / 2 + (1 - p) * h, w: W - rail, h };
    if (p > 0) { c.save(); box(rail, tab, W - rail, h); c.clip(); cover(img[P ? 'huny.dev.m' : 'huny.dev'], r, { fx: 0, fy: P ? seg(t, 11.2, 2.4, inOut) * .8 : 0, zoom: P ? 1 : 1 + (t - 9.9) * .012 }); c.restore(); }
  },
  voice(t) {
    const { W, H, P, u, cy, vs, vx, vy, tok } = L;
    if (t > 17.9 && t < 22) {
      const N = VOICE.env.length, v0 = VOICE.at, cyy = cy * .92, span = W * (P ? .86 : .8), into = seg(t, 17.8, .35, inOut), outp = seg(t, 21.1, .55, inOut);
      for (let i = 0; i < N; i++) {
        const g = Math.floor(i / 19), j = i % 19, px = L.cx + (g - 1) * W * .28, pw = W * .1, hit = seg(t, v0 + i / N * VOICE.dur, .16), dec = 1;
        const wx = L.cx + (i - (N - 1) / 2) * span / N, ww = span / N * .56, wh = Math.max(ww, ww + hit * VOICE.env[i] * H * (P ? .3 : .46) * dec);
        let x = lerp(px + (j - 9) * pw / 19, wx, into), w = lerp(pw / 19 + .7, ww, into), h = lerp(H * .34, wh, into), y = cyy;
        if (outp > 0) { const r = L.win[g], tx = P ? r.x + (j - 9) * r.w / 19 : r.x + (j - 9) * r.w / 19; x = lerp(x, tx, outp); w = lerp(w, r.w / 19 + .7, outp); h = lerp(h, r.h, outp); y = lerp(y, r.y, outp); }
        c.fillStyle = mix(WINE, RED, hit * (1 - outp)); box(x - w / 2, y - h / 2, w, h, w / 2 * into * (1 - outp)); c.fill();
      }
      const words = [['막대', 0], ['세', .36], ['개로', .52], ['앱', .78], ['예순아홉', .98], ['개를', 1.56], ['만들었습니다.', 1.8]], all = words.map(w => w[0]).join(' ');
      const z = fit(all, TX, P ? W * .055 : H * .052, W * .86); let x = L.cx - width(all, TX, z, -.02) / 2; const q = seg(t, 21, .35, inOut);
      for (const [w, a] of words) { text(w, x, H * (P ? .74 : .82), z, { font: TX, color: mix('#B98C86', WINE, seg(t, v0 + a, .1)), ls: -.02, p: seg(t, 17.9, .4), q }); x += width(w + ' ', TX, z, -.02); }
    }
    if (t > 21.5) {
      const a = '읽는 법부터', b = '목소리까지, 직접 만듭니다.', z = P ? fit(b, KR, W * .11, W - 2 * L.m) : H * .088;
      if (P) { text(a, L.m, H * .1, z, { color: WINE, p: seg(t, 22, .6) }); text(b, L.m, H * .1 + z * 1.15, z, { color: WINE, p: seg(t, 22.12, .6) }); }
      else text(a + ' ' + b, L.m, H * .175, z, { color: WINE, p: seg(t, 22, .6) });
    }
  },
  voiceOver(t, bars) {
    const { vs, vx, vy, tok, W, H, P, u } = L;
    if (t < 17.6) {
      const q = seg(t, 17.2, .35, inOut), o = i => ({ p: seg(t, 14.5 + i * .25, .6), q, color: WINE });
      text('막대', vx, vy(0), vs, o(0)); text('앱', vx, vy(1), vs, o(1)); text('만들었습니다.', vx, vy(2), vs, o(2));
      tok.forEach((k, i) => { const f = seg(t, 16 + i * .5, .35, inOut); text(k.a, k.x, vy(k.i), vs, { color: WHITE, p: seg(t, 14.5 + i * .25, .6), q: Math.max(f, q) }); text(k.b, k.x, vy(k.i), vs, { color: WHITE, p: f, q }); });
    }
    if (t > 21.7) [['chimera.huny.dev', .76], ['tts.huny.dev', 0], ['sing.huny.dev', .95]].forEach(([n, fx], i) => {
      const r = bars[['A', 'C', 'B'][i]], p = seg(t, 21.9 + i * .25, .6), e = 1 - clamp((t - 26.05) / .15); if (e <= 0 || p <= 0) return;
      c.save(); c.globalAlpha = e; c.beginPath(); c.rect(r.x - r.w / 2, r.y + r.h / 2 - r.h * p, r.w, r.h * p); c.clip();
      cover(img[n], r, { fx, fy: .2, zoom: 1.04 + (t - 22) * .012 });
      const z = P ? W * .036 : H * .026, w = width(n, MONO, z, -.02); c.fillStyle = WINE; c.fillRect(r.x - r.w / 2, r.y + r.h / 2 - z * 2.1, w + z * 1.5, z * 2.1); text(n, r.x - r.w / 2 + z * .7, r.y + r.h / 2 - z * .75, z, { font: MONO, ls: -.02 }); c.restore();
    });
  },
  riano(t, ptr) {
    const { W, H, P, u, m, g } = L;
    c.strokeStyle = '#FFFFFF10'; c.lineWidth = 1; const st = Math.max(W, H) / 24; c.beginPath(); for (let x = W / 2 % st; x < W; x += st) { c.moveTo(x, 0); c.lineTo(x, H); } for (let y = g.y % st; y < H; y += st) { c.moveTo(0, y); c.lineTo(W, y); } c.stroke();
    const z = P ? W * .13 : H * .125, y = P ? H * .15 : H * .2;
    text('Exploration over', m, y, fit('Exploration over', KR, z, W - 2 * m, -.05), { ls: -.05, p: seg(t, 26.6, .7) });
    text('Memorization', m, y + z * (P ? 1.05 : 1.1), z * 1.22, { font: SERIF, color: '#A1A1AA', ls: -.02, p: seg(t, 26.9, .8) });
    const n = seg(t, 27.1, 1.1, inOut); if (n > 0) {
      c.beginPath(); const M = 260; for (let i = 0; i <= M * n; i++) { const x = i / M, X = g.x + x * g.w, Y = g.y - curve(x, t) * g.h; i ? c.lineTo(X, Y) : c.moveTo(X, Y); }
      c.strokeStyle = WHITE; c.lineWidth = 7 * u; c.lineJoin = c.lineCap = 'round'; c.stroke();
    }
    const q = fIdx(t), i = Math.floor(q), fz = P ? W * .085 : H * .085, fy = P ? H * .88 : H * .915;
    if (t > 27.8) { const o = { align: 'right', color: WHITE }; text(F[i][0], W - m, fy, fz, { ...o, p: seg(t, 28 + i * 1.5 - (i ? .1 : .2), .4) }); if (i) text(F[i - 1][0], W - m, fy, fz, { ...o, q: seg(t, 28 + i * 1.5 - .1, .3) }); }
    const note = '수학·과학 실험 1,500여 개'; text(note, m, P ? H * .3 : fy, P ? W * .042 : H * .034, { font: TX, color: '#A1A1AA', p: seg(t, 29, .6) });
  },
  rianoOver(t, bars, ptr) {
    if (t < 27 || t > 37.95) return; const { u } = L, k = tangent(t, ptr), a = seg(t, 27.1, .3);
    c.save(); c.globalAlpha = a; c.fillStyle = WHITE; c.beginPath(); c.arc(k.X, k.Y, 15 * u, 0, 7); c.fill(); c.fillStyle = INDIGO; c.beginPath(); c.arc(k.X, k.Y, 8 * u, 0, 7); c.fill();
    const z = Math.max(13, L.P ? L.W * .036 : L.H * .034), lab = `기울기 ${(k.d * L.g.h / L.g.w).toFixed(2).replace('-', '−')}`, w = width(lab, MONO, z, -.02); const lx = clamp(k.X + 26 * u, 0, L.W - w - 20 * u), ly = k.Y - 44 * u; c.fillStyle = INDIGO; box(lx - z * .5, ly - z * 1.1, w + z, z * 1.6, z * .3); c.fill(); text(lab, lx, ly, z, { font: MONO, color: NIGHT, ls: -.02 }); c.restore();
  },
  self(t) {
    const { W, H, P, m } = L, y = P ? H * .14 : H * .135;
    if (P) { const z = fit('나중의 나에게 보내세요.', KR, W * .12, W - 2 * m); text('빠르게 저장하고,', m, y, z, { p: seg(t, 38.4, .6) }); text('나중의 나에게 보내세요.', m, y + z * 1.25, z, { p: seg(t, 41.5, .6) }); }
    else { const z = fit('빠르게 저장하고, 나중의 나에게 보내세요.', KR, H * .1, W - 2 * m), a = '빠르게 저장하고, '; text(a.trim(), m, y + z * .5, z, { p: seg(t, 38.4, .6) }); text('나중의 나에게 보내세요.', m + width(a, KR, z, -.03), y + z * .5, z, { p: seg(t, 41.5, .6) }); }
  },
  selfOver(t, bars) {
    const { W, H, P, u, row, rowH } = L, e = 1 - clamp((t - 46) / .12);
    const rows = [['Save now', '마주친 순간 저장하고', 38.5], ['Forget safely', '마음 놓고 잊었다가', 40], ['Revisit later', '필요할 때 다시 만나요', 41.5]];
    rows.forEach(([a, b, at], i) => {
      const r = bars['ACB'[i]], z = rowH * (P ? .3 : .42), x = r.x - r.w / 2 + rowH * .28, gone = i === 1 ? seg(t, 40.6, .9, inOut) : 0, col = mix(VIOLET, WHITE, gone);
      if (t < at - .2) return;
      c.save(); c.globalAlpha = e;
      text(a, x, r.y + (P ? -rowH * .02 : z * .35), z, { color: col, ls: -.04, p: seg(t, at + .1, .5) });
      const z2 = rowH * (P ? .18 : .25), bx = P ? x : x + width('Forget safely', KR, z, -.04) + rowH * .35; text(b, bx, r.y + (P ? rowH * .3 : z2 * .36), z2, { font: TX, color: col, p: seg(t, at + .2, .5) }); c.restore();
    });
    // 저장한 것 하나가 세 줄을 지나간다
    if (t < 38.9) return;
    const A = row(0), lab = '나중에 읽을 글', z = rowH * (P ? .15 : .2), w = width(lab, TX, z, -.02) + z * 2, h = z * 2.3, x = A.x + A.w / 2 - rowH * .22 - w / 2;
    const d1 = seg(t, 38.9, .45, back), d2 = seg(t, 40.15, .5, inOut), d3 = seg(t, 41.75, .5, back), y = t < 41.7 ? lerp(A.y, row(1).y, d2) : row(2).y, k = t < 41.7 ? d1 : d3, a = t < 41.7 ? 1 - seg(t, 40.7, .7, inOut) : 1;
    c.save(); c.globalAlpha = a * e; c.translate(x, y); c.scale(k, k); c.fillStyle = t >= 41.7 ? '#FFD84D' : INK; box(-w / 2, -h / 2, w, h, h / 2); c.fill(); text(lab, 0, z * .36, z, { font: TX, color: t >= 41.7 ? INK : WHITE, align: 'center', ls: -.02 }); c.restore();
  },
  hwanse(t) {
    const { W, H, P, u, m, snap, px } = L, ft = Math.floor(t * 15) / 15;
    for (let i = 0; i < 70; i++) { const tw = Math.floor(ft * 2 + hash(i) * 9) % 4; c.fillStyle = tw ? '#4A4380' : '#B9B0FF'; c.fillRect(snap(hash(i + 50) * W), snap(hash(i + 150) * H * .9), px, px); }
    if (t < 53.2) {
      let last = -1; HITS.forEach(([a], i) => { if (ft >= a) last = i; });
      const hp = last < 0 ? 1250 : HITS[last][1], since = last < 0 ? 9 : ft - HITS[last][0], sh = since < .2 ? (Math.floor(since * 30) % 2 ? 2 : -2) * px : 0;
      const z = P ? W * .27 : Math.min(H * .38, W * .2), x = P ? L.cx : m, al = P ? 'center' : 'left', y = P ? H * .42 : H * .5, p = ft >= 46.8 ? 1 : 0; if (!p) return;
      text('데드 드래곤', x, y - z * .98, z * .22, { font: PX, color: '#C9C2FF', align: al, ls: 0 });
      const s = hp.toLocaleString('en-US'); text(s, x + sh + px * 2, y + px * 2, z, { font: PX, color: '#4A2B18', align: al, ls: 0 }); text(s, x + sh, y, z, { font: PX, color: since < .1 ? WHITE : hp ? GOLD : '#FF6B5E', align: al, ls: 0 });
      if (last >= 0 && hp && since < .45) text('−' + ((last ? HITS[last - 1][1] : 1250) - hp), (P ? W - m : m + width('1,250', PX, z) + z * .2), y - snap(since * z * .9) - z * (P ? .95 : .1), z * .34, { font: PX, color: '#FF6B5E', ls: 0, align: P ? 'right' : 'left' });
      if (hp === 0) text('쓰러졌다!', P ? L.cx : m + width('0', PX, z) + z * .3, P ? y + z * .5 : y, z * .36, { font: PX, color: WHITE, align: al, ls: 0 });
      text('환세취호전, 궁금하면 직접 실험합니다.', m, P ? H * .83 : H * .915, fit('환세취호전, 궁금하면 직접 실험합니다.', PX, P ? W * .05 : H * .036, W - 2 * m), { font: PX, color: WHITE, ls: 0, alpha: ft >= 47.5 ? 1 : 0 });
    } else {
      const q = clamp((t - 53.2) / 1.1), cells = Math.round(12 * 2 ** (Math.floor(q * 6) * .9)), im = img[P ? 'hwanse.dev.m' : 'hwanse.dev']; if (!im) return;
      const k = Math.max(W / im.width, H / im.height) * (P ? 1 : 1 + (t - 53.2) * .01), sw = W / k, sh = H / k, sx = (im.width - sw) * .5, sy = (im.height - sh) * (P ? 0 : .3);
      if (q >= 1) { c.drawImage(im, sx, sy, sw, sh, 0, 0, W, H); return; }
      const cw = Math.min(cells, 1200), ch = Math.max(1, Math.round(cw * H / W)); tiny.width = cw; tiny.height = ch; tiny.getContext('2d').drawImage(im, sx, sy, sw, sh, 0, 0, cw, ch);
      c.imageSmoothingEnabled = false; c.drawImage(tiny, 0, 0, cw, ch, 0, 0, W, H); c.imageSmoothingEnabled = true;
    }
  },
  hwanseOver(t, bars) {
    if (t < 46.55 || t > 53.3) return; const { px, P, W, H } = L, z = P ? W * .042 : H * .034;
    ['아타호', '린샹', '스마슈'].forEach((n, i) => { const r = bars['ACB'[i]], x = r.x - r.w / 2, y = r.y - r.h / 2; c.strokeStyle = WHITE; c.lineWidth = px; c.strokeRect(x - px * 1.5, y - px * 1.5, r.w + px * 3, r.h + px * 3); c.fillStyle = '#FFFFFF66'; c.fillRect(x, y, r.w, px); text(n, x - px * 4, r.y + z * .36, z, { font: PX, color: WHITE, align: 'right', ls: 0 }); });
  },
  apps(t) {
    const { W, H, P, m, wall } = L; if (t < 60) return;
    const n = t < 60.2 ? 3 : Math.max(3, TILES.filter(k => t > k.at + .15).length), q = seg(t, 66.2, .4, inOut), x = P ? m : wall.right + W * .045, room = W - m - x;
    const z = P ? W * .25 : fit('69', KR, H * .42, room, -.06), y = P ? wall.bottom + z * .95 : H * .5, z2 = fit('시계부터 코덱까지.', KR, P ? W * .075 : H * .07, P ? W * .46 : room);
    text(String(n), x, y, z, { color: INK, ls: -.06, p: seg(t, 60.1, .5), q });
    if (P) { const x2 = x + width('69', KR, z, -.06) + W * .05; text('직접 만든 앱,', x2, y - z2 * 1.25, z2, { color: INK, p: seg(t, 62.3, .5), q }); text('시계부터 코덱까지.', x2, y, z2, { color: INK, p: seg(t, 62.45, .5), q }); }
    else { text('직접 만든 앱,', x, y + z2 * 1.5, z2, { color: INK, p: seg(t, 62.3, .5), q }); text('시계부터 코덱까지.', x, y + z2 * 2.75, z2, { color: INK, p: seg(t, 62.45, .5), q }); }
  },
  appsOver(t, bars) {
    const { wall, W, H, P, u } = L;
    if (t < 60.15) { for (const g of 'ACB') { const [n, q] = cutOf(g, t); if (t < 56.9 + { A: 0, C: .25, B: .5 }[g] - .25) continue; const r = bars[g]; cover(img[n], r, { fx: FOCUS[n] ?? .5, fy: .5, zoom: ({ 'sejong.huny.dev': 1.25, '3d.huny.dev': 1.14, 'anime.huny.dev': 1.2 }[n] ?? 1.02) + q * .05 + (1 - seg(q, 0, .2)) * .1 }); } return; }
    if (t > 67.65) return;
    const open = seg(t, 60.15, .9, inOut) - seg(t, 66.7, .8, inOut), gap = wall.cell * .09 * open, A = img.wall, push = 1;
    TILES.forEach((k, i) => {
      const x = wall.x + k.c * wall.cell, y = wall.y + k.r * wall.ch, w = wall.cell - gap, h = wall.ch - gap, f = clamp((t - k.at) / .34), o = clamp((t - k.off) / .3), sx = o > 0 ? Math.abs(Math.cos(o * Math.PI)) : Math.abs(Math.cos(f * Math.PI));
      c.save(); c.translate(x + wall.cell / 2, y + wall.ch / 2); c.scale(Math.max(.02, sx), 1); const ov = gap ? 0 : .5;
      if (o > .5) { c.fillStyle = ORANGE; c.fillRect(-w / 2 - ov, -h / 2 - ov, w + 2 * ov, h + 2 * ov); }
      else if (f > .5) { if (!A) { c.fillStyle = INK; c.fillRect(-w / 2, -h / 2, w, h); } else c.drawImage(A, k.img % 9 * 192, Math.floor(k.img / 9) * 160, 192, 160, -w / 2, -h / 2, w, h); }
      else { const n = cutOf(k.g, 60)[0], im = img[n], r = L.wallBar[k.g]; if (im) { const s = Math.max(r.w / im.width, r.h / im.height) * 1.07, sw = r.w / s, sh = r.h / s, ox = (im.width - sw) * (FOCUS[n] ?? .5), oy = (im.height - sh) * .5; c.drawImage(im, ox + sw * k.u, oy + sh * k.v, sw * k.du, sh * k.dv, -w / 2 - ov, -h / 2 - ov, w + 2 * ov, h + 2 * ov); } }
      c.restore();
    });
  },
  logo() {},
  logoOver(t) {
    const { k, P, W } = L, mv = seg(t, 69.65, .6, inOut), logoC = [0, 1].map(i => lerp(L.logo0[i], L.logoC[i], mv));
    const p = seg(t, 69, .5, back);
    if (t >= 69) {
      const ox = logoC[0] - 507 * k, oy = logoC[1] - 522 * k;
      const body = clip => { c.save(); c.translate(ox, oy); c.scale(k, k); c.beginPath(); clip(); c.clip(); };
      // 기둥과 가로대 자리에 새의 몸이 드러난다
      c.save(); c.translate(ox, oy); c.scale(k, k); c.beginPath(); c.rect(140, 150, 735, 745); c.fillStyle = ORANGE; c.fill(); c.restore();
      if (t > 69.6) { body(() => c.rect(0, 0, 1024, 1024)); c.fillStyle = WHITE; c.fill(MARKPATH); c.restore(); }
      else { body(() => { c.rect(0, 0, 381, 1024); c.rect(381, 451, 700, 600); c.rect(633, 0, 400, 1024); }); c.fillStyle = WHITE; c.fill(MARKPATH); c.restore();
      body(() => c.rect(380, 0, 255, 460)); c.translate(0, (1 - p) * 190); c.fillStyle = WHITE; c.fill(MARKPATH); c.restore(); }
      const old = 1 - seg(t, 69, .25); if (old > 0) { c.save(); c.globalAlpha = old; for (const n of 'ABC') { const r = L.logo[n]; c.fillStyle = WHITE; box(r.x - r.w / 2, r.y - r.h / 2, r.w, r.h, r.r); c.fill(); } c.restore(); }
      const e = seg(t, 69.2, .35, back), bt = (t - 70.6) % 2.4, bl = t > 70.5 && bt < .16 ? Math.abs(bt / .08 - 1) : 1;
      c.save(); c.translate(ox + 602 * k, oy + 550 * k); c.scale(k * Math.max(0, e), k * Math.max(0, e) * Math.max(.08, bl)); c.fillStyle = '#BC4527'; c.beginPath(); c.arc(0, 0, 72, 0, 7); c.fill(); c.fillStyle = WHITE; c.beginPath(); c.arc(27, -25, 20, 0, 7); c.fill(); c.restore();
    }
    text('후니데브', L.nameX, L.nameY, L.nameSize, { align: P ? 'center' : 'left', ls: -.05, p: seg(t, 70.05, .7), alpha: clamp((t - 70.05) / .1) });
    const tag = '목소리를 만들고, 웹으로 실험합니다.', tz = fit(tag, TX, L.nameSize, L.nameW * .98, -.02);
    text(tag, L.nameX + (P ? 0 : L.nameSize * .04), L.nameY + (P ? W * .1 : L.nameSize * .42), tz, { font: TX, align: P ? 'center' : 'left', ls: -.02, p: seg(t, 71.5, .6) });
  },
};
const MARKPATH = new Path2D('M224 165H310Q380 165 380 235V452C381 470 392 466 406 456C418 448 430 446 438 439C433 428 426 421 426 407C426 387 445 379 470 379C486 379 502 385 507 376C505 360 496 352 496 333C496 313 510 305 528 305C568 308 603 350 618 396C622 408 629 415 641 421C695 450 728 502 728 556C728 584 722 604 716 622C711 635 704 642 704 649C708 657 718 665 727 672Q736 677 745 669L829 601Q849 582 831 563L757 511C742 460 707 415 664 392C648 386 638 381 637 366L634 300V235Q634 165 704 165H790Q860 165 860 239V805Q860 879 788 879H690C648 879 632 862 628 836C620 745 536 678 428 678H398Q380 678 380 696V805Q380 879 308 879H226Q154 879 154 805V239Q154 165 224 165Z');
const door = { x: 0, y: 0, size: 0 }; // 첫 화면 제목: 왼쪽, 가운데 높이, 글자 크기
const tiny = document.createElement('canvas');
const WIPER = [null, 'A', 'B', 'C', 'B', 'A', 'C', 'C'];

/* ── 한 프레임 ─────────────────────────── */
export const sceneAt = t => { let i = 0; while (i < SCENES.length - 1 && t >= SCENES[i + 1].t) i++; return i; };
export function render(ctx, W, H, t, { ptr = null, blink = 1, gate = null } = {}) {
  c = ctx; layout(W, H); if (gate) Object.assign(door, gate); c.globalAlpha = 1;
  const i = sceneAt(t), id = SCENES[i].id, bars = { A: bar('A', t), B: bar('B', t), C: bar('C', t) };
  const paint = (k, clip) => { c.save(); if (clip) { c.beginPath(); c.rect(...clip); c.clip(); } c.fillStyle = BG[k]; c.fillRect(0, 0, W, H); draw[SCENES[k].id](t, ptr); c.restore(); };
  const from = (b, p) => { const x0 = lerp(b.x - b.w / 2, 0, p), y0 = lerp(b.y - b.h / 2, 0, p), x1 = lerp(b.x + b.w / 2, W, p), y1 = lerp(b.y + b.h / 2, H, p); return [x0, y0, x1 - x0, y1 - y0]; };
  const p = seg(t, SCENES[i].t, WIPE, inOut);
  if (i && p < 1) { const s0 = SCENES[i].t - .001; paint(i - 1); c.save(); const keep = draw[SCENES[i - 1].id + 'Over']; if (keep && p < .9) { const old = { A: bar('A', s0), B: bar('B', s0), C: bar('C', s0) }; for (const n of 'CAB') if (i !== 7) drawBar(old[n]); keep(Math.min(t, s0), old, ptr); } c.restore(); paint(i, from(bar(WIPER[i], s0), p)); }
  else paint(i);
  if (i === 0 && t > 1.8) { const q = seg(t, 1.95, .45, inOut); c.fillStyle = ORANGE; c.fillRect(...from(L.hMid.C, q)); draw.start(t); }
  // 막대
  if (id === 'riano' && t >= 27) { const k = tangent(t, ptr), q = seg(t, 27, .3, inOut); Object.assign(bars.B, { x: lerp(bars.B.x, k.X, q), y: lerp(bars.B.y, k.Y, q), rot: k.rot * q }); }
  if (id === 'hwanse' && t < 52.9) { const ft = Math.floor(t * 15) / 15; HITS.forEach(([a], j) => { const n = 'ACBACB'[j], d = ft - a; if (d > -.2 && d < .2) { bars[n].x += L.px * (d < 0 ? 5 : -1) * (d < 0 ? 1 : 2); if (Math.abs(d) < .07) bars[n].col = WHITE; } }); }
  if (t < .35) { // 제목 끝에서 깜박이던 커서가 글자를 지우고 첫 막대가 된다
    const ttl = '후니데브 쇼릴', z = door.size || fit(ttl, KR, H * .15, W * .8), x0 = door.size ? door.x : L.cx - width(ttl, KR, z, -.04) / 2, y0 = door.size ? door.y : L.cy * .96;
    const n = Math.ceil(ttl.length * (1 - clamp((t - PRE) / .6))), w = width(ttl.slice(0, n), KR, z, -.04), f = seg(t, -.3, .2, inOut), q = seg(t, -.15, .5), g = L.hMid.A;
    if (t < 0) text(ttl.slice(0, n), x0, y0 + z * .36, z, { ls: -.04 });
    const thin = Math.max(3, z * .07);
    bars.A = { x: lerp(lerp(x0 + w + z * .12, L.cx, f), g.x, q), y: lerp(lerp(y0, L.cy * .96, f), g.y, q), w: lerp(thin, g.w, q), h: lerp(z * 1.06, g.h, q), r: g.r * q, col: WHITE, a: t <= PRE ? blink : 1, rot: 0 };
  }
  if (!(id === 'logo' && t >= 69)) for (const n of 'CAB') drawBar(bars[n]);
  c.globalAlpha = 1; draw[id + 'Over']?.(t, bars, ptr); c.globalAlpha = 1;
}
