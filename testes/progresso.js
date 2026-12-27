// Passe, medalhas e classificações, com uma base de dados que às vezes falha.
// Com TESTE_PG=postgres://… corre num Postgres verdadeiro. Só aceita um neste computador, porque apaga as tabelas.
import { rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { abrirDados } from '../dados.js';
import { Progresso, MAX_PONTOS } from '../progresso.js';
import { NIVEIS, nivelDe, semanaDe } from '../publico/premios.js';
import { JOGOS } from '../publico/viagem.js';
let maus = 0; const ver = (ok, m) => { if (!ok) { maus++; console.error('FALHOU: ' + m); } };
const calar = console.error; const semErros = async (f) => { console.error = () => {}; try { return await f(); } finally { console.error = calar; } };
let avaria = false, pasta = path.join(tmpdir(), 'passageiro-' + process.pid), abertos = []; const PG = process.env.TESTE_PG;
if (PG) { if (!['localhost', '127.0.0.1'].includes(new URL(PG).hostname)) throw new Error('TESTE_PG tem de ser neste computador'); const { default: pg } = await import('pg'), c = new pg.Client(PG); await c.connect(); await c.query('drop table if exists ajustes, passes, semanas'); await c.end(); }
const abrir = async () => { const d = await abrirDados(PG ? { ligacao: PG } : { ficheiro: path.join(pasta, 'a.json') }); abertos.push(d); return new Progresso(new Proxy(d, { get: (o, k) => (typeof o[k] === 'function' && k !== 'fechar' ? async (...x) => { if (avaria) throw new Error('avaria'); return o[k](...x); } : o[k]) })); };
const A = 'ABCDEFGH23456789', B = 'BBBBBBBB23456789', T = Date.parse('2026-12-30T12:00Z'), MIN = 60000, seg = (i, x = {}) => ({ pontos: 1000, jogo: 'fiscal', linha: 'cascais', venceu: false, combo: 1, ini: T + i * 3 * MIN, fim: T + i * 3 * MIN + 2 * MIN, nome: 'Ana', ...x });
let p = await abrir(), a = await p.conta(A), b = await p.conta(B); const s1 = await p.segredo();
ver(await p.conta('curto') === null && await p.conta({}) === null, 'aceitou código inválido');
ver(p.creditar(a, seg(0))?.medalhas.join() === 'estreia', 'medalha de estreia');
ver(p.creditar(a, seg(0)) === null && p.creditar(a, seg(0, { ini: T + MIN })) === null, 'contou o mesmo troço duas vezes');
ver(p.creditar(a, seg(1, { pontos: MAX_PONTOS + 1 })) === null && p.creditar(a, seg(1, { pontos: 0 })) === null, 'contou pontos impossíveis');
const r = p.creditar(a, seg(2, { pontos: 2100, venceu: true, combo: 5, jogo: 'via' })); ver(r.medalhas.join() === 'vitoria,mil,combo' && r.nivel === 1, 'medalhas do segundo troço: ' + JSON.stringify(r));
p.creditar(b, seg(0, { pontos: 1500, nome: 'Rui|x' })); await p.gravar();
ver(a.id.length === 24 && !JSON.stringify([a.id, a.d]).includes(A), 'o código do jogador ia para a base de dados');
// reiniciar: tudo volta
p = await abrir(); a = await p.conta(A); ver(a.d.x === 3100 && a.d.t === 2 && await p.segredo() === s1, 'não recuperou o passe'); let c = await p.classificacao('cascais', a, T);
ver(c.lista.map((x) => x.lugar + x.nome + x.p).join() === '1Ana3100,2Rui|x1500' && c.lista[0].eu && c.eu.lugar === 1 && !JSON.stringify(c).includes(a.id), 'classificação: ' + JSON.stringify(c)); ver((await p.classificacao('sintra', a, T)).lista.length === 0, 'linhas misturadas');
// base de dados em baixo: joga-se na mesma e nada se perde nem se apaga
p = await abrir(); avaria = true; await semErros(async () => { a = await p.conta(A); ver(a.d.x === 0 && p.creditar(a, seg(5, { pontos: 400 })), 'não deixou jogar sem base de dados'); await p.gravar(); ver(a.suja, 'deu por gravado sem gravar'); ver((await p.perfil(a, T)).erro && (await p.classificacao('cascais', a, T)).erro, 'mostrou um passe vazio com a base de dados em baixo'); });
avaria = false; await p.gravar(); await p.gravar(); p = await abrir(); a = await p.conta(A); c = await p.classificacao('cascais', a, T); ver(a.d.x === 3500 && c.eu.p === 3500 && a.d.md.length === 4, 'perdeu pontos na avaria: ' + a.d.x + ' ' + c.eu.p);
p.creditar(a, seg(9, { pontos: 100 })); avaria = true; await semErros(() => p.gravar()); avaria = false; await p.gravar(); p = await abrir(); a = await p.conta(A); ver(a.d.x === 3600, 'não voltou a gravar depois da falha');
// semana seguinte: a tabela recomeça e o pódio recebe a medalha uma vez
const T2 = T + 7 * 86400000; ver(semanaDe(T) === '2026-12-28' && semanaDe(Date.parse('2026-12-28T00:30Z')) === '2026-12-28' && semanaDe(Date.parse('2026-12-27T23:30Z')) === '2026-12-21', 'semana errada');
c = await p.classificacao('cascais', a, T2); ver(!c.lista.length && c.passada[0].nome === 'Ana', 'semana não recomeçou'); ver((await p.perfil(a, T2)).md.filter((x) => x === 'podio').length === 1 && (await p.perfil(a, T2)).md.filter((x) => x === 'podio').length === 1, 'medalha do pódio');
Object.keys(JOGOS).forEach((jogo, i) => p.creditar(a, seg(30 + i, { jogo, linha: ['cascais', 'sintra', 'azambuja'][i % 3] }))); ver(['todos', 'linhas'].every((x) => a.d.md.includes(x)), 'faz-tudo e rede completa');
for (let i = 0; i < 20; i++) p.creditar(a, seg(0, { ini: T2 + i * 86400000, fim: T2 + i * 86400000 + MIN, venceu: true })); ver(['cinco', 'vinte', 'dezena'].every((x) => a.d.md.includes(x)) && a.d.d === 21, 'dias: ' + a.d.d);
ver(NIVEIS.every((n, i) => nivelDe(n[1]) === i && (!i || nivelDe(n[1] - 1) === i - 1)), 'níveis');
await p.gravar(); await p.apagar(a); p = await abrir(); a = await p.conta(A); ver(a.d.x === 0 && !(await p.classificacao('cascais', a, T)).lista.some((x) => x.nome === 'Ana'), 'não apagou tudo');
// ficheiro local
// grava em grupos: espera, mas aproveita quando a base de dados está acordada
{ const gr = [], d = { tipo: 'postgres', lido: 0, lerPasse: async () => null, lerSemana: async () => [], gravar: async (x) => { gr.push(x.length); } }; p = new Progresso(d); a = await p.conta(A); p.creditar(a, seg(0)); const t = Date.now();
  await p.gravarSePreciso(t + 300000); ver(!gr.length, 'acordou a base de dados cedo demais'); d.lido = t + 300000; await p.gravarSePreciso(t + 310000); ver(gr.length === 1, 'não aproveitou'); await p.gravarSePreciso(t + 320000); ver(gr.length === 1, 'gravou sem nada de novo'); d.lido = 0; p.creditar(a, seg(3)); await p.gravarSePreciso(Date.now() + 601000); ver(gr.length === 2, 'não gravou ao fim de 10 minutos'); }
const f = path.join(pasta, 'p.json'); p = new Progresso(await abrirDados({ ficheiro: f })); a = await p.conta(A); p.creditar(a, seg(0)); await p.gravar(); p = new Progresso(await abrirDados({ ficheiro: f })); ver((await p.conta(A)).d.x === 1000 && JSON.parse(await readFile(f)), 'ficheiro local'); await rm(pasta, { recursive: true, force: true });
for (const d of abertos) await d.fechar(); console.log(maus ? maus + ' problemas' : 'Tudo certo.'); process.exit(maus ? 1 : 0);
