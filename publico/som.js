// Sons feitos no momento, sem ficheiros. O telemóvel só os deixa tocar depois do primeiro toque.
let ctx = null, ligado = true;
export const som = {
  get ligado() { return ligado; }, set ligado(v) { ligado = v; },
  acordar() { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ctx ||= new A(); if (ctx.state !== 'running') ctx.resume(); },
  tocar(notas, tipo = 'triangle', vol = 0.12) {
    if (!ligado || !ctx || ctx.state !== 'running') return;
    for (const [f, quando, dur, ate] of notas) {
      const t = ctx.currentTime + quando, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = tipo; o.frequency.setValueAtTime(f, t); if (ate) o.frequency.exponentialRampToValueAtTime(ate, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02);
    }
  },
  certo(m) { const b = 440 * 2 ** ((m - 1) * 2 / 12); this.tocar([[b, 0, 0.12], [b * 1.5, 0.07, 0.16]]); },
  subir() { this.tocar([[523, 0, 0.1], [659, 0.08, 0.1], [784, 0.16, 0.1], [1047, 0.24, 0.25]]); },
  errado() { this.tocar([[180, 0, 0.22, 90]], 'sawtooth', 0.09); },
  toque() { this.tocar([[700, 0, 0.04]], 'square', 0.03); },
  passar() { this.tocar([[659, 0, 0.1], [988, 0.09, 0.22]], 'square', 0.05); },
  dormir(v) { if (ctx) { if (v) ctx.suspend(); else ctx.resume(); } },
  // Música feita passo a passo: baixo, carris e um arpejo. 0 parada, 1 calma, 2 em jogo, 3 últimos segundos.
  comMusica: true, nivel: 0, passo: 0, quando: 0,
  musica(n) {
    if (!ligado || !this.comMusica || !ctx || ctx.state !== 'running') n = 0;
    if (n && !this.nivel) this.quando = ctx.currentTime + 0.05;
    this.nivel = n; if (!n) return;
    if (this.quando < ctx.currentTime - 0.5) this.quando = ctx.currentTime + 0.05;
    while (this.quando < ctx.currentTime + 0.3) {
      const p = this.passo++, r = [110, 87.31, 130.81, 98][(p >> 4) % 4], q = this.quando - ctx.currentTime, d = 60 / [0, 88, 112, 138][n] / 4, s = p % 16;
      if ([0, 6, 8, 14].includes(s) && (n > 1 || s % 8 === 0)) this.tocar([[r, q, d * 2.2]], 'triangle', 0.075);
      if (s % 8 === 0 || s % 8 === 1) this.tocar([[95, q, 0.07, 45]], 'sine', n > 1 ? 0.1 : 0.05);
      if (n > 1 ? s % 2 === 0 : s % 4 === 2) this.tocar([[r * [4, 5, 6, 8][(s >> 1) % 4] * (s === 10 ? 1.5 : 1), q, d * 1.6]], 'triangle', n > 1 ? 0.018 : 0.022);
      if (n === 3 && s % 4 === 2) this.tocar([[2400, q, 0.025, 1200]], 'square', 0.012);
      this.quando += d;
    }
  },
  conta() { this.tocar([[520, 0, 0.12]]); },
  partida() { this.tocar([[311, 0, 0.5], [370, 0, 0.5], [466, 0, 0.5]], 'sawtooth', 0.05); },
  paragem() { this.tocar([[784, 0, 0.35], [659, 0.25, 0.35], [523, 0.5, 0.6]]); },
  vitoria() { this.tocar([[523, 0, 0.15], [659, 0.14, 0.15], [784, 0.28, 0.15], [1047, 0.42, 0.5], [784, 0.42, 0.5]]); }
};
