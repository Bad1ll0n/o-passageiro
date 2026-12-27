// Muita gente a jogar a sério, com batoteiros pelo meio: node testes/carga.js [jogadores] [segundos]
import http from 'node:http';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { Jogo } from '../publico/jogos.js';
const N = +process.argv[2] || 600, SEG = +process.argv[3] || 25, PORT = 4190, w = (n) => new Promise((r) => setTimeout(r, n));
const srv = spawn(process.execPath, ['--input-type=module', '-e', `await import('./servidor.js'); let l = performance.now(), pior = 0; setInterval(() => { const n = performance.now(); pior = Math.max(pior, n - l - 50); l = n; }, 50); setInterval(() => { const c = process.cpuUsage(); console.log('M ' + JSON.stringify({ cpu: (c.user + c.system) / 1e6, mem: process.memoryUsage().rss / 1e6, pior })); }, 500);`], { env: { ...process.env, PORT, ONLINE: '1', DATABASE_URL: process.env.TESTE_PG || '' }, stdio: ['ignore', 'pipe', 'inherit'] });
let m = {}, linha = ''; srv.stdout.on('data', (d) => { linha += d; const l = linha.split('\n'); linha = l.pop(); for (const x of l) if (x.startsWith('M ')) m = JSON.parse(x.slice(2)); });
await w(1200);
const agente = new http.Agent({ keepAlive: true, maxSockets: 100 }), erros = {}, falhou = (k) => { erros[k] = (erros[k] || 0) + 1; };
const pedir = (a, corpo, ip) => new Promise((r) => { const q = http.request({ port: PORT, path: '/api/' + a, method: 'POST', agent: agente, headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ip } }, (x) => { let s = ''; x.on('data', (d) => { s += d; }); x.on('end', () => r([x.statusCode, JSON.parse(s)])); }); q.on('error', () => r([0, {}])); q.end(JSON.stringify(corpo)); });
const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', js = Array.from({ length: N }, (_, i) => ({ i, chave: randomBytes(16).toString('hex'), conta: [...randomBytes(16)].map((b) => L[b % 32]).join(''), ip: '10.0.' + (i >> 4) + '.1', bytes: 0, enviados: 0, batota: i % 50 === 7 }));
const salas = [];
await Promise.all(js.map(async (j) => {
  const s = Math.floor(j.i / 50); if (j.i % 50) { while (!salas[s]) await w(20); await w((j.i % 50) * 25); }
  const [n, r] = await pedir('entrar', { chave: j.chave, conta: j.conta, nome: 'j' + j.i, ...(j.i % 50 ? { codigo: salas[s] } : {}) }, j.ip); if (n !== 200) return falhou('entrar ' + n); salas[s] ||= r.codigo; j.dentro = true;
  http.get({ port: PORT, path: '/api/canal?chave=' + j.chave, headers: { 'X-Forwarded-For': j.ip } }, (q) => { let b = ''; q.on('data', (d) => { j.bytes += d.length; b += d; let k; while ((k = b.indexOf('\n\n')) >= 0) { const l = b.slice(0, k); b = b.slice(k + 2); if (!l.startsWith('data: ')) continue; const o = JSON.parse(l.slice(6)); if (o.pontos) { for (const [id, v] of o.pontos) if (id === j.id) j.visto = v; } else if (o.jogadores) { j.id = o.eu; const v = o.viagem; if (v?.fase !== 'jogo' && v?.grao) falhou('semente revelada antes da hora'); if (v?.fase === 'jogo' && !j.g) { j.t0 = Date.now(); j.g = new Jogo({ ...v.trocos[v.seg], semente: v.grao }); } } } }); q.on('error', () => {}); }).on('error', () => {});
}));
await Promise.all(salas.map((c, s) => pedir('partir', { chave: js[s * 50].chave, paragens: 7 }, js[s * 50].ip))); await w(9500);
const antes = { ...m }; js.forEach((j) => { j.bytes = 0; }); let subida = 0, tempos = [];
const t0 = Date.now();
await Promise.all(js.map(async (j) => {
  await w(Math.random() * 700); if (!j.g) return falhou('sem jogo');
  while (Date.now() - t0 < SEG * 1000) {
    const n = Math.floor((Date.now() - j.t0) / 1000 * 60); while (j.g.n < n) { j.g.avancar(); if (Math.random() < 0.035) j.g.fazer(0, Math.floor(Math.random() * 6)); }
    const c = { chave: j.chave, seg: 0, de: j.enviados, ate: j.g.n, l: j.g.registo.slice(j.enviados) }; if (j.batota) await pedir('jogadas', { ...c, l: c.l.concat([j.g.n + 3000, 0, 0]), ate: j.g.n + 3000, pontos: 99999 }, j.ip);
    const h = performance.now(), [q, r] = await pedir('jogadas', c, j.ip); tempos.push(performance.now() - h); subida += JSON.stringify(c).length; if (q !== 200) falhou('jogadas ' + q); else { j.enviados = r.n; if (r.n !== j.g.registo.length) falhou(j.batota ? 'batota mudou o jogo' : 'toques perdidos'); }
    await w(700);
  }
}));
await w(1200); const s = (Date.now() - t0) / 1000; tempos.sort((a, b) => a - b);
for (const j of js) if (j.g && j.g.state.ganho !== (j.visto || 0)) falhou('pontos diferentes');
console.log(`${js.filter((j) => j.g).length} de ${N} a jogar em ${salas.length} salas, ${js.filter((j) => j.batota).length} batoteiros`);
console.log('processador', ((m.cpu - antes.cpu) / s * 100).toFixed(1) + '% de um núcleo, memória', m.mem.toFixed(0), 'MB, maior paragem', m.pior.toFixed(0), 'ms'); console.log('resposta', tempos[tempos.length >> 1]?.toFixed(0), 'ms (metade),', tempos[Math.floor(tempos.length * 0.99)]?.toFixed(0), 'ms (99%)');
console.log('por jogador:', (js.reduce((a, j) => a + j.bytes, 0) / N / s * 60 / 1024).toFixed(0), 'KB recebidos e', (subida / N / s * 60 / 1024).toFixed(0), 'KB enviados por minuto'); console.log('erros:', JSON.stringify(erros));
srv.kill(); process.exit(Object.keys(erros).length ? 1 : 0);
