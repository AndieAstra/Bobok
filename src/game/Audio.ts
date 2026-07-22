/** Procedural Web Audio music + SFX */

type OscType = OscillatorType;

export class GameAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private step = 0;
  private started = false;

  async unlock(): Promise<void> {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.85;
      this.master.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.22;
      this.musicGain.connect(this.master);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.55;
      this.sfxGain.connect(this.master);
    }
    if (this.ctx.state === "suspended") await this.ctx.resume();
    this.started = true;
  }

  startMusic(): void {
    if (!this.started || !this.ctx || this.musicTimer != null) return;
    this.step = 0;
    const tick = () => {
      this.playMusicStep();
      this.step++;
      this.musicTimer = window.setTimeout(tick, 220);
    };
    tick();
  }

  stopMusic(): void {
    if (this.musicTimer != null) {
      clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playMusicStep(): void {
    if (!this.ctx || !this.musicGain) return;
    // Light, looping river-bank motif (pentatonic-ish)
    const scale = [196, 220, 247, 294, 330, 392, 440];
    const pattern = [0, 2, 4, 2, 5, 4, 2, 0, 1, 3, 4, 3, 2, 4, 5, 4];
    const bass = [98, 98, 110, 123, 98, 87, 110, 98];
    const i = this.step % pattern.length;
    const note = scale[pattern[i]]!;
    const bassNote = bass[this.step % bass.length]!;

    this.tone(note, 0.16, "triangle", 0.07, this.musicGain);
    if (this.step % 2 === 0) {
      this.tone(bassNote, 0.28, "sine", 0.05, this.musicGain);
    }
    if (this.step % 4 === 0) {
      this.noiseBurst(0.04, 0.03, this.musicGain, 800);
    }
  }

  hop(): void {
    this.blip(520, 780, 0.08, "square", 0.12);
  }

  splash(): void {
    this.noiseBurst(0.22, 0.18, this.sfxGain, 1200);
    this.blip(180, 90, 0.18, "sine", 0.15);
  }

  squash(): void {
    this.blip(160, 40, 0.2, "sawtooth", 0.2);
    this.noiseBurst(0.12, 0.12, this.sfxGain, 600);
  }

  home(): void {
    this.arpeggio([392, 494, 587, 784], 0.08, 0.12);
  }

  levelClear(): void {
    this.arpeggio([330, 392, 494, 587, 740, 880], 0.09, 0.14);
  }

  fly(): void {
    this.blip(900, 1400, 0.1, "square", 0.1);
  }

  lady(): void {
    this.arpeggio([440, 554, 659], 0.07, 0.1);
  }

  die(): void {
    this.blip(300, 80, 0.35, "triangle", 0.18);
  }

  gameOver(): void {
    this.arpeggio([330, 262, 196, 147], 0.16, 0.16);
  }

  extraLife(): void {
    this.arpeggio([523, 659, 784, 1046], 0.07, 0.12);
  }

  private blip(
    from: number,
    to: number,
    dur: number,
    type: OscType,
    vol: number,
  ): void {
    if (!this.ctx || !this.sfxGain) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  private tone(
    freq: number,
    dur: number,
    type: OscType,
    vol: number,
    dest: GainNode,
  ): void {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(dest);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  private arpeggio(notes: number[], step: number, vol: number): void {
    if (!this.ctx || !this.sfxGain) return;
    notes.forEach((n, i) => {
      window.setTimeout(() => this.tone(n, step * 1.4, "triangle", vol, this.sfxGain!), i * step * 1000);
    });
  }

  private noiseBurst(
    dur: number,
    vol: number,
    dest: GainNode | null,
    filterFreq: number,
  ): void {
    if (!this.ctx || !dest) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = filterFreq;
    filter.Q.value = 0.8;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(dest);
    src.start(t0);
    src.stop(t0 + dur);
  }
}
