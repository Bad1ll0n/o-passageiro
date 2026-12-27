// Passe de cada jogador e classificações semanais por linha. Fica em memória e é gravado de minuto a minuto.
import { createHash, randomBytes } from 'node:crypto';
import { JOGOS } from './publico/viagem.js';
import { LINHAS, diaDe, horaDe } from './publico/horario.js';
import { MEDALHAS, nivelDe, semanaAntes, semanaDe } from './publico/premios.js';

const ANO = 365 * 86400, SESSENTA = 60 * 86400, JOGO = Object.keys(JOGOS), LINHA = Object.keys(LINHAS);
// x pontos, t troços, v vitórias, m melhor troço, d dias, ud último dia, j jogos (bits), l linhas (bits), md medalhas, ult fim do último troço, ps última semana premiada
const novo = () => ({ x: 0, t: 0, v: 0, m: 0, d: 0, ud: '', j: 0, l: 0, md: [], ult: 0, ps: '' });
const juntar = (a, b) => ({ x: a.x + b.x, t: a.t + b.t, v: a.v + b.v, m: Math.max(a.m, b.m), d: a.d + b.d - (a.ud && a.ud === b.ud ? 1 : 0), ud: a.ud > b.ud ? a.ud : b.ud, j: a.j | b.j, l: a.l | b.l, md: [...new Set([...a.md, ...b.md])], ult: Math.max(a.ult, b.ult), ps: a.ps > b.ps ? a.ps : b.ps });
export const codigoOk = (c) => typeof c === 'string' && /^[A-HJ-NP-Z2-9]{16}$/.test(c);
export const MAX_PONTOS = 5000;   // por troço: muito acima do que uma pessoa consegue

export class Progresso {
  constructor(dados) { this.dados = dados; this.contas = new Map(); this.tabelas = new Map(); this.aGravar = null; }
  get guarda() { return this.dados.tipo !== 'memoria'; }
  // Segredo das partidas: mantém-se quando o servidor reinicia, para a viagem continuar igual.
  async segredo() {
    const s = randomBytes(32).toString('hex');
    try { await this.dados.pedir([['SET', 'segredo', s, 'NX']]); return (await this.dados.pedir([['GET', 'segredo']]))[0] || s; } catch (e) { console.error(e.message); return s; }
  }

  // ---------- Contas ----------
  // O código é a única chave do jogador. Só guardamos a sua impressão digital, por isso a base de dados não o revela.
  async conta(codigo) {
    if (!codigoOk(codigo)) return null;
    const id = createHash('sha256').update('passageiro:' + codigo).digest('hex').slice(0, 24); let a = this.contas.get(id);
    if (!a) { a = { id, d: novo(), lida: false, suja: false, nome: '' }; this.contas.set(id, a); a.aLer = this.ler(a); }
    if (a.aLer) await a.aLer;
    return a;
  }
  // Se a leitura falhar, o que entretanto se ganhar soma-se depois ao que já estava guardado.
  async ler(a) {
    try { const [t] = await this.dados.pedir([['GET', 'c:' + a.id]]); if (t) { a.d = juntar({ ...novo(), ...JSON.parse(t) }, a.d); a.existe = true; } a.lida = true; } catch (e) { console.error(e.message); }
    a.aLer = null;
  }
  async apagar(a, agora = Date.now()) {
    a.d = novo(); a.suja = false; a.existe = false; a.lida = true; const s = semanaDe(agora), cs = [['DEL', 'c:' + a.id]];
    for (const l of LINHA) for (const k of [s, semanaAntes(s)]) { const t = this.tabelas.get(l + ':' + k); if (t) { t.m.delete(a.id); t.sujas.delete(a.id); t.ordem = null; } cs.push(['HDEL', 'r:' + l + ':' + k, a.id]); }
    await this.aGravar; await this.dados.pedir(cs);
  }

  // ---------- Classificações ----------
  async tabela(linha, semana) {
    const k = linha + ':' + semana; let t = this.tabelas.get(k);
    if (!t) { t = { k, m: new Map(), sujas: new Set(), lida: false, ordem: null }; this.tabelas.set(k, t); t.aLer = this.lerTabela(t); }
    if (t.aLer) await t.aLer;
    return t;
  }
  async lerTabela(t) {
    try {
      const [r] = await this.dados.pedir([['HGETALL', 'r:' + t.k]]), l = Array.isArray(r) ? r : Object.entries(r || {}).flat();
      for (let i = 0; i < l.length; i += 2) { const c = String(l[i + 1]), p = c.indexOf('|'), ja = t.m.get(l[i]); t.m.set(l[i], { p: +c.slice(0, p) + (ja?.p || 0), nome: ja?.nome || c.slice(p + 1) }); }
      t.lida = true; t.ordem = null;
    } catch (e) { console.error(e.message); }
    t.aLer = null;
  }
  ordenar(t) { return (t.ordem ||= [...t.m].map(([id, x]) => ({ id, ...x })).sort((a, b) => b.p - a.p)); }
  async classificacao(linha, a, agora) {
    const s = semanaDe(agora), t = this.ordenar(await this.tabela(linha, s)), antes = this.ordenar(await this.tabela(linha, semanaAntes(s))), eu = a ? t.findIndex((x) => x.id === a.id) : -1;
    const lugar = (l, p) => 1 + l.findIndex((x) => x.p === p), fila = (l) => (x) => ({ lugar: lugar(l, x.p), nome: x.nome, p: x.p, eu: x.id === a?.id || undefined });
    return { semana: s, guarda: this.guarda, quantos: t.length, lista: t.slice(0, 20).map(fila(t)), eu: eu >= 0 ? fila(t)(t[eu]) : null, passada: antes.slice(0, 3).map(fila(antes)) };
  }

  // ---------- Prémios ----------
  // Troço acabado e conferido. Uma conta só ganha num sítio de cada vez.
  creditar(a, { pontos, jogo, linha, venceu, combo, ini, fim, nome }) {
    const d = a.d; if (pontos <= 0 || pontos > MAX_PONTOS || ini < d.ult) return null;
    const antes = nivelDe(d.x), dia = diaDe(fim), h = +horaDe(fim).slice(0, 2);
    d.x += pontos; d.t++; d.v += venceu ? 1 : 0; d.m = Math.max(d.m, pontos); d.ult = fim; d.j |= 1 << JOGO.indexOf(jogo); if (linha) d.l |= 1 << LINHA.indexOf(linha);
    if (dia !== d.ud) { d.d++; d.ud = dia; }
    const tem = { estreia: true, vitoria: d.v >= 1, dezena: d.v >= 10, mil: d.m >= 1200, combo: combo >= 5, linhas: d.l === 2 ** LINHA.length - 1, todos: d.j === 2 ** JOGO.length - 1, madrugada: h >= 4 && h < 7, noite: h >= 23 || h < 3, cinco: d.d >= 5, vinte: d.d >= 20 };
    const novas = Object.keys(MEDALHAS).filter((k) => tem[k] && !d.md.includes(k)); d.md.push(...novas); a.suja = true; a.nome = nome;
    if (linha) {
      const k = linha + ':' + semanaDe(fim); let t = this.tabelas.get(k); if (!t) { this.tabela(linha, semanaDe(fim)).catch(() => {}); t = this.tabelas.get(k); }
      t.m.set(a.id, { p: (t.m.get(a.id)?.p || 0) + pontos, nome }); t.sujas.add(a.id); t.ordem = null;
    }
    const n = nivelDe(d.x); return { pontos, medalhas: novas, nivel: n > antes ? n : undefined };
  }
  // No fim da semana, os três primeiros de cada linha recebem a medalha quando voltam a abrir o jogo.
  async podio(a, agora) {
    const s = semanaAntes(semanaDe(agora)); if (a.d.ps >= s || !a.existe) return;
    const ts = await Promise.all(LINHA.map((l) => this.tabela(l, s))); if (ts.some((t) => !t.lida)) return;
    if (ts.some((t) => this.ordenar(t).slice(0, 3).some((x) => x.id === a.id)) && !a.d.md.includes('podio')) a.d.md.push('podio');
    a.d.ps = s; a.suja = true;
  }
  async perfil(a, agora) { await this.podio(a, agora); const { x, t, v, m, d, md } = a.d; return { x, t, v, m, d, md, guarda: this.guarda }; }

  // ---------- Gravar ----------
  gravar() { return (this.aGravar = (this.aGravar || Promise.resolve()).then(() => this.gravarJa())); }
  async gravarJa() {
    for (const a of this.contas.values()) if (a.suja && !a.lida) await (a.aLer ||= this.ler(a));
    for (const t of this.tabelas.values()) if (t.sujas.size && !t.lida) await (t.aLer ||= this.lerTabela(t));
    const cs = [], volta = [];
    for (const a of this.contas.values()) if (a.suja && a.lida) { a.suja = false; a.existe = true; cs.push(['SET', 'c:' + a.id, JSON.stringify(a.d), 'EX', ANO]); volta.push(() => { a.suja = true; }); }
    for (const t of this.tabelas.values()) if (t.sujas.size && t.lida) { const l = [...t.sujas]; t.sujas.clear(); cs.push(['HSET', 'r:' + t.k, ...l.flatMap((id) => [id, t.m.get(id).p + '|' + t.m.get(id).nome])]); if (!t.prazo) { t.prazo = true; cs.push(['EXPIRE', 'r:' + t.k, SESSENTA]); } volta.push(() => { t.prazo = false; l.forEach((id) => { if (t.m.has(id)) t.sujas.add(id); }); }); }
    try { for (let i = 0; i < cs.length; i += 500) await this.dados.pedir(cs.slice(i, i + 500)); return true; } catch (e) { console.error(e.message); volta.forEach((f) => f()); return false; }
  }
  // Tira da memória quem já não está a jogar e as semanas antigas.
  limpar(emUso, agora) {
    for (const [id, a] of this.contas) if (!a.suja && !a.aLer && !emUso.has(a)) this.contas.delete(id);
    const s = semanaAntes(semanaDe(agora)); for (const [k, t] of this.tabelas) if (k.split(':')[1] < s && !t.sujas.size) this.tabelas.delete(k);
  }
}
