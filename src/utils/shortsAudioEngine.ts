import { AnimatedMusicMood, AnimatedShortStory } from '../types';
import { getStoryDurationSec } from './shortsCanvasRenderer';

const MAX_SOFT_MUSIC_GAIN = 0.34;

function clampVolume(volume: number): number {
  if (!Number.isFinite(volume)) return 0.45;
  return Math.max(0, Math.min(1, volume));
}

/**
 * Schedules soft, peaceful, copyright-free procedural instrumental background music
 * onto any BaseAudioContext (works identically for live AudioContext AND OfflineAudioContext
 * MP4 export across 20s to 180s). ZERO spoken voiceover or speech synthesis.
 */
function scheduleSoftBackgroundMusic(
  ctx: BaseAudioContext,
  destination: AudioNode,
  mood: AnimatedMusicMood,
  startOffsetSec: number,
  durationSec: number,
  baseTime: number
) {
  const envelope = ctx.createGain();
  envelope.gain.setValueAtTime(0.0001, baseTime);
  envelope.gain.exponentialRampToValueAtTime(1.0, baseTime + 0.9);
  const endTime = baseTime + durationSec;
  envelope.gain.setValueAtTime(1.0, Math.max(baseTime + 0.95, endTime - 1.1));
  envelope.gain.exponentialRampToValueAtTime(0.0001, endTime);
  envelope.connect(destination);

  // Warm, mellow harmonic drone pad (filtered softly so it never feels harsh)
  const padFreqs =
    mood === 'desert_oud'
      ? [146.83, 220.0, 293.66]
      : mood === 'epic_percussion'
        ? [110.0, 164.81, 220.0]
        : [130.81, 196.0, 261.63];

  const padFilter = ctx.createBiquadFilter();
  padFilter.type = 'lowpass';
  padFilter.frequency.setValueAtTime(420, baseTime);
  padFilter.connect(envelope);

  for (const freq of padFreqs) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, baseTime);
    g.gain.setValueAtTime(0.24 / padFreqs.length, baseTime);
    osc.connect(g);
    g.connect(padFilter);
    osc.start(baseTime);
    osc.stop(endTime + 0.05);
  }

  // Gentle contemplative melodic notes
  const scale =
    mood === 'desert_oud'
      ? [293.66, 311.13, 369.99, 392.0, 440.0, 392.0, 369.99, 293.66]
      : mood === 'epic_percussion'
        ? [220.0, 261.63, 293.66, 329.63, 392.0, 329.63, 293.66, 220.0]
        : [261.63, 293.66, 329.63, 392.0, 440.0, 392.0, 329.63, 261.63];

  const stepSec = mood === 'sanctuary_ambient' ? 1.65 : 1.35;
  const firstStep = Math.floor(startOffsetSec / stepSec);
  const lastStep = Math.ceil((startOffsetSec + durationSec) / stepSec);

  for (let step = firstStep; step <= lastStep; step++) {
    const noteTimeAbs = step * stepSec;
    const relTime = noteTimeAbs - startOffsetSec;
    if (relTime < 0 || relTime >= durationSec - 0.1) continue;

    const when = baseTime + relTime;
    const osc = ctx.createOscillator();
    const noteFilter = ctx.createBiquadFilter();
    const noteGain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(scale[step % scale.length], when);
    noteFilter.type = 'lowpass';
    noteFilter.frequency.setValueAtTime(980, when);
    noteFilter.frequency.exponentialRampToValueAtTime(280, when + 1.25);

    noteGain.gain.setValueAtTime(0.0001, when);
    noteGain.gain.linearRampToValueAtTime(0.095, when + 0.06);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, when + 1.4);

    osc.connect(noteFilter);
    noteFilter.connect(noteGain);
    noteGain.connect(envelope);
    osc.start(when);
    osc.stop(when + 1.45);
  }

  // Soft warm daf-style heartbeat pulse only for epic_percussion mood
  if (mood === 'epic_percussion') {
    const beatSec = 1.2;
    const firstBeat = Math.floor(startOffsetSec / beatSec);
    const lastBeat = Math.ceil((startOffsetSec + durationSec) / beatSec);
    for (let b = firstBeat; b <= lastBeat; b++) {
      const rel = b * beatSec - startOffsetSec;
      if (rel < 0 || rel >= durationSec - 0.05) continue;
      const when = baseTime + rel;
      const drumOsc = ctx.createOscillator();
      const drumGain = ctx.createGain();
      drumOsc.type = 'sine';
      drumOsc.frequency.setValueAtTime(b % 2 === 0 ? 86 : 112, when);
      drumOsc.frequency.exponentialRampToValueAtTime(40, when + 0.24);
      drumGain.gain.setValueAtTime(0.0001, when);
      drumGain.gain.linearRampToValueAtTime(b % 2 === 0 ? 0.16 : 0.09, when + 0.02);
      drumGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.28);
      drumOsc.connect(drumGain);
      drumGain.connect(envelope);
      drumOsc.start(when);
      drumOsc.stop(when + 0.3);
    }
  }
}

/**
 * Live background-music-only audio controller with smooth real-time volume control.
 * ZERO voiceover, ZERO narration, ZERO speech synthesis.
 */
export class LiveShortsAudioController {
  private ctx: AudioContext | null = null;
  private volumeGain: GainNode | null = null;

  stop() {
    this.volumeGain = null;
    if (this.ctx) {
      const old = this.ctx;
      this.ctx = null;
      old.close().catch(() => {});
    }
  }

  /**
   * Adjusts live background music volume smoothly in real time (0.0 to 1.0).
   */
  setVolume(musicEnabled: boolean, volume: number) {
    if (!this.ctx || !this.volumeGain || this.ctx.state === 'closed') return;
    const target = musicEnabled ? clampVolume(volume) * MAX_SOFT_MUSIC_GAIN : 0.0001;
    this.volumeGain.gain.setTargetAtTime(Math.max(0.0001, target), this.ctx.currentTime, 0.05);
  }

  startFrom(params: {
    story: AnimatedShortStory;
    startTimeSec: number;
    musicEnabled: boolean;
    musicVolume: number;
  }) {
    this.stop();

    const { story, startTimeSec, musicEnabled, musicVolume } = params;
    const totalDuration = getStoryDurationSec(story);
    const remaining = Math.max(0.05, totalDuration - startTimeSec);

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    const volGain = ctx.createGain();
    const initialGain = musicEnabled
      ? Math.max(0.0001, clampVolume(musicVolume) * MAX_SOFT_MUSIC_GAIN)
      : 0.0001;
    volGain.gain.setValueAtTime(initialGain, ctx.currentTime);
    volGain.connect(ctx.destination);
    this.volumeGain = volGain;

    const now = ctx.currentTime + 0.04;
    scheduleSoftBackgroundMusic(ctx, volGain, story.musicMood, startTimeSec, remaining, now);
  }
}

/**
 * Renders the stereo background-music-only mixdown for MP4 AAC muxing
 * at the user's selected music volume (ZERO voiceover!).
 */
export async function renderOfflineShortsAudioMix(params: {
  story: AnimatedShortStory;
  musicEnabled: boolean;
  musicVolume: number;
}): Promise<AudioBuffer | null> {
  if (typeof OfflineAudioContext === 'undefined') return null;

  const totalDurationSec = getStoryDurationSec(params.story);
  const sampleRate = 48000;
  const totalSamples = Math.round(sampleRate * totalDurationSec);
  const offline = new OfflineAudioContext(2, totalSamples, sampleRate);

  const vol = params.musicEnabled ? clampVolume(params.musicVolume) : 0;
  if (vol > 0.005) {
    const masterGain = offline.createGain();
    masterGain.gain.setValueAtTime(vol * MAX_SOFT_MUSIC_GAIN, 0);
    masterGain.connect(offline.destination);

    scheduleSoftBackgroundMusic(
      offline,
      masterGain,
      params.story.musicMood,
      0,
      totalDurationSec,
      0
    );
  }

  return offline.startRendering();
}
