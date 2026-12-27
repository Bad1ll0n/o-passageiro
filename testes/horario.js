// Confere o horário e os troços de jogo: node testes/horario.js
import { VIAGENS } from '../publico/horarios-cp.js';
import { LINHAS, comboio, partidas, trocosDe, estacoes, feriado, horaDe, instante } from '../publico/horario.js';
import { ViagemMarcada } from '../publico/viagem.js';
let maus = 0; const falha = (m) => { maus++; if (maus < 20) console.log('FALHOU:', m); }, igual = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) falha(m + ': ' + JSON.stringify(a) + ' em vez de ' + JSON.stringify(b)); };
const h = (dia, x) => { const [a, b] = x.split(':'); return instante(dia, a * 60 + +b); };
// Amostras lidas à mão nos PDF da CP
const ver = (linha, est, dia, hora, destino, chegada) => { const p = partidas(linha, est, h(dia, hora) - 60000).find((x) => x.parte === h(dia, hora) && x.destino === destino); if (!p) return falha(`falta ${est} ${hora} para ${destino}`); igual(horaDe(p.fim), chegada, est + ' ' + hora); };
ver('cascais', 'Cais do Sodré', '2026-12-28', '05:30', 'Cascais', '06:11'); ver('cascais', 'Oeiras', '2026-12-28', '07:06', 'Cais do Sodré', '07:24'); ver('cascais', 'São Pedro do Estoril', '2026-12-28', '07:17', 'Cais do Sodré', '07:49');
ver('cascais', 'Cais do Sodré', '2026-12-27', '15:20', 'Cascais', '16:01'); ver('sintra', 'Rossio', '2026-12-28', '05:41', 'Sintra', '06:21'); ver('sintra', 'Amadora', '2026-12-28', '19:10', 'Sintra', '19:35'); ver('azambuja', 'Azambuja', '2026-12-28', '04:56', 'Alcântara-Terra', '06:05'); ver('azambuja', 'Azambuja', '2026-12-28', '05:07', 'Santa Apolónia', '05:59');
igual(['2026-12-25', '2026-12-28', '2027-03-26', '2027-03-28', '2027-05-27', '2027-04-25'].map(feriado), [true, false, true, true, true, true], 'feriados');
igual([horaDe(h('2027-07-05', '08:00')), new Date(h('2027-07-05', '08:00')).toISOString(), new Date(h('2026-12-28', '08:00')).toISOString()], ['08:00', '2027-07-05T07:00:00.000Z', '2026-12-28T08:00:00.000Z'], 'hora de verão');
igual([comboio('2026-12-27.0') === null || comboio('2026-12-28.0') === null, comboio('x'), comboio('2026-99-99.1'), comboio('2026-12-28.9999')], [true, null, null, null], 'identificadores');
let n = 0, curto = 9, longo = 0, mais = 0;
VIAGENS.forEach((_, i) => { for (const dia of ['2026-12-28', '2026-12-27', '2026-12-26']) {
  const c = comboio(dia + '.' + i); if (!c) continue; n++;
  if (c.par.some((p, k) => p.chega > p.parte || (k && p.chega <= c.par[k - 1].parte))) falha('horas fora de ordem em ' + c.id);
  const t = trocosDe(c); mais = Math.max(mais, t.length);
  if (t[0].ini !== c.inicio || t.at(-1).fim !== c.fim) falha('troços não cobrem ' + c.id);
  t.forEach((x, k) => { curto = Math.min(curto, x.min); longo = Math.max(longo, x.min); if (k && (x.ini < t[k - 1].fim || x.jogo === t[k - 1].jogo)) falha('troço ' + k + ' de ' + c.id); if (new Set(t.slice(k, k + 7).map((y) => y.jogo)).size < Math.min(7, t.length - k)) falha('jogo repetido cedo demais em ' + c.id); });
  igual(trocosDe(comboio(c.id)), t, 'desafio igual para todos'); break;
} });
if (curto < 1.65 || longo > 2.71) falha(`jogos entre ${curto} e ${longo} min`);
for (const l in LINHAS) for (const e of estacoes(l)) if (!partidas(l, e, h('2026-12-28', '08:00')).length) falha('sem comboios em ' + e);
// Fases ao longo de uma viagem inteira
const p = partidas('cascais', 'Cais do Sodré', h('2026-12-28', '08:00'))[0], c = comboio(p.id), v = new ViagemMarcada({ semente: 1, trocos: trocosDe(c), agora: c.inicio - 60000 }), f = [v.fase];
for (let t = c.inicio - 60000; t < c.fim + 5000; t += 100) if (v.avancar(t)) f.push(v.fase);
igual(f, ['espera', ...v.trocos.flatMap(() => ['contagem', 'jogo', 'paragem']), 'fim'], 'fases');
console.log(`${n} comboios conferidos, jogos de ${curto.toFixed(2)} a ${longo.toFixed(2)} min, até ${mais} por viagem`); console.log(maus ? maus + ' problemas' : 'Tudo certo.'); process.exit(maus ? 1 : 0);
