import type { WeaponId } from './types';

interface GunshotProfile {
  bodyHz: number;
  subHz: number;
  subDecay: number;
  crackHz: number;
  crackQ: number;
  blastHz: number;
  blastDecay: number;
  tailSec: number;
  boltHz: number;
  boltDelay: number;
  boltGain: number;
  reverbSend: number;
  slapDelay: number;
  slapGain: number;
  drive: number;
  gain: number;
}

const GUNSHOT_PROFILES: Record<WeaponId, GunshotProfile> = {
  m4: {
    bodyHz: 940,
    subHz: 148,
    subDecay: 0.085,
    crackHz: 3100,
    crackQ: 1.25,
    blastHz: 1550,
    blastDecay: 0.145,
    tailSec: 0.34,
    boltHz: 2450,
    boltDelay: 0.022,
    boltGain: 0.16,
    reverbSend: 0.38,
    slapDelay: 0.145,
    slapGain: 0.11,
    drive: 2.3,
    gain: 0.62,
  },
  ak74: {
    bodyHz: 760,
    subHz: 122,
    subDecay: 0.105,
    crackHz: 2550,
    crackQ: 1.1,
    blastHz: 1260,
    blastDecay: 0.185,
    tailSec: 0.42,
    boltHz: 1720,
    boltDelay: 0.028,
    boltGain: 0.22,
    reverbSend: 0.42,
    slapDelay: 0.16,
    slapGain: 0.13,
    drive: 2.6,
    gain: 0.68,
  },
  stg44: {
    bodyHz: 780,
    subHz: 128,
    subDecay: 0.105,
    crackHz: 2650,
    crackQ: 1.15,
    blastHz: 1320,
    blastDecay: 0.18,
    tailSec: 0.4,
    boltHz: 1850,
    boltDelay: 0.027,
    boltGain: 0.2,
    reverbSend: 0.42,
    slapDelay: 0.155,
    slapGain: 0.12,
    drive: 2.5,
    gain: 0.66,
  },
  m11a1: {
    bodyHz: 1180,
    subHz: 195,
    subDecay: 0.048,
    crackHz: 3500,
    crackQ: 1.35,
    blastHz: 1980,
    blastDecay: 0.09,
    tailSec: 0.21,
    boltHz: 2950,
    boltDelay: 0.016,
    boltGain: 0.18,
    reverbSend: 0.28,
    slapDelay: 0.12,
    slapGain: 0.07,
    drive: 1.9,
    gain: 0.48,
  },
  uzi: {
    bodyHz: 1080,
    subHz: 176,
    subDecay: 0.058,
    crackHz: 3250,
    crackQ: 1.25,
    blastHz: 1800,
    blastDecay: 0.105,
    tailSec: 0.24,
    boltHz: 2620,
    boltDelay: 0.019,
    boltGain: 0.19,
    reverbSend: 0.3,
    slapDelay: 0.13,
    slapGain: 0.08,
    drive: 2.0,
    gain: 0.52,
  },
  tommy: {
    bodyHz: 830,
    subHz: 142,
    subDecay: 0.078,
    crackHz: 2450,
    crackQ: 1.05,
    blastHz: 1350,
    blastDecay: 0.135,
    tailSec: 0.28,
    boltHz: 1960,
    boltDelay: 0.024,
    boltGain: 0.19,
    reverbSend: 0.34,
    slapDelay: 0.14,
    slapGain: 0.1,
    drive: 2.2,
    gain: 0.56,
  },
  p90: {
    bodyHz: 1220,
    subHz: 188,
    subDecay: 0.052,
    crackHz: 3650,
    crackQ: 1.4,
    blastHz: 2150,
    blastDecay: 0.095,
    tailSec: 0.22,
    boltHz: 3050,
    boltDelay: 0.017,
    boltGain: 0.17,
    reverbSend: 0.29,
    slapDelay: 0.125,
    slapGain: 0.075,
    drive: 1.95,
    gain: 0.5,
  },
  glock17: {
    bodyHz: 1090,
    subHz: 178,
    subDecay: 0.06,
    crackHz: 3350,
    crackQ: 1.3,
    blastHz: 1820,
    blastDecay: 0.115,
    tailSec: 0.26,
    boltHz: 2780,
    boltDelay: 0.02,
    boltGain: 0.19,
    reverbSend: 0.34,
    slapDelay: 0.135,
    slapGain: 0.09,
    drive: 2.1,
    gain: 0.54,
  },
  m9: {
    bodyHz: 1120,
    subHz: 182,
    subDecay: 0.058,
    crackHz: 3420,
    crackQ: 1.32,
    blastHz: 1860,
    blastDecay: 0.11,
    tailSec: 0.25,
    boltHz: 2820,
    boltDelay: 0.019,
    boltGain: 0.18,
    reverbSend: 0.33,
    slapDelay: 0.135,
    slapGain: 0.085,
    drive: 2.05,
    gain: 0.52,
  },
  kar98k: {
    bodyHz: 580,
    subHz: 94,
    subDecay: 0.19,
    crackHz: 2250,
    crackQ: 0.95,
    blastHz: 980,
    blastDecay: 0.29,
    tailSec: 0.68,
    boltHz: 1480,
    boltDelay: 0.04,
    boltGain: 0.14,
    reverbSend: 0.58,
    slapDelay: 0.19,
    slapGain: 0.2,
    drive: 3.1,
    gain: 0.84,
  },
  m700: {
    bodyHz: 540,
    subHz: 88,
    subDecay: 0.205,
    crackHz: 2150,
    crackQ: 0.95,
    blastHz: 920,
    blastDecay: 0.31,
    tailSec: 0.72,
    boltHz: 1420,
    boltDelay: 0.042,
    boltGain: 0.15,
    reverbSend: 0.6,
    slapDelay: 0.2,
    slapGain: 0.22,
    drive: 3.2,
    gain: 0.86,
  },
  svd: {
    bodyHz: 620,
    subHz: 102,
    subDecay: 0.17,
    crackHz: 2380,
    crackQ: 1.0,
    blastHz: 1080,
    blastDecay: 0.25,
    tailSec: 0.58,
    boltHz: 1620,
    boltDelay: 0.032,
    boltGain: 0.21,
    reverbSend: 0.52,
    slapDelay: 0.18,
    slapGain: 0.17,
    drive: 2.9,
    gain: 0.78,
  },
  psg1: {
    bodyHz: 640,
    subHz: 106,
    subDecay: 0.16,
    crackHz: 2450,
    crackQ: 1.02,
    blastHz: 1120,
    blastDecay: 0.24,
    tailSec: 0.54,
    boltHz: 1690,
    boltDelay: 0.03,
    boltGain: 0.2,
    reverbSend: 0.5,
    slapDelay: 0.175,
    slapGain: 0.16,
    drive: 2.8,
    gain: 0.76,
  },
  m870: {
    bodyHz: 460,
    subHz: 78,
    subDecay: 0.22,
    crackHz: 1850,
    crackQ: 0.8,
    blastHz: 780,
    blastDecay: 0.3,
    tailSec: 0.62,
    boltHz: 1280,
    boltDelay: 0.035,
    boltGain: 0.18,
    reverbSend: 0.56,
    slapDelay: 0.185,
    slapGain: 0.19,
    drive: 3.3,
    gain: 0.88,
  },
  mossberg500: {
    bodyHz: 475,
    subHz: 80,
    subDecay: 0.21,
    crackHz: 1900,
    crackQ: 0.82,
    blastHz: 810,
    blastDecay: 0.29,
    tailSec: 0.6,
    boltHz: 1320,
    boltDelay: 0.034,
    boltGain: 0.18,
    reverbSend: 0.54,
    slapDelay: 0.18,
    slapGain: 0.18,
    drive: 3.25,
    gain: 0.86,
  },
  ithaca37: {
    bodyHz: 495,
    subHz: 84,
    subDecay: 0.2,
    crackHz: 1960,
    crackQ: 0.85,
    blastHz: 850,
    blastDecay: 0.28,
    tailSec: 0.58,
    boltHz: 1360,
    boltDelay: 0.033,
    boltGain: 0.17,
    reverbSend: 0.52,
    slapDelay: 0.175,
    slapGain: 0.17,
    drive: 3.15,
    gain: 0.84,
  },
  benelli_m4: {
    bodyHz: 515,
    subHz: 86,
    subDecay: 0.19,
    crackHz: 2050,
    crackQ: 0.88,
    blastHz: 890,
    blastDecay: 0.26,
    tailSec: 0.55,
    boltHz: 1480,
    boltDelay: 0.028,
    boltGain: 0.21,
    reverbSend: 0.5,
    slapDelay: 0.17,
    slapGain: 0.16,
    drive: 3.1,
    gain: 0.82,
  },
};

function makeSaturationCurve(drive: number): Float32Array<ArrayBuffer> {
  const samples = 512;
  const buf = new ArrayBuffer(samples * Float32Array.BYTES_PER_ELEMENT);
  const curve = new Float32Array(buf);
  const norm = Math.tanh(drive);
  for (let i = 0; i < samples; i++) {
    const x = (i / (samples - 1)) * 2 - 1;
    curve[i] = Math.tanh(x * drive) / norm;
  }
  return curve;
}

class RealisticBallisticAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private outdoorReverb: ConvolverNode | null = null;
  private outdoorReverbGain: GainNode | null = null;
  private roomReverb: ConvolverNode | null = null;
  private roomReverbGain: GainNode | null = null;
  private whiteNoise: AudioBuffer | null = null;
  private pinkNoise: AudioBuffer | null = null;
  private brownNoise: AudioBuffer | null = null;
  private satCurves = new Map<number, Float32Array<ArrayBuffer>>();
  private muted = false;

  private getSaturationCurve(drive: number): Float32Array<ArrayBuffer> {
    const key = Math.round(drive * 10);
    let curve = this.satCurves.get(key);
    if (!curve) {
      curve = makeSaturationCurve(key / 10);
      this.satCurves.set(key, curve);
    }
    return curve;
  }

  private createNoiseBuffers(ctx: AudioContext): void {
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * 1.5);

    // White noise
    const white = ctx.createBuffer(1, len, sr);
    const wData = white.getChannelData(0);
    for (let i = 0; i < len; i++) {
      wData[i] = Math.random() * 2 - 1;
    }

    // Pink noise (Paul Kellet approximation)
    const pink = ctx.createBuffer(1, len, sr);
    const pData = pink.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const wn = wData[i];
      b0 = 0.99886 * b0 + wn * 0.0555179;
      b1 = 0.99332 * b1 + wn * 0.0750759;
      b2 = 0.969 * b2 + wn * 0.153852;
      b3 = 0.8665 * b3 + wn * 0.3104856;
      b4 = 0.55 * b4 + wn * 0.5329522;
      b5 = -0.7616 * b5 - wn * 0.016898;
      pData[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + wn * 0.5362) * 0.11;
      b6 = wn * 0.115926;
    }

    // Brown noise (integrated rumble)
    const brown = ctx.createBuffer(1, len, sr);
    const bData = brown.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      last = (last + 0.025 * wData[i]) / 1.025;
      bData[i] = last * 3.2;
    }

    this.whiteNoise = white;
    this.pinkNoise = pink;
    this.brownNoise = brown;
  }

  private createImpulseResponse(
    ctx: AudioContext,
    durationSec: number,
    decayExp: number,
    earlyTapsMs: ReadonlyArray<[number, number]>,
    lpCoeff: number
  ): AudioBuffer {
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * durationSec);
    const ir = ctx.createBuffer(2, len, sr);

    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        // Progressive high-frequency air absorption along the reverb tail
        const env = Math.pow(1 - t, decayExp);
        const raw = (Math.random() * 2 - 1) * env;
        const dynLp = Math.min(0.92, lpCoeff + t * 0.38);
        lp = lp * dynLp + raw * (1 - dynLp);
        data[i] = lp * 0.52;
      }

      // Discrete early reflections mimicking concrete walls / canyon terrain
      for (const [ms, amp] of earlyTapsMs) {
        const jitterMs = ms + (ch === 0 ? -1.4 : 1.7) + (Math.random() - 0.5) * 2.1;
        const idx = Math.floor((Math.max(1, jitterMs) / 1000) * sr);
        if (idx < len) {
          data[idx] += amp * (Math.random() > 0.5 ? 1 : -1);
          if (idx + 1 < len) data[idx + 1] += amp * 0.48;
          if (idx + 2 < len) data[idx + 2] -= amp * 0.22;
        }
      }
    }
    return ir;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      const ctx = new AudioCtx();
      this.ctx = ctx;

      this.createNoiseBuffers(ctx);

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -11;
      compressor.knee.value = 18;
      compressor.ratio.value = 6;
      compressor.attack.value = 0.002;
      compressor.release.value = 0.11;

      const master = ctx.createGain();
      master.gain.value = 0.88;
      compressor.connect(master).connect(ctx.destination);

      this.compressor = compressor;
      this.masterGain = master;

      // Outdoor urban/alpine gunshot tail IR
      const outdoorIr = this.createImpulseResponse(
        ctx,
        1.25,
        2.9,
        [
          [16, 0.34],
          [32, 0.24],
          [58, 0.19],
          [94, 0.15],
          [148, 0.11],
          [215, 0.08],
        ],
        0.5
      );
      const outConv = ctx.createConvolver();
      outConv.buffer = outdoorIr;
      const outGain = ctx.createGain();
      outGain.gain.value = 0.55;
      outConv.connect(outGain).connect(compressor);
      this.outdoorReverb = outConv;
      this.outdoorReverbGain = outGain;

      // Tight mechanical/foley room IR
      const roomIr = this.createImpulseResponse(
        ctx,
        0.34,
        3.6,
        [
          [7, 0.32],
          [15, 0.22],
          [27, 0.14],
          [44, 0.09],
        ],
        0.4
      );
      const rmConv = ctx.createConvolver();
      rmConv.buffer = roomIr;
      const rmGain = ctx.createGain();
      rmGain.gain.value = 0.34;
      rmConv.connect(rmGain).connect(compressor);
      this.roomReverb = rmConv;
      this.roomReverbGain = rmGain;
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private getBus(): AudioNode | null {
    return this.compressor ?? this.masterGain ?? this.ctx?.destination ?? null;
  }

  private sendReverb(node: AudioNode, outdoorAmount = 0, roomAmount = 0): void {
    const ctx = this.ctx;
    if (!ctx) return;
    if (outdoorAmount > 0.005 && this.outdoorReverb) {
      const g = ctx.createGain();
      g.gain.value = outdoorAmount;
      node.connect(g).connect(this.outdoorReverb);
    }
    if (roomAmount > 0.005 && this.roomReverb) {
      const g = ctx.createGain();
      g.gain.value = roomAmount;
      node.connect(g).connect(this.roomReverb);
    }
  }

  private noiseBurst(
    startTime: number,
    duration: number,
    buffer: AudioBuffer,
    filterType: BiquadFilterType,
    freqStart: number,
    freqEnd: number,
    q: number,
    peakGain: number,
    attack = 0.002,
    outdoorRev = 0,
    roomRev = 0,
    loop = false
  ): void {
    const ctx = this.ctx;
    const bus = this.getBus();
    if (!ctx || !bus) return;

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    if (loop) {
      src.loop = true;
      src.loopStart = Math.random() * 0.5;
    } else {
      const maxOffset = Math.max(0, buffer.duration - duration - 0.02);
      const offset = Math.random() * maxOffset;
      src.start(startTime, offset, duration + 0.02);
    }

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(Math.max(40, freqStart), startTime);
    if (Math.abs(freqEnd - freqStart) > 5) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), startTime + duration);
    }

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0008, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + attack);
    env.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

    src.connect(filter).connect(env).connect(bus);
    this.sendReverb(env, outdoorRev, roomRev);
    if (loop) {
      src.start(startTime);
      src.stop(startTime + duration + 0.03);
    }
  }

  private metallicSnap(
    startTime: number,
    baseHz: number,
    duration: number,
    gain: number,
    roomRev = 0.25
  ): void {
    const ctx = this.ctx;
    const bus = this.getBus();
    if (!ctx || !bus || !this.whiteNoise) return;

    // Inharmonic steel click modes
    const modes = [1.0, 1.47, 2.31];
    for (let i = 0; i < modes.length; i++) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      const f = baseHz * modes[i] * (0.97 + Math.random() * 0.06);
      osc.frequency.setValueAtTime(f, startTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(80, f * 0.58), startTime + duration);
      const amp = gain * (i === 0 ? 0.55 : i === 1 ? 0.3 : 0.16);
      g.gain.setValueAtTime(amp, startTime);
      g.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);
      osc.connect(g).connect(bus);
      this.sendReverb(g, 0, roomRev);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.01);
    }

    // Crisp metal-on-metal transient scrape
    this.noiseBurst(
      startTime,
      duration * 0.85,
      this.whiteNoise,
      'bandpass',
      baseHz * 1.65,
      baseHz * 0.8,
      2.1,
      gain * 0.68,
      0.001,
      0,
      roomRev
    );
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public playGunshot(weaponId: WeaponId, suppressed = false): void {
    const ctx = this.ensureContext();
    const bus = this.getBus();
    if (!ctx || !bus || !this.whiteNoise || !this.pinkNoise || !this.brownNoise) return;

    const p = GUNSHOT_PROFILES[weaponId];
    const now = ctx.currentTime;
    const jitter = 0.96 + Math.random() * 0.08;
    const levelJitter = 0.93 + Math.random() * 0.14;

    if (suppressed) {
      // Real suppressed shot: choked gas puff + prominent mechanical action clack
      this.noiseBurst(
        now,
        0.055,
        this.whiteNoise,
        'bandpass',
        p.crackHz * 0.42 * jitter,
        420,
        1.1,
        p.gain * 0.34 * levelJitter,
        0.001,
        0.08,
        0.18
      );
      this.noiseBurst(
        now,
        0.11,
        this.pinkNoise,
        'lowpass',
        680 * jitter,
        180,
        0.8,
        p.gain * 0.3 * levelJitter,
        0.003,
        0.1,
        0.12
      );
      // Low muted chamber thump
      const sub = ctx.createOscillator();
      const sg = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(p.subHz * 1.08 * jitter, now);
      sub.frequency.exponentialRampToValueAtTime(42, now + p.subDecay * 0.65);
      sg.gain.setValueAtTime(p.gain * 0.28 * levelJitter, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + p.subDecay * 0.7);
      sub.connect(sg).connect(bus);
      sub.start(now);
      sub.stop(now + p.subDecay * 0.75);

      // Distinct dry bolt/slide cycle
      this.metallicSnap(now + p.boltDelay * 0.85, p.boltHz * jitter, 0.036, p.boltGain * 1.15, 0.25);
      return;
    }

    // Main saturated gunshot bus for real harmonic bark & transient bite
    const shotOut = ctx.createGain();
    shotOut.gain.value = levelJitter;
    const shaper = ctx.createWaveShaper();
    shaper.curve = this.getSaturationCurve(p.drive);
    shaper.oversample = '2x';
    shaper.connect(shotOut).connect(bus);
    this.sendReverb(shotOut, p.reverbSend, 0.14);

    // 1. Supersonic chamber crack (ultra-fast crisp snap)
    const crackSrc = ctx.createBufferSource();
    crackSrc.buffer = this.whiteNoise;
    const crackHp = ctx.createBiquadFilter();
    crackHp.type = 'bandpass';
    crackHp.frequency.setValueAtTime(p.crackHz * jitter, now);
    crackHp.frequency.exponentialRampToValueAtTime(p.bodyHz * 0.9, now + 0.038);
    crackHp.Q.value = p.crackQ;
    const crackEnv = ctx.createGain();
    crackEnv.gain.setValueAtTime(0.001, now);
    crackEnv.gain.linearRampToValueAtTime(p.gain * 1.18, now + 0.0012);
    crackEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    crackSrc.connect(crackHp).connect(crackEnv).connect(shaper);
    crackSrc.start(now, Math.random() * 0.8, 0.06);

    // 2. Propellant gas blast body (pink noise roaring through swept low-mid band)
    const blastSrc = ctx.createBufferSource();
    blastSrc.buffer = this.pinkNoise;
    const blastLp = ctx.createBiquadFilter();
    blastLp.type = 'lowpass';
    blastLp.frequency.setValueAtTime(p.blastHz * 1.75 * jitter, now);
    blastLp.frequency.exponentialRampToValueAtTime(210, now + p.blastDecay);
    blastLp.Q.value = 0.85;
    const blastEnv = ctx.createGain();
    blastEnv.gain.setValueAtTime(0.001, now);
    blastEnv.gain.linearRampToValueAtTime(p.gain * 1.4, now + 0.003);
    blastEnv.gain.exponentialRampToValueAtTime(0.001, now + p.blastDecay);
    blastSrc.connect(blastLp).connect(blastEnv).connect(shaper);
    blastSrc.start(now, Math.random() * 0.7, p.blastDecay + 0.03);

    // 3. Chest-impact low-end concussion
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(p.subHz * 1.45 * jitter, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + p.subDecay);
    subGain.gain.setValueAtTime(p.gain * 0.82, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + p.subDecay + 0.02);
    sub.connect(subGain).connect(shaper);
    sub.start(now);
    sub.stop(now + p.subDecay + 0.03);

    // 4. Rolling brown-noise muzzle pressure tail
    this.noiseBurst(
      now + 0.006,
      p.tailSec,
      this.brownNoise,
      'lowpass',
      620 * jitter,
      115,
      0.7,
      p.gain * 0.64 * levelJitter,
      0.012,
      p.reverbSend * 0.85,
      0
    );

    // 5. Mechanical bolt/carrier metallic clack
    this.metallicSnap(now + p.boltDelay, p.boltHz * jitter, 0.032, p.boltGain, 0.22);

    // 6. Distant wall/terrain slapback echo
    if (p.slapGain > 0.02) {
      this.noiseBurst(
        now + p.slapDelay + (Math.random() - 0.5) * 0.018,
        p.tailSec * 0.85,
        this.pinkNoise,
        'bandpass',
        690 * jitter,
        240,
        0.65,
        p.slapGain * levelJitter,
        0.018,
        p.reverbSend * 0.5,
        0
      );
    }
  }

  public playRemoteGunshot(weaponId: WeaponId, distance: number, suppressed = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.whiteNoise || !this.pinkNoise || !this.brownNoise) return;

    const p = GUNSHOT_PROFILES[weaponId];
    const d = Math.max(3, distance);
    const atten = Math.max(0.03, Math.min(0.75, 9.5 / (d + 3.5)));
    const supMult = suppressed ? 0.34 : 1.0;
    const total = atten * supMult * p.gain;
    if (total < 0.02) return;

    const now = ctx.currentTime;
    const jitter = 0.94 + Math.random() * 0.12;
    const airLp = Math.max(420, 3800 * Math.exp(-d * 0.024));
    const wet = Math.min(0.85, 0.22 + d * 0.014);

    // Distant supersonic crack (rifles & snipers keep a sharp transient further out)
    if (!suppressed && d < 95) {
      this.noiseBurst(
        now,
        0.038,
        this.whiteNoise,
        'bandpass',
        Math.min(p.crackHz, airLp * 1.15) * jitter,
        380,
        1.1,
        total * 0.52,
        0.001,
        wet * 0.55,
        0
      );
    }

    // Muffled distance-rolled blast boom
    this.noiseBurst(
      now + Math.min(0.03, d * 0.0005),
      Math.min(0.65, p.tailSec * 1.15 + d * 0.004),
      this.pinkNoise,
      'lowpass',
      Math.min(p.blastHz, airLp) * jitter,
      140,
      0.7,
      total * 0.85,
      0.006,
      wet,
      0
    );

    // Deep atmospheric thump
    this.noiseBurst(
      now + Math.min(0.04, d * 0.0007),
      Math.min(0.75, p.tailSec * 1.2 + d * 0.005),
      this.brownNoise,
      'lowpass',
      Math.max(180, 480 - d * 3.5),
      90,
      0.7,
      total * 0.65,
      0.012,
      wet * 0.8,
      0
    );
  }

  public playDryFire(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.metallicSnap(now, 2150, 0.022, 0.14, 0.18);
  }

  public playMechanicalClick(pitch = 920, duration = 0.045, gain = 0.14): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.metallicSnap(now, Math.max(420, pitch * 1.45), Math.min(0.06, duration), gain * 0.72, 0.15);
  }

  public playMagOut(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.pinkNoise) return;
    const now = ctx.currentTime;
    // Magazine release catch click
    this.metallicSnap(now, 1480, 0.028, 0.15, 0.2);
    // Polymer/steel mag sliding out of magwell
    this.noiseBurst(now + 0.02, 0.125, this.pinkNoise, 'bandpass', 1250, 460, 1.4, 0.14, 0.008, 0, 0.22);
    // Light hollow release clunk
    this.metallicSnap(now + 0.12, 680, 0.032, 0.11, 0.18);
  }

  public playMagIn(): void {
    const ctx = this.ensureContext();
    const bus = this.getBus();
    if (!ctx || !bus || !this.pinkNoise) return;
    const now = ctx.currentTime;

    // Insertion slide scrape
    this.noiseBurst(now, 0.085, this.pinkNoise, 'bandpass', 720, 1420, 1.3, 0.13, 0.01, 0, 0.2);

    // Solid magwell seating thud
    const thud = ctx.createOscillator();
    const tg = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(195, now + 0.05);
    thud.frequency.exponentialRampToValueAtTime(58, now + 0.13);
    tg.gain.setValueAtTime(0.28, now + 0.05);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    thud.connect(tg).connect(bus);
    this.sendReverb(tg, 0, 0.22);
    thud.start(now + 0.05);
    thud.stop(now + 0.15);

    // Crisp locking latch snap
    this.metallicSnap(now + 0.065, 1920, 0.032, 0.2, 0.24);
  }

  public playBoltPull(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.whiteNoise) return;
    const now = ctx.currentTime;
    // Steel charging handle unlock + rearward rail zip
    this.metallicSnap(now, 1580, 0.028, 0.15, 0.22);
    this.noiseBurst(now + 0.018, 0.11, this.whiteNoise, 'bandpass', 1800, 2650, 2.2, 0.14, 0.006, 0, 0.24);
    this.metallicSnap(now + 0.115, 1180, 0.032, 0.16, 0.22);
  }

  public playBoltRelease(): void {
    const ctx = this.ensureContext();
    const bus = this.getBus();
    if (!ctx || !bus || !this.whiteNoise) return;
    const now = ctx.currentTime;

    // Fast spring return scrape
    this.noiseBurst(now, 0.055, this.whiteNoise, 'bandpass', 2400, 1280, 1.8, 0.16, 0.003, 0, 0.22);
    // Heavy chamber lock slam
    const slam = ctx.createOscillator();
    const sg = ctx.createGain();
    slam.type = 'triangle';
    slam.frequency.setValueAtTime(280, now + 0.03);
    slam.frequency.exponentialRampToValueAtTime(68, now + 0.095);
    sg.gain.setValueAtTime(0.24, now + 0.03);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    slam.connect(sg).connect(bus);
    slam.start(now + 0.03);
    slam.stop(now + 0.11);
    this.metallicSnap(now + 0.032, 2280, 0.036, 0.24, 0.26);
  }

  public playClipLoad(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.metallicSnap(now, 2950 + Math.random() * 260, 0.026, 0.15, 0.22);
  }

  public playBoltCycle(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.whiteNoise) return;
    const now = ctx.currentTime;
    // Scheduled 4-stage mechanical bolt action (unlock -> pull -> push -> lock)
    this.metallicSnap(now + 0.08, 1340, 0.032, 0.17, 0.22);
    this.noiseBurst(now + 0.18, 0.11, this.whiteNoise, 'bandpass', 1500, 2400, 2.2, 0.14, 0.005, 0, 0.22);
    this.metallicSnap(now + 0.27, 980, 0.034, 0.18, 0.22);
    this.noiseBurst(now + 0.44, 0.1, this.whiteNoise, 'bandpass', 2200, 1300, 2.0, 0.14, 0.005, 0, 0.22);
    this.metallicSnap(now + 0.54, 1520, 0.038, 0.22, 0.25);
  }

  public playSteelPing(): void {
    const ctx = this.ensureContext();
    const bus = this.getBus();
    if (!ctx || !bus || !this.whiteNoise) return;
    const now = ctx.currentTime;

    // Bullet jacket spall crack on steel plate
    this.noiseBurst(now, 0.032, this.whiteNoise, 'highpass', 2400, 1200, 0.8, 0.26, 0.001, 0.3, 0.1);

    // Authentic AR500 target inharmonic metallic ring
    const modes: ReadonlyArray<[number, number, number]> = [
      [1420, 0.16, 0.58],
      [2190, 0.13, 0.48],
      [3310, 0.08, 0.34],
      [4120, 0.045, 0.24],
    ];
    const pitchJit = 0.96 + Math.random() * 0.08;
    for (const [hz, amp, dur] of modes) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(hz * pitchJit, now);
      g.gain.setValueAtTime(amp, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      osc.connect(g).connect(bus);
      this.sendReverb(g, 0.32, 0.12);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }
  }

  public playShellTink(): void {
    const ctx = this.ensureContext();
    const bus = this.getBus();
    if (!ctx || !bus) return;
    const now = ctx.currentTime;
    const base = 3650 + Math.random() * 900;
    for (const [mult, amp, dur] of [
      [1.0, 0.042, 0.055],
      [1.41, 0.028, 0.04],
      [2.13, 0.014, 0.025],
    ] as const) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base * mult, now);
      g.gain.setValueAtTime(amp, now);
      g.gain.exponentialRampToValueAtTime(0.0006, now + dur);
      osc.connect(g).connect(bus);
      this.sendReverb(g, 0.08, 0.28);
      osc.start(now);
      osc.stop(now + dur + 0.01);
    }
  }

  public playSlide(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.pinkNoise || !this.whiteNoise) return;
    const now = ctx.currentTime;
    // Heavy gear drag across gravel/concrete
    this.noiseBurst(now, 0.44, this.pinkNoise, 'bandpass', 1080, 320, 0.85, 0.24, 0.04, 0.14, 0.08);
    // Fine grit scrape
    this.noiseBurst(now + 0.02, 0.38, this.whiteNoise, 'highpass', 1900, 950, 0.7, 0.08, 0.04, 0.1, 0.05);
  }

  public playLandingThump(intensity = 1): void {
    const ctx = this.ensureContext();
    const bus = this.getBus();
    if (!ctx || !bus || !this.pinkNoise) return;
    const now = ctx.currentTime;
    const lvl = Math.min(1.4, Math.max(0.3, intensity));

    // Dual-boot impact weight
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(98, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.1);
    g.gain.setValueAtTime(0.22 * lvl, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(g).connect(bus);
    osc.start(now);
    osc.stop(now + 0.12);

    // Boot grit crunch
    this.noiseBurst(now, 0.1, this.pinkNoise, 'bandpass', 640, 220, 1.0, 0.16 * lvl, 0.005, 0.08, 0.12);
    // Subtle vest/sling gear settle
    this.noiseBurst(now + 0.03, 0.09, this.pinkNoise, 'highpass', 1400, 900, 0.7, 0.045 * lvl, 0.015, 0, 0.1);
  }

  public playFootstep(intensity = 1, crouching = false): void {
    const ctx = this.ensureContext();
    const bus = this.getBus();
    if (!ctx || !bus || !this.pinkNoise || !this.whiteNoise) return;
    const now = ctx.currentTime;
    const crouchMult = crouching ? 0.38 : 1.0;
    const level = Math.max(0.02, Math.min(1.25, intensity)) * crouchMult;
    const pitchJitter = 0.89 + Math.random() * 0.22;

    // Heel strike thud
    const thud = ctx.createOscillator();
    const tg = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime((crouching ? 74 : 96) * pitchJitter, now);
    thud.frequency.exponentialRampToValueAtTime(30, now + 0.06);
    tg.gain.setValueAtTime(0.085 * level, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    thud.connect(tg).connect(bus);
    thud.start(now);
    thud.stop(now + 0.07);

    // Surface scuff / grit tread
    this.noiseBurst(
      now,
      0.072,
      this.pinkNoise,
      'bandpass',
      (crouching ? 500 : 820) * pitchJitter,
      260,
      1.05,
      0.095 * level,
      0.006,
      0.05,
      0.09
    );
    // Light toe roll grit
    this.noiseBurst(
      now + 0.032,
      0.05,
      this.whiteNoise,
      'bandpass',
      1550 * pitchJitter,
      900,
      1.2,
      0.028 * level,
      0.008,
      0,
      0.06
    );
  }

  public playHitMarker(headshot = false): void {
    const ctx = this.ensureContext();
    const bus = this.getBus();
    if (!ctx || !bus || !this.whiteNoise) return;
    const now = ctx.currentTime;

    // Crisp tactile ballistic impact tick
    this.noiseBurst(
      now,
      headshot ? 0.045 : 0.032,
      this.whiteNoise,
      'bandpass',
      headshot ? 2650 : 1750,
      headshot ? 1120 : 840,
      1.6,
      headshot ? 0.28 : 0.22,
      0.001,
      0,
      0.08
    );

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(headshot ? 1960 : 1280, now);
    osc.frequency.exponentialRampToValueAtTime(headshot ? 780 : 520, now + 0.042);
    g.gain.setValueAtTime(headshot ? 0.2 : 0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.048);
    osc.connect(g).connect(bus);
    osc.start(now);
    osc.stop(now + 0.052);

    if (headshot) {
      // Crisp helmet/ceramic crunch
      this.metallicSnap(now + 0.008, 3150, 0.038, 0.2, 0.14);
    }
  }

  public playKillConfirm(): void {
    const ctx = this.ensureContext();
    const bus = this.getBus();
    if (!ctx || !bus) return;
    const now = ctx.currentTime;
    for (const [offset, freq] of [
      [0, 698.46],
      [0.06, 1046.5],
    ] as const) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + offset);
      g.gain.setValueAtTime(0.14, now + offset);
      g.gain.exponentialRampToValueAtTime(0.0008, now + offset + 0.18);
      osc.connect(g).connect(bus);
      this.sendReverb(g, 0, 0.22);
      osc.start(now + offset);
      osc.stop(now + offset + 0.19);
    }
  }

  public playDamageTaken(): void {
    const ctx = this.ensureContext();
    const bus = this.getBus();
    if (!ctx || !bus || !this.pinkNoise) return;
    const now = ctx.currentTime;
    // Heavy kevlar/body thump
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.12);
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(g).connect(bus);
    osc.start(now);
    osc.stop(now + 0.14);
    this.noiseBurst(now, 0.085, this.pinkNoise, 'lowpass', 720, 180, 0.8, 0.26, 0.002, 0, 0.1);
  }

  public playPinPullThrow(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.whiteNoise || !this.pinkNoise) return;
    const now = ctx.currentTime;
    // Safety pin slide & ring clink
    this.metallicSnap(now, 2450, 0.04, 0.16, 0.22);
    this.noiseBurst(now + 0.025, 0.045, this.whiteNoise, 'highpass', 3200, 1800, 1.0, 0.1, 0.002, 0, 0.16);
    // Fabric sleeve throw whoosh
    this.noiseBurst(now + 0.055, 0.18, this.pinkNoise, 'bandpass', 420, 1280, 1.0, 0.2, 0.055, 0.06, 0.08);
  }

  public playGrenadeBounce(distance: number, speed = 4): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const atten = Math.max(0.04, Math.min(1, 6.0 / Math.max(3.5, distance)));
    const velScale = Math.min(1, Math.max(0.25, speed / 8));
    const gain = 0.2 * atten * velScale;
    if (gain < 0.015) return;
    this.metallicSnap(ctx.currentTime, 980 + Math.random() * 240, 0.05, gain, 0.26 * atten);
  }

  public playExplosion(distance: number): void {
    const ctx = this.ensureContext();
    const bus = this.getBus();
    if (!ctx || !bus || !this.whiteNoise || !this.pinkNoise || !this.brownNoise) return;

    const atten = Math.max(0.08, Math.min(1.0, 15 / Math.max(5, distance)));
    const now = ctx.currentTime;

    const boomBus = ctx.createGain();
    boomBus.gain.value = atten;
    const shaper = ctx.createWaveShaper();
    shaper.curve = this.getSaturationCurve(2.9);
    shaper.connect(boomBus).connect(bus);
    this.sendReverb(boomBus, 0.65, 0.1);

    // 1. Sharp detonation crack
    this.noiseBurst(now, 0.085, this.whiteNoise, 'bandpass', 2400, 380, 0.85, 0.72 * atten, 0.001, 0.45, 0);

    // 2. Massive sub-bass shockwave concussion
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(118, now);
    sub.frequency.exponentialRampToValueAtTime(22, now + 0.62);
    sg.gain.setValueAtTime(0.95, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.78);
    sub.connect(sg).connect(shaper);
    sub.start(now);
    sub.stop(now + 0.8);

    // 3. Rolling blast pressure roar
    const roar = ctx.createBufferSource();
    roar.buffer = this.pinkNoise;
    roar.loop = true;
    const roarLp = ctx.createBiquadFilter();
    roarLp.type = 'lowpass';
    roarLp.frequency.setValueAtTime(1850, now);
    roarLp.frequency.exponentialRampToValueAtTime(125, now + 1.05);
    const rg = ctx.createGain();
    rg.gain.setValueAtTime(0.001, now);
    rg.gain.linearRampToValueAtTime(1.15, now + 0.008);
    rg.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
    roar.connect(roarLp).connect(rg).connect(shaper);
    roar.start(now);
    roar.stop(now + 1.2);

    // 4. Deep rumble tail
    this.noiseBurst(now + 0.02, 1.35, this.brownNoise, 'lowpass', 360, 75, 0.7, 0.82 * atten, 0.02, 0.5, 0, true);

    // 5. Delayed debris/gravel rain crackles
    for (let i = 0; i < 6; i++) {
      const t = now + 0.22 + i * 0.09 + Math.random() * 0.14;
      this.noiseBurst(
        t,
        0.04 + Math.random() * 0.05,
        this.whiteNoise,
        'bandpass',
        1200 + Math.random() * 2000,
        450,
        1.5,
        (0.14 - i * 0.015) * atten,
        0.002,
        0.2,
        0
      );
    }
  }

  public playSmokePop(distance: number): void {
    const ctx = this.ensureContext();
    const bus = this.getBus();
    if (!ctx || !bus || !this.pinkNoise || !this.whiteNoise) return;
    const atten = Math.max(0.06, Math.min(1.0, 10 / Math.max(4, distance)));
    const now = ctx.currentTime;

    // Brass primer pop
    const pop = ctx.createOscillator();
    const pg = ctx.createGain();
    pop.type = 'triangle';
    pop.frequency.setValueAtTime(340, now);
    pop.frequency.exponentialRampToValueAtTime(82, now + 0.085);
    pg.gain.setValueAtTime(0.32 * atten, now);
    pg.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    pop.connect(pg).connect(bus);
    this.sendReverb(pg, 0.3 * atten, 0.1);
    pop.start(now);
    pop.stop(now + 0.12);

    // Pressurized aerosol gas vent with gentle fluttering modulation
    this.noiseBurst(now + 0.02, 1.7, this.pinkNoise, 'bandpass', 2400, 1050, 0.65, 0.32 * atten, 0.08, 0.2 * atten, 0, true);
    this.noiseBurst(now + 0.03, 1.35, this.whiteNoise, 'highpass', 3200, 1900, 0.5, 0.09 * atten, 0.1, 0.12 * atten, 0, true);
  }

  public playFlashbang(distance: number, flashIntensity: number): void {
    const ctx = this.ensureContext();
    const bus = this.getBus();
    if (!ctx || !bus || !this.whiteNoise || !this.pinkNoise) return;
    const atten = Math.max(0.08, Math.min(1.0, 13 / Math.max(4, distance)));
    const now = ctx.currentTime;

    // Sharp magnesium bang
    this.noiseBurst(now, 0.24, this.whiteNoise, 'highpass', 880, 420, 0.7, 0.82 * atten, 0.001, 0.55 * atten, 0);
    this.noiseBurst(now, 0.32, this.pinkNoise, 'lowpass', 1400, 190, 0.7, 0.62 * atten, 0.003, 0.5 * atten, 0);

    // Tinnitus ring proportional to flash blindness
    if (flashIntensity > 0.22) {
      const ring = ctx.createOscillator();
      const rg = ctx.createGain();
      ring.type = 'sine';
      ring.frequency.setValueAtTime(3880, now);
      ring.frequency.exponentialRampToValueAtTime(3520, now + 2.3);
      const ringVol = Math.min(0.16, 0.14 * flashIntensity);
      rg.gain.setValueAtTime(0.0008, now);
      rg.gain.linearRampToValueAtTime(ringVol, now + 0.05);
      rg.gain.exponentialRampToValueAtTime(0.0008, now + 2.4);
      ring.connect(rg).connect(bus);
      ring.start(now);
      ring.stop(now + 2.45);
    }
  }

  public playShieldBreak(): void {
    const ctx = this.ensureContext();
    const bus = this.getBus();
    if (!ctx || !bus || !this.whiteNoise) return;
    const now = ctx.currentTime;

    // Layered shattering glass/ceramic crack
    this.noiseBurst(now, 0.22, this.whiteNoise, 'highpass', 1900, 950, 0.7, 0.44, 0.001, 0.25, 0.2);
    this.metallicSnap(now, 2400, 0.06, 0.24, 0.25);
    this.metallicSnap(now + 0.035, 3600, 0.05, 0.18, 0.22);

    // Low energy discharge drop
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(840, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.22);
    og.gain.setValueAtTime(0.24, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(og).connect(bus);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playMedkitUse(): void {
    const ctx = this.ensureContext();
    const bus = this.getBus();
    if (!ctx || !bus || !this.pinkNoise || !this.whiteNoise) return;
    const now = ctx.currentTime;

    // Zipper pull + fabric pouch rustle
    this.noiseBurst(now, 0.14, this.whiteNoise, 'bandpass', 1900, 2950, 2.0, 0.16, 0.01, 0, 0.18);
    this.noiseBurst(now + 0.09, 0.12, this.pinkNoise, 'bandpass', 980, 1420, 1.1, 0.14, 0.015, 0, 0.15);

    // Warm ascending confirmation chime
    for (const [offset, freq] of [
      [0.08, 523.25],
      [0.16, 659.25],
      [0.24, 783.99],
    ] as const) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + offset);
      g.gain.setValueAtTime(0.095, now + offset);
      g.gain.exponentialRampToValueAtTime(0.0008, now + offset + 0.2);
      osc.connect(g).connect(bus);
      this.sendReverb(g, 0, 0.22);
      osc.start(now + offset);
      osc.stop(now + offset + 0.22);
    }
  }

  public playMedkitPickup(): void {
    const ctx = this.ensureContext();
    const bus = this.getBus();
    if (!ctx || !bus) return;
    const now = ctx.currentTime;
    this.metallicSnap(now, 1650, 0.025, 0.1, 0.16);
    for (const [offset, freq] of [
      [0.01, 660],
      [0.065, 990],
    ] as const) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + offset);
      g.gain.setValueAtTime(0.11, now + offset);
      g.gain.exponentialRampToValueAtTime(0.0008, now + offset + 0.13);
      osc.connect(g).connect(bus);
      this.sendReverb(g, 0, 0.18);
      osc.start(now + offset);
      osc.stop(now + offset + 0.14);
    }
  }

  public playCardRevive(): void {
    const ctx = this.ensureContext();
    const bus = this.getBus();
    if (!ctx || !bus) return;
    const now = ctx.currentTime;
    for (const [offset, freq] of [
      [0, 523.25],
      [0.075, 659.25],
      [0.15, 783.99],
      [0.225, 1046.5],
    ] as const) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + offset);
      g.gain.setValueAtTime(0.13, now + offset);
      g.gain.exponentialRampToValueAtTime(0.0008, now + offset + 0.25);
      osc.connect(g).connect(bus);
      this.sendReverb(g, 0, 0.28);
      osc.start(now + offset);
      osc.stop(now + offset + 0.27);
    }
  }

  public dispose(): void {
    this.whiteNoise = null;
    this.pinkNoise = null;
    this.brownNoise = null;
    this.outdoorReverb = null;
    this.outdoorReverbGain = null;
    this.roomReverb = null;
    this.roomReverbGain = null;
    this.compressor = null;
    this.masterGain = null;
    this.satCurves.clear();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

export const ballisticAudio = new RealisticBallisticAudio();
