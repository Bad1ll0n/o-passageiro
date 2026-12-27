// Muitos jogadores ao mesmo tempo: node testes/carga.js [jogadores] [segundos]
import http from 'node:http';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { partidas } from '../publico/horario.js';
const N = +process.argv[2] || 600, SEG = +process.argv[3] || 20, PORT = 4190, w = (n) => new Promise((r) => setTimeout(r, n));
const srv = spawn(process.execPath, ['--input-type=module', '-e', `await import('./servidor.js'); setInterval(() => { const c = process.cpuUsage(); console.log('M ' + JSON.stringify({ cpu: (c.user + c.system) / 1e6, mem: process.memoryUsage().rss / 1e6 })); }, 1000);`], { env: { ...process.env, PORT, ONLINE: '1' }, stdio: ['ignore', 'pipe', 'inherit'] });
let m = {}; srv.stdout.on('data', (d) => { for (const l of String(d).split('\n')) if (l.startsWith('M ')) m = JSON.parse(l.slice(2)); });
await w(1200);
const agente = new http.Agent({ keepAlive: true, maxSockets: 100 });
const pedir = (a, corpo, ip) => new Promise((r) => { const q = http.request({ port: PORT, path: '/api/' + a, method: 'POST', agent: agente, headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ip } }, (x) => { let s = ''; x.on('data', (d) => { s += d; }); x.on('end', () => r([x.statusCode, s])); }); q.on('error', () => r([0, ''])); q.end(JSON.stringify(corpo)); });
const agora = Date.now(), lista = [['cascais', 'Cais do Sodré'], ['cascais', 'Oeiras'], ['sintra', 'Rossio'], ['sintra', 'Oriente'], ['azambuja', 'Oriente']].flatMap(([l, e]) => partidas(l, e, agora).filter((p) => p.andar && p.fim - agora > 120000).map((p) => [p.id, e]));
const comboios = lista.length ? lista : [[partidas('cascais', 'Oeiras', agora)[0].id, 'Oeiras']];
const js = Array.from({ length: N }, (_, i) => ({ chave: randomBytes(16).toString('hex'), ip: '10.0.' + (i >> 4) + '.1', c: comboios[i % Math.min(8, comboios.length)], bytes: 0, seg: 0 }));
const erros = {}, atrasos = [], esperas = new Map(); let ligados = 0;
await Promise.all(js.map(async (j, i) => {
  await w(i * 4);
  const [n] = await pedir('entrar', { chave: j.chave, nome: 'j' + i, comboio: j.c[0], est: j.c[1] }, j.ip); if (n !== 200) { erros['entrar ' + n] = (erros['entrar ' + n] || 0) + 1; return; }
  http.get({ port: PORT, path: '/api/canal?chave=' + j.chave, headers: { 'X-Forwarded-For': j.ip } }, (r) => { ligados++; let s = ''; r.on('data', (d) => { j.bytes += d.length; s += d; let k; while ((k = s.indexOf('\n\n')) >= 0) { const l = s.slice(0, k); s = s.slice(k + 2); if (!l.startsWith('data: ')) continue; const o = JSON.parse(l.slice(6)); if (o.pontos) for (const [id, v] of o.pontos) { const q = esperas.get(id + ':' + v); if (q) atrasos.push(Date.now() - q); } else { j.id = o.eu; j.seg = o.viagem.seg; j.gente = o.jogadores.length; } } }); r.on('error', () => {}); }).on('error', () => {});
}));
await w(1500); const antes = { ...m }; js.forEach((j) => { j.bytes = 0; }); let v = 0;
const t0 = Date.now(); while (Date.now() - t0 < SEG * 1000) { v += 10; await Promise.all(js.map(async (j) => { await w(Math.random() * 1400); if (!j.id) return; esperas.set(j.id + ':' + v, Date.now()); const [n] = await pedir('pontos', { chave: j.chave, seg: j.seg, pontos: v }, j.ip); if (n !== 200) erros['pontos ' + n] = (erros['pontos ' + n] || 0) + 1; })); }
const s = (Date.now() - t0) / 1000; atrasos.sort((a, b) => a - b);
console.log(`${ligados} de ${N} ligados em ${new Set(js.map((j) => j.c[0])).size} comboios, até ${Math.max(...js.map((j) => j.gente || 0))} por carruagem`);
console.log('processador', ((m.cpu - antes.cpu) / s * 100).toFixed(0) + '% de um núcleo, memória', m.mem.toFixed(0), 'MB'); console.log('pontos chegam em', atrasos[atrasos.length >> 1], 'ms (metade),', atrasos[Math.floor(atrasos.length * 0.99)], 'ms (99%)');
console.log('dados por jogador:', (js.reduce((a, j) => a + j.bytes, 0) / N / s * 60 / 1024).toFixed(0), 'KB por minuto'); console.log('erros:', JSON.stringify(erros));
srv.kill(); process.exit(ligados === N && !Object.keys(erros).length ? 0 : 1);
