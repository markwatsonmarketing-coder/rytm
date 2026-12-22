import {LaughSoundId, SoundId, WakeAlarmSoundId} from '../types';
import {resolveSongUrl} from './media';

let songToken: object | null = null;
let sharedAudioContext: AudioContext | null = null;
let alarmLoopInterval: number | null = null;
let activeHtmlAudio: HTMLAudioElement | null = null;
let soundLevels: Record<string, number> = {};

export function setSoundLevels(levels: Record<string, number> = {}): void {
  soundLevels = levels;
}

/** Master volume times the signal's own level. */
export function signalVolume(id: string, volume: number): number {
  return Math.max(0.01, Math.min(1, volume * (soundLevels[id] ?? 1)));
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioContext) {
    sharedAudioContext = new Ctx();
  }
  if (sharedAudioContext.state === 'suspended') {
    sharedAudioContext.resume().catch(() => {});
  }
  return sharedAudioContext;
}

export function isLaughSound(sound: SoundId): sound is LaughSoundId {
  return (
    sound === 'laugh_haha' ||
    sound === 'laugh_soft' ||
    sound === 'laugh_warm' ||
    sound === 'laugh_chuckle'
  );
}

/** Laugh clips are static files bundled with the app (public/laughs/<id>.wav). */
function laughUrl(soundId: LaughSoundId): string {
  return `${import.meta.env.BASE_URL}laughs/${soundId}.wav`;
}

/**
 * Single soft, quiet "pik" beep for the 30/60 min water reminder.
 */
export function playWaterBeep(volume = 0.45): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(660, now);
  osc.frequency.exponentialRampToValueAtTime(740, now + 0.08);

  const peak = signalVolume('water', volume) * 0.5;
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(peak, now + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.22);
}

/**
 * Subtle synthesized fallback laugh cadence when offline or server voice is unavailable.
 */
function playFallbackLaugh(sound: LaughSoundId, volume = 0.45): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(sound === 'laugh_chuckle' ? 520 : 880, now);
  filter.Q.setValueAtTime(2.2, now);
  const master = ctx.createGain();
  master.gain.setValueAtTime(Math.max(0.02, Math.min(1, volume)) * 0.5, now);
  filter.connect(master);
  master.connect(ctx.destination);

  const pulses =
    sound === 'laugh_haha'
      ? [0, 0.26]
      : sound === 'laugh_soft'
        ? [0, 0.16, 0.31]
        : sound === 'laugh_warm'
          ? [0, 0.24, 0.48]
          : [0, 0.22, 0.42, 0.62];

  pulses.forEach((offset, idx) => {
    const start = now + offset;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const baseFreq = sound === 'laugh_chuckle' ? 190 : sound === 'laugh_soft' ? 370 : 300;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq + idx * 14, start);
    osc.frequency.exponentialRampToValueAtTime(baseFreq - 26, start + 0.16);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(0.65 - idx * 0.08, start + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, start + 0.17);
    osc.connect(g);
    g.connect(filter);
    osc.start(start);
    osc.stop(start + 0.2);
  });
}

/**
 * Plays one of 4 subtle human laugh clips (bundled WAV files) or 10 quiet synthesized chimes.
 */
export function playChime(sound: SoundId, masterVolume = 0.45): void {
  const volume = signalVolume(sound, masterVolume);
  if (isLaughSound(sound)) {
    void (async () => {
      try {
        if (activeHtmlAudio) {
          activeHtmlAudio.pause();
          activeHtmlAudio = null;
        }
        const audio = new Audio(laughUrl(sound));
        audio.volume = volume;
        activeHtmlAudio = audio;
        await audio.play();
        return;
      } catch {
        // File missing or autoplay blocked: use the synthesized laugh
      }
      playFallbackLaugh(sound, volume);
    })();
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const master = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1850, now);

  const level = Math.max(0.01, Math.min(1, volume)) * 0.7;
  master.gain.setValueAtTime(level, now);
  filter.connect(master);
  master.connect(ctx.destination);

  const playTone = (
    freq: number,
    startOffset: number,
    attack: number,
    decay: number,
    peak: number,
    type: OscillatorType = 'sine',
    endFreq?: number
  ) => {
    const start = now + startOffset;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, start + decay);
    }
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(peak, start + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, start + decay);
    osc.connect(g);
    g.connect(filter);
    osc.start(start);
    osc.stop(start + decay + 0.08);
  };

  switch (sound) {
    case 'bowl':
      playTone(293.66, 0, 0.08, 3.6, 0.65);
      playTone(587.33, 0, 0.06, 2.7, 0.22);
      playTone(880.0, 0, 0.05, 1.9, 0.1);
      break;
    case 'gong':
      playTone(146.83, 0, 0.14, 4.2, 0.68, 'triangle', 145.4);
      playTone(220.0, 0, 0.12, 3.5, 0.28);
      playTone(293.66, 0, 0.1, 2.8, 0.14);
      break;
    case 'drops':
      playTone(523.25, 0, 0.03, 1.35, 0.42);
      playTone(659.25, 0.28, 0.03, 1.4, 0.36);
      playTone(783.99, 0.56, 0.03, 1.55, 0.3);
      break;
    case 'pulse':
      playTone(392.0, 0, 0.06, 0.55, 0.38);
      playTone(392.0, 0.52, 0.06, 0.62, 0.32);
      break;
    case 'wind':
      playTone(261.63, 0, 0.9, 3.6, 0.28, 'sine', 264);
      playTone(329.63, 0.2, 1.0, 3.8, 0.22, 'sine', 332);
      playTone(392.0, 0.4, 1.1, 3.9, 0.18, 'sine', 394);
      break;
    case 'glass':
      playTone(783.99, 0, 0.04, 2.4, 0.28);
      playTone(1046.5, 0.18, 0.05, 2.2, 0.18);
      break;
    case 'bell':
      playTone(587.33, 0, 0.03, 3.1, 0.34);
      playTone(1174.66, 0, 0.02, 1.4, 0.09);
      break;
    case 'fifth':
      playTone(261.63, 0, 0.18, 2.9, 0.42);
      playTone(392.0, 0.08, 0.22, 2.8, 0.34);
      break;
    case 'dew':
      playTone(987.77, 0, 0.025, 1.65, 0.26, 'sine', 972);
      playTone(659.25, 0.05, 0.04, 1.4, 0.14);
      break;
    case 'lullaby':
      playTone(440.0, 0, 0.08, 1.8, 0.38);
      playTone(329.63, 0.42, 0.09, 2.3, 0.34);
      break;
  }
}

/**
 * Plays one of 10 standard wake-up alarm sounds (stronger & clearer than quiet exercise chimes).
 */
export function playWakeSound(sound: WakeAlarmSoundId, volume = 0.7): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(signalVolume(sound, volume) * 0.9, now);
  master.connect(ctx.destination);

  const tone = (
    freq: number,
    offset: number,
    dur: number,
    type: OscillatorType = 'sine',
    gain = 0.65,
    endFreq?: number
  ) => {
    const start = now + offset;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, start + dur);
    }
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(gain, start + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  };

  switch (sound) {
    case 'wake_classic':
      for (let i = 0; i < 6; i++) tone(i % 2 === 0 ? 880 : 1120, i * 0.14, 0.11, 'square', 0.25);
      break;
    case 'wake_digital':
      [0, 0.16, 0.32, 0.82, 0.98, 1.14].forEach((o) => tone(1046.5, o, 0.1, 'triangle', 0.55));
      break;
    case 'wake_marimba':
      [523.25, 659.25, 783.99, 1046.5, 783.99, 659.25].forEach((f, i) =>
        tone(f, i * 0.19, 0.45, 'triangle', 0.6)
      );
      break;
    case 'wake_sunrise':
      tone(261.63, 0, 2.2, 'sine', 0.45);
      tone(329.63, 0.25, 2.1, 'sine', 0.4);
      tone(392.0, 0.5, 1.9, 'sine', 0.4);
      tone(523.25, 0.75, 1.8, 'triangle', 0.35);
      break;
    case 'wake_bell':
      tone(659.25, 0, 1.8, 'sine', 0.65);
      tone(1318.5, 0, 1.0, 'sine', 0.25);
      tone(659.25, 0.9, 1.8, 'sine', 0.65);
      break;
    case 'wake_waves':
      tone(329.63, 0, 1.1, 'sine', 0.5, 440);
      tone(440, 0.9, 1.1, 'sine', 0.5, 329.63);
      break;
    case 'wake_birds':
      [0, 0.18, 0.55, 0.73].forEach((o, i) =>
        tone(i % 2 === 0 ? 1320 : 1760, o, 0.13, 'sine', 0.32, i % 2 === 0 ? 1980 : 1480)
      );
      break;
    case 'wake_chord':
      [293.66, 369.99, 440, 587.33].forEach((f) => tone(f, 0, 1.9, 'triangle', 0.32));
      break;
    case 'wake_radar':
      [0, 0.32, 0.64, 0.96].forEach((o) => tone(740, o, 0.22, 'sawtooth', 0.18, 880));
      break;
    case 'wake_chime_rise':
    case 'youtube_default':
    case 'youtube_custom':
      [392.0, 493.88, 587.33, 783.99, 987.77].forEach((f, i) =>
        tone(f, i * 0.22, 0.9, 'sine', 0.48)
      );
      break;
  }
}

export function startAlarmLoop(sound: SoundId, volume: number, vibrate: boolean): void {
  stopAlarmLoop();
  const trigger = () => {
    playChime(sound, volume);
    if (vibrate && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate([140, 180, 140]);
      } catch {
        // Ignore
      }
    }
  };
  trigger();
  alarmLoopInterval = window.setInterval(trigger, 5800);
}

export function startWakeAlarmLoop(
  sound: WakeAlarmSoundId,
  volume: number,
  vibrate: boolean,
  directAudioUrl?: string
): void {
  stopAlarmLoop();
  if (directAudioUrl) {
    // Reserve the slot at once so stopAlarmLoop() can cancel a song that is still loading.
    const token = {};
    songToken = token;
    void (async () => {
      const src = await resolveSongUrl(directAudioUrl);
      if (songToken !== token) return;
      const fallback = () => {
        if (songToken !== token) return;
        playWakeSound(sound, volume);
        alarmLoopInterval = window.setInterval(
          () => playWakeSound(sound, volume),
          3200
        );
      };
      if (!src) {
        fallback();
        return;
      }
      try {
        const audio = new Audio(src);
        audio.loop = true;
        audio.volume = signalVolume(sound, volume);
        activeHtmlAudio = audio;
        await audio.play();
      } catch {
        // File missing or browser blocked autoplay: ring with a standard sound instead
        activeHtmlAudio = null;
        fallback();
      }
    })();
    if (vibrate && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate([320, 180, 320, 180, 320]);
      } catch {
        // Ignore
      }
    }
    return;
  }
  const trigger = () => {
    playWakeSound(sound, volume);
    if (vibrate && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate([320, 180, 320, 180, 320]);
      } catch {
        // Ignore
      }
    }
  };
  trigger();
  alarmLoopInterval = window.setInterval(trigger, 3200);
}

export function stopAlarmLoop(): void {
  songToken = null;
  if (alarmLoopInterval !== null) {
    window.clearInterval(alarmLoopInterval);
    alarmLoopInterval = null;
  }
  if (activeHtmlAudio) {
    try {
      activeHtmlAudio.pause();
      activeHtmlAudio.currentTime = 0;
    } catch {
      // Ignore
    }
    activeHtmlAudio = null;
  }
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(0);
    } catch {
      // Ignore
    }
  }
}

export function unlockAudio(): void {
  getAudioContext();
}
