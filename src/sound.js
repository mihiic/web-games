// Generirani Teams-like zvuk notifikacije (vlastita sinteza, CC0 / bez vanjskih asseta).
let ctx = null;

function getContext() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

/** Otključaj audio na prvi korisnički gest (browser autoplay politika). */
export function unlockAudio() {
  if (typeof window === 'undefined') return;
  const unlock = () => {
    getContext();
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
  };
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', unlock);
}

export function playTeamsNotify() {
  const audio = getContext();
  if (!audio) return;
  const now = audio.currentTime;

  const tone = (freq, start, duration, peak, type = 'sine') => {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now + start);
    gain.gain.setValueAtTime(0.0001, now + start);
    gain.gain.exponentialRampToValueAtTime(peak, now + start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + start + duration);
    osc.connect(gain).connect(audio.destination);
    osc.start(now + start);
    osc.stop(now + start + duration + 0.03);
  };

  // Kratki dvotonski "ding-dong" — podsjeća na Teams notifikaciju.
  tone(987.77, 0, 0.11, 0.08, 'sine');
  tone(1318.51, 0.085, 0.22, 0.07, 'sine');
  tone(493.88, 0.085, 0.18, 0.025, 'triangle');
}

function blip(start, duration, peak, fromFreq, toFreq, type = 'sine') {
  const audio = getContext();
  if (!audio) return;
  const now = audio.currentTime + start;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(fromFreq, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, toFreq), now + duration);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain).connect(audio.destination);
  osc.start(now);
  osc.stop(now + duration + 0.03);
}

export function playPickup() {
  blip(0, 0.09, 0.055, 620, 990, 'sine');
  blip(0.05, 0.1, 0.04, 880, 1320, 'triangle');
}

export function playThrow() {
  blip(0, 0.16, 0.05, 460, 170, 'triangle');
  blip(0, 0.12, 0.02, 900, 300, 'sine');
}

export function playJump() {
  blip(0, 0.11, 0.035, 340, 560, 'sine');
}

export function playDeliver(tierUp = false) {
  blip(0, 0.1, 0.06, 1318.5, 1318.5, 'sine');
  blip(0.075, 0.2, 0.055, 1760, 1760, 'sine');
  if (tierUp) {
    // Teams call ringtone za novi combo level: 3× "ding-ding" par.
    for (let ring = 0; ring < 3; ring += 1) {
      const base = 0.22 + ring * 0.26;
      blip(base, 0.1, 0.055, 1318.5, 1318.5, 'triangle');
      blip(base + 0.11, 0.1, 0.055, 987.77, 987.77, 'triangle');
      blip(base, 0.1, 0.025, 1975.5, 1975.5, 'sine');
      blip(base + 0.11, 0.1, 0.025, 1480, 1480, 'sine');
    }
  }
}

// Pozadinska glazba (generirano ElevenLabs Music API, vlastiti prompt).
let music = null;
let musicMuted = false;

export function startMusic() {
  if (typeof window === 'undefined' || music) return;
  music = new Audio('./music/background.mp3');
  music.loop = true;
  music.preload = 'auto';
  music.volume = 0.32;
  const tryPlay = () => {
    if (!music || musicMuted) return;
    music.play().catch(() => {});
  };
  tryPlay();
  window.addEventListener('pointerdown', tryPlay);
  window.addEventListener('keydown', tryPlay);
  window.addEventListener('keydown', (event) => {
    if (event.code !== 'KeyM' || event.repeat) return;
    musicMuted = !musicMuted;
    if (partyActive && partyMusic) {
      if (musicMuted) partyMusic.pause();
      else partyMusic.play().catch(() => {});
      return;
    }
    if (musicMuted) music.pause();
    else tryPlay();
  });
}

// Party mode glazba (Ljiljana) — privremeno zamijeni pozadinsku.
let partyMusic = null;
let partyActive = false;

export function startPartyMusic() {
  if (typeof window === 'undefined') return;
  if (!partyMusic) {
    partyMusic = new Audio('./music/party.mp3');
    partyMusic.loop = true;
    partyMusic.preload = 'auto';
  }
  partyActive = true;
  if (music && !musicMuted) music.pause();
  partyMusic.currentTime = 0;
  partyMusic.volume = 0.45;
  partyMusic.play().catch(() => {});
}

export function stopPartyMusic() {
  if (typeof window === 'undefined') return;
  partyActive = false;
  if (partyMusic) {
    partyMusic.pause();
    partyMusic.currentTime = 0;
  }
  if (music && !musicMuted) music.play().catch(() => {});
}

// Saonice izlijeću i ruše ured — whoosh + tresak + lom.
export function playOfficeCrash() {
  const audio = getContext();
  if (!audio) return;
  const now = audio.currentTime;
  // eksplozivni šum
  const len = Math.floor(audio.sampleRate * 1.1);
  const buffer = audio.createBuffer(1, len, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) {
    const decay = 1 - i / len;
    data[i] = (Math.random() * 2 - 1) * decay * decay;
  }
  const noise = audio.createBufferSource();
  noise.buffer = buffer;
  const filter = audio.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(2200, now);
  filter.frequency.exponentialRampToValueAtTime(220, now + 1.0);
  const gain = audio.createGain();
  gain.gain.setValueAtTime(0.16, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
  noise.connect(filter).connect(gain).connect(audio.destination);
  noise.start(now);
  // niski udar
  blip(0.02, 0.5, 0.22, 120, 38, 'sine');
  // uzlet
  blip(0, 0.4, 0.06, 220, 880, 'sawtooth');
}

// Eksplozija poklona kad se pogodi 5h limit.
export function playLimitBurst() {
  const audio = getContext();
  if (!audio) return;
  const now = audio.currentTime;
  const len = Math.floor(audio.sampleRate * 0.5);
  const buffer = audio.createBuffer(1, len, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) {
    const decay = 1 - i / len;
    data[i] = (Math.random() * 2 - 1) * decay * decay;
  }
  const noise = audio.createBufferSource();
  noise.buffer = buffer;
  const filter = audio.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = 600;
  const gain = audio.createGain();
  gain.gain.setValueAtTime(0.11, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
  noise.connect(filter).connect(gain).connect(audio.destination);
  noise.start(now);
  blip(0, 0.3, 0.1, 180, 50, 'sine');
  blip(0.05, 0.2, 0.05, 880, 1760, 'triangle');
}
