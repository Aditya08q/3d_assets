// Optional ambient sound and UI blips (Web Audio, generated, no audio files).
// Off until the visitor presses the sound button.
import { byId, closestFrom } from './dom';

type Win = Window & { webkitAudioContext?: typeof AudioContext };

class Sound {
  on = false;
  private C: AudioContext | null = null;
  private M: GainNode | null = null;
  private nb: AudioBuffer | null = null;
  private last = 0;

  private init(): void {
    const AC = window.AudioContext || (window as Win).webkitAudioContext;
    if (!AC) throw new Error('no Web Audio');
    const C = new AC();
    const M = C.createGain();
    M.gain.value = 0;
    M.connect(C.destination);
    const f = C.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 480;
    f.Q.value = 0.8;
    const ag = C.createGain();
    ag.gain.value = 0.2;
    f.connect(ag);
    ag.connect(M);
    [55, 82.41, 110, 164.81, 220].forEach((hz, i) => {
      const o = C.createOscillator();
      o.type = i % 2 ? 'triangle' : 'sawtooth';
      o.frequency.value = hz;
      o.detune.value = (i - 2) * 6;
      const g = C.createGain();
      g.gain.value = [0.26, 0.18, 0.12, 0.07, 0.04][i];
      o.connect(g);
      g.connect(f);
      o.start();
    });
    const lfo = C.createOscillator();
    lfo.frequency.value = 0.06;
    const lg = C.createGain();
    lg.gain.value = 240;
    lfo.connect(lg);
    lg.connect(f.frequency);
    lfo.start();
    const nb = C.createBuffer(1, C.sampleRate * 3, C.sampleRate);
    const d = nb.getChannelData(0);
    let l = 0;
    for (let i = 0; i < d.length; i++) {
      l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      d[i] = l * 3.5;
    }
    const ns = C.createBufferSource();
    ns.buffer = nb;
    ns.loop = true;
    const nf = C.createBiquadFilter();
    nf.type = 'bandpass';
    nf.frequency.value = 380;
    const ng = C.createGain();
    ng.gain.value = 0.16;
    ns.connect(nf);
    nf.connect(ng);
    ng.connect(M);
    ns.start();
    this.C = C;
    this.M = M;
    this.nb = nb;
  }

  toggle(): void {
    try {
      if (!this.C) this.init();
      const C = this.C;
      const M = this.M;
      if (!C || !M) throw new Error('no audio');
      this.on = !this.on;
      const t = C.currentTime;
      if (this.on) void C.resume();
      M.gain.cancelScheduledValues(t);
      M.gain.setTargetAtTime(this.on ? 0.55 : 0, t, 0.5);
    } catch {
      this.on = false;
    }
    const b = byId('snd');
    b.classList.toggle('on', this.on);
    b.setAttribute('aria-pressed', String(this.on));
    byId('sndt').textContent = this.on ? 'Sound on' : 'Sound off';
    if (this.on) this.blip(660, 0.18, 0.07, 'triangle', 990);
  }

  blip(f = 1800, d = 0.04, v = 0.04, type: OscillatorType = 'sine', f2?: number): void {
    const C = this.C;
    if (!this.on || !C) return;
    const t = C.currentTime;
    const o = C.createOscillator();
    const g = C.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g);
    g.connect(C.destination);
    o.start(t);
    o.stop(t + d + 0.03);
  }

  whoosh(d = 0.8, v = 0.3): void {
    const C = this.C;
    if (!this.on || !C) return;
    const t = C.currentTime;
    const s = C.createBufferSource();
    const f = C.createBiquadFilter();
    const g = C.createGain();
    s.buffer = this.nb;
    f.type = 'bandpass';
    f.Q.value = 1.2;
    f.frequency.setValueAtTime(250, t);
    f.frequency.exponentialRampToValueAtTime(2600, t + d * 0.45);
    f.frequency.exponentialRampToValueAtTime(300, t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + d * 0.4);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f);
    f.connect(g);
    g.connect(C.destination);
    s.start(t);
    s.stop(t + d + 0.05);
  }

  /** Hover and click blips on interactive elements. */
  hoverBlip(e: PointerEvent): void {
    const a = closestFrom(e, 'a,button,summary,.pin,.opts label');
    if (!a || (e.relatedTarget instanceof Node && a.contains(e.relatedTarget))) return;
    const n = performance.now();
    if (n - this.last > 70) {
      this.last = n;
      this.blip(2300, 0.035, 0.02);
    }
  }
}

export const SND = new Sound();

export function initSound(): void {
  byId('snd').addEventListener('click', () => SND.toggle());
  document.addEventListener('pointerover', (e) => SND.hoverBlip(e));
  document.addEventListener('click', (e) => {
    if (closestFrom(e, 'a,button,summary,.opts label')) SND.blip(720, 0.09, 0.05, 'triangle', 360);
  });
}
