/** Encouragements dits pendant l'effort. Rien sur le poids ni l'apparence : on parle d'énergie, de rythme et de fierté. */
const VIF = ['Et un, et deux, et trois, et quatre !', 'Allez, vas-y !', 'Cinq, six, sept, huit !', 'Super, garde le rythme !', 'Un, deux, trois, quatre, on continue !', 'Oui, comme ça !', 'Allez, encore un peu !', 'Un, deux, trois, quatre, respire !', 'Tu es forte, continue !', 'On ne lâche rien !'];
const DOUX = ['Inspire, deux, trois, quatre.', 'Souffle, deux, trois, quatre.', 'Doucement, à ton rythme.', 'Relâche les épaules.', 'Très bien, reste avec ton souffle.', 'C’est parfait, tout en douceur.'];
export const encouragement = (n: number, doux: boolean) => { const l = doux ? DOUX : VIF; return l[n % l.length]; };
/** Le compte affiché en grand suit la voix et la musique. */
export const temps = (ecoule: number, bpm = 116) => (Math.floor((ecoule * bpm) / 120) % 4) + 1;
type AC = AudioContext;
/** Musique originale fabriquée par l'app, note par note : aucun fichier, aucun titre existant. */
export class Musique {
  private c: AC | null = null; private g!: GainNode; private bruit!: AudioBuffer; private t: ReturnType<typeof setInterval> | null = null; private pas = 0; private quand = 0;
  constructor(private doux: boolean) {}
  /** À appeler depuis un appui : l'iPhone refuse le son sinon. */
  start() {
    if (this.t) return; const W = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }, K = W.AudioContext ?? W.webkitAudioContext; if (!K) return;
    try { const a = (navigator as unknown as { audioSession?: { type: string } }).audioSession; if (a) a.type = 'playback'; } catch { /* réglage facultatif */ }
    if (!this.c) { this.c = new K(); this.g = this.c.createGain(); this.g.gain.value = 0.5; const k = this.c.createDynamicsCompressor(); this.g.connect(k).connect(this.c.destination); const b = this.bruit = this.c.createBuffer(1, this.c.sampleRate * 0.1, this.c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    void this.c.resume(); this.quand = this.c.currentTime + 0.08; this.t = setInterval(() => this.file(), 60);
  }
  stop() { if (this.t) clearInterval(this.t); this.t = null; void this.c?.suspend(); }
  close() { this.stop(); void this.c?.close(); this.c = null; }
  /** Baisse la musique quand la voix parle. */
  baisse(v: boolean) { if (this.c) this.g.gain.setTargetAtTime(v ? 0.16 : 0.5, this.c.currentTime, 0.08); }
  private note(f: number, t: number, d: number, v: number, w: OscillatorType, coupe = 2400) { const c = this.c!, o = c.createOscillator(), g = c.createGain(), l = c.createBiquadFilter(); o.type = w; o.frequency.value = f; l.type = 'lowpass'; l.frequency.value = coupe; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + (this.doux ? d * 0.3 : 0.012)); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(l).connect(g).connect(this.g); o.start(t); o.stop(t + d + 0.02); }
  private file() {
    const c = this.c!, dur = 60 / (this.doux ? 72 : 116) / 4; if (this.quand < c.currentTime) this.quand = c.currentTime + 0.05;
    while (this.quand < c.currentTime + 0.2) {
      const p = this.pas % 16, m = Math.floor(this.pas / 16) % 4, t = this.quand, R = [220, 174.61, 261.63, 196][m], A = m === 0 ? [1, 1.2, 1.5, 2] : [1, 1.25, 1.5, 2];
      if (this.doux) { if (p === 0) for (const x of A.slice(0, 3)) this.note(R * x, t, dur * 16, 0.09, 'sine'); if (p % 4 === 2) this.note(R * 2 * A[(p >> 2) % 4], t, dur * 4, 0.05, 'triangle'); }
      else {
        if (p % 4 === 0) { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.11); g.gain.setValueAtTime(0.75, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2); o.connect(g).connect(this.g); o.start(t); o.stop(t + 0.22); }
        if (p % 4 === 2 || p === 4 || p === 12) { const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(), clap = p % 8 === 4; s.buffer = this.bruit; f.type = clap ? 'bandpass' : 'highpass'; f.frequency.value = clap ? 1700 : 7500; g.gain.setValueAtTime(clap ? 0.32 : 0.1, t); g.gain.exponentialRampToValueAtTime(0.001, t + (clap ? 0.1 : 0.04)); s.connect(f).connect(g).connect(this.g); s.start(t); }
        if (p % 4 !== 0 && p % 2 === 0) this.note(R / 4, t, dur * 1.8, 0.34, 'sawtooth', 420);
        if ([0, 3, 6, 10, 12, 14].includes(p)) this.note(R * 2 * A[(p + m) % 4], t, dur * 2, 0.09, 'square', 1900);
      }
      this.quand += dur; this.pas++;
    }
  }
}
