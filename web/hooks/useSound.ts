"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Settings } from "@/lib/progress/storage";
import type { GameEvent } from "@/lib/game/types";

export type SoundName =
  | "move" | "rotate" | "hold" | "hardDrop"
  | "clear" | "quad" | "levelUp" | "gameOver" | "ui";

/** Tiny synthesized SFX engine. No audio files; the context starts on first gesture. */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private musicTimer: number | null = null;
  private drone: OscillatorNode | null = null;
  private muted = false;
  private sfxVolume = 0.8;
  private musicVolume = 0;
  private lastMoveAt = 0;

  unlock(): void {
    this.ensureContext();
    if (this.ctx && this.ctx.state === "suspended") void this.ctx.resume();
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : this.sfxVolume;
      this.master.connect(this.ctx.destination);
      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = this.musicVolume * 0.16;
      this.musicBus.connect(this.master);
    }
    return this.ctx;
  }

  configure(settings: Settings): void {
    this.muted = settings.muted;
    this.sfxVolume = settings.sfxVolume;
    this.musicVolume = settings.musicVolume;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : this.sfxVolume, this.ctx.currentTime, 0.02);
    }
    if (this.musicBus && this.ctx) {
      this.musicBus.gain.setTargetAtTime(this.muted ? 0 : this.musicVolume * 0.16, this.ctx.currentTime, 0.05);
    }
    if (this.musicVolume > 0 && !this.muted) this.startMusic();
    else this.stopMusic();
  }

  private startMusic(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicBus || this.musicTimer !== null) return;
    // Low root drone under a gentle pentatonic arpeggio.
    const drone = ctx.createOscillator();
    drone.type = "triangle";
    drone.frequency.value = 110;
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.16;
    drone.connect(droneGain).connect(this.musicBus);
    drone.start();
    this.drone = drone;
    const scale = [220, 261.63, 329.63, 392, 440, 523.25];
    let step = 0;
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicBus) return;
      const freq = scale[step % scale.length];
      step += 1;
      this.tone(freq, 0.38, "triangle", 0.5, this.musicBus);
    }, 430);
  }

  private stopMusic(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.drone) {
      try { this.drone.stop(); } catch { /* already stopped */ }
      this.drone = null;
    }
  }

  dispose(): void {
    this.stopMusic();
    if (this.ctx) void this.ctx.close().catch(() => undefined);
    this.ctx = null;
  }

  private tone(freq: number, dur: number, type: OscillatorType, vol: number, dest?: AudioNode, delay = 0, slideTo?: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(slideTo, 1), t0 + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(dest ?? this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  private noise(dur: number, vol: number, cutoff: number, delay = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    const t0 = ctx.currentTime + delay;
    const buffer = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * dur)), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = cutoff;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0);
  }

  play(name: SoundName, combo = 0): void {
    if (this.muted) return;
    const now = performance.now();
    if (name === "move" && now - this.lastMoveAt < 35) return;
    if (name === "move") this.lastMoveAt = now;
    switch (name) {
      case "move":
        this.tone(185, 0.03, "square", 0.05);
        break;
      case "rotate":
        this.tone(290, 0.045, "square", 0.06, undefined, 0, 340);
        break;
      case "hold":
        this.tone(440, 0.07, "sine", 0.12);
        this.tone(330, 0.09, "sine", 0.12, undefined, 0.06);
        break;
      case "hardDrop":
        this.noise(0.09, 0.32, 700);
        this.tone(85, 0.12, "sine", 0.4, undefined, 0, 45);
        break;
      case "clear": {
        const base = 523.25 * Math.pow(2, Math.min(combo, 11) / 12);
        [1, 1.26, 1.5].forEach((f, i) => this.tone(base * f, 0.16, "sine", 0.16, undefined, i * 0.045));
        break;
      }
      case "quad":
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
          this.tone(f, 0.22, "triangle", 0.2, undefined, i * 0.06));
        this.noise(0.25, 0.12, 6000, 0.05);
        break;
      case "levelUp":
        this.tone(294, 0.3, "sawtooth", 0.07, undefined, 0, 880);
        this.tone(587.33, 0.22, "sine", 0.16, undefined, 0.14);
        this.tone(880, 0.3, "sine", 0.16, undefined, 0.24);
        break;
      case "gameOver":
        [392, 311.13, 233.08, 155.56].forEach((f, i) =>
          this.tone(f, 0.28, "triangle", 0.16, undefined, i * 0.14));
        break;
      case "ui":
        this.tone(660, 0.05, "sine", 0.09);
        break;
    }
  }
}

export function useSound(settings: Settings) {
  const [engine] = useState(() => new SoundEngine());
  const settingsRef = useRef(settings);
  useEffect(() => {
    settingsRef.current = settings;
    engine.configure(settings);
  }, [engine, settings]);

  useEffect(() => {
    const unlock = () => engine.unlock();
    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      engine.dispose();
    };
  }, [engine]);

  const play = useCallback(
    (name: SoundName, combo = 0) => engine.play(name, combo),
    [engine],
  );

  const playEvent = useCallback(
    (event: GameEvent) => {
      switch (event.type) {
        case "move": engine.play("move"); break;
        case "rotate": engine.play("rotate"); break;
        case "hold": engine.play("hold"); break;
        case "hardDrop": engine.play("hardDrop"); break;
        case "lock": break;
        case "lineClear":
          if (event.count === 4) engine.play("quad");
          else engine.play("clear", event.combo);
          break;
        case "levelUp": engine.play("levelUp"); break;
        case "gameOver": engine.play("gameOver"); break;
        case "spawn": break;
      }
    },
    [engine],
  );

  return { play, playEvent };
}
