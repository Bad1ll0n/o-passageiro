import { montar } from './motor.js';
import { JOGOS, Viagem, sortear, gerador } from './viagem.js';
import { LINHAS, estacoes, partidas, horaDe, diaDe } from './horario.js';
import { Jogo, TIQUES } from './jogos.js';
import { NIVEIS, MEDALHAS, nivelDe } from './premios.js';
import { cena, ICONES } from './cena.js';
import { som } from './som.js';

const $ = (id) => document.getElementById(id);
const guardar = { ler(k, d) { try { return JSON.parse(localStorage.getItem('passageiro.' + k)) ?? d; } catch { return d; } }, por(k, v) { try { localStorage.setItem('passageiro.' + k, JSON.stringify(v)); } catch { /* sem armazenamento */ } } };
const BOTS = [{ id: 'b0', nome: 'gaivota' }, { id: 'b1', nome: 'bica_cheia' }, { id: 'b2', nome: 'maré' }], CORES = ['#FFC22E', '#4FD8FF', '#FF6F7D', '#7BE58B', '#C5A6FF', '#FF9A5C'];
const semente = () => Math.floor(Math.random() * 1e9), num = (n) => String(Math.round(n));

let ecra = 'inicio';          // inicio | treino | linha | estacao | partidas | espera | amigos | cais | viagem | passe | mudarPasse | classifica
let modo = null;              // so | treino | rede
let viagem = null, jogo = null, fasePassada = '', pausa = false;
let relogio = 0;              // tempo a solo: pára com a pausa e com o ecrã apagado
let nome = guardar.ler('nome', ''), nv = 0, paragens = 3, recentes = [], avisoInicio = '', conta = 0;
let escolha = guardar.ler('escolha', {}), quantas = 6, painel = { chave: '', l: [] }, avisoComboio = '';
if (!LINHAS[escolha.linha] || !estacoes(escolha.linha).includes(escolha.est)) escolha = {};
let recordes = guardar.ler('recordes', {});
som.ligado = guardar.ler('som', true); som.comMusica = guardar.ler('musica', true);

// ---------- Rede: jogar com amigos ----------
const rede = { canal: null, estado: null, desvio: 0, ligado: false, vista: null, chave: null, pedido: {} };
function chave() {
  // sessionStorage: dois separadores do mesmo navegador são dois jogadores
  try { rede.chave ||= sessionStorage.getItem('passageiro.chave'); } catch { /* sem armazenamento */ }
  if (!rede.chave) { rede.chave = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join(''); try { sessionStorage.setItem('passageiro.chave', rede.chave); } catch { /* sem armazenamento */ } }
  return rede.chave;
}
// Código do passe: identifica o jogador sem email nem palavra-passe. Quem o tiver continua com o mesmo progresso.
const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', codigoPasseOk = (c) => /^[A-HJ-NP-Z2-9]{16}$/.test(c);
let conta_ = guardar.ler('conta', '');
function meuCodigo() { if (!codigoPasseOk(conta_)) { conta_ = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => ALFABETO[b % 32]).join(''); guardar.por('conta', conta_); } return conta_; }
async function enviar(acao, dados = {}) {
  const r = await fetch('/api/' + acao, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chave: chave(), ...dados }), keepalive: acao === 'sair' });
  const d = await r.json().catch(() => ({}));
  if (r.status >= 500) throw new TypeError('servidor em baixo');
  if (!r.ok) throw new Error(d.erro || 'Não consegui ligar ao comboio.');
  return d;
}
// Se a página recarregar a meio, volta sozinha ao comboio.
function aBordo(v) { try { if (v === undefined) return sessionStorage.getItem('passageiro.abordo'); if (v) sessionStorage.setItem('passageiro.abordo', JSON.stringify(rede.pedido)); else sessionStorage.removeItem('passageiro.abordo'); } catch { /* sem armazenamento */ } }
async function ligar() {
  const d = await enviar('entrar', { nome, conta: meuCodigo(), linha: escolha.linha, ...rede.pedido }); rede.jogadas = d.jogadas; if (d.codigo) rede.pedido = { codigo: d.codigo }; aBordo(true);
  rede.canal?.close();
  const c = rede.canal = new EventSource('/api/canal?chave=' + chave());
  c.onmessage = (e) => { if (rede.canal !== c) return; const d = JSON.parse(e.data); if (d.pontos) receberPontos(d.pontos); else if (d.premio) receberPremio(d.premio); else receber(d); };
  c.onerror = () => { if (rede.canal !== c) return; rede.ligado = false; if (c.readyState === 2) setTimeout(() => { if (rede.canal === c) ligar().catch((e) => { if (e instanceof TypeError) return c.onerror(); desligar(); sairViagem(); modo = null; ecra = 'inicio'; avisoInicio = e.message; }); }, 1500); };
}
// Só os pontos que mudaram, para gastar poucos dados móveis.
function receberPontos(l) { const js = rede.estado?.jogadores || []; for (const [id, neste, total] of l) { const j = js.find((x) => x.id === id); if (j) Object.assign(j, { neste, total }); } }
// Prémios de cada troço. Somam-se para o ecrã final da viagem.
let premios = { pontos: 0, medalhas: [] };
try { premios = JSON.parse(sessionStorage.getItem('passageiro.premios')) || premios; } catch { /* sem armazenamento */ }
function guardarPremios(p) { premios = p; try { sessionStorage.setItem('passageiro.premios', JSON.stringify(p)); } catch { /* sem armazenamento */ } }
function receberPremio(p) {
  if (!p) return; premios.pontos += p.pontos; premios.medalhas.push(...p.medalhas);
  const l = p.medalhas.map((k) => 'Medalha: ' + MEDALHAS[k][0]); if (p.nivel !== undefined) { premios.nivel = p.nivel; l.unshift('Subiste a ' + NIVEIS[p.nivel][0]); } guardarPremios(premios);
  l.slice(0, 2).forEach((t, i) => setTimeout(() => { efeito('passagem premio', '', 2400, t); som.subir(); }, i * 2500));
}
// Envia só os toques. O servidor refaz a partida e responde até onde já a tem; o que faltar segue outra vez.
const envio = { n: 0, ate: -1, pontos: -1, voo: false, vez: 0 };
async function mandarJogadas() {
  const g = jogo; if (!g || envio.voo || (envio.n >= g.registo.length && envio.pontos === g.state.ganho && (g.n < g.total || envio.ate >= g.total))) return;
  const l = g.registo.slice(envio.n, envio.n + 3000), tudo = envio.n + l.length === g.registo.length, ate = tudo ? g.n : l.at(-3), pontos = g.state.ganho; envio.voo = true; let espera = 700;
  try { const r = await enviar('jogadas', { seg: g.seg, de: envio.n, ate, l }); if (jogo === g) { envio.n = r.n; envio.ate = r.ate; if (tudo && r.n === g.registo.length && r.ate >= ate) envio.pontos = pontos; } } catch { espera = 1500; }
  envio.voo = false; envio.vez = performance.now() + espera;
}
// Quem espera no cais só ouve. Um pedido de vez em quando evita que o servidor adormeça.
setInterval(() => { if (rede.canal) fetch('/saude').catch(() => {}); }, 240000);
function receber(e) {
  rede.ligado = true; rede.estado = e; rede.desvio = e.agora - Date.now();
  const v = e.viagem;
  if (!v) { if (modo === 'rede') { viagem = null; jogo = null; modo = null; ecra = 'cais'; } else if (ecra === 'inicio') ecra = 'cais'; return; }
  if (v.marcada && v.fase !== 'fim' && (v.fase === 'espera' || v.seg < e.entra)) { sairViagem(); guardarPremios({ pontos: 0, medalhas: [] }); modo = null; ecra = 'espera'; return; }   // ainda no cais
  if (v.fase === 'fim' && rede.vista === v.semente) return;       // já saí do ecrã final desta viagem
  if (v.fase === 'fim' && modo !== 'rede') return;
  modo = 'rede'; ecra = 'viagem';
  viagem = { ...v, troco: v.trocos[v.seg], fim: v.fim ?? Infinity };
}
function desligar() { aBordo(false); rede.canal?.close(); rede.canal = null; rede.estado = null; rede.ligado = false; return enviar('sair').catch(() => ({})); }

// ---------- Viagem ----------
const agora = () => (modo === 'rede' ? Date.now() + rede.desvio : relogio);
function comecarSo() { const s = semente(), t = sortear(s, paragens, recentes); recentes = t.map((x) => x.jogo).concat(recentes).slice(0, 11); modo = 'so'; relogio = 0; viagem = new Viagem({ semente: s, trocos: t, agora: 0, manual: true }); ecra = 'viagem'; }
function treinar(k) { modo = 'treino'; relogio = 0; viagem = new Viagem({ semente: semente(), trocos: [{ jogo: k, nv, min: 3, de: 'Treino', para: 'Nível ' + (nv + 1) }], agora: 0, manual: true }); ecra = 'viagem'; }
function sairViagem() { viagem = null; jogo = null; pausa = false; fasePassada = ''; }
// Adversários simulados, só para a viagem a solo.
function andarBots(f) {
  const v = viagem, al = gerador(v.semente + v.seg * 31);
  BOTS.forEach((b, i) => { const fim = [1000, 740, 500][(i + v.seg) % 3] * (0.9 + 0.2 * al()); v.marcar(b.id, v.seg, fim * Math.floor(f * 30) / 30); });
}
function jogadores() {
  const v = viagem;
  if (modo === 'rede') return rede.estado.jogadores.filter((j) => j.id === rede.estado.eu || !(j.entra > v.seg)).map((j) => { const eu = j.id === rede.estado.eu, g = eu && jogo && jogo.seg === v.seg ? jogo.state.ganho : j.neste; return { ...j, eu, neste: g, total: j.total - j.neste + g, nome: j.nome + (j.ligado || eu ? '' : ' (saiu)') }; });
  return (modo === 'so' ? BOTS : []).concat({ id: 'eu', nome: nome || 'Tu', eu: true }).map((j) => ({ ...j, neste: v.neste(j.id), total: v.total(j.id) }));
}
const ordenar = (l, c) => { const o = [...l].sort((a, b) => b[c] - a[c] || (b.eu ? 1 : 0) - (a.eu ? 1 : 0)); return o.map((x) => ({ ...x, lugar: 1 + o.findIndex((y) => y[c] === x[c]) })); };

function mudouFase() {
  const v = viagem; pausa = false; posto = 0;
  if (v.fase === 'contagem' || v.fase === 'paragem') portas();
  if (v.fase === 'contagem') { jogo = null; if (v.seg === 0) guardarPremios({ pontos: 0, medalhas: [] }); som.partida(); }
  if (v.fase === 'jogo') {
    jogo = new Jogo({ ...v.troco, semente: v.grao ?? v.semente + v.seg * 97 + 1, aoEvento: evento }); jogo.seg = v.seg; Object.assign(envio, { n: 0, ate: -1, pontos: -1, vez: 0 });
    const g = modo === 'rede' && rede.jogadas; if (g && g.seg === v.seg) { calado = true; jogo.repetir(g.l); jogo.ate(g.ate); calado = false; envio.n = jogo.registo.length; } rede.jogadas = null;   // recarregou a página: continua onde estava
  }
  if (v.fase === 'paragem') {
    if (jogo && jogo.seg === v.seg) { calado = true; jogo.ate(jogo.total); calado = false; if (modo === 'rede') mandarJogadas(); else v.marcar('eu', v.seg, jogo.state.ganho); }
    som.paragem(); mostrado = 0;
    if (modo === 'treino' && jogo) { const k = v.troco.jogo + v.troco.nv; if (jogo.state.ganho > (recordes[k] || 0)) { recordes = { ...recordes, [k]: jogo.state.ganho }; guardar.por('recordes', recordes); } v.fase = 'fim'; }
  }
  if (v.fase === 'fim') {
    const eu = ordenar(jogadores(), 'total').find((x) => x.eu);
    if (modo !== 'treino' && eu.total > (recordes.viagem || 0)) { recordes = { ...recordes, viagem: eu.total }; guardar.por('recordes', recordes); }
    if (eu.lugar === 1 && eu.total) { som.vitoria(); confetes(195, 200, 60); }
  }
}

// ---------- Efeitos ----------
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
let posto = 0, vez = 0, mostrado = 0;
// As portas do comboio abrem para o ecrã seguinte.
function portas() { if (calmo.matches) return; [...$('portas').children].forEach((p, i) => p.animate([{ transform: 'none' }, { transform: 'none', offset: 0.35 }, { transform: `translateX(${i ? 101 : -101}%)` }], { duration: 850, easing: 'cubic-bezier(.5, 0, .3, 1)' })); }
// Avisa quando passas alguém ou alguém te passa.
function verPosto(ms) {
  if (ms < vez) return; vez = ms + 400;
  const l = ordenar(jogadores(), 'neste'), i = l.findIndex((x) => x.eu), n = l[i].lugar, antes = posto; if (!l.some((x) => x.neste)) return; posto = n;
  if (!antes || n === antes || jogo.state.t < 5) return;
  const outro = n < antes ? l[i + 1] : l[i - 1]; if (!outro) return;
  $('efeitos').querySelectorAll('.passagem').forEach((e) => e.remove());
  efeito('passagem' + (n < antes ? '' : ' ma'), '', 1700, n < antes ? (n === 1 ? 'Estás em primeiro!' : 'Passaste ' + outro.nome) : outro.nome + ' passou-te'); if (n < antes) som.passar(); vez = ms + 2500;
}
let calado = false;
function evento(tipo, v, subiu) {
  if (calado) return;
  if (tipo === 'toque') return som.toque();
  if (tipo === 'certo') { if (subiu) { som.subir(); confetes(250, 75, 14); } else som.certo(jogo.mult()); saltar('+' + v); return; }
  som.errado(); navigator.vibrate?.(60);
  const m = document.querySelector('.mesa'); if (m) { m.animate?.([{ transform: 'none' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-4px)' }, { transform: 'none' }], calmo.matches ? 0 : 280); }
}
function efeito(classe, estilo, ms, txt = '') { const e = document.createElement('div'); e.className = classe; e.style.cssText = estilo; e.textContent = txt; $('efeitos').append(e); setTimeout(() => e.remove(), ms); }
function saltar(txt) { if ($('efeitos').childElementCount < 40) efeito('salto', 'right:22px;top:128px', 800, txt); }
function confetes(x, y, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = 60 + Math.random() * (n > 20 ? 260 : 90), d = 0.6 + Math.random() * (n > 20 ? 1.6 : 0.3); efeito('confete', `left:${x}px;top:${y}px;background:${CORES[i % 6]};--x:${Math.cos(a) * r}px;--y:${Math.sin(a) * r + r * 0.7}px;--r:${Math.random() * 900}deg;--d:${d}s`, d * 1000); } }

// ---------- Salas de amigos ----------
let codigo = '', avisoAmigos = '', copiado = 0;
async function entrarSala(p) { rede.pedido = p; avisoAmigos = 'A entrar…'; try { await ligar(); avisoAmigos = ''; if (ecra === 'amigos') ecra = 'cais'; } catch (e) { avisoAmigos = e instanceof TypeError ? SEM_SERVIDOR : e.message; } }
// Aberto no próprio computador, o convite leva o endereço da rede de casa.
const convite = () => (['localhost', '127.0.0.1'].includes(location.hostname) && rede.estado?.enderecos?.[0] || location.origin) + '/?sala=' + rede.estado.codigo;

// ---------- Apanhar o comboio ----------
const SEM_SERVIDOR = 'Não consigo ligar ao jogo. Verifica a ligação e tenta outra vez.', PONTAS = { cascais: ['Cais do Sodré', 'Cascais'], sintra: ['Lisboa', 'Sintra'], azambuja: ['Lisboa', 'Azambuja'] };
async function apanhar(id) { rede.pedido = { comboio: id, est: escolha.est }; avisoComboio = 'A entrar no comboio…'; try { await ligar(); avisoComboio = ''; } catch (e) { avisoComboio = e instanceof TypeError ? SEM_SERVIDOR : e.message; } }
const hms = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), d = (n) => String(n).padStart(2, '0'); return (h ? h + ':' + d(Math.floor(s / 60) % 60) : Math.floor(s / 60)) + ':' + d(s % 60); };
const quando = (p, t) => { const m = Math.ceil((p.parte - t) / 60000); return p.andar ? 'Já a andar' : m < 60 ? 'em ' + m + ' min' : diaDe(p.parte) !== diaDe(t) ? 'amanhã' : 'em ' + Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0'); };
function vistaComboios(e) {
  if (ecra === 'linha') return Object.assign(e, { linhas: Object.entries(LINHAS).map(([k, l]) => ({ ...l, tocar: () => { escolha = { linha: k }; ecra = 'estacao'; } })) });
  const l = LINHAS[escolha.linha]; Object.assign(e, { cor: l?.cor, linhaNome: l?.nome, estNome: escolha.est, avisoComboio });
  if (ecra === 'estacao') return Object.assign(e, { paragensLinha: estacoes(escolha.linha).map((nome) => ({ nome, cl: nome === escolha.est ? 'ativo' : '', tocar: () => { escolha = { ...escolha, est: nome, sentido: undefined }; guardar.por('escolha', escolha); quantas = 6; avisoComboio = ''; ecra = 'partidas'; } })) });
  if (ecra === 'partidas') {
    const t = Date.now(), k = [escolha.linha, escolha.est, Math.floor(t / 5000)].join();
    if (painel.chave !== k) painel = { chave: k, l: partidas(escolha.linha, escolha.est, t) };
    const ha = [0, 1].map((s) => painel.l.some((p) => p.sentido === s)), s = ha[escolha.sentido] ? escolha.sentido : ha[1] ? 1 : 0, todos = painel.l.filter((p) => p.sentido === s);
    // Dos que já partiram, só os três mais recentes: ainda dá para entrar a meio.
    const lista = todos.filter((p) => p.andar).slice(-3).concat(todos.filter((p) => !p.andar)), [a, b] = PONTAS[escolha.linha];
    return Object.assign(e, { doisSentidos: ha[0] && ha[1], sent0: 'Para ' + a, sent1: 'Para ' + b, s0: s ? '' : 'ativo', s1: s ? 'ativo' : '', haMais: lista.length > quantas, semComboios: !lista.length, lista: lista.slice(0, quantas).map((p) => ({ hora: horaDe(p.parte), destino: p.destino, sub: p.paragens + (p.paragens === 1 ? ' paragem, ' : ' paragens, ') + Math.round((p.fim - p.parte) / 60000) + ' min', quando: quando(p, t), cl: p.andar ? 'andar' : '', tocar: () => { escolha = { ...escolha, sentido: s }; guardar.por('escolha', escolha); apanhar(p.id); } })) });
  }
  const r = rede.estado, v = r.viagem, t = Date.now() + rede.desvio, prox = v.trocos[r.entra], eu = r.jogadores.find((j) => j.id === r.eu), cor = Object.values(LINHAS)[0].cor;
  return Object.assign(e, { cor: l?.cor || cor, estNome: eu.est, destino: r.info.destino, partida: horaDe(r.partida), falta: hms(prox.ini - t), faltaTxt: t < r.partida ? 'O comboio parte daqui a' : 'O próximo jogo começa daqui a', primeiro: JOGOS[prox.jogo].nome, quantos: r.jogadores.length === 1 ? 'Para já, só tu nesta carruagem' : r.jogadores.length + ' passageiros na carruagem ' + r.carruagem, gente: r.jogadores.slice(0, 8).map((j, i) => ({ nome: j.nome, letra: j.nome[0].toUpperCase(), titulo: NIVEIS[j.nivel || 0][0], cor: CORES[i % 6], cl: j.id === r.eu ? 'eu' : '', sub: j.id === r.eu ? 'Tu' : v.fase !== 'espera' && j.entra <= v.seg ? 'A bordo' : 'Entra em ' + j.est })) });
}

// ---------- Passe e classificações ----------
let passe = {}, tabelaL = {}, linhaTabela = escolha.linha || 'cascais', verCodigo = false, codigoNovo = '', avisoPasse = '', aApagar = false;
async function abrirPasse() { ecra = 'passe'; passe = { aviso: 'A abrir o passe…' }; try { passe = await enviar('passe', { conta: meuCodigo() }); } catch (e) { passe = { aviso: e instanceof TypeError ? SEM_SERVIDOR : e.message }; } }
async function abrirTabela(l) { linhaTabela = l; ecra = 'classifica'; tabelaL = { aviso: 'A abrir a classificação…' }; let t; try { t = await enviar('classificacao', { linha: l, conta: meuCodigo() }); } catch (e) { t = { aviso: e instanceof TypeError ? SEM_SERVIDOR : e.message }; } if (linhaTabela === l) tabelaL = t; }
const comPontos = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ' '), emGrupos = (c) => c.replace(/(.{4})(?=.)/g, '$1 ');
function vistaPasse(e) {
  if (ecra === 'mudarPasse') return Object.assign(e, { verCodigo, codigoMeu: verCodigo ? emGrupos(meuCodigo()) : '', avisoPasse, codigoTxt: verCodigo ? 'Copiar o código' : 'Mostrar o código', codigoNovo, apagarTxt: aApagar ? 'Apagar mesmo, não dá para voltar atrás' : 'Apagar o meu progresso' });
  if (ecra === 'classifica') {
    const t = tabelaL, f = (x) => ({ lugar: x.lugar, nome: x.nome, p: comPontos(x.p), cl: x.eu ? 'eu' : '' }), l = (t.lista || []).map(f), fora = t.eu && !t.lista.some((x) => x.eu);
    return Object.assign(e, { linhasT: Object.entries(LINHAS).map(([k, x]) => ({ nome: x.nome, cl: k === linhaTabela ? 'ativo' : '', tocar: () => abrirTabela(k) })), cor: LINHAS[linhaTabela].cor, avisoTabela: t.aviso || (t.lista && !l.length ? 'Ainda ninguém pontuou esta semana. Apanha um comboio e fica em primeiro.' : ''), top: l, fora, eu: fora ? f(t.eu) : null, passada: t.passada?.length ? 'Semana passada: ' + t.passada.map((x) => x.lugar + '. ' + x.nome).join('   ') : '', notaT: t.lista ? 'Recomeça na segunda-feira. Contam os comboios desta linha.' : '', semGuardar: t.guarda === false });
  }
  if (passe.x === undefined) return Object.assign(e, { avisoPasse: passe.aviso });
  const n = nivelDe(passe.x), de = NIVEIS[n][1], a = NIVEIS[n + 1]?.[1];
  return Object.assign(e, { temPasse: true, nomePasse: nome || 'Passageiro', nivelNome: NIVEIS[n][0], nivelN: n + 1, encher: a ? ((passe.x - de) / (a - de) * 100).toFixed(1) + '%' : '100%', faltaNivel: a ? 'Faltam ' + comPontos(a - passe.x) + ' pontos para ' + NIVEIS[n + 1][0] : 'Chegaste ao nível mais alto', numeros: [[comPontos(passe.x), 'pontos'], [passe.t, passe.t === 1 ? 'troço' : 'troços'], [passe.v, passe.v === 1 ? 'vitória' : 'vitórias'], [passe.d, passe.d === 1 ? 'dia' : 'dias']].map(([v, t]) => ({ v, t })), quantasM: passe.md.length + ' de ' + Object.keys(MEDALHAS).length, medalhas: Object.entries(MEDALHAS).map(([k, m]) => ({ nome: m[0], como: m[1], d: m[2], cl: passe.md.includes(k) ? 'ganha' : '' })), semGuardar: passe.guarda === false });
}

// ---------- O que cada ecrã mostra ----------
const acoes = {
  mudarSom() { som.ligado = !som.ligado; guardar.por('som', som.ligado); som.toque(); },
  mudarMusica() { som.comMusica = !som.comMusica; guardar.por('musica', som.comMusica); },
  mudarNome(e) { nome = e.target.value.trim(); guardar.por('nome', nome); },
  jogarSo() { avisoInicio = ''; comecarSo(); },
  verPasse() { return abrirPasse(); }, verTabela() { return abrirTabela(linhaTabela); },
  abrirMudar() { verCodigo = aApagar = false; codigoNovo = avisoPasse = ''; ecra = 'mudarPasse'; },
  async copiarCodigo() { if (!verCodigo) { verCodigo = true; return; } try { await navigator.clipboard.writeText(emGrupos(meuCodigo())); avisoPasse = 'Código copiado. Guarda-o num sítio só teu.'; } catch { avisoPasse = 'Não consegui copiar. Escreve o código num papel.'; } },
  escreverPasse(e) { codigoNovo = e.target.value = emGrupos(e.target.value.toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g, '').slice(0, 16)); },
  async usarPasse() {
    const c = codigoNovo.replaceAll(' ', ''); if (!codigoPasseOk(c)) { avisoPasse = 'O código tem 16 letras e números.'; return; }
    try { const p = await enviar('passe', { conta: c }); if (!p.t) { avisoPasse = 'Não há progresso guardado com esse código.'; return; } conta_ = c; guardar.por('conta', c); passe = p; ecra = 'passe'; } catch (e) { avisoPasse = e instanceof TypeError ? SEM_SERVIDOR : e.message; }
  },
  async apagarPasse() {
    if (!aApagar) { aApagar = true; return; }
    try { await enviar('apagar', { conta: meuCodigo() }); conta_ = ''; meuCodigo(); verCodigo = aApagar = false; avisoPasse = 'O teu progresso foi apagado.'; } catch (e) { avisoPasse = e instanceof TypeError ? SEM_SERVIDOR : e.message; }
  },
  abrirTreino() { avisoInicio = ''; ecra = 'treino'; },
  abrirAmigos() { avisoInicio = avisoAmigos = ''; ecra = 'amigos'; },
  criarSala() { return entrarSala({}); },
  entrarCodigo() { if (codigo.length === 5) return entrarSala({ codigo }); avisoAmigos = 'O código tem 5 letras.'; },
  mudarCodigo(e) { codigo = e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5); },
  async partilhar() {
    const url = convite(), texto = 'Joga O Passageiro comigo. Sala ' + rede.estado.codigo + '.';
    try { if (navigator.share) await navigator.share({ title: 'O Passageiro', text: texto, url }); else { await navigator.clipboard.writeText(texto + ' ' + url); copiado = performance.now() + 2500; } } catch { /* cancelou */ }
  },
  abrirComboios() { avisoInicio = avisoComboio = ''; quantas = 6; ecra = escolha.est ? 'partidas' : 'linha'; },
  mudarLinha() { ecra = 'linha'; }, mudarEstacao() { ecra = 'estacao'; }, irInicio() { ecra = 'inicio'; }, maisTarde() { quantas += 6; },
  sentido0() { escolha = { ...escolha, sentido: 0 }; quantas = 6; }, sentido1() { escolha = { ...escolha, sentido: 1 }; quantas = 6; },
  sairCais() { desligar(); ecra = 'partidas'; },
  // Sair do comboio numa paragem: fica com a classificação desse momento.
  async desembarcar() { const estado = rede.estado, v = { ...viagem, fase: 'fim', fim: Infinity, saida: true }; await mandarJogadas(); desligar().then((d) => receberPremio(d.premio)); rede.estado = estado; viagem = v; },
  nivel1() { nv = 0; }, nivel2() { nv = 1; }, curta() { paragens = 3; }, longa() { paragens = 7; },
  async partir() { try { await enviar('partir', { paragens }); } catch { rede.ligado = false; } },
  saltar() { pausa = false; viagem.saltar(relogio); },
  abrirPausa() { pausa = true; }, fecharPausa() { pausa = false; },
  outraVez() { if (viagem.marcada) { if (rede.canal) desligar(); sairViagem(); modo = null; quantas = 6; ecra = 'partidas'; } else if (modo === 'rede') { rede.vista = viagem.semente; sairViagem(); modo = null; ecra = 'cais'; } else if (modo === 'treino') { const k = viagem.troco.jogo; sairViagem(); treinar(k); } else { sairViagem(); comecarSo(); } },
  voltar() { const treino = modo === 'treino'; if (rede.canal) desligar(); sairViagem(); modo = null; ecra = treino ? 'treino' : 'inicio'; }
};
function vista() {
  const e = { ...acoes, [ecra]: true, somTxt: som.ligado ? 'Som ligado' : 'Som desligado', musicaTxt: som.comMusica ? 'Música ligada' : 'Música desligada', somRotulo: som.ligado ? 'Desligar o som' : 'Ligar o som', semLigacao: !!rede.canal && !rede.ligado && !!rede.estado };
  if (ecra === 'inicio') return Object.assign(e, { recorde: recordes.viagem, nomeInicial: nome, avisoInicio });
  if (ecra === 'treino') return Object.assign(e, { nvCl1: nv ? '' : 'ativo', nvCl2: nv ? 'ativo' : '', cartas: Object.entries(JOGOS).map(([k, q]) => ({ nome: q.nome, cor: q.cor, icone: ICONES[k], sub: recordes[k + nv] ? 'Recorde ' + recordes[k + nv] : q.treina, tocar: () => treinar(k) })) });
  if (['linha', 'estacao', 'partidas', 'espera'].includes(ecra)) return vistaComboios(e);
  if (['passe', 'mudarPasse', 'classifica'].includes(ecra)) return vistaPasse(e);
  if (ecra === 'amigos') return Object.assign(e, { codigoInicial: codigo, nomeInicial: nome, avisoAmigos });
  if (ecra === 'cais') {
    const r = rede.estado, l = r?.jogadores || [];
    return Object.assign(e, { codigo: r?.codigo || '', endereco: r?.codigo ? convite().replace(/^https?:\/\//, '').replace(/\/\?.*/, '') : '', partilharTxt: performance.now() < copiado ? 'Convite copiado' : 'Convidar amigos', quantos: l.length, gente: l.map((j, i) => ({ nome: j.nome, letra: j.nome[0].toUpperCase(), titulo: NIVEIS[j.nivel || 0][0], cor: CORES[i % 6], cl: j.id === r.eu ? 'eu' : '', sub: j.id === r.eu ? 'Tu' : j.ligado ? 'Pronto' : 'Sem ligação' })), curtaCl: paragens === 3 ? 'ativo' : '', longaCl: paragens === 7 ? 'ativo' : '', avisoCais: l.length < 2 ? 'Podes partir já, ou esperar por mais alguém.' : 'Quem carregar em Partir começa para todos.' });
  }
  const v = viagem, t = v.troco, q = JOGOS[t.jogo], ult = v.seg + 1 === v.trocos.length, so = modo !== 'rede';
  Object.assign(e, { viagem: false, [v.fase]: true, pausa, cor: q.cor, nome: q.nome, icone: ICONES[t.jogo], como: q.como, de: t.de, para: t.para, temTroco: modo !== 'treino', nivel: 'Nível ' + (t.nv + 1), minutos: Math.round(t.min), podeSair: v.marcada && !ult && !t.meio, segTxt: modo === 'treino' ? 'Treino' : 'Troço ' + (v.seg + 1) + ' de ' + v.trocos.length, podeSaltar: so, conta: Math.max(1, Math.ceil((v.fim - agora()) / 1000)), pausaTitulo: so ? 'Em pausa' : 'O jogo continua', pausaTxt: so ? 'O comboio espera por ti.' : 'Os outros não param. Se saíres, perdes os pontos desta viagem.' });
  if (v.fase === 'jogo' && jogo) {
    const s = jogo.state, rs = Math.max(0, Math.ceil(jogo.dur - s.t)), m = jogo.mult(), l = ordenar(jogadores(), 'neste'), eu = l.findIndex((x) => x.eu), mostra = l.length > 4 && eu > 3 ? l.slice(0, 3).concat(l[eu]) : l.slice(0, 4);
    Object.assign(e, { ver: { [t.jogo]: true }, j: jogo.vista(), mesaCl: jogo.parado ? 'preso' : '', msg: s.msg, corMsg: s.corMsg, ganho: s.ganho, falta: Math.floor(rs / 60) + ':' + String(rs % 60).padStart(2, '0'), relogioCl: rs <= 10 ? 'acabar' : '', feito: (s.t / jogo.dur * 100).toFixed(1) + '%', mult: m, comboCl: m === 5 ? 'max' : '', fogo: m === 5 ? 'fogo' : '', comboEncher: m === 5 ? '100%' : (s.serie % jogo.passo) / jogo.passo * 100 + '%', temViva: l.length > 1, viva: mostra.map((x) => ({ lugar: x.lugar, nome: x.nome, v: num(x.neste), cl: x.eu ? 'eu' : '' })) });
  }
  if (v.fase === 'paragem') {
    const l = jogadores(), aqui = ordenar(l, 'neste').find((x) => x.eu), prox = v.trocos[v.seg + 1];
    Object.assign(e, { paragemSub: v.marcada ? (t.meio ? 'A caminho de' : 'A chegar a') : 'Chegada a', veredicto: l.length < 2 ? 'Neste troço fizeste' : !l.some((x) => x.neste) ? 'Ninguém pontuou neste troço' : aqui.lugar === 1 ? (l.filter((x) => x.neste === aqui.neste).length > 1 ? 'Empataste este troço' : 'Ganhaste este troço') : 'Ficaste em ' + aqui.lugar + '.º neste troço', ganho: num(mostrado += (aqui.neste - mostrado) * (calmo.matches || Math.abs(aqui.neste - mostrado) < 1 ? 1 : 0.07)), tabela: ordenar(l, 'total').map((x, i) => ({ i, lugar: x.lugar, nome: x.nome, neste: num(x.neste), total: num(x.total), cl: x.eu ? 'eu' : '' })), notaTabela: modo === 'so' ? 'Adversários simulados. Conta o total da viagem.' : 'Conta o total da viagem.', seguinteTxt: ult ? 'Ver quem ganhou' : (so ? 'Seguinte: ' : 'Segue-se ') + JOGOS[prox.jogo].nome, esperar: !so });
  }
  if (v.fase === 'fim') {
    const l = ordenar(jogadores(), 'total').map((x) => ({ ...x, total: num(x.total) })), eu = l.find((x) => x.eu), tr = modo === 'treino';
    Object.assign(e, { premioTxt: modo === 'rede' && premios.pontos ? '+' + comPontos(premios.pontos) + ' pontos no passe' + (premios.nivel !== undefined ? '. Subiste a ' + NIVEIS[premios.nivel][0] : '') : '', ganhas: modo === 'rede' ? premios.medalhas.map((k) => ({ nome: MEDALHAS[k][0], d: MEDALHAS[k][2] })) : [], fimSub: tr ? q.nome + ', nível ' + (t.nv + 1) : (v.saida ? 'Saíste em ' : 'Fim da viagem em ') + t.para, fimTitulo: tr ? eu.total + ' pontos' : l.length < 2 ? eu.total + ' pontos' : !l.some((x) => +x.total) ? 'Ninguém pontuou' : eu.lugar === 1 ? (l.filter((x) => x.lugar === 1).length > 1 ? 'Empate no topo' : 'Ganhaste a viagem') : 'Ficaste em ' + eu.lugar + '.º', podio: l.length > 1 ? l.slice(0, 3).map((x, i) => ({ ...x, cl: 'p' + (i + 1) + (x.eu ? ' eu' : '') })) : null, restantes: l.length > 1 ? l.slice(3).map((x) => ({ ...x, cl: x.eu ? 'eu' : '' })) : [], fimNota: tr ? 'O teu recorde: ' + (recordes[t.jogo + t.nv] || 0) : modo === 'so' ? 'Adversários simulados.' : v.saida && l.length > 1 ? 'Os outros seguem viagem.' : '', outraTxt: v.marcada ? 'Outro comboio' : tr ? 'Jogar outra vez' : so ? 'Outra viagem' : 'Voltar ao cais', sairTxt: tr ? 'Outros jogos' : 'Sair' });
  }
  return e;
}

// ---------- Ciclo ----------
let antes = performance.now();
function ciclo(ms) {
  requestAnimationFrame(ciclo);
  const dt = Math.min(0.25, Math.max(0, (ms - antes) / 1000)); antes = ms;
  const so = modo !== 'rede';
  if (viagem) {
    if (so && !pausa) { relogio += dt * 1000; viagem.avancar(relogio); }
    const f = viagem.semente + '/' + viagem.seg + '/' + viagem.fase;
    if (f !== fasePassada) { mudouFase(); fasePassada = viagem.semente + '/' + viagem.seg + '/' + viagem.fase; }
    if (viagem.fase === 'contagem') { const c = Math.ceil((viagem.fim - agora()) / 1000); if (c !== conta && c <= 3 && c > 0) som.conta(); conta = c; }
    if (viagem.fase === 'jogo' && jogo && !(so && pausa)) {
      const alvo = Math.floor((agora() - viagem.inicio) / 1000 * TIQUES);
      calado = alvo - jogo.n > TIQUES / 2;                          // a apanhar o tempo perdido, sem sons
      jogo.ate(alvo);
      calado = false; verPosto(ms);
      const rs = Math.ceil(jogo.dur - jogo.state.t); if (rs !== conta && rs <= 5 && rs > 0) som.conta(); conta = rs;
      if (modo === 'so') andarBots(jogo.state.t / jogo.dur);
      if (so) viagem.marcar('eu', viagem.seg, jogo.state.ganho);
    }
    if (!so && jogo && ms > envio.vez && ['jogo', 'paragem'].includes(viagem.fase)) mandarJogadas();
  }
  som.musica(!viagem ? 1 : viagem.fase !== 'jogo' ? 1 : viagem.troco.jogo === 'ritmo' || (so && pausa) ? 0 : jogo && jogo.dur - jogo.state.t < 30 ? 3 : 2);
  document.body.classList.toggle('a-jogar', !!viagem && viagem.fase === 'jogo');
  desenhar(vista());
}
function medir() {
  const m = $('moldura'), c = getComputedStyle(m), l = parseFloat(c.paddingLeft), t = parseFloat(c.paddingTop), w = m.clientWidth - l - parseFloat(c.paddingRight), h = m.clientHeight - t - parseFloat(c.paddingBottom);
  const e = Math.min(w / 390, h / 730, 1.35), p = $('palco'), alto = Math.min(h / e, 900);
  p.style.cssText = `height:${alto}px;left:${l + (w - 390 * e) / 2}px;top:${t + (h - alto * e) / 2}px;transform:scale(${e})`;
  $('cena').style.setProperty('--chao', innerHeight - (t + (h + alto * e) / 2) + 232 * e + 'px'); // o comboio passa por cima dos botões
}
const desenhar = montar($('ecras'), $('app'));
$('cena').innerHTML = cena();
medir(); addEventListener('resize', medir);
addEventListener('pointerdown', () => som.acordar()); addEventListener('click', () => som.acordar());
document.addEventListener('visibilitychange', () => som.dormir(document.hidden));
addEventListener('contextmenu', (e) => { if (e.target.localName !== 'input') e.preventDefault(); });
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && viagem?.fase === 'jogo') pausa = !pausa;
  if (!e.repeat && !pausa && viagem?.fase === 'jogo' && viagem.troco.jogo === 'via' && ['ArrowLeft', 'ArrowRight'].includes(e.key)) { e.preventDefault(); jogo.fazer(0, Math.max(0, Math.min(2, jogo.state.y.f + (e.key === 'ArrowLeft' ? -1 : 1)))); }
  const f = ['ArrowLeft', 'ArrowDown', 'ArrowRight'].indexOf(e.key);
  if (f >= 0 && !e.repeat && !pausa && viagem?.fase === 'jogo' && viagem.troco.jogo === 'ritmo') { e.preventDefault(); jogo.fazer(0, f); }
});
requestAnimationFrame(ciclo);
{ let p = null; try { p = JSON.parse(aBordo()); } catch { /* nada guardado */ }
  const c = new URLSearchParams(location.search).get('sala');   // convite
  if (c) { history.replaceState(null, '', location.pathname); if (/^[A-Za-z]{5}$/.test(c) && p?.codigo !== c.toUpperCase()) { p = null; aBordo(false); codigo = c.toUpperCase(); ecra = 'amigos'; } }
  if (p?.comboio || p?.codigo) { rede.pedido = p; ligar().catch((e) => { aBordo(false); avisoInicio = e instanceof TypeError ? SEM_SERVIDOR : e.message; }); } }
