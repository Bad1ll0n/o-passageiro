// Os 18 minijogos: regras, pontuação e o que cada ecrã mostra.
import { JOGOS, gerador } from './viagem.js';

let al = Math.random; // gerador da partida: a mesma semente dá o mesmo desafio a todos
const D = new Date(), MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const dia = (n) => { const d = new Date(D.getFullYear(), D.getMonth(), D.getDate() + n); return d.getDate() + ' ' + MESES[d.getMonth()]; };
const selo = (n) => { const d = new Date(D.getFullYear(), D.getMonth() + n, 1); return MESES[d.getMonth()] + ' ' + d.getFullYear(); };
const LINHA_L = ['Santos', 'Belém', 'Algés', 'Caxias', 'Oeiras', 'Carcavelos', 'Parede', 'Estoril', 'Monte Estoril', 'Cascais'], TROCAS = ['Entrecampos', 'Oriente', 'Campolide', 'Sete Rios', 'Alcântara', 'Areeiro'];
// Perdidos e achados: [nome, pista, pista pela negativa, cor]
const OBJ = {
  t: [['Mala', 'É uma mala', 'Não é uma mala'], ['Mochila', 'É uma mochila', 'Não é uma mochila'], ['Saco', 'É um saco', 'Não é um saco'], ['Guarda-chuva', 'É um guarda-chuva', 'Não é guarda-chuva']],
  c: [['azul', 'Azul', 'Não é azul', '#3FA9F5'], ['vermelho', 'Vermelho', 'Não é vermelho', '#F0525F'], ['verde', 'Verde', 'Não é verde', '#3DBE6C'], ['amarelo', 'Amarelo', 'Não é amarelo', '#FFB81F']],
  p: [['liso', 'Liso', 'Não é liso'], ['às riscas', 'Às riscas', 'Não tem riscas'], ['às bolas', 'Às bolas', 'Não tem bolas']], e: [['sem etiqueta', 'Sem etiqueta', ''], ['com etiqueta', 'Com etiqueta', '']]
};
const DES = [
  ['M8 22q0-4 4-4h36q4 0 4 4v26q0 4-4 4H12q-4 0-4-4z', 'M22 18v-8h16v8', 'M11 29h38M11 41h38', 'M19 29h.1M30 41h.1M41 29h.1'], ['M12 54V27q0-15 18-15t18 15v27z', 'M23 12q0-8 7-8t7 8', 'M15 29h30M15 42h30', 'M23 27h.1M37 32h.1M25 44h.1'],
  ['M14 23h32l6 31H8z', 'M20 23q0-17 10-17t10 17', 'M15 33h30M13 44h34', 'M22 33h.1M38 37h.1M24 46h.1'], ['M4 33q2-24 26-24t26 24z', 'M30 32v18q0 6-6 6t-6-5', 'M15 19h30M8 28h44', 'M18 25h.1M31 17h.1M43 26h.1']
];
const HOJE = dia(0), OUTROS_DIAS = [dia(-1), dia(1), D.getDate() + ' ' + MESES[(D.getMonth() + 11) % 12]], SELO = selo(0), OUTROS_SELOS = [selo(-1), selo(-12), selo(1)];
const MES_LONGO = D.toLocaleDateString('pt-PT', { month: 'long' });
const COR3 = ['#FFC22E', '#F4F1FF', '#4FD8FF'];
const TROCA = { Sintra: 'Cintra', Cascais: 'Cascas', 'Setúbal': 'Setubal', Tomar: 'Tomás', 'Évora': 'Évora-B', Faro: 'Faros', Braga: 'Bragas', Coimbra: 'Coimbra-B', Aveiro: 'Aveiros', Leiria: 'Leira', Lagos: 'Lago', Beja: 'Beja-B' };
const FORMAS = [[[0, 0]], [[0, 0], [1, 0]], [[0, 0], [0, 1]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [0, 2]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [1, 1]], [[0, 0], [0, 1], [0, 2], [1, 2]], [[0, 0], [1, 0], [2, 0], [0, 1]], [[0, 0], [1, 0], [2, 0], [1, 1]], [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]]];
const PALAVRAS = [['BELÉM', 'OEIRAS', 'PAREDE', 'ALGÉS', 'SANTOS', 'CAXIAS', 'SINTRA', 'CASCAIS', 'ESTORIL', 'BENFICA', 'AMADORA', 'ROSSIO', 'ALVALADE', 'ORIENTE', 'TOMAR', 'BRAGA', 'ÉVORA', 'AVEIRO'], ['CARCAVELOS', 'CAMPOLIDE', 'REBOLEIRA', 'ENTRECAMPOS', 'ALCÂNTARA', 'ALGUEIRÃO', 'CAMPANHÃ', 'SANTARÉM', 'GUIMARÃES', 'BARCARENA', 'TELHEIRAS', 'ALFARELOS', 'PAMPILHOSA', 'ODIVELAS']];
const BOM = '#7BE58B', MAU = '#FF9AA5', AVISO = '#FFC22E';
const sorte = (n) => Math.floor(al() * n);
const entre = (a, b) => a + sorte(b - a + 1);
const hora = (m) => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const mistura = (a) => a.map((v) => [al(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
const euros = (c) => (c / 100).toFixed(2).replace('.', ',') + ' €';
const DESTINOS = ['Sintra', 'Cascais', 'Setúbal', 'Tomar', 'Évora', 'Faro', 'Braga', 'Coimbra', 'Aveiro'];
const NOMES8 = ['Ana', 'Beto', 'Clara', 'Duarte', 'Eva', 'Fábio', 'Gil', 'Helena'];
const PRECOS = [['Bilhete simples', 185], ['Bilhete de criança', 95], ['Bilhete de um dia', 725], ['Cartão novo', 50], ['Bilhete de bicicleta', 140], ['Ida e volta', 370], ['Bilhete sénior', 115]];
const MOEDAS = [1000, 500, 200, 100, 50, 20, 10, 5];
const guardadas = {};
const perms = (q) => { if (guardadas[q]) return guardadas[q]; let r = [[]]; for (let i = 0; i < q; i++) { const s = []; r.forEach((p) => { for (let k = 0; k <= p.length; k++) s.push([...p.slice(0, k), i, ...p.slice(k)]); }); r = s; } return (guardadas[q] = r); };
// Fiscal
const PESSOAS = [['Rui Matos', 'Rui Mattos'], ['Inês Duarte', 'Inês Duarto'], ['Teresa Vaz', 'Teresa Paz'], ['Nuno Sequeira', 'Nuno Siqueira'], ['Carla Mendes', 'Carla Menezes'], ['Hugo Teles', 'Hugo Telles'], ['Sara Pinto', 'Sara Pinho'], ['André Lemos', 'André Lemas']];
const REGRAS = [
  { txt: () => 'Hora ainda válida', campo: 'val', viola: (b) => b.val < b.agora, erro: 'A hora já tinha passado.' },
  { txt: (z) => 'Inclui a zona ' + z, campo: 'zonas', viola: (b) => b.zona < b.zi || b.zona > b.zf, erro: 'Não inclui a zona onde estás.' },
  { txt: () => 'Data de hoje, ' + HOJE, campo: 'data', viola: (b) => b.data !== HOJE, erro: 'O bilhete não era de hoje.' },
  { txt: () => 'Estudante até 23 anos', campo: 'idade', viola: (b) => b.tipo === 'Estudante' && b.idade > 23, erro: 'Já não tem idade para Estudante.' },
  { txt: () => 'Série K anulada', campo: 'serie', viola: (b) => b.serie[0] === 'K', erro: 'A série K foi anulada.' },
  { txt: () => 'Nomes iguais', campo: 'nome', viola: (b) => b.nome !== b.id, erro: 'Os nomes não batiam certo.' },
  { txt: () => 'Sénior desde 65 anos', campo: 'destino', viola: (b) => b.tipo === 'Sénior' && b.idade < 65, erro: 'Ainda não tem idade para Sénior.' },
  { txt: () => 'Destino Cascais', campo: 'destino', viola: (b) => b.destino !== 'Cascais', erro: 'O destino estava errado.' },
  { txt: () => 'Números iguais', campo: 'num', viola: (b) => b.num !== b.numId, erro: 'Os números não batiam certo.' },
  { txt: () => 'Selo de ' + MES_LONGO, campo: 'selo', viola: (b) => b.selo !== SELO, erro: 'O selo não era deste mês.' },
  { txt: () => 'Livre-trânsito passa', campo: 'selo', viola: () => false, erro: '' }
];
// Agulhas
const N = { S: [175, -20], J0: [175, 74], J1: [92, 172], J2: [258, 172], J3: [122, 286], J4: [228, 286], P0: [32, 418], P1: [90, 418], P2: [148, 418], P3: [202, 418], P4: [260, 418], P5: [318, 418] };
const RAMOS = { J0: ['J1', 'J2'], J1: ['P0', 'J3'], J2: ['J4', 'P5'], J3: ['P1', 'P2'], J4: ['P3', 'P4'] };
const JS = ['J0', 'J1', 'J2', 'J3', 'J4'];
const COR = { A: '#FFC22E', B: '#4FD8FF', C: '#FF6F7D', D: '#C5A6FF', E: '#7BE58B', F: '#F4F1FF' };
const linha = (a, b) => 'M' + a[0] + ' ' + a[1] + 'L' + b[0] + ' ' + b[1];
const comp = (a, b) => Math.round(Math.hypot(N[a][0] - N[b][0], N[a][1] - N[b][1]) * 1000) / 1000; // arredondado: igual em todos os navegadores
const TRILHOS = linha(N.S, N.J0) + JS.map((q) => RAMOS[q].map((x) => linha(N[q], N[x])).join('')).join('');

const PASSO = { ligacao: 2, maquinista: 2, lugares: 2, cacifo: 2, bagageira: 2, letras: 2, ritmo: 12, triagem: 4, energia: 2, lotacao: 3, transbordo: 3, via: 6 }; // certas seguidas para subir o multiplicador
const INICIAR = {
  fiscal: (j) => ({ f: j.novoBilhete(0, 0, j.nv) }),
  agulhas: (j) => ({ a: { sw: [0, 1, 0, 0, 1], trens: [], prox: 0.5, ordem: 'ABCDEF'.split(''), trocas: 0, brilho: 0, mex: [], nv: j.nv } }),
  ligacao: (j) => ({ r: j.novaRede(j.nv * 2, 0) }), maquinista: (j) => ({ m: j.novaMarcha(0, j.nv) }), avisos: (j) => ({ v: j.novosAvisos(0, j.nv, 0) }),
  lugares: (j) => ({ g: j.novosLugares(0, j.nv) }), bilheteira: (j) => ({ k: j.novoCliente(0, j.nv, 0) }), ritmo: (j) => ({ b: j.novoRitmo(j.nv) }),
  cacifo: (j) => ({ c: j.novoCacifo(0, j.nv) }), painel: (j) => ({ p: j.novoPainel(0, j.nv) }), bagageira: (j) => ({ z: j.novaBag(j.nv) }), letras: (j) => ({ w: j.novaPalavra(0, j.nv) }),
  triagem: (j) => ({ h: j.novaTriagem(0, j.nv) }), energia: (j) => ({ e: j.novaEnergia(0, j.nv) }), lotacao: (j) => ({ l: j.novaLotacao(0, j.nv, 0) }), perdidos: (j) => ({ o: j.novosPerdidos(0, j.nv) }), transbordo: (j) => ({ x: j.novoTransbordo(0, j.nv, 0) }), via: (j) => ({ y: j.novaVia(j.nv) })
};

// Tudo o que um jogador pode fazer, por jogo: [quantos valores são válidos, o que acontece].
// O telemóvel envia só estes toques e o servidor refaz a partida, por isso os pontos não se inventam.
const ACOES = {
  fiscal: [[() => 2, (j, a) => j.decidir(!!a)]],
  agulhas: [[() => 5, (j, a) => j.setState({ a: { ...j.state.a, sw: j.state.a.sw.map((v, k) => (k === a ? 1 - v : v)) } })]],
  ligacao: [[(s) => s.r.pos.length, (j, a) => j.tocarNo(a)], [() => 1, (j) => j.setState({ r: { ...j.state.r, cam: [j.state.r.de] }, msg: '' })]],
  maquinista: [[() => 2, (j, a) => j.alavanca(a ? 1 : -1)]],
  avisos: [[(s) => (s.v.j < 0 ? 0 : s.v.pgs[s.v.j].op.length), (j, a) => j.responder(j.state.v.pgs[j.state.v.j].op[a])]],
  lugares: [[(s) => s.g.pos.length, (j, a) => j.sentar(a)], [(s) => s.g.gente.length, (j, a) => j.pegar(a)]],
  bilheteira: [[() => MOEDAS.length, (j, a) => j.dar(MOEDAS[a])]],
  ritmo: [[() => 3, (j, a) => j.bater(a)]],
  cacifo: [[(s) => s.c.max, (j, a) => j.digito(a + 1)]],
  painel: [[(s) => s.p.ls.length, (j, a) => j.apontar(a)]],
  bagageira: [[() => 49, (j, a) => j.pousar(a)], [() => 3, (j, a) => j.setState({ z: { ...j.state.z, sel: a } })]],
  letras: [[(s) => s.w.x.length, (j, a) => j.letra(a)], [() => 1, (j) => j.setState({ w: { ...j.state.w, u: [] }, msg: '' })], [() => 1, (j) => j.saltarPalavra()]],
  triagem: [[(s) => s.h.vias.length, (j, a) => j.tocarVia(a)], [() => 1, (j) => j.setState({ h: { ...j.state.h, vias: j.state.h.inicio, mao: -1 }, msg: '' })], [() => 1, (j) => j.errado('Parque novo.', { h: j.novaTriagem(j.state.h.n, j.nv) })]],
  energia: [[(s) => s.e.base.length, (j, a) => j.girar(a)]],
  lotacao: [[(s) => (s.l.i < s.l.ev.length ? 0 : s.l.op.length), (j, a) => j.contar(j.state.l.op[a])]],
  perdidos: [[(s) => s.o.l.length, (j, a) => j.entregar(j.state.o.l[a])]],
  transbordo: [[(s) => s.x.op.length, (j, a) => j.escolher(a)]],
  via: [[() => 3, (j, a) => j.mudarVia(a)]]
};
export const TIQUES = 60, MAX_TOQUES = 2400;   // passos por segundo; toques por jogo (15 por segundo)

export class Jogo {
  constructor({ jogo, nv, min, semente, aoEvento = () => {} }) {
    al = this.al = gerador(semente);
    const dur = min * 60;
    Object.assign(this, { jogo, nv, dur, n: 0, total: Math.round(dur * TIQUES), registo: [], maior: 1, ref: JOGOS[jogo].ref[nv] * min / 3, aoEvento });
    this.state = { t: 0, pontos: 0, ganho: 0, serie: 0, msg: '', corMsg: BOM };
    this.setState(INICIAR[jogo](this));
  }
  // Um toque do jogador. Fica no registo com o passo em que aconteceu: [passo, ação, valor, …]
  fazer(k, a = 0) {
    const x = ACOES[this.jogo][k];
    if (!x || this.n >= this.total || this.registo.length >= MAX_TOQUES * 3 || !Number.isInteger(a) || a < 0 || a >= x[0](this.state)) return false;
    al = this.al; this.registo.push(this.n, k, a); x[1](this, a); return true;
  }
  ate(n) { n = Math.min(n, this.total); while (this.n < n) this.avancar(); }
  // Refaz a partida a partir dos toques. Devolve false se algum não for possível.
  repetir(l, max = this.total) {
    for (let i = 0; i + 2 < l.length; i += 3) {
      if (!Number.isInteger(l[i]) || l[i] < this.n) return false;
      if (l[i] > max) return true;
      this.ate(l[i]); if (!this.fazer(l[i + 1], l[i + 2])) return false;
    }
    return true;
  }
  // O mesmo toque pode chegar como «baixar» e como «clicar»: conta uma vez.
  fisico(clique) { const agora = Date.now(); if (clique && agora - (this.toque || 0) < 700) return false; if (!clique) this.toque = agora; return true; }
  setState(u) { Object.assign(this.state, typeof u === 'function' ? u(this.state) : u); }
  get passo() { return PASSO[this.jogo] || 5; }
  mult(serie = this.state.serie) { return Math.min(5, 1 + Math.floor(serie / this.passo)); }
  pts(v) { return Math.max(1, Math.round(v * 1000 / this.ref)); }
  certo(base, msg, extra) { const s = this.state, m = this.mult(), v = this.pts(base * m); this.setState({ pontos: s.pontos + 1, ganho: s.ganho + v, serie: s.serie + 1, msg, corMsg: BOM, ...extra }); this.maior = Math.max(this.maior, this.mult()); this.aoEvento('certo', v, this.mult() > m); }
  errado(msg, extra) { this.setState({ serie: 0, msg, corMsg: MAU, ...extra }); this.aoEvento('errado'); }
  // Um passo de 1/60 s, sempre igual: o servidor e o telemóvel chegam ao mesmo resultado.
  avancar() {
    if (this.n >= this.total) return; al = this.al; this.n++;
    const dt = 1 / TIQUES, t = this.n === this.total ? this.dur : this.n / TIQUES, j = this.jogo, s = this.state;
    this.setState({ t });
    if (j === 'fiscal' && t - s.f.desde > s.f.lim) this.errado('Demoraste demais.', { f: this.novoBilhete(s.f.p + 1, t, this.nv) });
    if (j === 'agulhas') this.andarComboios(dt, t);
    if (j === 'ligacao') this.cortar(t);
    if (j === 'ritmo') this.falhasRitmo(t);
    if (j === 'maquinista') this.conduzir(dt);
    if (j === 'avisos') this.passarAvisos(t);
    if (j === 'lotacao') this.passarLotacao(t);
    if (j === 'via') this.andarVia(t);
    if (j === 'transbordo' && t - s.x.desde > s.x.lim) this.errado('Perdeste o comboio.', { x: this.novoTransbordo(s.x.n + 1, s.x.nv, t) });
    if (j === 'bilheteira' && t - s.k.desde > s.k.lim) this.errado('O cliente foi-se embora.', { k: this.novoCliente(s.k.n + 1, s.k.nv, t) });
  }
  // Depois de um erro ficas parado um instante: tocar ao calhas não pode compensar.
  prender(s) { this.preso = this.state.t + s; }
  get parado() { return this.state.t < (this.preso || 0); }
  vista() { return VISTAS[this.jogo](this, this.state); }

  // Fiscal
  novoBilhete(p, t, nv) {
    const n = nv ? Math.min(11, 6 + Math.floor(p / 2)) : Math.min(7, 1 + Math.floor(p / 2)), facil = !nv && p < 5;
    const agora = 1122 + Math.floor(p / 3), zona = 2 + Math.floor(p / 5) % 3;
    const tipo = ['Normal', 'Estudante', 'Sénior'][sorte(3)], quem = PESSOAS[sorte(PESSOAS.length)], num = '' + entre(1023, 9876);
    const zi = entre(1, zona), b = { agora, zona, tipo, nome: quem[0], id: quem[0], zi, zf: entre(zona, 5), val: agora + entre(facil ? 20 : 1, facil ? 90 : 25), data: HOJE, serie: 'BHRX'[sorte(4)] + entre(100, 999), destino: 'Cascais', num, numId: num, selo: SELO, ouro: false };
    b.idade = tipo === 'Estudante' ? entre(17, 23) : tipo === 'Sénior' ? entre(65, 82) : entre(24, 64);
    if (al() < 0.52) {
      const i = sorte(3) ? sorte(Math.min(n, 10)) : Math.min(n, 10) - 1;
      if (i === 0) b.val = agora - entre(facil ? 30 : 1, facil ? 120 : 12);
      if (i === 1) { if (sorte(2)) { b.zi = zona + 1; b.zf = entre(zona + 1, 5); } else { b.zf = zona - 1; b.zi = entre(1, zona - 1); } }
      if (i === 2) b.data = OUTROS_DIAS[sorte(3)];
      if (i === 3) { b.tipo = 'Estudante'; b.idade = entre(24, 27); }
      if (i === 4) b.serie = 'K' + entre(100, 999);
      if (i === 5) b.id = quem[1];
      if (i === 6) { b.tipo = 'Sénior'; b.idade = entre(60, 64); }
      if (i === 7) b.destino = ['Oeiras', 'Estoril', 'Sintra'][sorte(3)];
      if (i === 8) { const k = [0, 1, 2].find((q) => num[q] !== num[q + 1]); b.numId = k === undefined ? '' + (+num + 1) : num.slice(0, k) + num[k + 1] + num[k] + num.slice(k + 2); }
      if (i === 9) b.selo = OUTROS_SELOS[sorte(3)];
    }
    if (n === 11 && al() < 0.25) b.ouro = true;
    return { n, p, b, desde: t, lim: Math.max(nv ? 7 : 9, (nv ? 15 : 14) - p * 0.25) };
  }
  decidir(passa) {
    if (this.parado) return;
    const s = this.state, { b, n } = s.f, falha = REGRAS.slice(0, n).find((r) => r.viola(b)), pode = b.ouro || !falha;
    const f = this.novoBilhete(s.f.p + 1, s.t, this.nv), nova = f.n > n;
    if (passa === pode) this.certo(20, nova ? 'Certo. Há uma regra nova.' : 'Certo.', { f });
    else { const v = Math.min(s.ganho, this.pts(20)); this.errado((b.ouro ? 'Tinha livre-trânsito.' : falha ? falha.erro : 'Estava tudo em ordem.') + (v ? ' −' + v : ''), { f, ganho: s.ganho - v }); this.prender(2); }
  }
  andarComboios(dt, t) {
    const a = { ...this.state.a }, v = 60 + 15 * a.nv + t * 0.25, chegadas = [];
    let trens = a.trens.map((c) => ({ ...c, u: c.u + v * dt })).map((c) => {
      while (c.u >= comp(c.de, c.para)) {
        if (c.para[0] === 'P') { chegadas.push(c); return null; }
        c.u -= comp(c.de, c.para);
        c.de = c.para; c.para = RAMOS[c.de][a.sw[JS.indexOf(c.de)]];
      }
      return c;
    }).filter(Boolean);
    if (t >= a.prox) { trens = trens.concat({ letra: 'ABCDEF'[sorte(6)], de: 'S', para: 'J0', u: 0 }); a.prox += a.nv ? 2.8 - 1.6 * a.prox / 180 : 4.2 - 2.5 * a.prox / 180; }
    a.trens = trens;
    let aviso = null;
    if (t > (a.nv ? 35 : 75) * (a.trocas + 1)) {
      const i = sorte(6), j = (i + 1 + sorte(5)) % 6;
      a.ordem = a.ordem.slice(); [a.ordem[i], a.ordem[j]] = [a.ordem[j], a.ordem[i]];
      a.trocas++; a.brilho = t + 4; a.mex = [i, j];
      aviso = 'Os cais ' + a.ordem[i] + ' e ' + a.ordem[j] + ' trocaram de lugar.';
    }
    this.setState({ a });
    chegadas.forEach((c) => { const l = a.ordem[+c.para[1]]; if (l === c.letra) this.certo(15, 'Comboio ' + c.letra + ' no cais.'); else this.errado('O comboio ' + c.letra + ' foi parar ao cais ' + l + '.'); });
    if (aviso) this.setState({ msg: aviso, corMsg: AVISO });
  }

  // Maquinista
  novaMarcha(n, nv) {
    const total = entre(230, 300) + 15 * Math.min(n, 4), a = entre(80, 105), lim = [50, 60, 40][sorte(3)];
    return { n, nv, total, x: 0, v: 0, nivel: 0, zonas: n || nv ? [[a, a + entre(60, 90), lim]] : [], chuva: nv === 1 && n % 2 === 1, tol: Math.max(nv ? 3 : 5, (nv ? 6 : 10) - n), excesso: 0 };
  }
  limiteEm(m) { const z = m.zonas.find((q) => m.x >= q[0] && m.x <= q[1]); return z ? z[2] : 80; }
  conduzir(dt) {
    const m = { ...this.state.m }, ac = m.nivel > 0 ? m.nivel * 1.1 : m.nivel * (m.chuva ? 0.75 : 1.15);
    m.v = Math.max(0, m.v + (ac - (m.nivel === 0 ? 0.12 : 0)) * dt); m.x += m.v * dt;
    const falta = m.total - m.x;
    if (m.v * 3.6 > this.limiteEm(m) + 3) m.excesso += dt; else m.excesso = 0;
    if (m.excesso > 1.2) return this.errado('Excesso de velocidade. O comboio travou sozinho.', { m: { ...m, nivel: -3, excesso: -6 } });
    if (falta < -m.tol) return this.errado('Passaste a marca. Próxima estação.', { m: this.novaMarcha(m.n + 1, m.nv) });
    if (m.v < 0.05 && Math.abs(falta) <= m.tol) return this.certo(60 + Math.round(60 * (1 - Math.abs(falta) / m.tol)), 'Paraste a ' + Math.abs(falta).toFixed(1).replace('.', ',') + ' m da marca.', { m: this.novaMarcha(m.n + 1, m.nv) });
    this.setState({ m });
  }
  alavanca(d) { this.setState((s) => ({ m: { ...s.m, nivel: Math.max(-3, Math.min(2, s.m.nivel + d)) } })); }

  // Avisos
  novosAvisos(n, nv, t) {
    const q = Math.min(nv ? 5 : 4, (nv ? 3 : 2) + Math.floor(n / 2)), ds = mistura(DESTINOS).slice(0, q), ls = mistura([1, 2, 3, 4, 5, 6, 7, 8]), base = entre(1100, 1130);
    const hs = mistura([0, 4, 9, 13, 18, 22]), av = ds.map((d, i) => ({ d, l: ls[i], h: base + hs[i], a: [0, 3, 5, 8, 12][sorte(5)] }));
    const e = mistura(av), pgs = [];
    const op = (certa, outras) => mistura([certa].concat(mistura([...new Set(outras.filter((x) => x !== certa))]).slice(0, 3)));
    const faz = [
      (x) => ({ p: 'De que linha parte o comboio para ' + x.d + '?', c: 'Linha ' + x.l, o: ls.slice(0, 6).map((v) => 'Linha ' + v) }),
      (x) => ({ p: 'A que horas é o comboio para ' + x.d + '?', c: hora(x.h), o: hs.map((v) => hora(base + v)) }),
      (x) => ({ p: 'Para onde vai o comboio da linha ' + x.l + '?', c: x.d, o: ds.concat(DESTINOS) }),
      (x) => ({ p: 'Qual é o atraso do comboio para ' + x.d + '?', c: x.a ? x.a + ' min' : 'Sem atraso', o: ['Sem atraso', '3 min', '5 min', '8 min', '12 min'] })
    ];
    mistura([0, 1, 2, 3]).slice(0, 2).forEach((k, i) => { const r = faz[k](e[i % q]); pgs.push({ p: r.p, c: r.c, op: op(r.c, r.o) }); });
    if (nv && n % 2) { const real = av.slice().sort((x, y) => x.h + x.a - y.h - y.a); if (real[0].h + real[0].a < real[1].h + real[1].a) pgs[1] = { p: 'Com os atrasos, qual parte primeiro?', c: real[0].d, op: op(real[0].d, ds.concat(DESTINOS)) }; }
    return { n, nv, av, pgs, i: 0, j: -1, ate: t + (nv ? 3 : 3.6) };
  }
  passarAvisos(t) {
    const v = this.state.v;
    if (t < v.ate) return;
    if (v.j < 0) return this.setState({ v: v.i < v.av.length - 1 ? { ...v, i: v.i + 1, ate: t + (v.nv ? 3 : 3.6) } : { ...v, j: 0, ate: t + 9 }, msg: '' });
    this.errado('Tempo esgotado. Era ' + v.pgs[v.j].c + '.', { v: this.depois(v, t) });
  }
  depois(v, t) { return v.j < 1 ? { ...v, j: v.j + 1, ate: t + 9 } : this.novosAvisos(v.n + 1, v.nv, t + 0.8); }
  responder(o) { const s = this.state, v = s.v, c = v.pgs[v.j].c; if (o === c) this.certo(40, 'Certo.', { v: this.depois(v, s.t) }); else this.errado('Era ' + c + '.', { v: this.depois(v, s.t) }); }

  // Lugares
  novosLugares(n, nv) {
    const w = nv ? (n < 1 ? 3 : 4) : n < 1 ? 2 : 3, q = w * 2, gente = NOMES8.slice(0, q), sol = mistura(gente.map((_, i) => i));
    const lug = []; sol.forEach((p, i) => { lug[p] = i; });
    const col = (p, l) => l[p] % w, fila = (p, l) => Math.floor(l[p] / w), dir = !nv || n < 1, ps = [];
    for (let a = 0; a < q; a++) {
      const A = gente[a];
      if (dir) ps.push([A + (fila(a, lug) ? ' vai ao corredor.' : ' vai à janela.'), ((f) => (l) => fila(a, l) === f)(fila(a, lug))]);
      if (w > 2) { const pt = col(a, lug) === 0 || col(a, lug) === w - 1; ps.push([A + (pt ? ' vai num banco da ponta.' : ' não vai num banco da ponta.'), (l) => (col(a, l) === 0 || col(a, l) === w - 1) === pt]); }
      for (let b = 0; b < q; b++) {
        if (a === b) continue;
        const B = gente[b], ca = col(a, lug), cb = col(b, lug), mf = fila(a, lug) === fila(b, lug);
        if (ca < cb) ps.push([A + ' vai num banco antes de ' + B + '.', (l) => col(a, l) < col(b, l)]);
        if (a < b && ca === cb) ps.push([A + ' e ' + B + ' vão no mesmo banco.', (l) => col(a, l) === col(b, l)]);
        if (a < b && !mf) ps.push([A + ' e ' + B + ': só um vai à janela.', (l) => fila(a, l) !== fila(b, l)]);
        if (a < b && mf && Math.abs(ca - cb) === 1) ps.push([A + ' e ' + B + ' vão em bancos seguidos.', (l) => Math.abs(col(a, l) - col(b, l)) === 1]);
      }
    }
    let resto = perms(q), poss = mistura(ps);
    const pistas = [], usar = (lista) => {
      let m = null;
      lista.forEach((c) => { const r = resto.filter(c[1]); if (!m || r.length < m.r.length) m = { c, r }; });
      if (m.r.length < resto.length) { pistas.push(m.c); resto = m.r; }
      poss = poss.filter((c) => c !== m.c);
    };
    while (resto.length > 1 && poss.length && pistas.length < q - 1) usar(poss.slice(0, resto.length > 5000 ? 3 : resto.length > 800 ? 10 : 60));
    while (resto.length > 1) usar(gente.map((A, a) => [A + ' vai no banco ' + (lug[a] % w + 1) + (lug[a] < w ? ', à janela.' : ', ao corredor.'), (k) => k[a] === lug[a]]));
    return { n, nv, w, gente, sol, pistas: mistura(pistas), pos: Array(q).fill(-1), mao: -1, falha: [] };
  }
  pegar(p) { const g = this.state.g; this.setState({ g: { ...g, mao: g.mao === p ? -1 : p }, msg: '' }); }
  sentar(i) {
    const s = this.state, g = s.g, pos = g.pos.slice();
    if (g.mao < 0) { if (pos[i] >= 0) { const p = pos[i]; pos[i] = -1; this.setState({ g: { ...g, pos, mao: p, falha: [] }, msg: '' }); } else this.setState({ msg: 'Escolhe primeiro uma pessoa.', corMsg: AVISO }); return; }
    const antes = pos.indexOf(g.mao), outro = pos[i];
    if (antes >= 0) pos[antes] = outro;
    pos[i] = g.mao;
    if (pos.includes(-1)) return this.setState({ g: { ...g, pos, mao: -1, falha: [] }, msg: '' });
    const lug = []; pos.forEach((p, k) => { lug[p] = k; });
    const falha = g.pistas.map((c, k) => (c[1](lug) ? -1 : k)).filter((k) => k >= 0);
    if (falha.length) return this.errado(falha.length === 1 ? 'Há 1 pista que falha.' : 'Há ' + falha.length + ' pistas que falham.', { g: { ...g, pos, mao: -1, falha } });
    this.certo(200, 'Todos no lugar. Carruagem seguinte.', { g: this.novosLugares(g.n + 1, g.nv) });
  }

  // Bilheteira
  novoCliente(n, nv, t) {
    const q = nv ? 2 + (n > 4 ? 1 : 0) : n > 5 ? 2 : 1, it = mistura(PRECOS).slice(0, q).map((x) => ({ nome: x[0], p: x[1], k: nv && n > 1 ? entre(1, 3) : 1 }));
    const total = it.reduce((a, x) => a + x.p * x.k, 0), pago = [500, 1000, 2000, 5000].find((x) => x > total) || 5000;
    return { n, nv, it, total, pago, dado: 0, qt: 0, desde: t, lim: Math.max(nv ? 14 : 11, 22 - n * 0.6) };
  }
  dar(v) {
    const s = this.state, k = s.k, dado = k.dado + v, troco = k.pago - k.total;
    if (dado > troco) return this.errado('Deste a mais. O troco era ' + euros(troco) + '.', { k: this.novoCliente(k.n + 1, k.nv, s.t) });
    if (dado < troco) return this.setState({ k: { ...k, dado, qt: k.qt + 1 }, msg: '' });
    let r = troco, min = 0; MOEDAS.forEach((m) => { min += Math.floor(r / m); r %= m; });
    const bom = k.qt + 1 === min;
    this.certo(bom ? 60 : 40, bom ? 'Troco certo, com o mínimo de moedas.' : 'Troco certo.', { k: this.novoCliente(k.n + 1, k.nv, s.t) });
  }

  // Última ligação
  curto(ar, de, ate, q) {
    const d = Array(q).fill(1e9), pai = Array(q).fill(-1); d[de] = 0;
    for (let k = 0; k < q; k++) ar.forEach((e) => [[e.a, e.b], [e.b, e.a]].forEach(([x, y]) => { if (d[x] + e.v < d[y]) { d[y] = d[x] + e.v; pai[y] = x; } }));
    const c = [ate]; while (pai[c[0]] >= 0) c.unshift(pai[c[0]]);
    return { v: d[ate], c };
  }
  novaRede(n, t) {
    const [w, h] = [[3, 4], [4, 4], [4, 4], [4, 5]][Math.min(n, 3)], q = w * h, pos = [], ar = [];
    for (let i = 0; i < q; i++) pos.push([Math.round(38 + (i % w) * 274 / (w - 1) + entre(-10, 10)), Math.round(34 + Math.floor(i / w) * 362 / (h - 1) + entre(-9, 9))]);
    const liga = (a, b) => ar.push({ a, b, v: entre(2, 9) });
    for (let i = 0; i < q; i++) {
      const x = i % w, y = Math.floor(i / w);
      if (x < w - 1 && al() < 0.85) liga(i, i + 1);
      if (y < h - 1 && al() < 0.85) liga(i, i + w);
      if (x < w - 1 && y < h - 1 && al() < 0.55) { if (sorte(2)) liga(i, i + w + 1); else liga(i + 1, i + w); }
    }
    const de = sorte(w), ate = q - 1 - sorte(w), m = this.curto(ar, de, ate, q);
    if (m.v > 1e8 || m.c.length < h + (n > 0 ? 1 : 0)) return this.novaRede(n, t);
    const folga = Math.max(0, 2 - n);
    return { n, w, pos, ar, de, ate, folga, lim: m.v + folga, cam: [de], desde: t, corte: null };
  }
  custo(r) { let v = 0; for (let i = 1; i < r.cam.length; i++) v += this.aresta(r, r.cam[i - 1], r.cam[i]).v; return v; }
  aresta(r, x, y) { return r.ar.find((e) => (e.a === x && e.b === y) || (e.a === y && e.b === x)); }
  cortar(t) {
    const r = this.state.r;
    if (r.n < 2 || r.corte || t - r.desde < 7) return;
    const c = this.curto(r.ar, r.de, r.ate, r.pos.length).c;
    for (let i = c.length - 1; i > 0; i--) {
      const e = this.aresta(r, c[i - 1], c[i]), usada = r.cam.some((x, k) => k && this.aresta(r, r.cam[k - 1], x) === e);
      const ar = r.ar.filter((x) => x !== e), m = this.curto(ar, r.de, r.ate, r.pos.length);
      if (usada || m.v > 1e8) continue;
      return this.setState({ r: { ...r, ar, corte: e, lim: m.v + r.folga }, msg: 'Troço cortado. O limite passou a ' + (m.v + r.folga) + ' min.', corMsg: AVISO });
    }
    this.setState({ r: { ...r, corte: { nada: true } } });
  }
  tocarNo(i) {
    const s = this.state, r = s.r, fim = r.cam[r.cam.length - 1];
    if (i === r.cam[r.cam.length - 2]) return this.setState({ r: { ...r, cam: r.cam.slice(0, -1) }, msg: '' });
    if (i === fim) return;
    if (r.cam.includes(i)) return this.setState({ msg: 'Já passaste por aí.', corMsg: AVISO });
    if (!this.aresta(r, fim, i)) return this.setState({ msg: 'Não há ligação direta.', corMsg: AVISO });
    const nr = { ...r, cam: r.cam.concat(i) }, v = this.custo(nr);
    if (v > r.lim) return this.errado('Eram ' + v + ' min, passaste do limite.', { r: { ...r, cam: [r.de] } });
    if (i === r.ate) return this.certo(120, 'Ligação feita em ' + v + ' min.', { r: this.novaRede(r.n + 1, s.t) });
    this.setState({ r: nr, msg: '' });
  }

  // Ritmo dos carris
  novoRitmo(nv) {
    const ns = []; let t = 2.5, ant = 1;
    while (t < 178) { const bat = (nv ? 0.62 : 0.78) - 0.24 * t / 180; let f = sorte(3); if (f === ant && al() < 0.6) f = (f + 1) % 3; ant = f; ns.push({ t, f, e: 0 }); if (nv && al() < 0.16) ns.push({ t, f: (f + 1 + sorte(2)) % 3, e: 0 }); t += al() < 0.22 ? bat / 2 + 0.06 : bat; }
    return ns;
  }
  falhasRitmo(t) { const i = this.state.b.findIndex((q) => !q.e && t - q.t > 0.17); if (i >= 0) this.errado('Falhaste uma.', { b: this.state.b.map((q) => (!q.e && t - q.t > 0.17 ? { ...q, e: 2 } : q)) }); }
  bater(f) {
    const s = this.state;
    if (this.parado) return;
    let i = -1; s.b.forEach((q, k) => { if (!q.e && q.f === f && Math.abs(q.t - s.t) < 0.17 && (i < 0 || Math.abs(q.t - s.t) < Math.abs(s.b[i].t - s.t))) i = k; });
    if (i < 0) { this.prender(0.45); return this.errado('Fora do tempo.'); }
    const p = Math.abs(s.b[i].t - s.t) < 0.075;
    this.certo(p ? 10 : 6, p ? 'Perfeito' : 'Bom', { b: s.b.map((q, k) => (k === i ? { ...q, e: 1 } : q)) });
  }

  // Cacifo
  novoCacifo(n, nv) { const q = nv ? 5 : n < 1 ? 3 : 4, max = nv ? 8 : 6; return { n, nv, q, max, cod: mistura(Array.from({ length: max }, (_, i) => i + 1)).slice(0, q), tent: [], atual: [] }; }
  digito(d) {
    const c = this.state.c;
    if (c.atual.includes(d)) return this.setState({ c: { ...c, atual: c.atual.filter((x) => x !== d) } });
    const atual = c.atual.concat(d);
    if (atual.length < c.q) return this.setState({ c: { ...c, atual }, msg: '' });
    const sitio = atual.filter((x, i) => c.cod[i] === x).length, fora = atual.filter((x) => c.cod.includes(x)).length - sitio, tent = c.tent.concat({ a: atual, sitio, fora });
    if (sitio === c.q) return this.certo(120 + 30 * (7 - tent.length), 'Cacifo aberto em ' + tent.length + (tent.length > 1 ? ' tentativas.' : ' tentativa.'), { c: this.novoCacifo(c.n + 1, c.nv) });
    if (tent.length === 7) return this.errado('O código era ' + c.cod.join(' ') + '.', { c: this.novoCacifo(c.n + 1, c.nv) });
    this.setState({ c: { ...c, tent, atual: [] }, msg: '' });
  }

  // Painel trocado
  novoPainel(n, nv) {
    const q = Math.min(6, (nv ? 5 : 3) + Math.floor(n / 3)), base = entre(1090, 1130), ls = mistura(mistura(DESTINOS).concat(['Leiria', 'Lagos', 'Beja'])).slice(0, q).map((d, i) => ({ d, h: base + i * 7 + sorte(6), l: 1 + sorte(9) }));
    const i = sorte(q), k = sorte(3), m = { ...ls[i] };
    if (k === 0) m.h += [1, -1, 10, 3][sorte(4)]; if (k === 1) m.l = m.l % 9 + 1; if (k === 2) m.d = TROCA[m.d];
    return { n, nv, ls, i, m };
  }
  apontar(i) { if (this.parado) return; const p = this.state.p, novo = this.novoPainel(p.n + 1, p.nv); if (i === p.i) this.certo(40, 'Era essa.', { p: novo }); else { this.errado('Não. Era a linha de ' + p.ls[p.i].d + '.', { p: novo }); this.prender(2); } }

  // Bagageira
  novaPeca(nv) { return { f: FORMAS[sorte(nv ? FORMAS.length : 8)], cor: ['#FFC22E', '#4FD8FF', '#7BE58B', '#C5A6FF'][sorte(4)] }; }
  novaBag(nv) { return { nv, g: Array(49).fill(''), pc: [0, 1, 2].map(() => this.novaPeca(nv)), sel: 0 }; }
  cabe(g, f, x, y) { return f.every(([a, b]) => x + a >= 0 && x + a < 7 && y + b < 7 && !g[(y + b) * 7 + x + a]); }
  pousar(i) {
    const s = this.state, z = s.z, pc = z.pc[z.sel], x = i % 7, y = Math.floor(i / 7);
    if (!this.cabe(z.g, pc.f, x, y)) return this.setState({ msg: 'Aí não cabe.', corMsg: AVISO });
    let g = z.g.slice(); pc.f.forEach(([a, b]) => { g[(y + b) * 7 + x + a] = pc.cor; });
    const li = [0, 1, 2, 3, 4, 5, 6], fl = li.filter((r) => li.every((c) => g[r * 7 + c])), fc = li.filter((c) => li.every((r) => g[r * 7 + c])), n = fl.length + fc.length;
    if (n) g = g.map((v, k) => (fl.includes(Math.floor(k / 7)) || fc.includes(k % 7) ? '' : v));
    const nova = { ...z, g, pc: z.pc.map((q, k) => (k === z.sel ? this.novaPeca(z.nv) : q)) };
    if (!nova.pc.some((q) => g.some((_, k) => this.cabe(g, q.f, k % 7, Math.floor(k / 7))))) return this.errado('Bagageira cheia. Começas outra.', { z: { ...nova, g: Array(49).fill('') } });
    if (n) return this.certo(60 * n * n, n > 1 ? n + ' filas de uma vez!' : 'Fila completa.', { z: nova });
    this.setState({ z: nova, ganho: s.ganho + this.pts(5), msg: '' });
  }

  // Letras
  novaPalavra(n, nv, lista) { const l = lista || mistura(PALAVRAS[nv]), p = l[n % l.length]; let x = mistura(p.split('')); if (x.join('') === p) x = x.reverse(); return { n, nv, l, p, x, u: [] }; }
  letra(i) {
    const w = this.state.w, u = w.u.includes(i) ? w.u.filter((k) => k !== i) : w.u.concat(i);
    if (u.length < w.p.length) return this.setState({ w: { ...w, u }, msg: '' });
    if (u.map((k) => w.x[k]).join('') === w.p) return this.certo(10 * w.p.length, 'Certo: ' + w.p + '.', { w: this.novaPalavra(w.n + 1, w.nv, w.l) });
    this.errado('Ainda não é essa.', { w: { ...w, u: [] } });
  }
  saltarPalavra() { const w = this.state.w; this.errado('Era ' + w.p + '.', { w: this.novaPalavra(w.n + 1, w.nv, w.l) }); }

  // Triagem: vagões empilhados, só sai o de cima
  resolver(vias) {
    const vistas = new Set(); let n = 0;
    const feita = (v) => !v || (v.length === 4 && [...v].every((x) => x === v[0]));
    const ir = (vs, cam) => {
      if (vs.every(feita)) return cam;
      const k = [...vs].sort().join('|'); if (vistas.has(k) || ++n > 2500) return null; vistas.add(k);
      const ms = [];
      vs.forEach((a, i) => { if (feita(a)) return; const c = a.at(-1); let q = 1; while (a.at(-1 - q) === c) q++; let vazia = false;
        vs.forEach((b, j) => { if (i === j || b.length === 4 || (b && b.at(-1) !== c)) return; if (!b) { if (vazia || q === a.length) return; vazia = true; } ms.push([b ? 0 : 1, i, j, Math.min(q, 4 - b.length)]); }); });
      for (const [, i, j, q] of ms.sort((x, y) => x[0] - y[0])) { const w = vs.slice(); w[j] += w[i].slice(-q); w[i] = w[i].slice(0, -q); const r = ir(w, cam.concat([[i, j]])); if (r) return r; }
      return null;
    };
    return ir(vias, []);
  }
  novaTriagem(n, nv) {
    const q = Math.min(nv ? 6 : 5, (nv ? 5 : 3) + Math.floor(n / 2));
    for (;;) {
      const s = mistura('ABCDEF'.slice(0, q).repeat(4).split('')).join(''), vias = Array.from({ length: q + 2 }, (_, i) => s.slice(i * 4, i * 4 + 4));
      if (vias.some((v) => v && new Set(v).size === 1)) continue;
      if (this.resolver(vias)) return { n, nv, q, vias, inicio: vias, mao: -1, feitas: 0 };
    }
  }
  tocarVia(i) {
    const h = this.state.h, a = h.vias[h.mao], b = h.vias[i];
    if (h.mao < 0) return b ? this.setState({ h: { ...h, mao: i }, msg: '' }) : undefined;
    if (h.mao === i) return this.setState({ h: { ...h, mao: -1 } });
    const c = a.at(-1);
    if (b.length === 4 || (b && b.at(-1) !== c)) return this.setState({ h: { ...h, mao: b ? i : -1 }, msg: b.length === 4 ? 'Essa linha está cheia.' : 'Só junta vagões iguais.', corMsg: AVISO });
    let q = 1; while (a.at(-1 - q) === c) q++; q = Math.min(q, 4 - b.length);
    const vias = h.vias.slice(); vias[i] = b + a.slice(-q); vias[h.mao] = a.slice(0, -q);
    const feitas = vias.filter((v) => v.length === 4 && new Set(v).size === 1).length, nova = { ...h, vias, mao: -1, feitas: Math.max(h.feitas, feitas) };
    if (feitas === h.q) return this.certo(100, 'Parque arrumado!', { h: this.novaTriagem(h.n + 1, h.nv) });
    if (feitas > h.feitas) return this.certo(40, 'Composição ' + c + ' pronta.', { h: nova });
    this.setState({ h: nova, msg: '' });
  }

  // Catenária: rodar peças até a corrente chegar a todos os comboios
  novaEnergia(n, nv) {
    const [w, a] = (nv ? [[5, 5], [5, 6], [6, 6]] : [[4, 4], [4, 5], [5, 5]])[Math.min(n, 2)], q = w * a, base = Array(q).fill(0), fonte = Math.floor(w / 2), dentro = [fonte], usado = new Set(dentro);
    const viz = (i) => [[i - w, 1, i >= w], [i + 1, 2, i % w < w - 1], [i + w, 4, i + w < q], [i - 1, 8, i % w > 0]];
    while (dentro.length) {
      const k = al() < 0.6 ? dentro.length - 1 : sorte(dentro.length), i = dentro[k], l = viz(i).filter((v) => v[2] && !usado.has(v[0]));
      if (!l.length) { dentro.splice(k, 1); continue; }
      const [j, m] = l[sorte(l.length)]; base[i] |= m; base[j] |= m < 4 ? m * 4 : m / 4; usado.add(j); dentro.push(j);
    }
    const alvos = base.map((m, i) => i).filter((i) => i !== fonte && [1, 2, 4, 8].includes(base[i]));
    for (;;) { const e = { n, nv, w, a, base, fonte, alvos, rot: base.map(() => sorte(4)) }; if (alvos.filter((i) => this.acesos(e).has(i)).length < alvos.length / 2) return e; }
  }
  acesos(e) {
    const { w, base, rot } = e, m = (i) => { let v = base[i]; for (let k = rot[i] % 4; k; k--) v = ((v << 1) | (v >> 3)) & 15; return v; }, vistos = new Set([e.fonte]), fila = [e.fonte];
    while (fila.length) { const i = fila.pop(), v = m(i); [[i - w, 1, i >= w], [i + 1, 2, i % w < w - 1], [i + w, 4, i + w < base.length], [i - 1, 8, i % w > 0]].forEach(([j, b, ok]) => { if (ok && v & b && m(j) & (b < 4 ? b * 4 : b / 4) && !vistos.has(j)) { vistos.add(j); fila.push(j); } }); }
    return vistos;
  }
  girar(i) {
    const e = this.state.e, nova = { ...e, rot: e.rot.map((r, k) => (k === i ? r + 1 : r)) }, ac = this.acesos(nova);
    if (nova.alvos.every((k) => ac.has(k))) return this.certo(5 * e.base.length, 'Todos os comboios têm corrente.', { e: this.novaEnergia(e.n + 1, e.nv) });
    this.setState({ e: nova, msg: '' });
  }

  // Lotação: seguir de cabeça quem entra e quem sai
  novaLotacao(n, nv, t) {
    const c = nv ? (n < 2 ? 2 : 3) : n < 2 ? 1 : 2, q = Math.min(nv ? 5 : 4, (nv ? 3 : 2) + Math.floor(n / 2)), ini = Array.from({ length: c }, () => entre(6, 18)), agora = ini.slice();
    const ev = mistura(LINHA_L).slice(0, q).map((est) => ({ est, d: ini.map((_, i) => { const sai = Math.min(agora[i], sorte(nv ? 8 : 6)), entra = sorte(nv ? 10 : 7) + (sai ? 0 : 1); agora[i] += entra - sai; return [sai, entra]; }) }));
    const tudo = c > 1 && al() < 0.35, i = sorte(c), certa = tudo ? agora.reduce((a, b) => a + b, 0) : agora[i];
    const perto = mistura([-3, -2, -1, 1, 2, 3, 4]).map((d) => certa + d).filter((x) => x >= 0).slice(0, 3);
    return { n, nv, c, ini, ev, i: -1, p: c === 1 ? 'Quantas pessoas vão a bordo?' : tudo ? 'Quantas pessoas vão no comboio todo?' : 'Quantas pessoas vão na carruagem ' + (i + 1) + '?', certa, op: mistura([certa, ...perto]), dur: 2.4 + 0.4 * c, ate: t + 2.4 + 0.4 * c };
  }
  passarLotacao(t) {
    const l = this.state.l;
    if (t < l.ate) return;
    if (l.i >= l.ev.length) return this.errado('Tempo esgotado. Iam ' + l.certa + '.', { l: this.novaLotacao(l.n + 1, l.nv, t) });
    const i = l.i + 1, dur = i === l.ev.length ? 9 : (l.nv ? 1.9 : 2.3) + 0.8 * l.c;
    this.setState({ l: { ...l, i, dur, ate: t + dur }, msg: '' });
  }
  contar(o) { const l = this.state.l, nova = this.novaLotacao(l.n + 1, l.nv, this.state.t); if (o === l.certa) this.certo(80, 'Certo, iam ' + o + '.', { l: nova }); else this.errado('Iam ' + l.certa + '.', { l: nova }); }

  // Perdidos e achados
  novosPerdidos(n, nv) {
    const q = Math.min(16, (nv ? 12 : 8) + 4 * Math.floor(n / 4)), cria = () => ({ t: sorte(4), c: sorte(4), p: sorte(3), e: sorte(2) }), id = (x) => '' + x.t + x.c + x.p + x.e;
    const certo = cria(), l = [certo], ids = new Set([id(certo)]);
    while (l.length < q) { const x = al() < 0.7 ? { ...certo } : cria(); for (let k = 1 + sorte(2); k; k--) { const y = cria(), a = 'tcpe'[sorte(4)]; x[a] = y[a]; } if (!ids.has(id(x))) { ids.add(id(x)); l.push(x); } }
    const sim = (a) => [OBJ[a][certo[a]][1], (x) => x[a] === certo[a], a, true], nao = (a) => { const v = mistura(OBJ[a].map((_, i) => i).filter((i) => i !== certo[a]))[0]; return [OBJ[a][v][2], (x) => x[a] !== v, a]; };
    let pistas = nv ? mistura(['t', 'c', 'p']).map((a, i) => (i ? nao(a) : sim(a))) : [], resto = l.filter((x) => pistas.every((p) => p[1](x)));
    for (const a of mistura(['t', 'c', 'p', 'e'])) { if (resto.length === 1) break; const p = sim(a), r = resto.filter(p[1]); if (r.length < resto.length) { pistas.push(p); resto = r; } }
    return { n, nv, l: mistura(l), certo, pistas: mistura(pistas.filter((p) => p[3] || !pistas.some((q) => q[3] && q[2] === p[2]))).map((p) => p[0]) };
  }
  entregar(x) { if (this.parado) return; const o = this.state.o, nova = this.novosPerdidos(o.n + 1, o.nv); if (x === o.certo) this.certo(30, 'Entregue ao dono.', { o: nova }); else { this.errado('Não era esse objeto.', {}); this.prender(1.5); } }

  // Transbordo
  novoTransbordo(n, nv, t) {
    const q = nv || n > 5 ? 4 : 3, troca = nv || n > 2;
    for (;;) {
      const agora = entre(1080, 1130), op = Array.from({ length: q }, () => {
        const p = agora + entre(2, 14), d = entre(9, 24); if (!troca) return { p, d: d + entre(4, 20), cheg: 0 };
        const pe = entre(2, 7), pronto = p + d + pe, a = pronto + entre(-3, 6), b = a + entre(9, 16), d2 = entre(8, 22);
        return { p, d, pe, a, b, d2, est: TROCAS[sorte(TROCAS.length)], cheg: (a >= pronto ? a : b) + d2 };
      }).map((o) => ({ ...o, cheg: o.cheg || o.p + o.d })), hs = op.map((o) => o.cheg).sort((x, y) => x - y);
      if (hs[0] < hs[1] && hs[q - 1] - hs[0] < 28) return { n, nv, op, melhor: hs[0], para: DESTINOS[sorte(DESTINOS.length)], desde: t, lim: troca ? 40 : 24 };
    }
  }
  escolher(i) {
    if (this.parado) return;
    const s = this.state, x = s.x, nova = this.novoTransbordo(x.n + 1, x.nv, s.t);
    if (x.op[i].cheg === x.melhor) return this.certo(x.op[0].pe ? 80 : 45, 'Certo, chegas às ' + hora(x.melhor) + '.', { x: nova });
    const v = Math.min(s.ganho, this.pts(40)); this.errado('A melhor chegava às ' + hora(x.melhor) + '.' + (v ? ' −' + v : ''), { x: nova, ganho: s.ganho - v }); this.prender(3);
  }

  // Via livre
  novaVia(nv) {
    const it = []; let t = 2.5;
    while (t < 178) {
      const livres = mistura([0, 1, 2]), dois = al() < (nv ? 0.65 : 0.4);
      it.push({ t, f: livres[0], k: 'obra' }); if (dois) it.push({ t, f: livres[1], k: 'obra' });
      if (al() < 0.65) it.push({ t, f: livres[2], k: 'gente' });
      t += (nv ? 1.05 : 1.3) - 0.45 * t / 180;
    }
    return { nv, f: 1, it, i: 0, tonto: 0 };
  }
  mudarVia(f) { const y = this.state.y; this.setState({ y: { ...y, f: Math.max(0, Math.min(2, f)) } }); }
  andarVia(t) {
    const y = this.state.y;
    while (y.i < y.it.length && y.it[y.i].t <= t) {
      const q = y.it[y.i++]; if (q.f !== y.f || t < y.tonto) continue;
      if (q.k === 'gente') { q.fora = true; this.certo(12, 'Passageiro a bordo.'); } else { y.tonto = t + 0.8; const v = Math.min(this.state.ganho, this.pts(12)); this.errado('Bateste nas obras.' + (v ? ' −' + v : ''), { ganho: this.state.ganho - v }); }
    }
  }
}

const pc = (v) => Math.max(0, Math.min(100, v)).toFixed(1) + '%';
const VISTAS = {
  triagem(j, s) {
    const h = s.h;
    return { vias: h.vias.map((v, i) => { let q = 1; while (v && v.at(-1 - q) === v.at(-1)) q++; const boa = v.length === 4 && new Set(v).size === 1; return { cl: (h.mao === i ? 'mao ' : '') + (boa ? 'boa' : ''), rotulo: 'Linha ' + (i + 1) + ': ' + (v ? [...v].join(' ') : 'vazia'), vagoes: [...v].map((c, k) => ({ c, cor: COR[c], cl: h.mao === i && k >= v.length - q ? 'sobe' : '' })), tocar: () => { j.aoEvento('toque'); j.fazer(0, i); } }; }), recomecar: () => j.fazer(1), desistir: () => j.fazer(2) };
  },
  energia(j, s) {
    const e = s.e, ac = j.acesos(e), L = 338 / e.w, D = { 1: 'M25 25V0', 2: 'M25 25H50', 4: 'M25 25V50', 8: 'M25 25H0' };
    return { colunas: 'repeat(' + e.w + ', ' + L.toFixed(1) + 'px)', lado: L.toFixed(1) + 'px', ligados: e.alvos.filter((i) => ac.has(i)).length, alvos: e.alvos.length, pecas: e.base.map((m, i) => ({ d: [1, 2, 4, 8].filter((b) => m & b).map((b) => D[b]).join(''), rot: e.rot[i] * 90 + 'deg', cl: (ac.has(i) ? 'acesa ' : '') + (i === e.fonte ? 'fonte' : e.alvos.includes(i) ? 'alvo' : ''), icone: i === e.fonte ? 'M28 12L17 28h7l-2 11 11-16h-7z' : e.alvos.includes(i) ? 'M15 17q0-4 4-4h12q4 0 4 4v15q0 3-3 3H18q-3 0-3-3zM19 18v6h12v-6z' : '', rotulo: 'Peça ' + (i + 1) + (ac.has(i) ? ', com corrente' : ', sem corrente'), tocar: () => { j.aoEvento('toque'); j.fazer(0, i); } })) };
  },
  lotacao(j, s) {
    const l = s.l, v = l.ev[l.i];
    return {
      titulo: l.i < 0 ? 'À partida' : v ? v.est : '', ver: l.i < l.ev.length, perguntar: l.i >= l.ev.length, pergunta: l.p, tempo: pc((l.ate - s.t) / l.dur * 100), passo: l.i < 0 ? 'Decora quantas pessoas vão' : 'Paragem ' + (l.i + 1) + ' de ' + l.ev.length,
      carruagens: l.ini.map((q, i) => ({ nome: l.c > 1 ? 'Carruagem ' + (i + 1) : 'Comboio', partida: l.i < 0, q, mexe: !!v, sai: v ? '−' + v.d[i][0] : '', entra: v ? '+' + v.d[i][1] : '' })), opcoes: l.op.map((o, i) => ({ txt: o, tocar: () => j.fazer(0, i) }))
    };
  },
  perdidos(j, s) {
    const o = s.o;
    return { pistas: o.pistas.map((txt) => ({ txt })), objetos: o.l.map((x, i) => { const d = DES[x.t]; return { corpo: d[0], pega: d[1], padrao: x.p ? d[1 + x.p] : '', larg: x.p === 2 ? 7 : 4, etiqueta: x.e ? 'M43 6h12v14H43z' : '', cor: OBJ.c[x.c][3], rotulo: [OBJ.t[x.t][0], OBJ.c[x.c][0], OBJ.p[x.p][0], OBJ.e[x.e][0]].join(', '), tocar: () => j.fazer(0, i) }; }) };
  },
  transbordo(j, s) {
    const x = s.x;
    return { para: x.para, tempo: pc(100 - (s.t - x.desde) / x.lim * 100), opcoes: x.op.map((o, i) => ({ letra: 'ABCD'[i], p: hora(o.p), d: o.d + ' min', troca: !!o.pe, direto: !o.pe, est: o.est || '', pe: o.pe + ' min a pé', a: o.pe ? hora(o.a) : '', b: o.pe ? hora(o.b) : '', d2: o.d2 + ' min', tocar: () => j.fazer(0, i) })) };
  },
  via(j, s) {
    const y = s.y, X = (f) => f * 117 + 58, via = (f, clique) => { if (j.fisico(clique)) j.fazer(0, Math.max(0, Math.min(2, f))); };
    return { trem: X(y.f) - 24 + 'px', tremCl: s.t < y.tonto ? 'tonto' : '', chao: (s.t * 210 % 40).toFixed(1) + 'px', itens: y.it.filter((q) => !q.fora && q.t - s.t < 1.75 && q.t - s.t > -0.45).map((q) => ({ cl: q.k, x: X(q.f) - 40 + 'px', y: (330 - (q.t - s.t) * 210).toFixed(1) + 'px' })), faixas: [0, 1, 2].map((f) => ({ x: f * 117 + 'px', rotulo: 'Ir para a via ' + (f + 1), ir: () => via(f, false), clicar: () => via(f, true) })), esq: () => via(y.f - 1, false), dir: () => via(y.f + 1, false), esqC: () => via(y.f - 1, true), dirC: () => via(y.f + 1, true) };
  },
  fiscal(j, s) {
    const f = s.f, b = f.b, ve = (c) => REGRAS.slice(0, f.n + 2).some((x) => x.campo === c), campo = (x) => ({ nome: x[1], v: x[2], larg: x[0] === 'nome' ? 'span 2' : 'span 1' });
    return {
      agora: hora(b.agora), zona: b.zona, regras: REGRAS.slice(0, f.n).map((x, i) => ({ txt: x.txt(b.zona), cl: i === f.n - 1 && f.n > 1 ? 'nova' : '' })), tipo: b.tipo, ouro: b.ouro,
      bilhete: [['val', 'Válido até', hora(b.val)], ['zonas', 'Zonas', b.zi === b.zf ? '' + b.zi : b.zi + ' a ' + b.zf], ['data', 'Data', b.data], ['serie', 'Série', b.serie], ['destino', 'Destino', b.destino], ['selo', 'Selo', b.selo], ['nome', 'Titular', b.nome], ['num', 'Número', b.num]].filter((x) => ve(x[0])).map(campo),
      cartao: [['nome', 'Nome', b.id], ['num', 'Número', b.numId], ['idade', 'Idade', b.idade + ' anos']].filter((x) => ve(x[0])).map(campo), temCartao: ve('idade'),
      tempo: pc(100 - (s.t - f.desde) / f.lim * 100), recusar: () => j.fazer(0, 0), passar: () => j.fazer(0, 1)
    };
  },
  agulhas(j, s) {
    const a = s.a;
    return {
      trilhos: TRILHOS, ativos: linha(N.S, N.J0) + JS.map((q, i) => linha(N[q], N[RAMOS[q][a.sw[i]]])).join(''),
      cais: a.ordem.map((l, i) => ({ letra: l, cor: COR[l], x: N['P' + i][0] - 24 + 'px', cl: s.t < a.brilho && a.mex.includes(i) ? 'trocou' : '' })),
      agulhas: JS.map((q, i) => { const d = N[RAMOS[q][a.sw[i]]]; return { x: N[q][0] - 28 + 'px', y: N[q][1] - 28 + 'px', rot: Math.round(Math.atan2(N[q][0] - d[0], d[1] - N[q][1]) * 57.3) + 'deg', rotulo: 'Agulha ' + (i + 1) + ', virada para a ' + (a.sw[i] ? 'direita' : 'esquerda'), trocar: () => { j.fazer(0, i); j.aoEvento('toque'); } }; }),
      comboios: a.trens.map((c) => { const k = c.u / comp(c.de, c.para), p = N[c.de], z = N[c.para]; return { letra: c.letra, cor: COR[c.letra], x: (p[0] + (z[0] - p[0]) * k - 19).toFixed(1) + 'px', y: (p[1] + (z[1] - p[1]) * k - 19).toFixed(1) + 'px' }; })
    };
  },
  ligacao(j, s) {
    const r = s.r, gasto = j.custo(r);
    return {
      gasto, limite: r.lim, encher: pc(gasto / r.lim * 100), limpar: () => j.fazer(1),
      rede: r.ar.map((e) => linha(r.pos[e.a], r.pos[e.b])).join(''), corte: r.corte && !r.corte.nada ? linha(r.pos[r.corte.a], r.pos[r.corte.b]) : 'M0 0', caminho: r.cam.length > 1 ? 'M' + r.cam.map((i) => r.pos[i].join(' ')).join('L') : 'M0 0',
      pesos: r.ar.map((e) => ({ v: e.v, x: (r.pos[e.a][0] + r.pos[e.b][0]) / 2 - 12 + 'px', y: (r.pos[e.a][1] + r.pos[e.b][1]) / 2 - 11 + 'px' })),
      nos: r.pos.map((p, i) => { const pt = i === r.de, ch = i === r.ate; return { x: p[0] - 22 + 'px', y: p[1] - 22 + 'px', cl: ch ? 'chegada' : pt ? 'partida' : r.cam.includes(i) ? 'usado' : '', txt: pt ? 'P' : ch ? 'C' : '', rotulo: pt ? 'Partida' : ch ? 'Chegada' : 'Estação ' + (i + 1), tocar: () => { j.aoEvento('toque'); j.fazer(0, i); } }; })
    };
  },
  maquinista(j, s) {
    const m = s.m, falta = m.total - m.x, R = Math.max(45, Math.min(400, falta * 1.2 + 10)), px = 340 / R, y = (d) => (60 + d * px).toFixed(1) + 'px', passo = R > 150 ? 20 : 5, lim = j.limiteEm(m), kmh = Math.round(m.v * 3.6), tr = [];
    for (let d = Math.ceil(m.x / passo) * passo - m.x; d < R; d += passo) tr.push({ y: y(d) });
    return {
      faixas: m.zonas.filter((z) => z[1] > m.x && z[0] - m.x < R).map((z) => ({ y: y(Math.max(-60, z[0] - m.x)), h: ((z[1] - Math.max(m.x - 60, z[0])) * px).toFixed(1) + 'px', v: z[2] })),
      travessas: tr, marcaY: y(falta), alvoY: y(falta - m.tol), alvoH: (2 * m.tol * px).toFixed(1) + 'px', vel: kmh, corVel: kmh > lim ? '#FF6F7D' : '#FFFFFF', limite: lim, distancia: falta.toFixed(falta < 20 ? 1 : 0).replace('.', ',') + ' m', margem: m.tol + ' m', chuva: m.chuva,
      punho: m.nivel > 0 ? 'Força ' + m.nivel : m.nivel < 0 ? 'Freio ' + -m.nivel : 'Ponto morto', travar: () => { j.fazer(0, 0); j.aoEvento('toque'); }, acelerar: () => { j.fazer(0, 1); j.aoEvento('toque'); }
    };
  },
  avisos(j, s) {
    const v = s.v, a = v.av[v.i], p = v.pgs[Math.max(0, v.j)], dur = v.j < 0 ? (v.nv ? 3 : 3.6) : 9;
    return { ver: v.j < 0, perguntar: v.j >= 0, n: 'Aviso ' + (v.i + 1) + ' de ' + v.av.length, d: a.d, l: a.l, h: hora(a.h), a: a.a ? a.a + ' min' : 'Não', pergunta: p.p, opcoes: p.op.map((o, i) => ({ txt: o, tocar: () => j.fazer(0, i) })), tempo: pc((v.ate - s.t) / dur * 100) };
  },
  lugares(j, s) {
    const g = s.g;
    return {
      pistas: g.pistas.map((p, i) => ({ txt: p[0], cl: g.falha.includes(i) ? 'falha' : '' })), colunas: '66px repeat(' + g.w + ', minmax(0, 1fr))', bancos: [{ txt: '' }].concat(Array.from({ length: g.w }, (_, i) => ({ txt: 'Banco ' + (i + 1) }))),
      sitios: [0, 1].flatMap((f) => [{ fila: f ? 'Corredor' : 'Janela' }].concat(Array.from({ length: g.w }, (_, c) => { const i = f * g.w + c, p = g.pos[i]; return { lugar: true, txt: p < 0 ? '' : g.gente[p], cl: p < 0 ? '' : 'cheio', rotulo: 'Banco ' + (c + 1) + (f ? ', corredor' : ', janela') + (p < 0 ? ', livre' : ', ' + g.gente[p]), tocar: () => { j.aoEvento('toque'); j.fazer(0, i); } }; }))),
      gente: g.gente.map((txt, p) => ({ txt, cl: g.mao === p ? 'mao' : g.pos.includes(p) ? 'sentado' : '', tocar: () => { j.aoEvento('toque'); j.fazer(1, p); } }))
    };
  },
  bilheteira(j, s) {
    const k = s.k;
    return { itens: k.it.map((x) => ({ nome: (x.k > 1 ? x.k + ' x ' : '') + x.nome, preco: euros(x.p) })), pago: euros(k.pago), dado: euros(k.dado), tempo: pc(100 - (s.t - k.desde) / k.lim * 100), moedas: MOEDAS.map((c, i) => ({ txt: c >= 100 ? c / 100 + ' €' : c + ' c', cl: c >= 500 ? 'nota' : c >= 100 ? 'prata' : c >= 10 ? 'ouro' : 'cobre', tocar: () => { j.aoEvento('toque'); j.fazer(0, i); } })) };
  },
  ritmo(j, s) {
    return { notas: s.b.filter((q) => q.e !== 1 && q.t - s.t < 1.7 && q.t - s.t > -0.2).map((q) => ({ x: q.f * 117 + 8 + 'px', y: (346 - (q.t - s.t) * 215).toFixed(1) + 'px', cor: q.e === 2 ? '#4A4F7A' : COR3[q.f] })), botoes: COR3.map((cor, f) => ({ cor, nome: ['Esquerda', 'Meio', 'Direita'][f], baixar: () => { if (j.fisico(false)) j.fazer(0, f); }, clicar: () => { if (j.fisico(true)) j.fazer(0, f); } })) };
  },
  cacifo(j, s) {
    const c = s.c;
    return {
      regra: c.q + ' algarismos diferentes, de 1 a ' + c.max + '.',
      tentativas: Array.from({ length: 7 }, (_, i) => { const q = c.tent[i], vez = i === c.tent.length; return { cl: q ? 'feita' : vez ? 'vez' : '', digitos: Array.from({ length: c.q }, (_, k) => ({ v: q ? q.a[k] : vez ? c.atual[k] || '' : '' })), feita: !!q, sitio: q?.sitio, fora: q?.fora }; }),
      teclas: Array.from({ length: c.max }, (_, i) => ({ txt: i + 1, cl: c.atual.includes(i + 1) ? 'usada' : '', tocar: () => { j.aoEvento('toque'); j.fazer(0, i); } }))
    };
  },
  painel(j, s) {
    const p = s.p, l = (q) => ({ d: q.d, h: hora(q.h), l: q.l });
    return { certo: p.ls.map(l), outro: p.ls.map((q, i) => ({ ...l(i === p.i ? p.m : q), tocar: () => j.fazer(0, i) })) };
  },
  bagageira(j, s) {
    const z = s.z, f = z.pc[z.sel].f;
    return {
      casas: z.g.map((v, i) => ({ cor: v || 'transparent', cl: v ? 'cheia' : j.cabe(z.g, f, i % 7, Math.floor(i / 7)) ? 'cabe' : '', rotulo: 'Linha ' + (Math.floor(i / 7) + 1) + ', coluna ' + (i % 7 + 1) + (v ? ', ocupado' : ', livre'), tocar: () => { j.aoEvento('toque'); j.fazer(0, i); } })),
      malas: z.pc.map((q, k) => { const w = Math.max(...q.f.map((e) => e[0])) + 1, h = Math.max(...q.f.map((e) => e[1])) + 1; return { cl: k === z.sel ? 'escolhida' : '', rotulo: 'Mala ' + (k + 1), quadrados: q.f.map(([a, b]) => ({ x: 55 - w * 12 + a * 24 + 'px', y: 45 - h * 12 + b * 24 + 'px', cor: q.cor })), tocar: () => { j.aoEvento('toque'); j.fazer(1, k); } }; })
    };
  },
  letras(j, s) {
    const w = s.w;
    return { palavra: Array.from({ length: w.p.length }, (_, i) => ({ txt: w.u[i] === undefined ? '' : w.x[w.u[i]] })), letras: w.x.map((txt, i) => ({ txt, cl: w.u.includes(i) ? 'usada' : '', tocar: () => { j.aoEvento('toque'); j.fazer(0, i); } })), apagar: () => j.fazer(1), desistir: () => j.fazer(2) };
  }
};

export const _teste = { MOEDAS, REGRAS, RAMOS };
