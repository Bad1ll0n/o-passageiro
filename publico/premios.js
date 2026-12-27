// Níveis, medalhas e semanas. Usado pelo servidor e pelo navegador.
import { diaDe } from './horario.js';

// Os pontos dos troços conferidos pelo servidor somam-se no passe.
export const NIVEIS = [['Passageiro', 0], ['Revisor', 3000], ['Bilheteiro', 15000], ['Agulheiro', 50000], ['Maquinista', 120000], ['Chefe de estação', 300000], ['Diretor da linha', 700000]];
export const nivelDe = (x) => NIVEIS.findLastIndex((n) => x >= n[1]);
export const MEDALHAS = {
  estreia: ['Estreia', 'Acaba um troço', 'M7 4h10v14l-5-3-5 3z'],
  vitoria: ['À frente', 'Ganha um troço a alguém', 'M7 4h10v6a5 5 0 0 1-10 0zM12 15v5M8 20h8'],
  dezena: ['Imparável', 'Ganha 10 troços', 'M12 3l2.6 6 6.4.5-5 4 1.6 6.5-5.6-3.5-5.6 3.500 1.6-6.5-5-4 6.4-.5z'],
  mil: ['Expresso', '1200 pontos num troço', 'M13 3L5 14h6l-1 7 8-11h-6z'],
  combo: ['A todo o vapor', 'Chega ao x5', 'M12 3q6 6 5 11a5 5 0 0 1-10 0q0-3 2-5 1 2 2 2 1-4 1-8z'],
  linhas: ['Rede completa', 'Joga nas 3 linhas', 'M5 6h14M5 12h14M5 18h14'],
  todos: ['Faz-tudo', 'Joga os 18 jogos', 'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z'],
  madrugada: ['Madrugador', 'Joga antes das 7:00', 'M4 18h16M7 18a5 5 0 0 1 10 0M12 5v4M4 11l2 2M20 11l-2 2'],
  noite: ['Último comboio', 'Joga depois das 23:00', 'M18 15A8 8 0 1 1 10 5a6 6 0 0 0 8 10z'],
  cinco: ['Semana de trabalho', 'Joga em 5 dias', 'M5 6h14v13H5zM5 10h14M9 4v3M15 4v3'],
  vinte: ['Passe mensal', 'Joga em 20 dias', 'M3 7h18v11H3zM3 11h18M7 15h4'],
  podio: ['Pódio da linha', 'Top 3 da semana numa linha', 'M4 20v-6h5V9h6v7h5v4z']
};
// Semana de segunda a domingo, em hora de Lisboa. Identifica-se pela segunda-feira.
export function semanaDe(ms) { const d = new Date(diaDe(ms) + 'T00:00Z'); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString().slice(0, 10); }
export const semanaAntes = (s) => new Date(Date.parse(s + 'T00:00Z') - 7 * 86400000).toISOString().slice(0, 10);
