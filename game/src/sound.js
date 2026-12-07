// sound.js — every sound is synthesised with WebAudio: no audio files, so
// the game stays fully offline. A kick is a low thump, a pass a soft tick,
// the whistle is two square-wave blasts and a goal is a burst of crowd
// noise under a rising three-note cheer.

export class Sound {
  constructor() {
    this.ctx = null; // created on the first user gesture (browser policy)
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (AudioCtor) this.ctx = new AudioCtor();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  tone(freqFrom, freqTo, seconds, type, volume, delay = 0) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(freqTo, 1), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + seconds);
  }

  kick(power) {
    this.tone(150, 45, 0.12, 'sine', 0.25 + 0.3 * power);
  }

  pass() {
    this.tone(320, 210, 0.06, 'triangle', 0.12);
  }

  whistle(times = 1) {
    for (let i = 0; i < times; i++) this.tone(2350, 2250, 0.16, 'square', 0.05, i * 0.22);
  }

  goalCheer() {
    if (!this.ctx) return;
    // A second of crowd noise: white noise through a swelling band filter.
    const seconds = 1.1;
    const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate * seconds, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    filter.Q.value = 0.6;
    const gain = this.ctx.createGain();
    const t0 = this.ctx.currentTime;
    gain.gain.setValueAtTime(0.001, t0);
    gain.gain.exponentialRampToValueAtTime(0.22, t0 + 0.15);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    noise.connect(filter).connect(gain).connect(this.ctx.destination);
    noise.start(t0);
    this.tone(523, 523, 0.14, 'triangle', 0.12, 0.05);
    this.tone(659, 659, 0.14, 'triangle', 0.12, 0.2);
    this.tone(784, 784, 0.3, 'triangle', 0.14, 0.35);
  }
}
