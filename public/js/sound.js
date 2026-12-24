const MUTE_KEY = 'llk_muted';

export class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem(MUTE_KEY) === '1';
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  isMuted() {
    return this.muted;
  }

  toggleMute() {
    this.muted = !this.muted;
    try {
      localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
    } catch {
      // ignore storage quota errors
    }
    return this.muted;
  }

  _tone(freq, { duration = 0.08, type = 'sine', gain = 0.09, delay = 0, endFreq = null } = {}) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const vol = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    vol.gain.setValueAtTime(0.0001, now);
    vol.gain.linearRampToValueAtTime(gain, now + 0.01);
    vol.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(vol);
    vol.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  select() {
    this._tone(520, { duration: 0.055, type: 'triangle', gain: 0.06, endFreq: 640 });
  }

  match(combo = 1) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5];
    const base = scale[Math.min(Math.max(combo - 1, 0), scale.length - 1)];
    this._tone(base, { duration: 0.09, type: 'triangle', gain: 0.09 });
    this._tone(base * 1.25, { duration: 0.14, type: 'sine', gain: 0.08, delay: 0.045 });
  }

  invalid() {
    this._tone(210, { duration: 0.08, type: 'sawtooth', gain: 0.045, endFreq: 165 });
    this._tone(165, { duration: 0.09, type: 'sawtooth', gain: 0.04, delay: 0.065, endFreq: 130 });
  }

  shuffle() {
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((f, i) => {
      this._tone(f, { duration: 0.07, type: 'triangle', gain: 0.06, delay: i * 0.045 });
    });
  }

  hint() {
    this._tone(740, { duration: 0.09, type: 'sine', gain: 0.06 });
    this._tone(987.77, { duration: 0.14, type: 'sine', gain: 0.06, delay: 0.07 });
  }

  countdownTick(isGo = false) {
    if (isGo) {
      this._tone(523.25, { duration: 0.09, type: 'triangle', gain: 0.09 });
      this._tone(783.99, { duration: 0.12, type: 'triangle', gain: 0.09, delay: 0.06 });
      this._tone(1046.5, { duration: 0.24, type: 'triangle', gain: 0.1, delay: 0.12 });
    } else {
      this._tone(440, { duration: 0.1, type: 'sine', gain: 0.07 });
    }
  }

  victory() {
    const fanfare = [523.25, 659.25, 783.99, 1046.5];
    fanfare.forEach((f, i) => {
      this._tone(f, {
        duration: i === fanfare.length - 1 ? 0.36 : 0.12,
        type: 'triangle',
        gain: 0.09,
        delay: i * 0.09,
      });
    });
  }

  reaction() {
    this._tone(660, { duration: 0.06, type: 'sine', gain: 0.04, endFreq: 880 });
  }

  cardFlip() {
    this._tone(340, { duration: 0.055, type: 'triangle', gain: 0.07, endFreq: 520 });
  }

  bellWin() {
    this._tone(1046.5, { duration: 0.28, type: 'sine', gain: 0.14 });
    this._tone(1568, { duration: 0.36, type: 'triangle', gain: 0.09, delay: 0.03 });
    this._tone(2093, { duration: 0.42, type: 'sine', gain: 0.06, delay: 0.06 });
  }

  bellWrong() {
    this._tone(220, { duration: 0.14, type: 'sawtooth', gain: 0.06, endFreq: 140 });
    this._tone(150, { duration: 0.22, type: 'sawtooth', gain: 0.05, delay: 0.1, endFreq: 100 });
  }

  turnNotify() {
    this._tone(587.33, { duration: 0.08, type: 'sine', gain: 0.06 });
    this._tone(783.99, { duration: 0.12, type: 'sine', gain: 0.06, delay: 0.08 });
  }

  guessRight() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => {
      this._tone(f, { duration: i === 4 ? 0.35 : 0.1, type: 'triangle', gain: 0.09, delay: i * 0.07 });
    });
  }

  guessWrong() {
    this._tone(330, { duration: 0.12, type: 'triangle', gain: 0.07, endFreq: 260 });
    this._tone(240, { duration: 0.22, type: 'sawtooth', gain: 0.045, delay: 0.11, endFreq: 180 });
  }

  wordPick() {
    this._tone(587.33, { duration: 0.07, type: 'triangle', gain: 0.07 });
    this._tone(880, { duration: 0.12, type: 'triangle', gain: 0.07, delay: 0.05 });
  }

  closeGuess() {
    this._tone(660, { duration: 0.08, type: 'sine', gain: 0.06, endFreq: 780 });
    this._tone(780, { duration: 0.08, type: 'sine', gain: 0.05, delay: 0.09, endFreq: 660 });
  }
}
