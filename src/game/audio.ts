// Audio ambiental procedural con WebAudio (sin archivos): rumor del salto, río y aves.
export class Ambience {
  ctx: AudioContext | null = null;
  private master!: GainNode;
  private fall!: GainNode;
  private river!: GainNode;
  private rain!: GainNode;
  private nextBird = 0;
  private music!: GainNode;
  private wind!: GainNode;
  private windFilter!: BiquadFilterNode;
  private trickle!: GainNode;
  private trickleFilter!: BiquadFilterNode;
  private echoSend!: GainNode;
  private nextShaker = 0;
  private nextFlute = 0;
  private flutePhrase = 0;
  private nextChord = 0;
  private chordIdx = 0;
  private paddle = 0;
  volume = 0.6;
  musicOn = true;

  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain(); this.master.gain.value = this.volume; this.master.connect(this.ctx.destination);
    const noise = this.noiseBuffer();
    const mk = (freq: number, type: BiquadFilterType, q = 0.7) => {
      const src = this.ctx!.createBufferSource(); src.buffer = noise; src.loop = true;
      const f = this.ctx!.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = this.ctx!.createGain(); g.gain.value = 0;
      src.connect(f); f.connect(g); g.connect(this.master); src.start();
      return g;
    };
    this.fall = mk(420, 'lowpass');
    this.river = mk(900, 'bandpass', 0.4);
    this.rain = mk(3000, 'highpass');
    this.music = this.ctx.createGain(); this.music.gain.value = this.musicOn ? 0.11 : 0;
    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
    this.music.connect(lp); lp.connect(this.master);

    // eco: retardo con realimentación (paredes de los tepuyes; en producción, cuevas del Chimantá)
    const delay = this.ctx.createDelay(2); delay.delayTime.value = 0.42;
    const fb = this.ctx.createGain(); fb.gain.value = 0.38;
    const damp = this.ctx.createBiquadFilter(); damp.type = 'lowpass'; damp.frequency.value = 1800;
    this.echoSend = this.ctx.createGain(); this.echoSend.gain.value = 0.15;
    this.echoSend.connect(delay); delay.connect(damp); damp.connect(fb); fb.connect(delay); damp.connect(this.master);
    this.music.connect(this.echoSend);

    // viento constante de sabana y cima, con ráfagas
    {
      const src = this.ctx.createBufferSource(); src.buffer = noise; src.loop = true; src.playbackRate.value = 0.7;
      this.windFilter = this.ctx.createBiquadFilter(); this.windFilter.type = 'bandpass'; this.windFilter.frequency.value = 380; this.windFilter.Q.value = 1.4;
      this.wind = this.ctx.createGain(); this.wind.gain.value = 0;
      src.connect(this.windFilter); this.windFilter.connect(this.wind); this.wind.connect(this.master); src.start();
    }
    // agua que escurre entre las piedras (gorgoteo: filtro resonante que salta de frecuencia)
    {
      const src = this.ctx.createBufferSource(); src.buffer = noise; src.loop = true;
      this.trickleFilter = this.ctx.createBiquadFilter(); this.trickleFilter.type = 'bandpass'; this.trickleFilter.frequency.value = 1800; this.trickleFilter.Q.value = 9;
      this.trickle = this.ctx.createGain(); this.trickle.gain.value = 0;
      src.connect(this.trickleFilter); this.trickleFilter.connect(this.trickle); this.trickle.connect(this.master); this.trickle.connect(this.echoSend); src.start();
    }
  }

  /** chocalho / maraca: ráfagas cortas de ruido agudo, en ritmo suave */
  private shaker(when: number, accent: boolean) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuffer(); src.playbackRate.value = 2.2;
    const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 5200;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, when); g.gain.linearRampToValueAtTime(accent ? 0.09 : 0.05, when + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, when + 0.12);
    src.connect(f); f.connect(g); g.connect(this.music); src.start(when, Math.random()); src.stop(when + 0.15);
  }

  /** flauta de caña: seno con vibrato y soplo, melodía pentatónica menor */
  private flute(when: number, midi: number, dur: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
    const vib = ctx.createOscillator(); vib.frequency.value = 5.2; const vg = ctx.createGain(); vg.gain.value = 4;
    vib.connect(vg); vg.connect(o.frequency);
    const breath = ctx.createBufferSource(); breath.buffer = this.noiseBuffer();
    const bf = ctx.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = o.frequency.value * 2; bf.Q.value = 6;
    const bg = ctx.createGain(); bg.gain.value = 0.02;
    breath.connect(bf); bf.connect(bg);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when); g.gain.linearRampToValueAtTime(0.13, when + 0.12); g.gain.setValueAtTime(0.11, when + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    o.connect(g); bg.connect(g); g.connect(this.music);
    o.start(when); vib.start(when); breath.start(when, Math.random());
    o.stop(when + dur + 0.05); vib.stop(when + dur + 0.05); breath.stop(when + dur + 0.05);
  }

  private playPhrase() {
    const ctx = this.ctx!; const now = ctx.currentTime + 0.1;
    const phrases = [[69, 72, 74, 76, 74, 72], [76, 79, 76, 74, 72, 69], [72, 74, 76, 81, 79, 76], [69, 67, 69, 72, 69]];
    const ph = phrases[this.flutePhrase++ % phrases.length];
    let t = now;
    ph.forEach((n, i) => { const d = i === ph.length - 1 ? 1.6 : 0.45 + Math.random() * 0.35; this.flute(t, n, d); t += d * 0.92; });
  }

  /** acordes suaves (música procedural, modo menor con aire andino-guayanés) */
  private playChord() {
    const ctx = this.ctx!; const now = ctx.currentTime;
    const prog = [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 55, 59]]; // Am F G Em
    const notes = prog[this.chordIdx++ % prog.length];
    for (const [i, n] of notes.entries()) {
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = i === 0 ? 'triangle' : 'sine';
      o.frequency.value = 440 * Math.pow(2, (n - 69 - (i === 0 ? 12 : 0)) / 12);
      g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(0.25, now + 2.5); g.gain.linearRampToValueAtTime(0, now + 8.5);
      o.connect(g); g.connect(this.music); o.start(now); o.stop(now + 9);
    }
    // nota de "flauta" ocasional
    if (Math.random() < 0.6) {
      const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = 'sine';
      const n = notes[Math.floor(Math.random() * 3)] + 12;
      o.frequency.value = 440 * Math.pow(2, (n - 69) / 12);
      const t0 = now + 2 + Math.random() * 3;
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.12, t0 + 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.4);
      o.connect(g); g.connect(this.music); o.start(t0); o.stop(t0 + 2.5);
    }
  }

  setMusic(on: boolean) { this.musicOn = on; if (this.music) this.music.gain.value = on ? 0.11 : 0; }
  suspend() { this.ctx?.suspend(); }
  resume() { this.ctx?.resume(); }

  /** campanita al encontrar algo o completar un objetivo */
  /** trueno lejano: ruido grave con cola larga */
  thunder(near = false) {
    if (!this.ctx) return;
    const ctx = this.ctx, now = ctx.currentTime + (near ? 0.05 : 0.6 + Math.random() * 1.2);
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuffer(); src.playbackRate.value = 0.35;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = near ? 700 : 260;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(near ? 0.9 : 0.5, now + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, now + 3.5);
    src.connect(f); f.connect(g); g.connect(this.master); g.connect(this.echoSend); src.start(now, Math.random()); src.stop(now + 3.6);
  }
  /** estática de radio */
  radioStatic(dur = 1.2) {
    if (!this.ctx) return;
    const ctx = this.ctx, now = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuffer();
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 0.8;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.12, now); g.gain.setValueAtTime(0.12, now + dur); g.gain.linearRampToValueAtTime(0.0001, now + dur + 0.2);
    src.connect(f); f.connect(g); g.connect(this.master); src.start(now, Math.random()); src.stop(now + dur + 0.25);
  }
  chime(high = false) {
    if (!this.ctx) return;
    const ctx = this.ctx; const now = ctx.currentTime;
    (high ? [72, 76, 79, 84] : [69, 72, 76]).forEach((n, i) => {
      const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = 'triangle';
      o.frequency.value = 440 * Math.pow(2, (n - 69) / 12);
      const t0 = now + i * 0.09;
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.12, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.9);
      o.connect(g); g.connect(this.master); o.start(t0); o.stop(t0 + 1);
    });
  }

  /** chapoteo del remo */
  splash() {
    if (!this.ctx) return;
    const ctx = this.ctx; const now = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuffer();
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 0.8;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(0.18, now + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    src.connect(f); f.connect(g); g.connect(this.master); src.start(now); src.stop(now + 0.5);
  }
  paddleTick(t: number, rowing: boolean) { if (rowing && t > this.paddle) { this.splash(); this.paddle = t + 1.05; } }

  private nb: AudioBuffer | null = null;
  private noiseBuffer() {
    if (this.nb) return this.nb;
    const ctx = this.ctx!;
    const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5 + w * 0.15; }
    this.nb = b;
    return b;
  }

  setVolume(v: number) { this.volume = v; if (this.master) this.master.gain.value = v; }

  /** altitude: altura del jugador (más viento arriba); nearWall: 0..1 (más eco junto a las paredes) */
  update(t: number, distFall: number, distWater: number, raining: boolean, altitude = 0, nearWall = 0) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.fall.gain.setTargetAtTime(Math.min(1, 140 / Math.max(distFall, 30)) * 0.9, now, 0.3);
    this.river.gain.setTargetAtTime(Math.max(0, 1 - distWater / 40) * 0.25, now, 0.3);
    this.rain.gain.setTargetAtTime(raining ? 0.18 : 0, now, 1);
    if (t > this.nextBird) { this.chirp(); this.nextBird = t + 2 + Math.random() * 6; }
    if (this.musicOn && t > this.nextChord) { this.playChord(); this.nextChord = t + 8; }
    if (this.musicOn && t > this.nextShaker) {
      const c = this.ctx.currentTime;
      for (let i = 0; i < 8; i++) this.shaker(c + i * 0.5, i % 4 === 0);
      this.nextShaker = t + 4 + (Math.random() < 0.5 ? 4 : 0);
    }
    if (this.musicOn && t > this.nextFlute) { this.playPhrase(); this.nextFlute = t + 14 + Math.random() * 10; }
    const gust = 0.55 + 0.45 * Math.sin(t * 0.21) * Math.sin(t * 0.073 + 1.3);
    this.wind.gain.setTargetAtTime((0.07 + Math.min(1, Math.max(0, altitude) / 40) * 0.12) * gust * (raining ? 1.4 : 1), now, 0.6);
    this.windFilter.frequency.setTargetAtTime(300 + gust * 260, now, 0.8);
    this.trickle.gain.setTargetAtTime(Math.max(0, 1 - distWater / 25) * 0.05, now, 0.3);
    if (Math.random() < 0.25) this.trickleFilter.frequency.setValueAtTime(900 + Math.random() * 2600, now);
    this.echoSend.gain.setTargetAtTime(0.1 + nearWall * 0.45, now, 0.5);
  }

  private chirp() {
    const ctx = this.ctx!;
    const o = ctx.createOscillator(); const g = ctx.createGain();
    const base = 2200 + Math.random() * 1800; const now = ctx.currentTime;
    o.frequency.setValueAtTime(base, now);
    o.frequency.exponentialRampToValueAtTime(base * (0.6 + Math.random() * 0.8), now + 0.12);
    g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(0.05, now + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    o.connect(g); g.connect(this.master); o.start(now); o.stop(now + 0.2);
  }
}
