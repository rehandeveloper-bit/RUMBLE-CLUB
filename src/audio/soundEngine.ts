import type { CharacterAbilityId } from '../game-state/types';

type MusicTrack = 'menu' | 'race' | 'final' | 'none';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicVol = 0.45;
  private sfxVol = 0.7;
  private currentTrack: MusicTrack = 'none';
  private loopTimer: number | null = null;
  private step = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicVol * 0.25;
      this.sfxGain.gain.value = this.sfxVol * 0.5;
      this.musicGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setVolumes(music: number, sfx: number): void {
    this.musicVol = music;
    this.sfxVol = sfx;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(music * 0.25, this.ctx.currentTime, 0.05);
    }
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(sfx * 0.5, this.ctx.currentTime, 0.05);
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    target: 'sfx' | 'music',
    freqEnd?: number,
    volume = 0.4,
    delay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const dest = target === 'music' ? this.musicGain : this.sfxGain;
    if (!dest) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(dest);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playJump(): void {
    this.playTone(260, 0.16, 'sine', 'sfx', 580, 0.45);
  }

  public playDive(): void {
    this.playTone(420, 0.18, 'triangle', 'sfx', 180, 0.4);
  }

  public playCollision(intensity = 1): void {
    const vol = Math.min(0.65, 0.25 + intensity * 0.3);
    this.playTone(170, 0.14, 'square', 'sfx', 65, vol);
    this.playTone(290, 0.08, 'triangle', 'sfx', 120, vol * 0.6);
  }

  public playBounce(): void {
    this.playTone(320, 0.22, 'sine', 'sfx', 760, 0.5);
  }

  public playTileWarning(): void {
    this.playTone(540, 0.07, 'triangle', 'sfx', 480, 0.22);
  }

  public playCheckpoint(): void {
    this.playTone(523.25, 0.12, 'triangle', 'sfx', undefined, 0.4, 0);
    this.playTone(659.25, 0.14, 'triangle', 'sfx', undefined, 0.4, 0.08);
    this.playTone(783.99, 0.2, 'triangle', 'sfx', undefined, 0.45, 0.16);
  }

  public playQualify(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.18, 'triangle', 'sfx', undefined, 0.45, i * 0.08);
    });
  }

  public playEliminated(): void {
    this.playTone(340, 0.22, 'sawtooth', 'sfx', 220, 0.35, 0);
    this.playTone(210, 0.4, 'sawtooth', 'sfx', 95, 0.4, 0.2);
  }

  public playCountdown(go = false): void {
    if (go) {
      this.playTone(880, 0.35, 'triangle', 'sfx', 1046.5, 0.55);
    } else {
      this.playTone(440, 0.15, 'sine', 'sfx', undefined, 0.45);
    }
  }

  public playVictory(): void {
    const melody = [
      { f: 523.25, d: 0.14, t: 0 },
      { f: 659.25, d: 0.14, t: 0.13 },
      { f: 783.99, d: 0.14, t: 0.26 },
      { f: 1046.5, d: 0.35, t: 0.4 },
      { f: 783.99, d: 0.14, t: 0.72 },
      { f: 1046.5, d: 0.5, t: 0.86 },
    ];
    melody.forEach((m) => this.playTone(m.f, m.d, 'triangle', 'sfx', undefined, 0.5, m.t));
  }

  public playClick(): void {
    this.playTone(620, 0.06, 'sine', 'sfx', 740, 0.25);
  }

  public playPurchase(): void {
    this.playTone(784, 0.1, 'sine', 'sfx', undefined, 0.35, 0);
    this.playTone(1046.5, 0.2, 'sine', 'sfx', undefined, 0.4, 0.08);
  }

  public playAbility(abilityId: CharacterAbilityId): void {
    if (abilityId === 'blindness') {
      this.playTone(880, 0.24, 'sine', 'sfx', 240, 0.45, 0);
      this.playTone(620, 0.32, 'triangle', 'sfx', 180, 0.35, 0.05);
    } else if (abilityId === 'quake') {
      this.playTone(130, 0.35, 'sawtooth', 'sfx', 48, 0.55, 0);
      this.playTone(95, 0.42, 'square', 'sfx', 42, 0.4, 0.06);
    } else if (abilityId === 'balloon') {
      this.playTone(320, 0.16, 'sine', 'sfx', 720, 0.45, 0);
      this.playTone(540, 0.18, 'triangle', 'sfx', 920, 0.4, 0.1);
    } else if (abilityId === 'bounce') {
      this.playTone(220, 0.22, 'sine', 'sfx', 880, 0.52, 0);
      this.playTone(440, 0.18, 'triangle', 'sfx', 1020, 0.4, 0.06);
    } else if (abilityId === 'teleport') {
      this.playTone(523.25, 0.12, 'sine', 'sfx', 1046.5, 0.45, 0);
      this.playTone(783.99, 0.14, 'triangle', 'sfx', 1567.98, 0.45, 0.07);
      this.playTone(1046.5, 0.2, 'sine', 'sfx', 2093, 0.4, 0.14);
    } else if (abilityId === 'vanish') {
      this.playTone(680, 0.22, 'sine', 'sfx', 260, 0.38, 0);
      this.playTone(440, 0.26, 'triangle', 'sfx', 190, 0.3, 0.06);
    } else if (abilityId === 'turboDash') {
      this.playTone(340, 0.12, 'sawtooth', 'sfx', 980, 0.42, 0);
      this.playTone(680, 0.16, 'triangle', 'sfx', 1320, 0.35, 0.06);
    } else if (abilityId === 'dragonBurst') {
      this.playTone(210, 0.22, 'sawtooth', 'sfx', 480, 0.48, 0);
      this.playTone(320, 0.25, 'triangle', 'sfx', 120, 0.42, 0.05);
    } else if (abilityId === 'bambooShield') {
      this.playTone(440, 0.12, 'sine', 'sfx', 660, 0.42, 0);
      this.playTone(660, 0.2, 'triangle', 'sfx', 880, 0.38, 0.07);
    } else if (abilityId === 'dinoStomp') {
      this.playTone(110, 0.28, 'sawtooth', 'sfx', 45, 0.55, 0);
      this.playTone(165, 0.22, 'square', 'sfx', 65, 0.35, 0.04);
    } else if (abilityId === 'royalGuard') {
      this.playTone(523.25, 0.14, 'triangle', 'sfx', 783.99, 0.46, 0);
      this.playTone(783.99, 0.22, 'sine', 'sfx', 1046.5, 0.44, 0.08);
    } else if (abilityId === 'partyDecoy') {
      this.playTone(480, 0.1, 'sine', 'sfx', 760, 0.4, 0);
      this.playTone(640, 0.12, 'sine', 'sfx', 980, 0.4, 0.08);
      this.playTone(860, 0.16, 'triangle', 'sfx', 540, 0.36, 0.16);
    } else if (abilityId === 'bunnyBounce') {
      this.playTone(300, 0.18, 'sine', 'sfx', 920, 0.5, 0);
      this.playTone(460, 0.2, 'triangle', 'sfx', 1120, 0.38, 0.05);
    } else if (abilityId === 'howlRadar') {
      this.playTone(380, 0.26, 'sine', 'sfx', 740, 0.42, 0);
      this.playTone(740, 0.3, 'sine', 'sfx', 520, 0.38, 0.18);
    } else if (abilityId === 'zeroGravity') {
      this.playTone(320, 0.24, 'sine', 'sfx', 640, 0.38, 0);
      this.playTone(640, 0.32, 'sine', 'sfx', 960, 0.3, 0.1);
    } else if (abilityId === 'swiftSlice') {
      this.playTone(760, 0.09, 'sawtooth', 'sfx', 1480, 0.42, 0);
      this.playTone(1120, 0.12, 'triangle', 'sfx', 420, 0.35, 0.05);
    } else if (abilityId === 'snowGlobe') {
      this.playTone(980, 0.14, 'sine', 'sfx', 1420, 0.35, 0);
      this.playTone(1240, 0.2, 'sine', 'sfx', 1760, 0.3, 0.08);
    } else if (abilityId === 'mirrorDouble') {
      this.playTone(580, 0.14, 'triangle', 'sfx', 860, 0.38, 0);
      this.playTone(420, 0.18, 'sine', 'sfx', 660, 0.34, 0.08);
    } else if (abilityId === 'neonBeat') {
      this.playTone(440, 0.1, 'triangle', 'sfx', 660, 0.4, 0);
      this.playTone(554.37, 0.12, 'triangle', 'sfx', 830.61, 0.4, 0.07);
      this.playTone(659.25, 0.18, 'sine', 'sfx', 1046.5, 0.42, 0.14);
    }
  }

  public startMusic(track: MusicTrack): void {
    if (this.currentTrack === track) return;
    this.stopMusic();
    this.currentTrack = track;
    if (track === 'none') return;

    this.step = 0;
    const tempoMs = track === 'final' ? 140 : track === 'race' ? 165 : 230;

    const menuBass = [130.81, 0, 164.81, 0, 196.0, 0, 174.61, 0];
    const menuLead = [523.25, 0, 659.25, 587.33, 523.25, 0, 783.99, 659.25];

    const raceBass = [146.83, 146.83, 220.0, 146.83, 174.61, 174.61, 196.0, 164.81];
    const raceLead = [587.33, 659.25, 783.99, 0, 880.0, 783.99, 659.25, 587.33];

    const finalBass = [110.0, 110.0, 164.81, 110.0, 130.81, 130.81, 146.83, 123.47];
    const finalLead = [440.0, 523.25, 659.25, 880.0, 783.99, 659.25, 587.33, 523.25];

    this.loopTimer = window.setInterval(() => {
      if (this.musicVol <= 0.01) return;
      if (!this.ctx || this.ctx.state !== 'running') return;

      const idx = this.step % 8;
      const bass = track === 'final' ? finalBass : track === 'race' ? raceBass : menuBass;
      const lead = track === 'final' ? finalLead : track === 'race' ? raceLead : menuLead;

      if (bass[idx] > 0) {
        this.playTone(bass[idx], tempoMs / 1000 * 0.9, 'triangle', 'music', undefined, 0.25);
      }
      if (lead[idx] > 0 && (this.step % 2 === 0 || track !== 'menu')) {
        this.playTone(lead[idx], tempoMs / 1000 * 0.75, 'sine', 'music', undefined, 0.16);
      }
      this.step++;
    }, tempoMs);
  }

  public stopMusic(): void {
    if (this.loopTimer !== null) {
      clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
    this.currentTrack = 'none';
  }
}

export const soundEngine = new SoundEngine();
