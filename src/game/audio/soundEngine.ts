import { RadioStationId } from '../types';

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private lastStepTime = 0;
  private lastSirenTime = 0;
  private sirenPhase = false;
  private lastCrashTime = 0;
  private lastHornTime = 0;

  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;

  private radioStation: RadioStationId = 'frenchtouch';
  private radioStep = 0;
  private lastRadioBeatTime = 0;
  private fanfareStep = 0;
  private lastFanfareBeatTime = 0;
  private lastRotorTime = 0;
  private noiseBuffer: AudioBuffer | null = null;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlockAudio() {
    this.ensureContext();
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopSpeech();
      if (this.engineGain && this.ctx) {
        this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      }
    } else {
      this.ensureContext();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setRadioStation(station: RadioStationId) {
    this.radioStation = station;
    this.radioStep = 0;
    this.lastRadioBeatTime = 0;
    if (station !== 'info') {
      this.stopSpeech();
    }
    this.ensureContext();
  }

  public stopSpeech() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  public speakRadioLine(text: string) {
    if (this.muted || this.radioStation !== 'info') return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'fr-FR';
      utter.rate = 1.04;
      utter.pitch = 1.0;
      utter.volume = 0.72;
      const voices = window.speechSynthesis.getVoices();
      const frVoice = voices.find((v) => v.lang.toLowerCase().startsWith('fr'));
      if (frVoice) utter.voice = frVoice;
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore if speech blocked
    }
  }

  private playHiHat(ctx: AudioContext, now: number, vol = 0.032, open = false) {
    if (!this.noiseBuffer) {
      const len = Math.floor(ctx.sampleRate * 0.12);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(6800, now);
    const gain = ctx.createGain();
    const dur = open ? 0.1 : 0.045;
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    src.connect(hp);
    hp.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.01);
  }

  private playFanfareStep(ctx: AudioContext, now: number, step: number, volScale = 1) {
    // Melody inspired by "J'ai deux passions, la fanfare, la révolution" (32-step brass chorus)
    const melodyHz: (number | null)[] = [
      392.0, 440.0, 392.0, 329.63, 261.63, 329.63, 392.0, null,
      523.25, 523.25, 493.88, 440.0, 392.0, 329.63, 349.23, 392.0,
      440.0, 440.0, 392.0, 349.23, 329.63, 329.63, 349.23, 392.0,
      587.33, 523.25, 493.88, 440.0, 392.0, 392.0, 523.25, null,
    ];
    const tubaHz = [
      130.81, 130.81, 98.0, 98.0, 130.81, 130.81, 98.0, 98.0,
      130.81, 130.81, 98.0, 98.0, 130.81, 130.81, 98.0, 98.0,
      174.61, 174.61, 130.81, 130.81, 130.81, 130.81, 98.0, 98.0,
      196.0, 196.0, 98.0, 98.0, 130.81, 130.81, 130.81, 98.0,
    ];

    const idx = step % melodyHz.length;
    const scale = Math.max(0.1, Math.min(1.0, volScale));

    // Brass saxophone / trumpet lead
    const leadFreq = melodyHz[idx];
    if (leadFreq) {
      const lead = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      lead.type = 'sawtooth';
      lead.frequency.setValueAtTime(leadFreq, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1650, now);
      filter.frequency.exponentialRampToValueAtTime(720, now + 0.21);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.052 * scale, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.23);
      lead.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      lead.start(now);
      lead.stop(now + 0.24);
    }

    // Warm Tuba oom-pah bass on even beats
    if (idx % 2 === 0) {
      const bass = ctx.createOscillator();
      const bFilt = ctx.createBiquadFilter();
      const bGain = ctx.createGain();
      bass.type = 'triangle';
      bass.frequency.setValueAtTime(tubaHz[idx], now);
      bFilt.type = 'lowpass';
      bFilt.frequency.setValueAtTime(290, now);
      bGain.gain.setValueAtTime(0.092 * scale, now);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      bass.connect(bFilt);
      bFilt.connect(bGain);
      bGain.connect(ctx.destination);
      bass.start(now);
      bass.stop(now + 0.24);
    }

    // Marching bass drum & snare backbeat
    if (idx % 4 === 0) {
      const kick = ctx.createOscillator();
      const kGain = ctx.createGain();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(125, now);
      kick.frequency.exponentialRampToValueAtTime(44, now + 0.11);
      kGain.gain.setValueAtTime(0.08 * scale, now);
      kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      kick.connect(kGain);
      kGain.connect(ctx.destination);
      kick.start(now);
      kick.stop(now + 0.13);
    } else if (idx % 4 === 2) {
      this.playHiHat(ctx, now, 0.052 * scale, true);
    }
  }

  public tickRepubliqueFanfare(nowMs: number, proximityGain: number) {
    if (this.muted || proximityGain <= 0.05 || this.radioStation === 'fanfare') return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    if (nowMs - this.lastFanfareBeatTime < 245) return;
    this.lastFanfareBeatTime = nowMs;
    this.playFanfareStep(ctx, ctx.currentTime, this.fanfareStep++, proximityGain * 0.85);
  }

  public tickRadio(nowMs: number) {
    if (this.radioStation === 'off' || this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const intervalMs =
      this.radioStation === 'frenchtouch'
        ? 238 // ~126 BPM eighth-feel French House
        : this.radioStation === 'rap'
        ? 315 // ~95 BPM Paname Rap
        : this.radioStation === 'fanfare'
        ? 245 // ~122 BPM Fanfare Place de la République
        : 1650; // Newsroom broadcast bed chime

    if (nowMs - this.lastRadioBeatTime < intervalMs) return;
    this.lastRadioBeatTime = nowMs;

    const now = ctx.currentTime;
    const step = this.radioStep++;

    if (this.radioStation === 'frenchtouch') {
      // French House filtered bass + warm chord stabs + four-on-the-floor kick + offbeat hat
      const bassNotes = [110, 110, 130.81, 146.83, 164.81, 146.83, 130.81, 98];
      const freq = bassNotes[step % bassNotes.length];
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(step % 2 === 0 ? 950 : 540, now);
      gain.gain.setValueAtTime(0.068, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.22);

      // Warm disco/house filtered chord stab every 4 steps
      if (step % 4 === 0) {
        [freq * 2, freq * 2.5, freq * 3].forEach((cf) => {
          const cOsc = ctx.createOscillator();
          const cFilt = ctx.createBiquadFilter();
          const cGain = ctx.createGain();
          cOsc.type = 'sawtooth';
          cOsc.frequency.setValueAtTime(cf, now);
          cFilt.type = 'lowpass';
          cFilt.frequency.setValueAtTime(1400, now);
          cFilt.frequency.exponentialRampToValueAtTime(380, now + 0.28);
          cGain.gain.setValueAtTime(0.028, now);
          cGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.3);
          cOsc.connect(cFilt);
          cFilt.connect(cGain);
          cGain.connect(ctx.destination);
          cOsc.start(now);
          cOsc.stop(now + 0.32);
        });
      }

      if (step % 2 === 0) {
        const kick = ctx.createOscillator();
        const kGain = ctx.createGain();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(135, now);
        kick.frequency.exponentialRampToValueAtTime(42, now + 0.11);
        kGain.gain.setValueAtTime(0.095, now);
        kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        kick.connect(kGain);
        kGain.connect(ctx.destination);
        kick.start(now);
        kick.stop(now + 0.13);
      } else {
        this.playHiHat(ctx, now, 0.036, true);
      }
    } else if (this.radioStation === 'rap') {
      // Paname Rap 808 sub + trap hi-hat + snare + moody minor bell
      const notes = [65.41, 65.41, 77.78, 73.42, 65.41, 87.31, 77.78, 58.27];
      const freq = notes[step % notes.length];
      if (step % 2 === 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.34);
      }

      this.playHiHat(ctx, now, 0.03, false);

      if (step % 4 === 2) {
        // Snare crack
        this.playHiHat(ctx, now, 0.065, true);
      }

      if (step % 2 === 1) {
        const lead = ctx.createOscillator();
        const lGain = ctx.createGain();
        lead.type = 'triangle';
        lead.frequency.setValueAtTime(freq * 4, now);
        lGain.gain.setValueAtTime(0.045, now);
        lGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
        lead.connect(lGain);
        lGain.connect(ctx.destination);
        lead.start(now);
        lead.stop(now + 0.18);
      }
    } else if (this.radioStation === 'fanfare') {
      this.playFanfareStep(ctx, now, step, 1.0);
    } else if (this.radioStation === 'info') {
      // Radio News Bulletin broadcast jingle bed
      [523.25, 659.25, 783.99].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const t = now + i * 0.1;
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.045, t);
        gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.24);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.26);
      });
    }
  }

  public updateEngineHum(active: boolean, speedNorm: number, isScooter = false, isBoat = false) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted || !active) {
      if (this.engineGain && this.ctx) {
        this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
      }
      return;
    }

    if (!this.engineOsc || !this.engineGain) {
      this.engineOsc = ctx.createOscillator();
      this.engineGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 340;
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 55;
      this.engineGain.gain.value = 0;
      this.engineOsc.connect(filter);
      filter.connect(this.engineGain);
      this.engineGain.connect(ctx.destination);
      this.engineOsc.start();
    }

    const basePitch = isScooter ? 88 : isBoat ? 64 : 52;
    const span = isScooter ? 145 : isBoat ? 95 : 115;
    const targetFreq = basePitch + Math.min(1, speedNorm) * span;
    const targetGain = 0.02 + Math.min(1, speedNorm) * 0.028;
    this.engineOsc.frequency.setTargetAtTime(targetFreq, ctx.currentTime, 0.06);
    this.engineGain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.06);
  }

  public updatePoliceSiren(wantedStars: number) {
    if (wantedStars <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastSirenTime < 0.42) return;
    this.lastSirenTime = now;
    this.sirenPhase = !this.sirenPhase;

    const freq = this.sirenPhase ? 440 : 587.33;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.032, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.39);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  public updateHelicopterRotor(active: boolean, proximityNorm: number) {
    if (!active || this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const nowMs = performance.now();
    if (nowMs - this.lastRotorTime < 95) return;
    this.lastRotorTime = nowMs;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(58, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.075);
    const vol = 0.015 + Math.max(0, Math.min(1, proximityNorm)) * 0.032;
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  public playCrash(intensity = 1) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastCrashTime < 0.16) return;
    this.lastCrashTime = now;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110 + intensity * 40, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.18);
    gain.gain.setValueAtTime(Math.min(0.14, 0.05 + intensity * 0.06), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  public playDoorHijack() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.exponentialRampToValueAtTime(175, now + 0.12);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playFootstep(sprinting: boolean) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const interval = sprinting ? 0.25 : 0.38;
    if (now - this.lastStepTime < interval) return;
    this.lastStepTime = now;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const baseFreq = 115 + Math.random() * 28;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.055);

    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.06);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playJump() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.14);

    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playPunch(hit: boolean) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = hit ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(hit ? 145 : 220, now);
    osc.frequency.exponentialRampToValueAtTime(hit ? 42 : 95, now + (hit ? 0.13 : 0.08));
    gain.gain.setValueAtTime(hit ? 0.11 : 0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (hit ? 0.15 : 0.09));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (hit ? 0.16 : 0.1));
  }

  public playBikeBell() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [1318.5, 1760].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.09;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.06, t);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.27);
    });
  }

  public playMedallion() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.085, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }

  public playMissionComplete() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const fanfare = [392.0, 493.88, 587.33, 783.99];
    fanfare.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.09;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.09, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.52);
    });
  }

  public playMonumentDiscovered() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const chord = [261.63, 329.63, 392.0, 493.88, 587.33];
    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      const start = now + i * 0.07;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.07, start + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 1.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 1.2);
    });
  }

  public playQuizResult(correct: boolean) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = correct ? [440, 554.37, 659.25] : [246.94, 220];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.09;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  public playRadarFlash() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [1320, 1760].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.06;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.085, t);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.16);
    });
  }

  public playNitroBoost() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.25);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.32);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.34);
  }

  public playCarHorn() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastHornTime < 1.8) return;
    this.lastHornTime = now;

    [415.3, 523.25].forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.036, now + 0.02);
      gain.gain.setValueAtTime(0.036, now + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.24);
    });
  }

  public playFragileImpactWarning() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [880, 622.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.11;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.075, t);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.13);
    });
  }

  public dispose() {
    this.stopSpeech();
    if (this.engineOsc) {
      try {
        this.engineOsc.stop();
      } catch {
        // ignore
      }
      this.engineOsc = null;
      this.engineGain = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
