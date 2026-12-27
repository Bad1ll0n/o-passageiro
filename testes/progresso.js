// Passe, medalhas e classificações, com uma base de dados a fingir que fala como a Upstash e que às vezes falha.
import http from 'node:http';
import { rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { abrirDados, executar } from '../dados.js';
import { Progresso, MAX_PONTOS } from '../progresso.js';
import { NIVEIS, nivelDe, semanaDe } from '../publico/premios.js';
import { JOGOS } from '../publico/viagem.js';
let maus = 0; const ver = (ok, m) => { if (!ok) { maus++; console.error('FALHOU: ' + m); } };
const calar = console.error; const semErros = async (f) => { console.error = () => {}; try { return await f(); } finally { console.error = calar; } };
const m = new Map(); let avaria = false, comandos = 0;
const srv = http.createServer(async (q, r) => { let s = ''; for await (const p of q) s += p; const manda = (n, o) => r.writeHead(n, { 'Content-Type': 'application/json' }).end(JSON.stringify(o)); if (avaria) return manda(500, { error: 'ERR avaria' }); if (q.headers.authorization !== 'Bearer segredo') return manda(401, { error: 'WRONGPASS' }); const l = JSON.parse(s); comandos += l.length; manda(200, l.map((c) => ({ result: executar(m, c) }))); }).listen(0);
await new Promise((r) => srv.once('listening', r)); const url = 'http://localhost:' + srv.address().port, abrir = async () => new Progresso(await abrirDados({ url, token: 'segredo' }));
const A = 'ABCDEFGH23456789', B = 'BBBBBBBB23456789', T = Date.parse('2026-12-30T12:00Z'), MIN = 60000, seg = (i, x = {}) => ({ pontos: 1000, jogo: 'fiscal', linha: 'cascais', venceu: false, combo: 1, ini: T + i * 3 * MIN, fim: T + i * 3 * MIN + 2 * MIN, nome: 'Ana', ...x });
let p = await abrir(), a = await p.conta(A), b = await p.conta(B); const s1 = await p.segredo();
ver(await p.conta('curto') === null && await p.conta({}) === null, 'aceitou código inválido');
ver(p.creditar(a, seg(0))?.medalhas.join() === 'estreia', 'medalha de estreia');
ver(p.creditar(a, seg(0)) === null && p.creditar(a, seg(0, { ini: T + MIN })) === null, 'contou o mesmo troço duas vezes');
ver(p.creditar(a, seg(1, { pontos: MAX_PONTOS + 1 })) === null && p.creditar(a, seg(1, { pontos: 0 })) === null, 'contou pontos impossíveis');
const r = p.creditar(a, seg(2, { pontos: 2100, venceu: true, combo: 5, jogo: 'via' })); ver(r.medalhas.join() === 'vitoria,mil,combo' && r.nivel === 1, 'medalhas do segundo troço: ' + JSON.stringify(r));
p.creditar(b, seg(0, { pontos: 1500, nome: 'Rui|x' })); await p.gravar();
ver(!JSON.stringify([...m]).includes(A), 'o código do jogador ficou na base de dados');
// reiniciar: tudo volta
p = await abrir(); a = await p.conta(A); ver(a.d.x === 3100 && a.d.t === 2 && await p.segredo() === s1, 'não recuperou o passe'); let c = await p.classificacao('cascais', a, T);
ver(c.lista.map((x) => x.lugar + x.nome + x.p).join() === '1Ana3100,2Rui|x1500' && c.lista[0].eu && c.eu.lugar === 1 && !JSON.stringify(c).includes(a.id), 'classificação: ' + JSON.stringify(c)); ver((await p.classificacao('sintra', a, T)).lista.length === 0, 'linhas misturadas');
// base de dados em baixo: joga-se na mesma e nada se perde nem se apaga
p = await abrir(); avaria = true; await semErros(async () => { a = await p.conta(A); ver(a.d.x === 0 && p.creditar(a, seg(5, { pontos: 400 })), 'não deixou jogar sem base de dados'); ver(await p.gravar() === true || a.suja, 'gravou por cima'); });
avaria = false; await p.gravar(); await p.gravar(); p = await abrir(); a = await p.conta(A); c = await p.classificacao('cascais', a, T); ver(a.d.x === 3500 && c.eu.p === 3500 && a.d.md.length === 4, 'perdeu pontos na avaria: ' + a.d.x + ' ' + c.eu.p);
p.creditar(a, seg(9, { pontos: 100 })); avaria = true; await semErros(() => p.gravar()); avaria = false; await p.gravar(); p = await abrir(); a = await p.conta(A); ver(a.d.x === 3600, 'não voltou a gravar depois da falha');
// semana seguinte: a tabela recomeça e o pódio recebe a medalha uma vez
const T2 = T + 7 * 86400000; ver(semanaDe(T) === '2026-12-28' && semanaDe(Date.parse('2026-12-28T00:30Z')) === '2026-12-28' && semanaDe(Date.parse('2026-12-27T23:30Z')) === '2026-12-21', 'semana errada');
c = await p.classificacao('cascais', a, T2); ver(!c.lista.length && c.passada[0].nome === 'Ana', 'semana não recomeçou'); ver((await p.perfil(a, T2)).md.filter((x) => x === 'podio').length === 1 && (await p.perfil(a, T2)).md.filter((x) => x === 'podio').length === 1, 'medalha do pódio');
Object.keys(JOGOS).forEach((jogo, i) => p.creditar(a, seg(30 + i, { jogo, linha: ['cascais', 'sintra', 'azambuja'][i % 3] }))); ver(['todos', 'linhas'].every((x) => a.d.md.includes(x)), 'faz-tudo e rede completa');
for (let i = 0; i < 20; i++) p.creditar(a, seg(0, { ini: T2 + i * 86400000, fim: T2 + i * 86400000 + MIN, venceu: true })); ver(['cinco', 'vinte', 'dezena'].every((x) => a.d.md.includes(x)) && a.d.d === 21, 'dias: ' + a.d.d);
ver(NIVEIS.every((n, i) => nivelDe(n[1]) === i && (!i || nivelDe(n[1] - 1) === i - 1)), 'níveis');
await p.apagar(a, T); p = await abrir(); a = await p.conta(A); ver(a.d.x === 0 && !(await p.classificacao('cascais', a, T)).lista.some((x) => x.nome === 'Ana'), 'não apagou tudo');
// ficheiro local
const f = path.join(tmpdir(), 'passageiro-' + process.pid, 'p.json'); p = new Progresso(await abrirDados({ ficheiro: f })); a = await p.conta(A); p.creditar(a, seg(0)); await p.gravar(); p = new Progresso(await abrirDados({ ficheiro: f })); ver((await p.conta(A)).d.x === 1000 && JSON.parse(await readFile(f)), 'ficheiro local'); await rm(path.dirname(f), { recursive: true });
let recusou = false; try { await abrirDados({ url: 'http://exemplo.pt', token: 'x' }); } catch { recusou = true; } ver(recusou, 'aceitou base de dados sem HTTPS');
srv.close(); console.log(comandos + ' comandos à base de dados'); console.log(maus ? maus + ' problemas' : 'Tudo certo.'); process.exit(maus ? 1 : 0);
