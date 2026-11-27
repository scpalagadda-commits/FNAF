import { AudioSettings } from './types';

// Classic Grandfather's Clock / Music Box melody notes (Hz)
const MUSIC_BOX_NOTES = [
  392.0, // G4
  523.25, // C5
  493.88, // B4
  523.25, // C5
  587.33, // D5
  523.25, // C5
  587.33, // D5
  659.25, // E5
  698.46, // F5
  659.25, // E5
  440.0, // A4
  587.33, // D5
  523.25, // C5
  523.25, // C5
  493.88, // B4
  440.0, // A4
  493.88, // B4
  523.25, // C5
];

// Urgent Pop-Goes-The-Weasel / Puppet attack melody
const PUPPET_ATTACK_NOTES = [
  523.25, 523.25, 587.33, 587.33, 659.25, 783.99, 659.25, 523.25,
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private fanGain: GainNode | null = null;
  private mangleGain: GainNode | null = null;
  private ventBuzzGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private musicStep = 0;
  private musicAccumulator = 0;
  private puppetStep = 0;
  private puppetAccumulator = 0;
  private windTickAccumulator = 0;
  private settings: AudioSettings = {
    masterVolume: 0.8,
    musicVolume: 0.75,
    sfxVolume: 0.85,
    muted: false,
  };
  private loopsStarted = false;

  public init(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.noiseBuffer = this.createNoiseBuffer(2);
      this.applySettings(this.settings);
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    if (this.ctx && !this.loopsStarted) {
      this.startAmbientLoops();
      this.loopsStarted = true;
    }
  }

  public applySettings(settings: AudioSettings): void {
    this.settings = { ...settings };
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const master = settings.muted ? 0 : settings.masterVolume;
    this.masterGain.gain.setTargetAtTime(master, now, 0.04);
    this.musicGain.gain.setTargetAtTime(settings.musicVolume, now, 0.04);
    this.sfxGain.gain.setTargetAtTime(settings.sfxVolume, now, 0.04);
  }

  private createNoiseBuffer(seconds: number): AudioBuffer {
    const ctx = this.ctx!;
    const bufferSize = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private startAmbientLoops(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;

    // 1. Fluorescent hum + room tone
    const humOsc = this.ctx.createOscillator();
    humOsc.type = 'sawtooth';
    humOsc.frequency.value = 60;
    const humFilter = this.ctx.createBiquadFilter();
    humFilter.type = 'lowpass';
    humFilter.frequency.value = 140;
    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.value = 0;
    humOsc.connect(humFilter);
    humFilter.connect(this.ambientGain);
    this.ambientGain.connect(this.sfxGain);
    humOsc.start();

    // 2. Desk fan whir
    const fanSource = this.ctx.createBufferSource();
    fanSource.buffer = this.noiseBuffer;
    fanSource.loop = true;
    const fanFilter = this.ctx.createBiquadFilter();
    fanFilter.type = 'bandpass';
    fanFilter.frequency.value = 210;
    fanFilter.Q.value = 1.6;
    this.fanGain = this.ctx.createGain();
    this.fanGain.gain.value = 0;
    fanSource.connect(fanFilter);
    fanFilter.connect(this.fanGain);
    this.fanGain.connect(this.sfxGain);
    fanSource.start();

    // 3. Mangle radio static loop
    const mangleSource = this.ctx.createBufferSource();
    mangleSource.buffer = this.noiseBuffer;
    mangleSource.loop = true;
    const mangleFilter = this.ctx.createBiquadFilter();
    mangleFilter.type = 'bandpass';
    mangleFilter.frequency.value = 1650;
    mangleFilter.Q.value = 2.4;
    this.mangleGain = this.ctx.createGain();
    this.mangleGain.gain.value = 0;
    mangleSource.connect(mangleFilter);
    mangleFilter.connect(this.mangleGain);
    this.mangleGain.connect(this.sfxGain);
    mangleSource.start();

    // 4. Vent/Flashlight electrical buzz
    const buzzOsc = this.ctx.createOscillator();
    buzzOsc.type = 'square';
    buzzOsc.frequency.value = 120;
    const buzzFilter = this.ctx.createBiquadFilter();
    buzzFilter.type = 'lowpass';
    buzzFilter.frequency.value = 420;
    this.ventBuzzGain = this.ctx.createGain();
    this.ventBuzzGain.gain.value = 0;
    buzzOsc.connect(buzzFilter);
    buzzFilter.connect(this.ventBuzzGain);
    this.ventBuzzGain.connect(this.sfxGain);
    buzzOsc.start();
  }

  public updateGameplayAudio(params: {
    active: boolean;
    monitorOpen: boolean;
    onCam11: boolean;
    disguiseOn: boolean;
    ventLightActive: boolean;
    flashlightOn: boolean;
    mangleIntensity: number; // 0..1
    musicBoxLevel: number;
    isWinding: boolean;
    puppetAttacking: boolean;
    dt: number;
  }): void {
    if (!this.ctx || !this.loopsStarted) return;
    const now = this.ctx.currentTime;

    if (!params.active) {
      this.ambientGain?.gain.setTargetAtTime(0, now, 0.08);
      this.fanGain?.gain.setTargetAtTime(0, now, 0.08);
      this.mangleGain?.gain.setTargetAtTime(0, now, 0.08);
      this.ventBuzzGain?.gain.setTargetAtTime(0, now, 0.08);
      return;
    }

    const maskMuffle = params.disguiseOn ? 0.45 : 1.0;
    const camMuffle = params.monitorOpen ? 0.55 : 1.0;

    this.ambientGain?.gain.setTargetAtTime(0.055 * maskMuffle, now, 0.08);
    this.fanGain?.gain.setTargetAtTime(0.095 * maskMuffle * camMuffle, now, 0.08);
    this.mangleGain?.gain.setTargetAtTime(
      params.mangleIntensity * 0.14 * (params.monitorOpen ? 0.5 : 1),
      now,
      0.08
    );
    this.ventBuzzGain?.gain.setTargetAtTime(
      params.ventLightActive || params.flashlightOn ? 0.032 : 0,
      now,
      0.03
    );

    // Music box melody
    if (params.musicBoxLevel > 0 && !params.puppetAttacking) {
      const tempo = params.musicBoxLevel < 25 ? 0.23 : 0.34;
      this.musicAccumulator += params.dt;
      if (this.musicAccumulator >= tempo) {
        this.musicAccumulator -= tempo;
        const freq = MUSIC_BOX_NOTES[this.musicStep % MUSIC_BOX_NOTES.length];
        this.musicStep++;
        // Audible strongly on CAM 11 or while winding at the desk, softly muffled otherwise
        const vol =
          params.onCam11 || params.isWinding
            ? 0.24
            : params.musicBoxLevel < 30
            ? 0.055
            : 0.02;
        this.playMusicBoxChime(freq, vol);
      }
    }

    // Winding ratchet clicks
    if (params.isWinding) {
      this.windTickAccumulator += params.dt;
      if (this.windTickAccumulator >= 0.11) {
        this.windTickAccumulator = 0;
        this.playWindTick();
      }
    }

    // Puppet attack melody
    if (params.puppetAttacking) {
      this.puppetAccumulator += params.dt;
      if (this.puppetAccumulator >= 0.19) {
        this.puppetAccumulator -= 0.19;
        const freq = PUPPET_ATTACK_NOTES[this.puppetStep % PUPPET_ATTACK_NOTES.length];
        this.puppetStep++;
        this.playMusicBoxChime(freq, 0.3);
      }
    }
  }

  private playMusicBoxChime(freq: number, volume: number): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, now);

    const overGain = this.ctx.createGain();
    overGain.gain.setValueAtTime(0.18, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.42);

    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    gain.connect(this.musicGain);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + 0.45);
    overtone.stop(now + 0.45);
  }

  private playWindTick(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(780, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.03);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  public playClick(pitch = 620): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.55, now + 0.04);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  public playFlashlightToggle(on: boolean): void {
    this.playClick(on ? 920 : 540);
  }

  public playMonitorToggle(open: boolean): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(open ? 180 : 340, now);
    osc.frequency.exponentialRampToValueAtTime(open ? 420 : 140, now + 0.14);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playMaskToggle(on: boolean): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(on ? 420 : 620, now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.24);
  }

  public playCameraStaticBurst(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1100;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.13);
  }

  public playFootstep(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.12);
    gain.gain.setValueAtTime(0.26, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playVentMove(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(340, now);
    filter.frequency.linearRampToValueAtTime(520, now + 0.25);
    filter.Q.value = 3;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.3);
  }

  public playDangerSting(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc1.type = 'sawtooth';
    osc2.type = 'square';
    osc1.frequency.setValueAtTime(72, now);
    osc2.frequency.setValueAtTime(76.5, now); // eerie beating dissonance
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.sfxGain);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.9);
    osc2.stop(now + 0.9);
  }

  public playBalloonBoyLaugh(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const notes = [520, 680, 560, 740];
    notes.forEach((f, idx) => {
      const t = now + idx * 0.095;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.82, t + 0.08);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.09);
    });
  }

  public playWarningBeep(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(880, now);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playJumpscare(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    // Intense layered mechanical screech (non-distorting, capped cleanly)
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(950, now);
    filter.Q.value = 0.9;

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.55, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.95);
    src.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 1.0);

    const freqs = [245, 368, 512, 790];
    freqs.forEach((f) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.linearRampToValueAtTime(f * 1.18, now + 0.15);
      osc.frequency.linearRampToValueAtTime(f * 0.85, now + 0.9);
      g.gain.setValueAtTime(0.16, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + 1.0);
    });
  }

  public playSixAmChime(): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const bells = [523.25, 659.25, 783.99, 1046.5];
    bells.forEach((f, idx) => {
      const t = now + idx * 0.45;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.32, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
      osc.connect(gain);
      gain.connect(this.musicGain!);
      osc.start(t);
      osc.stop(t + 1.25);
    });
  }

  // --- FNAF 1 Audio FX ---
  public playDoorSlam(closed: boolean): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(closed ? 140 : 95, now);
    osc.frequency.exponentialRampToValueAtTime(closed ? 36 : 165, now + 0.16);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.19);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.22, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    src.connect(filter);
    filter.connect(ng);
    ng.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.14);
  }

  public playDoorLightHum(active: boolean): void {
    if (!this.ctx || !this.loopsStarted) return;
    const now = this.ctx.currentTime;
    this.ventBuzzGain?.gain.setTargetAtTime(active ? 0.045 : 0, now, 0.03);
  }

  public playPowerOutage(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.95);
    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.0);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 1.05);
  }

  public playOutageMusicNote(step: number): void {
    const notes = [392.0, 440.0, 493.88, 392.0, 329.63, 329.63, 349.23, 392.0];
    const freq = notes[step % notes.length];
    this.playMusicBoxChime(freq, 0.24);
  }

  public playFoxyRun(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 6; i++) {
      const t = now + i * 0.11;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(115, t);
      osc.frequency.exponentialRampToValueAtTime(38, t + 0.08);
      g.gain.setValueAtTime(0.24 + i * 0.02, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.1);
    }
  }

  public playKitchenClatter(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const freqs = [620, 890, 1180];
    freqs.forEach((f, idx) => {
      const t = now + idx * 0.07;
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.6, t + 0.09);
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.11);
    });
  }

  public playFreddyLaugh(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [160, 145, 130].forEach((f, idx) => {
      const t = now + idx * 0.16;
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.78, t + 0.13);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  // --- FNAF 3 Audio FX ---
  public playAudioLure(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const notes = [660, 880, 740];
    notes.forEach((f, idx) => {
      const t = now + idx * 0.085;
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 1.12, t + 0.06);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.1);
    });
  }

  public playVentSeal(sealed: boolean): void {
    this.playDoorSlam(sealed);
  }

  public playSystemErrorBeep(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [520, 390].forEach((f, idx) => {
      const t = now + idx * 0.11;
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.1);
    });
  }

  public playRebootComplete(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [540, 760].forEach((f, idx) => {
      const t = now + idx * 0.09;
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.13);
    });
  }

  public playPhantomScare(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.38, now);
    g.gain.exponentialRampToValueAtTime(0.005, now + 0.55);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.58);
  }
}

export const soundEngine = new SoundEngine();
