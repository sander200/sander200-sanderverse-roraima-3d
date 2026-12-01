// Sistema de áudio 3D espacial procedural com WebAudio:
// - Espacialização 3D (AudioListener + PannerNode) sincronizada com a câmera/posição de Ka.
// - Vento multicamada responsivo à altitude no Monte Roraima / Auyantepuy (brisa de sabana → rajadas fortes e assobio de cume).
// - Reverberação física de cânion (ConvolverNode procedural estéreo + ecos laterais em paredes rochosas).

export interface SpatialAudioContext {
  listenerPos: { x: number; y: number; z: number };
  listenerForward: { x: number; y: number; z: number };
  listenerUp: { x: number; y: number; z: number };
  waterfallPos: { x: number; y: number; z: number };
  altitude: number;
  nearWall: number;
  inCanyon: number;
  windSpeed?: number;
}

export class Ambience {
  ctx: AudioContext | null = null;
  private master!: GainNode;
  private fall!: GainNode;
  private fallPanner!: PannerNode;
  private river!: GainNode;
  private rain!: GainNode;
  private nextBird = 0;
  private music!: GainNode;

  // Camadas de vento responsivo à altitude
  private windLow!: GainNode;
  private windLowFilter!: BiquadFilterNode;
  private windHigh!: GainNode;
  private windHighFilter!: BiquadFilterNode;
  private windHighPanner!: PannerNode;
  private windHowl!: GainNode;
  private windHowlFilter!: BiquadFilterNode;

  private trickle!: GainNode;
  private trickleFilter!: BiquadFilterNode;

  // Reverberação 3D de cânion (Convolver estéreo + eco ping-pong rochoso)
  private echoSend!: GainNode;
  private canyonReverbSend!: GainNode;

  private nextShaker = 0;
  private nextFlute = 0;
  private flutePhrase = 0;
  private nextChord = 0;
  private chordIdx = 0;
  private paddle = 0;
  private lastListenerPos = { x: 0, y: 2, z: 0 };
  private lastAltitudeNorm = 0;
  private lastCanyonFactor = 0;

  volume = 0.6;
  musicOn = true;
  /** 0–1. A faixa épica fica baixa: o padrão é ~23%. */
  musicLevel = 1;
  effectsLevel = 0.6;
  private epicGain: GainNode | null = null;
  private epicBuf: AudioBuffer | null = null;
  private epicNode: AudioBufferSourceNode | null = null;
  private epicWant = 0;
  private epicBase = 0.25;
  private epicDuck = 1;
  private epicUntil = 0;
  private epicLoading = false;

  private createPanner(refDist: number, maxDist: number, rolloff = 1.1): PannerNode {
    const p = this.ctx!.createPanner();
    p.panningModel = 'HRTF';
    p.distanceModel = 'inverse';
    p.refDistance = refDist;
    p.maxDistance = maxDist;
    p.rolloffFactor = rolloff;
    return p;
  }

  private setNodePos(node: PannerNode, x: number, y: number, z: number, now: number) {
    if (node.positionX) {
      node.positionX.setTargetAtTime(x, now, 0.08);
      node.positionY.setTargetAtTime(y, now, 0.08);
      node.positionZ.setTargetAtTime(z, now, 0.08);
    } else if ('setPosition' in node) {
      (node as unknown as { setPosition: (x: number, y: number, z: number) => void }).setPosition(x, y, z);
    }
  }

  private updateListener(s: SpatialAudioContext, now: number) {
    const L = this.ctx!.listener;
    this.lastListenerPos = { ...s.listenerPos };
    if (L.positionX) {
      L.positionX.setTargetAtTime(s.listenerPos.x, now, 0.05);
      L.positionY.setTargetAtTime(s.listenerPos.y, now, 0.05);
      L.positionZ.setTargetAtTime(s.listenerPos.z, now, 0.05);
    } else if ('setPosition' in L) {
      (L as unknown as { setPosition: (x: number, y: number, z: number) => void }).setPosition(
        s.listenerPos.x,
        s.listenerPos.y,
        s.listenerPos.z,
      );
    }
    if (L.forwardX) {
      L.forwardX.setTargetAtTime(s.listenerForward.x, now, 0.05);
      L.forwardY.setTargetAtTime(s.listenerForward.y, now, 0.05);
      L.forwardZ.setTargetAtTime(s.listenerForward.z, now, 0.05);
      L.upX.setTargetAtTime(s.listenerUp.x, now, 0.05);
      L.upY.setTargetAtTime(s.listenerUp.y, now, 0.05);
      L.upZ.setTargetAtTime(s.listenerUp.z, now, 0.05);
    } else if ('setOrientation' in L) {
      (L as unknown as {
        setOrientation: (fx: number, fy: number, fz: number, ux: number, uy: number, uz: number) => void;
      }).setOrientation(
        s.listenerForward.x,
        s.listenerForward.y,
        s.listenerForward.z,
        s.listenerUp.x,
        s.listenerUp.y,
        s.listenerUp.z,
      );
    }
  }

  /** Gera resposta ao impulso estéreo simulando cânions e paredes verticais de arenito. */
  private buildCanyonImpulse(duration = 2.6, decay = 2.5): AudioBuffer {
    const ctx = this.ctx!;
    const len = Math.floor(ctx.sampleRate * duration);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    // Reflexões precoces assimétricas (paredes esquerda/direita do cânion)
    const tapsL = [[0.068, 0.52], [0.165, 0.36], [0.285, 0.24], [0.44, 0.16]] as const;
    const tapsR = [[0.089, 0.50], [0.21, 0.34], [0.345, 0.22], [0.51, 0.14]] as const;

    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const env = Math.pow(1 - t, decay);
        const raw = (Math.random() * 2 - 1) * env;
        // Amortecimento gradual de agudos em pedra natural
        lp = lp * (0.68 + t * 0.26) + raw * (0.32 - t * 0.26);
        data[i] = lp * 0.55;
      }
      const taps = ch === 0 ? tapsL : tapsR;
      for (const [sec, amp] of taps) {
        const idx = Math.floor(sec * ctx.sampleRate);
        for (let k = 0; k < 280 && idx + k < len; k++) {
          const w = 1 - k / 280;
          data[idx + k] += (Math.random() * 2 - 1) * amp * w * 0.45;
        }
      }
    }
    return buf;
  }

  start() {
    try {
      const e = localStorage.getItem('sanderverse:efeitos');
      if (e !== null) this.volume = Math.max(0, Math.min(1, Number(e) || 0));
    } catch { /* */ }
    if (this.ctx) { this.ctx.resume(); if (this.master) this.master.gain.value = this.volume; return; }
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.volume;
    this.master.connect(this.ctx.destination);

    const noise = this.noiseBuffer();
    const mk = (freq: number, type: BiquadFilterType, q = 0.7, dest: AudioNode = this.master) => {
      const src = this.ctx!.createBufferSource(); src.buffer = noise; src.loop = true;
      const f = this.ctx!.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = this.ctx!.createGain(); g.gain.value = 0;
      src.connect(f); f.connect(g); g.connect(dest); src.start();
      return g;
    };

    // Reverberação física de cânion (ConvolverNode estéreo + filtro de amortecimento)
    this.canyonReverbSend = this.ctx.createGain();
    this.canyonReverbSend.gain.value = 0.08;
    const convolver = this.ctx.createConvolver();
    convolver.buffer = this.buildCanyonImpulse(2.6, 2.4);
    const revLP = this.ctx.createBiquadFilter();
    revLP.type = 'lowpass';
    revLP.frequency.value = 2200;
    this.canyonReverbSend.connect(convolver);
    convolver.connect(revLP);
    revLP.connect(this.master);

    // Eco de cânion ping-pong (reflexões longas entre paredões)
    this.echoSend = this.ctx.createGain();
    this.echoSend.gain.value = 0.14;
    const delayL = this.ctx.createDelay(2); delayL.delayTime.value = 0.34;
    const delayR = this.ctx.createDelay(2); delayR.delayTime.value = 0.49;
    const fbL = this.ctx.createGain(); fbL.gain.value = 0.36;
    const fbR = this.ctx.createGain(); fbR.gain.value = 0.34;
    const dampL = this.ctx.createBiquadFilter(); dampL.type = 'lowpass'; dampL.frequency.value = 1750;
    const dampR = this.ctx.createBiquadFilter(); dampR.type = 'lowpass'; dampR.frequency.value = 1550;
    const panL = this.ctx.createStereoPanner(); panL.pan.value = -0.68;
    const panR = this.ctx.createStereoPanner(); panR.pan.value = 0.68;

    this.echoSend.connect(delayL);
    delayL.connect(dampL); dampL.connect(panL); panL.connect(this.master);
    dampL.connect(fbL); fbL.connect(delayR);
    delayR.connect(dampR); dampR.connect(panR); panR.connect(this.master);
    dampR.connect(fbR); fbR.connect(delayL);

    // Cachoeira 3D espacializada (Salto Ángel)
    this.fallPanner = this.createPanner(42, 650, 0.85);
    this.fallPanner.connect(this.master);
    this.fallPanner.connect(this.canyonReverbSend);
    this.fall = mk(460, 'lowpass', 0.7, this.fallPanner);

    this.river = mk(900, 'bandpass', 0.4);
    this.rain = mk(3000, 'highpass');

    this.music = this.ctx.createGain();
    this.music.gain.value = this.musicOn ? 0.11 : 0;
    this.mountEpic();
    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1450;
    this.music.connect(lp); lp.connect(this.master);
    this.music.connect(this.echoSend);
    this.music.connect(this.canyonReverbSend);

    // Camada 1: brisa grave de sabana e encosta
    {
      const src = this.ctx.createBufferSource(); src.buffer = noise; src.loop = true; src.playbackRate.value = 0.65;
      this.windLowFilter = this.ctx.createBiquadFilter();
      this.windLowFilter.type = 'bandpass'; this.windLowFilter.frequency.value = 260; this.windLowFilter.Q.value = 1.2;
      this.windLow = this.ctx.createGain(); this.windLow.gain.value = 0;
      src.connect(this.windLowFilter); this.windLowFilter.connect(this.windLow);
      this.windLow.connect(this.master);
      this.windLow.connect(this.canyonReverbSend);
      src.start();
    }

    // Camada 2: vento forte de altitude espacializado em 3D ao redor de Ka (varre o espaço em rajadas)
    {
      const src = this.ctx.createBufferSource(); src.buffer = noise; src.loop = true; src.playbackRate.value = 1.15;
      this.windHighFilter = this.ctx.createBiquadFilter();
      this.windHighFilter.type = 'bandpass'; this.windHighFilter.frequency.value = 620; this.windHighFilter.Q.value = 2.4;
      this.windHigh = this.ctx.createGain(); this.windHigh.gain.value = 0;
      this.windHighPanner = this.createPanner(4, 90, 0.7);
      src.connect(this.windHighFilter); this.windHighFilter.connect(this.windHigh);
      this.windHigh.connect(this.windHighPanner);
      this.windHighPanner.connect(this.master);
      this.windHighPanner.connect(this.canyonReverbSend);
      src.start();
    }

    // Camada 3: assobio fino de vento cortando rochas e paredões em grandes altitudes (Rampa e Cume)
    {
      const src = this.ctx.createBufferSource(); src.buffer = noise; src.loop = true; src.playbackRate.value = 1.5;
      this.windHowlFilter = this.ctx.createBiquadFilter();
      this.windHowlFilter.type = 'bandpass'; this.windHowlFilter.frequency.value = 980; this.windHowlFilter.Q.value = 7.5;
      this.windHowl = this.ctx.createGain(); this.windHowl.gain.value = 0;
      src.connect(this.windHowlFilter); this.windHowlFilter.connect(this.windHowl);
      this.windHowl.connect(this.windHighPanner);
      this.windHowl.connect(this.echoSend);
      src.start();
    }

    // Água escorrendo entre pedras (com envio ao eco de cânion)
    {
      const src = this.ctx.createBufferSource(); src.buffer = noise; src.loop = true;
      this.trickleFilter = this.ctx.createBiquadFilter();
      this.trickleFilter.type = 'bandpass'; this.trickleFilter.frequency.value = 1800; this.trickleFilter.Q.value = 9;
      this.trickle = this.ctx.createGain(); this.trickle.gain.value = 0;
      src.connect(this.trickleFilter); this.trickleFilter.connect(this.trickle);
      this.trickle.connect(this.master);
      this.trickle.connect(this.echoSend);
      this.trickle.connect(this.canyonReverbSend);
      src.start();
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
    if (Math.random() < 0.6) {
      const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = 'sine';
      const n = notes[Math.floor(Math.random() * 3)] + 12;
      o.frequency.value = 440 * Math.pow(2, (n - 69) / 12);
      const t0 = now + 2 + Math.random() * 3;
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.12, t0 + 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.4);
      o.connect(g); g.connect(this.music); o.start(t0); o.stop(t0 + 2.5);
    }
  }

  setMusic(on: boolean) {
    this.musicOn = on;
    const now = this.ctx?.currentTime ?? 0;
    if (this.music && this.ctx) this.music.gain.setTargetAtTime(on ? 0.11 : 0, now, 0.25);
    this.pushEpicGain();
  }

  setMusicVolume(v: number) {
    this.musicLevel = Math.max(0, Math.min(1, v));
    try { localStorage.setItem('sanderverse:music-bus', String(this.musicLevel)); } catch { /* */ }
    this.pushEpicGain();
  }

  /** Sobe a faixa do dono nos momentos grandes e deixa ela cair sozinha. */
  cueMoment(kind: 'intro' | 'landmark' | 'ending' | 'boys' | 'storm') {
    if (!this.ctx) return;
    const hold = { intro: 46, landmark: 20, ending: 26, boys: 24, storm: 16 }[kind];
    this.epicBase = kind === 'intro' ? 0.55 : 0.25;
    this.epicWant = 1;
    this.epicUntil = this.ctx.currentTime + hold;
    this.ensureEpic();
    this.pushEpicGain();
    if (this.music) this.music.gain.setTargetAtTime(this.musicOn ? 0.02 : 0, this.ctx.currentTime, 0.8);
  }

  /** Abaixa a faixa enquanto alguém fala. */
  duckEpic(on: boolean) {
    this.epicDuck = on ? 0.28 : 1;
    this.pushEpicGain();
  }

  private mountEpic() {
    if (!this.ctx || this.epicGain) return;
    this.epicGain = this.ctx.createGain();
    this.epicGain.gain.value = 0;
    const tone = this.ctx.createBiquadFilter();
    tone.type = 'highshelf';
    tone.frequency.value = 3200;
    tone.gain.value = -2.5;
    this.epicGain.connect(tone);
    tone.connect(this.ctx.destination);
    const send = this.ctx.createGain();
    send.gain.value = 0.06;
    this.epicGain.connect(send);
    send.connect(this.canyonReverbSend);
    try {
      const saved = localStorage.getItem('sanderverse:music-bus');
      if (saved !== null) this.musicLevel = Math.max(0, Math.min(1, Number(saved) || 0));
    } catch { /* */ }
    void this.loadEpic();
  }

  private async loadEpic() {
    if (this.epicLoading || this.epicBuf || !this.ctx) return;
    this.epicLoading = true;
    try {
      const res = await fetch('./audio/musica-epica.mp3');
      if (!res.ok) return;
      const raw = await res.arrayBuffer();
      this.epicBuf = await this.ctx.decodeAudioData(raw.slice(0));
      if (this.epicWant > 0) this.ensureEpic();
    } catch { /* a faixa ainda não está no pacote */ }
  }

  private ensureEpic() {
    if (!this.ctx || !this.epicGain || !this.epicBuf || this.epicNode) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.epicBuf;
    src.loop = true;
    src.connect(this.epicGain);
    src.start();
    this.epicNode = src;
  }

  private pushEpicGain() {
    if (!this.epicGain || !this.ctx) return;
    const now = this.ctx.currentTime;
    const audible = this.musicOn && this.epicWant > 0 && now < this.epicUntil + 2;
    const g = audible ? this.musicLevel * this.epicBase * this.epicDuck : 0;
    this.epicGain.gain.setTargetAtTime(Math.max(0, g), now, audible ? 1.15 : 1.8);
  }

  private settleEpicClock() {
    if (!this.ctx || this.epicWant <= 0) return;
    if (this.ctx.currentTime > this.epicUntil) {
      this.epicWant = 0;
      this.pushEpicGain();
      if (this.music && this.musicOn) this.music.gain.setTargetAtTime(0.11, this.ctx.currentTime, 1.5);
    }
  }
  suspend() { this.ctx?.suspend(); }
  resume() { this.ctx?.resume(); }

  /** trueno lejano com reverberação de cânion */
  thunder(near = false) {
    if (!this.ctx) return;
    const ctx = this.ctx, now = ctx.currentTime + (near ? 0.05 : 0.6 + Math.random() * 1.2);
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuffer(); src.playbackRate.value = 0.35;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = near ? 700 : 260;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(near ? 0.9 : 0.5, now + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, now + 3.5);
    src.connect(f); f.connect(g); g.connect(this.master); g.connect(this.echoSend); g.connect(this.canyonReverbSend);
    src.start(now, Math.random()); src.stop(now + 3.6);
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
      o.connect(g); g.connect(this.master); g.connect(this.canyonReverbSend);
      o.start(t0); o.stop(t0 + 1);
    });
  }

  /** chapoteo del remo */
  splash() {
    if (!this.ctx) return;
    const ctx = this.ctx; const now = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuffer();
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 0.8;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(0.18, now + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    src.connect(f); f.connect(g); g.connect(this.master); g.connect(this.canyonReverbSend);
    src.start(now); src.stop(now + 0.5);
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

  setVolume(v: number) {
    this.effectsLevel = Math.max(0, Math.min(1, v));
    this.volume = this.effectsLevel;
    if (this.master) this.master.gain.value = this.effectsLevel;
    try { localStorage.setItem('sanderverse:efeitos', String(this.effectsLevel)); } catch { /* */ }
  }

  getState() {
    return {
      altitudeNorm: this.lastAltitudeNorm,
      canyonFactor: this.lastCanyonFactor,
      running: this.ctx?.state === 'running',
    };
  }

  /**
   * Atualiza o áudio 3D responsivo à altitude de Ka, vento forte e reverberação de cânion.
   */
  update(
    t: number,
    distFall: number,
    distWater: number,
    raining: boolean,
    spatial: SpatialAudioContext,
  ) {
    if (!this.ctx) return;
    this.settleEpicClock();
    const now = this.ctx.currentTime;

    // 1. Sincroniza ouvinte 3D e fonte espacial da cachoeira
    this.updateListener(spatial, now);
    this.setNodePos(this.fallPanner, spatial.waterfallPos.x, spatial.waterfallPos.y, spatial.waterfallPos.z, now);

    // 2. Altura normalizada (0 na Laguna de Canaima → 1 no cume do tepuy ~175m)
    const altNorm = Math.min(1, Math.max(0, spatial.altitude / 175));
    const windBoost = Math.min(1.6, 1 + (spatial.windSpeed ?? 0) * 0.22);
    // Fator de cânion: paredes de tepuy + garganta do Churún + corredor de La Rampa
    const canyonFactor = Math.min(1, Math.max(spatial.nearWall, spatial.inCanyon, altNorm > 0.22 && altNorm < 0.85 ? 0.55 : 0));
    this.lastAltitudeNorm = altNorm;
    this.lastCanyonFactor = canyonFactor;

    // 3. Cachoeira, rio e chuva
    this.fall.gain.setTargetAtTime(Math.min(1, 165 / Math.max(distFall, 26)) * 0.92, now, 0.25);
    this.river.gain.setTargetAtTime(Math.max(0, 1 - distWater / 42) * 0.24, now, 0.3);
    this.rain.gain.setTargetAtTime(raining ? 0.18 : 0, now, 1);

    // 4. Vento 3D responsivo à altitude: rajadas fortes + assobio em rochas e cume
    const gustSlow = 0.55 + 0.45 * Math.sin(t * 0.27) * Math.sin(t * 0.091 + 1.3);
    const gustFast = 0.5 + 0.5 * Math.sin(t * 0.72 + 2.1) * Math.cos(t * 0.33);
    const rainMul = raining ? 1.32 : 1.0;

    // Vento grave contínuo cresce de brisa suave (0.04) até rajada forte no cume (0.28)
    this.windLow.gain.setTargetAtTime((0.045 + altNorm * 0.22) * gustSlow * rainMul * windBoost, now, 0.45);
    this.windLowFilter.frequency.setTargetAtTime(220 + altNorm * 240 + gustSlow * 180, now, 0.6);

    // Vento forte de altitude girando espacialmente ao redor de Ka
    const windAngle = t * (0.25 + altNorm * 0.42);
    const windR = 7.5 - altNorm * 2.5;
    this.setNodePos(
      this.windHighPanner,
      spatial.listenerPos.x + Math.cos(windAngle) * windR,
      spatial.listenerPos.y + 1.4 + altNorm * 2.0,
      spatial.listenerPos.z + Math.sin(windAngle) * windR,
      now,
    );
    const highIntensity = Math.pow(altNorm, 1.15) * 0.26 + canyonFactor * 0.05;
    this.windHigh.gain.setTargetAtTime(highIntensity * (0.45 + 0.55 * gustFast) * rainMul * windBoost, now, 0.35);
    this.windHighFilter.frequency.setTargetAtTime(480 + altNorm * 580 + gustFast * 320, now, 0.4);

    // Assobio agudo nas fendas e paredões acima de ~35m (La Rampa + Cume)
    const howlFactor = Math.max(0, (altNorm - 0.18) / 0.82);
    this.windHowl.gain.setTargetAtTime(howlFactor * (0.045 + canyonFactor * 0.045) * gustFast * gustSlow, now, 0.4);
    this.windHowlFilter.frequency.setTargetAtTime(760 + altNorm * 520 + Math.sin(t * 0.55) * 190, now, 0.5);

    // 5. Reverberação de cânion + eco entre paredões
    this.canyonReverbSend.gain.setTargetAtTime(0.06 + canyonFactor * 0.48 + altNorm * 0.12, now, 0.45);
    this.echoSend.gain.setTargetAtTime(0.08 + canyonFactor * 0.42, now, 0.45);

    // 6. Aves espaciais 3D (mais raras no cume de alta altitude)
    if (t > this.nextBird) {
      if (altNorm < 0.78) this.chirp3D(canyonFactor);
      this.nextBird = t + (altNorm > 0.45 ? 5 : 2.2) + Math.random() * 6;
    }

    // 7. Trilha procedural com eco no cânion
    if (this.musicOn && t > this.nextChord) { this.playChord(); this.nextChord = t + 8; }
    if (this.musicOn && t > this.nextShaker) {
      const c = this.ctx.currentTime;
      for (let i = 0; i < 8; i++) this.shaker(c + i * 0.5, i % 4 === 0);
      this.nextShaker = t + 4 + (Math.random() < 0.5 ? 4 : 0);
    }
    if (this.musicOn && t > this.nextFlute) { this.playPhrase(); this.nextFlute = t + 14 + Math.random() * 10; }

    this.trickle.gain.setTargetAtTime(Math.max(0, 1 - distWater / 25) * 0.05, now, 0.3);
    if (Math.random() < 0.25) this.trickleFilter.frequency.setValueAtTime(900 + Math.random() * 2600, now);
  }

  /** Canto de ave posicionado em 3D ao redor de Ka e refletido no cânion */
  private chirp3D(canyonFactor: number) {
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const p = this.createPanner(6, 70, 1.0);
    const angle = Math.random() * Math.PI * 2;
    const dist = 8 + Math.random() * 18;
    this.setNodePos(
      p,
      this.lastListenerPos.x + Math.cos(angle) * dist,
      this.lastListenerPos.y + 3 + Math.random() * 7,
      this.lastListenerPos.z + Math.sin(angle) * dist,
      now,
    );
    const base = 2100 + Math.random() * 1800;
    o.frequency.setValueAtTime(base, now);
    o.frequency.exponentialRampToValueAtTime(base * (0.6 + Math.random() * 0.8), now + 0.14);
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(0.065, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
    o.connect(g);
    g.connect(p);
    p.connect(this.master);
    if (canyonFactor > 0.2) p.connect(this.canyonReverbSend);
    o.start(now);
    o.stop(now + 0.24);
  }
}
