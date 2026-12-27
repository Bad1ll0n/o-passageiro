// Cenário do fundo: pôr do sol sobre o Tejo, com a ponte, a cidade e o comboio.
import { gerador } from './viagem.js';
const al = gerador(25), n = (a, b) => Math.round(a + al() * (b - a));
const faixa = (cls, dentro) => `<svg class="faixa-cena ${cls}" viewBox="0 0 2400 200">${[0, 1200].map((x) => `<g transform="translate(${x} 0)">${dentro}</g>`).join('')}</svg>`;
function ponte() {
  let s = '';
  for (const x of [250, 700]) s += `<path d="M${x - 9} 200V20h18v180M${x - 9} 50h18M${x - 9} 90h18" fill="#7C2F56" stroke="#7C2F56" stroke-width="3"/>`;
  s += '<path d="M0 135H1000L1200 135" stroke="#7C2F56" stroke-width="7"/><path d="M0 118Q130 118 250 24Q475 215 700 24Q820 118 960 130" stroke="#7C2F56" stroke-width="4" fill="none"/>';
  for (let x = 275; x < 700; x += 25) { const t = (x - 250) / 450; s += `<path d="M${x} ${24 + 2 * t * (1 - t) * 191}V135" stroke="#7C2F56" stroke-width="1.5"/>`; }
  return s;
}
function cidade() {
  let s = '', x = 0;
  while (x < 1200) { const l = Math.min(n(34, 76), 1200 - x), h = n(36, 120); s += `<path d="M${x} 200v${-h}${al() < 0.5 ? `l${l / 2} -16l${l / 2} 16` : `h${l}`}v${h}z" fill="#2A2359"/>`; for (let a = x + 9; a < x + l - 12; a += 15) for (let b = 212 - h; b < 188; b += 19) if (al() < 0.45) s += `<path d="M${a} ${b}h6v9h-6z" fill="#FFD27A"/>`; x += l; }
  return s;
}
function comboio() {
  let s = '';
  for (const [i, x] of [0, 214, 428].entries()) {
    const f = i === 2;
    s += `<path d="M${x + 4} 22q0-14 14-14h${f ? 130 : 178}${f ? 'q48 6 60 72v10H' : 'q12 0 12 14v68H'}${x + 4}z" fill="#FFC22E"/><path d="M${x + 4} 66h${f ? 199 : 204}v10H${x + 4}z" fill="#fff"/><path d="M${x + 4} 76h${f ? 203 : 204}v14H${x + 4}z" fill="#E0567A"/>`;
    for (let k = 0; k < (f ? 3 : 4); k++) { const a = x + 18 + k * 46; s += `<rect x="${a}" y="22" width="36" height="32" rx="6" fill="#13204A"/><rect x="${a + 3}" y="25" width="30" height="26" rx="4" fill="#FFF0B8"/>`; if ((i + k) % 3) s += `<path d="M${a + 9} 51v-6q0-6 6-6h4q6 0 6 6v6z" fill="#5B3B7E"/><circle cx="${a + 17}" cy="34" r="5" fill="#5B3B7E"/>`; }
    if (f) s += `<path d="M${x + 158} 20q26 8 34 36h-34z" fill="#13204A"/><circle cx="${x + 196}" cy="71" r="6" fill="#FFF9D6"/>`;
    for (const c of [34, 62, 148, 176]) s += `<circle cx="${x + c}" cy="94" r="10" fill="#0A1130"/><circle cx="${x + c}" cy="94" r="4" fill="#8796CF"/>`;
  }
  return `<svg class="trem" viewBox="0 0 640 104">${s}</svg>`;
}
export const cena = () => `<div class="estrelas"></div><div class="sol"></div>${faixa('ponte', ponte())}${faixa('cidade', cidade())}<div class="rio"></div>${comboio()}<div class="via-cena"></div>`;
// Um desenho por minijogo, em traço, numa caixa de 24 x 24.
export const ICONES = {
  fiscal: 'M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4zM9 12l2 2 4-4', agulhas: 'M12 21v-7M12 14L6 6M12 14l6-8M6 11V6h5M18 11V6h-5', lugares: 'M9 3h6a2 2 0 0 1 2 2v8H7V5a2 2 0 0 1 2-2zM4 10v7h16v-7M7 17v4M17 17v4',
  maquinista: 'M4 17a8 8 0 1 1 16 0M12 16l4-5M7 20h10', bilheteira: 'M9 10m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0M16 9a6 6 0 1 1-6 9M10.500 8a2 2 0 1 0 0 4', ligacao: 'M5 18m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M19 6m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M7 18h4l3-6h-3l2-6h4M19 8v10h-4',
  avisos: 'M4 10v4h3l6 5V5L7 10zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11', ritmo: 'M5 20V4M19 20V4M12 20V4M3 8h4M10 14h4M17 10h4', cacifo: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3M12 14.500v2.500',
  painel: 'M3 5h18v13H3zM6 9h7M6 14h7M17 9h1M16 12.500l3 3M19 12.500l-3 3', bagageira: 'M4 8h16v12H4zM9 8V5h6v3M8 8v12M16 8v12', letras: 'M4 18L8.500 6L13 18M5.500 14h6M15 10h5l-5 8h5',
  triagem: 'M4 4v16M10 4v16M14 4v16M20 4v16M4 15h6M4 9h6M14 15h6', energia: 'M13 3L6 13h5l-1 8 8-11h-5z', lotacao: 'M9 8m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M3 20v-2q0-4 6-4t6 4v2M19 7v6M16 10h6',
  perdidos: 'M5 9h9v9H5zM7.500 9V6h4v3M17 15m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M19.200 17.200L22 20', transbordo: 'M4 7h12l-3-3M20 17H8l3 3M16 7l-3 3M8 17l3-3', via: 'M5 21V4M19 21V4M12 21v-4c0-4-7-3-7-8M12 21v-4c0-4 7-3 7-8'
};
