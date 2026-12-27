// Onde o progresso fica guardado. Fala sempre em comandos Redis, com três destinos:
// Upstash (na internet, com UPSTASH_REDIS_REST_URL e UPSTASH_REDIS_REST_TOKEN), um ficheiro neste computador, ou só a memória.
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

// Os poucos comandos usados aqui, sobre um Map. Serve o ficheiro local e os testes.
export function executar(m, [c, k, ...a]) {
  if (c === 'GET') return m.get(k) ?? null;
  if (c === 'SET') { if (a.includes('NX') && m.has(k)) return null; m.set(k, String(a[0])); return 'OK'; }
  if (c === 'DEL') return +m.delete(k);
  if (c === 'EXPIRE') return +m.has(k);
  if (c === 'HGETALL') return Object.entries(m.get(k) || {}).flat();
  if (c === 'HSET') { const h = m.get(k) || {}; for (let i = 0; i < a.length; i += 2) h[a[i]] = String(a[i + 1]); m.set(k, h); return a.length / 2; }
  if (c === 'HDEL') { const h = m.get(k); if (h) for (const f of a) delete h[f]; return 0; }
  throw new Error('comando desconhecido: ' + c);
}

export async function abrirDados({ url, token, ficheiro }) {
  if (url && token) {
    const u = new URL(url); if (u.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(u.hostname)) throw new Error('UPSTASH_REDIS_REST_URL tem de começar por https://');
    return { tipo: 'upstash', async pedir(cmds) {
      if (!cmds.length) return [];
      const r = await fetch(u.origin + '/pipeline', { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify(cmds), signal: AbortSignal.timeout(4000) });
      const l = await r.json().catch(() => null);
      if (!r.ok || !Array.isArray(l)) throw new Error('base de dados: ' + r.status);
      return l.map((x) => { if (x.error) throw new Error('base de dados: ' + x.error); return x.result; });
    } };
  }
  const m = new Map();
  if (!ficheiro) return { tipo: 'memoria', async pedir(cmds) { return cmds.map((c) => executar(m, c)); } };
  try { for (const [k, v] of Object.entries(JSON.parse(await readFile(ficheiro, 'utf8')))) m.set(k, v); }
  catch (e) { if (e.code !== 'ENOENT') { await rename(ficheiro, ficheiro + '.estragado'); console.error('O ficheiro do progresso estava estragado. Ficou guardado à parte.'); } }
  let fila = Promise.resolve();
  return { tipo: 'ficheiro', async pedir(cmds) {
    const r = cmds.map((c) => executar(m, c));
    if (cmds.some((c) => c[0] !== 'GET' && c[0] !== 'HGETALL')) await (fila = fila.catch(() => {}).then(async () => { await mkdir(path.dirname(ficheiro), { recursive: true }); await writeFile(ficheiro + '.novo', JSON.stringify(Object.fromEntries(m))); await rename(ficheiro + '.novo', ficheiro); }));
    return r;
  } };
}
