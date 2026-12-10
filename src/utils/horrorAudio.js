// Procedural Web Audio API engine for Paranormal India
// Generates atmospheric ambience and Spirit Radio EVP static without external audio files.

class HorrorAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.activeNodes = [];
    this.radioNodes = null;
    this.currentPreset = null;
    this.volume = 0.35;
    this.muted = false;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return true;
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.08
      );
    }
  }

  setMuted(isMuted) {
    this.muted = Boolean(isMuted);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.08
      );
    }
  }

  stopAll() {
    this.activeNodes.forEach((node) => {
      try {
        if (node.stop) node.stop();
        if (node.disconnect) node.disconnect();
      } catch {
        // Ignore already stopped nodes
      }
    });
    this.activeNodes = [];
    this.currentPreset = null;
  }

  createNoiseBuffer(seconds = 4, whiteRatio = 0.02) {
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * seconds;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      if (whiteRatio >= 0.9) {
        data[i] = white * 0.5;
      } else {
        data[i] = (lastOut + whiteRatio * white) / (1 + whiteRatio);
        lastOut = data[i];
        data[i] *= 3.0;
      }
    }
    return buffer;
  }

  startAmbience(preset = 'drone') {
    if (!this.init()) return;
    if (this.currentPreset === preset && this.activeNodes.length > 0) return;

    this.stopAll();
    this.currentPreset = preset;

    const now = this.ctx.currentTime;

    // 1. Subtle low cinematic drone (shared foundation) with smooth fade-in
    const droneOsc = this.ctx.createOscillator();
    const droneGain = this.ctx.createGain();
    droneOsc.type = 'sine';
    droneOsc.frequency.setValueAtTime(preset === 'underground' ? 42 : preset === 'palace' ? 48 : 52, now);
    droneGain.gain.setValueAtTime(0.001, now);
    droneGain.gain.exponentialRampToValueAtTime(0.055, now + 1.2);
    droneOsc.connect(droneGain);
    droneGain.connect(this.masterGain);
    droneOsc.start();
    this.activeNodes.push(droneOsc, droneGain);

    // 2. Filtered noise layer tailored to environment
    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = this.createNoiseBuffer(4, preset === 'rain' ? 0.14 : 0.02);
    noiseSource.loop = true;

    const filter = this.ctx.createBiquadFilter();
    const noiseGain = this.ctx.createGain();

    if (preset === 'beach') {
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(340, now);
      noiseGain.gain.setValueAtTime(0.2, now);

      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(0.14, now);
      lfoGain.gain.setValueAtTime(180, now);
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
      this.activeNodes.push(lfo, lfoGain);
    } else if (preset === 'forest' || preset === 'wind') {
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(preset === 'forest' ? 480 : 320, now);
      filter.Q.setValueAtTime(1.8, now);
      noiseGain.gain.setValueAtTime(0.13, now);

      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(0.09, now);
      lfoGain.gain.setValueAtTime(140, now);
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
      this.activeNodes.push(lfo, lfoGain);
    } else if (preset === 'rain') {
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(920, now);
      filter.Q.setValueAtTime(0.7, now);
      noiseGain.gain.setValueAtTime(0.11, now);
    } else if (preset === 'underground') {
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(175, now);
      noiseGain.gain.setValueAtTime(0.12, now);
    } else {
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(240, now);
      noiseGain.gain.setValueAtTime(0.085, now);
    }

    noiseSource.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.masterGain);
    noiseSource.start();
    this.activeNodes.push(noiseSource, filter, noiseGain);
  }

  startRadioStatic() {
    if (!this.init()) return;
    if (this.radioNodes) return;

    const now = this.ctx.currentTime;
    const staticSrc = this.ctx.createBufferSource();
    staticSrc.buffer = this.createNoiseBuffer(3, 0.95);
    staticSrc.loop = true;

    const bandpass = this.ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(1400, now);
    bandpass.Q.setValueAtTime(1.1, now);

    const staticGain = this.ctx.createGain();
    staticGain.gain.setValueAtTime(0.08, now);

    // Carrier / EVP formant oscillator
    const carrierOsc = this.ctx.createOscillator();
    carrierOsc.type = 'sawtooth';
    carrierOsc.frequency.setValueAtTime(140, now);

    const carrierFilter = this.ctx.createBiquadFilter();
    carrierFilter.type = 'bandpass';
    carrierFilter.frequency.setValueAtTime(620, now);
    carrierFilter.Q.setValueAtTime(5.0, now);

    const carrierGain = this.ctx.createGain();
    carrierGain.gain.setValueAtTime(0.0, now);

    staticSrc.connect(bandpass);
    bandpass.connect(staticGain);
    staticGain.connect(this.masterGain);

    carrierOsc.connect(carrierFilter);
    carrierFilter.connect(carrierGain);
    carrierGain.connect(this.masterGain);

    staticSrc.start();
    carrierOsc.start();

    this.radioNodes = {
      staticSrc,
      bandpass,
      staticGain,
      carrierOsc,
      carrierFilter,
      carrierGain,
    };
  }

  updateRadioFrequency(freqMhz, signalStrength = 0) {
    if (!this.radioNodes || !this.ctx) return;
    const now = this.ctx.currentTime;
    const { bandpass, staticGain, carrierOsc, carrierFilter, carrierGain } = this.radioNodes;

    // Static gets quieter as signal locks in
    const staticVol = Math.max(0.02, 0.095 - signalStrength * 0.065);
    staticGain.gain.setTargetAtTime(staticVol, now, 0.06);
    bandpass.frequency.setTargetAtTime(900 + (freqMhz - 87.5) * 65, now, 0.06);

    // Subtle synthetic voice-like carrier modulation when near an EVP marker
    const carrierVol = signalStrength > 0.35 ? signalStrength * 0.045 : 0;
    carrierGain.gain.setTargetAtTime(carrierVol, now, 0.08);
    carrierOsc.frequency.setTargetAtTime(110 + (freqMhz % 7) * 18, now, 0.08);
    carrierFilter.frequency.setTargetAtTime(480 + signalStrength * 520, now, 0.08);
  }

  stopRadioStatic() {
    if (!this.radioNodes) return;
    const { staticSrc, staticGain, carrierOsc, carrierGain, bandpass, carrierFilter } =
      this.radioNodes;
    [staticSrc, carrierOsc].forEach((n) => {
      try {
        n.stop();
      } catch {
        // ignore
      }
    });
    [staticSrc, staticGain, carrierOsc, carrierGain, bandpass, carrierFilter].forEach((n) => {
      try {
        n.disconnect();
      } catch {
        // ignore
      }
    });
    this.radioNodes = null;
  }

  playAlertTone() {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(132, now);
      osc.frequency.exponentialRampToValueAtTime(54, now + 0.55);
      gain.gain.setValueAtTime(0.065, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.62);
    } catch {
      // Ignore audio errors
    }
  }

  playWaterDrop() {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(720, now);
      osc.frequency.exponentialRampToValueAtTime(1180, now + 0.09);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.16);
    } catch {
      // ignore
    }
  }

  destroy() {
    this.stopRadioStatic();
    this.stopAll();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
    }
  }
}

export const horrorAudio = new HorrorAudioEngine();
