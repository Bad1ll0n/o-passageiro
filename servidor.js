// Servidor do O Passageiro. Sem dependências: node servidor.js
// Em casa mostra os endereços da rede. Na internet (ONLINE=1 ou alojado no Render) fica atrás do HTTPS do alojamento.
import http from 'node:http';
import { createHash, createHmac, randomInt } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { Viagem, ViagemMarcada, sortear } from './publico/viagem.js';
import { LINHAS, comboio, linhasDe, trocosDe, semente as sementeDe } from './publico/horario.js';
import { Jogo, TIQUES } from './publico/jogos.js';
import { nivelDe } from './publico/premios.js';
import { abrirDados } from './dados.js';
import { Progresso } from './progresso.js';

const PORTA = Number(process.env.PORT) || 4173, ONLINE = !!(process.env.ONLINE || process.env.RENDER);
const AQUI = path.dirname(fileURLToPath(import.meta.url)), RAIZ = path.join(AQUI, 'publico');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const MAX_CARRUAGEM = 50, MAX_JOGADORES = Number(process.env.MAX_JOGADORES) || 2000, MAX_SALAS = 3000;
const AUSENTE = 120000, SALA_VAZIA = 600000;   // tempo para ir a outra aplicação partilhar o código e voltar

// ---------- Progresso ----------
const progresso = new Progresso(await abrirDados({ ligacao: process.env.DATABASE_URL, ficheiro: process.env.DADOS || (ONLINE ? null : path.join(AQUI, 'dados', 'progresso.json')) }));
const SEGREDO = await progresso.segredo();
// A semente de cada jogo só se conhece quando ele começa: ninguém o pode treinar antes.
const grao = (s, seg) => createHmac('sha256', SEGREDO).update((s.comboio || s.id + '/' + s.viagem.semente) + '/' + seg).digest().readUInt32BE(0) % 1e9;

// ---------- Salas e jogadores ----------
// Uma sala é uma carruagem de um comboio do horário ou uma sala de amigos com código.
const jogadores = new Map(); // chave secreta -> { id, nome, sala, entra, est, partida, canal, visto, conta, linha, partidaJogo }
const salas = new Map();     // id -> { id, comboio, codigo, carruagem, viagem, info, gente (chaves), sairam, recentes, mudou, vazia }
let proximo = 1;
const nova = (id, dados) => { const s = { id, viagem: null, info: null, gente: new Set(), sairam: [], recentes: [], mudou: new Set(), vazia: 0, ...dados }; salas.set(id, s); return s; };
const cheia = (s) => s.gente.size >= MAX_CARRUAGEM;
// Comboio cheio: abre outra carruagem, com os mesmos jogos.
function carruagem(id) {
  const c = comboio(id), agora = Date.now(); if (!c || c.fim <= agora || c.inicio - agora > 24 * 3600000) return null;
  for (let n = 1; ; n++) {
    const s = salas.get(id + '/' + n); if (s && cheia(s)) continue;
    return s || nova(id + '/' + n, { comboio: id, carruagem: n, info: c, viagem: new ViagemMarcada({ semente: sementeDe(id), trocos: trocosDe(c), agora }) });
  }
}
const LETRAS = 'BCDFGHJKLMNPQRSTVXZ';         // sem vogais, para não sair nenhuma palavra
function salaAmigos() { let k; do k = Array.from({ length: 5 }, () => LETRAS[randomInt(LETRAS.length)]).join(''); while (salas.has(k)); return nova(k, { codigo: k }); }
const daSala = (s) => [...s.gente].map((k) => jogadores.get(k));
function tirar(k, saiu) {
  const j = jogadores.get(k); if (!j) return; const s = salas.get(j.sala), p = s.viagem?.fase === 'paragem' ? premiar(s, j, s.viagem.seg, s.viagem.inicio) : null;
  jogadores.delete(k); s.gente.delete(k);
  if (saiu && s.viagem?.marcada && s.viagem.total(j.id) && s.sairam.length < 100) s.sairam.push({ id: j.id, nome: j.nome, est: j.est, entra: j.entra, nivel: nivelJ(j) });
  return p;
}
const nivelJ = (j) => (j.conta ? nivelDe(j.conta.d.x) : 0);

// ---------- Pontos ----------
// O servidor joga a mesma partida, com os toques que o telemóvel envia, e só acredita no seu resultado.
function jogada(s, j, c) {
  const v = s.viagem; if (!v || c.seg !== v.seg || c.seg < j.entra || !['jogo', 'paragem'].includes(v.fase)) return null;
  if (!Array.isArray(c.l) || c.l.length % 3 || !Number.isInteger(c.de) || !Number.isInteger(c.ate)) return null;
  let p = j.partidaJogo; if (p?.viagem !== v || p.seg !== v.seg) p = j.partidaJogo = { viagem: v, seg: v.seg, jogo: new Jogo({ ...v.troco, semente: grao(s, v.seg) }), pago: false };
  const g = p.jogo, max = v.fase === 'paragem' ? g.total : Math.floor((Date.now() - v.inicio + 1500) / 1000 * TIQUES), ja = g.registo.length;   // ninguém joga no futuro
  if (c.de <= ja && c.de >= 0) {
    if (g.repetir(c.l.slice(ja - c.de), max) && c.ate <= max) g.ate(c.ate);
    if (g.state.ganho !== v.neste(j.id) && v.marcar(j.id, v.seg, g.state.ganho)) s.mudou.add(j.id);
  }
  return { n: g.registo.length, ate: g.n };
}
function premiar(s, j, seg, fim) {
  const p = j.partidaJogo; if (!j.conta || p?.viagem !== s.viagem || p.seg !== seg || p.pago) return null; p.pago = true;
  const v = s.viagem, meus = v.pontos[j.id]?.[seg] || 0, outros = Object.entries(v.pontos).filter(([id]) => +id !== j.id).map(([, l]) => l[seg] || 0);
  return progresso.creditar(j.conta, { pontos: meus, jogo: v.trocos[seg].jogo, linha: s.comboio ? j.linha : null, venceu: outros.some((x) => x > 0) && meus > Math.max(...outros), combo: p.jogo.maior, ini: fim - Math.round(p.jogo.dur * 1000), fim, nome: j.nome });
}
// Fecha um troço: entrega os prémios a quem o jogou.
function fechar(s, seg, fim) { for (const j of daSala(s)) { const p = premiar(s, j, seg, fim); if (p) escrever(j, `data: ${JSON.stringify({ premio: p })}\n\n`); } }

let casa = [], casaEm = 0;
function enderecos() {
  if (ONLINE) return undefined;
  if (Date.now() - casaEm > 10000) {
    casaEm = Date.now();
    casa = Object.entries(networkInterfaces())
      .flatMap(([nome, l]) => l.filter((i) => i.family === 'IPv4' && !i.internal && !i.address.startsWith('169.254.')).map((i) => ({ virtual: /vethernet|wsl|virtual|docker|vpn|tailscale/i.test(nome), url: `http://${i.address}:${PORTA}` })))
      .filter((x, _, l) => !x.virtual || l.every((y) => y.virtual)).map((x) => x.url);
  }
  return casa;
}

// ---------- Mensagens ----------
function escrever(j, txt) { if (!j.canal) return; if (j.canal.writableLength > 262144) j.canal.destroy(); else j.canal.write(txt); }
// Retrato completo: quando alguém entra ou sai, ou a viagem muda de fase.
function difundir(s) {
  s.mudou.clear();
  const v = s.viagem, linha = (j, ligado) => ({ id: j.id, nome: j.nome, est: j.est, entra: j.entra, ligado, nivel: j.nivel ?? nivelJ(j), neste: v ? v.neste(j.id) : 0, total: v ? v.total(j.id) : 0 });
  const r = JSON.stringify({
    agora: Date.now(), codigo: s.codigo, carruagem: s.carruagem, info: s.info && { origem: s.info.origem, destino: s.info.destino }, enderecos: s.codigo ? enderecos() : undefined,
    jogadores: daSala(s).map((j) => linha(j, !!j.canal)).concat(s.sairam.map((j) => linha(j, false))),
    viagem: v && { marcada: !!v.marcada, semente: v.semente, trocos: v.trocos, seg: v.seg, fase: v.fase, inicio: v.inicio, fim: v.fase === 'fim' ? null : v.fim, grao: v.fase === 'jogo' ? grao(s, v.seg) : undefined }
  }).slice(0, -1);
  for (const j of daSala(s)) escrever(j, `data: ${r},"eu":${j.id},"entra":${j.entra},"partida":${j.partida}}\n\n`);
}
// Durante o jogo segue só quem mudou de pontos: [[id, neste troço, total], …]
function difundirPontos(s) {
  const v = s.viagem; if (!v) return s.mudou.clear();
  const t = `data: ${JSON.stringify({ pontos: [...s.mudou].map((id) => [id, v.neste(id), v.total(id)]) })}\n\n`; s.mudou.clear();
  for (const j of daSala(s)) escrever(j, t);
}

setInterval(() => {
  const agora = Date.now();
  for (const s of salas.values()) {
    const v = s.viagem, era = v && { seg: v.seg, fase: v.fase, inicio: v.inicio, fim: v.fim }; let mudou = v ? v.avancar(agora) : false;
    if (mudou && (era.seg !== v.seg || v.fase === 'fim') && ['jogo', 'paragem'].includes(era.fase)) fechar(s, era.seg, era.fase === 'jogo' ? era.fim : era.inicio);
    // Quem perde a ligação antes de partir ou depois de chegar sai da lista. Durante a viagem guarda o lugar.
    if (!v || v.fase === 'fim' || v.fase === 'espera') for (const k of [...s.gente]) { const j = jogadores.get(k); if (!j.canal && agora - j.visto > AUSENTE) { tirar(k); mudou = true; } }
    if (daSala(s).some((j) => j.canal)) s.vazia = 0;
    else {
      s.vazia ||= agora;
      const vazia = agora - s.vazia;
      if (v?.marcada ? !s.gente.size && v.fase !== 'jogo' && v.fase !== 'contagem' && v.fase !== 'paragem' : vazia > SALA_VAZIA) { for (const k of [...s.gente]) tirar(k); salas.delete(s.id); continue; }
    }
    if (mudou) difundir(s);
  }
}, 100);
setInterval(() => { for (const s of salas.values()) if (s.mudou.size) difundirPontos(s); }, 700);
setInterval(() => { for (const j of jogadores.values()) escrever(j, ': vivo\n\n'); }, 20000);
setInterval(async () => { await progresso.gravarSePreciso(); progresso.limpar(new Set([...jogadores.values()].map((j) => j.conta)), Date.now()); }, 30000);
progresso.dados.arrumar().catch((e) => console.error(e.message));

// ---------- Pedidos ----------
// Alcunhas vistas por desconhecidos: trava os insultos mais óbvios.
const FEIAS = /caralh|foda|fode|merda|(?<!com)puta|cona(?!n)|cabrao|paneleir|buceta|nazi|hitler|nigg|fuck|shit|cunt|porno/;
function limpar(s) {
  const n = [...String(s ?? '').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').trim()].slice(0, 12).join('');
  const nua = n.normalize('NFKD').toLowerCase().replace(/[013457@$]/g, (x) => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's' })[x]).replace(/[^a-z]/g, '');
  return !n || FEIAS.test(nua) ? 'Passageiro' : n;
}
const chaveOk = (k) => typeof k === 'string' && /^[0-9a-f]{32}$/.test(k);

function sentar(c, conta) {
  let j = jogadores.get(c.chave), entra = 0, partida = 0, s = j && salas.get(j.sala);
  const mesma = s && (c.comboio !== undefined ? s.comboio === c.comboio : c.codigo !== undefined && s.codigo === c.codigo);
  if (!mesma) {
    if (!j && jogadores.size >= MAX_JOGADORES) return { erro: 'O jogo está cheio. Tenta daqui a pouco.' };
    if (salas.size >= MAX_SALAS) return { erro: 'O jogo está cheio. Tenta daqui a pouco.' };
    if (c.comboio !== undefined) {
      const viagem = typeof c.comboio === 'string' ? comboio(c.comboio) : null;
      if (viagem && !viagem.par.slice(0, -1).some((x) => x.nome === c.est)) return { erro: 'Esse comboio não pára aí.' };
      s = viagem && carruagem(c.comboio); if (!s) return { erro: 'Esse comboio já não está a circular.' };
    } else if (c.codigo !== undefined) {
      s = typeof c.codigo === 'string' && /^[A-Z]{5}$/.test(c.codigo) ? salas.get(c.codigo) : null;
      if (!s) return { erro: 'Não encontro essa sala. Confirma o código.' }; if (cheia(s)) return { erro: 'Essa sala está cheia.' };
    } else s = salaAmigos();
    if (j) { const velha = salas.get(j.sala); tirar(c.chave, true); difundir(velha); j = null; }
  }
  if (s.info) {
    const p = s.info.par.slice(0, -1).find((x) => x.nome === c.est); if (!p) return { erro: 'Esse comboio não pára aí.' };
    const i = s.viagem.trocos.findIndex((t) => t.ini >= p.parte); entra = i < 0 ? s.viagem.trocos.length - 1 : i; partida = p.parte;
  }
  if (!j) { j = { id: proximo++, canal: null, visto: Date.now(), sala: s.id, entra, partida, est: s.info ? c.est : undefined }; jogadores.set(c.chave, j); s.gente.add(c.chave); }
  else if (s.info && s.viagem.seg < j.entra) Object.assign(j, { entra, partida, est: c.est });
  if (s.comboio) { const ls = linhasDe(s.comboio); j.linha = ls.includes(c.linha) ? c.linha : ls[0]; }
  j.conta = conta; j.nome = limpar(c.nome); difundir(s);
  return { codigo: s.codigo };
}

const acoes = {
  // { comboio, est, linha }: apanhar um comboio nessa estação. { codigo }: sala de amigos. Sem nada: criar sala.
  async entrar(c) {
    const conta = await progresso.conta(c.conta), r = sentar(c, conta); if (r.erro) return r;
    const j = jogadores.get(c.chave), p = j.partidaJogo; if (conta && conta.existe) progresso.podio(conta, Date.now()).catch(() => {});
    // Quem recarrega a página a meio de um jogo recebe os seus toques e continua onde estava.
    const v = salas.get(j.sala).viagem; return p && p.viagem === v && p.seg === v.seg ? { ...r, jogadas: { seg: p.seg, l: p.jogo.registo, ate: p.jogo.n } } : r;
  },
  partir(c) {
    const j = jogadores.get(c.chave), s = j && salas.get(j.sala);
    if (!s || s.info) return { erro: 'Entra primeiro.' };
    if (s.viagem && s.viagem.fase !== 'fim') return {};
    const n = c.paragens === 7 ? 7 : 3, semente = randomInt(1e9), trocos = sortear(semente, n, s.recentes);
    s.recentes = trocos.map((t) => t.jogo).concat(s.recentes).slice(0, 11);
    s.viagem = new Viagem({ semente, trocos, agora: Date.now() }); difundir(s); return {};
  },
  jogadas(c) { const j = jogadores.get(c.chave), s = j && salas.get(j.sala); return (s && jogada(s, j, c)) || { erro: 'Esse jogo já acabou.' }; },
  sair(c) { const j = jogadores.get(c.chave), s = j && salas.get(j.sala); if (!j) return {}; j.canal?.end(); const premio = tirar(c.chave, true); difundir(s); return { premio }; },
  async passe(c) { const a = await progresso.conta(c.conta); return a ? progresso.perfil(a, Date.now()) : { erro: 'Esse código não está certo.' }; },
  async classificacao(c) { return Object.hasOwn(LINHAS, c.linha) ? progresso.classificacao(c.linha, await progresso.conta(c.conta), Date.now()) : { erro: 'Pedido inválido.' }; },
  async apagar(c) { const a = await progresso.conta(c.conta); if (!a) return { erro: 'Esse código não está certo.' }; try { await progresso.apagar(a); } catch { return { erro: 'Não consegui apagar. Tenta outra vez.' }; } return {}; }
};

// Limite de pedidos. Num comboio muita gente sai pelo mesmo endereço da operadora, por isso o limite por endereço é largo e o apertado é por jogador.
const baldes = new Map();
function excesso(quem, porSegundo, reserva) {
  const t = Date.now(); let b = baldes.get(quem);
  if (!b) { if (baldes.size > 20000) baldes.clear(); baldes.set(quem, b = { n: reserva, t }); }
  b.n = Math.min(reserva, b.n + (t - b.t) / 1000 * porSegundo); b.t = t;
  return b.n < 1 || !b.n-- ;
}
setInterval(() => { const t = Date.now(); for (const [k, b] of baldes) if (t - b.t > 120000) baldes.delete(k); }, 60000);
const origem = (req) => (ONLINE && String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()) || req.socket.remoteAddress;

async function corpo(req) {
  let s = '';
  for await (const p of req) { s += p; if (s.length > 60000) throw new Error('grande'); }
  return JSON.parse(s);
}
// Ficheiros em memória, comprimidos. Voltam a ser lidos quando mudam no disco.
const guardados = new Map();
async function ficheiro(nome) {
  const f = path.normalize(path.join(RAIZ, nome)); if (!f.startsWith(RAIZ + path.sep) || !TIPOS[path.extname(f)]) return null;
  let g = guardados.get(f); if (g && ONLINE) return g;
  const mudado = (await stat(f)).mtimeMs; if (g?.mudado === mudado) return g;
  const dados = await readFile(f), tipo = TIPOS[path.extname(f)];
  g = { mudado, tipo, dados, zip: tipo.startsWith('image/png') ? null : gzipSync(dados, { level: 9 }), etag: '"' + createHash('sha1').update(dados).digest('base64url') + '"' };
  guardados.set(f, g); return g;
}
const SEGURANCA = {
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'none'" + (ONLINE ? "; frame-ancestors 'none'" : ''),
  ...(ONLINE ? { 'Strict-Transport-Security': 'max-age=31536000' } : {})
};

const servidor = http.createServer(async (req, res) => {
  const json = (n, o) => res.writeHead(n, { ...SEGURANCA, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(JSON.stringify(o));
  try {
    const url = new URL(req.url, 'http://local');
    if (url.pathname === '/saude') return json(200, { ok: true });
    if (url.pathname.startsWith('/api/')) {
      if (excesso('e:' + origem(req), 200, 600)) return json(429, { erro: 'Demasiados pedidos. Espera um pouco.' });
      if (url.pathname === '/api/canal') {
        const j = jogadores.get(url.searchParams.get('chave'));
        if (!j) return json(404, { erro: 'Entra primeiro.' });
        res.writeHead(200, { ...SEGURANCA, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store, no-transform', 'X-Accel-Buffering': 'no', Connection: 'keep-alive' });
        j.canal?.end(); j.canal = res;
        req.on('close', () => { if (j.canal === res) { j.canal = null; j.visto = Date.now(); const s = salas.get(j.sala); if (s) difundir(s); } });
        return difundir(salas.get(j.sala));
      }
      const nome = url.pathname.slice(5);
      if (req.method !== 'POST' || !Object.hasOwn(acoes, nome) || !String(req.headers['content-type']).startsWith('application/json')) return json(404, { erro: 'Não existe.' });
      const c = await corpo(req);
      if (!chaveOk(c?.chave)) return json(400, { erro: 'Pedido inválido.' });
      if (excesso('j:' + c.chave, 4, 20)) return json(429, { erro: 'Demasiados pedidos. Espera um pouco.' });
      if (c.conta && excesso('c:' + origem(req), 5, 200)) return json(429, { erro: 'Demasiados pedidos. Espera um pouco.' });
      const r = await acoes[nome](c);
      return json(r.erro ? 400 : 200, r);
    }
    const g = req.method === 'GET' || req.method === 'HEAD' ? await ficheiro(url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname)) : null;
    if (!g) return json(404, { erro: 'Não existe.' });
    const cab = { ...SEGURANCA, 'Content-Type': g.tipo, 'Cache-Control': 'no-cache', ETag: g.etag, Vary: 'Accept-Encoding' };
    if (req.headers['if-none-match']?.includes(g.etag)) return res.writeHead(304, cab).end();
    const zip = g.zip && /\bgzip\b/.test(req.headers['accept-encoding'] || ''), d = zip ? g.zip : g.dados;
    res.writeHead(200, { ...cab, 'Content-Length': d.length, ...(zip ? { 'Content-Encoding': 'gzip' } : {}) }).end(req.method === 'HEAD' ? undefined : d);
  } catch { if (!res.headersSent) json(400, { erro: 'Pedido inválido.' }); else res.end(); }
});
servidor.on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `A porta ${PORTA} já está ocupada. O jogo já deve estar aberto noutra janela.` : e.message); process.exit(1); });
servidor.listen(PORTA, () => {
  if (ONLINE) return console.log('O Passageiro online, porta ' + PORTA + (progresso.guarda ? '' : '. Sem base de dados: o progresso perde-se ao reiniciar.'));
  console.log('\n  O PASSAGEIRO está a andar\n\n  Neste computador:  http://localhost:' + PORTA);
  for (const e of enderecos()) console.log('  No telemóvel:      ' + e);
  console.log('\n  O telemóvel tem de estar na mesma rede Wi-Fi. Para parar, fecha esta janela.\n');
});
// O alojamento avisa antes de reiniciar: fecha os canais e os telemóveis voltam a ligar sozinhos.
let aFechar = false;
async function parar() { if (aFechar) return; aFechar = true; servidor.close(); for (const j of jogadores.values()) j.canal?.end(); await Promise.race([progresso.gravar(), new Promise((r) => setTimeout(r, 8000))]); process.exit(0); }
process.on('SIGTERM', parar); process.on('SIGINT', parar); process.on('SIGHUP', parar); process.on('message', (m) => { if (m === 'parar') parar(); });
