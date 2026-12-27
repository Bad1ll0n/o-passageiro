// Onde o progresso fica guardado: Postgres (DATABASE_URL), um ficheiro neste computador, ou só a memória.
// Os três fazem o mesmo: segredo, lerPasse, lerSemana, gravar, apagar e arrumar.
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

const TABELAS = `
  create table if not exists ajustes (chave text primary key, valor text not null);
  create table if not exists passes (id text primary key, dados jsonb not null, visto timestamptz not null default now());
  create table if not exists semanas (linha text not null, semana date not null, id text not null, pontos integer not null, nome text not null, primary key (linha, semana, id));
  create index if not exists semanas_id on semanas (id);`;
const ESPERA = 5000, DESCANSO = 30000;

async function postgres(ligacao) {
  const { default: pg } = await import('pg'), u = new URL(ligacao);
  // Fora deste computador a ligação é sempre cifrada e o certificado é conferido.
  const local = ['localhost', '127.0.0.1'].includes(u.hostname); u.search = '';
  const pool = new pg.Pool({ connectionString: u.href, ssl: local ? false : { rejectUnauthorized: true }, max: 3, connectionTimeoutMillis: ESPERA, query_timeout: ESPERA, idleTimeoutMillis: 10000 });
  pool.on('error', () => {});                       // a base de dados adormece e corta as ligações paradas: é normal
  let prontas = null, descansar = 0;
  const dados = { tipo: 'postgres', lido: 0 };
  // Uma ligação cortada repete-se uma vez. Se falhar mesmo, espera um pouco antes de insistir, para ninguém ficar pendurado a entrar no jogo.
  async function usar(f) {
    if (Date.now() < descansar) throw new Error('base de dados em descanso');
    for (let vez = 0; ; vez++) {
      let c = null;
      try {
        c = await pool.connect(); if (!prontas) { await c.query(TABELAS); prontas = true; }
        const r = await f(c); c.release(); return r;
      } catch (e) {
        c?.release(true); const cortada = /terminat|ECONNRESET|EPIPE|closed|57P01/i.test(e.code + ' ' + e.message) && !/timeout/i.test(e.message);
        if (cortada && !vez) continue;
        if (!e.code || !/^(22|23|42)/.test(e.code)) descansar = Date.now() + dados.descanso; throw new Error('base de dados: ' + e.message);
      }
    }
  }
  return Object.assign(dados, {
    descanso: DESCANSO,
    segredo: (novo) => usar(async (c) => { await c.query(`insert into ajustes values ('segredo', $1) on conflict do nothing`, [novo]); return (await c.query(`select valor from ajustes where chave = 'segredo'`)).rows[0].valor; }),
    async lerPasse(id) { const r = await usar((c) => c.query('select dados from passes where id = $1', [id])); dados.lido = Date.now(); return r.rows[0]?.dados ?? null; },
    async lerSemana(linha, semana) { const r = await usar((c) => c.query('select id, pontos as p, nome from semanas where linha = $1 and semana = $2', [linha, semana])); dados.lido = Date.now(); return r.rows; },
    // Tudo ou nada: o passe e a classificação nunca ficam desencontrados.
    gravar: (passes, semanas) => usar(async (c) => {
      const col = (l, k) => l.map((x) => x[k]);
      await c.query('begin');
      if (passes.length) await c.query('insert into passes (id, dados) select i, d::jsonb from unnest($1::text[], $2::text[]) as t(i, d) on conflict (id) do update set dados = excluded.dados, visto = now()', [col(passes, 'id'), passes.map((x) => JSON.stringify(x.d))]);
      if (semanas.length) await c.query('insert into semanas select * from unnest($1::text[], $2::date[], $3::text[], $4::int[], $5::text[]) on conflict (linha, semana, id) do update set pontos = excluded.pontos, nome = excluded.nome', ['linha', 'semana', 'id', 'p', 'nome'].map((k) => col(semanas, k)));
      await c.query('commit');
    }),
    apagar: (id) => usar(async (c) => { await c.query('begin'); await c.query('delete from semanas where id = $1', [id]); await c.query('delete from passes where id = $1', [id]); await c.query('commit'); }),
    arrumar: () => usar(async (c) => { await c.query(`delete from semanas where semana < current_date - 60`); await c.query(`delete from passes where visto < now() - interval '1 year'`); }),
    fechar: () => pool.end()
  });
}

async function local(ficheiro) {
  let m = { segredo: '', passes: {}, semanas: {} }, fila = Promise.resolve();
  if (ficheiro) try { const l = JSON.parse(await readFile(ficheiro, 'utf8')); m = { segredo: l.segredo || '', passes: l.passes || {}, semanas: l.semanas || {} }; }
  catch (e) { if (e.code !== 'ENOENT') { await rename(ficheiro, ficheiro + '.estragado'); console.error('O ficheiro do progresso estava estragado. Ficou guardado à parte.'); } }
  const escrever = () => (!ficheiro ? undefined : (fila = fila.catch(() => {}).then(async () => { await mkdir(path.dirname(ficheiro), { recursive: true }); await writeFile(ficheiro + '.novo', JSON.stringify(m)); await rename(ficheiro + '.novo', ficheiro); })));
  return {
    tipo: ficheiro ? 'ficheiro' : 'memoria', lido: 0,
    async segredo(novo) { if (!m.segredo) { m.segredo = novo; await escrever(); } return m.segredo; },
    async lerPasse(id) { return m.passes[id] ? structuredClone(m.passes[id]) : null; },
    async lerSemana(linha, semana) { return Object.entries(m.semanas[linha + ':' + semana] || {}).map(([id, x]) => ({ id, ...x })); },
    async gravar(passes, semanas) { for (const x of passes) m.passes[x.id] = structuredClone(x.d); for (const { linha, semana, id, p, nome } of semanas) (m.semanas[linha + ':' + semana] ||= {})[id] = { p, nome }; await escrever(); },
    async apagar(id) { delete m.passes[id]; for (const s of Object.values(m.semanas)) delete s[id]; await escrever(); },
    async arrumar() {}, async fechar() { await fila; }
  };
}
export const abrirDados = ({ ligacao, ficheiro }) => (ligacao ? postgres(ligacao) : local(ficheiro));
