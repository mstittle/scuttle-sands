// Synthesised sound effects and an original chiptune loop (Web Audio API).

import type { Audio, SfxName } from "./types";

type Wave = OscillatorType;

const midiToHz = (m: number): number => 440 * 2 ** ((m - 69) / 12);

// Original 4-bar desert melody in D Phrygian dominant, eighth notes (0 = rest).
const MELODY = [
  74, 0, 75, 78, 79, 78, 75, 74,
  81, 0, 79, 78, 75, 0, 74, 0,
  74, 75, 78, 79, 81, 82, 81, 79,
  78, 0, 75, 78, 74, 0, 0, 0,
  86, 0, 84, 82, 81, 0, 79, 78,
  79, 81, 79, 78, 75, 0, 78, 0,
  74, 0, 78, 75, 74, 0, 70, 72,
  74, 0, 0, 0, 74, 75, 74, 0,
];
// Bass line in quarter notes, each held for two steps.
const BASS = [50, 57, 50, 57, 51, 58, 50, 57, 50, 57, 55, 57, 51, 50, 45, 50,
  46, 53, 46, 53, 48, 55, 48, 55, 50, 57, 51, 58, 50, 45, 50, 50];
const TEMPO = 132; // bpm
const STEP_SEC = 60 / TEMPO / 2;
const LOOKAHEAD = 0.12;

export function createAudio(): Audio {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let musicGain: GainNode | null = null;
  let noiseBuf: AudioBuffer | null = null;
  let muted = false;
  let musicTimer: number | null = null;
  let step = 0;
  let nextTime = 0;

  function unlock(): void {
    if (ctx) {
      if (ctx.state === "suspended") void ctx.resume();
      return;
    }
    try {
      ctx = new AudioContext();
    } catch {
      return; // audio unsupported: stay silent
    }
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    musicGain = ctx.createGain();
    musicGain.gain.value = 0.35;
    musicGain.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }

  function tone(
    freq: number, start: number, dur: number, wave: Wave, vol: number,
    slideTo?: number, out: AudioNode | null = master,
  ): void {
    if (!ctx || !out) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
    g.gain.setValueAtTime(vol, start);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(g).connect(out);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  function noise(start: number, dur: number, vol: number, cutoff: number, out: AudioNode | null = master): void {
    if (!ctx || !out || !noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = cutoff;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, start);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    src.connect(f).connect(g).connect(out);
    src.start(start);
    src.stop(start + dur);
  }

  function arpeggio(notes: number[], gap: number, dur: number, wave: Wave, vol: number): void {
    if (!ctx) return;
    const t = ctx.currentTime;
    notes.forEach((n, i) => tone(midiToHz(n), t + i * gap, dur, wave, vol));
  }

  const SFX: Record<SfxName, () => void> = {
    hop: () => ctx && tone(330, ctx.currentTime, 0.07, "square", 0.18, 660),
    crash: () => {
      if (!ctx) return;
      noise(ctx.currentTime, 0.35, 0.6, 1800);
      tone(160, ctx.currentTime, 0.3, "sawtooth", 0.25, 40);
    },
    sink: () => {
      if (!ctx) return;
      tone(500, ctx.currentTime, 0.8, "triangle", 0.3, 60);
      noise(ctx.currentTime, 0.8, 0.25, 500);
    },
    burrow: () => arpeggio([74, 78, 81, 86], 0.07, 0.12, "square", 0.18),
    levelClear: () => arpeggio([74, 78, 81, 86, 81, 86, 90, 93], 0.1, 0.18, "square", 0.2),
    gameOver: () => arpeggio([74, 73, 70, 69, 62], 0.22, 0.3, "triangle", 0.35),
    extraLife: () => arpeggio([86, 90, 93, 98, 93, 98], 0.05, 0.08, "square", 0.15),
    tick: () => ctx && tone(1200, ctx.currentTime, 0.04, "square", 0.08),
    select: () => ctx && tone(660, ctx.currentTime, 0.06, "square", 0.15, 990),
  };

  function scheduleMusic(): void {
    if (!ctx || !musicGain) return;
    while (nextTime < ctx.currentTime + LOOKAHEAD) {
      const i = step % MELODY.length;
      const lead = MELODY[i]!;
      if (lead) tone(midiToHz(lead), nextTime, STEP_SEC * 0.9, "square", 0.12, undefined, musicGain);
      if (i % 2 === 0) {
        const bass = BASS[(i / 2) % BASS.length]!;
        tone(midiToHz(bass), nextTime, STEP_SEC * 1.8, "triangle", 0.35, undefined, musicGain);
      }
      if (i % 2 === 1) noise(nextTime, 0.03, 0.08, 7000, musicGain);
      nextTime += STEP_SEC;
      step++;
    }
  }

  return {
    unlock,
    play: (name) => SFX[name](),
    startMusic() {
      if (!ctx || musicTimer !== null) return;
      step = 0;
      nextTime = ctx.currentTime + 0.05;
      musicTimer = window.setInterval(scheduleMusic, 25);
    },
    stopMusic() {
      if (musicTimer !== null) window.clearInterval(musicTimer);
      musicTimer = null;
    },
    setPaused(paused) {
      if (!ctx) return;
      if (paused) void ctx.suspend();
      else void ctx.resume();
    },
    toggleMute() {
      muted = !muted;
      if (master && ctx) master.gain.setValueAtTime(muted ? 0 : 0.5, ctx.currentTime);
      return muted;
    },
    isMuted: () => muted,
  };
}
