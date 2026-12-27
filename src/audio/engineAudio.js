import * as THREE from 'three';
import { SOUNDS_DATA } from '../assets/embeddedData.js';

export class EngineAudio {
  constructor() {
    this.ctx = null;
    this.buffers = {};
    this.idleSource = null;
    this.accelSource = null;
    this.skidSource = null;
    this.applauseSource = null;
    this.idleGain = null;
    this.accelGain = null;
    this.skidGain = null;
    this.applauseGain = null;
    this.isMuted = false;
    this.initialized = false;
    this.isDrifting = false;
    this.engineStarted = false;
    this.pitchMult = 1.0;
    this.sirenActive = false;
    this.sirenOsc = null;
    this.sirenLfo = null;
    this.sirenGain = null;
  }

  setVehiclePitch(mult = 1.0) {
    this.pitchMult = THREE.MathUtils.clamp(mult || 1.0, 0.65, 1.5);
  }

  setSiren(active) {
    this.sirenActive = !!active;
    if (!this.initialized || !this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      if (!this.sirenActive || this.isMuted) {
        if (this.sirenGain) this.sirenGain.gain.setTargetAtTime(0, t, 0.04);
        return;
      }
      if (!this.sirenOsc) {
        this.sirenOsc = this.ctx.createOscillator();
        this.sirenOsc.type = 'sawtooth';
        this.sirenOsc.frequency.setValueAtTime(760, t);

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1150, t);
        filter.Q.setValueAtTime(2.2, t);

        this.sirenLfo = this.ctx.createOscillator();
        this.sirenLfo.type = 'sine';
        this.sirenLfo.frequency.setValueAtTime(1.65, t);
        const lfoGain = this.ctx.createGain();
        lfoGain.gain.setValueAtTime(260, t);
        this.sirenLfo.connect(lfoGain);
        lfoGain.connect(this.sirenOsc.frequency);

        this.sirenGain = this.ctx.createGain();
        this.sirenGain.gain.setValueAtTime(0, t);

        this.sirenOsc.connect(filter);
        filter.connect(this.sirenGain);
        this.sirenGain.connect(this.ctx.destination);
        this.sirenOsc.start(t);
        this.sirenLfo.start(t);
      }
      this.sirenGain.gain.setTargetAtTime(0.11, t, 0.05);
    } catch (e) {}
  }

  playWaterSplashSound() {
    if (!this.initialized || this.isMuted || !this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const dur = 0.65;
      const sampleRate = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, Math.floor(sampleRate * dur), sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        const env = Math.pow(1 - i / data.length, 1.8);
        data[i] = (Math.random() * 2 - 1) * env;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(680, t);
      filter.frequency.exponentialRampToValueAtTime(180, t + dur);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.55, t);
      gain.gain.exponentialRampToValueAtTime(0.01, t + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(t);
    } catch (e) {}
  }

  async init() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        try { await this.ctx.resume(); } catch(e) {}
      }
      return;
    }
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioContextClass();
      if (this.ctx.state === 'suspended') {
        try { await this.ctx.resume(); } catch(e) {}
      }

      // Decode all audio buffers from embedded base64 data (CSP & file:// safe)
      for (const [key, dataUri] of Object.entries(SOUNDS_DATA)) {
        try {
          const commaIdx = dataUri.indexOf(',');
          const b64 = commaIdx >= 0 ? dataUri.slice(commaIdx + 1) : dataUri;
          const bin = window.atob(b64);
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          this.buffers[key] = await new Promise((resolve, reject) => {
            this.ctx.decodeAudioData(bytes.buffer.slice(0), resolve, reject);
          });
        } catch (err) {
          console.warn('Decode error for', key, err);
        }
      }

      // Setup Master Gains
      this.idleGain = this.ctx.createGain();
      this.idleGain.gain.setValueAtTime(0, this.ctx.currentTime);
      this.idleGain.connect(this.ctx.destination);

      this.accelGain = this.ctx.createGain();
      this.accelGain.gain.setValueAtTime(0, this.ctx.currentTime);
      this.accelGain.connect(this.ctx.destination);

      this.skidGain = this.ctx.createGain();
      this.skidGain.gain.setValueAtTime(0, this.ctx.currentTime);
      this.skidGain.connect(this.ctx.destination);

      this.applauseGain = this.ctx.createGain();
      this.applauseGain.gain.setValueAtTime(0, this.ctx.currentTime);
      this.applauseGain.connect(this.ctx.destination);

      this.startLoops();
      this.initialized = true;
    } catch (e) {
      console.warn('WebAudio init failed', e);
    }
  }

  startLoops() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;

    // Dual-Layer 2JZ Engine Loops
    if (this.buffers.engine_idle) {
      this.idleSource = this.ctx.createBufferSource();
      this.idleSource.buffer = this.buffers.engine_idle;
      this.idleSource.loop = true;
      this.idleSource.connect(this.idleGain);
      try { this.idleSource.start(t); } catch(e) {}
    }

    if (this.buffers.engine_accel) {
      this.accelSource = this.ctx.createBufferSource();
      this.accelSource.buffer = this.buffers.engine_accel;
      this.accelSource.loop = true;
      this.accelSource.playbackRate.setValueAtTime(0.8, t);
      this.accelSource.connect(this.accelGain);
      try { this.accelSource.start(t); } catch(e) {}
    }

    // Real Tire Skid Loop
    if (this.buffers.skid) {
      this.skidSource = this.ctx.createBufferSource();
      this.skidSource.buffer = this.buffers.skid;
      this.skidSource.loop = true;
      this.skidSource.connect(this.skidGain);
      try { this.skidSource.start(t); } catch(e) {}
    }

    // Stadium Applause Loop
    if (this.buffers.applause) {
      this.applauseSource = this.ctx.createBufferSource();
      this.applauseSource.buffer = this.buffers.applause;
      this.applauseSource.loop = true;
      this.applauseSource.connect(this.applauseGain);
      try { this.applauseSource.start(t); } catch(e) {}
    }

    this.engineStarted = true;
  }

  update(kmh) {
    if (!this.initialized || this.isMuted || !this.engineStarted) return;
    try {
      const t = this.ctx.currentTime;
      const speedRatio = Math.max(0, Math.min(kmh / 250, 1.2));
      const isStopped = kmh < 2;

      // Seamless dual-layer crossfade & dynamic pitch shift
      const targetIdleVol = isStopped ? 0.28 : Math.max(0, 0.28 * (1 - kmh / 85));
      this.idleGain.gain.setTargetAtTime(targetIdleVol, t, 0.05);

      const targetAccelVol = isStopped ? 0 : (0.16 + speedRatio * 0.44);
      this.accelGain.gain.setTargetAtTime(targetAccelVol, t, 0.05);

      const targetRate = (0.72 + speedRatio * 1.42) * (this.pitchMult || 1.0);
      if (this.accelSource && this.accelSource.playbackRate) {
        this.accelSource.playbackRate.setTargetAtTime(targetRate, t, 0.05);
      }
    } catch (e) {}
  }

  setDrifting(isDrifting) {
    if (!this.initialized || this.isMuted) return;
    this.isDrifting = isDrifting;
    try {
      const t = this.ctx.currentTime;
      const targetVol = isDrifting ? 0.38 : 0;
      this.skidGain.gain.setTargetAtTime(targetVol, t, isDrifting ? 0.04 : 0.09);
    } catch (e) {}
  }

  playCrashSound() {
    if (!this.initialized || this.isMuted || !this.buffers.crash) return;
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = this.buffers.crash;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.75, this.ctx.currentTime);
      src.connect(gain);
      gain.connect(this.ctx.destination);
      src.start();
    } catch (e) {}
  }

  playBoostSound() {
    if (!this.initialized || this.isMuted || !this.buffers.boost) return;
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = this.buffers.boost;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.7, this.ctx.currentTime);
      src.connect(gain);
      gain.connect(this.ctx.destination);
      src.start();
    } catch (e) {}
  }

  playPadBoostSound() {
    if (!this.initialized || this.isMuted || !this.buffers.boost) return;
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = this.buffers.boost;
      src.playbackRate.setValueAtTime(1.22, this.ctx.currentTime);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.62, this.ctx.currentTime);
      src.connect(gain);
      gain.connect(this.ctx.destination);
      src.start();
    } catch (e) {}
  }

  playLandingBoostSound() {
    if (!this.initialized || this.isMuted || !this.buffers.boost) return;
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = this.buffers.boost;
      src.playbackRate.setValueAtTime(1.36, this.ctx.currentTime);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.72, this.ctx.currentTime);
      src.connect(gain);
      gain.connect(this.ctx.destination);
      src.start();
    } catch (e) {}
  }

  playCountdownBeep(isGo) {
    if (!this.initialized || this.isMuted || !this.buffers.countdown) return;
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = this.buffers.countdown;
      src.playbackRate.setValueAtTime(isGo ? 1.45 : 1.0, this.ctx.currentTime);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.75, this.ctx.currentTime);
      src.connect(gain);
      gain.connect(this.ctx.destination);
      src.start();
    } catch (e) {}
  }

  playVictoryFanfare() {
    if (!this.initialized || this.isMuted) return;
    try {
      const t = this.ctx.currentTime;
      if (this.idleGain) this.idleGain.gain.setTargetAtTime(0, t, 0.1);
      if (this.accelGain) this.accelGain.gain.setTargetAtTime(0, t, 0.1);
      if (this.skidGain) this.skidGain.gain.setTargetAtTime(0, t, 0.1);

      if (this.buffers.victory) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.buffers.victory;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.85, t);
        src.connect(gain);
        gain.connect(this.ctx.destination);
        src.start();
      }
    } catch (e) {}
  }

  playApplause() {
    if (!this.initialized || this.isMuted) return;
    try {
      const t = this.ctx.currentTime;
      if (this.applauseGain) {
        this.applauseGain.gain.setTargetAtTime(0.55, t, 0.2);
      }
    } catch (e) {}
  }

  stopAll() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (this.idleGain) this.idleGain.gain.setValueAtTime(0, t);
    if (this.accelGain) this.accelGain.gain.setValueAtTime(0, t);
    if (this.skidGain) this.skidGain.gain.setValueAtTime(0, t);
    if (this.applauseGain) this.applauseGain.gain.setValueAtTime(0, t);
    if (this.sirenGain) this.sirenGain.gain.setValueAtTime(0, t);
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.isMuted) {
      this.stopAll();
    }
    return !this.isMuted;
  }
}
