export class AudioController {
  constructor() {
    this.ctx = null;
    this.isEnabled = false;
    
    // Nodes
    this.masterVolume = null;
    this.ambientOsc1 = null;
    this.ambientOsc2 = null;
    this.ambientFilter = null;
    
    // Heartbeat scheduler variables
    this.bpm = 72;
    this.heartbeatIntervalId = null;
    
    // Track active model
    this.activeModelId = 'heart';
  }
  
  init() {
    if (this.ctx) return;
    
    // Create audio context
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioContextClass();
    
    // Master volume node
    this.masterVolume = this.ctx.createGain();
    this.masterVolume.gain.value = 0.15; // Soft master volume
    this.masterVolume.connect(this.ctx.destination);
    
    this.setupAmbientPad();
    this.startHeartbeatScheduler();
  }
  
  enable() {
    this.init();
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    this.isEnabled = true;
    this.masterVolume.gain.setValueAtTime(0.15, this.ctx.currentTime);
  }
  
  disable() {
    if (!this.ctx) return;
    this.isEnabled = false;
    this.masterVolume.gain.setValueAtTime(0.0, this.ctx.currentTime);
  }
  
  playClick() {
    if (!this.isEnabled || !this.ctx) return;
    
    const time = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, time);
    osc.frequency.exponentialRampToValueAtTime(100, time + 0.1);
    
    gain.gain.setValueAtTime(0.08, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.1);
    
    osc.connect(gain);
    gain.connect(this.masterVolume);
    
    osc.start(time);
    osc.stop(time + 0.12);
  }
  
  playSuccess() {
    if (!this.isEnabled || !this.ctx) return;
    
    const time = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(440, time);
    osc.frequency.setValueAtTime(880, time + 0.08);
    
    gain.gain.setValueAtTime(0.05, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.25);
    
    osc.connect(gain);
    gain.connect(this.masterVolume);
    
    osc.start(time);
    osc.stop(time + 0.26);
  }
  
  setupAmbientPad() {
    const time = this.ctx.currentTime;
    
    // Lowpass filter for warm tone
    this.ambientFilter = this.ctx.createBiquadFilter();
    this.ambientFilter.type = 'lowpass';
    this.ambientFilter.frequency.setValueAtTime(250, time);
    this.ambientFilter.Q.setValueAtTime(3.0, time);
    
    // Osc 1 (fundamental chord note)
    this.ambientOsc1 = this.ctx.createOscillator();
    this.ambientOsc1.type = 'sawtooth';
    this.ambientOsc1.frequency.setValueAtTime(110, time); // A2
    
    // Osc 2 (detuned minor fifth)
    this.ambientOsc2 = this.ctx.createOscillator();
    this.ambientOsc2.type = 'triangle';
    this.ambientOsc2.frequency.setValueAtTime(164.81, time); // E3 detuned
    
    const oscGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime(0.04, time);
    
    // Modulate filter frequency slowly with LFO (ambient movement)
    const lfo = this.ctx.createOscillator();
    lfo.frequency.setValueAtTime(0.12, time); // super slow
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.setValueAtTime(60, time); // sweep range
    
    lfo.connect(lfoGain);
    lfoGain.connect(this.ambientFilter.frequency);
    
    this.ambientOsc1.connect(this.ambientFilter);
    this.ambientOsc2.connect(this.ambientFilter);
    this.ambientFilter.connect(oscGain);
    oscGain.connect(this.masterVolume);
    
    lfo.start(time);
    this.ambientOsc1.start(time);
    this.ambientOsc2.start(time);
  }
  
  setModelTheme(modelId) {
    this.activeModelId = modelId;
    if (!this.ctx || !this.ambientFilter) return;
    
    const time = this.ctx.currentTime;
    
    // Shift ambient pad harmonic pitch based on the selected screen
    if (modelId === 'heart') {
      this.ambientOsc1.frequency.exponentialRampToValueAtTime(110, time + 1.0); // A2
      this.ambientOsc2.frequency.exponentialRampToValueAtTime(164.81, time + 1.0); // E3
      this.ambientFilter.frequency.exponentialRampToValueAtTime(250, time + 0.5);
    } else if (modelId === 'dna') {
      this.ambientOsc1.frequency.exponentialRampToValueAtTime(130.81, time + 1.0); // C3
      this.ambientOsc2.frequency.exponentialRampToValueAtTime(196.00, time + 1.0); // G3
      this.ambientFilter.frequency.exponentialRampToValueAtTime(450, time + 0.5);
    } else if (modelId === 'brain') {
      this.ambientOsc1.frequency.exponentialRampToValueAtTime(146.83, time + 1.0); // D3
      this.ambientOsc2.frequency.exponentialRampToValueAtTime(220.00, time + 1.0); // A3
      this.ambientFilter.frequency.exponentialRampToValueAtTime(350, time + 0.5);
    }
  }
  
  startHeartbeatScheduler() {
    const playThump = () => {
      if (!this.isEnabled || this.activeModelId !== 'heart') return;
      
      const time = this.ctx.currentTime;
      
      // Thump 1: Lub
      const osc1 = this.ctx.createOscillator();
      const gain1 = this.ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(55, time);
      osc1.frequency.exponentialRampToValueAtTime(10, time + 0.12);
      gain1.gain.setValueAtTime(0.3, time);
      gain1.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
      osc1.connect(gain1);
      gain1.connect(this.masterVolume);
      osc1.start(time);
      osc1.stop(time + 0.13);
      
      // Thump 2: Dub (160ms later)
      const delay = 0.15;
      const osc2 = this.ctx.createOscillator();
      const gain2 = this.ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(45, time + delay);
      osc2.frequency.exponentialRampToValueAtTime(10, time + delay + 0.15);
      gain2.gain.setValueAtTime(0.2, time + delay);
      gain2.gain.exponentialRampToValueAtTime(0.001, time + delay + 0.15);
      osc2.connect(gain2);
      gain2.connect(this.masterVolume);
      osc2.start(time + delay);
      osc2.stop(time + delay + 0.16);
    };
    
    // Set up scheduler interval
    const scheduleNext = () => {
      playThump();
      const delayMs = (60 / this.bpm) * 1000;
      this.heartbeatIntervalId = setTimeout(scheduleNext, delayMs);
    };
    
    scheduleNext();
  }
  
  setBpm(bpm) {
    this.bpm = bpm;
  }
  
  stop() {
    if (this.heartbeatIntervalId) {
      clearTimeout(this.heartbeatIntervalId);
    }
    if (this.ambientOsc1) this.ambientOsc1.stop();
    if (this.ambientOsc2) this.ambientOsc2.stop();
    if (this.ctx) this.ctx.close();
  }
}
