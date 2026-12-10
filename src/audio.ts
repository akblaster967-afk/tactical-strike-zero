import * as THREE from 'three';
import { GameSettings } from './types';

const SFX_FILES: Record<string, string> = {
  pistol: 'assets/audio/sfx_pistol.wav',
  rifle: 'assets/audio/sfx_rifle.wav',
  sniper: 'assets/audio/sfx_sniper.wav',
  shotgun: 'assets/audio/sfx_shotgun.wav',
  smg: 'assets/audio/sfx_smg.wav',
  reload: 'assets/audio/sfx_reload.wav',
  footstep: 'assets/audio/sfx_footstep.wav',
  hit: 'assets/audio/sfx_hit.wav',
  explosion: 'assets/audio/sfx_explosion.wav',
  blast: 'assets/audio/sfx_blast.wav',
  shadow: 'assets/audio/sfx_shadow.wav',
  shield: 'assets/audio/sfx_shield.wav',
  adrenaline: 'assets/audio/sfx_adrenaline.wav',
  capture: 'assets/audio/sfx_capture.wav',
  ui: 'assets/audio/sfx_ui.wav',
};

export class AudioSystem {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private buffers = new Map<string, AudioBuffer>();
  private bgmEl: HTMLAudioElement | null = null;
  private unlocked = false;
  private loading = false;
  private settings: GameSettings;

  constructor(settings: GameSettings) {
    this.settings = { ...settings };
  }

  public unlock(): void {
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (this.bgmEl && this.bgmEl.paused) {
        this.bgmEl.play().catch(() => {});
      }
      return;
    }
    this.unlocked = true;

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain.connect(this.masterGain);
      this.musicGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyVolumes();
      this.preloadBuffers();
    } catch {
      this.ctx = null;
    }

    try {
      this.bgmEl = new Audio('assets/audio/bgm_tactical.mp3');
      this.bgmEl.loop = true;
      this.bgmEl.volume = this.settings.masterVolume * this.settings.musicVolume;
      this.bgmEl.play().catch(() => {});
    } catch {
      this.bgmEl = null;
    }
  }

  private async preloadBuffers(): Promise<void> {
    if (!this.ctx || this.loading) return;
    this.loading = true;
    const entries = Object.entries(SFX_FILES);
    await Promise.all(
      entries.map(async ([key, url]) => {
        try {
          const resp = await fetch(url);
          if (!resp.ok) return;
          const arr = await resp.arrayBuffer();
          if (this.ctx) {
            const decoded = await this.ctx.decodeAudioData(arr);
            this.buffers.set(key, decoded);
          }
        } catch {
          // Ignore individual decode errors
        }
      }),
    );
  }

  public updateSettings(settings: GameSettings): void {
    this.settings = { ...settings };
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.settings.masterVolume, this.ctx.currentTime);
    }
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setValueAtTime(this.settings.sfxVolume, this.ctx.currentTime);
    }
    if (this.bgmEl) {
      this.bgmEl.volume = Math.max(0, Math.min(1, this.settings.masterVolume * this.settings.musicVolume));
    }
  }

  public play(key: string, volume = 1.0, pitchJitter = 0.06): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const buf = this.buffers.get(key);
    if (!buf) return;

    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = 1 + (Math.random() * 2 - 1) * pitchJitter;

    const g = this.ctx.createGain();
    g.gain.value = volume;
    src.connect(g);
    g.connect(this.sfxGain);
    src.start();
  }

  public playSpatial(key: string, sourcePos: THREE.Vector3, listenerPos: THREE.Vector3, maxDist = 48): void {
    const dist = sourcePos.distanceTo(listenerPos);
    if (dist >= maxDist) return;
    const atten = Math.max(0.08, 1 - dist / maxDist);
    this.play(key, atten * atten * 0.75, 0.08);
  }

  /**
   * Distinct shooting & melee sound variations using buffer pitch/filter shaping + Web Audio layers.
   */
  public playWeaponShot(sfxKey: string, volume = 0.85): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    if (sfxKey === 'knife_swing' || sfxKey === 'knife_heavy') {
      const dur = sfxKey === 'knife_heavy' ? 0.24 : 0.14;
      const noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.setValueAtTime(3.2, now);
      bp.frequency.setValueAtTime(sfxKey === 'knife_heavy' ? 950 : 1450, now);
      bp.frequency.exponentialRampToValueAtTime(sfxKey === 'knife_heavy' ? 280 : 480, now + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.32 * volume, now + 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.sfxGain);
      src.start(now);
      src.stop(now + dur);
      return;
    }

    if (sfxKey === 'smg_suppressed') {
      // Muffled high-tech suppressed pfft + sub thump
      const buf = this.buffers.get('smg') || this.buffers.get('pistol');
      if (buf) {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.playbackRate.value = 1.28 + (Math.random() - 0.5) * 0.08;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(1450, now);
        const g = ctx.createGain();
        g.gain.value = volume * 0.52;
        src.connect(lp);
        lp.connect(g);
        g.connect(this.sfxGain);
        src.start();
      }
      return;
    }

    if (sfxKey === 'revolver') {
      // Heavy booming .44 magnum crack (pitched-down pistol/sniper blend)
      const buf = this.buffers.get('sniper') || this.buffers.get('pistol');
      if (buf) {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.playbackRate.value = 1.18 + (Math.random() - 0.5) * 0.06;
        const g = ctx.createGain();
        g.gain.value = volume * 0.85;
        src.connect(g);
        g.connect(this.sfxGain);
        src.start();
      }
      return;
    }

    if (sfxKey === 'precision_rifle') {
      const buf = this.buffers.get('rifle');
      if (buf) {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.playbackRate.value = 1.16 + (Math.random() - 0.5) * 0.05;
        const g = ctx.createGain();
        g.gain.value = volume * 0.82;
        src.connect(g);
        g.connect(this.sfxGain);
        src.start();
      }
      return;
    }

    if (sfxKey === 'auto_shotgun') {
      const buf = this.buffers.get('shotgun');
      if (buf) {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.playbackRate.value = 1.24 + (Math.random() - 0.5) * 0.07;
        const g = ctx.createGain();
        g.gain.value = volume * 0.86;
        src.connect(g);
        g.connect(this.sfxGain);
        src.start();
      }
      return;
    }

    if (sfxKey === 'marksman') {
      const buf = this.buffers.get('sniper');
      if (buf) {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.playbackRate.value = 1.32 + (Math.random() - 0.5) * 0.05;
        const g = ctx.createGain();
        g.gain.value = volume * 0.84;
        src.connect(g);
        g.connect(this.sfxGain);
        src.start();
      }
      return;
    }

    if (sfxKey === 'lmg') {
      const buf = this.buffers.get('rifle');
      if (buf) {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.playbackRate.value = 0.78 + (Math.random() - 0.5) * 0.05;
        const g = ctx.createGain();
        g.gain.value = volume * 0.96;
        src.connect(g);
        g.connect(this.sfxGain);
        src.start();
      }
      return;
    }

    // Default buffer playback with subtle pitch variation
    this.play(sfxKey, volume, 0.06);
  }

  /**
   * High-tech Energy Charge countdown pulse beep (urgency 0..1).
   */
  public playChargeTick(urgency: number): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const baseFreq = 780 + urgency * 620;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.12, now + 0.065);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.22 + urgency * 0.12, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  /**
   * Procedural Web Audio sound effects for tactical abilities, Ultimate, economy, and round events.
   */
  public playAbilitySfx(
    type:
      | 'dash'
      | 'barrier_deploy'
      | 'barrier_hit'
      | 'barrier_end'
      | 'shockwave'
      | 'ultimate'
      | 'charge_plant'
      | 'charge_defuse'
      | 'buy'
      | 'round_start'
      | 'round_win'
      | 'round_loss',
  ): void {
    if (!this.ctx || !this.sfxGain) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx.state !== 'running') return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const out = this.sfxGain;

    if (type === 'dash') {
      const dur = 0.34;
      const noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.setValueAtTime(2.6, now);
      bp.frequency.setValueAtTime(420, now);
      bp.frequency.exponentialRampToValueAtTime(2600, now + 0.09);
      bp.frequency.exponentialRampToValueAtTime(640, now + dur);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.001, now);
      nGain.gain.linearRampToValueAtTime(0.45, now + 0.035);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      noise.connect(bp);
      bp.connect(nGain);
      nGain.connect(out);
      noise.start(now);
      noise.stop(now + dur);

      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(920, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(440, now + 0.24);

      const oGain = ctx.createGain();
      oGain.gain.setValueAtTime(0.001, now);
      oGain.gain.linearRampToValueAtTime(0.24, now + 0.02);
      oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

      osc.connect(oGain);
      oGain.connect(out);
      osc.start(now);
      osc.stop(now + 0.26);
    } else if (type === 'barrier_deploy') {
      const freqs = [220, 330, 554.37, 880];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx === 0 ? 'sawtooth' : 'sine';
        osc.frequency.setValueAtTime(f * 0.72, now);
        osc.frequency.exponentialRampToValueAtTime(f, now + 0.14);

        const filt = ctx.createBiquadFilter();
        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(idx === 0 ? 750 : 2800, now);

        const g = ctx.createGain();
        const peak = idx === 0 ? 0.16 : 0.12 / (idx * 0.65 + 0.5);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(peak, now + 0.04 + idx * 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.58);

        osc.connect(filt);
        filt.connect(g);
        g.connect(out);
        osc.start(now);
        osc.stop(now + 0.6);
      });
    } else if (type === 'barrier_hit') {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      const base = 1150 + Math.random() * 380;
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 0.52, now + 0.13);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.24, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (type === 'barrier_end') {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.35);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.38);
    } else if (type === 'shockwave') {
      const sub = ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(175, now);
      sub.frequency.exponentialRampToValueAtTime(34, now + 0.42);

      const subGain = ctx.createGain();
      subGain.gain.setValueAtTime(0.001, now);
      subGain.gain.linearRampToValueAtTime(0.62, now + 0.015);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);

      sub.connect(subGain);
      subGain.connect(out);
      sub.start(now);
      sub.stop(now + 0.48);

      const pulse = ctx.createOscillator();
      pulse.type = 'sawtooth';
      pulse.frequency.setValueAtTime(640, now);
      pulse.frequency.exponentialRampToValueAtTime(95, now + 0.3);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.Q.setValueAtTime(4.5, now);
      lp.frequency.setValueAtTime(3200, now);
      lp.frequency.exponentialRampToValueAtTime(260, now + 0.32);

      const pGain = ctx.createGain();
      pGain.gain.setValueAtTime(0.001, now);
      pGain.gain.linearRampToValueAtTime(0.28, now + 0.012);
      pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

      pulse.connect(lp);
      lp.connect(pGain);
      pGain.connect(out);
      pulse.start(now);
      pulse.stop(now + 0.35);

      const dur = 0.36;
      const noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuf;
      const nlp = ctx.createBiquadFilter();
      nlp.type = 'lowpass';
      nlp.frequency.setValueAtTime(1900, now);
      nlp.frequency.exponentialRampToValueAtTime(220, now + dur);

      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.42, now + 0.01);
      ng.gain.exponentialRampToValueAtTime(0.001, now + dur);

      noise.connect(nlp);
      nlp.connect(ng);
      ng.connect(out);
      noise.start(now);
      noise.stop(now + dur);
    } else if (type === 'ultimate') {
      // Apex Overcharge: dramatic rising harmonic chord + electric sub-drop
      const notes = [146.83, 220, 293.66, 440, 587.33];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        osc.type = i < 2 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(freq * 0.5, now);
        osc.frequency.exponentialRampToValueAtTime(freq, now + 0.24);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.04, now + 0.82);

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(600, now);
        lp.frequency.exponentialRampToValueAtTime(4200, now + 0.3);
        lp.frequency.exponentialRampToValueAtTime(1200, now + 0.85);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.14 / (1 + i * 0.25), now + 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.88);

        osc.connect(lp);
        lp.connect(g);
        g.connect(out);
        osc.start(now);
        osc.stop(now + 0.9);
      });
    } else if (type === 'charge_plant') {
      const notes = [440, 659.25, 880];
      notes.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + idx * 0.075);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now + idx * 0.075);
        g.gain.linearRampToValueAtTime(0.24, now + idx * 0.075 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.075 + 0.24);
        osc.connect(g);
        g.connect(out);
        osc.start(now + idx * 0.075);
        osc.stop(now + idx * 0.075 + 0.26);
      });
    } else if (type === 'charge_defuse') {
      const notes = [784, 659.25, 523.25, 1046.5];
      notes.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + idx * 0.07);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now + idx * 0.07);
        g.gain.linearRampToValueAtTime(0.22, now + idx * 0.07 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.22);
        osc.connect(g);
        g.connect(out);
        osc.start(now + idx * 0.07);
        osc.stop(now + idx * 0.07 + 0.24);
      });
    } else if (type === 'buy') {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.06);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.18, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (type === 'round_start') {
      const notes = [330, 440, 659.25];
      notes.forEach((f, i) => {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, now + i * 0.06);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(1600, now);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now + i * 0.06);
        g.gain.linearRampToValueAtTime(0.12, now + i * 0.06 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.32);
        osc.connect(lp);
        lp.connect(g);
        g.connect(out);
        osc.start(now + i * 0.06);
        osc.stop(now + i * 0.06 + 0.34);
      });
    } else if (type === 'round_win') {
      const notes = [392, 493.88, 587.33, 783.99];
      notes.forEach((f, i) => {
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + i * 0.08);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now + i * 0.08);
        g.gain.linearRampToValueAtTime(0.2, now + i * 0.08 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.38);
        osc.connect(g);
        g.connect(out);
        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 0.4);
      });
    } else if (type === 'round_loss') {
      const notes = [311.13, 277.18, 220];
      notes.forEach((f, i) => {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, now + i * 0.11);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(900, now);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now + i * 0.11);
        g.gain.linearRampToValueAtTime(0.14, now + i * 0.11 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.11 + 0.4);
        osc.connect(lp);
        lp.connect(g);
        g.connect(out);
        osc.start(now + i * 0.11);
        osc.stop(now + i * 0.11 + 0.42);
      });
    }
  }
}
