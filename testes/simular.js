// Joga cada minijogo com jogadores automáticos e verifica pontos, vistas e igualdade entre jogadores.
import { Jogo, _teste } from '../publico/jogos.js';
import { JOGOS, Viagem, sortear } from '../publico/viagem.js';
const { MOEDAS, REGRAS, RAMOS } = _teste, CAM = { P0: ['J0', 'J1'], P1: ['J0', 'J1', 'J3'], P2: ['J0', 'J1', 'J3'], P3: ['J0', 'J2', 'J4'], P4: ['J0', 'J2', 'J4'], P5: ['J0', 'J2'] };
let plano = {}, u = 0, maus = 0, L = 1; // L: lentidão do jogador
const falha = (m) => { maus++; console.error('FALHOU: ' + m); };
const bots = {
  fiscal: (c, s) => { if (s.t - s.f.desde > 5.5 * L) c.decidir(s.f.b.ouro || !REGRAS.slice(0, s.f.n).some((r) => r.viola(s.f.b))); },
  avisos: (c, s) => { const v = s.v; if (v.j >= 0 && v.ate - s.t < 5.5) c.responder(L > 1 && Math.random() < 0.4 ? '' : v.pgs[v.j].c); },
  bilheteira: (c, s) => { const k = s.k; if (s.t - k.desde > 11 * Math.min(L, 1.25)) { let r = k.pago - k.total; for (const m of MOEDAS) while (r >= m) { r -= m; c.dar(m); } } },
  lugares: (c, s) => { if (s.t - u > s.g.w * s.g.w * 4.5 * L) { u = s.t; s.g.sol.forEach((p, i) => { c.pegar(p); c.sentar(i); }); } },
  ligacao: (c, s) => { const r = s.r; if (s.t - r.desde > 22 * L) c.curto(r.ar, r.de, r.ate, r.pos.length).c.slice(1).forEach((i) => c.tocarNo(i)); },
  ritmo: (c, s) => s.b.forEach((q, i) => { if (!q.e && s.t >= q.t + ((i * 7919) % 11 - 5) / 55 && s.t - q.t < 0.17 && (i * 31) % (L === 1 ? 17 : 4)) c.bater(q.f, false); }),
  cacifo: (c, s) => {
    if (s.t - u <= 5 * L) return; u = s.t; const q = s.c, P = [], f = (a) => { if (a.length === q.q) return P.push(a); for (let d = 1; d <= q.max; d++) if (!a.includes(d)) f(a.concat(d)); }; f([]);
    const ok = P.filter((p) => q.tent.every((t) => { const si = t.a.filter((x, i) => p[i] === x).length; return si === t.sitio && t.a.filter((x) => p.includes(x)).length - si === t.fora; }));
    ok[Math.floor(s.t * 13) % ok.length].forEach((d) => c.digito(d));
  },
  painel: (c, s) => { if (s.t - u > 2 + s.p.ls.length * 0.9 * L) { u = s.t; c.apontar(s.p.i); } },
  letras: (c, s) => { if (s.t - u > s.w.p.length * 1.8 * L) { u = s.t; const w = s.w, us = []; [...w.p].forEach((ch) => { const i = w.x.findIndex((x, k) => x === ch && !us.includes(k)); us.push(i); c.letra(i); }); } },
  bagageira: (c, s) => {
    if (s.t - u <= 3 * L) return; u = s.t; const z = s.z; let m = null;
    z.pc.forEach((p, k) => z.g.forEach((_, i) => { const x = i % 7, y = Math.floor(i / 7); if (!c.cabe(z.g, p.f, x, y)) return; const g = z.g.slice(); p.f.forEach(([a, b]) => { g[(y + b) * 7 + x + a] = '1'; }); let v = 0; for (let r = 0; r < 7; r++) for (const n of [g.slice(r * 7, r * 7 + 7).filter(Boolean).length, [0, 1, 2, 3, 4, 5, 6].filter((q) => g[q * 7 + r]).length]) v += n * n * (n === 7 ? 5 : 1); if (!m || v > m.v) m = { v, k, i }; }));
    if (m) { c.mala(m.k); c.pousar(m.i); }
  },
  agulhas: (c, s) => {
    if (s.t - u < 0.9 * L) return; let b = null;
    for (let i = 0; i < 5; i++) { const j = 'J' + i, pr = s.a.trens.map((q) => { const d = 'P' + s.a.ordem.indexOf(q.letra), m = ['S', ...CAM[d], d], k = m.indexOf(j), at = m.indexOf(q.para); return k < 0 || at < 0 || at > k ? null : { k: (k - at) * 110 - q.u, w: RAMOS[j].indexOf(m[k + 1]) }; }).filter(Boolean).sort((x, y) => x.k - y.k)[0]; if (pr && pr.w !== s.a.sw[i] && (!b || pr.k < b.k)) b = { k: pr.k, i }; }
    if (b) { c.vista().agulhas[b.i].trocar(); u = s.t; }
  },
  maquinista: (c, s) => {
    const m = s.m, f = m.total - m.x, b = m.chuva ? 0.75 : 1.15, z = m.zonas.find((q) => q[1] > m.x), vl = z ? z[2] / 3.6 : 99; let a = Math.min(20, Math.sqrt(2 * b * 1.7 * Math.max(0, f)));
    if (z) { const d = z[0] - m.x; a = Math.min(a, d <= 0 ? vl : Math.sqrt(vl * vl + 2 * b * 1.7 * d)); } if (f < 0.6) a = 0;
    const n = m.v > a + 0.5 ? -3 : m.v > a ? -1 : m.v < a - 1 ? 2 : 0; if (s.t - u > 0.25 * L * L && n !== m.nivel) { c.alavanca(Math.sign(n - m.nivel)); u = s.t; }
  },
  triagem: (c, s) => { if (s.t - u < 1.9 * L) return; u = s.t; if (plano.n !== s.h.inicio) plano = { n: s.h.inicio, p: c.resolver(s.h.vias) }; const m = plano.p.shift(); c.tocarVia(m[0]); c.tocarVia(m[1]); },
  energia: (c, s) => { if (s.t - u < 0.85 * L) return; const e = s.e, ac = c.acesos(e), i = e.rot.findIndex((r, k) => { let m = e.base[k]; for (let q = r % 4; q; q--) m = ((m << 1) | (m >> 3)) & 15; return m !== e.base[k]; }); if (i >= 0) { u = s.t; c.girar(i); } },
  lotacao: (c, s) => { const l = s.l; if (l.i === l.ev.length && l.ate - s.t < 6) c.contar(L > 1 && Math.random() < 0.4 ? l.op.find((x) => x !== l.certa) : l.certa); },
  perdidos: (c, s) => { if (s.t - u > (1.5 + s.o.l.length * 0.22 + s.o.pistas.length * 0.5) * L) { u = s.t; c.entregar(s.o.certo); } },
  transbordo: (c, s) => { if (s.t - s.x.desde > s.x.op.length * (s.x.op[0].pe ? 4.2 : 2.2) * Math.min(L, 1.7)) c.escolher(s.x.op.findIndex((o) => o.cheg === s.x.melhor)); },
  via: (c, s) => { const y = s.y, q = y.it[y.i]; if (!q || q.t - s.t > 0.5 || q.t === u) return; u = q.t; if (L > 1 && Math.random() < 0.3) return; const l = y.it.filter((x) => x.t === q.t), g = l.find((x) => x.k === 'gente'); c.mudarVia(g ? g.f : [0, 1, 2].find((f) => !l.some((x) => x.f === f)), false); }
};
const semBuracos = (v, p) => { for (const k in v) { const x = v[k]; if (x === undefined && k !== 'sitio' && k !== 'fora') falha('vista sem valor em ' + p + k); else if (typeof x === 'number' && isNaN(x)) falha('NaN em ' + p + k); else if (x && typeof x === 'object') semBuracos(x, p + k + '.'); } };
function jogar(jogo, nv, lento) { return Math.round([4242, 77, 901, 15].reduce((a, s) => a + umaVez(jogo, nv, lento, s), 0) / 4); }
// Os automáticos jogam por toques, como no telemóvel. No fim o servidor refaz a partida, aos bocados, e tem de dar igual.
const TOQUES = { decidir: (s, v) => [0, +v], responder: (s, v) => [0, Math.max(0, s.v.pgs[s.v.j].op.indexOf(v))], dar: (s, v) => [0, MOEDAS.indexOf(v)], pegar: (s, v) => [1, v], digito: (s, v) => [0, v - 1], mala: (s, v) => [1, v], alavanca: (s, v) => [0, v > 0 ? 1 : 0], contar: (s, v) => [0, s.l.op.indexOf(v)], entregar: (s, v) => [0, s.o.l.indexOf(v)] };
for (const k of ['sentar', 'tocarNo', 'bater', 'apontar', 'letra', 'pousar', 'tocarVia', 'girar', 'escolher', 'mudarVia']) TOQUES[k] = (s, v) => [0, v];
function porToques(c) { for (const k in TOQUES) c[k] = (v) => { const p = TOQUES[k](c.state, v); delete c[k]; const antes = {}; for (const q in TOQUES) { antes[q] = c[q]; delete c[q]; } c.fazer(...p); Object.assign(c, antes); porToques(c); }; return c; }
function conferir(c, d) {
  const r = new Jogo(d), outro = new Jogo({ ...d, semente: d.semente + 1 }), l = c.registo;
  for (let i = 0; i < l.length; i += 30) { if (!r.repetir(l.slice(i, i + 30))) falha(d.jogo + ': o servidor recusou um toque verdadeiro'); outro.ate(r.n); } // dois jogos ao mesmo tempo não se misturam
  r.ate(r.total); if (r.state.ganho !== c.state.ganho || r.maior !== c.maior) falha(`${d.jogo}: telemóvel ${c.state.ganho}, servidor ${r.state.ganho}`);
}
function umaVez(jogo, nv, lento, semente) { plano = {}; const d = { jogo, nv, min: 2.37, semente }, c = porToques(new Jogo(d)); u = 0; L = lento; for (let i = 0; c.state.t < c.dur; i++) { c.avancar(1 / 60); bots[jogo](c, c.state); if (i % 60 === 0 && lento === 1) semBuracos(c.vista(), jogo + '.'); } conferir(c, d); return c.state.ganho; }
for (const jogo of Object.keys(JOGOS)) for (const nv of [0, 1]) {
  const bom = jogar(jogo, nv, 1), fraco = jogar(jogo, nv, 1.8);
  console.log(jogo.padEnd(11), 'nível', nv + 1, '  bom', String(bom).padStart(5), '  lento', String(fraco).padStart(5));
  if (bom < 900 || bom > 1900) falha(jogo + ' desequilibrado'); if (fraco < 100 || fraco > bom * 0.85) falha(jogo + ' não distingue bem os jogadores');
  const novo = () => JSON.stringify(new Jogo({ jogo, nv, min: 3, semente: 7 }).state); if (novo() !== novo()) falha(jogo + ' não é igual para todos');
}
// Tocar ao calhas, 7 vezes por segundo, não pode render tanto como jogar.
const calhas = { transbordo: (c) => c.escolher(Math.floor(Math.random() * c.state.x.op.length)), perdidos: (c) => c.entregar(c.state.o.l[Math.floor(Math.random() * c.state.o.l.length)]), via: (c) => c.mudarVia(Math.floor(Math.random() * 3), false), fiscal: (c) => c.decidir(Math.random() < 0.5), painel: (c) => c.apontar(Math.floor(Math.random() * c.state.p.ls.length)), ritmo: (c) => c.bater(Math.floor(Math.random() * 3), false) };
for (const jogo in calhas) for (const nv of [0, 1]) {
  const c = new Jogo({ jogo, nv, min: 3, semente: 99 }); for (let i = 0; c.state.t < c.dur; i++) { c.avancar(1 / 60); if (i % 9 === 0) calhas[jogo](c); }
  console.log('ao calhas  ', jogo.padEnd(10), 'nível', nv + 1, c.state.ganho); if (c.state.ganho > 750) falha('tocar ao calhas compensa em ' + jogo);
}
const t1 = sortear(1, 7), t2 = sortear(2, 3, t1.map((t) => t.jogo));
if (new Set(t1.map((t) => t.jogo)).size !== 7 || t2.some((t) => t1.some((q) => q.jogo === t.jogo))) falha('sorteio repetiu jogos');
const v = new Viagem({ semente: 1, trocos: t2, agora: 0 }), fases = [v.fase]; for (let t = 0; v.fase !== 'fim' && t < 4e6; t += 100) if (v.avancar(t)) { fases.push(v.fase); if (v.fase === 'jogo') { v.marcar(1, v.seg, 100); if (v.marcar(1, v.seg + 1, 5)) falha('aceitou pontos de outro troço'); } }
if (fases.length !== 10 || v.total(1) !== 300) falha('fases: ' + fases);
console.log(maus ? maus + ' problemas' : 'Tudo certo.'); process.exit(maus ? 1 : 0);
