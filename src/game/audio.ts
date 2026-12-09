// Sistema de áudio 3D espacial procedural com WebAudio:
// - Espacialização 3D (AudioListener + PannerNode) sincronizada com a câmera/posição de Ka.
// - Vento multicamada responsivo à altitude no Monte Roraima / Auyantepuy (brisa de sabana → rajadas fortes e assobio de cume).
// - Reverberação física de cânion (ConvolverNode procedural estéreo + ecos laterais em paredes rochosas).

export interface SpatialAudioContext {
  listenerPos: { x: number; y: number; z: number };
  listenerForward: { x: number; y: number; z: number };
  listenerUp: { x: number; y: number; z: number };
  waterfallPos: { x: number; y: number; z: number };
  waterfallBasePos?: { x: number; y: number; z: number };
  riverPos?: { x: number; y: number; z: number };
  altitude: number;
  nearWall: number;
  inCanyon: number;
  windSpeed?: number;
  rainIntensity?: number;
  fogDensity?: number;
  nightFactor?: number;
  /** Densidade local de vegetação densa / mata de galeria (0 = rocha/sabana aberta, 1 = selva fechada) */
  vegetationDensity?: number;
  /** Proximidade aos rios Carrao/Churún e margens da Laguna de Canaima (0 = distante, 1 = na margem) */
  riverProximity?: number;
  /** Posição 3D da mata densa mais próxima para direcionar pássaros e grilos quando em área aberta */
  foliagePos?: { x: number; y: number; z: number };
}

export class Ambience {
  ctx: AudioContext | null = null;
  private master!: GainNode;
  private fall!: GainNode;
  private fallRumble!: GainNode;
  private fallPanner!: PannerNode;
  private fallSplash!: GainNode;
  private fallSplashPanner!: PannerNode;
  private river!: GainNode;
  private riverPanner!: PannerNode;
  private rain!: GainNode;
  private rainFilter!: BiquadFilterNode;
  private jungle!: GainNode;
  private junglePanner!: PannerNode;
  private cricketsL!: GainNode;
  private cricketsPannerL!: PannerNode;
  private cricketsR!: GainNode;
  private cricketsPannerR!: PannerNode;
  private cicadas!: GainNode;
  private cicadasPanner!: PannerNode;
  private riverInsects!: GainNode;
  private riverInsectsPanner!: PannerNode;
  private sabanaWind!: GainNode;
  private sabanaWindFilter!: BiquadFilterNode;
  private sabanaWindPanner!: PannerNode;
  private nextBird = 0;
  private nextCricket = 0;
  private nextNightFrog = 0;
  private music!: GainNode;

  // Camadas de vento responsivo à altitude (Vale/Sabana → Encosta/Rampa → Cume do Monte Roraima)
  private windLow!: GainNode;
  private windLowFilter!: BiquadFilterNode;
  private windHigh!: GainNode;
  private windHighFilter!: BiquadFilterNode;
  private windHighPanner!: PannerNode;
  private windHowl!: GainNode;
  private windHowlFilter!: BiquadFilterNode;
  private windHowlPanner!: PannerNode;

  private trickle!: GainNode;
  private trickleFilter!: BiquadFilterNode;
  private tricklePanner!: PannerNode;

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
  private lastVegetationDensity = 0.5;
  private lastRiverProximity = 0;
  private lastWaterfallProximity = 0;
  private lastAltitudeZone: 'vale' | 'encosta' | 'cume' = 'vale';

  volume = 0.6;
  musicOn = true;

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
    if (this.ctx) { this.ctx.resume(); return; }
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

    // Cachoeira 3D espacializada (Salto Ángel: rugido sub-grave + cortina alta + poza de impacto na base)
    this.fallPanner = this.createPanner(46, 720, 0.82);
    this.fallPanner.connect(this.master);
    this.fallPanner.connect(this.canyonReverbSend);
    this.fall = mk(520, 'lowpass', 0.68, this.fallPanner);
    this.fallRumble = mk(125, 'lowpass', 0.85, this.fallPanner);

    this.fallSplashPanner = this.createPanner(20, 310, 1.0);
    this.fallSplashPanner.connect(this.master);
    this.fallSplashPanner.connect(this.canyonReverbSend);
    this.fallSplash = mk(1650, 'bandpass', 0.65, this.fallSplashPanner);

    // Rio 3D posicional acompanhando o ponto mais próximo do leito Carrao/Churún
    this.riverPanner = this.createPanner(10, 140, 1.15);
    this.riverPanner.connect(this.master);
    this.riverPanner.connect(this.canyonReverbSend);
    this.river = mk(880, 'bandpass', 0.45, this.riverPanner);

    // Chuva leve de montanha (filtro modulável conforme intensidade e neblina)
    {
      const src = this.ctx.createBufferSource(); src.buffer = noise; src.loop = true;
      this.rainFilter = this.ctx.createBiquadFilter();
      this.rainFilter.type = 'highpass'; this.rainFilter.frequency.value = 2600;
      this.rain = this.ctx.createGain(); this.rain.gain.value = 0;
      src.connect(this.rainFilter); this.rainFilter.connect(this.rain); this.rain.connect(this.master);
      src.start();
    }

    // Coro de selva / folhagem úmida espacializado na copa ao redor
    {
      const src = this.ctx.createBufferSource(); src.buffer = noise; src.loop = true; src.playbackRate.value = 1.85;
      const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 4400; f.Q.value = 4.2;
      this.jungle = this.ctx.createGain(); this.jungle.gain.value = 0;
      this.junglePanner = this.createPanner(8, 95, 0.8);
      src.connect(f); f.connect(this.jungle); this.jungle.connect(this.junglePanner);
      this.junglePanner.connect(this.master);
      src.start();
    }

    // Coro espacial 3D de grilos tropicais (dois emissores HRTF em sub-bosque com estridulação rítmica real)
    {
      const cBuf = this.cricketBuffer();
      const mkCricketBed = (rate: number, freq: number) => {
        const src = this.ctx!.createBufferSource();
        src.buffer = cBuf;
        src.loop = true;
        src.playbackRate.value = rate;
        const bp = this.ctx!.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = freq;
        bp.Q.value = 3.2;
        const g = this.ctx!.createGain();
        g.gain.value = 0;
        const panner = this.createPanner(5, 78, 1.05);
        src.connect(bp); bp.connect(g); g.connect(panner);
        panner.connect(this.master);
        src.start(0, Math.random() * 1.8);
        return { g, panner };
      };
      const left = mkCricketBed(1.0, 4450);
      this.cricketsL = left.g;
      this.cricketsPannerL = left.panner;
      const right = mkCricketBed(1.09, 4920);
      this.cricketsR = right.g;
      this.cricketsPannerR = right.panner;
    }

    // Cigarras nativas de Canaima (Quesada gigas) espacializadas nas copas ensolaradas da mata densa
    {
      const src = this.ctx.createBufferSource();
      src.buffer = this.cicadaBuffer();
      src.loop = true;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 6650;
      bp.Q.value = 2.6;
      this.cicadas = this.ctx.createGain();
      this.cicadas.gain.value = 0;
      this.cicadasPanner = this.createPanner(7, 88, 0.95);
      src.connect(bp); bp.connect(this.cicadas); this.cicadas.connect(this.cicadasPanner);
      this.cicadasPanner.connect(this.master);
      src.start(0, Math.random() * 2.0);
    }

    // Insetos ribeirinhos nativos (libélulas, esperanças e micro-coro úmido) ancorados na margem dos rios Carrao/Churún
    {
      const src = this.ctx.createBufferSource();
      src.buffer = this.riverInsectBuffer();
      src.loop = true;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 3150;
      bp.Q.value = 2.1;
      this.riverInsects = this.ctx.createGain();
      this.riverInsects.gain.value = 0;
      this.riverInsectsPanner = this.createPanner(5, 68, 1.12);
      src.connect(bp); bp.connect(this.riverInsects); this.riverInsects.connect(this.riverInsectsPanner);
      this.riverInsectsPanner.connect(this.master);
      src.start(0, Math.random() * 1.4);
    }

    // Viento cálido barriendo los pastizales abiertos de la Gran Sabana (emisor 3D dedicado)
    {
      const src = this.ctx.createBufferSource(); src.buffer = noise; src.loop = true; src.playbackRate.value = 0.92;
      this.sabanaWindFilter = this.ctx.createBiquadFilter();
      this.sabanaWindFilter.type = 'bandpass'; this.sabanaWindFilter.frequency.value = 540; this.sabanaWindFilter.Q.value = 1.6;
      this.sabanaWind = this.ctx.createGain(); this.sabanaWind.gain.value = 0;
      this.sabanaWindPanner = this.createPanner(7, 110, 0.85);
      src.connect(this.sabanaWindFilter); this.sabanaWindFilter.connect(this.sabanaWind);
      this.sabanaWind.connect(this.sabanaWindPanner);
      this.sabanaWindPanner.connect(this.master);
      src.start();
    }

    this.music = this.ctx.createGain();
    this.music.gain.value = this.musicOn ? 0.11 : 0;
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

    // Camada 3: assobio fino de vento cortando rochas e fendas no cume do Monte Roraima (emissor 3D independente)
    {
      const src = this.ctx.createBufferSource(); src.buffer = noise; src.loop = true; src.playbackRate.value = 1.5;
      this.windHowlFilter = this.ctx.createBiquadFilter();
      this.windHowlFilter.type = 'bandpass'; this.windHowlFilter.frequency.value = 980; this.windHowlFilter.Q.value = 7.5;
      this.windHowl = this.ctx.createGain(); this.windHowl.gain.value = 0;
      this.windHowlPanner = this.createPanner(5, 110, 0.75);
      src.connect(this.windHowlFilter); this.windHowlFilter.connect(this.windHowl);
      this.windHowl.connect(this.windHowlPanner);
      this.windHowlPanner.connect(this.master);
      this.windHowlPanner.connect(this.echoSend);
      src.start();
    }

    // Água escorrendo entre pedras e margens (espacializada 3D na direção do rio/cachoeira)
    {
      const src = this.ctx.createBufferSource(); src.buffer = noise; src.loop = true;
      this.trickleFilter = this.ctx.createBiquadFilter();
      this.trickleFilter.type = 'bandpass'; this.trickleFilter.frequency.value = 1800; this.trickleFilter.Q.value = 9;
      this.trickle = this.ctx.createGain(); this.trickle.gain.value = 0;
      this.tricklePanner = this.createPanner(5, 70, 1.1);
      src.connect(this.trickleFilter); this.trickleFilter.connect(this.trickle);
      this.trickle.connect(this.tricklePanner);
      this.tricklePanner.connect(this.master);
      this.tricklePanner.connect(this.echoSend);
      this.tricklePanner.connect(this.canyonReverbSend);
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

  setMusic(on: boolean) { this.musicOn = on; if (this.music) this.music.gain.value = on ? 0.11 : 0; }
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

  /** Buffer procedural de estridulação rítmica de grilos tropicais da Gran Sabana e Canaima. */
  private cb: AudioBuffer | null = null;
  private cricketBuffer() {
    if (this.cb) return this.cb;
    const ctx = this.ctx!;
    const sr = ctx.sampleRate;
    const dur = 3.2;
    const len = Math.floor(sr * dur);
    const b = ctx.createBuffer(1, len, sr);
    const d = b.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      // 2 famílias de grilos com cadências ligeiramente defasadas (pulsos de asas em ~34 Hz e ~41 Hz)
      const cycleA = t % 0.64;
      const gateA = cycleA < 0.24 ? Math.sin((cycleA / 0.24) * Math.PI) : 0;
      const pulseA = Math.pow(Math.max(0, Math.sin(2 * Math.PI * 34 * t)), 1.6);
      const carrierA = Math.sin(2 * Math.PI * 4380 * t) * 0.72 + Math.sin(2 * Math.PI * 8760 * t) * 0.28;

      const cycleB = (t + 0.31) % 0.82;
      const gateB = cycleB < 0.18 ? Math.sin((cycleB / 0.18) * Math.PI) : 0;
      const pulseB = Math.pow(Math.max(0, Math.sin(2 * Math.PI * 42 * t)), 1.8);
      const carrierB = Math.sin(2 * Math.PI * 4860 * t) * 0.8 + Math.sin(2 * Math.PI * 9720 * t) * 0.2;

      const chirp = gateA * pulseA * carrierA * 0.55 + gateB * pulseB * carrierB * 0.42;
      // Micro-fade nas bordas para loop perfeito sem cliques
      const edge = Math.min(1, i / 400, (len - 1 - i) / 400);
      d[i] = chirp * edge;
    }
    this.cb = b;
    return b;
  }

  /** Buffer procedural de cigarras tropicais da selva amazônica de Canaima (trinado metálico crescente). */
  private cicadaBuf: AudioBuffer | null = null;
  private cicadaBuffer() {
    if (this.cicadaBuf) return this.cicadaBuf;
    const ctx = this.ctx!;
    const sr = ctx.sampleRate;
    const dur = 3.8;
    const len = Math.floor(sr * dur);
    const b = ctx.createBuffer(1, len, sr);
    const d = b.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      // Envoltória orgânica de cigarra: sobe gradualmente, vibra e descansa
      const swell = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin((t / dur) * Math.PI * 2 - Math.PI * 0.5), 1.4);
      const buzz = 0.65 + 0.35 * Math.sin(2 * Math.PI * 22 * t) * Math.cos(2 * Math.PI * 7.5 * t);
      const carrier =
        Math.sin(2 * Math.PI * 6320 * t) * 0.55 +
        Math.sin(2 * Math.PI * 7040 * t) * 0.30 +
        Math.sin(2 * Math.PI * 3160 * t) * 0.15;
      const edge = Math.min(1, i / 500, (len - 1 - i) / 500);
      d[i] = carrier * buzz * swell * 0.52 * edge;
    }
    this.cicadaBuf = b;
    return b;
  }

  /** Buffer procedural de insetos ribeirinhos (zumbido delicado de asas + estalos suaves de esperanças na margem). */
  private riverInsBuf: AudioBuffer | null = null;
  private riverInsectBuffer() {
    if (this.riverInsBuf) return this.riverInsBuf;
    const ctx = this.ctx!;
    const sr = ctx.sampleRate;
    const dur = 2.9;
    const len = Math.floor(sr * dur);
    const b = ctx.createBuffer(1, len, sr);
    const d = b.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const humEnv = 0.4 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(2 * Math.PI * 0.68 * t), 1.6);
      const wing = Math.sin(2 * Math.PI * 2650 * t + 0.6 * Math.sin(2 * Math.PI * 46 * t)) * 0.38;
      const katydidCycle = t % 0.95;
      const katydidGate = katydidCycle < 0.11 ? Math.sin((katydidCycle / 0.11) * Math.PI) : 0;
      const katydid = katydidGate * Math.sin(2 * Math.PI * 3580 * t) * Math.pow(Math.max(0, Math.sin(2 * Math.PI * 58 * t)), 1.5) * 0.55;
      const edge = Math.min(1, i / 400, (len - 1 - i) / 400);
      d[i] = (wing * humEnv + katydid) * 0.55 * edge;
    }
    this.riverInsBuf = b;
    return b;
  }

  setVolume(v: number) { this.volume = v; if (this.master) this.master.gain.value = v; }

  getState() {
    return {
      altitudeNorm: this.lastAltitudeNorm,
      altitudeZone: this.lastAltitudeZone,
      canyonFactor: this.lastCanyonFactor,
      vegetationDensity: this.lastVegetationDensity,
      riverProximity: this.lastRiverProximity,
      waterfallProximity: this.lastWaterfallProximity,
      running: this.ctx?.state === 'running',
    };
  }

  /**
   * Atualiza o áudio posicional 3D dinâmico conforme a altitude no Monte Roraima
   * (vale/selva baixa → encosta/cânion → ventos fortes no cume) e a distância real
   * para a cachoeira e o rio.
   */
  update(
    t: number,
    distFall: number,
    distWater: number,
    raining: boolean,
    spatial: SpatialAudioContext,
  ) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // 1. Sincroniza ouvinte 3D e fontes espaciais de água (cachoeira alta, poza base e rio)
    this.updateListener(spatial, now);
    this.setNodePos(this.fallPanner, spatial.waterfallPos.x, spatial.waterfallPos.y, spatial.waterfallPos.z, now);
    const basePos = spatial.waterfallBasePos ?? { x: spatial.waterfallPos.x, y: 2.0, z: spatial.waterfallPos.z + 12 };
    this.setNodePos(this.fallSplashPanner, basePos.x, basePos.y, basePos.z, now);
    const rPos = spatial.riverPos ?? { x: spatial.listenerPos.x, y: 0.5, z: spatial.listenerPos.z };
    this.setNodePos(this.riverPanner, rPos.x, rPos.y, rPos.z, now);
    this.setNodePos(this.tricklePanner, rPos.x, Math.max(0.5, spatial.listenerPos.y - 1.2), rPos.z, now);

    // 2. Perfis de altitude, proximidade do Salto Ángel e densidade real de vegetação densa
    const altNorm = Math.min(1, Math.max(0, spatial.altitude / 175));
    const lowlandFactor = Math.max(0, 1 - Math.max(0, spatial.altitude - 18) / 48);
    const summitFactor = Math.min(1, Math.max(0, (spatial.altitude - 115) / 55));
    const windBoost = Math.min(1.8, 1 + (spatial.windSpeed ?? 0) * 0.25);
    const canyonFactor = Math.min(1, Math.max(spatial.nearWall, spatial.inCanyon, altNorm > 0.22 && altNorm < 0.85 ? 0.55 : 0));
    const fogDamp = 1 - Math.min(0.35, (spatial.fogDensity ?? 0) * 0.35);
    const vegDensity = Math.min(1, Math.max(0, spatial.vegetationDensity ?? lowlandFactor * 0.72));
    const riverProx = Math.min(1, Math.max(0, spatial.riverProximity ?? Math.max(0, 1 - distWater / 58)));
    const waterfallProx = Math.min(1, Math.max(0, 1 - Math.max(0, distFall - 28) / 360));
    this.lastAltitudeNorm = altNorm;
    this.lastCanyonFactor = canyonFactor;
    this.lastVegetationDensity = vegDensity;
    this.lastRiverProximity = riverProx;
    this.lastWaterfallProximity = waterfallProx;
    this.lastAltitudeZone = spatial.altitude > 135 ? 'cume' : spatial.altitude > 40 ? 'encosta' : 'vale';

    // 3. Salto Ángel 3D (estrondo constante da queda + vibração grave + spray na poza), rio 3D e chuva
    const fallGain = (0.04 + Math.pow(waterfallProx, 1.25) * 0.48 + Math.min(0.56, 185 / Math.max(distFall, 22)) * 0.62);
    const rumbleGain = Math.min(1, 140 / Math.max(distFall, 24)) * (0.28 + waterfallProx * 0.54);
    const baseDist = Math.hypot(
      spatial.listenerPos.x - basePos.x,
      spatial.listenerPos.y - basePos.y,
      spatial.listenerPos.z - basePos.z,
    );
    const splashGain = Math.min(1, 95 / Math.max(baseDist, 14)) * 0.38;
    this.fall.gain.setTargetAtTime(Math.min(1.05, fallGain), now, 0.24);
    this.fallRumble.gain.setTargetAtTime(rumbleGain, now, 0.26);
    this.fallSplash.gain.setTargetAtTime(splashGain, now, 0.24);
    this.river.gain.setTargetAtTime(Math.max(0, 1 - distWater / 54) * 0.31, now, 0.3);

    const rainAmt = spatial.rainIntensity ?? (raining ? 0.65 : 0);
    this.rain.gain.setTargetAtTime(rainAmt * 0.22, now, 0.7);
    this.rainFilter.frequency.setTargetAtTime(3200 - rainAmt * 850 - (spatial.fogDensity ?? 0) * 450, now, 0.5);

    // 4. Fauna nativa de Canaima vinculada à vegetação densa e proximidade de rios
    const night = Math.min(1, Math.max(0, spatial.nightFactor ?? 0));
    const foliageAnchor = spatial.foliagePos ?? {
      x: spatial.listenerPos.x + Math.cos(t * 0.16) * 12,
      y: spatial.listenerPos.y + 1.5,
      z: spatial.listenerPos.z + Math.sin(t * 0.16) * 12,
    };
    const waterfallMask = 1 - waterfallProx * 0.32;
    const jungleRainMute = Math.max(0.24, 1 - rainAmt * 0.72);
    const habitatRichness = Math.min(1, Math.max(vegDensity, riverProx * 0.85));

    const jungleAngle = t * 0.16;
    this.setNodePos(
      this.junglePanner,
      foliageAnchor.x * 0.45 + (spatial.listenerPos.x + Math.cos(jungleAngle) * 12) * 0.55,
      spatial.listenerPos.y + 3.2,
      foliageAnchor.z * 0.45 + (spatial.listenerPos.z + Math.sin(jungleAngle) * 12) * 0.55,
      now,
    );
    const junglePulse = 0.68 + 0.32 * Math.sin(t * 0.85) * Math.cos(t * 0.29);
    const densePresence = Math.max(lowlandFactor * 0.22, habitatRichness);
    this.jungle.gain.setTargetAtTime(
      densePresence * (0.018 + vegDensity * 0.036 + night * 0.018) * junglePulse * jungleRainMute * fogDamp * waterfallMask,
      now,
      0.45,
    );

    // Dois bancos 3D de grilos tropicais posicionados na vegetação densa e margens úmidas
    const crAngleL = t * 0.11 + 0.6;
    const crAngleR = -t * 0.09 + 2.4;
    const crDist = 14 - habitatRichness * 7.5;
    this.setNodePos(
      this.cricketsPannerL,
      foliageAnchor.x * (1 - vegDensity * 0.65) + (spatial.listenerPos.x + Math.cos(crAngleL) * crDist) * (vegDensity * 0.65),
      Math.max(0.5, spatial.listenerPos.y - 0.7),
      foliageAnchor.z * (1 - vegDensity * 0.65) + (spatial.listenerPos.z + Math.sin(crAngleL) * crDist) * (vegDensity * 0.65),
      now,
    );
    this.setNodePos(
      this.cricketsPannerR,
      rPos.x * (riverProx * 0.55) + (spatial.listenerPos.x + Math.cos(crAngleR) * crDist) * (1 - riverProx * 0.55),
      Math.max(0.5, spatial.listenerPos.y - 0.5),
      rPos.z * (riverProx * 0.55) + (spatial.listenerPos.z + Math.sin(crAngleR) * crDist) * (1 - riverProx * 0.55),
      now,
    );
    const cricketTimeMul = 0.55 + night * 0.85;
    const cricketSwell = 0.78 + 0.22 * Math.sin(t * 0.42);
    const cricketBase = Math.pow(habitatRichness, 1.1) * (0.050 * cricketTimeMul) * cricketSwell * jungleRainMute * fogDamp * waterfallMask;
    this.cricketsL.gain.setTargetAtTime(cricketBase, now, 0.42);
    this.cricketsR.gain.setTargetAtTime(cricketBase * (0.85 + 0.25 * Math.cos(t * 0.31)), now, 0.42);

    // Cigarras diurnas nas copas densas (Quesada gigas): ativas com sol/calor em mata fechada
    this.setNodePos(
      this.cicadasPanner,
      foliageAnchor.x * 0.55 + (spatial.listenerPos.x + Math.cos(t * 0.08 + 1.4) * 14) * 0.45,
      spatial.listenerPos.y + 6.0,
      foliageAnchor.z * 0.55 + (spatial.listenerPos.z + Math.sin(t * 0.08 + 1.4) * 14) * 0.45,
      now,
    );
    const dayWarmth = Math.max(0, 1 - night * 1.25);
    const cicadaSwell = 0.55 + 0.45 * Math.sin(t * 0.24 + 0.5);
    const cicadaGain = Math.pow(vegDensity, 1.25) * dayWarmth * lowlandFactor * 0.036 * cicadaSwell * jungleRainMute * fogDamp * waterfallMask;
    this.cicadas.gain.setTargetAtTime(cicadaGain, now, 0.55);

    // Insetos ribeirinhos ancorados diretamente no leito/margem do rio (intensificam perto da água)
    this.setNodePos(
      this.riverInsectsPanner,
      rPos.x + Math.cos(t * 0.35) * 4.5,
      rPos.y + 1.2,
      rPos.z + Math.sin(t * 0.35) * 4.5,
      now,
    );
    const riverInsectGain = Math.pow(riverProx, 1.15) * (0.044 + night * 0.022) * (0.72 + 0.28 * Math.sin(t * 0.62)) * jungleRainMute * fogDamp * waterfallMask;
    this.riverInsects.gain.setTargetAtTime(riverInsectGain, now, 0.4);

    const sabanaAngle = -t * 0.14 + 0.9;
    this.setNodePos(
      this.sabanaWindPanner,
      spatial.listenerPos.x + Math.cos(sabanaAngle) * 16,
      spatial.listenerPos.y + 1.8,
      spatial.listenerPos.z + Math.sin(sabanaAngle) * 16,
      now,
    );
    const sabanaWave = 0.52 + 0.48 * Math.sin(t * 0.34 + 0.7) * Math.cos(t * 0.19);
    const openSavannaWeight = lowlandFactor * (1.05 - vegDensity * 0.42);
    this.sabanaWind.gain.setTargetAtTime(openSavannaWeight * 0.075 * sabanaWave * windBoost, now, 0.45);
    this.sabanaWindFilter.frequency.setTargetAtTime(380 + sabanaWave * 360 + (spatial.windSpeed ?? 0) * 180, now, 0.45);

    // 5. Vento 3D estratificado por altitude: brisa mansa no vale → rajadas fortes e uivo no topo
    const gustSlow = 0.55 + 0.45 * Math.sin(t * 0.27) * Math.sin(t * 0.091 + 1.3);
    const gustFast = 0.5 + 0.5 * Math.sin(t * 0.72 + 2.1) * Math.cos(t * 0.33);
    const rainMul = 1 + rainAmt * 0.38;

    this.windLow.gain.setTargetAtTime((0.04 + altNorm * 0.20 + summitFactor * 0.14) * gustSlow * rainMul * windBoost, now, 0.4);
    this.windLowFilter.frequency.setTargetAtTime(210 + altNorm * 230 + summitFactor * 140 + gustSlow * 160, now, 0.5);

    const windAngle = t * (0.24 + altNorm * 0.48 + summitFactor * 0.25);
    const windR = 7.8 - altNorm * 2.6;
    this.setNodePos(
      this.windHighPanner,
      spatial.listenerPos.x + Math.cos(windAngle) * windR,
      spatial.listenerPos.y + 1.4 + altNorm * 2.2,
      spatial.listenerPos.z + Math.sin(windAngle) * windR,
      now,
    );
    const highIntensity = Math.pow(altNorm, 1.1) * 0.24 + summitFactor * 0.16 + canyonFactor * 0.05;
    this.windHigh.gain.setTargetAtTime(highIntensity * (0.48 + 0.52 * gustFast) * rainMul * windBoost, now, 0.35);
    this.windHighFilter.frequency.setTargetAtTime(480 + altNorm * 560 + summitFactor * 260 + gustFast * 300, now, 0.4);

    const howlAngle = -t * 0.31 + 1.8;
    this.setNodePos(
      this.windHowlPanner,
      spatial.listenerPos.x + Math.cos(howlAngle) * 11,
      spatial.listenerPos.y + 2.5,
      spatial.listenerPos.z + Math.sin(howlAngle) * 11,
      now,
    );
    const howlFactor = Math.max(0, (altNorm - 0.18) / 0.82);
    this.windHowl.gain.setTargetAtTime(
      (howlFactor * (0.045 + canyonFactor * 0.045) + summitFactor * 0.065) * gustFast * gustSlow,
      now,
      0.4,
    );
    this.windHowlFilter.frequency.setTargetAtTime(760 + altNorm * 520 + Math.sin(t * 0.55) * 210, now, 0.5);

    // 6. Reverberação de cânion + eco entre paredões
    this.canyonReverbSend.gain.setTargetAtTime(0.06 + canyonFactor * 0.48 + altNorm * 0.14, now, 0.45);
    this.echoSend.gain.setTargetAtTime(0.08 + canyonFactor * 0.42 + summitFactor * 0.12, now, 0.45);

    // 7. Fauna 3D responsiva à vegetação densa e rios: pássaros amazônicos, grilos e rãs ribeirinhas
    if (t > this.nextBird) {
      if (altNorm < 0.72 && night < 0.78 && habitatRichness > 0.08) {
        const birdAmp = (0.38 + habitatRichness * 0.84) * fogDamp * (1 - night * 0.62) * jungleRainMute * waterfallMask;
        this.amazonBird3D(canyonFactor, birdAmp, habitatRichness, foliageAnchor, riverProx);
      }
      const baseGap = 4.9 - habitatRichness * 3.5 + (altNorm > 0.45 ? 2.4 : 0);
      this.nextBird = t + Math.max(0.95, baseGap) + Math.random() * (3.5 - habitatRichness * 1.4);
    }
    if (t > this.nextCricket) {
      if (altNorm < 0.68 && habitatRichness > 0.20 && rainAmt < 0.65) {
        const crAmp = (0.35 + habitatRichness * 0.85) * (0.65 + night * 0.55) * fogDamp * waterfallMask;
        this.cricketChirp3D(canyonFactor, crAmp, habitatRichness, foliageAnchor);
      }
      const crGap = 3.3 - habitatRichness * 2.2 - night * 0.6;
      this.nextCricket = t + Math.max(0.65, crGap) + Math.random() * 2.1;
    }
    if (night > 0.32 && altNorm < 0.65 && (riverProx > 0.22 || vegDensity > 0.25) && t > this.nextNightFrog) {
      const frogBoost = Math.max(vegDensity * 0.75, riverProx * 1.05);
      this.nightFrog3D(canyonFactor, night * (0.42 + frogBoost * 0.75) * fogDamp * waterfallMask);
      this.nextNightFrog = t + Math.max(1.0, 2.4 - frogBoost * 1.15) + Math.random() * 2.6;
    }

    // 8. Trilha procedural com eco no cânion
    if (this.musicOn && t > this.nextChord) { this.playChord(); this.nextChord = t + 8; }
    if (this.musicOn && t > this.nextShaker) {
      const c = this.ctx.currentTime;
      for (let i = 0; i < 8; i++) this.shaker(c + i * 0.5, i % 4 === 0);
      this.nextShaker = t + 4 + (Math.random() < 0.5 ? 4 : 0);
    }
    if (this.musicOn && t > this.nextFlute) { this.playPhrase(); this.nextFlute = t + 14 + Math.random() * 10; }

    this.trickle.gain.setTargetAtTime(Math.max(0, 1 - distWater / 26) * 0.065, now, 0.3);
    if (Math.random() < 0.25) this.trickleFilter.frequency.setValueAtTime(900 + Math.random() * 2600, now);
  }

  /** Cantos de aves amazónicas y guayanesas posicionados en 3D (Campanero, Turpial, Guacamaya, Gallito, Cristofué). */
  private amazonBird3D(
    canyonFactor: number,
    ampScale = 1.0,
    vegDensity = 0.6,
    foliageAnchor?: { x: number; y: number; z: number },
    riverProx = 0.0,
  ) {
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const p = this.createPanner(7, 92, 1.0);
    const angle = Math.random() * Math.PI * 2;
    const dist = (18 - vegDensity * 10) + Math.random() * 18;
    const anchorWeight = Math.max(0, 0.65 - vegDensity * 0.55);
    const bx = foliageAnchor
      ? foliageAnchor.x * anchorWeight + (this.lastListenerPos.x + Math.cos(angle) * dist) * (1 - anchorWeight)
      : this.lastListenerPos.x + Math.cos(angle) * dist;
    const bz = foliageAnchor
      ? foliageAnchor.z * anchorWeight + (this.lastListenerPos.z + Math.sin(angle) * dist) * (1 - anchorWeight)
      : this.lastListenerPos.z + Math.sin(angle) * dist;
    this.setNodePos(p, bx, this.lastListenerPos.y + 4 + Math.random() * 9, bz, now);
    p.connect(this.master);
    if (canyonFactor > 0.15) p.connect(this.canyonReverbSend);

    const species = riverProx > 0.4 && Math.random() < 0.34 ? 4 : Math.floor(Math.random() * 5);
    if (species === 4) {
      // Cristofué / Bem-te-vi venezuelano (Pitangus sulphuratus) — canto característico próximo a rios e morichais
      const syllables = [
        { dt: 0.0, f0: 1920, f1: 2180, dur: 0.09 },
        { dt: 0.12, f0: 2100, f1: 2420, dur: 0.08 },
        { dt: 0.23, f0: 2680, f1: 1840, dur: 0.20 },
      ];
      for (const s of syllables) {
        const t0 = now + s.dt;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(s.f0, t0);
        o.frequency.exponentialRampToValueAtTime(s.f1, t0 + s.dur);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.056 * ampScale, t0 + 0.014);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + s.dur);
        o.connect(g); g.connect(p);
        o.start(t0); o.stop(t0 + s.dur + 0.03);
      }
      return;
    }
    if (species === 0) {
      // Pájaro campanero (Procnias albus): timbre metálico cristalino icónico del Escudo Guayanés
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const g = ctx.createGain();
      o1.type = 'sine';
      o2.type = 'triangle';
      const f0 = 2680 + Math.random() * 280;
      o1.frequency.setValueAtTime(f0, now);
      o2.frequency.setValueAtTime(f0 * 2.02, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.068 * ampScale, now + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);
      o1.connect(g); o2.connect(g); g.connect(p);
      o1.start(now); o2.start(now);
      o1.stop(now + 0.68); o2.stop(now + 0.68);
    } else if (species === 1) {
      // Turpial / ave melodiosa de sabana: arpegio corto de 3 notas claras
      const notes = [1760, 2217, 2637];
      notes.forEach((f, idx) => {
        const t0 = now + idx * 0.11;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(f * (0.95 + Math.random() * 0.1), t0);
        o.frequency.exponentialRampToValueAtTime(f * 1.08, t0 + 0.09);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.052 * ampScale, t0 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14);
        o.connect(g); g.connect(p);
        o.start(t0); o.stop(t0 + 0.16);
      });
    } else if (species === 2) {
      // Guacamaya amazónica lejana: graznido armónico cálido filtrado
      const o = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(680 + Math.random() * 140, now);
      o.frequency.exponentialRampToValueAtTime(420, now + 0.26);
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(1450, now);
      flt.Q.value = 3.2;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.042 * ampScale, now + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      o.connect(flt); flt.connect(g); g.connect(p);
      o.start(now); o.stop(now + 0.32);
    } else {
      // Gallito de las rocas / trino rápido de dos pulsos en la selva de galería
      for (let pulse = 0; pulse < 2; pulse++) {
        const t0 = now + pulse * 0.14;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        const base = 2150 + Math.random() * 1400;
        o.frequency.setValueAtTime(base, t0);
        o.frequency.exponentialRampToValueAtTime(base * (0.68 + Math.random() * 0.65), t0 + 0.11);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.055 * ampScale, t0 + 0.018);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14);
        o.connect(g); g.connect(p);
        o.start(t0); o.stop(t0 + 0.16);
      }
    }
  }

  /** Grilo tropical individual espacializado em 3D no sub-bosque (estridulação de 3 a 4 pulsos cristalinos). */
  private cricketChirp3D(
    canyonFactor: number,
    ampScale = 1.0,
    vegDensity = 0.6,
    foliageAnchor?: { x: number; y: number; z: number },
  ) {
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const p = this.createPanner(3.5, 42, 1.2);
    const angle = Math.random() * Math.PI * 2;
    const dist = (10 - vegDensity * 5.5) + Math.random() * 7;
    const anchorWeight = Math.max(0, 0.55 - vegDensity * 0.45);
    const cx = foliageAnchor
      ? foliageAnchor.x * anchorWeight + (this.lastListenerPos.x + Math.cos(angle) * dist) * (1 - anchorWeight)
      : this.lastListenerPos.x + Math.cos(angle) * dist;
    const cz = foliageAnchor
      ? foliageAnchor.z * anchorWeight + (this.lastListenerPos.z + Math.sin(angle) * dist) * (1 - anchorWeight)
      : this.lastListenerPos.z + Math.sin(angle) * dist;
    this.setNodePos(p, cx, Math.max(0.4, this.lastListenerPos.y - 0.65), cz, now);
    p.connect(this.master);
    if (canyonFactor > 0.25) p.connect(this.canyonReverbSend);

    const carrierHz = 4150 + Math.random() * 950;
    const chirps = 3 + Math.floor(Math.random() * 2);
    for (let k = 0; k < chirps; k++) {
      const t0 = now + k * 0.068;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(carrierHz, t0);
      o.frequency.linearRampToValueAtTime(carrierHz * 1.025, t0 + 0.042);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.026 * ampScale, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.048);
      o.connect(g); g.connect(p);
      o.start(t0); o.stop(t0 + 0.055);
    }
  }

  /** Ranitas arbóreas nocturnas de Canaima posicionadas en 3D cerca del suelo húmedo. */
  private nightFrog3D(canyonFactor: number, ampScale = 1.0) {
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const p = this.createPanner(5, 55, 1.15);
    const angle = Math.random() * Math.PI * 2;
    const dist = 6 + Math.random() * 14;
    this.setNodePos(
      p,
      this.lastListenerPos.x + Math.cos(angle) * dist,
      this.lastListenerPos.y - 0.8,
      this.lastListenerPos.z + Math.sin(angle) * dist,
      now,
    );
    p.connect(this.master);
    if (canyonFactor > 0.2) p.connect(this.canyonReverbSend);

    for (let k = 0; k < 2; k++) {
      const t0 = now + k * 0.13;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      const f = 920 + Math.random() * 320;
      o.frequency.setValueAtTime(f, t0);
      o.frequency.exponentialRampToValueAtTime(f * 1.42, t0 + 0.06);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.036 * ampScale, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09);
      o.connect(g); g.connect(p);
      o.start(t0); o.stop(t0 + 0.11);
    }
  }

  /** Disparo de arma de fuego dos garimpeiros com estalo seco, sub-grave e eco no cânion. */
  gunshot(distanceMeters = 14) {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const atten = Math.max(0.2, Math.min(1.0, 1.15 - distanceMeters / 52));

    // Estalo transiente agudo (pólvora + quebra sônica)
    const crack = ctx.createBufferSource();
    crack.buffer = this.noiseBuffer();
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1650, now);
    bp.frequency.exponentialRampToValueAtTime(420, now + 0.22);
    bp.Q.value = 0.85;
    const gCrack = ctx.createGain();
    gCrack.gain.setValueAtTime(0.001, now);
    gCrack.gain.linearRampToValueAtTime(0.58 * atten, now + 0.005);
    gCrack.gain.exponentialRampToValueAtTime(0.0008, now + 0.28);
    crack.connect(bp); bp.connect(gCrack);
    gCrack.connect(this.master);
    if (this.canyonReverbSend) gCrack.connect(this.canyonReverbSend);
    if (this.echoSend) gCrack.connect(this.echoSend);
    crack.start(now); crack.stop(now + 0.30);

    // Impacto grave de recuo (kick)
    const osc = ctx.createOscillator();
    const gSub = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(175, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.15);
    gSub.gain.setValueAtTime(0.45 * atten, now);
    gSub.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(gSub); gSub.connect(this.master);
    osc.start(now); osc.stop(now + 0.18);
  }

  /** Silbido de cobra (Mapanare / Cuaima) e chocalho de Cascabel na mata. */
  snakeHiss(rattler = false) {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const n = ctx.createBufferSource();
    n.buffer = this.noiseBuffer();
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(rattler ? 6400 : 4800, now);
    hp.Q.value = rattler ? 4.2 : 2.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    if (rattler) {
      for (let i = 0; i < 6; i++) {
        g.gain.linearRampToValueAtTime(0.22, now + i * 0.075 + 0.018);
        g.gain.linearRampToValueAtTime(0.03, now + i * 0.075 + 0.06);
      }
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.50);
    } else {
      g.gain.linearRampToValueAtTime(0.24, now + 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    }
    n.connect(hp); hp.connect(g); g.connect(this.master);
    n.start(now); n.stop(now + 0.52);
  }

  /** Disparo silencioso da zarabatana Pemón com dardo de curare. */
  blowgunDart() {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const n = ctx.createBufferSource();
    n.buffer = this.noiseBuffer();
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(2900, now);
    f.frequency.exponentialRampToValueAtTime(950, now + 0.14);
    f.Q.value = 2.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    n.connect(f); f.connect(g); g.connect(this.master);
    n.start(now); n.stop(now + 0.16);
  }

  /** Bomba de fumaça / resina de proteção para sumir no mato. */
  smokeBurst() {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const n = ctx.createBufferSource();
    n.buffer = this.noiseBuffer();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1400, now);
    lp.frequency.exponentialRampToValueAtTime(220, now + 0.65);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.32, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.70);
    n.connect(lp); lp.connect(g); g.connect(this.master);
    n.start(now); n.stop(now + 0.72);
  }

  /** Zumbido harmônico da Zaranda Pemón com pitch-shift dinâmico conforme a velocidade de giro (0..1). */
  zarandaHum(speedNorm: number) {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const s = Math.max(0.05, Math.min(1, speedNorm));
    const freq = 145 + s * 365;
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const g = ctx.createGain();
    o1.type = 'triangle';
    o2.type = 'sine';
    o1.frequency.setValueAtTime(freq, now);
    o1.frequency.exponentialRampToValueAtTime(freq * 1.12, now + 0.14);
    o2.frequency.setValueAtTime(freq * 1.99, now);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.11 + s * 0.09, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    o1.connect(g); o2.connect(g); g.connect(this.master);
    o1.start(now); o2.start(now);
    o1.stop(now + 0.21); o2.stop(now + 0.21);
  }

  /** Pulso de cronômetro para missões temporizadas, curiara e conjuros. */
  timerTick(urgent = false) {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = urgent ? 'square' : 'sine';
    o.frequency.setValueAtTime(urgent ? 980 : 620, now);
    o.frequency.exponentialRampToValueAtTime(urgent ? 720 : 480, now + 0.055);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(urgent ? 0.11 : 0.055, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    o.connect(g); g.connect(this.master);
    o.start(now); o.stop(now + 0.085);
  }

  /** Ruído alto de falha em minitarefa Pemón — alerta inimigos e ecoa pelo vale. */
  noiseAlarm() {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const notes = [440, 311, 220];
    notes.forEach((f, idx) => {
      const t0 = now + idx * 0.09;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f, t0);
      o.frequency.exponentialRampToValueAtTime(f * 0.82, t0 + 0.22);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.18, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.26);
      o.connect(g); g.connect(this.master!);
      if (this.echoSend) g.connect(this.echoSend);
      o.start(t0); o.stop(t0 + 0.28);
    });
  }

  /** Sussurro místico/sombrio dos conjuros espalhados por Doña Bárbara. */
  curseWhisper() {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    [233.08, 329.63].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(f, now);
      o.frequency.linearRampToValueAtTime(f * (i === 0 ? 0.92 : 1.07), now + 0.75);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.09, now + 0.14);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
      o.connect(g); g.connect(this.master!);
      if (this.canyonReverbSend) g.connect(this.canyonReverbSend);
      o.start(now); o.stop(now + 0.88);
    });
  }
}
