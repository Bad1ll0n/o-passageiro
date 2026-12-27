// Escolha do comboio e tempos de jogo a partir do horário da CP. Usado pelo servidor e pelo navegador.
import { ESTACOES, MAPA, PADROES, VIAGENS } from './horarios-cp.js';
import { JOGOS, CONTAGEM, gerador } from './viagem.js';

export const LINHAS = {
  cascais: { nome: 'Cascais', sub: 'Cais do Sodré a Cascais', cor: '#FFC22E' },
  sintra: { nome: 'Sintra', sub: 'Rossio e Oriente a Sintra', cor: '#7BE58B' },
  azambuja: { nome: 'Azambuja', sub: 'Santa Apolónia e Alcântara-Terra a Azambuja', cor: '#4FD8FF' }
};
const MINUTO = 60000, DIA = 1440, TRAVAR = 10000;      // o jogo acaba 10 s antes da estação

// ---------- Dias e horas de Lisboa, seja qual for o fuso do aparelho ----------
const relogio = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Lisbon', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
const partes = (ms) => Object.fromEntries(relogio.formatToParts(ms).map((p) => [p.type, p.value]));
export const diaDe = (ms) => { const p = partes(ms); return `${p.year}-${p.month}-${p.day}`; };
export const horaDe = (ms) => { const p = partes(ms); return p.hour + ':' + p.minute; };
const mudar = (dia, n) => new Date(Date.parse(dia + 'T00:00Z') + n * DIA * MINUTO).toISOString().slice(0, 10);
// Instante de um minuto do dia de serviço (1500 é a 1:00 do dia seguinte).
export function instante(dia, minuto) {
  const alvo = Date.parse(dia + 'T00:00Z') + minuto * MINUTO; let ms = alvo;
  for (let i = 0; i < 2; i++) { const p = partes(ms); ms += alvo - Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second); }
  return ms;
}
function pascoa(a) {
  const b = a % 19, c = Math.floor(a / 100), d = a % 100, e = c >> 2, g = Math.floor((8 * c + 13) / 25), h = (19 * b + c - e - g + 15) % 30, k = Math.floor((b + 11 * h) / 319), l = (2 * (c % 4) + 2 * (d >> 2) - (d % 4) - h + k + 32) % 7, m = Math.floor((h - k + l + 90) / 25);
  return `${a}-${String(m).padStart(2, '0')}-${String((h - k + l + m + 19) % 32).padStart(2, '0')}`;
}
export function feriado(dia) {
  if (['01-01', '04-25', '05-01', '06-10', '08-15', '10-05', '11-01', '12-01', '12-08', '12-25'].includes(dia.slice(5))) return true;
  const p = pascoa(+dia.slice(0, 4)); return dia === p || dia === mudar(p, -2) || dia === mudar(p, 60);
}
function circula(tipo, dia) {
  const s = new Date(dia + 'T00:00Z').getUTCDay(), folga = s === 0 || s === 6 || feriado(dia);
  return tipo === 'u' ? !folga : tipo === 'f' ? folga : tipo === 'd' ? s === 0 : folga && s !== 0;
}

// ---------- Comboios ----------
export const estacoes = (linha) => MAPA[linha].map((i) => ESTACOES[i]).filter((e) => partidas_[linha].has(e));
const partidas_ = Object.fromEntries(Object.keys(MAPA).map((l) => [l, new Set(VIAGENS.filter((v) => v[0].includes(l[0])).flatMap((v) => PADROES[v[3]].slice(0, -1).map((p) => ESTACOES[p[0]])))]));
// Lê um identificador «2026-12-28.312» e devolve o comboio, ou null se não circula nesse dia.
export function comboio(id) {
  const m = /^(\d{4}-\d\d-\d\d)\.(\d{1,4})$/.exec(String(id)); if (!m || Number.isNaN(Date.parse(m[1] + 'T00:00Z'))) return null;
  const v = VIAGENS[m[2]]; if (!v || !circula(v[1], m[1])) return null;
  const base = instante(m[1], v[4]), par = PADROES[v[3]].map(([e, c, p]) => ({ nome: ESTACOES[e], chega: base + c * MINUTO, parte: base + p * MINUTO }));
  return { id, n: +m[2], par, destino: par.at(-1).nome, origem: par[0].nome, inicio: par[0].parte, fim: par.at(-1).chega };
}
// Linhas de que um comboio faz parte (pode ser mais de uma).
export const linhasDe = (id) => { const v = VIAGENS[String(id).split('.')[1]]; return v ? Object.keys(LINHAS).filter((l) => v[0].includes(l[0])) : []; };
// Comboios que param numa estação, por ordem de partida. Inclui os que já partiram dela e ainda vão a andar.
export function partidas(linha, estacao, agora) {
  const r = [], hoje = diaDe(agora);
  for (const dia of [mudar(hoje, -1), hoje, mudar(hoje, 1)]) {
    const zero = instante(dia, 720) - 720 * MINUTO;
    VIAGENS.forEach((v, n) => {
      if (!v[0].includes(linha[0]) || !circula(v[1], dia)) return;
      const ps = PADROES[v[3]], i = ps.findIndex((p) => ESTACOES[p[0]] === estacao); if (i < 0 || i === ps.length - 1) return;
      const parte = zero + (v[4] + ps[i][2]) * MINUTO, fim = zero + (v[4] + ps.at(-1)[1]) * MINUTO;
      if (fim - agora < 2 * MINUTO || parte - agora > 20 * 60 * MINUTO) return;
      const mapa = MAPA[linha], pos = (p) => mapa.indexOf(p[0]), prox = ps.slice(i + 1).find((p) => pos(p) >= 0);
      if (!prox) return;
      r.push({ id: dia + '.' + n, parte, fim, destino: ESTACOES[ps.at(-1)[0]], paragens: ps.length - 1 - i, sentido: pos(prox) > mapa.indexOf(ps[i][0]) ? 1 : 0, andar: parte <= agora });
    });
  }
  return r.sort((a, b) => a.parte - b.parte);
}

// ---------- Jogos ao ritmo do comboio ----------
// Junta troços de 1 minuto e parte os que passam de 3, para cada jogo ter entre 2 e 3 minutos.
export function trocosDe(c) {
  const juntos = [];
  for (let i = 0; i + 1 < c.par.length; i++) {
    const a = c.par[i], b = c.par[i + 1], u = juntos.at(-1);
    if (u && (u.curto || (i + 2 === c.par.length && b.chega - a.parte < 2 * MINUTO))) Object.assign(u, { para: b.nome, fim: b.chega, curto: b.chega - u.ini < 2 * MINUTO });
    else juntos.push({ de: a.nome, para: b.nome, ini: a.parte, fim: b.chega, curto: b.chega - a.parte < 2 * MINUTO });
  }
  const s = semente(c.id), al = gerador(s), r = []; let fila = [];
  for (const j of juntos) {
    const n = Math.max(1, Math.ceil((j.fim - j.ini) / (3 * MINUTO))), d = (j.fim - j.ini) / n;
    for (let k = 0; k < n; k++) {
      if (!fila.length) { const fim = r.slice(-6).map((t) => t.jogo); fila = Object.keys(JOGOS).map((x) => [al() + (fim.includes(x) ? 1 : 0), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]); }
      r.push({ jogo: fila.shift(), nv: r.length < 2 ? 0 : r.length % 2, de: j.de, para: j.para, ini: j.ini + k * d, fim: j.ini + (k + 1) * d, meio: k + 1 < n, min: (d - CONTAGEM - TRAVAR) / MINUTO });
    }
  }
  return r;
}
export function semente(id) { let h = 2166136261; for (const x of String(id)) h = Math.imul(h ^ x.charCodeAt(0), 16777619); return (h >>> 0) % 1e9; }
