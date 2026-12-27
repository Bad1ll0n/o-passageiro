// Liga o HTML do <template> aos dados e só mexe no que mudou.
//   {{ a.b }}                                 texto ou atributo
//   <x-se quando="a.b">                       só existe quando é verdade
//   <x-cada lista="a.b" como="q">             repete por cada elemento
//   ao-tocar / ao-baixar / ao-escrever="a.b"  chama a função
const CHAVES = /\{\{\s*([\w.]+)\s*\}\}/g;
const EVENTOS = { 'ao-tocar': 'click', 'ao-baixar': 'pointerdown', 'ao-escrever': 'input' };
const leitor = (c) => { const p = c.split('.'); return (e) => { let v = e; for (const k of p) v = v == null ? undefined : v[k]; return v; }; };
function texto(s) {
  const partes = []; let i = 0;
  for (const m of s.matchAll(CHAVES)) { partes.push(s.slice(i, m.index), leitor(m[1])); i = m.index + m[0].length; }
  if (!partes.length) return null;
  partes.push(s.slice(i));
  return (e) => { let r = ''; for (const p of partes) r += typeof p === 'function' ? p(e) ?? '' : p; return r; };
}
const grupo = (nos) => {
  const fs = [...nos].map(preparar).filter(Boolean);
  return () => { const ps = fs.map((f) => f()); return { nos: ps.flatMap((p) => p.nos), por: (e) => { for (const p of ps) p.por(e); }, tirar: () => ps.forEach((p) => p.tirar()) }; };
};
const meter = (peca, marca) => { for (const n of peca.nos) marca.parentNode.insertBefore(n, marca); return peca; };
function preparar(n) {
  if (n.nodeType === 3) {
    const f = texto(n.data);
    if (!f && !n.data.trim()) return null;
    return () => { const no = n.cloneNode(); let antes = null; return { nos: [no], por: (e) => { if (f) { const v = f(e); if (v !== antes) no.data = antes = v; } }, tirar: () => no.remove() }; };
  }
  if (n.nodeType !== 1) return null;
  if (n.localName === 'x-se') {
    const ver = leitor(n.getAttribute('quando')), g = grupo(n.childNodes);
    return () => { const marca = document.createComment(''); let p = null; return { nos: [marca], por: (e) => { if (ver(e)) { p ||= meter(g(), marca); p.por(e); } else if (p) { p.tirar(); p = null; } }, tirar: () => { p?.tirar(); marca.remove(); } }; };
  }
  if (n.localName === 'x-cada') {
    const ver = leitor(n.getAttribute('lista')), nome = n.getAttribute('como'), g = grupo(n.childNodes);
    return () => {
      const marca = document.createComment(''), ps = [];
      return { nos: [marca], por: (e) => { const l = ver(e) || []; while (ps.length > l.length) ps.pop().tirar(); l.forEach((v, i) => { ps[i] ||= meter(g(), marca); const x = Object.create(e); x[nome] = v; ps[i].por(x); }); }, tirar: () => { ps.forEach((p) => p.tirar()); marca.remove(); } };
    };
  }
  const molde = n.cloneNode(false), vivos = [], eventos = [];
  for (const a of [...n.attributes]) {
    if (EVENTOS[a.name]) { eventos.push([EVENTOS[a.name], leitor(a.value)]); molde.removeAttribute(a.name); continue; }
    const f = texto(a.value);
    if (f) { vivos.push([a.name, f]); molde.removeAttribute(a.name); }
  }
  const g = grupo(n.childNodes);
  return () => {
    const el = molde.cloneNode(false), dentro = g(), antes = []; let agora = null;
    el.append(...dentro.nos);
    for (const [tipo, f] of eventos) el.addEventListener(tipo, (ev) => f(agora)?.(ev));
    return { nos: [el], por: (e) => { agora = e; vivos.forEach(([nome, f], i) => { const v = f(e); if (v !== antes[i]) el.setAttribute(nome, antes[i] = v); }); dentro.por(e); }, tirar: () => el.remove() };
  };
}
export function montar(template, alvo) { const p = grupo(template.content.childNodes)(); alvo.replaceChildren(...p.nos); return p.por; }
