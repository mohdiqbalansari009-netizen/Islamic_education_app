import { AnimatedMusicMood, AnimatedShortStory, SceneVoiceoverTrack } from '../types';
import {
  clampVoiceSpeed,
  getStoryTimeline,
  VOICEOVER_LEAD_IN_SEC,
  VoiceoverPlaybackOptions,
} from './shortsCanvasRenderer';

const MAX_SOFT_MUSIC_GAIN = 0.34;
const VOICE_DUCK_MUSIC_MULTIPLIER = 0.22;

export interface VoiceoverMixOptions extends VoiceoverPlaybackOptions {
  volume?: number;
}

function clampVolume(volume: number, fallback = 0.45): number {
  if (!Number.isFinite(volume)) return fallback;
  return Math.max(0, Math.min(1, volume));
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

async function decodeVoiceoverTracksForContext(
  ctx: BaseAudioContext,
  tracks: Record<number, SceneVoiceoverTrack>
): Promise<Map<number, AudioBuffer>> {
  const decoded = new Map<number, AudioBuffer>();
  const entries = Object.entries(tracks);
  await Promise.all(
    entries.map(async ([key, track]) => {
      if (!track?.audioBase64) return;
      try {
        const rawBuf = base64ToArrayBuffer(track.audioBase64);
        const audioBuf = await ctx.decodeAudioData(rawBuf);
        decoded.set(Number(key), audioBuf);
      } catch (err) {
        console.warn(`Failed to decode voiceover WAV for scene ${key}:`, err);
      }
    })
  );
  return decoded;
}

/**
 * Schedules soft, peaceful, copyright-free procedural instrumental background music
 * onto any BaseAudioContext (works identically for live AudioContext AND OfflineAudioContext
 * MP4 export across 20s to 180s).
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

function scheduleVoiceoverTracks(params: {
  ctx: BaseAudioContext;
  destination: AudioNode;
  story: AnimatedShortStory;
  voiceover: VoiceoverMixOptions;
  decodedBuffers: Map<number, AudioBuffer>;
  startOffsetSec: number;
  baseTime: number;
}) {
  const { ctx, destination, story, voiceover, decodedBuffers, startOffsetSec, baseTime } = params;
  const speed = clampVoiceSpeed(voiceover.speed);
  const { slices } = getStoryTimeline(story, voiceover);

  for (const slice of slices) {
    const audioBuf = decodedBuffers.get(slice.sceneNumber);
    if (!audioBuf) continue;

    const voiceStartAbs = slice.startSec + VOICEOVER_LEAD_IN_SEC;
    const scaledDuration = audioBuf.duration / speed;
    const voiceEndAbs = voiceStartAbs + scaledDuration;

    if (voiceEndAbs <= startOffsetSec + 0.02) continue;

    const src = ctx.createBufferSource();
    src.buffer = audioBuf;
    src.playbackRate.setValueAtTime(speed, baseTime);
    src.connect(destination);

    if (voiceStartAbs >= startOffsetSec) {
      const when = baseTime + (voiceStartAbs - startOffsetSec);
      src.start(when, 0);
    } else {
      const elapsedScaled = startOffsetSec - voiceStartAbs;
      const bufferOffset = Math.min(audioBuf.duration - 0.02, elapsedScaled * speed);
      if (bufferOffset >= 0 && bufferOffset < audioBuf.duration - 0.02) {
        src.start(baseTime, bufferOffset);
      }
    }
  }
}

/**
 * Live audio controller supporting BOTH:
 * - Soft background-music-only mode (when Voiceover is OFF)
 * - Synchronized AI Voiceover + auto-ducked soft background music (when Voiceover is ON)
 */
export class LiveShortsAudioController {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private voiceGain: GainNode | null = null;
  private sessionId = 0;

  stop() {
    this.sessionId += 1;
    this.musicGain = null;
    this.voiceGain = null;
    if (this.ctx) {
      const old = this.ctx;
      this.ctx = null;
      old.close().catch(() => {});
    }
  }

  setVolume(
    musicEnabled: boolean,
    musicVolume: number,
    voiceEnabled = false,
    voiceVolume = 0.92
  ) {
    if (!this.ctx || this.ctx.state === 'closed') return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const duck = voiceEnabled ? VOICE_DUCK_MUSIC_MULTIPLIER : 1.0;
    if (this.musicGain) {
      const targetMusic = musicEnabled
        ? clampVolume(musicVolume, 0.45) * MAX_SOFT_MUSIC_GAIN * duck
        : 0.0001;
      this.musicGain.gain.setTargetAtTime(Math.max(0.0001, targetMusic), this.ctx.currentTime, 0.05);
    }
    if (this.voiceGain) {
      const targetVoice = voiceEnabled ? clampVolume(voiceVolume, 0.92) : 0.0001;
      this.voiceGain.gain.setTargetAtTime(Math.max(0.0001, targetVoice), this.ctx.currentTime, 0.04);
    }
  }

  startFrom(params: {
    story: AnimatedShortStory;
    startTimeSec: number;
    musicEnabled: boolean;
    musicVolume: number;
    voiceover?: VoiceoverMixOptions;
  }) {
    this.stop();
    const mySession = this.sessionId;

    const { story, startTimeSec, musicEnabled, musicVolume, voiceover } = params;
    const hasVoiceTracks = Boolean(
      voiceover?.enabled && voiceover.tracks && Object.keys(voiceover.tracks).length > 0
    );
    const { totalDurationSec } = getStoryTimeline(story, voiceover);
    const remaining = Math.max(0.05, totalDurationSec - startTimeSec);

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    // Immediately call ctx.resume() synchronously inside the user click/tap gesture so Android Chrome & iOS Safari unlock audio
    const resumePromise =
      ctx.state === 'suspended' ? ctx.resume().catch(() => {}) : Promise.resolve();

    const duck = hasVoiceTracks ? VOICE_DUCK_MUSIC_MULTIPLIER : 1.0;
    const mGain = ctx.createGain();
    const initialMusicGain = musicEnabled
      ? Math.max(0.0001, clampVolume(musicVolume, 0.45) * MAX_SOFT_MUSIC_GAIN * duck)
      : 0.0001;
    mGain.gain.setValueAtTime(initialMusicGain, ctx.currentTime);
    mGain.connect(ctx.destination);
    this.musicGain = mGain;

    const vGain = ctx.createGain();
    const initialVoiceGain = hasVoiceTracks
      ? Math.max(0.0001, clampVolume(voiceover?.volume ?? 0.92, 0.92))
      : 0.0001;
    vGain.gain.setValueAtTime(initialVoiceGain, ctx.currentTime);
    vGain.connect(ctx.destination);
    this.voiceGain = vGain;

    const scheduleAll = () => {
      if (this.sessionId !== mySession || !this.ctx || this.ctx.state === 'closed') return;
      const startWall = ctx.currentTime + 0.04;
      scheduleSoftBackgroundMusic(ctx, mGain, story.musicMood, startTimeSec, remaining, startWall);

      if (hasVoiceTracks && voiceover?.tracks) {
        const decodeStartedAt = performance.now();
        decodeVoiceoverTracksForContext(ctx, voiceover.tracks)
          .then((decodedBuffers) => {
            if (this.sessionId !== mySession || !this.ctx || this.ctx.state === 'closed') return;
            if (this.ctx.state === 'suspended') {
              this.ctx.resume().catch(() => {});
            }
            const elapsedDuringDecode = (performance.now() - decodeStartedAt) / 1000;
            scheduleVoiceoverTracks({
              ctx,
              destination: vGain,
              story,
              voiceover,
              decodedBuffers,
              startOffsetSec: startTimeSec + elapsedDuringDecode,
              baseTime: ctx.currentTime + 0.02,
            });
          })
          .catch(() => {
            // Non-fatal: music continues playing cleanly
          });
      }
    };

    if (ctx.state === 'running') {
      scheduleAll();
    } else {
      resumePromise.then(() => scheduleAll());
    }
  }
}

/**
 * Renders the stereo audio mixdown for MP4 muxing:
 * - Voiceover OFF: soft background music only (existing behavior).
 * - Voiceover ON: real Gemini AI voiceover synchronized to every scene + gently ducked background music.
 */
export async function renderOfflineShortsAudioMix(params: {
  story: AnimatedShortStory;
  musicEnabled: boolean;
  musicVolume: number;
  voiceover?: VoiceoverMixOptions;
}): Promise<AudioBuffer | null> {
  if (typeof OfflineAudioContext === 'undefined') return null;

  const hasVoiceTracks = Boolean(
    params.voiceover?.enabled &&
      params.voiceover.tracks &&
      Object.keys(params.voiceover.tracks).length > 0
  );
  const { totalDurationSec } = getStoryTimeline(params.story, params.voiceover);
  const sampleRate = 48000;
  const totalSamples = Math.max(sampleRate, Math.round(sampleRate * totalDurationSec));
  const offline = new OfflineAudioContext(2, totalSamples, sampleRate);

  const duck = hasVoiceTracks ? VOICE_DUCK_MUSIC_MULTIPLIER : 1.0;
  const musicVol = params.musicEnabled ? clampVolume(params.musicVolume, 0.45) : 0;
  if (musicVol > 0.005) {
    const musicMaster = offline.createGain();
    musicMaster.gain.setValueAtTime(musicVol * MAX_SOFT_MUSIC_GAIN * duck, 0);
    musicMaster.connect(offline.destination);

    scheduleSoftBackgroundMusic(
      offline,
      musicMaster,
      params.story.musicMood,
      0,
      totalDurationSec,
      0
    );
  }

  if (hasVoiceTracks && params.voiceover?.tracks) {
    const voiceVol = clampVolume(params.voiceover.volume ?? 0.92, 0.92);
    if (voiceVol > 0.005) {
      const decodedBuffers = await decodeVoiceoverTracksForContext(
        offline,
        params.voiceover.tracks
      );
      if (decodedBuffers.size > 0) {
        const voiceMaster = offline.createGain();
        voiceMaster.gain.setValueAtTime(voiceVol, 0);
        voiceMaster.connect(offline.destination);

        scheduleVoiceoverTracks({
          ctx: offline,
          destination: voiceMaster,
          story: params.story,
          voiceover: params.voiceover,
          decodedBuffers,
          startOffsetSec: 0,
          baseTime: 0,
        });
      }
    }
  }

  return offline.startRendering();
}
