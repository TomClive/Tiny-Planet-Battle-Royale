// Simple synth sound effects using Web Audio API
let audioCtx: AudioContext | null = null;

const getCtx = () => {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  return audioCtx;
};

const playTone = (freq: number, type: OscillatorType, duration: number, vol: number = 0.1) => {
  try {
    const ctx = getCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch (e) {
    // Audio context might be blocked until user interaction
  }
};

export const audioService = {
  resume: () => {
    const ctx = getCtx();
    if (ctx.state === 'suspended') ctx.resume();
  },

  playJump: () => {
    const ctx = getCtx();
    if (ctx.state === 'suspended') ctx.resume();
    
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.setValueAtTime(150, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(300, ctx.currentTime + 0.15);
    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.15);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.15);
  },

  playCollect: () => {
    const ctx = getCtx();
    if (ctx.state === 'suspended') ctx.resume();
    playTone(880, 'sine', 0.1, 0.1);
    setTimeout(() => playTone(1100, 'sine', 0.2, 0.1), 50);
  },

  playBattleStart: () => {
    const ctx = getCtx();
    if (ctx.state === 'suspended') ctx.resume();
    playTone(150, 'sawtooth', 0.3, 0.1);
    setTimeout(() => playTone(100, 'sawtooth', 0.4, 0.1), 100);
  },
  
  playDiceRoll: () => {
     playTone(600, 'square', 0.05, 0.05);
     setTimeout(() => playTone(700, 'square', 0.05, 0.05), 100);
     setTimeout(() => playTone(500, 'square', 0.05, 0.05), 200);
  }
};
