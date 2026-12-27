// Regras da viagem. Usado pelo servidor (com amigos) e pelo navegador (a solo).
export const LINHA = ['Cais do Sodré', 'Santos', 'Alcântara-Mar', 'Belém', 'Algés', 'Cruz Quebrada', 'Caxias', 'Paço de Arcos'];
const MINUTOS = [2, 3, 3, 3, 3, 3, 2];
export const CONTAGEM = 8000, PAUSA = 12000;

// ref: pontos em bruto que um bom jogador faz em 3 minutos (nível 1, nível 2). Serve para os 18 jogos valerem o mesmo.
export const JOGOS = {
  fiscal: { nome: 'Fiscal', treina: 'Atenção', cor: '#FFC22E', ref: [1675, 1690], como: 'Vê se o bilhete cumpre todas as regras. As regras vão aumentando e cada erro tira pontos.' },
  agulhas: { nome: 'Agulhas', treina: 'Coordenação', cor: '#4FD8FF', ref: [2600, 3300], como: 'Toca nas agulhas e leva cada comboio ao cais com a mesma letra.' },
  lugares: { nome: 'Lugares marcados', treina: 'Dedução', cor: '#FF9A5C', ref: [950, 340], como: 'Senta toda a gente de forma a cumprir todas as pistas.' },
  maquinista: { nome: 'Maquinista', treina: 'Precisão', cor: '#FF6F7D', ref: [1050, 1050], como: 'Trava a tempo e fica na marca amarela. Respeita os limites de velocidade.' },
  bilheteira: { nome: 'Bilheteira', treina: 'Cálculo', cor: '#7BE58B', ref: [1560, 1580], como: 'Faz a conta e dá o troco certo. Menos moedas valem mais.' },
  ligacao: { nome: 'Última ligação', treina: 'Estratégia', cor: '#FFC22E', ref: [1850, 1830], como: 'Liga P a C sem passares do limite de minutos. Um troço pode fechar.' },
  avisos: { nome: 'Avisos', treina: 'Memória', cor: '#C5A6FF', ref: [1290, 1050], como: 'Decora os avisos da estação. Depois respondes às perguntas.' },
  ritmo: { nome: 'Ritmo dos carris', treina: 'Ritmo', cor: '#FF6FB1', ref: [2300, 3200], como: 'Toca na coluna certa quando a barra chega à linha.' },
  cacifo: { nome: 'Cacifo', treina: 'Lógica', cor: '#4FD8FF', ref: [3300, 2000], como: 'Descobre o código em 7 tentativas. Cada tentativa dá pistas.' },
  painel: { nome: 'Painel trocado', treina: 'Observação', cor: '#FF9A5C', ref: [2200, 1800], como: 'Os dois painéis só diferem numa linha. Encontra-a.' },
  bagageira: { nome: 'Bagageira', treina: 'Espaço', cor: '#7BE58B', ref: [4270, 3760], como: 'Arruma as malas. Uma fila completa sai e dá pontos.' },
  letras: { nome: 'Letras', treina: 'Palavras', cor: '#C5A6FF', ref: [2500, 2000], como: 'Põe as letras por ordem e descobre a estação.' },
  triagem: { nome: 'Triagem', treina: 'Planeamento', cor: '#FF6F7D', ref: [3670, 2840], como: 'Junta os vagões iguais na mesma linha. Só podes mexer nos de cima.' },
  energia: { nome: 'Catenária', treina: 'Visão espacial', cor: '#FFC22E', ref: [1485, 1180], como: 'Toca nas peças para as rodar e leva corrente a todos os comboios.' },
  lotacao: { nome: 'Lotação', treina: 'Cálculo mental', cor: '#7BE58B', ref: [1110, 740], como: 'Conta de cabeça quem entra e quem sai em cada paragem.' },
  perdidos: { nome: 'Perdidos e achados', treina: 'Procura', cor: '#FF9A5C', ref: [1960, 1500], como: 'Lê a descrição do dono e encontra o objeto certo.' },
  transbordo: { nome: 'Transbordo', treina: 'Raciocínio', cor: '#C5A6FF', ref: [2075, 1355], como: 'Escolhe o percurso que chega primeiro. Uma má escolha tira pontos.' },
  via: { nome: 'Via livre', treina: 'Reflexos', cor: '#4FD8FF', ref: [4290, 5900], como: 'Muda de via para fugires às obras e apanhares passageiros.' }
};

export function gerador(s) {
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Sorteia os jogos da viagem. Os que saíram há pouco ficam para o fim da fila.
export function sortear(semente, n, recentes = []) {
  const al = gerador(semente);
  const ordem = Object.keys(JOGOS).map((k) => [al() + (recentes.includes(k) ? 1 : 0), k]).sort((a, b) => a[0] - b[0]).map((x) => x[1]).slice(0, n);
  return ordem.map((jogo, i) => ({ jogo, nv: i < Math.ceil(n / 2) ? 0 : 1, min: MINUTOS[i], de: LINHA[i], para: LINHA[i + 1] }));
}

export class Viagem {
  constructor({ semente, trocos, agora, manual = false }) {
    Object.assign(this, { semente, trocos, manual, pontos: {} });
    this.contar(0, agora);
  }
  contar(seg, agora) { Object.assign(this, { fase: 'contagem', seg, inicio: agora, fim: agora + CONTAGEM }); }
  get troco() { return this.trocos[this.seg]; }
  // Passa à fase seguinte quando chega a hora. Devolve true se mudou.
  avancar(agora) {
    if (this.fase === 'fim' || agora < this.fim) return false;
    const base = Number.isFinite(this.fim) && agora - this.fim < 2000 ? this.fim : agora;
    if (this.fase === 'contagem') Object.assign(this, { fase: 'jogo', inicio: base, fim: base + this.troco.min * 60000 });
    else if (this.fase === 'jogo') Object.assign(this, { fase: 'paragem', inicio: base, fim: this.manual ? Infinity : base + PAUSA });
    else if (this.seg + 1 < this.trocos.length) this.contar(this.seg + 1, base);
    else Object.assign(this, { fase: 'fim', inicio: base, fim: Infinity });
    return true;
  }
  saltar(agora) { this.fim = agora; return this.avancar(agora); }
  marcar(id, seg, v) {
    if (seg !== this.seg || !['jogo', 'paragem'].includes(this.fase) || !Number.isFinite(v)) return false;
    (this.pontos[id] ||= [])[seg] = Math.max(0, Math.min(99999, Math.round(v)));
    return true;
  }
  neste(id) { return this.pontos[id]?.[this.seg] || 0; }
  total(id) { return (this.pontos[id] || []).reduce((a, v) => a + (v || 0), 0); }
}

// Viagem presa ao horário: a fase depende só do relógio. Antes da partida está em 'espera'.
export class ViagemMarcada extends Viagem {
  constructor({ semente, trocos, agora }) { super({ semente, trocos, agora }); this.marcada = true; this.fase = ''; this.avancar(agora); }
  avancar(agora) {
    const l = this.trocos; let i = l.findLastIndex((t) => t.ini <= agora), f;
    if (i < 0) { i = 0; f = ['espera', agora, l[0].ini]; }
    else {
      const t = l[i], a = t.ini + CONTAGEM, b = a + Math.round(t.min * 60000), prox = l[i + 1]?.ini ?? t.fim;
      f = agora < a ? ['contagem', t.ini, a] : agora < b ? ['jogo', a, b] : agora < prox ? ['paragem', b, prox] : ['fim', prox, Infinity];
    }
    if (f[0] === this.fase && i === this.seg) return false;
    Object.assign(this, { seg: i, fase: f[0], inicio: f[1], fim: f[2] }); return true;
  }
}
