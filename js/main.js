import { render, loadFirst, loadRest, SCENES, END, PRE, sceneAt } from './reel.js';

const $ = id => document.getElementById(id), body = document.body;
const stage = $('stage'), ctx = stage.getContext('2d', { alpha: false });
let W = 0, H = 0, t = PRE, playing = false, started = false, muted = false, base = 0;

/* 소리: 화면 시계가 기준이고, 재생할 때마다 같은 위치에서 소리를 건다 */
let ac = null, gain = null, buffer = null, node = null, nodeAt = 0, cuedAt = 0;
const bytes = fetch('audio/score.mp3').then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
async function wake() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC(); gain = ac.createGain(); gain.gain.value = muted ? 0 : 1; gain.connect(ac.destination);
    const b = await bytes; if (b) buffer = await ac.decodeAudioData(b).catch(() => null);
  }
  if (ac.state === 'suspended') await ac.resume().catch(() => {});
}
function cut() { if (node) { try { node.stop(); } catch { /* 이미 멈춤 */ } node.disconnect(); node = null; } }
function cue() {
  cuedAt = performance.now(); cut(); if (!playing || !buffer || ac.state !== 'running') return;
  const now = (performance.now() - base) / 1000; if (now >= END) return;
  node = ac.createBufferSource(); node.buffer = buffer; node.connect(gain);
  const lead = Math.max(0, -now); nodeAt = ac.currentTime + lead - Math.max(0, now);
  node.start(ac.currentTime + lead, Math.max(0, now));
}

/* 재생 */
function play() {
  if (t >= END) t = 0;
  playing = true; base = performance.now() - t * 1000;
  body.classList.remove('paused'); $('play').setAttribute('aria-label', '멈추기'); $('end').hidden = true;
  wake().then(cue); stir(); requestAnimationFrame(tick);
}
function pause() { playing = false; cut(); body.classList.add('paused'); $('play').setAttribute('aria-label', '재생'); stir(); }
function seek(x) { t = Math.min(END, Math.max(0, x)); base = performance.now() - t * 1000; if (t < END) $('end').hidden = true; if (playing) { cue(); } draw(); }
function start(quiet, from = PRE) {
  if (started || $('go').disabled) return; started = true; if (quiet) setMute(true);
  const door = gateBox();
  body.classList.remove('gate'); $('gate').hidden = true; t = from; render(ctx, W, H, t, { ptr, gate: door }); play(); $('play').focus({ preventScroll: true, focusVisible: false });
}
function setMute(m) { muted = m; if (gain) gain.gain.setTargetAtTime(m ? 0 : 1, ac.currentTime, .02); body.classList.toggle('muted', m); $('sound').setAttribute('aria-label', m ? '소리 켜기' : '소리 끄기'); }

/* 그리기 */
const ptr = { x: null, p: 0, want: 0 };
function gateBox() { const k = W / innerWidth, e = $('title'), b = e.getBoundingClientRect(); return { x: b.left * k, y: (b.top + b.height / 2) * k, size: parseFloat(getComputedStyle(e).fontSize) * k }; }
function draw(blink = 1) { render(ctx, W, H, t, { ptr, blink, gate: started ? null : gateBox() }); panel(); }
function tick() {
  if (!playing) return;
  t = (performance.now() - base) / 1000;
  // 오디오 장치가 깨어나는 동안에는 시계가 밀리므로, 자리를 잡은 뒤에 한 번만 맞춘다
  if (node && t > 0 && performance.now() - cuedAt > 700 && Math.abs(ac.currentTime - nodeAt - t) > .08) cue();
  ptr.p += (ptr.want - ptr.p) * .12;
  if (t >= END) { t = END; pause(); finish(); }
  draw(); if (playing) requestAnimationFrame(tick);
}
function finish() { $('end').hidden = false; body.classList.remove('idle'); }
function resize() {
  const d = Math.min(window.devicePixelRatio || 1, 2); let w = innerWidth * d, h = innerHeight * d; const k = Math.min(1, 2560 / Math.max(w, h));
  W = stage.width = Math.round(w * k); H = stage.height = Math.round(h * k); cuts(); draw();
}

/* 조작 막대 */
const parts = SCENES.map((s, i) => {
  const b = document.createElement('button'), f = document.createElement('i'), l = document.createElement('span'), to = SCENES[i + 1]?.t ?? END;
  b.type = 'button'; b.style.flex = `${to - s.t} 1 0`; l.textContent = s.name; b.setAttribute('aria-label', `${s.name} 장면으로`); b.append(f, l);
  b.onclick = e => { const r = b.getBoundingClientRect(), q = e.detail ? (e.clientX - r.left) / r.width : 0; seek(s.t + (to - s.t) * q); };
  $('track').append(b); return { b, f, a: s.t, z: to };
});
let shown = -1;
function panel() {
  for (const p of parts) p.f.style.transform = `scaleX(${Math.min(1, Math.max(0, (t - p.a) / (p.z - p.a)))})`;
  const i = sceneAt(t); if (i === shown && started) return; shown = i;
  parts.forEach((p, k) => k === i ? p.b.setAttribute('aria-current', 'true') : p.b.removeAttribute('aria-current'));
  const s = $('site'); s.hidden = !started || i === 0 || i === 7; s.href = 'https://' + SCENES[i].site; s.textContent = SCENES[i].site + ' ↗';
}
let idle; function stir() { body.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => { if (playing && !$('bar').matches(':hover') && !document.querySelector('#bar :focus-visible')) body.classList.add('idle'); }, 2600); }

/* 첫 화면의 대표 장면 세 컷: 누르면 그 장면부터 본다 */
const CUTS = [{ at: 19.9, from: 14, name: '글자를 목소리로' }, { at: 49.62, from: 46, name: '게임을 실험으로' }, { at: 63.5, from: 56, name: '로고를 앱 69개로' }].map(k => {
  const b = document.createElement('button'), v = document.createElement('canvas'), l = document.createElement('span'), n = document.createElement('b'), m = document.createElement('time');
  b.type = 'button'; n.textContent = k.name; n.style.fontWeight = 400; m.textContent = `${Math.floor(k.from / 60)}:${String(k.from % 60).padStart(2, '0')}`; b.setAttribute('aria-label', `${k.name}, ${k.from}초부터 보기`);
  v.setAttribute('aria-hidden', 'true'); l.append(n, m); b.append(v, l); b.onclick = () => start(false, k.from); $('cuts').append(b); return { ...k, v };
});
let ready = false;
function cuts() {
  if (started || !ready) return; const d = Math.min(devicePixelRatio || 1, 2);
  for (const k of CUTS) { const w = Math.round(k.v.clientWidth * d), h = Math.round(k.v.clientHeight * d); if (!w || !h) continue; k.v.width = w; k.v.height = h; render(k.v.getContext('2d'), w, h, k.at); }
}

$('go').onclick = () => start(false); $('mute-go').onclick = () => start(true);
$('play').onclick = () => playing ? pause() : play(); $('again').onclick = () => { t = 0; play(); };
$('sound').onclick = () => setMute(!muted);
$('full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {});
if (!document.documentElement.requestFullscreen) $('full').hidden = true;
stage.onclick = () => { if (started) playing ? pause() : t < END && play(); };
addEventListener('pointermove', e => { stir(); if (e.target === stage) { ptr.x = e.clientX / innerWidth * W; ptr.want = 1; } else ptr.want = 0; });
addEventListener('pointerdown', e => { stir(); if (e.target === stage) { ptr.x = e.clientX / innerWidth * W; } });
document.addEventListener('pointerleave', () => { ptr.want = 0; });
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || ['Tab', 'Shift', 'Escape'].includes(e.key) || /^F\d+$/.test(e.key)) return;
  const onControl = e.target.closest?.('button,a');
  if (!started) return; // 첫 화면에서는 버튼으로 고른다
  stir();
  if (e.key === ' ' && !onControl) { e.preventDefault(); playing ? pause() : play(); }
  else if (e.key === 'ArrowRight') seek(t + 3); else if (e.key === 'ArrowLeft') seek(t - 3);
  else if (e.key === 'm' || e.key === 'M') setMute(!muted); else if (e.key === 'f' || e.key === 'F') $('full').click();
});
document.addEventListener('visibilitychange', () => { if (document.hidden && playing) pause(); });
addEventListener('resize', resize);

resize();
const hasTime = new URLSearchParams(location.search).has('t');
loadFirst().then(() => { ready = true; resize(); const rest = loadRest(); return hasTime ? rest : Promise.race([rest, new Promise(ok => setTimeout(ok, 4000))]); }).then(() => { // 느린 연결에서도 4초 뒤에는 시작할 수 있다
  const at = parseFloat(new URLSearchParams(location.search).get('t'));
  $('go').disabled = $('mute-go').disabled = false; resize();
  if (at >= 0) { started = true; body.classList.remove('gate'); body.classList.add('paused'); $('gate').hidden = true; seek(at); if (at >= END) finish(); return; }
  (function wait() { if (started) return; draw(Math.floor(performance.now() / 530) % 2 ? 0 : 1); setTimeout(wait, 90); })();
});
