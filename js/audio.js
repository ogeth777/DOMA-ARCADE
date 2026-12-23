export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;

    this.musicEnabled = true;
    this.sfxEnabled = true;
    this.muted = false;

    this.musicTimer = null;
    this.nextNoteTime = 0;
    this.stepIndex = 0;
    this.isPlayingMusic = false;
    this.tempo = 132;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.musicGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();

    this.musicGain.connect(this.masterGain);
    this.sfxGain.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    this.applyVolumes();
  }

  applyVolumes() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.8, now, 0.02);
    this.musicGain.gain.setTargetAtTime(this.musicEnabled ? 0.28 : 0, now, 0.04);
    this.sfxGain.gain.setTargetAtTime(this.sfxEnabled ? 0.72 : 0, now, 0.02);
  }

  setSettings({ music, sfx, muted }) {
    if (typeof music === 'boolean') this.musicEnabled = music;
    if (typeof sfx === 'boolean') this.sfxEnabled = sfx;
    if (typeof muted === 'boolean') this.muted = muted;
    this.applyVolumes();
  }

  setTempoMultiplier(mult) {
    this.tempo = Math.min(162, Math.max(128, 130 * mult));
  }

  startMusic() {
    this.init();
    if (!this.ctx || this.isPlayingMusic) return;
    this.isPlayingMusic = true;
    this.nextNoteTime = this.ctx.currentTime + 0.05;
    this.stepIndex = 0;

    const lookaheadMs = 25;
    const scheduleAheadSec = 0.12;

    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || !this.isPlayingMusic) return;
      while (this.nextNoteTime < this.ctx.currentTime + scheduleAheadSec) {
        this.scheduleStep(this.stepIndex, this.nextNoteTime);
        const secondsPer16th = 60 / this.tempo / 4;
        this.nextNoteTime += secondsPer16th;
        this.stepIndex = (this.stepIndex + 1) % 32;
      }
    }, lookaheadMs);
  }

  stopMusic() {
    this.isPlayingMusic = false;
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  scheduleStep(step, time) {
    if (!this.musicEnabled || this.muted) return;

    // Driving synthwave bassline in C minor / Eb major
    const bassNotes = [
      65.41, 65.41, 130.81, 65.41, 65.41, 65.41, 116.54, 65.41,
      58.27, 58.27, 116.54, 58.27, 58.27, 58.27, 103.83, 58.27,
      51.91, 51.91, 103.83, 51.91, 51.91, 51.91, 98.00, 51.91,
      49.00, 49.00, 98.00, 49.00, 61.74, 65.41, 77.78, 98.00,
    ];

    const freq = bassNotes[step];
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(step % 4 === 2 ? 980 : 540, time);
    filter.frequency.exponentialRampToValueAtTime(220, time + 0.12);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.24, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.13);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + 0.14);

    // Lead arpeggio accents
    const arpSteps = [0, 3, 6, 8, 11, 14, 16, 19, 22, 24, 27, 30];
    if (arpSteps.includes(step)) {
      const arpNotes = [261.63, 311.13, 392.0, 466.16, 523.25, 392.0];
      const leadFreq = arpNotes[(step + Math.floor(step / 8)) % arpNotes.length];
      const lead = this.ctx.createOscillator();
      const leadGain = this.ctx.createGain();
      lead.type = 'triangle';
      lead.frequency.setValueAtTime(leadFreq, time);
      leadGain.gain.setValueAtTime(0.001, time);
      leadGain.gain.linearRampToValueAtTime(0.09, time + 0.01);
      leadGain.gain.exponentialRampToValueAtTime(0.001, time + 0.18);
      lead.connect(leadGain);
      leadGain.connect(this.musicGain);
      lead.start(time);
      lead.stop(time + 0.2);
    }

    // Kick on beats (0, 4, 8, 12...)
    if (step % 4 === 0) {
      const kick = this.ctx.createOscillator();
      const kGain = this.ctx.createGain();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(145, time);
      kick.frequency.exponentialRampToValueAtTime(38, time + 0.11);
      kGain.gain.setValueAtTime(0.45, time);
      kGain.gain.exponentialRampToValueAtTime(0.001, time + 0.13);
      kick.connect(kGain);
      kGain.connect(this.musicGain);
      kick.start(time);
      kick.stop(time + 0.14);
    }

    // Snare/clap on 4 & 12 (step 4, 12, 20, 28)
    if (step % 8 === 4) {
      this.triggerNoiseBurst(time, 0.08, 1400, 0.16, this.musicGain);
    } else if (step % 2 === 1) {
      // Crisp hi-hat offbeat
      this.triggerNoiseBurst(time, 0.03, 5500, 0.055, this.musicGain);
    }
  }

  triggerNoiseBurst(time, duration, highpassFreq, volume, dest) {
    if (!this.ctx) return;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(highpassFreq, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    noise.start(time);
  }

  playTone({ freqStart, freqEnd, duration = 0.12, type = 'sine', volume = 0.25, delay = 0 }) {
    this.init();
    if (!this.ctx || !this.sfxEnabled || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t);
    if (freqEnd && freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + duration);
    }
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  playJump() {
    this.playTone({ freqStart: 280, freqEnd: 680, duration: 0.14, type: 'triangle', volume: 0.28 });
    this.playTone({ freqStart: 420, freqEnd: 920, duration: 0.11, type: 'sine', volume: 0.15, delay: 0.02 });
  }

  playSlide() {
    this.init();
    if (!this.ctx || !this.sfxEnabled || this.muted) return;
    this.triggerNoiseBurst(this.ctx.currentTime, 0.14, 1800, 0.22, this.sfxGain);
    this.playTone({ freqStart: 360, freqEnd: 130, duration: 0.14, type: 'sawtooth', volume: 0.12 });
  }

  playLand() {
    this.playTone({ freqStart: 120, freqEnd: 55, duration: 0.07, type: 'sine', volume: 0.18 });
  }

  playCoin(combo = 1) {
    const pitchBoost = Math.min(8, combo - 1) * 45;
    this.playTone({ freqStart: 880 + pitchBoost, freqEnd: 1320 + pitchBoost, duration: 0.08, type: 'sine', volume: 0.22 });
  }

  playDoma() {
    this.playTone({ freqStart: 587.33, freqEnd: 587.33, duration: 0.12, type: 'triangle', volume: 0.25 });
    this.playTone({ freqStart: 880, freqEnd: 880, duration: 0.14, type: 'sine', volume: 0.25, delay: 0.05 });
    this.playTone({ freqStart: 1174.66, freqEnd: 1318.5, duration: 0.18, type: 'sine', volume: 0.22, delay: 0.1 });
  }

  playPowerup() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      this.playTone({ freqStart: n, freqEnd: n * 1.05, duration: 0.12, type: 'triangle', volume: 0.22, delay: idx * 0.045 });
    });
  }

  playShieldBreak() {
    this.init();
    if (!this.ctx || !this.sfxEnabled || this.muted) return;
    this.triggerNoiseBurst(this.ctx.currentTime, 0.22, 900, 0.3, this.sfxGain);
    this.playTone({ freqStart: 620, freqEnd: 140, duration: 0.26, type: 'sawtooth', volume: 0.25 });
  }

  playSmash() {
    this.init();
    if (!this.ctx || !this.sfxEnabled || this.muted) return;
    this.triggerNoiseBurst(this.ctx.currentTime, 0.12, 700, 0.24, this.sfxGain);
    this.playTone({ freqStart: 220, freqEnd: 90, duration: 0.14, type: 'square', volume: 0.2 });
  }

  playMilestone() {
    [523.25, 659.25, 783.99, 1046.5].forEach((n, idx) => {
      this.playTone({ freqStart: n, freqEnd: n, duration: 0.15, type: 'triangle', volume: 0.2, delay: idx * 0.06 });
    });
  }

  playGameOver() {
    this.init();
    if (!this.ctx || !this.sfxEnabled || this.muted) return;
    this.triggerNoiseBurst(this.ctx.currentTime, 0.34, 300, 0.35, this.sfxGain);
    this.playTone({ freqStart: 300, freqEnd: 55, duration: 0.42, type: 'sawtooth', volume: 0.28 });
    this.playTone({ freqStart: 190, freqEnd: 42, duration: 0.48, type: 'square', volume: 0.18, delay: 0.06 });
  }

  playClick() {
    this.playTone({ freqStart: 700, freqEnd: 920, duration: 0.05, type: 'sine', volume: 0.14 });
  }

  playUnlock() {
    this.playMilestone();
  }
}