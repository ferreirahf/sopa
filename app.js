'use strict';
const $ = id => document.getElementById(id);
let T = 8; // lado do tabuleiro do nível aberto
const CHAVE = 'sopa.v1', CACHE = 'sopa-app';
const CORES = ['#ffd75e', '#9be3b0', '#ffb3a1', '#a8d4ff', '#dcc0ff', '#ffc2e0', '#c9e87a', '#8fe3e0'];
const MAUS = /PUTA|PUTO|CONA|MERDA|FODA|FODE|CARALHO|PORRA|PILA|PICA|CABRAO|NAZI|CAGA|MIJA|COITO|PENIS/;
const semAcento = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
const num = n => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0');

/* ---------- ESTADO GUARDADO ---------- */
let S = {nivel: 1, dia: 5, feitos: {}, prog: {}, som: true};
try { S = Object.assign(S, JSON.parse(localStorage.getItem(CHAVE) || '{}')); } catch {}
function guardar() {
  const k = Object.keys(S.prog);
  if (k.length > 60) k.filter(n => +n !== jogo.n).slice(0, k.length - 60).forEach(n => delete S.prog[n]);
  try { localStorage.setItem(CHAVE, JSON.stringify(S)); } catch {}
}
navigator.storage?.persist?.().catch(() => {});

/* ---------- GERADOR: O MESMO NÍVEL DÁ SEMPRE O MESMO TABULEIRO ---------- */
function sorte(seed) {
  let a = seed >>> 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
/* Dificuldade entre 0 e 1: sobe em todos os níveis e nunca chega a 1. */
const dificuldade = n => 1 - 30 / (29 + n);
const LETRAS = 'AAAAAAAAAAAAAAEEEEEEEEEEEEIIIIIIOOOOOOOOOOUUUUSSSSSSSRRRRRRRNNNNNDDDDDMMMMTTTTTCCCCLLLPPPVVGGHQBBFFZJX';
const DIRS = [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]];
/* Tabuleiro: 8x8 no início, mais uma linha e coluna a cada 3 níveis, até 15x15. */
const lado = n => Math.min(15, 8 + Math.floor((n - 1) / 3));
function gerar(n) {
  T = lado(n);
  for (let t = 0; ; t++) { const g = tentar(n, t); if (g) return g; }
}
function tentar(n, t) {
  const d = dificuldade(n), R = sorte(Math.imul(n, 2654435761) + t * 7919), N = PALAVRAS.length;
  const quantas = Math.min(8 + Math.round(12 * d), T < 15 ? Math.round(T * T * .08) : 20);
  const pesos = [1, 1, Math.min(1, .05 + d * 3), d * 2, d * 1.6, d * 1.6, d * 1.5, d * 1.5].map((p, i) => i > 2 && n < 3 ? 0 : p);
  const soma = pesos.reduce((a, b) => a + b);
  const de = Math.floor(N * .72 * d ** 1.3), ate = Math.min(N, de + 700 + Math.floor(N * .25 * d));
  const min = 4, max = Math.min(T - 1, 8 + Math.round(3 * d)), curta = d * .6;
  const G = Array.from({length: T}, () => Array(T).fill('')), P = [];
  for (let k = 0; P.length < quantas; k++) {
    if (k > 3000) return null;
    const w = PALAVRAS[de + Math.floor(R() * (ate - de))], L = semAcento(w), c = L.length;
    if (c < min || c > max || (c > 6 && R() < curta)) continue;
    const inv = [...L].reverse().join('');
    if (P.some(p => p.L.includes(L) || L.includes(p.L) || p.L.includes(inv) || inv.includes(p.L))) continue;
    for (let i = 0; i < 60; i++) {
      let x = R() * soma, q = 0; while ((x -= pesos[q]) > 0 && q < 7) q++;
      const [dr, dc] = DIRS[q], r = Math.floor(R() * T), s = Math.floor(R() * T);
      const fr = r + dr * (c - 1), fc = s + dc * (c - 1);
      if (fr < 0 || fr >= T || fc < 0 || fc >= T) continue;
      let cruza = 0, ok = true;
      for (let j = 0; j < c && ok; j++) { const v = G[r + dr * j][s + dc * j]; if (v) v === L[j] ? cruza++ : ok = false; }
      if (!ok || (!cruza && i < 40 * d)) continue; // níveis altos: mais palavras cruzadas
      for (let j = 0; j < c; j++) G[r + dr * j][s + dc * j] = L[j];
      P.push({w: w.toUpperCase(), L, r, c: s, dr, dc}); break;
    }
  }
  const base = G.map(l => l.slice()), todas = P.map(p => p.L).join('');
  for (let k = 0; k < 40; k++) {
    for (let r = 0; r < T; r++) for (let c = 0; c < T; c++) G[r][c] = base[r][c];
    // iscas: pedaços das palavras para enganar, cada vez mais
    for (let i = 0; i < 26 * d; i++) {
      const L = P[Math.floor(R() * P.length)].L, tam = Math.min(L.length - 1, 2 + Math.floor(R() * 3));
      const [dr, dc] = DIRS[Math.floor(R() * 8)], r = Math.floor(R() * T), s = Math.floor(R() * T);
      const fr = r + dr * (tam - 1), fc = s + dc * (tam - 1);
      if (fr < 0 || fr >= T || fc < 0 || fc >= T) continue;
      let ok = true; for (let j = 0; j < tam; j++) if (G[r + dr * j][s + dc * j]) ok = false;
      if (ok) for (let j = 0; j < tam; j++) G[r + dr * j][s + dc * j] = L[j];
    }
    for (const l of G) for (let c = 0; c < T; c++) if (!l[c]) l[c] = R() < d ? todas[Math.floor(R() * todas.length)] : LETRAS[Math.floor(R() * LETRAS.length)];
    if (limpo(G, P)) return {n, G, P};
  }
  return null;
}
/* Rejeita palavrões formados por acaso e palavras repetidas no tabuleiro. */
function limpo(G, P) {
  const ls = [];
  for (const [dr, dc] of DIRS) for (let r = 0; r < T; r++) for (let c = 0; c < T; c++) {
    if (G[r - dr]?.[c - dc]) continue;
    let s = ''; for (let y = r, x = c; G[y]?.[x]; y += dr, x += dc) s += G[y][x];
    ls.push(s);
  }
  const tudo = ls.join(' ');
  return !MAUS.test(tudo) && P.every(p => tudo.split(p.L).length === ([...p.L].reverse().join('') === p.L ? 3 : 2));
}

/* Um nível abre quando o anterior está completo. */
function aberto() { let n = 1; while (S.feitos[n]) n++; return n; }

/* ---------- JOGO ---------- */
let jogo, prog, sel = null, ancora = null, mexeu = false;
const grelha = $('grelha'), riscos = $('riscos'); let cels = [];

function abrir(n) {
  S.nivel = n; jogo = gerar(n);
  prog = S.prog[n] ||= {f: {}, h: {}};
  for (const w in prog.f) if (!jogo.P.some(p => p.w === w)) { prog.f = {}; prog.h = {}; break; } // dicionário mudou
  sel = ancora = null;
  $('tNivel').textContent = 'NÍVEL ' + num(n);
  grelha.style.setProperty('--n', T); riscos.setAttribute('viewBox', `0 0 ${T} ${T}`);
  cels = jogo.G.flat().map(l => { const s = document.createElement('span'); s.textContent = l; return s; });
  grelha.replaceChildren(riscos, ...cels);
  $('palavras').replaceChildren(...jogo.P.map(p => { const li = document.createElement('li'); li.textContent = p.w; p.li = li; return li; }));
  $('palavras').scrollTop = 0;
  desenhar(); guardar();
}
const faltam = () => jogo.P.filter(p => !(p.w in prog.f));
function linha(a, cor, op = 1) {
  const l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  const e = a.r === a.fr && a.c === a.fc ? .001 : 0;
  l.setAttribute('x1', a.c + .5); l.setAttribute('y1', a.r + .5); l.setAttribute('x2', a.fc + .5 + e); l.setAttribute('y2', a.fr + .5);
  l.setAttribute('stroke', cor); l.style.opacity = op; return l;
}
function bola(r, c) {
  const o = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  o.setAttribute('class', 'pista'); o.setAttribute('cx', c + .5); o.setAttribute('cy', r + .5); o.setAttribute('r', .46); return o;
}
function desenhar() {
  const els = [];
  jogo.P.forEach((p, i) => {
    const feita = p.w in prog.f, dica = prog.h[p.w];
    const fr = p.r + p.dr * (p.L.length - 1), fc = p.c + p.dc * (p.L.length - 1);
    if (feita) els.push(linha({r: p.r, c: p.c, fr, fc}, CORES[i % CORES.length], .92));
    else if (dica) { els.push(bola(p.r, p.c)); if (dica > 1) els.push(bola(fr, fc)); }
    p.li.className = feita ? 'feita' : dica ? 'pista' : '';
    p.li.style.background = feita ? CORES[i % CORES.length] : '';
  });
  if (sel) els.push(linha(sel, '#ffc93c', .92));
  // letras escuras por baixo das marcas claras
  const marcadas = new Set(), marca = (r, c, dr, dc, n) => { for (let i = 0; i < n; i++) marcadas.add((r + dr * i) * T + c + dc * i); };
  for (const p of jogo.P) if (p.w in prog.f) marca(p.r, p.c, p.dr, p.dc, p.L.length);
  if (sel) marca(sel.r, sel.c, Math.sign(sel.fr - sel.r), Math.sign(sel.fc - sel.c), Math.max(Math.abs(sel.fr - sel.r), Math.abs(sel.fc - sel.c)) + 1);
  cels.forEach((s, i) => s.classList.toggle('f', marcadas.has(i)));
  riscos.replaceChildren(...els);
  $('tDia').textContent = S.dia;
  const txt = sel && texto(sel);
  $('estado').textContent = txt && txt.length > 1 ? txt : `${jogo.P.length - faltam().length} DE ${jogo.P.length} PALAVRAS`;
}
function texto(a) {
  const n = Math.max(Math.abs(a.fr - a.r), Math.abs(a.fc - a.c)), dr = Math.sign(a.fr - a.r), dc = Math.sign(a.fc - a.c);
  let s = ''; for (let i = 0; i <= n; i++) s += jogo.G[a.r + dr * i][a.c + dc * i]; return s;
}
function celula(e) {
  const b = grelha.getBoundingClientRect();
  return {x: (e.clientX - b.left) / b.width * T - .5, y: (e.clientY - b.top) / b.height * T - .5};
}
/* Prende a seleção à mais próxima das 8 direções. */
function esticar(o, p) {
  const x = p.x - o.c, y = p.y - o.r;
  if (Math.hypot(x, y) < .6) return {r: o.r, c: o.c, fr: o.r, fc: o.c};
  const q = Math.round(Math.atan2(y, x) / (Math.PI / 4)) * Math.PI / 4, dc = Math.round(Math.cos(q)), dr = Math.round(Math.sin(q));
  let n = Math.round((x * dc + y * dr) / (dr && dc ? 2 : 1));
  while (n > 0 && (o.r + dr * n < 0 || o.r + dr * n >= T || o.c + dc * n < 0 || o.c + dc * n >= T)) n--;
  return {r: o.r, c: o.c, fr: o.r + dr * n, fc: o.c + dc * n};
}
let dedo = null;
grelha.addEventListener('pointerdown', e => {
  if (dedo !== null || e.button) return;
  e.preventDefault(); dedo = e.pointerId; try { grelha.setPointerCapture(dedo); } catch {}
  const p = celula(e), lim = v => Math.max(0, Math.min(T - 1, Math.round(v)));
  if (ancora) { // segundo toque: fecha a palavra
    const a = esticar(ancora, p); ancora = null;
    if (acertar(a)) { sel = null; return; }
  }
  sel = {r: lim(p.y), c: lim(p.x)}; sel.fr = sel.r; sel.fc = sel.c; desenhar();
});
grelha.addEventListener('pointermove', e => {
  if (e.pointerId !== dedo || !sel) return;
  const a = esticar(sel, celula(e));
  if (a.fr !== sel.fr || a.fc !== sel.fc) { sel = a; desenhar(); }
});
function largar(e) {
  if (e.pointerId !== dedo) return;
  dedo = null; if (!sel) return;
  const a = sel;
  if (e.type === 'pointercancel') { sel = null; desenhar(); return; }
  if (a.r === a.fr && a.c === a.fc) { ancora = {r: a.r, c: a.c}; return; } // um toque: espera pelo fim
  sel = null; if (!acertar(a)) desenhar();
}
grelha.addEventListener('pointerup', largar); grelha.addEventListener('pointercancel', largar);

function acertar(a) {
  const s = texto(a), inv = [...s].reverse().join('');
  const p = faltam().find(p => p.L === s || p.L === inv);
  if (!p) return false;
  prog.f[p.w] = 1; sel = null; nota(jogo.P.length - faltam().length);
  desenhar(); guardar();
  if (!faltam().length) ganhar();
  return true;
}
$('bDica').onclick = () => {
  const f = faltam(); if (!f.length) return;
  const p = f.find(p => !prog.h[p.w]) || f.find(p => prog.h[p.w] < 2);
  if (!p) return avisar('JÁ TENS TODAS AS DICAS DESTE NÍVEL');
  if (S.dia < 1) return avisar('SEM DIAMANTES. TERMINA UM NÍVEL PARA GANHARES 2');
  S.dia--; prog.h[p.w] = (prog.h[p.w] || 0) + 1; guardar(); desenhar();
  p.li.scrollIntoView({block: 'nearest'});
  avisar(prog.h[p.w] > 1 ? `${p.w}: INÍCIO E FIM MARCADOS` : `${p.w} COMEÇA NO CÍRCULO`);
};
function ganhar() {
  const n = jogo.n, novo = !S.feitos[n];
  S.feitos[n] = 1; if (novo) S.dia += 2;
  delete S.prog[n]; S.nivel = n + 1; guardar(); // reabrir a app continua no nível seguinte
  $('tDia').textContent = S.dia;
  $('tFim').textContent = `NÍVEL ${num(n)} COMPLETO.` + (novo ? ' GANHASTE 2 DIAMANTES.' : '');
  setTimeout(() => { $('dFim').showModal(); festa(); aplausos(); }, 350);
}
function sair(n) { pararFesta(); $('dFim').close(); abrir(n); }
$('bProximo').onclick = () => sair(jogo.n + 1);
$('bRepetir').onclick = () => sair(jogo.n);
$('dFim').addEventListener('cancel', e => { e.preventDefault(); sair(jogo.n + 1); });

/* ---------- NÍVEIS ---------- */
let pag = 0; const POR = 25;
function listar() {
  const a = pag * POR + 1, max = aberto();
  $('tPag').textContent = `${num(a)} A ${num(a + POR - 1)}`;
  $('bAntes').disabled = !pag;
  $('lista').className = a > 9999 ? 'longo' : '';
  $('lista').replaceChildren(...Array.from({length: POR}, (_, i) => {
    const n = a + i, b = document.createElement('button');
    const preso = n > max; b.disabled = preso;
    b.textContent = num(n); b.className = (S.feitos[n] ? 'feito ' : '') + (preso ? 'preso ' : '') + (n === jogo.n ? 'atual' : '');
    b.setAttribute('aria-label', `NÍVEL ${n}${S.feitos[n] ? ', COMPLETO' : preso ? ', BLOQUEADO' : ''}`);
    b.onclick = () => { $('dNiveis').close(); abrir(n); }; return b;
  }));
}
$('bNiveis').onclick = () => { pag = Math.floor((jogo.n - 1) / POR); $('iNivel').value = ''; $('mNivel').textContent = ''; listar(); $('dNiveis').showModal(); document.activeElement?.blur(); };
$('bAntes').onclick = () => { pag--; listar(); };
$('bDepois').onclick = () => { pag++; listar(); };
$('fNivel').onsubmit = e => {
  e.preventDefault(); const n = parseInt($('iNivel').value, 10);
  if (!(n > 0)) return;
  const max = aberto();
  if (n > max) { $('mNivel').textContent = `NÍVEL BLOQUEADO. COMPLETA PRIMEIRO O NÍVEL ${num(max)}.`; return; }
  $('dNiveis').close(); abrir(n);
};
document.querySelectorAll('.fecha').forEach(b => b.onclick = () => b.closest('dialog').close());

/* ---------- SOM ---------- */
let ac, palmas, tocando;
function acordar() {
  if (!S.som) return;
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state !== 'running') ac.resume().catch(() => {});
    tocarMusica();
    palmas ||= fetch('cheer.mp3').then(r => r.arrayBuffer()).then(b => new Promise((s, n) => ac.decodeAudioData(b, s, n))).catch(() => { palmas = null; });
  } catch {}
}
addEventListener('pointerup', acordar, true); addEventListener('click', acordar, true);
/* Música ambiente criada no momento: acordes lentos e notas soltas, sem repetição. */
const ACORDES = [[174.61, 261.63, 329.63, 392], [146.83, 220, 261.63, 329.63], [116.54, 233.08, 293.66, 349.23], [130.81, 196, 293.66, 329.63]];
const SOLTAS = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
let musica = null;
function tocarMusica() {
  if (musica || !ac || !S.som || document.hidden) return;
  const saida = ac.createGain(), filtro = ac.createBiquadFilter(), eco = ac.createDelay(1), volta = ac.createGain();
  filtro.type = 'lowpass'; filtro.frequency.value = 1500; eco.delayTime.value = .55; volta.gain.value = .38;
  filtro.connect(saida); filtro.connect(eco); eco.connect(volta).connect(eco); eco.connect(saida); saida.connect(ac.destination);
  saida.gain.setValueAtTime(.0001, ac.currentTime); saida.gain.exponentialRampToValueAtTime(.6, ac.currentTime + 2.5);
  const som = (f, t, dur, sobe, v, tipo) => {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = tipo; o.frequency.value = f;
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + sobe); g.gain.setTargetAtTime(.0001, t + Math.max(sobe, dur * .5), dur * .16);
    o.connect(g).connect(filtro); o.start(t); o.stop(t + dur); o.onended = () => g.disconnect();
  };
  const m = musica = {saida, eco, volta, acorde: ac.currentTime + .1, solta: ac.currentTime + 3, i: 0};
  const marcar = () => {
    const ate = ac.currentTime + 1.5;
    while (m.acorde < ate) { for (const f of ACORDES[m.i++ % 4]) { som(f, m.acorde, 13, 3.5, .07, 'triangle'); som(f * 1.003, m.acorde, 13, 4, .05, 'sine'); } m.acorde += 8; }
    while (m.solta < ate) { const f = SOLTAS[Math.floor(Math.random() * 6)]; som(f, m.solta, 3, .02, .07, 'sine'); m.solta += 1.4 + Math.random() * 3; }
  };
  marcar(); m.relogio = setInterval(marcar, 400);
}
function volumeMusica(v, s) { if (musica) { const g = musica.saida.gain, t = ac.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(v, t, s); } }
function pararMusica() {
  if (!musica) return; const m = musica; volumeMusica(.0001, .12); clearInterval(m.relogio); musica = null;
  setTimeout(() => { m.saida.disconnect(); m.volta.disconnect(); m.eco.disconnect(); }, 800);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { pararMusica(); setTimeout(() => document.hidden && ac?.suspend().catch(() => {}), 500); } else if (ac) acordar(); });
function nota(i) {
  if (!S.som || !ac) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
  o.type = 'triangle'; o.frequency.value = 440 * 2 ** ([0, 2, 4, 7, 9][i % 5] / 12 + Math.floor(i / 5) % 2);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.25, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .3);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .32);
}
async function aplausos() {
  if (!S.som || !ac) return;
  const b = await palmas; if (!b || !$('dFim').open) return;
  tocando = ac.createBufferSource(); tocando.buffer = b; tocando.connect(ac.destination); tocando.start();
  volumeMusica(.1, .2); tocando.onended = () => volumeMusica(.6, 1);
}

/* ---------- CONFETES ---------- */
let quadro = 0;
function festa() {
  const cv = $('confetes'), x = cv.getContext('2d'), e = Math.min(devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight;
  cv.width = W * e; cv.height = H * e; x.scale(e, e);
  const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const cores = ['#ffc93c', '#e2452f', '#3fbf74', '#5fd4f4', '#ffffff', '#f48fc1'], al = (a, b) => a + Math.random() * (b - a);
  const ps = Array.from({length: calmo ? 50 : 190}, (_, i) => {
    const esq = i % 2, ang = al(.9, 1.45), v = al(.55, 1.25) * H * 1.15;
    return {x: calmo ? al(0, W) : esq ? -10 : W + 10, y: calmo ? al(-H * .5, 0) : H * .8, vx: calmo ? 0 : Math.cos(ang) * v * (esq ? 1 : -1), vy: calmo ? 60 : -Math.sin(ang) * v,
      l: al(7, 12), h: al(4, 8), a: al(0, 6), g: calmo ? 0 : al(-7, 7), f: al(0, 6), c: cores[i % 6], t: calmo ? 0 : al(0, .5)};
  });
  let antes = performance.now(), total = 0;
  const passo = agora => {
    const d = Math.min(.033, (agora - antes) / 1000); antes = agora; total += d; x.clearRect(0, 0, W, H);
    let vivos = 0;
    for (const p of ps) {
      if ((p.t -= d) > 0) { vivos++; continue; }
      if (!calmo) { p.vy += H * .95 * d; p.vx *= 1 - 1.1 * d; if (p.vy > 190) p.vy = 190; p.x += Math.sin(total * 3 + p.f) * 30 * d; }
      p.x += p.vx * d; p.y += p.vy * d; p.a += p.g * d; p.f += 5 * d;
      if (p.y < H + 20) vivos++; else continue;
      x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.scale(1, calmo ? 1 : Math.cos(p.f)); x.fillStyle = p.c; x.fillRect(-p.l / 2, -p.h / 2, p.l, p.h); x.restore();
    }
    quadro = vivos && total < 9 ? requestAnimationFrame(passo) : 0;
    if (!quadro) x.clearRect(0, 0, W, H);
  };
  cancelAnimationFrame(quadro); quadro = requestAnimationFrame(passo);
}
function pararFesta() {
  cancelAnimationFrame(quadro); quadro = 0; try { tocando?.stop(); } catch {} tocando = null;
  const cv = $('confetes'); cv.width = cv.width;
}

/* ---------- AVISOS ---------- */
let tAviso;
function avisar(m) { const a = $('aviso'); a.textContent = m; a.classList.add('ver'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('ver'), 2600); }

/* ---------- VERSÃO E ATUALIZAÇÕES ---------- */
let info = {nome: 'SOPA', versao: '?', autor: 'HELDER FERREIRA'}, aAtualizar = false, ultima = 0;
const rede = async (u, v) => {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 20000);
  try { const r = await fetch(`${u}?net=${v}`, {cache: 'no-store', signal: c.signal}); if (!r.ok) throw Error(u); return new Response(await r.blob(), {headers: {'Content-Type': r.headers.get('Content-Type') || '', 'Cache-Control': 'no-cache'}}); }
  finally { clearTimeout(t); }
};
async function remota() {
  ultima = Date.now();
  const r = await rede('version.json', ultima), j = await r.clone().json();
  if (!j.versao || !Array.isArray(j.ficheiros)) throw Error('versão');
  return {j, r};
}
/* Descarrega tudo primeiro e só depois troca: se a rede falhar, a versão instalada fica intacta. */
async function instalar({j, r}) {
  if (aAtualizar) return; aAtualizar = true;
  try {
    const fs = await Promise.all(j.ficheiros.map(async u => [u, await rede(u, Date.now())]));
    const c = await caches.open(CACHE);
    await Promise.all(fs.map(([u, x]) => c.put(u, x)));
    await c.put('version.json', r);
    const reg = await navigator.serviceWorker?.getRegistration(); await reg?.update().catch(() => {});
    guardar(); location.reload();
  } finally { aAtualizar = false; }
}
async function procurar(arranque) {
  try {
    const n = await remota(); if (n.j.versao === info.versao) return;
    if (arranque && !mexeu) return await instalar(n);
    $('bNova').hidden = false;
    $('bNova').onclick = async () => { $('bNova').disabled = true; try { await instalar(n); } catch { avisar('SEM LIGAÇÃO. TENTA MAIS TARDE'); } $('bNova').disabled = false; };
  } catch {} // offline: joga-se na mesma
}
addEventListener('pointerdown', () => mexeu = true, {capture: true, once: true});
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - ultima > 36e5) procurar(false); });

const verSom = () => { $('bSom').classList.toggle('mudo', !S.som); $('bSom').setAttribute('aria-pressed', S.som); };
$('bSom').onclick = () => {
  S.som = !S.som; guardar(); verSom();
  if (S.som) acordar(); else { pararMusica(); try { tocando?.stop(); } catch {} }
};
verSom();
$('bInfo').onclick = async () => {
  $('iNome').textContent = info.nome; $('iVersao').textContent = info.versao; $('iAutor').textContent = info.autor; $('iMsg').textContent = '';
  $('iInstalar').hidden = navigator.standalone !== false;
  let ok = false; try { ok = !!navigator.serviceWorker?.controller && !!await (await caches.open(CACHE)).match('version.json'); } catch {}
  $('iOff').textContent = ok ? 'PRONTO' : 'AINDA NÃO'; $('dInfo').showModal(); document.activeElement?.blur();
};
$('bForcar').onclick = async () => {
  const b = $('bForcar'), m = $('iMsg'); b.disabled = true; m.textContent = 'A DESCARREGAR…';
  try { await instalar(await remota()); } catch { m.textContent = 'NÃO FOI POSSÍVEL ATUALIZAR. VERIFICA A LIGAÇÃO. O JOGO CONTINUA A FUNCIONAR.'; }
  b.disabled = false;
};

/* ---------- ARRANQUE ---------- */
abrir(Number.isSafeInteger(S.nivel) && S.nivel > 0 ? Math.min(S.nivel, aberto()) : 1);
(async () => {
  try { info = await (await fetch('version.json', {cache: 'no-cache'})).json(); $('tVersao').textContent = info.versao; } catch {}
  try { await navigator.serviceWorker?.register('sw.js', {updateViaCache: 'none'}); } catch {}
  procurar(true);
})();
